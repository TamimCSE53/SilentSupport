import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, MessageSquare, Calendar, HeartPulse, Trash2, CheckCircle2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import MoodChart from '../components/MoodChart';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './Profile.css';

export default function Profile() {
  const { user } = useAuth();
  const [moods, setMoods] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    Promise.all([
      apiRequest('/api/moods').catch(() => ({ moods: [] })),
      apiRequest('/api/sessions/my').catch(() => ({ bookings: [] })),
    ]).then(([moodRes, sessRes]) => {
      if (!active) return;
      const mapped = (moodRes.moods || []).slice(-7).map((m) => ({
        label: m.label || new Date(m.createdAt).toLocaleDateString([], { weekday: 'short' }),
        value: m.value <= 5 ? m.value * 20 : m.value,
      }));
      setMoods(mapped);
      setBookings(sessRes.bookings || []);
    });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  const handleConfirmNewTime = async (id) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/api/sessions/${id}/patient-confirm`, { method: 'PATCH' });
      setBookings((prev) => prev.map((b) => (b._id === data.booking._id ? data.booking : b)));
      setNotice(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteMeeting = async (id) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/sessions/${id}`, { method: 'DELETE' });
      setBookings((prev) => prev.filter((b) => b._id !== id));
      setNotice('Scheduled meeting deleted before happening.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-section profile-section">
      <GlassCard className="profile-card" hover={false}>
        <div className="profile-top">
          <span className="section-badge">
            <ShieldCheck size={14} /> {user.role.toUpperCase()} PROFILE
          </span>
          {user.role === 'doctor' && (
            <VerifiedBadge
              verified={user.isDoctorVerified}
              pending={user.doctorVerificationStatus === 'pending'}
            />
          )}
        </div>

        <h1 className="gradient-text" style={{ marginBottom: 6 }}>
          {user.role === 'doctor' && user.fullName ? user.fullName : user.pseudonym}
        </h1>
        <p className="profile-handle">
          {user.pseudonym} · {user.email}
        </p>

        {error && <div className="ss-alert ss-alert--error">{error}</div>}
        {notice && <div className="ss-alert ss-alert--info">{notice}</div>}

        {user.role === 'doctor' && (
          <div className="doctor-profile-meta">
            <div><strong>Specialization:</strong> {user.specialization || 'General'}</div>
            <div><strong>License ID:</strong> {user.licenseNumber || 'N/A'}</div>
            <div><strong>Session Fee:</strong> ${user.sessionFee ?? 25}</div>
            {!user.isDoctorVerified && (
              <p className="ss-alert ss-alert--info" style={{ marginTop: 12 }}>
                Your doctor verification is pending Administrator review. Once approved, a Verified Doctor mark appears on your profile and you can reply to all patient chats.
              </p>
            )}
          </div>
        )}

        <div className="profile-quick-actions">
          <Link to="/chat" className="btn btn-primary">
            <MessageSquare size={16} />
            {user.role === 'doctor' ? 'Open Patient Chat Desk' : 'Private Doctor Chat'}
          </Link>
          <Link to="/book-session" className="btn btn-outline">
            <Calendar size={16} /> {user.role === 'doctor' ? 'Manage Schedule' : 'Book / View Sessions'}
          </Link>
          <Link to="/mood-tracker" className="btn btn-outline">
            <HeartPulse size={16} /> 24h Mood Notes
          </Link>
        </div>

        {/* Scheduled Meetings directly inside Patient & Doctor Profiles with Delete option before happening */}
        <h3 style={{ marginTop: 28, textAlign: 'left' }}>
          Scheduled Meetings ({bookings.length})
        </h3>
        {bookings.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'left' }}>
            No scheduled meetings yet.
          </p>
        ) : (
          <div className="profile-meetings-list">
            {bookings.map((b) => {
              const canDelete = b.bookingStatus !== 'completed' && b.sessionDate >= todayStr;
              return (
                <div key={b._id} className="profile-meeting-item">
                  <div style={{ textAlign: 'left' }}>
                    <strong>{b.bookingCode}</strong> ·{' '}
                    {user.role === 'doctor' ? b.patientPseudonym : b.doctorName} ({b.sessionMode})
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {b.sessionDate} at {b.timeSlot} · Status: <strong>{b.bookingStatus.replaceAll('_', ' ')}</strong>
                    </div>
                    {b.bookingStatus === 'awaiting_patient_confirm' && b.proposedDate && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--primary)', marginTop: 4 }}>
                        Doctor proposed free time: <strong>{b.proposedDate} at {b.proposedTimeSlot}</strong>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {user.role !== 'doctor' && b.bookingStatus === 'awaiting_patient_confirm' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleConfirmNewTime(b._id)}
                      >
                        <CheckCircle2 size={14} /> Confirm Time
                      </button>
                    )}
                    {user.role === 'doctor' && (
                      <Link to="/book-session" className="btn btn-outline btn-sm">
                        Edit / Review
                      </Link>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-danger-sm"
                        onClick={() => handleDeleteMeeting(b._id)}
                        title="Delete meeting before it happens"
                      >
                        <Trash2 size={13} /> Delete Meeting
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <h3 style={{ marginTop: 28 }}>Recent Wellness Timeline</h3>
        {moods.length > 0 ? (
          <MoodChart data={moods} />
        ) : (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No mood entries yet. Drop a 24-hour Mood Note to track your wellness trend.
          </p>
        )}
      </GlassCard>
    </section>
  );
}
