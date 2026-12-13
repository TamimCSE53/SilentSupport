import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} style={{ color: 'var(--primary)' }} /> SilentSupport
          </h3>
          <p>Confidential mental health, verified doctors, QR session care, 24h mood notes, and community support.</p>
        </div>
        <div>
          <h4>Care &amp; Support</h4>
          <Link to="/chat">Doctor Chat</Link>
          <Link to="/book-session">Book a Session</Link>
          <Link to="/forums">Community Feed</Link>
          <Link to="/mood-tracker">24h Mood Notes</Link>
        </div>
        <div>
          <h4>Platform</h4>
          <Link to="/features">Features</Link>
          <Link to="/crisis">Crisis Support</Link>
          <Link to="/resources">Resources</Link>
          <Link to="/privacy">Privacy Policy</Link>
        </div>
        <div>
          <h4>Get Started</h4>
          <Link to="/register">Register (Patient / Doctor)</Link>
          <Link to="/login">Sign In with 2FA</Link>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/contact">Get in Touch</Link>
        </div>
      </div>
      <div className="footer-bottom">© 2026 SilentSupport Sanctuary. All rights reserved.</div>
    </footer>
  );
}
