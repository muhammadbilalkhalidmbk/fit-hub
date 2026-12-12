import { DietPlan } from '../../models/DietPlan.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { WorkoutPlan } from '../../models/WorkoutPlan.js';
import { generateJSON } from '../../services/ai/aiClient.js';
import { dailyTargets } from '../../services/fitness/calculators.js';
import { describeProfile } from '../../services/fitness/context.js';
import { COACH_PERSONA, sanitize } from '../../services/fitness/guard.js';
import { ApiError } from '../../utils/ApiError.js';
import { addDays, todayKey } from '../../utils/dates.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const PLAN_TIMEOUT_MS = 90_000;

const num = (value, { min = 0, max = 10_000 } = {}) => Math.min(max, Math.max(min, Math.round(Number(value) || 0)));
const str = (value, max = 300) => sanitize(value ?? '', max);
const strings = (value, maxItems = 6, max = 200) => (Array.isArray(value) ? value.map((v) => str(v, max)).filter(Boolean).slice(0, maxItems) : []);

async function requireProfile(userId) {
  const profile = await FitnessProfile.findOne({ user: userId }).lean();
  if (!profile) {
    throw ApiError.badRequest('Please complete your fitness profile first so the plan can be personalised.', { code: 'PROFILE_REQUIRED' });
  }
  return profile;
}

/** Makes plan ownership checks impossible to forget. */
async function findOwned(Model, id, userId) {
  const doc = await Model.findOne({ _id: id, user: userId });
  if (!doc) throw ApiError.notFound('Plan not found');
  return doc;
}

/* ---------------- Diet plans ---------------- */

function normalizeDietPlan(raw, targets) {
  const days = DAYS.map((day, index) => {
    const source = raw.days?.find((d) => String(d.day).toLowerCase() === day.toLowerCase()) ?? raw.days?.[index] ?? {};
    const meals = (source.meals ?? [])
      .filter((meal) => MEAL_TYPES.includes(String(meal.type).toLowerCase()))
      .slice(0, 6)
      .map((meal) => ({
        type: String(meal.type).toLowerCase(),
        name: str(meal.name, 120) || 'Meal',
        description: str(meal.description, 400),
        calories: num(meal.calories, { max: 3000 }),
        protein: num(meal.protein, { max: 300 }),
        carbs: num(meal.carbs, { max: 500 }),
        fat: num(meal.fat, { max: 300 }),
        alternatives: strings(meal.alternatives, 3, 120),
      }));
    return { day, meals };
  });
  if (days.every((d) => d.meals.length === 0)) throw new ApiError(502, 'The AI returned an empty plan. Please try again.');
  return { title: str(raw.title, 100) || 'My weekly meal plan', targets, days, tips: strings(raw.tips, 6) };
}

/** POST /api/ai/diet-plans/generate */
export async function generateDietPlan(req, res) {
  const profile = await requireProfile(req.user._id);
  const { calories, protein, carbs, fat } = dailyTargets(profile);
  const targets = { calories, protein, carbs, fat };
  const notes = str(req.body.notes, 300);

  const { data, provider } = await generateJSON({
    task: 'diet_plan',
    userId: req.user._id,
    timeoutMs: PLAN_TIMEOUT_MS,
    maxTokens: 9000,
    temperature: 0.7,
    system: COACH_PERSONA,
    messages: [
      {
        role: 'user',
        content: `Create a 7-day meal plan for this member.
<user_data>
${describeProfile(profile)}
Daily targets (use these exactly): ${calories} kcal, ${protein} g protein, ${carbs} g carbs, ${fat} g fat.
Extra wishes: ${notes || 'none'}
</user_data>
Rules: strictly exclude every listed allergen; respect dietary preferences; prefer affordable foods common in Pakistan; each day has breakfast, lunch, dinner and 1–2 snacks whose totals are close to the daily targets; give realistic portion sizes in the description; give 2 alternatives per meal.
Reply with ONLY this JSON:
{"title": string, "days": [{"day": "Monday", "meals": [{"type": "breakfast|lunch|dinner|snack", "name": string, "description": string, "calories": number, "protein": number, "carbs": number, "fat": number, "alternatives": [string]}]}], "tips": [string]}`,
      },
    ],
  });

  const plan = normalizeDietPlan(data, targets);
  await DietPlan.updateMany({ user: req.user._id, isActive: true }, { isActive: false });
  const saved = await DietPlan.create({ ...plan, user: req.user._id, requestNotes: notes, provider, isActive: true });
  res.status(201).json({ plan: saved });
}

export async function listDietPlans(req, res) {
  const plans = await DietPlan.find({ user: req.user._id }).select('title targets isActive createdAt').sort({ createdAt: -1 }).limit(20);
  res.json({ plans });
}

export async function getDietPlan(req, res) {
  const plan =
    req.params.id === 'active'
      ? await DietPlan.findOne({ user: req.user._id, isActive: true })
      : await findOwned(DietPlan, req.params.id, req.user._id);
  res.json({ plan });
}

/** PATCH /api/ai/diet-plans/:id — rename or make this the active plan. */
export async function updateDietPlan(req, res) {
  const plan = await findOwned(DietPlan, req.params.id, req.user._id);
  if (req.body.isActive) await DietPlan.updateMany({ user: req.user._id, _id: { $ne: plan._id } }, { isActive: false });
  Object.assign(plan, req.body);
  await plan.save();
  res.json({ plan });
}

export async function deleteDietPlan(req, res) {
  const plan = await findOwned(DietPlan, req.params.id, req.user._id);
  await plan.deleteOne();
  res.json({ message: 'Diet plan deleted' });
}

