import mongoose from 'mongoose';

/** A progress check-in: weight, measurements, optional private photo and AI observations. */
const bodyProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    weightKg: { type: Number, min: 30, max: 300, default: null },
    measurements: {
      waistCm: { type: Number, default: null },
      chestCm: { type: Number, default: null },
      hipsCm: { type: Number, default: null },
      armCm: { type: Number, default: null },
      thighCm: { type: Number, default: null },
    },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    photo: { type: String, default: '' }, // private file name in uploads/progress
    analysis: {
      observations: { type: [String], default: [] },
      comparison: { type: String, default: '' },
      recommendations: { type: [String], default: [] },
      generatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

bodyProgressSchema.index({ user: 1, date: -1 });

bodyProgressSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.hasPhoto = Boolean(ret.photo);
    delete ret.photo; // never expose the private file name
    delete ret.__v;
    return ret;
  },
});

export const BodyProgress = mongoose.model('BodyProgress', bodyProgressSchema);
