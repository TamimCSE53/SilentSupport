import { useState } from 'react';
import GlassCard from '../components/GlassCard';
import './Contact.css';

export default function Contact() {
  const [form, setForm] = useState({ name:'', email:'', message:'' });
  const handleSubmit = (e) => { e.preventDefault(); alert('Message sent (demo)'); };

  return (
    <section className="page-section contact-section">
      <h2 className="gradient-text">Get In Touch</h2>
      <GlassCard className="contact-card">
        <form onSubmit={handleSubmit}>
          <input type="text" placeholder="Your name (optional)" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} />
          <input type="email" placeholder="Email (optional)" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} />
          <textarea placeholder="Your message..." rows={5} value={form.message} onChange={e=>setForm({...form,message:e.target.value})} />
          <button type="submit" className="btn btn-primary">Send Message</button>
        </form>
      </GlassCard>
    </section>
  );
}