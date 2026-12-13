import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, LogOut, User, Sparkles, BadgeCheck, Palette, Check } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';
import { apiRequest } from '../services/api';
import './Navbar.css';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, activeTheme, themes, setTheme } = useTheme();

  const links = [
    { to: '/', label: 'Home' },
    { to: '/chat', label: user?.role === 'doctor' ? 'Patient Inbox' : 'Doctor Chat' },
    { to: '/book-session', label: user?.role === 'doctor' ? 'My Schedule' : 'Book Session' },
    { to: '/forums', label: 'Community' },
    { to: '/mood-tracker', label: 'Mood Notes' },
    { to: '/crisis', label: 'Crisis Help' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin' || sessionStorage.getItem('ss_admin_2fa_ok') !== '1') {
      return undefined;
    }
    let active = true;
    const checkAlerts = () => {
      apiRequest('/api/admin/overview')
        .then((d) => {
          if (active) setUnreadAlerts(d.stats?.unreadNotificationsCount || 0);
        })
        .catch(() => {});
    };
    checkAlerts();
    const timer = setInterval(checkAlerts, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user]);

  const close = () => {
    setIsOpen(false);
    setThemeMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setUnreadAlerts(0);
    close();
    navigate('/');
  };

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`} aria-label="Main navigation">
      <Link to="/" className="nav-logo" onClick={close}>
        <span className="logo-icon"><Sparkles size={18} /></span>
        <span>SilentSupport</span>
      </Link>

      <ul className={`nav-links${isOpen ? ' open' : ''}`}>
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className={location.pathname === l.to ? 'active' : ''} onClick={close}>
              {l.label}
            </Link>
          </li>
        ))}

        <li className="theme-picker-wrap">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            className="nav-theme-btn"
            onClick={() => setThemeMenuOpen((prev) => !prev)}
            title="Choose Sanctuary Theme"
            aria-label="Choose Sanctuary Theme"
          >
            <Palette size={15} />
            <span>{activeTheme.label}</span>
          </motion.button>

          <AnimatePresence>
            {themeMenuOpen && (
              <motion.div
                className="theme-popover"
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.16 }}
              >
                {themes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-option ${theme === t.id ? 'active' : ''}`}
                    onClick={() => {
                      setTheme(t.id);
                      setThemeMenuOpen(false);
                    }}
                  >
                    <span
                      className="theme-swatch"
                      style={{ background: `linear-gradient(135deg, ${t.swatch}, ${t.accent})` }}
                    />
                    <span>{t.label}</span>
                    {theme === t.id && <Check size={14} style={{ marginLeft: 'auto' }} />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </li>

        {user ? (
          <>
            {user.role === 'admin' ? (
              <li>
                <Link to="/admin" className={`nav-badge-link${location.pathname === '/admin' ? ' active' : ''}`} onClick={close}>
                  <ShieldCheck size={15} />
                  <span>Control Center</span>
                  {unreadAlerts > 0 && <span className="nav-count-pill">{unreadAlerts}</span>}
                </Link>
              </li>
            ) : (
              <li>
                <Link to="/profile" className={`nav-badge-link${location.pathname === '/profile' ? ' active' : ''}`} onClick={close}>
                  {user.role === 'doctor' && user.isDoctorVerified ? (
                    <BadgeCheck size={15} />
                  ) : (
                    <User size={15} />
                  )}
                  <span>{user.pseudonym}</span>
                </Link>
              </li>
            )}
            <li>
              <button type="button" className="nav-logout-btn" onClick={handleLogout}>
                <LogOut size={15} /> Log Out
              </button>
            </li>
          </>
        ) : (
          <>
            <li>
              <Link to="/login" className={location.pathname === '/login' ? 'active' : ''} onClick={close}>
                Log In
              </Link>
            </li>
            <li>
              <Link to="/register" className="nav-cta" onClick={close}>
                Join Safe
              </Link>
            </li>
          </>
        )}
      </ul>

      <button
        type="button"
        className={`hamburger${isOpen ? ' open' : ''}`}
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Toggle navigation menu"
        aria-expanded={isOpen}
      >
        <span /><span /><span />
      </button>

      {isOpen && <div className="nav-overlay" onClick={close} />}
    </nav>
  );
}
