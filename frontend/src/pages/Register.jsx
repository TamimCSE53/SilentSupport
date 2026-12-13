import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, RefreshCw, KeyRound, Stethoscope, UserRound } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/useAuth';
import './Register.css';

const ADJECTIVES = ['Calm', 'Gentle', 'Silent', 'Brave', 'Kind', 'Serene', 'Starry', 'Quiet'];
const NOUNS = ['River', 'Fox', 'Willow', 'Panda', 'Harbor', 'Cloud', 'Meadow', 'Owl'];

export default function Register() {
  const navigate = useNavigate();
  const { completeAuth } = useAuth();

  const [accountType, setAccountType] = useState('patient'); // 'patient' | 'doctor'
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [pseudonym, setPseudonym] = useState('');
  const [fullName, setFullName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [sessionFee, setSessionFee] = useState('25');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const generatePseudonym = () => {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 90);
    setPseudonym(`@${adj}${noun}${num}`);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const payload = {
        accountType,
        pseudonym,
        email,
        password,
        ...(accountType === 'doctor'
          ? {
              fullName,
              specialization,
              licenseNumber,
              sessionFee: Number(sessionFee) || 25,
              bio,
            }
          : {}),
      };
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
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
      const data = await apiRequest('/api/auth/verify-registration', {
        method: 'POST',
        body: JSON.stringify({ email, code: otpCode }),
      });
      completeAuth(data.token, data.user);
      navigate(data.user.role === 'doctor' ? '/chat' : '/profile');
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
        body: JSON.stringify({ email }),
      });
      setInfoMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-section register-section">
      <span className="section-badge"><ShieldCheck size={14} /> BREVO 2FA PROTECTED</span>
      <h1 className="gradient-text">
        {accountType === 'doctor' ? 'Doctor Application' : 'Join Anonymously'}
      </h1>
      <p className="section-subtitle">
        {accountType === 'doctor'
          ? 'Register as a mental health specialist. After Brevo 2FA verification, an Administrator reviews your license to grant your Verified Doctor mark.'
          : 'Your public identity is only your anonymous pseudonym. Email is encrypted and used solely for 2FA security.'}
      </p>

      <GlassCard className="auth-card" hover={false}>
        {step === 'form' && (
          <div className="role-switcher" role="tablist">
            <button
              type="button"
              className={`role-tab ${accountType === 'patient' ? 'active' : ''}`}
              onClick={() => setAccountType('patient')}
            >
              <UserRound size={15} /> Patient
            </button>
            <button
              type="button"
              className={`role-tab ${accountType === 'doctor' ? 'active' : ''}`}
              onClick={() => setAccountType('doctor')}
            >
              <Stethoscope size={15} /> Register as Doctor
            </button>
          </div>
        )}

        {error && <div className="ss-alert ss-alert--error">{error}</div>}
        {infoMessage && <div className="ss-alert ss-alert--info">{infoMessage}</div>}

        {step === 'form' ? (
          <form onSubmit={handleRegister} className="auth-form">
            <div className="pseudo-row">
              <input
                type="text"
                className="ss-input"
                placeholder={accountType === 'doctor' ? '@DrHandle' : '@YourPseudonym'}
                value={pseudonym}
                onChange={(e) => setPseudonym(e.target.value)}
                required
              />
              <button type="button" className="btn btn-outline" onClick={generatePseudonym}>
                <RefreshCw size={15} /> Generate
              </button>
            </div>

            {accountType === 'doctor' && (
              <>
                <input
                  type="text"
                  className="ss-input"
                  placeholder="Full Name (e.g. Dr. Sarah Rahman)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <input
                  type="text"
                  className="ss-input"
                  placeholder="Specialization (e.g. Clinical Psychologist)"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  required
                />
                <div className="pseudo-row">
                  <input
                    type="text"
                    className="ss-input"
                    placeholder="License / Medical ID"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    className="ss-input"
                    placeholder="Fee ($)"
                    value={sessionFee}
                    onChange={(e) => setSessionFee(e.target.value)}
                  />
                </div>
                <textarea
                  rows="2"
                  className="ss-input"
                  placeholder="Short clinical bio for patients..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </>
            )}

            <input
              type="email"
              className="ss-input"
              placeholder="Email address (for 2FA code)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              className="ss-input"
              placeholder="Password (min. 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Sending Brevo 2FA Code...' : 'Continue & Send 2FA Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="auth-form">
            <div className="otp-header">
              <KeyRound size={20} />
              <div>
                <strong>Verify 2FA Code</strong>
                <p>Enter the 6-digit code sent to {email}</p>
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
              {loading ? 'Verifying...' : 'Verify & Activate Account'}
            </button>

            <button type="button" className="btn btn-outline" onClick={handleResend} disabled={loading}>
              Resend Brevo 2FA Code
            </button>
          </form>
        )}

        <p className="auth-footer-note">
          Already have a verified account? <Link to="/login">Sign in with 2FA</Link>
        </p>
      </GlassCard>
    </section>
  );
}