/* ---------------- Workout plans ---------------- */

function normalizeWorkoutPlan(raw) {
  const schedule = DAYS.map((day, index) => {
    const source = raw.schedule?.find((d) => String(d.day).toLowerCase() === day.toLowerCase()) ?? raw.schedule?.[index] ?? {};
    const exercises = (source.exercises ?? []).slice(0, 10).map((exercise) => ({
      name: str(exercise.name, 100) || 'Exercise',
      muscles: strings(exercise.muscles, 5, 40),
      sets: num(exercise.sets, { min: 1, max: 10 }),
      reps: str(exercise.reps, 30) || '10',
      restSeconds: num(exercise.restSeconds, { min: 0, max: 600 }),
      instructions: str(exercise.instructions, 400),
    }));
    const isRest = Boolean(source.isRest) || exercises.length === 0;
    return { day, focus: isRest ? 'Rest & recovery' : str(source.focus, 80) || 'Training', isRest, exercises: isRest ? [] : exercises };
  });
  if (schedule.every((d) => d.isRest)) throw new ApiError(502, 'The AI returned an empty plan. Please try again.');
  return { title: str(raw.title, 100) || 'My weekly training plan', summary: str(raw.summary, 400), schedule, tips: strings(raw.tips, 6) };
}

/** POST /api/ai/workout-plans/generate */
export async function generateWorkoutPlan(req, res) {
  const profile = await requireProfile(req.user._id);
  const notes = str(req.body.notes, 300);

  const { data, provider } = await generateJSON({
    task: 'workout_plan',
    userId: req.user._id,
    timeoutMs: PLAN_TIMEOUT_MS,
    maxTokens: 8000,
    temperature: 0.6,
    system: COACH_PERSONA,
    messages: [
      {
        role: 'user',
        content: `Create a 7-day workout schedule for this member.
<user_data>
${describeProfile(profile)}
Extra wishes: ${notes || 'none'}
</user_data>
Rules: exactly ${profile.workoutDaysPerWeek} training days and the rest are rest days (isRest true, no exercises); only use the available equipment; match the experience level; avoid movements that could aggravate the listed health limitations and include safer alternatives; balance muscle groups and allow recovery between hard sessions; 4–7 exercises per training day with clear form instructions.
Reply with ONLY this JSON:
{"title": string, "summary": string, "schedule": [{"day": "Monday", "focus": string, "isRest": boolean, "exercises": [{"name": string, "muscles": [string], "sets": number, "reps": string, "restSeconds": number, "instructions": string}]}], "tips": [string]}`,
      },
    ],
  });

  const plan = normalizeWorkoutPlan(data);
  await WorkoutPlan.updateMany({ user: req.user._id, isActive: true }, { isActive: false });
  const saved = await WorkoutPlan.create({ ...plan, user: req.user._id, requestNotes: notes, provider, isActive: true });
  res.status(201).json({ plan: saved });
}

export async function listWorkoutPlans(req, res) {
  const plans = await WorkoutPlan.find({ user: req.user._id }).select('title summary isActive createdAt').sort({ createdAt: -1 }).limit(20);
  res.json({ plans });
}

export async function getWorkoutPlan(req, res) {
  const plan =
    req.params.id === 'active'
      ? await WorkoutPlan.findOne({ user: req.user._id, isActive: true })
      : await findOwned(WorkoutPlan, req.params.id, req.user._id);
  res.json({ plan });
}

export async function updateWorkoutPlan(req, res) {
  const plan = await findOwned(WorkoutPlan, req.params.id, req.user._id);
  if (req.body.isActive) await WorkoutPlan.updateMany({ user: req.user._id, _id: { $ne: plan._id } }, { isActive: false });
  Object.assign(plan, req.body);
  await plan.save();
  res.json({ plan });
}

export async function deleteWorkoutPlan(req, res) {
  const plan = await findOwned(WorkoutPlan, req.params.id, req.user._id);
  await plan.deleteOne();
  res.json({ message: 'Workout plan deleted' });
}

/** POST /api/ai/workout-plans/:id/complete — toggles an exercise as done for a date. */
export async function toggleExercise(req, res) {
  const plan = await findOwned(WorkoutPlan, req.params.id, req.user._id);
  const date = req.body.date ?? todayKey();
  const exercise = plan.schedule.flatMap((day) => day.exercises).find((e) => e._id.equals(req.body.exerciseId));
  if (!exercise) throw ApiError.badRequest('That exercise is not part of this plan');

  const index = plan.completions.findIndex((c) => c.date === date && c.exerciseId.equals(exercise._id));
  if (index >= 0) plan.completions.splice(index, 1);
  else plan.completions.push({ date, exerciseId: exercise._id, exerciseName: exercise.name });
  await plan.save();
  res.json({ completed: index < 0, completions: plan.completions.filter((c) => c.date === date) });
}

/** GET /api/ai/workout-history — completed exercises per day, last 60 days, across plans. */
export async function getWorkoutHistory(req, res) {
  const since = addDays(todayKey(), -59);
  const rows = await WorkoutPlan.aggregate([
    { $match: { user: req.user._id } },
    { $unwind: '$completions' },
    { $match: { 'completions.date': { $gte: since } } },
    {
      $group: {
        _id: '$completions.date',
        exercises: { $push: '$completions.exerciseName' },
        plan: { $first: '$title' },
      },
    },
    { $sort: { _id: -1 } },
  ]);
  res.json({ history: rows.map((row) => ({ date: row._id, plan: row.plan, exercises: row.exercises })) });
}
