import crypto from 'node:crypto';
import { Router } from 'express';
import QRCode from 'qrcode';
import SessionBooking from '../models/SessionBooking.js';
import User from '../models/User.js';
import AdminNotification from '../models/AdminNotification.js';
import { config } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function generateBookingCode() {
  const random = crypto.randomInt(100000, 999999);
  return `SS-${random}`;
}

function buildQrSignature(bookingCode) {
  return crypto
    .createHmac('sha256', config.jwtSecret)
    .update(bookingCode)
    .digest('hex')
    .slice(0, 16);
}

async function recordQrPaymentAndNotify(booking, reference = '') {
  if (booking.paymentStatus !== 'qr_scanned_paid' && booking.paymentStatus !== 'verified') {
    booking.paymentStatus = 'qr_scanned_paid';
  }
  booking.paidAt = booking.paidAt || new Date();
  booking.paymentReference = reference || booking.paymentReference || `QR-${booking.bookingCode}`;
  await booking.save();

  await AdminNotification.create({
    type: 'qr_payment',
    title: `QR Payment Received ($${booking.amount})`,
    message: `${booking.patientPseudonym} (${booking.patientEmail}) scanned the QR code and paid $${booking.amount} for session ${booking.bookingCode} with ${booking.doctorName}.`,
    actorId: booking.patientId,
    actorPseudonym: booking.patientPseudonym,
    actorEmail: booking.patientEmail,
    relatedId: booking._id.toString(),
    meta: {
      bookingCode: booking.bookingCode,
      amount: booking.amount,
      doctorName: booking.doctorName,
      paymentMethod: booking.paymentMethod,
      paymentReference: booking.paymentReference,
      paidAt: booking.paidAt,
    },
  });
}

