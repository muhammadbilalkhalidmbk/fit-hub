import mongoose from 'mongoose';

/**
 * One record per member per day. Created as "pending" by the daily scheduler
 * (the unique index prevents duplicates), completed when the member answers.
 * Also stores the day's water intake.
 */
const dailyCheckinSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    prompt: { type: String, default: '' }, // personalised follow-up question for the day
    workoutDone: { type: Boolean, default: null },
    dietFollowed: { type: String, enum: ['yes', 'partly', 'no', null], default: null },
    sleepHours: { type: Number, min: 0, max: 24, default: null },
    energyLevel: { type: Number, min: 1, max: 5, default: null },
    waterMl: { type: Number, min: 0, max: 15000, default: 0 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    aiMessage: { type: String, default: '' },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

dailyCheckinSchema.index({ user: 1, date: 1 }, { unique: true });

export const DailyCheckin = mongoose.model('DailyCheckin', dailyCheckinSchema);
