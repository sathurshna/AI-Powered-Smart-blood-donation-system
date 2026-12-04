import { useState } from 'react';
import { loginUser, saveToken, saveUser } from '../services/auth.service';
import {
  BloodDropIcon,
  HeartPulseIcon,
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  SparklesIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  XIcon,
} from '../components/Icons';

function Login({ onLogin, onSwitchToRegister }) {
  const [email, setEmail] = useState(() => localStorage.getItem('remembered_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('remembered_email')));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both your email and password.');
      return;
    }

    setLoading(true);

    try {
      const data = await loginUser(email.trim(), password);
      saveToken(data.token);

      const userObj = {
        role: data.user?.role || data.role,
        email: email.trim(),
        id: data.user?.id,
      };
      saveUser(userObj);

      if (rememberMe) {
        localStorage.setItem('remembered_email', email.trim());
      } else {
        localStorage.removeItem('remembered_email');
      }

      onLogin(userObj);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  }

  // Helper to format backend errors constructively
  const formatErrorMessage = (msg) => {
    if (!msg) return null;
    if (msg.includes('database') && msg.includes('does not exist')) {
      return {
        title: 'Database Initialization Required',
        description: `${msg}. The PostgreSQL database "smart_blood_donation" must be created and migrated before authenticating.`,
      };
    }
    if (msg.includes('ECONNREFUSED')) {
      return {
        title: 'Backend Service Unreachable',
        description: 'Unable to reach the Express API server on port 5001. Ensure the backend is active.',
      };
    }
    return {
      title: 'Authentication Error',
      description: msg,
    };
  };

  const parsedError = formatErrorMessage(error);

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
              <span className="auth-brand-badge">Clinical v2.4</span>
            </div>
          </div>

          <div className="auth-hero-content">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              <SparklesIcon size={14} color="#ffffff" /> Intelligent Blood Logistics
            </div>
            <h1 className="auth-hero-headline">
              Precision donor matching when seconds save lives.
            </h1>
            <p className="auth-hero-subtitle">
              Connecting regional hospitals directly with qualified, geographically ranked blood donors using real-time compatibility and proximity dispatch.
            </p>

            {/* Smart Telemetry Card */}
            <div className="ai-telemetry-card">
              <div className="ai-telemetry-header">
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <HeartPulseIcon size={16} color="#ffffff" />
                  Dispatch Engine
                </span>
                <span className="telemetry-status-pill">
                  <span className="telemetry-dot pulse-indicator"></span>
                  Active Protocol
                </span>
              </div>
              <div className="telemetry-grid">
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">5-Factor</div>
                  <div className="telemetry-stat-label">Scoring Logic</div>
                </div>
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">Haversine</div>
                  <div className="telemetry-stat-label">Geo Radius</div>
                </div>
                <div className="telemetry-stat">
                  <div className="telemetry-stat-value">Instant</div>
                  <div className="telemetry-stat-label">Hospital Push</div>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-hero-footer">
            <ShieldCheckIcon size={16} color="rgba(255,255,255,0.8)" />
            <span>End-to-end encrypted hospital & donor coordination network.</span>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h2 className="auth-form-title">Portal Sign In</h2>
            <p className="auth-form-subtitle">
              Access your hospital emergency dashboard or donor account.
            </p>
          </div>

          <form onSubmit={handleLogin} noValidate>
            {/* Email Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <div className="input-container">
                <span className="input-icon">
                  <MailIcon size={18} />
                </span>
                <input
                  id="login-email"
                  type="email"
                  className="form-input"
                  placeholder="hospital@medcenter.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="input-container">
                <span className="input-icon">
                  <LockIcon size={18} />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your security credentials"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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

            {/* Meta Row: Remember Me & Forgot Password */}
            <div className="form-meta-row">
              <label className="remember-checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                className="forgot-password-link"
                onClick={() => setShowForgotModal(true)}
              >
                Forgot password?
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  <span>Verifying Credentials…</span>
                </>
              ) : (
                <>
                  <span>Sign In to Portal</span>
                  <ArrowRightIcon size={16} />
                </>
              )}
            </button>
          </form>

          {/* Form Error Banner */}
          {parsedError && (
            <div className="auth-error-banner" role="alert">
              <AlertTriangleIcon size={18} color="#be123c" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div className="auth-error-content">
                <div className="auth-error-title">{parsedError.title}</div>
                <div>{parsedError.description}</div>
              </div>
            </div>
          )}

          {/* Switch to Register */}
          {onSwitchToRegister && (
            <div className="auth-switch-prompt">
              Don't have an institution or donor account?{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={onSwitchToRegister}
              >
                Register now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '440px', width: '100%', padding: '2rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', position: 'relative' }}>
            <button
              onClick={() => setShowForgotModal(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
              aria-label="Close"
            >
              <XIcon size={20} />
            </button>

            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <LockIcon size={20} />
            </div>

            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              Password Reset Assistance
            </h3>
            <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
              For institution security, password recovery is managed via your administrator or automated identity dispatch.
            </p>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.85rem', fontSize: '0.85rem', color: '#334155', marginBottom: '1.5rem' }}>
              <strong>Demo Environment Note:</strong><br />
              Use registered hospital accounts, or click <strong>Register now</strong> to provision a new hospital account instantly.
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ height: '42px' }}
              onClick={() => setShowForgotModal(false)}
            >
              Back to Sign In
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
