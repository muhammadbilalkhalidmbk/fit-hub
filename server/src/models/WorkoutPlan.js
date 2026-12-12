import mongoose from 'mongoose';

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscles: { type: [String], default: [] },
  sets: { type: Number, default: 3 },
  reps: { type: String, default: '10' }, // "8-12", "30 sec", …
  restSeconds: { type: Number, default: 60 },
  instructions: { type: String, default: '' },
});

/**
 * An AI-generated weekly workout schedule. Completed exercises are recorded in
 * `completions`, which doubles as the member's workout history for this plan.
 */
const workoutPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    summary: { type: String, default: '' },
    schedule: [
      {
        day: { type: String, required: true }, // Monday … Sunday
        focus: { type: String, default: '' },
        isRest: { type: Boolean, default: false },
        exercises: [exerciseSchema],
      },
    ],
    tips: { type: [String], default: [] },
    completions: [
      {
        _id: false,
        date: { type: String, required: true }, // YYYY-MM-DD
        exerciseId: { type: mongoose.Schema.Types.ObjectId, required: true },
        exerciseName: { type: String, required: true },
        completedAt: { type: Date, default: Date.now },
      },
    ],
    requestNotes: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    provider: { type: String, default: '' },
  },
  { timestamps: true },
);

export const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);
