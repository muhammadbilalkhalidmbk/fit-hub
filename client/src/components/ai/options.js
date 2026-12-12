/** Select options shared by the AI Coach forms (values match the API). */

export const SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export const GOAL_OPTIONS = [
  { value: 'lose_weight', label: 'Lose weight' },
  { value: 'maintain', label: 'Maintain weight' },
  { value: 'gain_muscle', label: 'Build muscle' },
  { value: 'gain_weight', label: 'Gain weight' },
  { value: 'improve_fitness', label: 'Improve fitness' },
];

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary (desk job, little exercise)' },
  { value: 'light', label: 'Light (1–3 workouts/week)' },
  { value: 'moderate', label: 'Moderate (3–5 workouts/week)' },
  { value: 'active', label: 'Active (6–7 workouts/week)' },
  { value: 'very_active', label: 'Very active (hard training daily)' },
];

export const EXPERIENCE_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const EQUIPMENT_OPTIONS = [
  { value: 'full_gym', label: 'Full gym' },
  { value: 'home_basic', label: 'Home basics (dumbbells, bands)' },
  { value: 'none', label: 'No equipment' },
];

export const MEAL_OPTIONS = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];

export const GOAL_LABEL = Object.fromEntries(GOAL_OPTIONS.map((o) => [o.value, o.label]));
