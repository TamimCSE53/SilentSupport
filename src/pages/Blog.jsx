// Blog.jsx
import { Link } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
const posts = [{id:1,title:'5 Ways to Manage Exam Stress',excerpt:'...'}, {id:2,title:'Why Sleep Matters',excerpt:'...'}];
export default function Blog() {
  return (
    <section className="page-section">
      <h2 className="gradient-text">Blog</h2>
      <div style={{display:'grid', gap:20, maxWidth:800}}>
        {posts.map(p => (
          <GlassCard key={p.id}><h3>{p.title}</h3><p>{p.excerpt}</p><Link to={`/blog/${p.id}`} className="btn btn-outline btn-sm">Read</Link></GlassCard>
        ))}
      </div>
    </section>
  );
}