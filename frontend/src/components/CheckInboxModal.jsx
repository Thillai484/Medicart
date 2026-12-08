import React, { useEffect, useRef, useState } from 'react';
import { resendSignupEmail } from '../services/auth';
import { getMailProvider } from '../utils/mailProvider';

export default function CheckInboxModal({ email, onClose }) {
  const [cooldown, setCooldown] = useState(60);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendErr, setResendErr] = useState('');

  const modalRef = useRef(null);
  const primaryBtnRef = useRef(null);
  const provider = getMailProvider(email);

  useEffect(() => {
    primaryBtnRef.current?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleResend() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setResendErr('');
    setResendMsg('');
    try {
      await resendSignupEmail(email);
      setResendMsg('Verification email sent again!');
      setCooldown(60);
    } catch (err) {
      setResendErr(err.message || 'Failed to resend email. Please try again.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div
      className="forgot-modal-overlay inbox-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={modalRef}
        className="forgot-modal inbox-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inbox-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inbox-mail-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="56" height="56" fill="none">
            <rect x="6" y="14" width="52" height="36" rx="8" fill="var(--primary-light, #e0f2fe)" stroke="var(--primary, #0284c7)" strokeWidth="2.5" />
            <path d="M8 18l24 18L56 18" stroke="var(--primary, #0284c7)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h2 id="inbox-modal-title" className="forgot-modal-title" style={{ textAlign: 'center' }}>
          Check your mail inbox
        </h2>
        <p className="forgot-modal-sub" style={{ textAlign: 'center' }}>
          We sent a verification link to <strong>{email}</strong>. Click it to activate your account.
        </p>

        {resendMsg && (
          <div className="alert alert-success" role="status" aria-live="polite" style={{ marginBottom: '0.75rem' }}>
            {resendMsg}
          </div>
        )}
        {resendErr && (
          <div className="alert alert-error" role="alert" aria-live="polite" style={{ marginBottom: '0.75rem' }}>
            {resendErr}
          </div>
        )}

        <div className="inbox-modal-actions">
          <a
            ref={primaryBtnRef}
            href={provider.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}
          >
            {provider.label}
          </a>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={handleResend}
            disabled={cooldown > 0 || resending}
          >
            {resending
              ? 'Sending…'
              : cooldown > 0
                ? `Resend email (${cooldown}s)`
                : 'Resend email'}
          </button>

          <button
            type="button"
            className="inbox-change-email-link"
            onClick={onClose}
          >
            Wrong email? Change it
          </button>
        </div>
      </div>
    </div>
  );
}
