import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchCart, createOrder, createPaymentSession, verifyPayment, calculateBilling } from '../services/api';
import '../styles/checkout.css';

const SESSION_TTL = 60; // seconds — mirrors backend

/* ── QR SVG generator (pure JS, no library needed) ── */
function generateQRMatrix(text) {
  // Simple visual QR-like grid from text hash for demo purposes
  const hash = Array.from(text).reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0);
  const size = 21;
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      // Always-dark finder patterns (top-left, top-right, bottom-left corners)
      const inFinder =
        (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
      const inFinderInner =
        (r >= 1 && r <= 5 && c >= 1 && c <= 5) ||
        (r >= 1 && r <= 5 && c >= 15 && c <= 19) ||
        (r >= 15 && r <= 19 && c >= 1 && c <= 5);
      const isCore =
        (r === 0 || r === 6 || r === 14 || r === 20) ||
        (c === 0 || c === 6 || c === 14 || c === 20);

      let dark;
      if (inFinder)      dark = !inFinderInner || isCore;
      else               dark = !!((Math.abs(hash >> ((r * size + c) % 30)) ^ (r * c)) & 1);

      row.push(dark);
    }
    grid.push(row);
  }
  return grid;
}

function QRCode({ value, size = 200, expired = false }) {
  const matrix = generateQRMatrix(value);
  const cells  = matrix.length;
  const cell   = size / cells;

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
        style={{ display: 'block', borderRadius: 8, opacity: expired ? 0.15 : 1, transition: 'opacity 0.4s' }}>
        <rect width={size} height={size} fill="white" />
        {matrix.map((row, r) =>
          row.map((dark, c) =>
            dark ? <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="#0c2340" /> : null
          )
        )}
      </svg>
      {expired && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: 'rgba(255,255,255,0.92)', borderRadius: 8,
        }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⏱️</div>
          <div style={{ fontWeight: 800, color: 'var(--danger)', fontSize: '0.95rem' }}>QR Expired</div>
        </div>
      )}
    </div>
  );
}

/* ── Countdown ring ── */
function CountdownRing({ seconds, total = SESSION_TTL }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const pct  = seconds / total;
  const color = seconds > 20 ? 'var(--teal)' : seconds > 10 ? 'var(--warning)' : 'var(--danger)';

  return (
    <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
      <svg width="88" height="88" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--border)" strokeWidth="6" />
        <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }} />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', color,
      }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, lineHeight: 1 }}>{seconds}</span>
        <span style={{ fontSize: '0.6rem', fontWeight: 600, opacity: 0.8 }}>sec</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════ */
