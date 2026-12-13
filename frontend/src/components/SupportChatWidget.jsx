import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send, Stethoscope, Maximize2, Lock } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './SupportChatWidget.css';

export default function SupportChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!open || !user || user.role !== 'patient') return;
    apiRequest('/api/chat/threads')
      .then(async (data) => {
        const latest = data.threads?.[0];
        if (latest) {
          setThread(latest);
          const detail = await apiRequest(`/api/chat/threads/${latest._id}`);
          setMessages(detail.messages || []);
        } else {
          setThread(null);
          setMessages([]);
        }
      })
      .catch(() => {});
  }, [open, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending || !user) return;
    setSending(true);
    setInput('');
    try {
      if (!thread) {
        const data = await apiRequest('/api/chat/threads', {
          method: 'POST',
          body: JSON.stringify({ subject: 'Quick Support Chat', message: text }),
        });
        setThread(data.thread);
        setMessages(data.messages || []);
      } else {
        const data = await apiRequest(`/api/chat/threads/${thread._id}/messages`, {
          method: 'POST',
          body: JSON.stringify({ content: text }),
        });
        setThread(data.thread);
        setMessages((prev) => [...prev, data.message]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { _id: `err_${Date.now()}`, senderRole: 'admin', senderName: 'System', content: err.message },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-widget-root">
      {open && (
        <div className="chat-widget-panel" role="dialog" aria-label="Doctor Support Chat">
          <header className="chat-widget-header">
            <div className="chat-widget-title">
              <Stethoscope size={18} />
              <div>
                <strong>Doctor Care Chat</strong>
                <span>1-on-1 Confidential Thread</span>
              </div>
            </div>
            <div className="chat-widget-actions">
              <Link to="/chat" onClick={() => setOpen(false)} title="Open full consultation room">
                <Maximize2 size={16} />
              </Link>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
                <X size={18} />
              </button>
            </div>
          </header>

          {!user ? (
            <div className="chat-widget-messages" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <Lock size={28} style={{ color: 'var(--primary-light)', marginBottom: 8 }} />
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Sign in to start a private consultation. Other patients can never see your messages.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>
                Sign In with 2FA
              </Link>
            </div>
          ) : user.role !== 'patient' ? (
            <div className="chat-widget-messages" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <Stethoscope size={28} style={{ color: 'var(--secondary-light)', marginBottom: 8 }} />
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {user.role === 'doctor' && !user.isDoctorVerified
                  ? 'Your doctor account is awaiting Admin verification.'
                  : 'Open the full consultation desk to view and reply to all patient chats.'}
              </p>
              <Link to="/chat" className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>
                Open Doctor Chat Desk
              </Link>
            </div>
          ) : (
            <>
              <div className="chat-widget-messages">
                {messages.length === 0 ? (
                  <div className="chat-bubble chat-bubble--assistant">
                    Send a confidential message below. Only verified doctors and the platform admin can read and reply to your thread.
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m._id}
                      className={`chat-bubble ${m.senderRole === 'patient' ? 'chat-bubble--user' : 'chat-bubble--assistant'}`}
                    >
                      <small style={{ display: 'block', opacity: 0.75, marginBottom: 4 }}>
                        {m.senderName} {m.senderVerifiedDoctor ? '✓ Verified Doctor' : ''}
                      </small>
                      {m.content}
                    </div>
                  ))
                )}
                <div ref={endRef} />
              </div>

              <form className="chat-widget-form" onSubmit={sendMessage}>
                <input
                  type="text"
                  placeholder="Write privately to a doctor..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button type="submit" disabled={sending || !input.trim()} aria-label="Send message">
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        className="chat-widget-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle Doctor Support Chat"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        <span>{open ? 'Close' : 'Doctor Chat'}</span>
      </button>
    </div>
  );
}
