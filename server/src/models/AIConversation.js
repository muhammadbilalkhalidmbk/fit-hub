import mongoose from 'mongoose';

export const MAX_STORED_MESSAGES = 60;

/** A coach chat thread. Only the most recent messages are kept. */
const aiConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, trim: true, maxlength: 80, default: 'New conversation' },
    messages: [
      {
        _id: false,
        role: { type: String, enum: ['user', 'assistant'], required: true },
        content: { type: String, required: true, maxlength: 8000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

aiConversationSchema.index({ user: 1, updatedAt: -1 });

export const AIConversation = mongoose.model('AIConversation', aiConversationSchema);
