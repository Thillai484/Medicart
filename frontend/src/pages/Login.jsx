import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { signIn, supabase } from '../services/auth';
import '../styles/auth.css';

/* ── Healthcare SVG illustration ── */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 320 240" fill="none" xmlns="http://www.w3.org/2000/svg"
      className="auth-hero-illustration" aria-hidden="true">
      {/* Background circle */}
      <circle cx="160" cy="120" r="100" fill="rgba(255,255,255,0.08)" />
      {/* Large pill */}
      <rect x="80" y="90" width="160" height="60" rx="30" fill="rgba(255,255,255,0.18)" />
      <rect x="80" y="90" width="80" height="60" rx="30" fill="rgba(255,255,255,0.28)" />
      {/* Cross / plus symbol */}
      <rect x="148" y="50" width="24" height="70" rx="8" fill="rgba(255,255,255,0.35)" />
      <rect x="118" y="78" width="84" height="24" rx="8" fill="rgba(255,255,255,0.35)" />
      {/* Small floating pills */}
      <ellipse cx="58" cy="65" rx="22" ry="10" rx2="10" fill="rgba(255,255,255,0.2)"
        transform="rotate(-25 58 65)" />
      <ellipse cx="262" cy="168" rx="22" ry="10" fill="rgba(255,255,255,0.2)"
        transform="rotate(20 262 168)" />
      {/* Dots */}
      <circle cx="52"  cy="155" r="6" fill="rgba(255,255,255,0.3)" />
      <circle cx="268" cy="72"  r="4" fill="rgba(255,255,255,0.25)" />
      <circle cx="40"  cy="110" r="3" fill="rgba(255,255,255,0.2)" />
      <circle cx="285" cy="130" r="5" fill="rgba(255,255,255,0.2)" />
      {/* Heart beat line */}
      <polyline points="60,195 90,195 100,170 115,215 130,175 145,195 260,195"
        stroke="rgba(255,255,255,0.45)" strokeWidth="3" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Forgot Password Modal ── */
function ForgotPasswordModal({ onClose }) {
  const [email,   setEmail]   = useState('');
  const [sending, setSending] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState('');

  async function handleSend(e) {
    e.preventDefault();
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid email address'); return;
    }
    setSending(true); setError('');
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err.message || 'Failed to send reset email');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="forgot-modal-overlay" onClick={onClose}>
      <div className="forgot-modal" onClick={e => e.stopPropagation()}>
        <button className="forgot-modal-close" onClick={onClose} aria-label="Close">✕</button>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔑</div>
        <h2 className="forgot-modal-title">Reset Password</h2>
        <p className="forgot-modal-sub">
          Enter your registered email and we'll send a reset link.
        </p>
        {sent ? (
          <div className="alert alert-success">
            ✅ Reset link sent! Check your inbox and spam folder.
          </div>
        ) : (
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {error && <div className="alert alert-error">⚠️ {error}</div>}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">📧</span>
                <input
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: '2.75rem', height: '48px' }}
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  disabled={sending}
                  autoFocus
                />
              </div>
            </div>
            <button className="auth-submit-btn" type="submit" disabled={sending}>
              {sending ? (
                <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} /> Sending…</>
              ) : 'Send Reset Link'}
            </button>
          </form>
        )}
        <button
          onClick={onClose}
          style={{ width: '100%', marginTop: '0.875rem', padding: '0.6rem', background: 'var(--bg-muted)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', cursor: 'pointer', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem' }}
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}

/* ── Login Page ── */
export default function Login() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || '/dashboard';

  const [form, setForm]       = useState({ email: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [apiError, setApiError]     = useState('');
  const [loading, setLoading]       = useState(false);
  const [showPass, setShowPass]     = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  /* Pre-fill email if Remember Me was used */
  useEffect(() => {
    const saved = localStorage.getItem('medicart_remembered_email');
    if (saved) { setForm(f => ({ ...f, email: saved })); setRememberMe(true); }
  }, []);

  function validate() {
    const e = {};
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    return e;
  }

  async function handleSubmit(evt) {
    evt.preventDefault();
    setApiError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setLoading(true);
    try {
      await signIn({ email: form.email.trim(), password: form.password });
      if (rememberMe) localStorage.setItem('medicart_remembered_email', form.email.trim());
      else            localStorage.removeItem('medicart_remembered_email');
      navigate(from, { replace: true });
    } catch (err) {
      setApiError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setErrors(er => ({ ...er, [e.target.name]: '' }));
    setApiError('');
  }

  return (
    <div className="auth-page">
      {/* ── Left hero ── */}
      <div className="auth-hero">
        <div className="auth-hero-bg-pill" />
        <div className="auth-hero-content">
          <div className="auth-logo">
            <div className="auth-logo-icon">💊</div>
            <div>
              <div className="auth-logo-text">MediCart<span>Smart Pharmacy</span></div>
            </div>
          </div>

          <HeroIllustration />

          <h2 className="auth-hero-title">Your Health,<br />Our Priority</h2>
          <p className="auth-hero-subtitle">
            Order medicines online with smart billing, transparent pricing, and instant delivery tracking.
          </p>

          <ul className="auth-features">
            {[
              ['✓', '30+ medicines across 8 categories'],
              ['✓', 'Smart billing with auto discounts'],
              ['✓', 'Real-time stock availability'],
              ['✓', 'Secure Supabase authentication'],
            ].map(([icon, text]) => (
              <li key={text}>
                <span className="auth-feature-icon">{icon}</span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right form ── */}
      <div className="auth-panel">
        <div className="auth-form-container">
          <div className="auth-form-header">
            <h1 className="auth-form-title">Welcome back</h1>
            <p className="auth-form-subtitle">Sign in to your MediCart account</p>
            <div className="auth-accent-bar">
              <span /><span /><span />
            </div>
          </div>

          {apiError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              <span>⚠️</span> {apiError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">📧</span>
                <input
                  id="email" name="email" type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email} onChange={handleChange}
                  autoComplete="email" disabled={loading}
                />
              </div>
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">🔒</span>
                <input
                  id="password" name="password"
                  type={showPass ? 'text' : 'password'}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="Enter your password"
                  value={form.password} onChange={handleChange}
                  autoComplete="current-password" disabled={loading}
                />
                <button type="button" className="password-toggle"
                  onClick={() => setShowPass(s => !s)}
                  aria-label={showPass ? 'Hide' : 'Show'}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            {/* Remember Me + Forgot Password */}
            <div className="auth-row">
              <label className="auth-remember">
                <input type="checkbox" checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)} />
                Remember me
              </label>
              <button type="button" className="auth-forgot-link"
                onClick={() => setShowForgot(true)}>
                Forgot password?
              </button>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading
                ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} /> Signing in…</>
                : '→ Sign In'}
            </button>
          </form>

          <div className="auth-divider">or</div>

          <div className="auth-switch">
            Don't have an account?{' '}
            <Link to="/signup">Create one free</Link>
          </div>
        </div>
      </div>

      {/* Forgot password modal */}
      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}
