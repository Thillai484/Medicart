import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resendSignupEmail, supabase } from '../services/auth';
import '../styles/auth.css';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'verified_no_session' | 'error'
  const [email, setEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendErr, setResendErr] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    let active = true;
    let redirectTimer;

    async function handleCallback() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const errorParam = params.get('error');
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hasAccessToken = hashParams.has('access_token');

        if (errorParam) {
          if (active) setStatus('error');
          return;
        }

        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (active) setStatus('error');
            return;
          }
          if (data?.session) {
            if (active) {
              setStatus('success');
              redirectTimer = setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
            }
            return;
          }
        } else if (hasAccessToken) {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error) {
            if (active) setStatus('error');
            return;
          }
          if (session) {
            if (active) {
              setStatus('success');
              redirectTimer = setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
            }
            return;
          }
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            if (active) {
              setStatus('success');
              redirectTimer = setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
            }
            return;
          }
        }

        if (active) setStatus('verified_no_session');
      } catch {
        if (active) setStatus('error');
      }
    }

    handleCallback();
    return () => {
      active = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [navigate]);

  async function handleResend(e) {
    e.preventDefault();
    if (!email.trim() || cooldown > 0 || resending) return;
    setResending(true);
    setResendErr('');
    setResendMsg('');
    try {
      await resendSignupEmail(email.trim());
      setResendMsg('Verification email sent! Check your inbox.');
      setCooldown(60);
    } catch (err) {
      setResendErr(err.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="auth-callback-page">
      <div className="auth-callback-card">
        {status === 'loading' && (
          <>
            <span className="spinner" style={{ width: 36, height: 36, margin: '0 auto 1rem' }} />
            <h1 className="auth-form-title" style={{ textAlign: 'center' }}>Verifying your email…</h1>
            <p className="auth-form-sub" style={{ textAlign: 'center', marginBottom: 0 }}>
              Please wait while we confirm your account.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="callback-check-wrap" aria-hidden="true">
              <svg className="callback-checkmark" viewBox="0 0 52 52" width="56" height="56">
                <circle className="callback-checkmark-circle" cx="26" cy="26" r="24" fill="none" stroke="var(--primary, #0284c7)" strokeWidth="3" />
                <path className="callback-checkmark-check" fill="none" stroke="var(--primary, #0284c7)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" d="M14 27l8 8 16-16" />
              </svg>
            </div>
            <h1 className="auth-form-title" style={{ textAlign: 'center' }}>Email verified!</h1>
            <p className="auth-form-sub" style={{ textAlign: 'center', marginBottom: 0 }}>
              Redirecting to your dashboard…
            </p>
          </>
        )}

        {status === 'verified_no_session' && (
          <>
            <h1 className="auth-form-title" style={{ textAlign: 'center' }}>Email verified. Please sign in.</h1>
            <p className="auth-form-sub" style={{ textAlign: 'center' }}>
              Your email has been confirmed. Sign in to access your MediCart dashboard.
            </p>
            <Link to="/login" className="btn btn-primary btn-lg" style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}>
              Go to Sign In
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="auth-form-title" style={{ textAlign: 'center' }}>Link expired or invalid</h1>
            <p className="auth-form-sub" style={{ textAlign: 'center' }}>
              This verification link is invalid, expired, or was opened in a different browser.
            </p>

            {resendMsg && <div className="alert alert-success" role="status" aria-live="polite" style={{ marginBottom: '0.75rem' }}>{resendMsg}</div>}
            {resendErr && <div className="alert alert-error" role="alert" aria-live="polite" style={{ marginBottom: '0.75rem' }}>{resendErr}</div>}

            <form onSubmit={handleResend} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your email to resend"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={cooldown > 0 || resending}
              >
                {resending
                  ? 'Sending…'
                  : cooldown > 0
                    ? `Resend verification email (${cooldown}s)`
                    : 'Resend verification email'}
              </button>
            </form>

            <Link to="/login" className="btn btn-secondary" style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}>
              Go to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
