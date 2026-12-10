import { useState } from 'react';
import { loginUser, saveToken, saveUser } from '../services/auth.service';
import {
  BloodDropIcon,
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
} from '../components/Icons';

function Login({ onLogin, onSwitchToRegister }) {
  const [email, setEmail] = useState(() => localStorage.getItem('remembered_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('remembered_email')));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
              SmartBlood
              <span className="auth-brand-badge">Clinical v2.4</span>
            </div>
          </div>

          <div className="auth-hero-content">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              Hospital and donor coordination
            </div>
            <h1 className="auth-hero-headline">
              Precision donor matching when seconds save lives.
            </h1>
            <p className="auth-hero-subtitle">
              Connecting regional hospitals directly with qualified, geographically ranked blood donors using real-time compatibility and proximity dispatch.
            </p>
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

            {/* Remembered email preference */}
            <div className="form-meta-row">
              <label className="remember-checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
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

    </div>
  );
}

export default Login;
