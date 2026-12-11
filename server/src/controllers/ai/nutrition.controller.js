import { toImagePart } from '../../middleware/aiUpload.js';
import { DailyCheckin } from '../../models/DailyCheckin.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { FoodLog } from '../../models/FoodLog.js';
import { generateJSON } from '../../services/ai/aiClient.js';
import { getTargets, sumFood } from '../../services/fitness/context.js';
import { COACH_PERSONA, sanitize } from '../../services/fitness/guard.js';
import { forPortion, lookupBarcode, searchUSDA } from '../../services/nutrition/nutritionData.js';
import { ApiError } from '../../utils/ApiError.js';
import { todayKey } from '../../utils/dates.js';
import { createLogger } from '../../utils/logger.js';

const log = createLogger('nutrition');

const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

/**
 * POST /api/ai/food/scan (image)
 * 1. The vision model lists visible foods and estimates portions.
 * 2. Each item is matched to USDA FoodData Central for reliable per-100 g values;
 *    the model's own estimate is only used when USDA has no match.
 * Nothing is saved — the member reviews and confirms first. The photo is never stored.
 */
export async function scanFood(req, res) {
  const { data } = await generateJSON({
    task: 'food_scan',
    userId: req.user._id,
    images: [toImagePart(req.file)],
    timeoutMs: 60_000,
    maxTokens: 2500,
    temperature: 0.2,
    system: COACH_PERSONA,
    messages: [
      {
        role: 'user',
        content: `Identify each distinct food or drink visible in this photo and estimate the portion weight in grams that one person would eat.
For packaged products, tubs, bottles or whole containers (e.g. a protein powder tub), estimate ONE typical serving, not the whole package.
If the photo does not show food or drink, reply {"notFood": true, "items": []}.
For each item give a short generic English search term suitable for the USDA database (e.g. "rice white cooked", "chicken curry", "naan bread") and your own per-100 g estimate as a fallback.
Reply with ONLY this JSON:
{"notFood": false, "items": [{"name": string, "searchTerm": string, "grams": number, "confidence": "high|medium|low", "estimatePer100g": {"calories": number, "protein": number, "carbs": number, "fat": number}}], "notes": string}`,
      },
    ],
  });

  if (data.notFood || !Array.isArray(data.items) || data.items.length === 0) {
    return res.json({ items: [], notFood: true, notes: "We couldn't spot any food in that photo. Try a clearer, closer shot." });
  }

  const items = await Promise.all(
    data.items.slice(0, 8).map(async (item) => {
      const grams = Math.round(clamp(item.grams, 5, 2000));
      const searchTerm = sanitize(item.searchTerm || item.name, 80);
      const match = searchTerm ? (await searchUSDA(searchTerm, 3).catch(() => []))[0] : null;
      const estimate = item.estimatePer100g ?? {};
      const per100g = match
        ? match.per100g
        : {
            calories: clamp(estimate.calories, 0, 900),
            protein: clamp(estimate.protein, 0, 100),
            carbs: clamp(estimate.carbs, 0, 100),
            fat: clamp(estimate.fat, 0, 100),
          };
      return {
        name: sanitize(item.name, 120) || 'Food item',
        grams,
        confidence: ['high', 'medium', 'low'].includes(item.confidence) ? item.confidence : 'low',
        nutritionSource: match ? 'usda' : 'ai_estimate',
        matchedFood: match?.name ?? null,
        per100g,
        ...forPortion(per100g, grams),
      };
    }),
  );

  res.json({ items, notFood: false, notes: sanitize(data.notes, 300), isEstimate: true });
}

/** GET /api/ai/food/search?q= — USDA lookup for manual entries. */
export async function searchFood(req, res) {
  const foods = await searchUSDA(req.validatedQuery.q, 8).catch((err) => {
    log.error('USDA search failed', err);
    throw new ApiError(502, 'Food database is unavailable right now. You can still add the food manually.');
  });
  res.json({ foods });
}

/** GET /api/ai/food/barcode/:code — packaged products via Open Food Facts. */
export async function barcodeLookup(req, res) {
  if (!/^\d{6,14}$/.test(req.params.code)) throw ApiError.badRequest('Enter a valid barcode number');
  const product = await lookupBarcode(req.params.code).catch(() => null);
  if (!product) throw ApiError.notFound('Product not found. Try searching by name instead.');
  res.json({ product });
}

/** POST /api/ai/food/logs — saves confirmed foods (manual, searched or scanned). */
export async function addFoodLogs(req, res) {
  const date = req.body.date ?? todayKey();
  const docs = req.body.entries.map((entry) => ({
    user: req.user._id,
    date,
    mealType: entry.mealType,
    name: entry.name,
    grams: entry.grams,
    ...forPortion(entry.per100g, entry.grams),
    source: entry.source ?? 'manual',
    isEstimate: entry.source === 'scan',
  }));
  const logs = await FoodLog.insertMany(docs);
  res.status(201).json({ logs });
}

export async function deleteFoodLog(req, res) {
  const result = await FoodLog.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!result.deletedCount) throw ApiError.notFound('Food entry not found');
  res.json({ message: 'Food entry removed' });
}

/** GET /api/ai/tracker?date= — targets vs. consumed for one day, plus water. */
export async function getTracker(req, res) {
  const date = req.validatedQuery.date ?? todayKey();
  const [profile, logs, checkin] = await Promise.all([
    FitnessProfile.findOne({ user: req.user._id }).lean(),
    FoodLog.find({ user: req.user._id, date }).sort({ createdAt: 1 }),
    DailyCheckin.findOne({ user: req.user._id, date }).select('waterMl').lean(),
  ]);
  const targets = await getTargets(req.user._id, profile);
  const consumed = sumFood(logs);
  const round = (n) => Math.round(n * 10) / 10;

  res.json({
    date,
    targets,
    consumed: { calories: Math.round(consumed.calories), protein: round(consumed.protein), carbs: round(consumed.carbs), fat: round(consumed.fat) },
    remaining: targets ? Math.round(targets.calories - consumed.calories) : null,
    logs,
    water: {
      ml: checkin?.waterMl ?? 0,
      targetMl: profile ? Math.round(profile.weightKg * 35 / 250) * 250 : 2500,
    },
  });
}

/** POST /api/ai/water — adds (or with a negative amount, removes) water for today. */
export async function addWater(req, res) {
  const date = todayKey();
  const checkin = await DailyCheckin.findOneAndUpdate(
    { user: req.user._id, date },
    { $inc: { waterMl: req.body.amountMl }, $setOnInsert: { user: req.user._id, date } },
    { returnDocument: 'after', upsert: true },
  );
  if (checkin.waterMl < 0) {
    checkin.waterMl = 0;
    await checkin.save();
  }
  res.json({ waterMl: checkin.waterMl });
}
