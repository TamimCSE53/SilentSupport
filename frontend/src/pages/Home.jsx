import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ShieldCheck, MessageSquare, Calendar, HeartHandshake, Sparkles } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../context/useAuth';
import { apiRequest } from '../services/api';
import './Home.css';

const statCardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, duration: 0.45, ease: 'easeOut' },
  }),
};

export default function Home() {
  const { user } = useAuth();
  const [live, setLive] = useState({
    verifiedDoctors: 2,
    publishedPosts: 3,
    totalComments: 1,
    activeMoodNotes: 2,
  });

  useEffect(() => {
    let active = true;
    const loadStats = () => {
      apiRequest('/api/stats/live')
        .then((data) => {
          if (active) setLive(data);
        })
        .catch(() => {});
    };
    loadStats();
    const timer = setInterval(loadStats, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const statItems = [
    { value: live.verifiedDoctors, label: 'Verified Doctors' },
    { value: live.publishedPosts, label: 'Community Posts' },
    { value: live.totalComments, label: 'Live Comments' },
    { value: live.activeMoodNotes, label: 'Active 24h Mood Notes' },
  ];

  return (
    <section className="page-section home-hero">
      <motion.div
        className="home-content"
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      >
        <motion.span
          className="section-badge"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <ShieldCheck size={14} /> 100% CONFIDENTIAL · BREVO 2FA PROTECTED
        </motion.span>
        <h1 className="home-title">
          You&apos;re Not Alone.
          <br />
          <span className="gradient-text">Speak Freely.</span>
        </h1>
        <p className="home-subtitle">
          A calm mental health sanctuary for university life. Message Admin-verified doctors privately, drop 24-hour mood notes, share community media, or book QR-verified sessions safely.
        </p>

        <div className="hero-actions">
          <Link to="/chat" className="btn btn-primary btn-lg">
            <MessageSquare size={17} /> {user?.role === 'doctor' ? 'Open Patient Inbox' : 'Talk to a Doctor'}
          </Link>
          {user?.role !== 'doctor' && (
            <Link to="/book-session" className="btn btn-outline btn-lg">
              <Calendar size={17} /> Book Verified Session
            </Link>
          )}
          <Link to="/mood-tracker" className="btn btn-outline btn-lg">
            <Sparkles size={17} /> 24h Mood Notes
          </Link>
        </div>

        {/* Real-Time Database Counters */}
        <div className="stats-row">
          {statItems.map((item, idx) => (
            <motion.div
              key={item.label}
              className="stat-pill"
              custom={idx}
              initial="hidden"
              animate="visible"
              variants={statCardVariants}
              whileHover={{ y: -4 }}
            >
              <strong>{item.value}</strong>
              <small>{item.label}</small>
            </motion.div>
          ))}
        </div>

        {/* User-Friendly Quick Paths */}
        <div className="home-quick-grid">
          <Link to="/chat" className="quick-card-link">
            <GlassCard className="home-quick-card">
              <MessageSquare size={22} className="quick-icon" />
              <h3>Private Doctor Chat</h3>
              <p>Patients never see each other&apos;s messages. Verified doctors view and reply to anyone confidentially.</p>
            </GlassCard>
          </Link>
          <Link to="/mood-tracker" className="quick-card-link">
            <GlassCard className="home-quick-card">
              <HeartHandshake size={22} className="quick-icon" />
              <h3>24h Mood Notes</h3>
              <p>Share an expressive mood bubble for 24 hours, remove it anytime, or practice guided breathing.</p>
            </GlassCard>
          </Link>
          <Link to="/forums" className="quick-card-link">
            <GlassCard className="home-quick-card">
              <Sparkles size={22} className="quick-icon" />
              <h3>Live Community Media</h3>
              <p>Post stories, photos &amp; videos with real-time comments, support hearts, and view counters.</p>
            </GlassCard>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