/*  STEPS:  summary → processing → qr_payment → result        */
/* ═══════════════════════════════════════════════════════════ */
export default function Checkout({ onCartUpdate }) {
  const navigate = useNavigate();

  const [step,       setStep]       = useState('summary'); // summary | processing | qr_payment | result
  const [cartItems,  setCartItems]  = useState([]);
  const [billing,    setBilling]    = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');

  // Order / payment state
  const [orderId,    setOrderId]    = useState(null);
  const [session,    setSession]    = useState(null);
  const [timeLeft,   setTimeLeft]   = useState(SESSION_TTL);
  const [expired,    setExpired]    = useState(false);
  const [payResult,  setPayResult]  = useState(null); // { success, message }
  const [paying,     setPaying]     = useState(false);

  const timerRef = useRef(null);

  // Load cart on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchCart();
        setCartItems(res.items || []);

        if (!res.items?.length) {
          setError('Your cart is empty. Add medicines before checking out.');
          setLoading(false);
          return;
        }

        // Server-side billing preview using existing calculate endpoint
        const payload = res.items.map(it => ({ medicineId: it.medicine_id, quantity: it.quantity }));
        const bill = await calculateBilling(payload);
        setBilling(bill);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /* Start countdown when session is active */
  const startTimer = useCallback((expiresAt) => {
    clearInterval(timerRef.current);
    setExpired(false);

    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        clearInterval(timerRef.current);
        setExpired(true);
      }
    }, 1000);
  }, []);

  useEffect(() => () => clearInterval(timerRef.current), []);

  /* ── Step 1: place order & go to QR ── */
  async function handleProceed() {
    setStep('processing'); setError('');
    try {
      const orderRes = await createOrder();
      setOrderId(orderRes.orderId);
      setBilling(orderRes.billing);

      const sessRes = await createPaymentSession(orderRes.orderId);
      setSession(sessRes.session);
      startTimer(sessRes.session.expiresAt);
      setTimeLeft(SESSION_TTL);
      setStep('qr_payment');
    } catch (err) {
      setError(err.message);
      setStep('summary');
    }
  }

  /* ── Regenerate QR ── */
  async function handleRegenerate() {
    setExpired(false); setError('');
    try {
      const sessRes = await createPaymentSession(orderId);
      setSession(sessRes.session);
      startTimer(sessRes.session.expiresAt);
      setTimeLeft(SESSION_TTL);
    } catch (err) {
      setError(err.message);
    }
  }

  /* ── Simulate payment ── */
  async function handlePay(action) {
    if (expired) { setError('Session expired. Generate a new QR code.'); return; }
    setPaying(true); setError('');
    try {
      const res = await verifyPayment(session.sessionId, action);
      clearInterval(timerRef.current);
      setPayResult({ success: res.success, message: res.message });
      if (res.success && onCartUpdate) onCartUpdate();
      setStep('result');
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  }

  /* ── Render helpers ── */
  const FALLBACK = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=80&q=60';

  if (loading) return (
    <div className="page-wrapper">
      <div className="loading-screen"><div className="spinner" /><p style={{ color:'var(--text-muted)' }}>Loading checkout…</p></div>
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <h1 className="page-title">🏪 Checkout</h1>
        <p className="page-subtitle">
          {step === 'summary'    && 'Review your order before payment'}
          {step === 'processing' && 'Placing your order…'}
          {step === 'qr_payment' && 'Scan QR code to complete payment'}
          {step === 'result'     && 'Payment complete'}
        </p>
      </div>

      {/* Step indicator — dots centred above labels, connectors between */}
      <div className="checkout-steps">
        {[
          { key: 'summary',    label: 'Order Summary' },
          { key: 'qr_payment', label: 'Pay'           },
          { key: 'result',     label: 'Done'          },
        ].map(({ key, label }, i) => {
          // Map every step name to a numeric index
          const idx = { summary: 0, processing: 0, qr_payment: 1, result: 2 };
          const current = idx[step] ?? 0;
          const isDone   = i < current;
          const isActive = i === current;
          return (
            <div
              key={key}
              className={`checkout-step${isDone ? ' done' : ''}${isActive ? ' active' : ''}`}
            >
              <div className="checkout-step-dot">{isDone ? '✓' : i + 1}</div>
              <span className="checkout-step-label">{label}</span>
            </div>
          );
        })}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom:'1rem' }}>⚠️ {error}</div>}

      {/* ══ STEP: summary ══ */}
      {(step === 'summary' || step === 'processing') && billing && (
        <div className="checkout-layout">
          {/* Items */}
          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ padding:'1.25rem 1.5rem', borderBottom:'1px solid var(--border-light)', background:'var(--bg-muted)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <h2 style={{ fontWeight:700, fontSize:'1.05rem', color:'var(--text-primary)' }}>Order Items ({cartItems.length})</h2>
              <Link to="/cart" style={{ fontSize:'0.875rem', color:'var(--primary)', fontWeight:600 }}>← Edit Cart</Link>
            </div>
            {cartItems.map(item => (
              <div key={item.id} style={{ display:'flex', gap:'1rem', alignItems:'center', padding:'1rem 1.5rem', borderBottom:'1px solid var(--border-light)' }}>
                <img src={item.medicines?.image_url || FALLBACK} alt={item.medicines?.name}
                  style={{ width:60, height:60, objectFit:'cover', borderRadius:'var(--radius)', border:'1px solid var(--border-light)', flexShrink:0 }}
                  onError={e => { e.target.src = FALLBACK; }} />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, color:'var(--text-primary)', marginBottom:2 }}>{item.medicines?.name}</div>
                  <div style={{ fontSize:'0.8125rem', color:'var(--text-muted)' }}>₹{parseFloat(item.medicines?.price||0).toFixed(2)} × {item.quantity}</div>
                </div>
                <div style={{ fontWeight:700, color:'var(--text-primary)' }}>
                  ₹{(parseFloat(item.medicines?.price||0) * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          {/* Billing summary + proceed */}
          <div>
            <div className="billing-summary" style={{ position:'static' }}>
              <div className="billing-summary-header"><h2 className="billing-summary-title">🧾 Order Summary</h2></div>
              <div className="billing-summary-body">
                <div className="billing-row"><span className="billing-row-label">Subtotal</span><span className="billing-row-value">₹{billing.subtotal?.toFixed(2)}</span></div>
                {billing.discountApplied && (
                  <div className="billing-row discount">
                    <span className="billing-row-label">Discount ({billing.discountPercent}%)</span>
                    <span className="billing-row-value">−₹{billing.discountAmount?.toFixed(2)}</span>
                  </div>
                )}
                <div className={`billing-row delivery ${billing.isFreeDelivery ? 'free' : 'paid'}`}>
                  <span className="billing-row-label">Delivery</span>
                  <span className="billing-row-value">{billing.isFreeDelivery ? 'FREE 🚚' : `₹${billing.deliveryFee?.toFixed(2)}`}</span>
                </div>
                <div className="billing-divider" />
                <div className="billing-row total">
                  <span className="billing-row-label">Total Payable</span>
                  <span className="billing-row-value">₹{billing.total?.toFixed(2)}</span>
                </div>

                <div style={{ marginTop:'0.75rem', padding:'0.75rem', background:'var(--primary-light)', borderRadius:'var(--radius)', fontSize:'0.8125rem', color:'var(--primary)', fontWeight:600 }}>
                  💡 DEMO MODE — No real payment is processed
                </div>

                <button className="checkout-btn" onClick={handleProceed}
                  disabled={step === 'processing' || cartItems.length === 0}
                  style={{ marginTop:'1rem' }}>
                  {step === 'processing'
                    ? <><div className="spinner" style={{ width:18, height:18, borderWidth:2, borderTopColor:'#fff', borderColor:'rgba(255,255,255,0.3)' }} /> Placing order…</>
                    : `Pay ₹${billing.total?.toFixed(2)} →`}
                </button>

                <Link to="/cart" className="continue-shopping-link">← Back to Cart</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ STEP: qr_payment ══ */}
      {step === 'qr_payment' && session && (
        <div className="qr-payment-layout">
          <div className="qr-card">
            {/* Header */}
            <div className="qr-card-header">
              <div>
                <h2 style={{ fontWeight:800, fontSize:'1.2rem', color:'var(--text-primary)' }}>Scan to Pay</h2>
                <p style={{ fontSize:'0.875rem', color:'var(--text-muted)', marginTop:2 }}>Use any UPI app — Google Pay, PhonePe, Paytm</p>
              </div>
              <CountdownRing seconds={timeLeft} />
            </div>

            {/* QR */}
            <div className="qr-code-wrap">
              <QRCode value={session.qrPayload} size={220} expired={expired} />
              {!expired && (
                <div style={{ marginTop:'0.75rem', textAlign:'center' }}>
                  <div style={{ fontSize:'2rem', fontWeight:800, color:'var(--primary)' }}>₹{parseFloat(session.amount).toFixed(2)}</div>
                  <div style={{ fontSize:'0.8rem', color:'var(--text-faint)', marginTop:2 }}>Order #{orderId?.slice(0,8).toUpperCase()}</div>
                </div>
              )}
            </div>

            {/* Expiry warning / regenerate */}
            {expired ? (
              <div style={{ textAlign:'center' }}>
                <div className="alert alert-error" style={{ marginBottom:'1rem', justifyContent:'center' }}>
                  ⏱️ Payment session expired
                </div>
                <button className="btn btn-primary" onClick={handleRegenerate} style={{ width:'100%' }}>
                  🔄 Generate New QR Code
                </button>
              </div>
            ) : (
              <div>
                {timeLeft <= 15 && (
                  <div className="alert alert-warning" style={{ marginBottom:'1rem' }}>
                    ⚠️ QR expires in {timeLeft} seconds!
                  </div>
                )}
                <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
                  {/* Demo payment buttons */}
                  <div style={{ padding:'0.875rem', background:'var(--bg-muted)', borderRadius:'var(--radius)', border:'1px solid var(--border-light)', fontSize:'0.8125rem', color:'var(--text-muted)', textAlign:'center', fontWeight:600 }}>
                    ⚡ DEMO MODE — Simulate payment below
                  </div>
                  <button className="checkout-btn" onClick={() => handlePay('simulate_success')} disabled={paying} style={{ background:'var(--hero-gradient)' }}>
                    {paying ? <><div className="spinner" style={{ width:18, height:18, borderWidth:2, borderTopColor:'#fff', borderColor:'rgba(255,255,255,0.3)' }} /> Processing…</> : '✅ Simulate Payment Success'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => handlePay('simulate_fail')} disabled={paying} style={{ width:'100%' }}>
                    ✗ Simulate Payment Failure
                  </button>
                </div>
              </div>
            )}

            {/* Instructions */}
            <div style={{ marginTop:'1.25rem', padding:'1rem', background:'var(--bg-muted)', borderRadius:'var(--radius)', border:'1px solid var(--border-light)' }}>
              <div style={{ fontWeight:700, fontSize:'0.875rem', color:'var(--text-secondary)', marginBottom:'0.5rem' }}>📱 Payment Instructions</div>
              {['Open any UPI app on your phone', 'Tap "Scan QR" and point at the code', 'Verify the amount ₹' + parseFloat(session.amount).toFixed(2), 'Enter your UPI PIN to confirm'].map((s, i) => (
                <div key={i} style={{ display:'flex', gap:'0.5rem', fontSize:'0.8125rem', color:'var(--text-muted)', marginBottom:'0.3rem' }}>
                  <span style={{ color:'var(--teal)', fontWeight:700 }}>{i+1}.</span> {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══ STEP: result ══ */}
      {step === 'result' && payResult && (
        <div style={{ maxWidth:480, margin:'0 auto', textAlign:'center' }}>
          <div className="card" style={{ padding:'3rem 2rem' }}>
            <div style={{ fontSize:'4rem', marginBottom:'1rem' }}>{payResult.success ? '🎉' : '❌'}</div>
            <h2 style={{ fontSize:'1.5rem', fontWeight:800, color: payResult.success ? 'var(--teal)' : 'var(--danger)', marginBottom:'0.75rem' }}>
              {payResult.success ? 'Payment Successful!' : 'Payment Failed'}
            </h2>
            <p style={{ color:'var(--text-muted)', marginBottom:'0.5rem' }}>{payResult.message}</p>
            {payResult.success && (
              <p style={{ fontSize:'0.875rem', color:'var(--text-faint)', marginBottom:'1.5rem' }}>
                Order #{orderId?.slice(0,8).toUpperCase()} · ₹{billing?.total?.toFixed(2)}
              </p>
            )}
            <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
              {payResult.success ? (
                <button className="btn btn-primary" onClick={() => navigate('/medicines')} style={{ width:'100%' }}>
                  💊 Continue Shopping
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => { setStep('qr_payment'); handleRegenerate(); }} style={{ width:'100%' }}>
                  🔄 Try Again
                </button>
              )}
              <Link to="/dashboard" className="btn btn-ghost" style={{ width:'100%' }}>
                🏠 Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
