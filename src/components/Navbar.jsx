import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const links = [
  { to: '/', label: 'Home' },
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/mood-tracker', label: 'Mood Tracker' },
  { to: '/forums', label: 'Forums' },
  { to: '/crisis', label: 'Crisis Support' },
  { to: '/resources', label: 'Resources' },
  { to: '/testimonials', label: 'Testimonials' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => setIsOpen(false);

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
      <Link to="/" className="nav-logo" onClick={close}>
        <span className="logo-icon">💜</span> SilentSupport
      </Link>
      <ul className={`nav-links${isOpen ? ' open' : ''}`}>
        {links.map(l => (
          <li key={l.to}>
            <Link to={l.to} className={location.pathname === l.to ? 'active' : ''} onClick={close}>
              {l.label}
            </Link>
          </li>
        ))}
        <li><Link to="/register" className="nav-cta" onClick={close}>Join Anonymously</Link></li>
      </ul>
      <button className={`hamburger${isOpen ? ' open' : ''}`} onClick={()=>setIsOpen(!isOpen)}>
        <span/><span/><span/>
      </button>
      {isOpen && <div className="nav-overlay" onClick={close}></div>}
    </nav>
  );
}