import mongoose from 'mongoose';
import { Trainer } from './Trainer.js';

/** A customer's rating of a trainer, allowed once per completed booking. */
const reviewSchema = new mongoose.Schema(
  {
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

/** Recomputes the trainer's average rating from all of their reviews. */
reviewSchema.statics.updateTrainerRating = async function updateTrainerRating(trainerId) {
  const [stats] = await this.aggregate([
    { $match: { trainer: trainerId } },
    { $group: { _id: '$trainer', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Trainer.findByIdAndUpdate(trainerId, {
    rating: {
      average: stats ? Math.round(stats.average * 10) / 10 : 0,
      count: stats?.count ?? 0,
    },
  });
};

reviewSchema.post('save', function afterSave() {
  return this.constructor.updateTrainerRating(this.trainer);
});

export const Review = mongoose.model('Review', reviewSchema);
