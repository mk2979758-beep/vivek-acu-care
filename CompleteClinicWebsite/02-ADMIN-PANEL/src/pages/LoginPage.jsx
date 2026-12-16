import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, LogIn } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { Field, FormError } from '../ui.jsx';

export default function LoginPage() {
  const { profile, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  if (profile) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-glow" aria-hidden="true" />
      <div className="login-card card">
        <div className="login-brand">
          <img src="/images/logo.svg" alt="" className="sidebar-logo" />
          <div>
            <strong>Vivek Clinic</strong>
            <span>Admin Panel</span>
          </div>
        </div>

        <h1 className="login-title">Welcome back</h1>
        <p className="page-desc">
          Sign in with your clinic administrator account to edit the website. Changes go live immediately after
          you save them.
        </p>

        <FormError message={error} />

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <Field label="Administrator email" htmlFor="login-email" required>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="username"
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
              autoFocus
            />
          </Field>

          <Field label="Password" htmlFor="login-password" required>
            <div className="password-wrap">
              <input
                id="login-password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
              />
              <button
                type="button"
                className="icon-btn password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </Field>

          <button type="submit" className="btn primary login-submit" disabled={busy}>
            {busy ? (
              <LoaderCircle size={17} className="spin" aria-hidden="true" />
            ) : (
              <LogIn size={17} aria-hidden="true" />
            )}
            {busy ? 'Signing in…' : 'Sign in securely'}
          </button>
        </form>

        <button type="button" className="link-btn" onClick={() => setShowHelp((value) => !value)}>
          <LockKeyhole size={14} aria-hidden="true" /> Password help
        </button>
        {showHelp ? (
          <p className="hint login-help">
            Only active administrators can sign in. If you forgot your password, reset it in Supabase Dashboard →
            Authentication → Users, or ask the project owner. Password reset emails are not configured by default.
          </p>
        ) : null}

        <p className="login-foot">Protected area. Access is limited to authorised clinic administrators.</p>
      </div>
    </div>
  );
}
