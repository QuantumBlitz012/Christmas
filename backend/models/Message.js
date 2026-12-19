import mongoose from 'mongoose';

export const MAX_CONTENT = 600;
export const MAX_NAME = 60;

const messageSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['wish', 'anonymous'], required: true },
    senderName: {
      type: String,
      trim: true,
      maxlength: MAX_NAME,
      default() {
        return this.type === 'anonymous' ? 'Anonymous' : undefined;
      },
      required() {
        return this.type === 'wish';
      },
    },
    content: { type: String, required: true, trim: true, maxlength: MAX_CONTENT },
    position: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
      z: { type: Number, required: true },
    },
    color: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

messageSchema.index({ createdAt: -1 });

export default mongoose.model('Message', messageSchema);
