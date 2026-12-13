import GlassCard from '../components/GlassCard';
import ScrollReveal from '../components/ScrollReveal';
import './Features.css';

const features = [
  { icon:'🕵️', title:'Anonymous Identity', desc:'Auto-generated pseudonyms keep your real identity hidden.' },
  { icon:'💬', title:'Discussion Forums', desc:'Categorized topics: Anxiety, Academic Stress, Relationships, and more.' },
  { icon:'📊', title:'Mood Tracking', desc:'Log daily moods and see beautiful trend charts over time.' },
  { icon:'🆘', title:'Crisis Detection', desc:'Keywords trigger automatic resource suggestions and admin alerts.' },
  { icon:'🔒', title:'Full Encryption', desc:'HTTPS, bcrypt passwords, JWT authentication — your data is safe.' },
  { icon:'📱', title:'Responsive Design', desc:'Calm, minimal interface works on mobile, tablet, and desktop.' },
];

export default function Features() {
  return (
    <section className="page-section features-section">
      <ScrollReveal>
        <span className="section-badge">✨ PLATFORM FEATURES</span>
        <h2 className="section-title gradient-text">Everything You Need,<br/>Anonymously</h2>
        <p className="section-subtitle">Built from the ground up for student mental health.</p>
      </ScrollReveal>
      <div className="features-grid">
        {features.map((f,i) => (
          <ScrollReveal key={i}>
            <GlassCard className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </GlassCard>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}