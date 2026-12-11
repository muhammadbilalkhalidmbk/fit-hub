/**
 * Pure helpers that turn a week of stored data into the weekly report.
 * No database access here, so they are easy to test.
 */

/** Share of the calorie target a day may miss by and still count as "on target". */
const ON_TARGET_TOLERANCE = 0.1;

/** Average rounded to one decimal place, or null when there is nothing to average. */
export const average = (values) =>
  values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;

const sumOf = (logs, field) => Math.round(logs.reduce((total, log) => total + log[field], 0));

/** Calories and protein per day, for the given list of day keys. */
export function dailyNutrition(days, foodLogs) {
  return days.map((date) => {
    const logs = foodLogs.filter((log) => log.date === date);
    return { date, calories: sumOf(logs, 'calories'), protein: sumOf(logs, 'protein'), logged: logs.length > 0 };
  });
}

export function summariseNutrition(daily, targets) {
  const loggedDays = daily.filter((day) => day.logged);
  const withinTarget = (day) => Math.abs(day.calories - targets.calories) <= targets.calories * ON_TARGET_TOLERANCE;
  return {
    daysLogged: loggedDays.length,
    averageCalories: average(loggedDays.map((day) => day.calories)),
    averageProtein: average(loggedDays.map((day) => day.protein)),
    daysOnCalorieTarget: targets ? loggedDays.filter(withinTarget).length : null,
    daily,
  };
}

export function summariseWorkouts({ plans, checkins, start, end }) {
  const completions = plans.flatMap((plan) => plan.completions).filter((c) => c.date >= start && c.date <= end);
  const activePlan = plans.find((plan) => plan.isActive);
  return {
    sessionsCompleted: new Set(completions.map((c) => c.date)).size,
    exercisesCompleted: completions.length,
    plannedSessions: activePlan ? activePlan.schedule.filter((day) => !day.isRest).length : null,
    checkinWorkouts: checkins.filter((c) => c.status === 'completed' && c.workoutDone).length,
  };
}

export function summariseCheckins(checkins) {
  const completed = checkins.filter((c) => c.status === 'completed');
  const countDiet = (answer) => completed.filter((c) => c.dietFollowed === answer).length;
  return {
    completed: completed.length,
    dietFollowed: { yes: countDiet('yes'), partly: countDiet('partly'), no: countDiet('no') },
    averageSleepHours: average(completed.filter((c) => c.sleepHours != null).map((c) => c.sleepHours)),
    averageEnergy: average(completed.filter((c) => c.energyLevel != null).map((c) => c.energyLevel)),
    averageWaterMl: average(checkins.filter((c) => c.waterMl > 0).map((c) => c.waterMl)),
  };
}

/** Weight at the start and end of the week; the last weigh-in before the week is the starting point. */
export function summariseWeight(weights, lastWeightBefore) {
  const start = lastWeightBefore ?? weights[0] ?? null;
  const end = weights.at(-1) ?? null;
  const changed = start && end && start !== end;
  return {
    start,
    end,
    changeKg: changed ? Math.round((end.weightKg - start.weightKg) * 10) / 10 : null,
    entries: weights,
  };
}
