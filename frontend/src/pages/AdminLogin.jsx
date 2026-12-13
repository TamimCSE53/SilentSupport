import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, KeyRound } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './Register.css';

export const ADMIN_2FA_SESSION_KEY = 'ss_admin_2fa_ok';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { completeAuth } = useAuth();

  const [step, setStep] = useState('credentials');
  const [adminEmail, setAdminEmail] = useState('admin@silentsupport.app');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Every visit to Admin Sign-In requires a fresh Password + Brevo 2FA verification
  useEffect(() => {
    sessionStorage.removeItem(ADMIN_2FA_SESSION_KEY);
    apiRequest('/api/auth/admin-config')
      .then((data) => {
        if (data.adminEmail) setAdminEmail(data.adminEmail);
      })
      .catch(() => {});
  }, []);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: adminEmail, password }),
      });
      setInfoMessage(data.message);
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({ email: adminEmail, code: otpCode, purpose: 'admin-login' }),
      });
      sessionStorage.setItem(ADMIN_2FA_SESSION_KEY, '1');
      completeAuth(data.token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: adminEmail }),
      });
      setInfoMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-section login-section">
      <span className="section-badge"><ShieldAlert size={14} /> RESTRICTED ADMIN PORTAL · MANDATORY 2FA</span>
      <h1 className="gradient-text">Administrator Sign-In</h1>
      <p className="section-subtitle">
        Locked strictly to the fixed administrator email on the server. Every administrator login requires password + a fresh Brevo 2FA code.
      </p>

      <GlassCard className="auth-card" hover={false}>
        {error && <div className="ss-alert ss-alert--error">{error}</div>}
        {infoMessage && <div className="ss-alert ss-alert--info">{infoMessage}</div>}

        {step === 'credentials' ? (
          <form onSubmit={handleAdminLogin} className="auth-form">
            <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'left' }}>
              Fixed Administrator Email
            </label>
            <input
              type="email"
              className="ss-input"
              value={adminEmail}
              readOnly
              aria-label="Fixed administrator email"
            />
            <input
              type="password"
              className="ss-input"
              placeholder="Administrator Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Sending Admin 2FA Code...' : 'Verify & Send Brevo 2FA Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="auth-form">
            <div className="otp-header">
              <KeyRound size={22} />
              <div>
                <strong>Admin 2FA Verification</strong>
                <p>Sent to {adminEmail}</p>
              </div>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="ss-input otp-input"
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              required
            />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Verifying...' : 'Enter Admin Control Center'}
            </button>
            <button type="button" className="btn btn-outline" onClick={handleResend} disabled={loading}>
              Resend Admin 2FA Code
            </button>
          </form>
        )}
      </GlassCard>
    </section>
  );
}
