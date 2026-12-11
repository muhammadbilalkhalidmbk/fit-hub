import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { getWeeklyReport } from '../../src/controllers/ai/checkins.controller.js';
import { BodyProgress } from '../../src/models/BodyProgress.js';
import { DailyCheckin } from '../../src/models/DailyCheckin.js';
import { DietPlan } from '../../src/models/DietPlan.js';
import { FitnessProfile } from '../../src/models/FitnessProfile.js';
import { FoodLog } from '../../src/models/FoodLog.js';
import { WorkoutPlan } from '../../src/models/WorkoutPlan.js';
import { dailyTargets } from '../../src/services/fitness/calculators.js';

afterEach(() => mock.restoreAll());

const lean = (value) => ({ lean: async () => value });
const profile = { sex: 'male', age: 30, heightCm: 180, weightKg: 80, targetWeightKg: 75, goal: 'lose_weight', activityLevel: 'moderate' };

/** Characterisation test: pins down the exact weekly report before and after refactoring. */
function stubData({ food = [], checkins = [], plans = [], weights = [], before = null, prof = profile, dietPlan = null } = {}) {
  mock.method(FitnessProfile, 'findOne', () => lean(prof));
  mock.method(FoodLog, 'find', () => lean(food));
  mock.method(DailyCheckin, 'find', () => lean(checkins));
  mock.method(WorkoutPlan, 'find', () => lean(plans));
  mock.method(DietPlan, 'findOne', () => ({ select: () => lean(dietPlan) }));
  mock.method(BodyProgress, 'find', () => ({ sort: () => ({ select: () => lean(weights) }) }));
  mock.method(BodyProgress, 'findOne', () => ({ sort: () => ({ select: () => lean(before) }) }));
}

const report = async (start = '2026-12-09') => {
  const res = { body: null, json(b) { this.body = b; } };
  await getWeeklyReport({ user: { _id: 'u1' }, validatedQuery: { start } }, res);
  return res.body.report;
};

describe('weekly report', () => {
  it('summarises a full week of nutrition, workouts, check-ins and weight', async () => {
    stubData({
      food: [
        { date: '2026-12-07', calories: 800, protein: 50 },
        { date: '2026-12-07', calories: 900, protein: 60 },
        { date: '2026-12-09', calories: 2400, protein: 120 },
      ],
      checkins: [
        { status: 'completed', workoutDone: true, dietFollowed: 'yes', sleepHours: 7, energyLevel: 4, waterMl: 2000 },
        { status: 'completed', workoutDone: false, dietFollowed: 'partly', sleepHours: 8, energyLevel: 3, waterMl: 1000 },
        { status: 'pending', waterMl: 0 },
      ],
      plans: [{ isActive: true, schedule: [{ isRest: false }, { isRest: true }, { isRest: false }], completions: [{ date: '2026-12-08' }, { date: '2026-12-08' }, { date: '2026-12-10' }, { date: '2026-11-01' }] }],
      weights: [{ date: '2026-12-07', weightKg: 80 }, { date: '2026-12-12', weightKg: 79.2 }],
      before: { date: '2026-11-30', weightKg: 80.5 },
    });
    const r = await report();
    const targets = dailyTargets(profile);

    assert.deepEqual(r.period, { start: '2026-12-07', end: '2026-12-13' });
    assert.deepEqual(r.goal, { goal: 'lose_weight', currentWeightKg: 80, targetWeightKg: 75 });
    assert.equal(r.targets.calories, targets.calories);
    assert.equal(r.targets.source, 'calculated');

    assert.equal(r.nutrition.daysLogged, 2);
    assert.equal(r.nutrition.averageCalories, 2050);
    assert.equal(r.nutrition.averageProtein, 115);
    assert.equal(r.nutrition.daysOnCalorieTarget, 1);
    assert.equal(r.nutrition.daily.length, 7);
    assert.deepEqual(r.nutrition.daily[0], { date: '2026-12-07', calories: 1700, protein: 110, logged: true });
    assert.deepEqual(r.nutrition.daily[1], { date: '2026-12-08', calories: 0, protein: 0, logged: false });

    assert.deepEqual(r.workouts, { sessionsCompleted: 2, exercisesCompleted: 3, plannedSessions: 2, checkinWorkouts: 1 });
    assert.deepEqual(r.checkins, {
      completed: 2,
      dietFollowed: { yes: 1, partly: 1, no: 0 },
      averageSleepHours: 7.5,
      averageEnergy: 3.5,
      averageWaterMl: 1500,
    });
    assert.equal(r.weight.start.weightKg, 80.5);
    assert.equal(r.weight.end.weightKg, 79.2);
    assert.equal(r.weight.changeKg, -1.3);
    assert.equal(r.weight.entries.length, 2);
  });

  it('handles a week with no data at all', async () => {
    stubData({ prof: null });
    const r = await report();
    assert.equal(r.goal, null);
    assert.equal(r.targets, null);
    assert.deepEqual(r.nutrition, { daysLogged: 0, averageCalories: null, averageProtein: null, daysOnCalorieTarget: null, daily: r.nutrition.daily });
    assert.deepEqual(r.workouts, { sessionsCompleted: 0, exercisesCompleted: 0, plannedSessions: null, checkinWorkouts: 0 });
    assert.equal(r.checkins.averageSleepHours, null);
    assert.deepEqual(r.weight, { start: null, end: null, changeKg: null, entries: [] });
  });

  it('prefers the active diet plan targets over calculated ones', async () => {
    stubData({ dietPlan: { targets: { calories: 2000, protein: 150, carbs: 200, fat: 60 } }, food: [{ date: '2026-12-07', calories: 2100, protein: 1 }] });
    const r = await report();
    assert.equal(r.targets.source, 'diet_plan');
    assert.equal(r.nutrition.daysOnCalorieTarget, 1); // 2100 is within 10% of 2000
  });

  it('uses the first weight of the week when there is no earlier weigh-in, and reports no change for a single entry', async () => {
    stubData({ weights: [{ date: '2026-12-08', weightKg: 70 }] });
    const r = await report();
    assert.equal(r.weight.changeKg, null);
    assert.equal(r.weight.start.weightKg, 70);
  });
});
