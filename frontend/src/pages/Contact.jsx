import { useState } from 'react';
import GlassCard from '../components/GlassCard';
import { apiRequest } from '../services/api';
import './Contact.css';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('');
    setError('');
    setSending(true);
    try {
      const data = await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setStatus(data.message || 'Message received by our team.');
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="page-section">
      <span className="section-badge">💬 REACH OUR CARE TEAM</span>
      <h1 className="gradient-text">Contact Us</h1>
      <p className="section-subtitle">
        Questions, university partnership inquiries, or safety reports? Send us a confidential message directly to our Administrator inbox.
      </p>

      <GlassCard className="contact-card" hover={false}>
        {error && <div className="ss-alert ss-alert--error">{error}</div>}
        {status && <div className="ss-alert ss-alert--info">{status}</div>}

        <form onSubmit={handleSubmit} className="contact-form">
          <input
            type="text"
            className="ss-input"
            placeholder="Your Name or @Pseudonym"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            type="email"
            className="ss-input"
            placeholder="Your Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <textarea
            rows="4"
            className="ss-input"
            placeholder="Your Message"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />
          <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </GlassCard>
    </section>
  );
}
