import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  QrCode,
  CreditCard,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  Trash2,
  Edit3,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './BookSession.css';

const TIME_SLOTS = ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM', '07:00 PM', '09:00 PM'];
const MODES = ['Video Call', 'Private Chat', 'Audio Call'];
const PAYMENT_METHODS = [
  { id: 'qr', label: 'Instant QR Code', icon: QrCode },
  { id: 'card', label: 'Debit / Credit Card', icon: CreditCard },
  { id: 'bkash', label: 'bKash Mobile Pay', icon: Smartphone },
  { id: 'nagad', label: 'Nagad Mobile Pay', icon: Smartphone },
  { id: 'bank', label: 'Bank Transfer', icon: CreditCard },
];

const STATUS_LABELS = {
  pending_doctor: '1. Awaiting Doctor Review',
  awaiting_patient_confirm: '2. Doctor Proposed New Time',
  awaiting_admin_approval: '3. Awaiting Admin Approval',
  confirmed: 'Confirmed by Admin',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
};

export default function BookSession() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState('04:30 PM');
  const [sessionMode, setSessionMode] = useState('Video Call');
  const [paymentMethod, setPaymentMethod] = useState('qr');
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');
  const [activeQrBooking, setActiveQrBooking] = useState(null);

  // Doctor reschedule editor state
  const [editingId, setEditingId] = useState(null);
  const [proposedDate, setProposedDate] = useState('');
  const [proposedTimeSlot, setProposedTimeSlot] = useState('04:30 PM');
  const [doctorNote, setDoctorNote] = useState('');

  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadAll = () => {
      Promise.all([
        apiRequest('/api/auth/doctors'),
        user ? apiRequest('/api/sessions/my') : Promise.resolve({ bookings: [] }),
      ])
        .then(([docRes, myRes]) => {
          if (!active) return;
          const list = docRes.doctors || [];
          setDoctors(list);
          setSelectedDoctorId((prev) => prev || (list[0]?.id ?? ''));
          setBookings(myRes.bookings || []);
        })
        .catch((err) => {
          if (active) setError(err.message);
        });
    };

    loadAll();
    const timer = setInterval(loadAll, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user]);

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId) || doctors[0];
  const isDoctor = user?.role === 'doctor';
  const todayStr = new Date().toISOString().split('T')[0];

  const handleBookSession = async (e) => {
    e.preventDefault();
    if (!user || isDoctor) return;
    setError('');
    setStatusMessage('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          sessionDate,
          timeSlot,
          sessionMode,
          paymentMethod,
          paymentReference: paymentMethod === 'qr' ? '' : paymentReference,
          notes,
        }),
      });
      setBookings((prev) => [data.booking, ...prev]);
      setPaymentReference('');
      setNotes('');
      if (paymentMethod === 'qr') {
        setActiveQrBooking(data.booking);
        setStatusMessage(`Booking ${data.booking.bookingCode} sent to Doctor! You can also scan the QR code now.`);
      } else {
        setActiveQrBooking(null);
        setStatusMessage(`Booking ${data.booking.bookingCode} submitted for Doctor review!`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmQrPaid = async (bookingId) => {
    setError('');
    setStatusMessage('');
    try {
      const data = await apiRequest(`/api/sessions/${bookingId}/pay-qr`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setBookings((prev) => prev.map((b) => (b._id === data.booking._id ? data.booking : b)));
      if (activeQrBooking?._id === data.booking._id) {
        setActiveQrBooking(data.booking);
      }
      setStatusMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDoctorAccept = async (bookingId) => {
    setError('');
    setStatusMessage('');
    try {
      const data = await apiRequest(`/api/sessions/${bookingId}/doctor-review`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'accept' }),
      });
      setBookings((prev) => prev.map((b) => (b._id === data.booking._id ? data.booking : b)));
      setStatusMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDoctorRescheduleSubmit = async (e, bookingId) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    try {
      const data = await apiRequest(`/api/sessions/${bookingId}/doctor-review`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'reschedule',
          proposedDate,
          proposedTimeSlot,
          doctorNote,
        }),
      });
      setBookings((prev) => prev.map((b) => (b._id === data.booking._id ? data.booking : b)));
      setEditingId(null);
      setDoctorNote('');
      setStatusMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePatientConfirmNewTime = async (bookingId) => {
    setError('');
    setStatusMessage('');
    try {
      const data = await apiRequest(`/api/sessions/${bookingId}/patient-confirm`, {
        method: 'PATCH',
      });
      setBookings((prev) => prev.map((b) => (b._id === data.booking._id ? data.booking : b)));
      setStatusMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    setError('');
    setStatusMessage('');
    try {
      await apiRequest(`/api/sessions/${bookingId}`, { method: 'DELETE' });
      setBookings((prev) => prev.filter((b) => b._id !== bookingId));
      if (activeQrBooking?._id === bookingId) setActiveQrBooking(null);
      setStatusMessage('Scheduled meeting deleted successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-section session-page">
      <span className="section-badge">
        <Calendar size={14} /> {isDoctor ? 'DOCTOR SCHEDULE & AVAILABILITY' : 'PRIVATE COUNSELING & QR PAY'}
      </span>
      <h1 className="gradient-text">
        {isDoctor ? 'Incoming Session Requests' : 'Book a Verified Doctor'}
      </h1>
      <p className="section-subtitle">
        {isDoctor
          ? 'Review patient requests, confirm when free or propose an alternate time slot, and send confirmed sessions to Admin for final approval.'
          : '1. Book a slot → 2. Doctor accepts or suggests free time → 3. You confirm → 4. Admin approves.'}
      </p>

      {error && <div className="ss-alert ss-alert--error">{error}</div>}
      {statusMessage && <div className="ss-alert ss-alert--info">{statusMessage}</div>}

      {isDoctor ? (
        <GlassCard className="booking-gate" hover={false}>
          <ShieldCheck size={28} style={{ color: 'var(--primary)', marginBottom: 8 }} />
          <h3>Doctor Account — Booking Disabled</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>
            Doctors manage incoming consultations below (accepting requested times or editing with your free schedule) rather than booking sessions.
          </p>
          <Link to="/chat" className="btn btn-primary">
            Open Patient Chat Inbox
          </Link>
        </GlassCard>
      ) : (
        <>
          <div className="doctors-directory">
            {doctors.map((doc) => (
              <GlassCard
                key={doc.id}
                className={`doctor-card ${selectedDoctorId === doc.id ? 'selected' : ''}`}
                hover={false}
              >
                <div className="doctor-card-top">
                  <div>
                    <h3>{doc.fullName}</h3>
                    <span className="doctor-handle">{doc.pseudonym}</span>
                  </div>
                  <VerifiedBadge verified={doc.isDoctorVerified} />
                </div>
                <p className="doctor-spec">{doc.specialization}</p>
                <p className="doctor-bio">{doc.bio || 'Compassionate, confidential 1-on-1 university mental health care.'}</p>
                <div className="doctor-card-foot">
                  <span className="doctor-fee">${doc.sessionFee} / session</span>
                  <button
                    type="button"
                    className={`btn ${selectedDoctorId === doc.id ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSelectedDoctorId(doc.id)}
                  >
                    {selectedDoctorId === doc.id ? 'Selected' : 'Select Doctor'}
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>

          {!user ? (
            <GlassCard className="booking-gate" hover={false}>
              <ShieldCheck size={28} style={{ color: 'var(--primary)', marginBottom: 8 }} />
              <h3>Sign in to Book &amp; Generate Payment QR</h3>
              <p style={{ color: 'var(--text-secondary)' }}>
                Only authenticated patient accounts can create session bookings and scan private payment QR codes.
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 14 }}>
                <Link to="/login" className="btn btn-primary">Sign In with 2FA</Link>
                <Link to="/register" className="btn btn-outline">Create Account</Link>
              </div>
            </GlassCard>
          ) : (
            <div className="booking-grid">
              <GlassCard className="booking-form-card" hover={false}>
                <h3>1. Session Details &amp; Payment</h3>
                <form onSubmit={handleBookSession} className="booking-form">
                  <label className="booking-label">
                    Selected Verified Doctor
                    <select
                      className="ss-input"
                      value={selectedDoctorId}
                      onChange={(e) => setSelectedDoctorId(e.target.value)}
                      required
                    >
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.fullName} — ${d.sessionFee}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="booking-row">
                    <label className="booking-label">
                      Preferred Date
                      <input
                        type="date"
                        min={todayStr}
                        className="ss-input"
                        value={sessionDate}
                        onChange={(e) => setSessionDate(e.target.value)}
                        required
                      />
                    </label>
                    <label className="booking-label">
                      Preferred Time Slot
                      <select className="ss-input" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>{slot}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="booking-label">
                    Consultation Format
                    <div className="mode-pills">
                      {MODES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`mode-pill ${sessionMode === m ? 'active' : ''}`}
                          onClick={() => setSessionMode(m)}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </label>

                  <label className="booking-label">
                    Payment Method
                    <div className="payment-methods-grid">
                      {PAYMENT_METHODS.map((pm) => {
                        const Icon = pm.icon;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            className={`pm-btn ${paymentMethod === pm.id ? 'active' : ''}`}
                            onClick={() => setPaymentMethod(pm.id)}
                          >
                            <Icon size={16} />
                            <span>{pm.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </label>

                  {paymentMethod !== 'qr' && (
                    <label className="booking-label">
                      Transaction / Reference Number
                      <input
                        type="text"
                        className="ss-input"
                        placeholder={`Enter ${paymentMethod.toUpperCase()} TrxID or last 4 digits`}
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        required
                      />
                    </label>
                  )}

                  <label className="booking-label">
                    Confidential Notes (Optional)
                    <textarea
                      rows="2"
                      className="ss-input"
                      placeholder="Briefly share what you'd like to discuss..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>

                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || !selectedDoctor}>
                    {submitting
                      ? 'Submitting Request...'
                      : paymentMethod === 'qr'
                        ? `Request Session & Generate QR ($${selectedDoctor?.sessionFee ?? 25})`
                        : `Request Session & Pay ($${selectedDoctor?.sessionFee ?? 25})`}
                  </button>
                </form>
              </GlassCard>

              <GlassCard className="qr-payment-card" hover={false}>
                <h3>2. QR Code Instant Checkout</h3>
                {activeQrBooking ? (
                  <div className="qr-box">
                    <div className="qr-meta">
                      <span className="booking-code-pill">{activeQrBooking.bookingCode}</span>
                      <strong>${activeQrBooking.amount}</strong>
                    </div>
                    <img
                      src={activeQrBooking.qrDataUrl}
                      alt={`QR code for ${activeQrBooking.bookingCode}`}
                      className="qr-image"
                    />
                    <p className="qr-hint">
                      Scan with your phone camera or click below after paying. Scanning notifies Admin immediately.
                    </p>
                    <div className="qr-status-row">
                      <span>Payment Status:</span>
                      <strong className={`pay-badge pay-badge--${activeQrBooking.paymentStatus}`}>
                        {activeQrBooking.paymentStatus.replaceAll('_', ' ')}
                      </strong>
                    </div>
                    {activeQrBooking.paymentStatus === 'pending' ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleConfirmQrPaid(activeQrBooking._id)}
                      >
                        <CheckCircle2 size={16} /> Confirm QR Scan &amp; Notify Admin
                      </button>
                    ) : (
                      <div className="ss-alert ss-alert--info" style={{ marginBottom: 0 }}>
                        QR Payment recorded! Admin has been notified.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="qr-empty">
                    <QrCode size={48} style={{ color: 'var(--primary)', opacity: 0.7 }} />
                    <p>
                      Choose <strong>Instant QR Code</strong> and request a session to generate your payment QR, or click <strong>Show QR</strong> on any booking below.
                    </p>
                  </div>
                )}
              </GlassCard>
            </div>
          )}
        </>
      )}

      {user && bookings.length > 0 && (
        <GlassCard className="my-bookings-card" hover={false}>
          <h3>
            <Clock size={18} />{' '}
            {isDoctor ? `Assigned Patient Appointments (${bookings.length})` : `My Session Bookings (${bookings.length})`}
          </h3>
          <div className="bookings-list">
            {bookings.map((b) => {
              const canDelete = b.bookingStatus !== 'completed' && b.sessionDate >= todayStr;
              const isEditingThis = editingId === b._id;

              return (
                <div key={b._id} className="booking-item-wrap">
                  <div className="booking-item">
                    <div>
                      <strong>{b.bookingCode}</strong> ·{' '}
                      {isDoctor ? `Patient: ${b.patientPseudonym}` : b.doctorName} ({b.sessionMode})
                      <div className="booking-sub">
                        Requested: <strong>{b.sessionDate}</strong> at <strong>{b.timeSlot}</strong> · Method: {b.paymentMethod.toUpperCase()} (${b.amount})
                      </div>

                      {b.bookingStatus === 'awaiting_patient_confirm' && b.proposedDate && (
                        <div className="proposed-banner">
                          <strong>Doctor proposed free time:</strong> {b.proposedDate} at {b.proposedTimeSlot}
                          {b.doctorNote ? ` — "${b.doctorNote}"` : ''}
                        </div>
                      )}
                    </div>

                    <div className="booking-actions">
                      <span className={`pay-badge pay-badge--${b.paymentStatus}`}>
                        {b.paymentStatus.replaceAll('_', ' ')}
                      </span>
                      <span className={`pay-badge pay-badge--${b.bookingStatus}`}>
                        {STATUS_LABELS[b.bookingStatus] || b.bookingStatus}
                      </span>

                      {!isDoctor && b.qrDataUrl && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveQrBooking(b)}>
                          Show QR
                        </button>
                      )}

                      {!isDoctor && b.bookingStatus === 'awaiting_patient_confirm' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handlePatientConfirmNewTime(b._id)}
                        >
                          <CheckCircle2 size={14} /> Confirm New Time
                        </button>
                      )}

                      {isDoctor && (b.bookingStatus === 'pending_doctor' || b.bookingStatus === 'awaiting_patient_confirm') && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleDoctorAccept(b._id)}
                          >
                            <CheckCircle2 size={14} /> Free — Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setEditingId(isEditingThis ? null : b._id);
                              setProposedDate(b.proposedDate || b.sessionDate);
                              setProposedTimeSlot(b.proposedTimeSlot || b.timeSlot);
                              setDoctorNote(b.doctorNote || '');
                            }}
                          >
                            <Edit3 size={14} /> Not Free — Propose Time
                          </button>
                        </>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-danger-sm"
                          onClick={() => handleDeleteBooking(b._id)}
                          title="Delete scheduled meeting before it happens"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {isDoctor && isEditingThis && (
                    <form
                      className="reschedule-box"
                      onSubmit={(e) => handleDoctorRescheduleSubmit(e, b._id)}
                    >
                      <input
                        type="date"
                        min={todayStr}
                        className="ss-input"
                        value={proposedDate}
                        onChange={(e) => setProposedDate(e.target.value)}
                        required
                      />
                      <select
                        className="ss-input"
                        value={proposedTimeSlot}
                        onChange={(e) => setProposedTimeSlot(e.target.value)}
                      >
                        {TIME_SLOTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="ss-input"
                        placeholder="Note to patient (optional)..."
                        value={doctorNote}
                        onChange={(e) => setDoctorNote(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        Send Free Time to Patient
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </section>
  );
}
