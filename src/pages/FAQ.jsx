import { useState } from 'react';
import GlassCard from '../components/GlassCard';
import './FAQ.css';

const faqs = [
  { q:'Is my identity really safe?', a:'Yes. We never ask for real names. All posts are under system-generated pseudonyms.' },
  { q:'Can I talk about suicidal thoughts?', a:'Absolutely. If you mention crisis keywords, we’ll automatically show resources and notify our admin.' },
  { q:'Is this a therapy service?', a:'No, SilentSupport is a peer-support platform, not a substitute for professional therapy.' },
];

export default function FAQ() {
  const [open, setOpen] = useState(null);
  return (
    <section className="page-section faq-section">
      <h2 className="gradient-text">Frequently Asked Questions</h2>
      <div className="faq-list">
        {faqs.map((f,i) => (
          <GlassCard key={i} className={`faq-item ${open===i ? 'open' : ''}`} onClick={() => setOpen(open===i ? null : i)}>
            <div className="faq-question">
              <span>{f.q}</span>
              <span className="faq-icon">{open===i ? '−' : '+'}</span>
            </div>
            {open===i && <div className="faq-answer">{f.a}</div>}
          </GlassCard>
        ))}
      </div>
    </section>
  );
}