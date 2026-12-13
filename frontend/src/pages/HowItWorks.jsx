import ScrollReveal from '../components/ScrollReveal';
import './HowItWorks.css';

const steps = [
  { step:'01', title:'Create Anonymous Account', desc:'No email needed. System generates a unique pseudonym.' },
  { step:'02', title:'Choose Your Topics', desc:'Pick categories that matter to you — Anxiety, Stress, etc.' },
  { step:'03', title:'Write or Read Posts', desc:'Share thoughts or support others — all anonymously.' },
  { step:'04', title:'Track Your Mood', desc:'Log daily moods and watch patterns emerge on your chart.' },
  { step:'05', title:'Get Support in Crisis', desc:'If keywords detect a crisis, we instantly show resources.' },
];

export default function HowItWorks() {
  return (
    <section className="page-section how-section">
      <ScrollReveal>
        <span className="section-badge">🔁 PROCESS</span>
        <h2 className="section-title gradient-text">How SilentSupport Works</h2>
      </ScrollReveal>
      <div className="steps-timeline">
        {steps.map((s,i) => (
          <ScrollReveal key={i}>
            <div className="step-card">
              <div className="step-number">{s.step}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}