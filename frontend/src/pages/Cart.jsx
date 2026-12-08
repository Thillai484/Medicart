import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  fetchCart, updateCartItem, removeFromCart, clearCart, calculateBilling,
} from '../services/api';
import CartItem from '../components/CartItem';
import '../styles/cart.css';

const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_FEE = 40;

export default function Cart({ onCartUpdate }) {
  const navigate = useNavigate();
  const [items,          setItems]          = useState([]);
  const [billing,        setBilling]        = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [billingLoading, setBillingLoading] = useState(false);
  const [error,          setError]          = useState('');
  const [toast,          setToast]          = useState({ msg: '', type: '' });

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchCart();
      setItems(res.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCart(); }, [loadCart]);

  // Recalculate whenever items change
  useEffect(() => {
    async function recalculate() {
      if (items.length === 0) { setBilling(null); return; }
      setBillingLoading(true);
      try {
        const payload = items.map((it) => ({
          medicineId: it.medicine_id,
          quantity:   it.quantity,
        }));
        const result = await calculateBilling(payload);
        setBilling(result);
      } catch {
        setBilling(null);
      } finally {
        setBillingLoading(false);
      }
    }
    recalculate();
  }, [items]);

  async function handleUpdateQty(itemId, quantity) {
    try {
      await updateCartItem(itemId, quantity);
      setItems((prev) => prev.map((it) => it.id === itemId ? { ...it, quantity } : it));
      if (onCartUpdate) onCartUpdate();
    } catch (err) { showToast(err.message, 'error'); }
  }

  async function handleRemove(itemId) {
    try {
      await removeFromCart(itemId);
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      if (onCartUpdate) onCartUpdate();
      showToast('Item removed', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }

  async function handleClearCart() {
    if (!window.confirm('Clear your entire cart?')) return;
    try {
      await clearCart();
      setItems([]); setBilling(null);
      if (onCartUpdate) onCartUpdate();
      showToast('Cart cleared', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: '' }), 3000);
  }

  // Compute how much more is needed for free delivery
  const subtotal        = billing?.subtotal ?? 0;
  const isFreeDelivery  = billing?.isFreeDelivery ?? false;
  const amountToFree    = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal).toFixed(2);

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="loading-screen">
          <div className="spinner" />
          <p style={{ color: 'var(--text-muted)' }}>Loading your cart…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <h1 className="page-title">🛒 My Cart</h1>
        <p className="page-subtitle">
          {items.length === 0
            ? 'Your cart is empty'
            : `${items.length} item${items.length !== 1 ? 's' : ''} — billing calculated by server`}
        </p>
      </div>

      {/* Toast */}
      {toast.msg && (
        <div
          className={`alert ${toast.type === 'error' ? 'alert-error' : 'alert-success'}`}
          style={{ position: 'fixed', top: '80px', right: '1.5rem', zIndex: 999, maxWidth: '360px', boxShadow: 'var(--shadow-xl)' }}
        >
          {toast.type === 'error' ? '⚠️' : '✅'} {toast.msg}
        </div>
      )}

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🛒</div>
          <div className="empty-state-title">Your cart is empty</div>
          <div className="empty-state-desc">Add medicines from the store to see them here</div>
          <Link to="/medicines" className="btn btn-primary" style={{ marginTop: '1.5rem' }}>
            🛍 Browse Medicines
          </Link>
        </div>
      ) : (
        <div className="cart-layout">

          {/* Cart items */}
          <div className="cart-items-container">
            <div className="cart-items-header">
              <h2 className="cart-items-title">Cart Items ({items.length})</h2>
              <button className="cart-clear-btn" onClick={handleClearCart}>🗑 Clear Cart</button>
            </div>
            {items.map((item) => (
              <CartItem
                key={item.id}
                item={item}
                onUpdateQuantity={handleUpdateQty}
                onRemove={handleRemove}
              />
            ))}
          </div>

          {/* Billing summary */}
          <div className="billing-summary">
            <div className="billing-summary-header">
              <h2 className="billing-summary-title">🧾 Billing Summary</h2>
            </div>

            {billingLoading ? (
              <div className="billing-loading">
                <div className="spinner" /><span>Calculating…</span>
              </div>
            ) : billing ? (
              <div className="billing-summary-body">

                {/* Per-item breakdown */}
                {billing.itemBreakdown?.map((it) => (
                  <div className="billing-row" key={it.medicineId} style={{ fontSize: '0.84rem' }}>
                    <span className="billing-row-label" style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {it.name} × {it.quantity}
                    </span>
                    <span className="billing-row-value">₹{it.itemTotal.toFixed(2)}</span>
                  </div>
                ))}

                <div className="billing-divider" />

                {/* Subtotal */}
                <div className="billing-row">
                  <span className="billing-row-label">Subtotal</span>
                  <span className="billing-row-value">₹{billing.subtotal?.toFixed(2)}</span>
                </div>

                {/* Discount */}
                {billing.discountApplied && (
                  <div className="billing-row discount">
                    <span className="billing-row-label">Discount ({billing.discountPercent}% off)</span>
                    <span className="billing-row-value">− ₹{billing.discountAmount?.toFixed(2)}</span>
                  </div>
                )}

                {/* Delivery fee — always visible with clear explanation */}
                <div className={`billing-row delivery ${isFreeDelivery ? 'free' : 'paid'}`}>
                  <span className="billing-row-label">
                    Delivery Charge
                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-faint)', fontWeight: 400, marginTop: '1px' }}>
                      {isFreeDelivery ? 'Free above ₹500' : 'Charged below ₹500'}
                    </span>
                  </span>
                  <span className="billing-row-value">
                    {isFreeDelivery ? (
                      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
                        <span style={{ textDecoration: 'line-through', fontSize: '0.75rem', color: 'var(--text-faint)' }}>₹{DELIVERY_FEE}.00</span>
                        <span style={{ color: 'var(--teal)', fontWeight: 700 }}>FREE</span>
                      </span>
                    ) : (
                      `₹${billing.deliveryFee?.toFixed(2)}`
                    )}
                  </span>
                </div>

                {/* Delivery info box */}
                {isFreeDelivery ? (
                  <div className="delivery-info-box free">
                    🚚 Free delivery on orders above ₹500. You qualify!
                  </div>
                ) : (
                  <div className="delivery-info-box paid">
                    📦 ₹{DELIVERY_FEE} delivery charged. Add ₹{amountToFree} more for FREE delivery!
                  </div>
                )}

                {/* Savings badge */}
                {billing.discountApplied && (
                  <div className="billing-promo">
                    🎉 You saved ₹{billing.discountAmount?.toFixed(2)} on this order!
                  </div>
                )}

                <div className="billing-divider" />

                {/* Total */}
                <div className="billing-row total">
                  <span className="billing-row-label">Total Payable</span>
                  <span className="billing-row-value">₹{billing.total?.toFixed(2)}</span>
                </div>

                {/* Discount threshold hint */}
                {!billing.discountApplied && billing.subtotal < 500 && (
                  <div className="delivery-info-box hint" style={{ marginTop: '0.5rem' }}>
                    💡 Add ₹{(500 - billing.subtotal).toFixed(2)} more for 5% discount + free delivery!
                  </div>
                )}
                {billing.discountPercent === 5 && billing.subtotal < 1000 && (
                  <div className="delivery-info-box hint" style={{ marginTop: '0.5rem' }}>
                    💡 Add ₹{(1000 - billing.subtotal).toFixed(2)} more to upgrade to 10% discount!
                  </div>
                )}

                <button className="checkout-btn" onClick={() => navigate('/checkout')}>
                  🏪 Proceed to Checkout
                </button>

                <Link to="/medicines" className="continue-shopping-link">
                  ← Continue Shopping
                </Link>

              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
