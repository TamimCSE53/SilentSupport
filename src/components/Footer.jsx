import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h3>💜 SilentSupport</h3>
          <p>Anonymous mental health platform for university students.</p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <Link to="/features">Features</Link>
          <Link to="/crisis">Crisis Support</Link>
          <Link to="/resources">Resources</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <Link to="/contact">Get in Touch</Link>
        </div>
      </div>
      <div className="footer-bottom">© 2026 SilentSupport. All rights reserved.</div>
    </footer>
  );
}