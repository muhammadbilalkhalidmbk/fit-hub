import mongoose from 'mongoose';

const macros = {
  calories: { type: Number, default: 0 },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
};

const mealSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack'], required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    ...macros,
    alternatives: { type: [String], default: [] },
  },
  { _id: false },
);

/** An AI-generated weekly meal plan. Only one plan per user is active at a time. */
const dietPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    targets: macros,
    days: [{ _id: false, day: { type: String, required: true }, meals: [mealSchema] }],
    tips: { type: [String], default: [] },
    requestNotes: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    provider: { type: String, default: '' },
  },
  { timestamps: true },
);

export const DietPlan = mongoose.model('DietPlan', dietPlanSchema);
