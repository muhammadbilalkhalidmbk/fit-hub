import mongoose from 'mongoose';

export const GOALS = ['lose_weight', 'maintain', 'gain_muscle', 'gain_weight', 'improve_fitness'];
export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'very_active'];
export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'];
export const EQUIPMENT = ['none', 'home_basic', 'full_gym'];

/** The member's fitness details used to personalise every AI feature. One per user. */
const fitnessProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    sex: { type: String, enum: ['male', 'female'], required: true },
    age: { type: Number, required: true, min: 13, max: 100 },
    heightCm: { type: Number, required: true, min: 100, max: 250 },
    weightKg: { type: Number, required: true, min: 30, max: 300 },
    targetWeightKg: { type: Number, min: 30, max: 300, default: null },
    goal: { type: String, enum: GOALS, required: true },
    activityLevel: { type: String, enum: ACTIVITY_LEVELS, default: 'moderate' },
    experience: { type: String, enum: EXPERIENCE_LEVELS, default: 'beginner' },
    workoutDaysPerWeek: { type: Number, min: 1, max: 7, default: 3 },
    equipment: { type: String, enum: EQUIPMENT, default: 'full_gym' },
    dietaryPreferences: { type: [String], default: [] }, // e.g. vegetarian, halal, high-protein
    allergies: { type: [String], default: [] },
    healthLimitations: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

export const FitnessProfile = mongoose.model('FitnessProfile', fitnessProfileSchema);
