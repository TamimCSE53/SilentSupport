import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Send, Plus, ShieldAlert, Lock, Stethoscope, Clock, MessageSquare } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './SupportChat.css';

export default function SupportChat() {
  const { user, loading: authLoading } = useAuth();
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [subject, setSubject] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [firstMessage, setFirstMessage] = useState('');
  const [replyText, setReplyText] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingDoctorBlock, setPendingDoctorBlock] = useState(false);
  const endRef = useRef(null);

  const isVerifiedDoctorOrAdmin =
    user && (user.role === 'admin' || (user.role === 'doctor' && user.isDoctorVerified));

  const loadThreads = useCallback(() => {
    if (!user) return Promise.resolve();
    return apiRequest('/api/chat/threads')
      .then((data) => {
        setPendingDoctorBlock(false);
        setThreads(data.threads || []);
      })
      .catch((err) => {
        if (err.message.toLowerCase().includes('awaiting admin verification')) {
          setPendingDoctorBlock(true);
        } else {
          setError(err.message);
        }
      });
  }, [user]);

  const loadMessages = useCallback((threadId) => {
    return apiRequest(`/api/chat/threads/${threadId}`)
      .then((data) => {
        setActiveThread(data.thread);
        setMessages(data.messages || []);
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    apiRequest('/api/chat/threads')
      .then((data) => {
        if (!active) return;
        setPendingDoctorBlock(false);
        const list = data.threads || [];
        setThreads(list);
        if (list.length > 0) {
          return apiRequest(`/api/chat/threads/${list[0]._id}`).then((detail) => {
            if (!active) return;
            setActiveThread(detail.thread);
            setMessages(detail.messages || []);
          });
        }
        return undefined;
      })
      .catch((err) => {
        if (!active) return;
        if (err.message.toLowerCase().includes('awaiting admin verification')) {
          setPendingDoctorBlock(true);
        } else {
          setError(err.message);
        }
      });

    apiRequest('/api/auth/doctors')
      .then((d) => {
        if (active) setDoctors(d.doctors || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  // Poll every 8s so patients & doctors get near real-time messages
  useEffect(() => {
    if (!user || pendingDoctorBlock) return undefined;
    const timer = setInterval(() => {
      loadThreads();
      if (activeThread?._id) {
        loadMessages(activeThread._id);
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [user, pendingDoctorBlock, activeThread?._id, loadThreads, loadMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStartThread = async (e) => {
    e.preventDefault();
    if (!firstMessage.trim() || sending) return;
    setError('');
    setSending(true);
    try {
      const data = await apiRequest('/api/chat/threads', {
        method: 'POST',
        body: JSON.stringify({
          subject: subject.trim() || 'Private Consultation',
          doctorId: selectedDoctorId || null,
          message: firstMessage.trim(),
        }),
      });
      setThreads((prev) => [data.thread, ...prev]);
      setActiveThread(data.thread);
      setMessages(data.messages || []);
      setSubject('');
      setFirstMessage('');
      setShowNewForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeThread || sending) return;
    setError('');
    setSending(true);
    try {
      const data = await apiRequest(`/api/chat/threads/${activeThread._id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText.trim() }),
      });
      setActiveThread(data.thread);
      setMessages((prev) => [...prev, data.message]);
      setThreads((prev) =>
        prev.map((t) => (t._id === data.thread._id ? data.thread : t))
      );
      setReplyText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  if (authLoading) {
    return (
      <section className="page-section">
        <p style={{ color: 'var(--text-secondary)' }}>Loading private chat sanctuary...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="page-section chat-page">
        <GlassCard hover={false} className="chat-gate-card">
          <Lock size={34} style={{ color: 'var(--primary-light)', marginBottom: 10 }} />
          <h1 className="gradient-text">Confidential Doctor Chat</h1>
          <p className="section-subtitle">
            For complete privacy, patients only see their own messages and can never view or reply to other patients. Sign in to message verified doctors.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 18 }}>
            <Link to="/login" className="btn btn-primary">Sign In with 2FA</Link>
            <Link to="/register" className="btn btn-outline">Create Account</Link>
          </div>
        </GlassCard>
      </section>
    );
  }

  if (pendingDoctorBlock || (user.role === 'doctor' && !user.isDoctorVerified)) {
    return (
      <section className="page-section chat-page">
        <GlassCard hover={false} className="chat-gate-card">
          <Clock size={34} style={{ color: '#fbbf24', marginBottom: 10 }} />
          <h1 className="gradient-text">Awaiting Admin Verification</h1>
          <p className="section-subtitle">
            Your doctor registration is under review. Once the Administrator verifies your credentials and adds your Verified Doctor mark, you will be able to view all patient messages and reply.
          </p>
        </GlassCard>
      </section>
    );
  }

  return (
    <section className="page-section chat-page">
      <div className="chat-page-header">
        <div>
          <span className="section-badge">
            <Stethoscope size={14} />{' '}
            {isVerifiedDoctorOrAdmin ? 'VERIFIED DOCTOR INBOX — ALL PATIENTS' : 'PRIVATE PATIENT-DOCTOR CHAT'}
          </span>
          <h1 className="gradient-text">
            {isVerifiedDoctorOrAdmin ? 'Patient Care Console' : 'Talk With Verified Doctors'}
          </h1>
          <p className="section-subtitle">
            {isVerifiedDoctorOrAdmin
              ? 'You can see every patient’s consultation messages and reply directly to help anyone in need.'
              : 'Your chats are 100% isolated. Other patients cannot see or reply to your texts—only verified doctors and admin can reply.'}
          </p>
        </div>
        {user.role === 'patient' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowNewForm((prev) => !prev)}
          >
            <Plus size={16} /> New Doctor Chat
          </button>
        )}
      </div>

      {error && <div className="ss-alert ss-alert--error">{error}</div>}

      {showNewForm && user.role === 'patient' && (
        <GlassCard className="new-thread-card" hover={false}>
          <h3>Start a Confidential Consultation</h3>
          <form onSubmit={handleStartThread} className="new-thread-form">
            <div className="new-thread-grid">
              <input
                type="text"
                className="ss-input"
                placeholder="Topic / Subject (e.g. Exam panic at night)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <select
                className="ss-input"
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
              >
                <option value="">Any Verified Doctor (Care Team)</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullName} — {doc.specialization}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows="3"
              className="ss-input"
              placeholder="Write what you are going through..."
              value={firstMessage}
              onChange={(e) => setFirstMessage(e.target.value)}
              required
            />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setShowNewForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={sending}>
                {sending ? 'Sending...' : 'Send to Doctor'}
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="chat-workspace">
        <GlassCard className="thread-sidebar" hover={false}>
          <div className="thread-sidebar-head">
            <MessageSquare size={16} />
            <strong>{isVerifiedDoctorOrAdmin ? `All Patient Chats (${threads.length})` : `My Private Chats (${threads.length})`}</strong>
          </div>
          {threads.length === 0 ? (
            <p className="empty-threads">
              {user.role === 'patient'
                ? 'No consultations yet. Click "New Doctor Chat" to start.'
                : 'No patient messages yet.'}
            </p>
          ) : (
            <div className="thread-list">
              {threads.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  className={`thread-item ${activeThread?._id === t._id ? 'active' : ''}`}
                  onClick={() => loadMessages(t._id)}
                >
                  <div className="thread-item-top">
                    <span className="thread-patient">{t.patientPseudonym}</span>
                    <span className={`thread-status thread-status--${t.status}`}>{t.status}</span>
                  </div>
                  <div className="thread-subject">{t.subject}</div>
                  <div className="thread-preview">{t.lastMessagePreview}</div>
                  {t.crisisFlagged && (
                    <span className="crisis-pill">
                      <ShieldAlert size={11} /> Crisis Alert
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="chat-page-card" hover={false}>
          {!activeThread ? (
            <div className="chat-empty-pane">
              <Stethoscope size={36} style={{ color: 'var(--primary-light)' }} />
              <p>Select a conversation on the left or start a new confidential consultation.</p>
            </div>
          ) : (
            <>
              <div className="chat-active-header">
                <div>
                  <h3>{activeThread.subject}</h3>
                  <small>
                    Patient: <strong>{activeThread.patientPseudonym}</strong> · Assigned:{' '}
                    {activeThread.assignedDoctorName || 'Verified Care Team'}
                  </small>
                </div>
                <span className={`thread-status thread-status--${activeThread.status}`}>
                  {activeThread.status}
                </span>
              </div>

              {activeThread.crisisFlagged && (
                <div className="chat-page-crisis">
                  <ShieldAlert size={18} />
                  <span>
                    Crisis support reminder: Call or text <strong>988</strong> anytime for free, 24/7 confidential help.
                  </span>
                </div>
              )}

              <div className="chat-page-messages">
                {messages.map((msg) => {
                  const isMine =
                    (user.role === 'patient' && msg.senderRole === 'patient') ||
                    (user.role !== 'patient' && msg.senderId === user.id);

                  return (
                    <div
                      key={msg._id}
                      className={`chat-page-row ${isMine ? 'is-user' : 'is-assistant'}`}
                    >
                      <div className={`chat-page-bubble ${msg.senderRole !== 'patient' ? 'doctor-bubble' : ''}`}>
                        <span className="chat-role-label">
                          <strong>{msg.senderName}</strong>
                          {msg.senderVerifiedDoctor && <VerifiedBadge verified compact />}
                          {msg.senderRole === 'admin' && <span className="admin-tag">Admin</span>}
                        </span>
                        <p>{msg.content}</p>
                        <time className="msg-time">
                          {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </time>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form className="chat-page-form" onSubmit={handleSendReply}>
                <input
                  type="text"
                  className="ss-input"
                  placeholder={
                    isVerifiedDoctorOrAdmin
                      ? `Reply to ${activeThread.patientPseudonym} as ${user.fullName || user.pseudonym}...`
                      : 'Send a confidential follow-up to the doctor...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !replyText.trim()}>
                  <Send size={16} /> Send
                </button>
              </form>
            </>
          )}
        </GlassCard>
      </div>
    </section>
  );
}
