import mongoose from 'mongoose';

const sessionBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    patientPseudonym: {
      type: String,
      required: true,
    },
    patientEmail: {
      type: String,
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: true,
    },
    doctorSpecialization: {
      type: String,
      default: '',
    },
    sessionDate: {
      type: String,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    proposedDate: {
      type: String,
      default: '',
    },
    proposedTimeSlot: {
      type: String,
      default: '',
    },
    doctorNote: {
      type: String,
      default: '',
      maxlength: 400,
    },
    sessionMode: {
      type: String,
      enum: ['Video Call', 'Private Chat', 'Audio Call'],
      default: 'Video Call',
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['qr', 'card', 'bkash', 'nagad', 'bank'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'qr_scanned_paid', 'submitted', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: [
        'pending_doctor',
        'awaiting_patient_confirm',
        'awaiting_admin_approval',
        'pending',
        'confirmed',
        'completed',
        'cancelled',
      ],
      default: 'pending_doctor',
      index: true,
    },
    paymentReference: {
      type: String,
      default: '',
      trim: true,
    },
    qrPayload: {
      type: String,
      default: '',
    },
    qrDataUrl: {
      type: String,
      default: '',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    verifiedByAdminAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('SessionBooking', sessionBookingSchema);
