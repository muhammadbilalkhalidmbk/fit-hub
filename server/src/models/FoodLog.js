import mongoose from 'mongoose';

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

/** One food the member ate. Values from photos are flagged as estimates. */
const foodLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    mealType: { type: String, enum: MEAL_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    grams: { type: Number, required: true, min: 1, max: 5000 },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, default: 0, min: 0 },
    carbs: { type: Number, default: 0, min: 0 },
    fat: { type: Number, default: 0, min: 0 },
    source: { type: String, enum: ['manual', 'scan', 'usda', 'barcode'], default: 'manual' },
    isEstimate: { type: Boolean, default: false },
  },
  { timestamps: true },
);

foodLogSchema.index({ user: 1, date: 1 });

export const FoodLog = mongoose.model('FoodLog', foodLogSchema);
