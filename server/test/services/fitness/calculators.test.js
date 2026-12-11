import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACTIVITY_FACTORS, bmi, bmr, dailyTargets, fullAssessment } from '../../../src/services/fitness/calculators.js';

describe('bmi', () => {
  it('computes the value to one decimal place', () => {
    assert.equal(bmi(70, 175).value, 22.9);
  });

  // Category boundaries: 18.5, 25 and 30 (values chosen to land on either side).
  const cases = [
    ['well below 18.5', 45, 170, 'Underweight'],
    ['just below 18.5 (18.4 on screen)', 53.2, 170, 'Underweight'],
    ['18.5 on screen', 53.5, 170, 'Healthy weight'],
    ['healthy', 70, 175, 'Healthy weight'],
    ['24.9 on screen', 72, 170, 'Healthy weight'],
    ['25.0 on screen', 72.3, 170, 'Overweight'],
    ['29.9 on screen', 86.5, 170, 'Overweight'],
    ['30.0 on screen', 86.7, 170, 'Obese'],
    ['clearly obese', 120, 170, 'Obese'],
  ];
  for (const [name, weight, height, category] of cases) {
    it(`${name} (${weight}kg, ${height}cm) is ${category}`, () => assert.equal(bmi(weight, height).category, category));
  }

  it('labels the rounded number that the user sees', () => {
    const result = bmi(86.69, 170); // 29.996 rounds to 30.0 on screen
    assert.equal(result.value, 30);
    assert.equal(result.category, 'Obese');
  });
});

describe('bmr (Mifflin-St Jeor)', () => {
  it('matches the formula for a man', () => {
    assert.equal(bmr({ sex: 'male', age: 30, heightCm: 180, weightKg: 80 }), 1780);
  });

  it('is 166 kcal lower for a woman of the same size', () => {
    const base = { age: 30, heightCm: 180, weightKg: 80 };
    assert.equal(bmr({ ...base, sex: 'male' }) - bmr({ ...base, sex: 'female' }), 166);
  });
});

describe('dailyTargets', () => {
  const person = { sex: 'male', age: 30, heightCm: 180, weightKg: 80 };

  it('uses the moderate activity factor and maintenance goal by default', () => {
    const targets = dailyTargets(person);
    assert.equal(targets.tdee, Math.round(1780 * ACTIVITY_FACTORS.moderate));
    assert.equal(targets.calories, 2760);
  });

  it('subtracts 500 kcal to lose weight and adds to gain', () => {
    const maintain = dailyTargets(person).calories;
    assert.equal(dailyTargets({ ...person, goal: 'lose_weight' }).calories, maintain - 500);
    assert.ok(dailyTargets({ ...person, goal: 'gain_muscle' }).calories > maintain);
    assert.ok(dailyTargets({ ...person, goal: 'gain_weight' }).calories > dailyTargets({ ...person, goal: 'gain_muscle' }).calories);
  });

  it('never goes below the safe floor (1500 men, 1200 women)', () => {
    const tiny = { age: 70, heightCm: 140, weightKg: 35, activityLevel: 'sedentary', goal: 'lose_weight' };
    assert.equal(dailyTargets({ ...tiny, sex: 'male' }).calories, 1500);
    assert.equal(dailyTargets({ ...tiny, sex: 'female' }).calories, 1200);
  });

  it('falls back to safe defaults for unknown activity level and goal', () => {
    const odd = dailyTargets({ ...person, activityLevel: 'extreme', goal: 'unknown' });
    assert.equal(odd.calories, dailyTargets(person).calories);
  });

  it('sets protein per kg by goal', () => {
    assert.equal(dailyTargets({ ...person, goal: 'lose_weight' }).protein, 160);
    assert.equal(dailyTargets({ ...person, goal: 'gain_muscle' }).protein, 144);
    assert.equal(dailyTargets(person).protein, 128);
  });

  it('keeps macros consistent with calories (within rounding)', () => {
    const { calories, protein, carbs, fat } = dailyTargets(person);
    assert.ok(Math.abs(protein * 4 + carbs * 4 + fat * 9 - calories) <= 20);
  });
});

describe('fullAssessment', () => {
  it('bundles BMI, targets and water intake', () => {
    const result = fullAssessment({ sex: 'female', age: 25, heightCm: 165, weightKg: 60 });
    assert.equal(result.bmi.category, 'Healthy weight');
    assert.equal(result.waterLitres, 2.1);
    assert.ok(result.calories >= 1200);
  });
});
