import mongoose from 'mongoose';

const chatThreadSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    patientPseudonym: {
      type: String,
      required: true,
      trim: true,
    },
    assignedDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedDoctorName: {
      type: String,
      default: '',
    },
    subject: {
      type: String,
      trim: true,
      default: 'Private Support Consultation',
      maxlength: 140,
    },
    status: {
      type: String,
      enum: ['open', 'answered', 'closed'],
      default: 'open',
      index: true,
    },
    crisisFlagged: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastMessagePreview: {
      type: String,
      default: '',
      maxlength: 240,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('ChatThread', chatThreadSchema);
