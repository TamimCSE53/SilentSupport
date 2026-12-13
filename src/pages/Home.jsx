import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';
import './Home.css';

export default function Home() {
  return (
    <section className="page-section home-hero">
      <motion.div className="home-content" initial={{ opacity:0, y:50 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.8 }}>
        <span className="section-badge">🛡️ 100% ANONYMOUS</span>
        <h1 className="home-title">You're Not Alone.<br/><span className="gradient-text">Speak Freely.</span></h1>
        <p className="home-subtitle">A safe, anonymous mental health platform for university students. Share your thoughts, track emotions, and find peer support — without fear of judgment.</p>
        <div className="hero-actions">
          <Link to="/register" className="btn btn-primary btn-lg">Start Anonymously</Link>
          <Link to="/how-it-works" className="btn btn-outline btn-lg">How It Works</Link>
        </div>
        <div className="stats-row">
          <div className="stat"><AnimatedCounter end={15000} /> <small>Students Supported</small></div>
          <div className="stat"><AnimatedCounter end={5000} /> <small>Anonymous Posts</small></div>
          <div className="stat"><span className="stat-percent">98%</span> <small>Privacy Rating</small></div>
        </div>
      </motion.div>
    </section>
  );
}