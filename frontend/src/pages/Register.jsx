import { useState } from 'react';
import { loginUser, registerUser, saveToken, saveUser } from '../services/auth.service';
import {
  BloodDropIcon,
  HeartPulseIcon,
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  HospitalIcon,
  DonorIcon,
  SparklesIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
} from '../components/Icons';

function Register({ onRegister, onSwitchToLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('hospital');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Security requirement: Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      await registerUser(email.trim(), password, role);
      const authData = await loginUser(email.trim(), password);
      if (!authData.token) {
        throw new Error('Account created, but automatic sign-in failed. Please sign in manually.');
      }

      const userObj = {
        role: authData.user?.role || authData.role || role,
        email: authData.user?.email || email.trim(),
        id: authData.user?.id,
      };
      saveToken(authData.token);
      saveUser(userObj);
      onRegister(userObj);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-container">
        {/* Left Hero Column */}
        <div className="auth-hero-panel">
          <div className="auth-brand">
            <div className="auth-brand-logo">
              <BloodDropIcon size={24} color="#ffffff" />
            </div>
            <div className="auth-brand-title">
              SmartBlood <span style={{ color: '#fecdd3' }}>AI</span>
              <span className="auth-brand-badge">Enrollment</span>
            </div>
          </div>

          <div className="auth-hero-content">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              <SparklesIcon size={14} color="#ffffff" /> Join Emergency Blood Grid
            </div>
            <h1 className="auth-hero-headline">
              Transform emergency blood response with smart technology.
            </h1>
            <p className="auth-hero-subtitle">
              Whether you are a medical institution coordinating critical blood requirements or a volunteer donor ready to save lives, our platform ensures zero minutes wasted.
            </p>

            <div className="ai-telemetry-card">
              <div className="ai-telemetry-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <HeartPulseIcon size={16} color="#ffffff" />
                  Network Assurance
                </span>
                <span className="telemetry-status-pill">
                  <span className="telemetry-dot pulse-indicator"></span>
                  Verified Nodes
                </span>
              </div>
              <div className="telemetry-grid">
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">Instant</div>
                  <div className="telemetry-stat-label">Verification</div>
                </div>
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">Strict</div>
                  <div className="telemetry-stat-label">Privacy Shield</div>
                </div>
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">24/7</div>
                  <div className="telemetry-stat-label">Availability</div>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-hero-footer">
            <ShieldCheckIcon size={16} color="rgba(255,255,255,0.8)" />
            <span>Role-based access control protecting clinical and donor records.</span>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h2 className="auth-form-title">Create Account</h2>
            <p className="auth-form-subtitle">
              Choose your profile type to register on the platform.
            </p>
          </div>

          <form onSubmit={handleRegister} noValidate>
            {/* Role Cards Selector */}
            <div className="form-group">
              <label className="form-label">I am registering as</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setRole('hospital')}
                  style={{
                    padding: '0.85rem 0.75rem',
                    borderRadius: '10px',
                    border: role === 'hospital' ? '2px solid var(--crimson-700)' : '1.5px solid var(--slate-200)',
                    background: role === 'hospital' ? 'var(--crimson-50)' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <HospitalIcon size={22} color={role === 'hospital' ? 'var(--crimson-700)' : 'var(--slate-500)'} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.875rem', color: role === 'hospital' ? 'var(--crimson-800)' : 'var(--slate-800)' }}>Hospital / Clinic</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--slate-500)' }}>Request emergency blood</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('donor')}
                  style={{
                    padding: '0.85rem 0.75rem',
                    borderRadius: '10px',
                    border: role === 'donor' ? '2px solid var(--crimson-700)' : '1.5px solid var(--slate-200)',
                    background: role === 'donor' ? 'var(--crimson-50)' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <DonorIcon size={22} color={role === 'donor' ? 'var(--crimson-700)' : 'var(--slate-500)'} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.875rem', color: role === 'donor' ? 'var(--crimson-800)' : 'var(--slate-800)' }}>Blood Donor</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--slate-500)' }}>Donate & save lives</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Email Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-email">
                Official Email Address
              </label>
              <div className="input-container">
                <span className="input-icon">
                  <MailIcon size={18} />
                </span>
                <input
                  id="register-email"
                  type="email"
                  className="form-input"
                  placeholder={role === 'hospital' ? 'hospital@medcenter.org' : 'donor@example.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-password">
                Create Secure Password
              </label>
              <div className="input-container">
                <span className="input-icon">
                  <LockIcon size={18} />
                </span>
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ marginTop: '0.5rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  <span>Provisioning Account…</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRightIcon size={16} />
                </>
              )}
            </button>
          </form>

          {/* Form Error Banner */}
          {error && (
            <div className="auth-error-banner" role="alert">
              <AlertTriangleIcon size={18} color="#be123c" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div className="auth-error-content">
                <div className="auth-error-title">Registration Issue</div>
                <div>{error}</div>
              </div>
            </div>
          )}

          {/* Switch to Login */}
          {onSwitchToLogin && (
            <div className="auth-switch-prompt">
              Already have an account?{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={onSwitchToLogin}
              >
                Sign in
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Register;
