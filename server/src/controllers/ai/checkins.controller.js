import { BodyProgress } from '../../models/BodyProgress.js';
import { DailyCheckin } from '../../models/DailyCheckin.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { FoodLog } from '../../models/FoodLog.js';
import { WorkoutPlan } from '../../models/WorkoutPlan.js';
import { generate, generateJSON } from '../../services/ai/aiClient.js';
import { buildMemberContext, getTargets } from '../../services/fitness/context.js';
import { buildFollowUpPrompt } from '../../services/fitness/followUps.js';
import { COACH_PERSONA, sanitize } from '../../services/fitness/guard.js';
import { addDays, dayRange, todayKey, weekStart } from '../../utils/dates.js';

/* ---------------- Daily check-ins ---------------- */

/** GET /api/ai/checkins/today — today's follow-up (created on demand if the scheduler hasn't yet). */
export async function getTodayCheckin(req, res) {
  const date = todayKey();
  let checkin = await DailyCheckin.findOne({ user: req.user._id, date });
  if (!checkin || !checkin.prompt) {
    const prompt = await buildFollowUpPrompt(req.user._id);
    checkin = await DailyCheckin.findOneAndUpdate(
      { user: req.user._id, date },
      { $set: { prompt }, $setOnInsert: { user: req.user._id, date } },
      { returnDocument: 'after', upsert: true },
    );
  }
  res.json({ checkin });
}

/** GET /api/ai/checkins — the last 30 days. */
export async function listCheckins(req, res) {
  const checkins = await DailyCheckin.find({ user: req.user._id, date: { $gte: addDays(todayKey(), -29) } }).sort({ date: -1 });
  res.json({ checkins });
}

/** POST /api/ai/checkins/today — saves the answers and returns personalised AI feedback. */
export async function submitCheckin(req, res) {
  const date = todayKey();
  const { waterMl, ...answers } = req.body;
  const update = { ...answers, status: 'completed', completedAt: new Date() };
  if (waterMl != null) update.waterMl = waterMl;

  const checkin = await DailyCheckin.findOneAndUpdate(
    { user: req.user._id, date },
    { $set: update, $setOnInsert: { user: req.user._id, date } },
    { returnDocument: 'after', upsert: true, runValidators: true },
  );

  try {
    const context = await buildMemberContext(req.user._id);
    const result = await generate({
      task: 'daily_checkin',
      userId: req.user._id,
      maxTokens: 500,
      temperature: 0.8,
      system: `${COACH_PERSONA}\n${context.text}`,
      messages: [
        {
          role: 'user',
          content: `Today's check-in answers:
<user_data>
Workout completed: ${checkin.workoutDone ? 'yes' : 'no'}. Diet followed: ${checkin.dietFollowed}. Sleep: ${checkin.sleepHours} h. Energy: ${checkin.energyLevel}/5. Water: ${checkin.waterMl} ml. Notes: ${sanitize(checkin.notes, 300) || 'none'}
</user_data>
Write a short, warm, personalised follow-up (3–5 sentences): acknowledge what went well, give one or two specific tips for tomorrow based on their data and goal. No headings.`,
        },
      ],
    });
    checkin.aiMessage = result.text;
  } catch {
    checkin.aiMessage = 'Thanks for checking in! Your answers are saved — keep showing up, consistency is what drives results.';
  }
  await checkin.save();
  res.json({ checkin });
}

/* ---------------- Weekly reports ---------------- */

const avg = (values) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null);

