import GlassCard from '../components/GlassCard';
import './Login.css';

export default function Login() {
  return (
    <section className="page-section login-section">
      <h2 className="gradient-text">Welcome Back</h2>
      <GlassCard className="login-card">
        <input type="text" placeholder="Pseudonym" />
        <input type="password" placeholder="Password (optional)" />
        <button className="btn btn-primary" style={{width:'100%'}}>Login</button>
        <p style={{marginTop:16, color:'var(--text-muted)'}}>No password? Just enter your pseudonym.</p>
      </GlassCard>
    </section>
  );
}