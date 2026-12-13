import mongoose from 'mongoose';

const replySchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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
    pseudonym: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
  },
  { timestamps: true }
);

const forumPostSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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
    pseudonym: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Anxiety', 'Academic Stress', 'Relationships', 'Family Issues', 'Wellness Media', 'General'],
      default: 'General',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    content: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    mediaType: {
      type: String,
      enum: ['none', 'image', 'video'],
      default: 'none',
    },
    mediaUrl: {
      type: String,
      default: '',
      trim: true,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['published', 'hidden'],
      default: 'published',
      index: true,
    },
    flagged: {
      type: Boolean,
      default: false,
      index: true,
    },
    crisisDetected: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
    },
    replies: [replySchema],
  },
  { timestamps: true }
);

export default mongoose.model('ForumPost', forumPostSchema);
