import GlassCard from '../components/GlassCard';
import './ResourceCenter.css';

const articles = [
  { title:'5 Breathing Techniques for Anxiety', excerpt:'Learn how deep breathing can calm your nervous system...' },
  { title:'How to Support a Friend with Depression', excerpt:'Tips on being there for someone without overstepping...' },
  { title:'Understanding Academic Burnout', excerpt:'Signs you might be burning out and how to recover...' },
];

export default function ResourceCenter() {
  return (
    <section className="page-section resources-section">
      <h2 className="gradient-text">Mental Health Resources</h2>
      <div className="resources-grid">
        {articles.map((a,i) => (
          <GlassCard key={i} className="resource-card">
            <h3>{a.title}</h3>
            <p>{a.excerpt}</p>
            <button className="btn btn-outline btn-sm">Read More</button>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}