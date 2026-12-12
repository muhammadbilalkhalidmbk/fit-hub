import { aiConfig } from '../../config/ai.js';

/**
 * Reliable nutrition data sources:
 * - USDA FoodData Central for generic foods (per 100 g values)
 * - Open Food Facts for packaged products by barcode
 * Results are cached in memory for an hour to stay well inside API limits.
 */

const CACHE_TTL_MS = 60 * 60 * 1000;
const cache = new Map();

async function cached(key, load) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await load();
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
  if (cache.size > 500) cache.delete(cache.keys().next().value); // simple size cap
  return value;
}

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

/** GET JSON with one retry — USDA occasionally drops or delays a request. */
async function fetchWithRetry(url, attempts = 2) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
      if (response.status === 400) return { foods: [] }; // USDA rejects very short/odd queries: treat as no match
      if (!response.ok) throw new Error(`USDA request failed (${response.status})`);
      return await response.json();
    } catch (err) {
      if (attempt >= attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

/** USDA nutrient numbers: energy (kcal), protein, fat, carbohydrate. */
const NUTRIENTS = { calories: ['208', '957', '958'], protein: ['203'], fat: ['204'], carbs: ['205'] };

function readUSDANutrients(food) {
  const byNumber = Object.fromEntries((food.foodNutrients ?? []).map((n) => [String(n.nutrientNumber), n]));
  const pick = (numbers) => numbers.map((num) => byNumber[num]).find((n) => n && n.unitName?.toUpperCase() !== 'KJ')?.value ?? 0;
  return {
    calories: round1(pick(NUTRIENTS.calories)),
    protein: round1(pick(NUTRIENTS.protein)),
    carbs: round1(pick(NUTRIENTS.carbs)),
    fat: round1(pick(NUTRIENTS.fat)),
  };
}

/** Search USDA for generic foods. Returns per-100 g nutrition. */
export async function searchUSDA(query, pageSize = 6) {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return cached(`usda:${term}:${pageSize}`, async () => {
    const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
    url.search = new URLSearchParams({
      query: term,
      pageSize: String(pageSize),
      dataType: 'Foundation,SR Legacy,Survey (FNDDS)',
      api_key: aiConfig.usdaApiKey,
    });
    const data = await fetchWithRetry(url);
    return (data.foods ?? [])
      .map((food) => ({
        source: 'usda',
        fdcId: food.fdcId,
        name: food.description.charAt(0) + food.description.slice(1).toLowerCase(),
        per100g: readUSDANutrients(food),
      }))
      .filter((food) => food.per100g.calories > 0);
  });
}

/** Look up a packaged product by barcode on Open Food Facts. */
export async function lookupBarcode(barcode) {
  return cached(`off:${barcode}`, async () => {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,brands,nutriments`,
      { headers: { 'User-Agent': 'FitHub/2.0 (fitness marketplace)' }, signal: AbortSignal.timeout(10_000) },
    );
    if (!response.ok) return null;
    const data = await response.json();
    const product = data.product;
    if (!product?.product_name) return null;
    const n = product.nutriments ?? {};
    return {
      source: 'barcode',
      barcode,
      name: product.product_name,
      brand: product.brands ?? '',
      per100g: {
        calories: round1(n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : 0)),
        protein: round1(n.proteins_100g),
        carbs: round1(n.carbohydrates_100g),
        fat: round1(n.fat_100g),
      },
    };
  });
}

/** Scales per-100 g values to a portion. */
export function forPortion(per100g, grams) {
  const factor = grams / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
  };
}
