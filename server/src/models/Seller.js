import mongoose from 'mongoose';

const sellerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true, maxlength: 100 },
    businessAddress: { type: String, required: true, trim: true },
    businessPhone: { type: String, required: true, trim: true },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Seller = mongoose.model('Seller', sellerSchema);
