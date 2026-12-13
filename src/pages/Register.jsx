import { useState } from 'react';
import GlassCard from '../components/GlassCard';
import './Register.css';

export default function Register() {
  const [pseudonym, setPseudonym] = useState('');
  const generatePseudonym = () => {
    const adj = ['Mystic', 'Brave', 'Calm', 'Silent', 'Cosmic'];
    const noun = ['Panda', 'Eagle', 'Fox', 'Star', 'River'];
    setPseudonym(`@${adj[Math.floor(Math.random()*5)]}${noun[Math.floor(Math.random()*5)]}${Math.floor(Math.random()*100)}`);
  };

  return (
    <section className="page-section register-section">
      <h2 className="gradient-text">Join Anonymously</h2>
      <GlassCard className="register-card">
        <p style={{marginBottom:20, color: 'var(--text-secondary)'}}>We never store real identities.</p>
        <button onClick={generatePseudonym} className="btn btn-accent">Generate Pseudonym</button>
        {pseudonym && (
          <div className="pseudonym-display">
            Your pseudonym: <strong>{pseudonym}</strong>
          </div>
        )}
        <button className="btn btn-primary" style={{marginTop:30}}>Continue to Dashboard</button>
      </GlassCard>
    </section>
  );
}