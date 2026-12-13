import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: 'Anonymous' },
    email: { type: String, trim: true, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
  },
  { timestamps: true }
);

export default mongoose.model('ContactMessage', contactMessageSchema);
