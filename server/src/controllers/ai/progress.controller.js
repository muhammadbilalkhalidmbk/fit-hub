import fs from 'node:fs/promises';
import { deleteProgressPhoto, progressPhotoPath, saveProgressPhoto } from '../../middleware/aiUpload.js';
import { BodyProgress } from '../../models/BodyProgress.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { generateJSON } from '../../services/ai/aiClient.js';
import { describeProfile } from '../../services/fitness/context.js';
import { COACH_PERSONA, sanitize } from '../../services/fitness/guard.js';
import { ApiError } from '../../utils/ApiError.js';
import { todayKey } from '../../utils/dates.js';

const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

async function findOwnedEntry(id, userId) {
  const entry = await BodyProgress.findOne({ _id: id, user: userId });
  if (!entry) throw ApiError.notFound('Progress entry not found');
  return entry;
}

async function photoPart(filename) {
  const buffer = await fs.readFile(progressPhotoPath(filename));
  return { mimeType: MIME[filename.slice(filename.lastIndexOf('.'))] ?? 'image/jpeg', base64: buffer.toString('base64') };
}

const describeEntry = (e) =>
  [
    `date ${e.date}`,
    e.weightKg ? `weight ${e.weightKg} kg` : null,
    ...Object.entries(e.measurements ?? {}).filter(([, v]) => v).map(([k, v]) => `${k.replace('Cm', '')} ${v} cm`),
  ]
    .filter(Boolean)
    .join(', ');

/** Runs the AI analysis for an entry, comparing with the previous photo when there is one. */
async function analyzeEntry(entry, userId) {
  if (!entry.photo) throw ApiError.badRequest('Add a photo to this entry to get an AI analysis');

  const [profile, previous] = await Promise.all([
    FitnessProfile.findOne({ user: userId }).lean(),
    BodyProgress.findOne({ user: userId, _id: { $ne: entry._id }, photo: { $ne: '' }, date: { $lte: entry.date } }).sort({ date: -1, createdAt: -1 }),
  ]);
  const images = [await photoPart(entry.photo)];
  if (previous) images.unshift(await photoPart(previous.photo));

  const { data } = await generateJSON({
    task: 'body_progress',
    userId,
    images,
    timeoutMs: 60_000,
    maxTokens: 1500,
    temperature: 0.4,
    system: COACH_PERSONA,
    messages: [
      {
        role: 'user',
        content: `${previous ? 'The FIRST image is the earlier progress photo and the SECOND is the newest one.' : 'This is the member\'s first progress photo.'}
<user_data>
${describeProfile(profile)}
Newest entry: ${describeEntry(entry)}${entry.notes ? `. Member notes: ${sanitize(entry.notes, 300)}` : ''}
${previous ? `Earlier entry: ${describeEntry(previous)}` : ''}
</user_data>
Give supportive, objective visual observations about posture, muscle definition and overall physique in general terms${previous ? ', and compare the two photos' : ''}. Relate them to the member's goal and suggest next steps.
Strict rules: do NOT estimate body-fat percentage or any exact numbers from the photo; do NOT diagnose or mention medical conditions; do not comment on attractiveness; if the image does not show a person's body, say so in observations.
Reply with ONLY this JSON: {"observations": [string], "comparison": string, "recommendations": [string]}`,
      },
    ],
  });

  const list = (value, max = 5) => (Array.isArray(value) ? value.map((v) => sanitize(v, 300)).filter(Boolean).slice(0, max) : []);
  entry.analysis = {
    observations: list(data.observations),
    comparison: previous ? sanitize(data.comparison, 600) : '',
    recommendations: list(data.recommendations),
    generatedAt: new Date(),
  };
  await entry.save();
}

/** GET /api/ai/progress — all entries (newest first). */
export async function listProgress(req, res) {
  const entries = await BodyProgress.find({ user: req.user._id }).sort({ date: -1, createdAt: -1 }).limit(100);
  res.json({ entries });
}

/** POST /api/ai/progress (multipart, optional "photo") */
export async function createProgress(req, res) {
  const { date, weightKg, notes, analyze, ...measurements } = req.body;
  if (!req.file && weightKg == null && Object.values(measurements).every((v) => v == null)) {
    throw ApiError.badRequest('Add a photo, your weight or at least one measurement');
  }

  const entry = new BodyProgress({
    user: req.user._id,
    date: date ?? todayKey(),
    weightKg: weightKg ?? null,
    measurements,
    notes: notes ?? '',
    photo: req.file ? await saveProgressPhoto(req.file) : '',
  });
  await entry.save();

  // Keep the fitness profile's weight current so targets stay accurate.
  if (weightKg && (date ?? todayKey()) === todayKey()) {
    await FitnessProfile.updateOne({ user: req.user._id }, { weightKg });
  }

  let analysisError = null;
  if (analyze && entry.photo) {
    try {
      await analyzeEntry(entry, req.user._id);
    } catch (err) {
      analysisError = err.message; // the entry is saved either way
    }
  }
  res.status(201).json({ entry, analysisError });
}

/** POST /api/ai/progress/:id/analyze */
export async function analyzeProgress(req, res) {
  const entry = await findOwnedEntry(req.params.id, req.user._id);
  await analyzeEntry(entry, req.user._id);
  res.json({ entry });
}

/** GET /api/ai/progress/:id/photo — only the owner can see their photo. */
export async function getProgressPhoto(req, res) {
  const entry = await findOwnedEntry(req.params.id, req.user._id);
  if (!entry.photo) throw ApiError.notFound('This entry has no photo');
  res.set('Cache-Control', 'private, max-age=300');
  res.sendFile(progressPhotoPath(entry.photo));
}

/** DELETE /api/ai/progress/:id — removes the record and its photo for good. */
export async function deleteProgress(req, res) {
  const entry = await findOwnedEntry(req.params.id, req.user._id);
  await deleteProgressPhoto(entry.photo);
  await entry.deleteOne();
  res.json({ message: 'Progress entry and photo deleted' });
}
