import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Clock, Sparkles, Wind, Send } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import MoodChart from '../components/MoodChart';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import { formatRemaining24h } from '../utils/time';
import './MoodTracker.css';

const MOOD_PRESETS = [
  { emoji: '😌', key: 'Calm', value: 5 },
  { emoji: '🙂', key: 'Hopeful', value: 4 },
  { emoji: '😓', key: 'Stressed', value: 3 },
  { emoji: '😰', key: 'Anxious', value: 2 },
  { emoji: '😔', key: 'Low', value: 1 },
];

const DEFAULT_TREND = [
  { label: 'Mon', value: 60 },
  { label: 'Tue', value: 40 },
  { label: 'Wed', value: 80 },
  { label: 'Thu', value: 60 },
];

export default function MoodTracker() {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(MOOD_PRESETS[0]);
  const [noteInput, setNoteInput] = useState('');
  const [chartData, setChartData] = useState(DEFAULT_TREND);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  // Calm breathing exercise state
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Inhale gently (4s)');

  useEffect(() => {
    let active = true;

    const loadAll = () => {
      apiRequest('/api/moods/notes')
        .then((data) => {
          if (active) setNotes(data.notes || []);
        })
        .catch(() => {});

      if (user) {
        apiRequest('/api/moods')
          .then((data) => {
            if (!active) return;
            if (data.moods?.length) {
              setChartData(
                data.moods.slice(-10).map((m) => ({
                  label: m.label || new Date(m.createdAt).toLocaleDateString([], { weekday: 'short' }),
                  value: m.value <= 5 ? m.value * 20 : m.value,
                }))
              );
            }
          })
          .catch(() => {});
      }
    };

    loadAll();
    const poll = setInterval(loadAll, 8000);
    const tick = setInterval(() => setNowMs(Date.now()), 15000);

    return () => {
      active = false;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [user]);

  useEffect(() => {
    if (!breathingActive) return undefined;
    const phases = [
      { label: 'Inhale gently (4s)', duration: 4000 },
      { label: 'Hold softly (4s)', duration: 4000 },
      { label: 'Exhale slowly (6s)', duration: 6000 },
    ];
    let idx = 0;
    let timer;
    const cycle = () => {
      setBreathPhase(phases[idx].label);
      const wait = phases[idx].duration;
      idx = (idx + 1) % phases.length;
      timer = setTimeout(cycle, wait);
    };
    cycle();
    return () => clearTimeout(timer);
  }, [breathingActive]);

  const myActiveNote = user ? notes.find((n) => n.userId === user.id || n.userId?._id === user.id) : null;
  const visibleOtherNotes = notes.filter((n) => !myActiveNote || n._id !== myActiveNote._id);

  const handleShareNote = async (e) => {
    e.preventDefault();
    if (!user) return;
    const cleanText = noteInput.trim();
    if (!cleanText) return;
    setError('');
    setStatusMsg('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/api/moods/notes', {
        method: 'POST',
        body: JSON.stringify({
          moodEmoji: selectedPreset.emoji,
          mood: selectedPreset.key,
          value: selectedPreset.value,
          note: cleanText,
        }),
      });
      setNotes((prev) => [
        data.note,
        ...prev.filter((n) => n.userId !== user.id),
      ]);
      if (data.entry) {
        setChartData((prev) => [
          ...prev.slice(-9),
          { label: data.entry.label || 'Now', value: data.entry.value * 20 },
        ]);
      }
      setNoteInput('');
      setStatusMsg('Your 24-hour Mood Note is live! It expires automatically in 24h or whenever you remove it.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveNote = async (noteId) => {
    setError('');
    setStatusMsg('');
    try {
      await apiRequest(`/api/moods/notes/${noteId}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
      setStatusMsg('Your 24-hour Mood Note was removed.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-section mood-section">
      <span className="section-badge">
        <Sparkles size={14} /> 24-HOUR MOOD NOTES · AUTO-EXPIRES IN 24H
      </span>
      <h1 className="gradient-text">Mood Notes &amp; Reflection</h1>
      <p className="section-subtitle">
        Drop a short Instagram/Messenger-style mood bubble visible for 24 hours. Remove it anytime, track your emotional trend, or pause for a guided breathing cycle.
      </p>

      {error && <div className="ss-alert ss-alert--error">{error}</div>}
      {statusMsg && <div className="ss-alert ss-alert--info">{statusMsg}</div>}

      {/* Instagram / Messenger Style 24h Notes Tray */}
      <GlassCard className="notes-tray-card" hover={false}>
        <div className="notes-tray-header">
          <h3>Active 24-Hour Notes ({notes.length})</h3>
          <small>
            {user?.role === 'doctor' || user?.role === 'admin'
              ? 'Doctors & Admin see active patient notes to offer support'
              : 'Your note stays private from other patients · Doctor encouragement notes appear alongside'}
          </small>
        </div>

        <div className="notes-strip">
          {/* Your own 24h note slot */}
          <div className="note-story-item">
            <div className={`note-speech-bubble ${myActiveNote ? 'has-note' : 'empty-note'}`}>
              {myActiveNote ? (
                <>
                  <div className="bubble-text">
                    <span>{myActiveNote.moodEmoji}</span> {myActiveNote.note}
                  </div>
                  <div className="bubble-meta">
                    <span><Clock size={11} /> {formatRemaining24h(myActiveNote.expiresAt, nowMs)}</span>
                    <button
                      type="button"
                      className="bubble-remove-btn"
                      onClick={() => handleRemoveNote(myActiveNote._id)}
                      title="Remove my 24h note"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </>
              ) : (
                <span>{user ? 'Share a thought for 24h...' : 'Sign in to drop a 24h note'}</span>
              )}
            </div>
            <div className={`note-avatar-ring ${myActiveNote ? 'active-ring' : ''}`}>
              <span>{myActiveNote?.moodEmoji || '➕'}</span>
            </div>
            <strong className="note-author-label">{user ? `${user.pseudonym} (You)` : 'Your Note'}</strong>
          </div>

          {/* Visible Verified Doctor Notes (and patient notes when viewed by Doctors/Admin) */}
          {visibleOtherNotes.map((n) => (
            <div key={n._id} className="note-story-item">
              <div className="note-speech-bubble has-note">
                <div className="bubble-text">
                  <span>{n.moodEmoji}</span> {n.note}
                </div>
                <div className="bubble-meta">
                  <span><Clock size={11} /> {formatRemaining24h(n.expiresAt, nowMs)}</span>
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      className="bubble-remove-btn"
                      onClick={() => handleRemoveNote(n._id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
              <div className="note-avatar-ring active-ring">
                <span>{n.moodEmoji}</span>
              </div>
              <strong className="note-author-label">{n.pseudonym}</strong>
              {n.authorDoctorVerified && <VerifiedBadge verified compact />}
            </div>
          ))}
        </div>

        {/* Share / Replace 24h Mood Note Form */}
        {user ? (
          <form onSubmit={handleShareNote} className="share-note-form">
            <div className="mood-selector">
              {MOOD_PRESETS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={`mood-btn ${selectedPreset.key === m.key ? 'active' : ''}`}
                  onClick={() => setSelectedPreset(m)}
                >
                  {m.emoji} {m.key}
                </button>
              ))}
            </div>
            <div className="note-input-row">
              <input
                type="text"
                maxLength={120}
                className="ss-input"
                placeholder="Drop a 24-hour mood note (max 120 chars)..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={submitting || !noteInput.trim()}>
                <Send size={15} /> {myActiveNote ? 'Update Note' : 'Share 24h Note'}
              </button>
            </div>
          </form>
        ) : (
          <p className="mood-guest-hint">
            <Link to="/login">Sign in with 2FA</Link> to post and manage your own 24-hour Mood Note.
          </p>
        )}
      </GlassCard>

      <div className="mood-bottom-grid">
        <GlassCard className="mood-card" hover={false}>
          <h3>Your Wellness Trend</h3>
          <MoodChart data={chartData} />
        </GlassCard>

        <GlassCard className="mood-card breathing-card" hover={false}>
          <h3><Wind size={18} /> 4-4-6 Grounding Breath</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Slow your nervous system in under a minute whenever stress spikes.
          </p>
          <div className={`breathing-circle ${breathingActive ? 'animating' : ''}`}>
            <span>{breathingActive ? breathPhase : 'Ready'}</span>
          </div>
          <button
            type="button"
            className={`btn ${breathingActive ? 'btn-outline' : 'btn-primary'}`}
            onClick={() => setBreathingActive((prev) => !prev)}
          >
            {breathingActive ? 'Stop Exercise' : 'Start Guided Breathing'}
          </button>
        </GlassCard>
      </div>
    </section>
  );
}
