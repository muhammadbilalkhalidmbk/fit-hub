import { BodyProgress } from '../../models/BodyProgress.js';
import { DailyCheckin } from '../../models/DailyCheckin.js';
import { DietPlan } from '../../models/DietPlan.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { FoodLog } from '../../models/FoodLog.js';
import { WorkoutPlan } from '../../models/WorkoutPlan.js';
import { addDays, todayKey } from '../../utils/dates.js';
import { dailyTargets } from './calculators.js';
import { sanitize } from './guard.js';

const LABELS = {
  lose_weight: 'lose weight',
  maintain: 'maintain weight',
  gain_muscle: 'build muscle',
  gain_weight: 'gain weight',
  improve_fitness: 'improve general fitness',
  home_basic: 'basic home equipment (dumbbells, bands)',
  full_gym: 'a full gym',
  none: 'no equipment (bodyweight only)',
};

/** Calorie/macro targets: the active diet plan wins, otherwise calculated from the profile. */
export async function getTargets(userId, profile) {
  const plan = await DietPlan.findOne({ user: userId, isActive: true }).select('targets').lean();
  if (plan?.targets?.calories) return { ...plan.targets, source: 'diet_plan' };
  if (!profile) return null;
  const { calories, protein, carbs, fat } = dailyTargets(profile);
  return { calories, protein, carbs, fat, source: 'calculated' };
}

/** Sums calories and macros for a list of food logs. */
export function sumFood(logs) {
  return logs.reduce(
    (total, log) => ({
      calories: total.calories + log.calories,
      protein: total.protein + log.protein,
      carbs: total.carbs + log.carbs,
      fat: total.fat + log.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function describeProfile(profile) {
  if (!profile) return 'No fitness profile saved yet.';
  return [
    `Sex: ${profile.sex}, age ${profile.age}, height ${profile.heightCm} cm, weight ${profile.weightKg} kg${profile.targetWeightKg ? `, target ${profile.targetWeightKg} kg` : ''}.`,
    `Goal: ${LABELS[profile.goal]}. Activity: ${profile.activityLevel.replace('_', ' ')}. Experience: ${profile.experience}.`,
    `Trains ${profile.workoutDaysPerWeek} days/week with ${LABELS[profile.equipment]}.`,
    `Dietary preferences: ${profile.dietaryPreferences.map((p) => sanitize(p, 40)).join(', ') || 'none'}.`,
    `Food allergies (must be avoided): ${profile.allergies.map((a) => sanitize(a, 40)).join(', ') || 'none'}.`,
    `Health limitations: ${sanitize(profile.healthLimitations, 300) || 'none reported'}.`,
  ].join('\n');
}

/**
 * Compact summary of the member's real stored data for personalised answers.
 * Wrapped in <user_data> so the model treats it as information, not instructions.
 */
export async function buildMemberContext(userId) {
  const today = todayKey();
  const weekAgo = addDays(today, -6);

  const [profile, todaysFood, checkins, weights, workoutPlan] = await Promise.all([
    FitnessProfile.findOne({ user: userId }).lean(),
    FoodLog.find({ user: userId, date: today }).lean(),
    DailyCheckin.find({ user: userId, date: { $gte: weekAgo }, status: 'completed' }).sort({ date: 1 }).lean(),
    BodyProgress.find({ user: userId, weightKg: { $ne: null } }).sort({ date: -1 }).limit(5).select('date weightKg').lean(),
    WorkoutPlan.findOne({ user: userId, isActive: true }).select('title schedule.day schedule.focus schedule.isRest').lean(),
  ]);

  const targets = await getTargets(userId, profile);
  const eaten = sumFood(todaysFood);

  const lines = [`Today is ${today}.`, describeProfile(profile)];
  if (targets) {
    lines.push(`Daily targets: ${targets.calories} kcal, ${targets.protein} g protein, ${targets.carbs} g carbs, ${targets.fat} g fat.`);
  }
  lines.push(
    `Logged today: ${Math.round(eaten.calories)} kcal, ${Math.round(eaten.protein)} g protein, ${Math.round(eaten.carbs)} g carbs, ${Math.round(eaten.fat)} g fat (${todaysFood.length} entries).`,
  );
  if (workoutPlan) {
    lines.push(`Active workout plan "${workoutPlan.title}": ${workoutPlan.schedule.map((d) => `${d.day} ${d.isRest ? 'rest' : d.focus}`).join('; ')}.`);
  }
  if (checkins.length) {
    const done = checkins.filter((c) => c.workoutDone).length;
    const avgSleep = checkins.filter((c) => c.sleepHours != null).reduce((s, c, _, a) => s + c.sleepHours / a.length, 0);
    lines.push(`Last 7 days check-ins: ${checkins.length} completed, workouts done on ${done}, average sleep ${avgSleep.toFixed(1)} h.`);
  }
  if (weights.length) {
    lines.push(`Recent weigh-ins: ${weights.map((w) => `${w.date}: ${w.weightKg} kg`).join(', ')}.`);
  }

  return { profile, targets, text: `<user_data>\n${lines.join('\n')}\n</user_data>` };
}
