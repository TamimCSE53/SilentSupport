// ForumPost.jsx
import { useParams } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
import './ForumPost.css';

const dummyPost = { id:1, category:'Anxiety', title:'Feeling overwhelmed before exams', pseudonym:'@CalmKoala', content:'I can’t stop thinking about finals. It’s 3 AM and I’m just staring at my notes. Anyone else feel this way?', replies:[
  {id:1, pseudonym:'@NightOwl', text:'You’re not alone. Try the 25/5 study method, it helped me a lot.'},
  {id:2, pseudonym:'@ZenMaster', text:'Sending you a virtual hug. Remember to take breaks.'},
]};

export default function ForumPost() {
  const { id } = useParams();
  // in real app fetch post by id
  const post = dummyPost; // use id
  return (
    <section className="page-section forum-post-page">
      <GlassCard className="post-main">
        <span className="post-category-badge">{post.category}</span>
        <h2>{post.title}</h2>
        <p className="post-content">{post.content}</p>
        <div className="post-actions">
          <span className="author">— {post.pseudonym}</span>
          <button className="btn btn-outline btn-sm">Report</button>
        </div>
      </GlassCard>
      <div className="replies-section">
        <h3>Replies ({post.replies.length})</h3>
        {post.replies.map(r => (
          <GlassCard key={r.id} className="reply-card">
            <p>{r.text}</p>
            <span className="author">{r.pseudonym}</span>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}