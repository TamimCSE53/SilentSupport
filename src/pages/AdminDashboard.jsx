import GlassCard from '../components/GlassCard';
import './AdminDashboard.css';

const flaggedPosts = [
  { id:1, pseudonym:'@TroubledMind', content:'I just want to disappear...', crisis:true },
  { id:2, pseudonym:'@AngryOwl', content:'This professor is unfair!', crisis:false },
];

export default function AdminDashboard() {
  return (
    <section className="page-section admin-section">
      <h2 className="gradient-text">Admin Dashboard</h2>
      <GlassCard className="admin-card">
        <h3>Flagged Posts</h3>
        <table className="admin-table">
          <thead>
            <tr><th>ID</th><th>Pseudonym</th><th>Content</th><th>Crisis</th><th>Action</th></tr>
          </thead>
          <tbody>
            {flaggedPosts.map(p => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.pseudonym}</td>
                <td>{p.content}</td>
                <td>{p.crisis ? '⚠️' : '—'}</td>
                <td><button className="btn btn-sm btn-outline">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
      <GlassCard className="admin-card">
        <h3>Analytics</h3>
        <p>Active Users: 234 | Posts Today: 45 | Mood Entries: 78</p>
      </GlassCard>
    </section>
  );
}