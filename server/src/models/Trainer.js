import mongoose from 'mongoose';
import { AVAILABILITY } from '../config/constants.js';

const trainerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    gym: { type: mongoose.Schema.Types.ObjectId, ref: 'Gym', default: null },
    specialization: { type: String, required: true, trim: true, maxlength: 100 },
    experienceYears: { type: Number, required: true, min: 0, max: 50 },
    bio: { type: String, required: true, trim: true, maxlength: 1000 },
    hourlyRate: { type: Number, required: true, min: 0 },
    availability: { type: String, enum: AVAILABILITY, default: 'both' },
    image: { type: String, default: '' },
    isApproved: { type: Boolean, default: false },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

export const Trainer = mongoose.model('Trainer', trainerSchema);
