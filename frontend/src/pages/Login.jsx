import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, KeyRound } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { apiRequest, getDeviceId } from '../services/api';
import { useAuth } from '../context/useAuth';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const { completeAuth } = useAuth();

  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, deviceId: getDeviceId() }),
      });

      if (data.requires2FA === false && data.token && data.user) {
        completeAuth(data.token, data.user);
        navigate(data.user.role === 'doctor' ? '/chat' : '/profile');
        return;
      }

      setVerifiedEmail(data.email);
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
        body: JSON.stringify({ email: verifiedEmail, code: otpCode, deviceId: getDeviceId() }),
      });
      completeAuth(data.token, data.user);
      navigate(data.user?.role === 'doctor' ? '/chat' : '/profile');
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
        body: JSON.stringify({ email: verifiedEmail }),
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
      <span className="section-badge"><Lock size={14} /> TWO-FACTOR AUTHENTICATION</span>
      <h1 className="gradient-text">Welcome Back</h1>
      <p className="section-subtitle">Sign in with your pseudonym or email, verified by a Brevo 2FA code.</p>

      <GlassCard className="auth-card" hover={false}>
        {error && <div className="ss-alert ss-alert--error">{error}</div>}
        {infoMessage && <div className="ss-alert ss-alert--info">{infoMessage}</div>}

        {step === 'credentials' ? (
          <form onSubmit={handleLogin} className="auth-form">
            <input
              type="text"
              className="ss-input"
              placeholder="Pseudonym (@CalmRiver42) or Email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <input
              type="password"
              className="ss-input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Sending 2FA Code...' : 'Continue with Brevo 2FA'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="auth-form">
            <div className="otp-header">
              <KeyRound size={22} />
              <div>
                <strong>Enter 6-Digit 2FA Code</strong>
                <p>Sent to {verifiedEmail}</p>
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
            <button type="submit" className="btn btn-primary" disabled={loading || otpCode.length !== 6}>
              {loading ? 'Verifying...' : 'Verify & Log In'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleResend} disabled={loading}>
              Resend Code
            </button>
          </form>
        )}

        <p className="auth-footer-note">
          New here? <Link to="/register">Join anonymously</Link> · <Link to="/admin/login">Admin Portal</Link>
        </p>
      </GlassCard>
    </section>
  );
}
