import mongoose from 'mongoose';

const moodNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pseudonym: {
      type: String,
      required: true,
      trim: true,
    },
    authorRole: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
    authorDoctorVerified: {
      type: Boolean,
      default: false,
    },
    moodEmoji: {
      type: String,
      default: '🌿',
      trim: true,
      maxlength: 8,
    },
    mood: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    value: {
      type: Number,
      default: 4,
      min: 1,
      max: 5,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('MoodNote', moodNoteSchema);