// Create a session booking (strictly patients only — doctors cannot book sessions)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'doctor') {
      return res.status(403).json({
        error: 'Doctors cannot book sessions. You manage incoming patient appointments on your schedule.',
      });
    }

    const doctorId = String(req.body.doctorId || '').trim();
    const sessionDate = String(req.body.sessionDate || '').trim();
    const timeSlot = String(req.body.timeSlot || '').trim();
    const sessionMode = String(req.body.sessionMode || 'Video Call').trim();
    const paymentMethod = String(req.body.paymentMethod || 'qr').trim().toLowerCase();
    const notes = String(req.body.notes || '').trim();
    const paymentReference = String(req.body.paymentReference || '').trim();

    if (!doctorId || !sessionDate || !timeSlot) {
      return res.status(400).json({ error: 'Please select a verified doctor, date, and time slot.' });
    }
    if (!['qr', 'card', 'bkash', 'nagad', 'bank'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method.' });
    }

    const doctor = await User.findOne({
      _id: doctorId,
      role: 'doctor',
      isDoctorVerified: true,
      isSuspended: false,
    });
    if (!doctor) {
      return res.status(404).json({ error: 'Selected doctor is not verified or unavailable.' });
    }

    const bookingCode = generateBookingCode();
    const amount = doctor.sessionFee ?? 25;
    const sig = buildQrSignature(bookingCode);
    const qrPayload = `${config.publicApiUrl}/api/sessions/qr-scan/${bookingCode}?sig=${sig}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 260,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });

    const isDirectPayment = paymentMethod !== 'qr' && Boolean(paymentReference);

    const booking = await SessionBooking.create({
      bookingCode,
      patientId: req.user._id,
      patientPseudonym: req.user.pseudonym,
      patientEmail: req.user.email,
      doctorId: doctor._id,
      doctorName: doctor.fullName || doctor.pseudonym,
      doctorSpecialization: doctor.specialization,
      sessionDate,
      timeSlot,
      sessionMode,
      notes,
      amount,
      paymentMethod,
      paymentStatus: isDirectPayment ? 'submitted' : 'pending',
      bookingStatus: 'pending_doctor',
      paymentReference: isDirectPayment ? paymentReference : '',
      qrPayload,
      qrDataUrl,
      paidAt: isDirectPayment ? new Date() : null,
    });

    if (isDirectPayment) {
      await AdminNotification.create({
        type: 'session_payment',
        title: `New ${paymentMethod.toUpperCase()} Session Payment ($${amount})`,
        message: `${req.user.pseudonym} (${req.user.email}) paid $${amount} via ${paymentMethod.toUpperCase()} (Ref: ${paymentReference}) for ${bookingCode}.`,
        actorId: req.user._id,
        actorPseudonym: req.user.pseudonym,
        actorEmail: req.user.email,
        relatedId: booking._id.toString(),
        meta: {
          bookingCode,
          amount,
          doctorName: booking.doctorName,
          paymentMethod,
          paymentReference,
        },
      });
    }

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

// My bookings (patient sees ONLY own bookings; verified doctor sees assigned sessions; admin sees all)
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    let filter = { patientId: req.user._id };
    if (req.user.role === 'doctor') {
      filter = { doctorId: req.user._id };
    } else if (req.user.role === 'admin') {
      filter = {};
    }

    const bookings = await SessionBooking.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// Step 2: Doctor reviews booking -> either accepts requested slot (moves to Admin) OR proposes when they are free (goes to Patient)
router.patch('/:id/doctor-review', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the assigned doctor can review this session request.' });
    }

    const booking = await SessionBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Session booking not found.' });
    }
    if (req.user.role === 'doctor' && !booking.doctorId.equals(req.user._id)) {
      return res.status(403).json({ error: 'Forbidden. This session belongs to another doctor.' });
    }
    if (booking.bookingStatus === 'completed' || booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ error: 'Completed or cancelled sessions cannot be modified.' });
    }

    const action = String(req.body.action || 'accept').toLowerCase();
    const doctorNote = String(req.body.doctorNote || '').trim();

    if (action === 'reschedule') {
      const proposedDate = String(req.body.proposedDate || '').trim();
      const proposedTimeSlot = String(req.body.proposedTimeSlot || '').trim();
      if (!proposedDate || !proposedTimeSlot) {
        return res.status(400).json({ error: 'Please choose your available date and time slot.' });
      }
      booking.proposedDate = proposedDate;
      booking.proposedTimeSlot = proposedTimeSlot;
      booking.doctorNote = doctorNote;
      booking.bookingStatus = 'awaiting_patient_confirm';
      await booking.save();
      return res.json({
        booking,
        message: 'Proposed your available time to the patient for confirmation.',
      });
    }

    // Doctor is free at original time -> send straight to Admin for final approval
    booking.proposedDate = '';
    booking.proposedTimeSlot = '';
    booking.doctorNote = doctorNote;
    booking.bookingStatus = 'awaiting_admin_approval';
    await booking.save();

    await AdminNotification.create({
      type: 'session_approval',
      title: `Session Ready for Admin Approval (${booking.bookingCode})`,
      message: `${booking.doctorName} confirmed availability with ${booking.patientPseudonym} on ${booking.sessionDate} (${booking.timeSlot}). Awaiting Admin approval.`,
      actorId: req.user._id,
      actorPseudonym: req.user.pseudonym,
      actorEmail: req.user.email,
      relatedId: booking._id.toString(),
    });

    return res.json({
      booking,
      message: 'Time confirmed! Forwarded to Administrator for final approval.',
    });
  } catch (err) {
    next(err);
  }
});

// Step 3: Patient confirms Doctor's proposed free time -> moves to Admin for final approval
router.patch('/:id/patient-confirm', requireAuth, async (req, res, next) => {
  try {
    const booking = await SessionBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Session booking not found.' });
    }
    if (!booking.patientId.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden. Only the booking patient can confirm this schedule.' });
    }
    if (booking.bookingStatus !== 'awaiting_patient_confirm') {
      return res.status(400).json({ error: 'This session is not awaiting patient confirmation.' });
    }

    if (booking.proposedDate) booking.sessionDate = booking.proposedDate;
    if (booking.proposedTimeSlot) booking.timeSlot = booking.proposedTimeSlot;
    booking.proposedDate = '';
    booking.proposedTimeSlot = '';
    booking.bookingStatus = 'awaiting_admin_approval';
    await booking.save();

    await AdminNotification.create({
      type: 'session_approval',
      title: `Rescheduled Session Confirmed by Patient (${booking.bookingCode})`,
      message: `${booking.patientPseudonym} confirmed new time (${booking.sessionDate} at ${booking.timeSlot}) with ${booking.doctorName}. Ready for Admin approval.`,
      actorId: req.user._id,
      actorPseudonym: req.user.pseudonym,
      actorEmail: req.user.email,
      relatedId: booking._id.toString(),
    });

    return res.json({
      booking,
      message: 'New schedule confirmed! Sent to Administrator for final approval.',
    });
  } catch (err) {
    next(err);
  }
});

// Delete / Cancel a scheduled meeting BEFORE it happens (available to Patient, Doctor, or Admin)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const booking = await SessionBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Session booking not found.' });
    }

    const isPatient = booking.patientId.equals(req.user._id);
    const isDoctor = booking.doctorId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isPatient && !isDoctor && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden. You do not have permission to delete this meeting.' });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (!isAdmin && (booking.bookingStatus === 'completed' || booking.sessionDate < todayStr)) {
      return res.status(400).json({
        error: 'Meetings that already happened or are completed cannot be deleted.',
      });
    }

    await booking.deleteOne();
    res.json({ message: 'Scheduled meeting deleted successfully.', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// Patient triggers/confirms QR scan payment from web UI
router.post('/:id/pay-qr', requireAuth, async (req, res, next) => {
  try {
    const booking = await SessionBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (!booking.patientId.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden. You can only confirm your own booking payment.' });
    }

    const customRef = String(req.body.paymentReference || '').trim();
    await recordQrPaymentAndNotify(booking, customRef);

    res.json({
      booking,
      message: 'QR payment recorded! Administrator has been notified immediately.',
    });
  } catch (err) {
    next(err);
  }
});

// Real phone-camera QR scan endpoint: scanning the QR URL records payment & notifies Admin!
router.get('/qr-scan/:bookingCode', async (req, res, next) => {
  try {
    const { bookingCode } = req.params;
    const sig = String(req.query.sig || '');
    if (sig !== buildQrSignature(bookingCode)) {
      return res.status(403).send('<h2>Invalid QR Payment Signature</h2>');
    }

    const booking = await SessionBooking.findOne({ bookingCode });
    if (!booking) {
      return res.status(404).send('<h2>Booking not found</h2>');
    }

    await recordQrPaymentAndNotify(booking);

    return res.send(`
      <!doctype html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SilentSupport QR Payment</title></head>
        <body style="font-family:Inter,Arial,sans-serif;background:#090e1a;color:#eef2ff;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;margin:0;">
          <div style="max-width:440px;width:100%;background:#11182c;border:1px solid rgba(148,163,184,0.22);border-radius:20px;padding:28px;text-align:center;">
            <div style="font-size:40px;margin-bottom:8px;">&#x2705;</div>
            <h2 style="margin:0 0 8px;color:#2dd4bf;">QR Payment Confirmed</h2>
            <p style="color:#cbd5e1;line-height:1.6;">Thank you, <strong>${booking.patientPseudonym}</strong>. Your payment of <strong>$${booking.amount}</strong> for <strong>${booking.bookingCode}</strong> (${booking.doctorName}) has been recorded.</p>
            <p style="font-size:13px;color:#94a3b8;">The SilentSupport Administrator has been notified.</p>
          </div>
        </body>
      </html>
    `);
  } catch (err) {
    next(err);
  }
});

export default router;
