/** Standard fitness formulas. Pure functions — no AI involved. */

export const ACTIVITY_FACTORS = {
  sedentary: 1.2, // little or no exercise
  light: 1.375, // 1–3 days/week
  moderate: 1.55, // 3–5 days/week
  active: 1.725, // 6–7 days/week
  very_active: 1.9, // hard training or physical job
};

const round = (value, step = 1) => Math.round(value / step) * step;

/** BMI categories from the lowest upper bound up; the last entry catches everything above. */
const BMI_CATEGORIES = [
  { below: 18.5, label: 'Underweight' },
  { below: 25, label: 'Healthy weight' },
  { below: 30, label: 'Overweight' },
  { below: Infinity, label: 'Obese' },
];

export function bmi(weightKg, heightCm) {
  // Categorise the rounded value so the label always matches the number shown.
  const value = Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
  const { label } = BMI_CATEGORIES.find((category) => value < category.below);
  return { value, category: label };
}

/** Basal metabolic rate (Mifflin–St Jeor). */
export function bmr({ sex, age, heightCm, weightKg }) {
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'female' ? -161 : 5));
}

/** Daily calorie and macro targets for a goal. */
export function dailyTargets({ sex, age, heightCm, weightKg, activityLevel = 'moderate', goal = 'maintain' }) {
  const base = bmr({ sex, age, heightCm, weightKg });
  const tdee = Math.round(base * (ACTIVITY_FACTORS[activityLevel] ?? 1.55));

  const adjustments = { lose_weight: -500, maintain: 0, improve_fitness: 0, gain_muscle: 250, gain_weight: 400 };
  const minimum = sex === 'female' ? 1200 : 1500; // never recommend below a safe floor
  const calories = Math.max(minimum, round(tdee + (adjustments[goal] ?? 0), 10));

  const proteinPerKg = { lose_weight: 2.0, gain_muscle: 1.8, gain_weight: 1.6 }[goal] ?? 1.6;
  const protein = round(weightKg * proteinPerKg);
  const fat = round((calories * 0.25) / 9);
  const carbs = Math.max(0, round((calories - protein * 4 - fat * 9) / 4));

  return { bmr: base, tdee, calories, protein, carbs, fat };
}

/** Everything the basic (free) calculator shows. */
export function fullAssessment(input) {
  return {
    bmi: bmi(input.weightKg, input.heightCm),
    ...dailyTargets(input),
    waterLitres: Math.round(input.weightKg * 0.035 * 10) / 10,
  };
}
