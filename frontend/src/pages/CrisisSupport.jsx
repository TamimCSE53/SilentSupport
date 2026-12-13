import CrisisBanner from '../components/CrisisBanner';
import GlassCard from '../components/GlassCard';
import './CrisisSupport.css';

const resources = [
  { name:'National Suicide Prevention Lifeline', number:'988', desc:'24/7 free, confidential support.' },
  { name:'Crisis Text Line', number:'Text HOME to 741741', desc:'Free crisis counseling via text.' },
  { name:'University Counseling Center', number:'+1 (555) 123-4567', desc:'On-campus mental health services.' },
];

export default function CrisisSupport() {
  return (
    <section className="page-section crisis-section">
      <h2 className="gradient-text">Crisis Support</h2>
      <CrisisBanner message="If you're experiencing a mental health emergency, please use one of the resources below immediately." />
      <div className="crisis-grid">
        {resources.map((r,i) => (
          <GlassCard key={i} className="crisis-card">
            <h3>{r.name}</h3>
            <div className="crisis-number">{r.number}</div>
            <p>{r.desc}</p>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}