import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { average, dailyNutrition, summariseCheckins, summariseNutrition, summariseWeight, summariseWorkouts } from '../../../src/services/fitness/weeklyStats.js';

describe('average', () => {
  it('rounds to one decimal place', () => assert.equal(average([1, 2, 2]), 1.7));
  it('returns null for an empty list', () => assert.equal(average([]), null));
  it('handles a single value', () => assert.equal(average([5]), 5));
});

describe('dailyNutrition / summariseNutrition', () => {
  const logs = [{ date: 'd1', calories: 1000.4, protein: 40.6 }, { date: 'd1', calories: 500, protein: 10 }];

  it('adds up a day and rounds the totals', () => {
    assert.deepEqual(dailyNutrition(['d1', 'd2'], logs), [
      { date: 'd1', calories: 1500, protein: 51, logged: true },
      { date: 'd2', calories: 0, protein: 0, logged: false },
    ]);
  });

  it('counts a day as on target at exactly +/-10% and not beyond', () => {
    const daily = [{ calories: 2200, protein: 1, logged: true }, { calories: 1800, protein: 1, logged: true }, { calories: 2201, protein: 1, logged: true }, { calories: 1799, protein: 1, logged: true }];
    assert.equal(summariseNutrition(daily, { calories: 2000 }).daysOnCalorieTarget, 2);
  });

  it('reports null target days when there are no targets', () => {
    assert.equal(summariseNutrition([{ calories: 1, protein: 1, logged: true }], null).daysOnCalorieTarget, null);
  });
});

describe('summariseWorkouts', () => {
  it('only counts completions inside the week and counts each date once as a session', () => {
    const plans = [{ isActive: false, completions: [{ date: '2026-12-07' }] }, { isActive: true, schedule: [{ isRest: true }, { isRest: false }], completions: [{ date: '2026-12-07' }, { date: '2026-12-13' }, { date: '2026-12-14' }] }];
    const result = summariseWorkouts({ plans, checkins: [], start: '2026-12-07', end: '2026-12-13' });
    assert.equal(result.sessionsCompleted, 2);
    assert.equal(result.exercisesCompleted, 3);
    assert.equal(result.plannedSessions, 1);
  });

  it('has no planned sessions without an active plan', () => {
    assert.equal(summariseWorkouts({ plans: [], checkins: [], start: 'a', end: 'b' }).plannedSessions, null);
  });
});

describe('summariseCheckins', () => {
  it('ignores pending check-ins for diet, sleep and energy but not for water', () => {
    const result = summariseCheckins([{ status: 'pending', waterMl: 500, sleepHours: 9 }, { status: 'completed', dietFollowed: 'no', sleepHours: 6, energyLevel: null, waterMl: 0 }]);
    assert.equal(result.completed, 1);
    assert.deepEqual(result.dietFollowed, { yes: 0, partly: 0, no: 1 });
    assert.equal(result.averageSleepHours, 6);
    assert.equal(result.averageEnergy, null);
    assert.equal(result.averageWaterMl, 500);
  });
});

describe('summariseWeight', () => {
  it('measures change from the last weigh-in before the week when there is one', () => {
    assert.equal(summariseWeight([{ weightKg: 79 }], { weightKg: 80 }).changeKg, -1);
  });

  it('has no change when start and end are the same entry', () => {
    const only = { weightKg: 70 };
    assert.equal(summariseWeight([only], null).changeKg, null);
  });

  it('has no start and end for an empty week', () => {
    assert.deepEqual(summariseWeight([], null), { start: null, end: null, changeKg: null, entries: [] });
  });
});