/** Builds the weekly statistics from stored data only. */
async function buildWeeklyStats(userId, start) {
  const days = dayRange(start, 7);
  const end = days[6];

  const [profile, foodLogs, checkins, plans, weights, lastWeightBefore] = await Promise.all([
    FitnessProfile.findOne({ user: userId }).lean(),
    FoodLog.find({ user: userId, date: { $gte: start, $lte: end } }).lean(),
    DailyCheckin.find({ user: userId, date: { $gte: start, $lte: end } }).lean(),
    WorkoutPlan.find({ user: userId, $or: [{ isActive: true }, { 'completions.date': { $gte: start, $lte: end } }] }).lean(),
    BodyProgress.find({ user: userId, weightKg: { $ne: null }, date: { $gte: start, $lte: end } }).sort({ date: 1 }).select('date weightKg').lean(),
    BodyProgress.findOne({ user: userId, weightKg: { $ne: null }, date: { $lt: start } }).sort({ date: -1 }).select('date weightKg').lean(),
  ]);
  const targets = await getTargets(userId, profile);

  const daily = days.map((date) => {
    const logs = foodLogs.filter((l) => l.date === date);
    return {
      date,
      calories: Math.round(logs.reduce((s, l) => s + l.calories, 0)),
      protein: Math.round(logs.reduce((s, l) => s + l.protein, 0)),
      logged: logs.length > 0,
    };
  });
  const loggedDays = daily.filter((d) => d.logged);
  const onTarget = targets ? loggedDays.filter((d) => Math.abs(d.calories - targets.calories) <= targets.calories * 0.1).length : null;

  const completions = plans.flatMap((p) => p.completions).filter((c) => c.date >= start && c.date <= end);
  const activePlan = plans.find((p) => p.isActive);
  const completedCheckins = checkins.filter((c) => c.status === 'completed');

  const firstWeight = lastWeightBefore ?? weights[0] ?? null;
  const lastWeight = weights.at(-1) ?? null;

  return {
    period: { start, end },
    goal: profile ? { goal: profile.goal, currentWeightKg: profile.weightKg, targetWeightKg: profile.targetWeightKg } : null,
    targets,
    nutrition: {
      daysLogged: loggedDays.length,
      averageCalories: avg(loggedDays.map((d) => d.calories)),
      averageProtein: avg(loggedDays.map((d) => d.protein)),
      daysOnCalorieTarget: onTarget,
      daily,
    },
    workouts: {
      sessionsCompleted: new Set(completions.map((c) => c.date)).size,
      exercisesCompleted: completions.length,
      plannedSessions: activePlan ? activePlan.schedule.filter((d) => !d.isRest).length : null,
      checkinWorkouts: completedCheckins.filter((c) => c.workoutDone).length,
    },
    checkins: {
      completed: completedCheckins.length,
      dietFollowed: {
        yes: completedCheckins.filter((c) => c.dietFollowed === 'yes').length,
        partly: completedCheckins.filter((c) => c.dietFollowed === 'partly').length,
        no: completedCheckins.filter((c) => c.dietFollowed === 'no').length,
      },
      averageSleepHours: avg(completedCheckins.filter((c) => c.sleepHours != null).map((c) => c.sleepHours)),
      averageEnergy: avg(completedCheckins.filter((c) => c.energyLevel != null).map((c) => c.energyLevel)),
      averageWaterMl: avg(checkins.filter((c) => c.waterMl > 0).map((c) => c.waterMl)),
    },
    weight: {
      start: firstWeight,
      end: lastWeight,
      changeKg: firstWeight && lastWeight && firstWeight !== lastWeight ? Math.round((lastWeight.weightKg - firstWeight.weightKg) * 10) / 10 : null,
      entries: weights,
    },
  };
}

const resolveStart = (query) => weekStart(query.start ?? todayKey());

/** GET /api/ai/reports/weekly?start=YYYY-MM-DD */
export async function getWeeklyReport(req, res) {
  res.json({ report: await buildWeeklyStats(req.user._id, resolveStart(req.validatedQuery)) });
}

/** POST /api/ai/reports/weekly/insights?start= — AI recommendations based only on the real stats. */
export async function getWeeklyInsights(req, res) {
  const report = await buildWeeklyStats(req.user._id, resolveStart(req.validatedQuery));
  const { daily, ...nutrition } = report.nutrition;

  const { data } = await generateJSON({
    task: 'weekly_report',
    userId: req.user._id,
    maxTokens: 1200,
    temperature: 0.5,
    system: COACH_PERSONA,
    messages: [
      {
        role: 'user',
        content: `Here are the member's real statistics for the week ${report.period.start} to ${report.period.end}:
<user_data>
${JSON.stringify({ ...report, nutrition, weight: { ...report.weight, entries: undefined } })}
</user_data>
Write a weekly review. Only use the numbers given — never invent statistics. If data is missing (null or 0 days logged), say so kindly and encourage tracking.
Reply with ONLY this JSON: {"summary": string, "wins": [string], "improvements": [string], "recommendations": [string]}`,
      },
    ],
  });

  const list = (value) => (Array.isArray(value) ? value.map((v) => sanitize(v, 300)).filter(Boolean).slice(0, 5) : []);
  res.json({
    insights: {
      summary: sanitize(data.summary, 800),
      wins: list(data.wins),
      improvements: list(data.improvements),
      recommendations: list(data.recommendations),
    },
  });
}
