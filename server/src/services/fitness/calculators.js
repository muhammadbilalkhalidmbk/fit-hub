/** Standard fitness formulas. Pure functions — no AI involved. */

export const ACTIVITY_FACTORS = {
  sedentary: 1.2, // little or no exercise
  light: 1.375, // 1–3 days/week
  moderate: 1.55, // 3–5 days/week
  active: 1.725, // 6–7 days/week
  very_active: 1.9, // hard training or physical job
};

const DEFAULT_ACTIVITY_FACTOR = ACTIVITY_FACTORS.moderate;

// Mifflin–St Jeor coefficients
const BMR_WEIGHT_FACTOR = 10;
const BMR_HEIGHT_FACTOR = 6.25;
const BMR_AGE_FACTOR = 5;
const BMR_MALE_OFFSET = 5;
const BMR_FEMALE_OFFSET = -161;

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };
const FAT_SHARE_OF_CALORIES = 0.25;
const CALORIE_STEP = 10; // targets are rounded to the nearest 10 kcal
const MIN_CALORIES = { female: 1200, male: 1500 }; // never recommend below a safe floor
const WATER_LITRES_PER_KG = 0.035;

const CALORIE_ADJUSTMENT = { lose_weight: -500, maintain: 0, improve_fitness: 0, gain_muscle: 250, gain_weight: 400 };
const PROTEIN_GRAMS_PER_KG = { lose_weight: 2.0, gain_muscle: 1.8, gain_weight: 1.6 };
const DEFAULT_PROTEIN_PER_KG = 1.6;

/** BMI categories from the lowest upper bound up; the last entry catches everything above. */
const BMI_CATEGORIES = [
  { below: 18.5, label: 'Underweight' },
  { below: 25, label: 'Healthy weight' },
  { below: 30, label: 'Overweight' },
  { below: Infinity, label: 'Obese' },
];

const round = (value, step = 1) => Math.round(value / step) * step;

export function bmi(weightKg, heightCm) {
  // Categorise the rounded value so the label always matches the number shown.
  const value = Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
  const { label } = BMI_CATEGORIES.find((category) => value < category.below);
  return { value, category: label };
}

/** Basal metabolic rate (Mifflin–St Jeor). */
export function bmr({ sex, age, heightCm, weightKg }) {
  const offset = sex === 'female' ? BMR_FEMALE_OFFSET : BMR_MALE_OFFSET;
  return Math.round(BMR_WEIGHT_FACTOR * weightKg + BMR_HEIGHT_FACTOR * heightCm - BMR_AGE_FACTOR * age + offset);
}

/** Daily calorie and macro targets for a goal. */
export function dailyTargets({ sex, age, heightCm, weightKg, activityLevel = 'moderate', goal = 'maintain' }) {
  const base = bmr({ sex, age, heightCm, weightKg });
  const tdee = Math.round(base * (ACTIVITY_FACTORS[activityLevel] ?? DEFAULT_ACTIVITY_FACTOR));

  const minimum = sex === 'female' ? MIN_CALORIES.female : MIN_CALORIES.male;
  const calories = Math.max(minimum, round(tdee + (CALORIE_ADJUSTMENT[goal] ?? 0), CALORIE_STEP));

  const protein = round(weightKg * (PROTEIN_GRAMS_PER_KG[goal] ?? DEFAULT_PROTEIN_PER_KG));
  const fat = round((calories * FAT_SHARE_OF_CALORIES) / KCAL_PER_GRAM.fat);
  const carbCalories = calories - protein * KCAL_PER_GRAM.protein - fat * KCAL_PER_GRAM.fat;
  const carbs = Math.max(0, round(carbCalories / KCAL_PER_GRAM.carbs));

  return { bmr: base, tdee, calories, protein, carbs, fat };
}

/** Everything the basic (free) calculator shows. */
export function fullAssessment(input) {
  return {
    bmi: bmi(input.weightKg, input.heightCm),
    ...dailyTargets(input),
    waterLitres: Math.round(input.weightKg * WATER_LITRES_PER_KG * 10) / 10,
  };
}
