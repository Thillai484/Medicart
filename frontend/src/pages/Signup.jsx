import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signUp, supabase } from '../services/auth';
import CheckInboxModal from '../components/CheckInboxModal';
import '../styles/auth.css';

/* ── Password strength calculator ── */
function getStrength(pw) {
  if (!pw) return { score: 0, label: '', cls: '' };
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak',   cls: 'weak' };
  if (score === 2) return { score: 2, label: 'Fair',   cls: 'fair' };
  if (score === 3) return { score: 3, label: 'Good',   cls: 'good' };
  return              { score: 4, label: 'Strong', cls: 'strong' };
}

function PasswordStrength({ password }) {
  const { score, label, cls } = getStrength(password);
  if (!password) return null;
  return (
    <div className="pw-strength-wrap">
      <div className="pw-strength-bars">
        {[1,2,3,4].map(n => (
          <div key={n} className={`pw-strength-bar ${n <= score ? cls : ''}`} />
        ))}
      </div>
      <span className={`pw-strength-label ${cls}`}>{label} password</span>
      {showInboxModal && (
        <CheckInboxModal
          email={submittedEmail}
          onClose={() => setShowInboxModal(false)}
        />
      )}
    </div>
  );
}

/* ── Healthcare SVG (mirror of Login but different) ── */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 320 240" fill="none" xmlns="http://www.w3.org/2000/svg"
      className="auth-hero-illustration" aria-hidden="true">
      <circle cx="160" cy="120" r="95" fill="rgba(255,255,255,0.07)" />
      {/* Clipboard / health card */}
      <rect x="100" y="55" width="120" height="140" rx="12" fill="rgba(255,255,255,0.15)" />
      <rect x="130" y="45" width="60" height="22" rx="8" fill="rgba(255,255,255,0.25)" />
      {/* Lines on clipboard */}
      <rect x="115" y="88"  width="90" height="8"  rx="4" fill="rgba(255,255,255,0.3)" />
      <rect x="115" y="104" width="70" height="8"  rx="4" fill="rgba(255,255,255,0.22)" />
      <rect x="115" y="120" width="80" height="8"  rx="4" fill="rgba(255,255,255,0.22)" />
      <rect x="115" y="136" width="55" height="8"  rx="4" fill="rgba(255,255,255,0.18)" />
      {/* Tick / checkmark */}
      <circle cx="230" cy="170" r="22" fill="rgba(255,255,255,0.2)" />
      <polyline points="221,170 227,176 239,163"
        stroke="rgba(255,255,255,0.8)" strokeWidth="3.5"
        strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Dots */}
      <circle cx="78"  cy="80"  r="5" fill="rgba(255,255,255,0.25)" />
      <circle cx="258" cy="85"  r="4" fill="rgba(255,255,255,0.2)" />
      <circle cx="70"  cy="175" r="7" fill="rgba(255,255,255,0.18)" />
      {/* Heartbeat line */}
      <polyline points="58,200 90,200 102,178 116,218 130,180 142,200 262,200"
        stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Signup Page ── */
export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors]     = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [showInboxModal, setShowInboxModal] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active && session) {
        navigate('/dashboard', { replace: true });
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setShowInboxModal(false);
        navigate('/dashboard', { replace: true });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  const strength = getStrength(form.password);

  function validate() {
    const e = {};
    if (!form.fullName.trim())    e.fullName = 'Full name is required';
    else if (form.fullName.trim().length < 2) e.fullName = 'Name must be at least 2 characters';
    if (!form.email.trim())       e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password)           e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (!form.confirmPassword)    e.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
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
      const emailTrimmed = form.email.trim();
      const data = await signUp({
        email: emailTrimmed,
        password: form.password,
        fullName: form.fullName.trim(),
      });

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setApiError('This email is already registered. Please sign in.');
        return;
      }

      setSubmittedEmail(emailTrimmed);
      setShowInboxModal(true);
    } catch (err) {
      setApiError(err.message || 'Signup failed. Please try again.');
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

          <h2 className="auth-hero-title">Start Your<br />Health Journey</h2>
          <p className="auth-hero-subtitle">
            Create your free account and access our complete pharmacy catalog with smart billing and instant discounts.
          </p>

          <ul className="auth-features">
            {[
              ['✓', 'Free account — no credit card needed'],
              ['✓', '30+ medicines across 8 categories'],
              ['✓', 'Auto discount on orders above ₹500'],
              ['✓', 'Persistent cart across sessions'],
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
            <h1 className="auth-form-title">Create Account</h1>
            <p className="auth-form-subtitle">Join MediCart — it's free and instant</p>
            <div className="auth-accent-bar"><span /><span /><span /></div>
          </div>

          {apiError && (
            <div className="alert alert-error" role="alert" aria-live="polite" style={{ marginBottom: '1rem' }}>⚠️ {apiError}</div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="fullName">Full Name</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">👤</span>
                <input
                  id="fullName" name="fullName" type="text"
                  className={`form-input ${errors.fullName ? 'error' : ''}`}
                  placeholder="Dr. Rajan Kumar"
                  value={form.fullName} onChange={handleChange}
                  autoComplete="name" disabled={loading}
                />
              </div>
              {errors.fullName && <span className="form-error">{errors.fullName}</span>}
            </div>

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

            {/* Password + strength */}
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">🔒</span>
                <input
                  id="password" name="password"
                  type={showPass ? 'text' : 'password'}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="At least 6 characters"
                  value={form.password} onChange={handleChange}
                  autoComplete="new-password" disabled={loading}
                />
                <button type="button" className="password-toggle"
                  onClick={() => setShowPass(s => !s)}
                  aria-label={showPass ? 'Hide' : 'Show'}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              <PasswordStrength password={form.password} />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">🔑</span>
                <input
                  id="confirmPassword" name="confirmPassword"
                  type={showConf ? 'text' : 'password'}
                  className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                  placeholder="Repeat your password"
                  value={form.confirmPassword} onChange={handleChange}
                  autoComplete="new-password" disabled={loading}
                />
                <button type="button" className="password-toggle"
                  onClick={() => setShowConf(s => !s)}
                  aria-label={showConf ? 'Hide' : 'Show'}>
                  {showConf ? '🙈' : '👁️'}
                </button>
              </div>
              {/* Live match indicator */}
              {form.confirmPassword && form.password && (
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: form.password === form.confirmPassword ? 'var(--teal)' : 'var(--danger)' }}>
                  {form.password === form.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                </span>
              )}
              {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading
                ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} /> Creating account…</>
                : '→ Create Account'}
            </button>
          </form>

          <div className="auth-divider">or</div>

          <div className="auth-switch">
            Already have an account?{' '}
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
      {showInboxModal && (
        <CheckInboxModal
          email={submittedEmail}
          onClose={() => setShowInboxModal(false)}
        />
      )}
    </div>
  );
}
