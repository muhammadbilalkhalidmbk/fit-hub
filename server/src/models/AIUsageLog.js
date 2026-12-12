import mongoose from 'mongoose';

/** One AI provider call: who, what for, which provider/model, outcome and cost. Kept for 90 days. */
const aiUsageLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    task: { type: String, required: true }, // chat, diet_plan, food_scan, …
    provider: { type: String, required: true },
    model: { type: String, required: true },
    success: { type: Boolean, required: true },
    latencyMs: { type: Number, default: 0 },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    error: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

aiUsageLogSchema.index({ user: 1, createdAt: -1 });
aiUsageLogSchema.index({ provider: 1, createdAt: -1 });
aiUsageLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const AIUsageLog = mongoose.model('AIUsageLog', aiUsageLogSchema);
