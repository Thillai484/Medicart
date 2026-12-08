import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchOrders } from '../services/api';
import '../styles/orders.css';

/* ── Status filter config ── */
const FILTERS = [
  { key: 'all',              label: 'All Orders'  },
  { key: 'paid',             label: 'Successful'  },
  { key: 'awaiting_payment', label: 'Pending'     },
  { key: 'failed',           label: 'Failed'      },
  { key: 'cancelled',        label: 'Cancelled'   },
];

/* ── Status badge ── */
function StatusBadge({ status }) {
  const map = {
    paid:              { label: 'Paid',             cls: 'badge-success' },
    awaiting_payment:  { label: 'Awaiting Payment', cls: 'badge-warning' },
    pending:           { label: 'Pending',          cls: 'badge-warning' },
    failed:            { label: 'Failed',           cls: 'badge-danger'  },
    cancelled:         { label: 'Cancelled',        cls: 'badge-gray'    },
  };
  const s = map[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

/* ── Date formatter ── */
function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/* ── Single expandable order card ── */
function OrderCard({ order }) {
  const [open, setOpen] = useState(false);

  const discountApplied = parseFloat(order.discount_amount) > 0;
  const isFreeDelivery  = parseFloat(order.delivery_fee)    === 0;

  return (
    <div className="order-card">
      {/* Header — always visible */}
      <div className="order-card-header" onClick={() => setOpen(o => !o)}>

        <div className="order-card-meta">
          <span className="order-id">#{order.id.slice(0, 8).toUpperCase()}</span>
          <span className="order-date">{fmt(order.created_at)}</span>
        </div>

        <div className="order-card-summary">
          <div className="order-items-preview">
            {order.order_items?.slice(0, 3).map((it, i) => (
              <span key={it.id} className="order-item-pill">{it.name}</span>
            ))}
            {order.order_items?.length > 3 && (
              <span className="order-item-pill muted">
                +{order.order_items.length - 3} more
              </span>
            )}
          </div>
        </div>

        <div className="order-card-right">
          <StatusBadge status={order.status} />
          <span className="order-total">₹{parseFloat(order.total).toFixed(2)}</span>
          <span className="order-expand-icon">{open ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Expanded detail */}
      {open && (
        <div className="order-card-detail">

          {/* Item table */}
          <div className="order-items-table">
            <div className="order-items-thead">
              <span>Medicine</span>
              <span>Unit Price</span>
              <span>Qty</span>
              <span style={{ textAlign: 'right' }}>Total</span>
            </div>
            {order.order_items?.map(it => (
              <div key={it.id} className="order-items-row">
                <span className="order-item-name">{it.name}</span>
                <span>₹{parseFloat(it.unit_price).toFixed(2)}</span>
                <span>×{it.quantity}</span>
                <span className="order-item-total">
                  ₹{parseFloat(it.item_total).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Billing breakdown */}
          <div className="order-billing">
            <div className="order-billing-row">
              <span>Subtotal</span>
              <span>₹{parseFloat(order.subtotal).toFixed(2)}</span>
            </div>

            {discountApplied && (
              <div className="order-billing-row discount">
                <span>Discount ({parseFloat(order.discount_pct).toFixed(0)}%)</span>
                <span>−₹{parseFloat(order.discount_amount).toFixed(2)}</span>
              </div>
            )}

            <div className={`order-billing-row ${isFreeDelivery ? 'free-del' : ''}`}>
              <span>Delivery</span>
              <span>{isFreeDelivery ? 'FREE 🚚' : `₹${parseFloat(order.delivery_fee).toFixed(2)}`}</span>
            </div>

            <div className="order-billing-divider" />

            <div className="order-billing-row total">
              <span>Total Paid</span>
              <span>₹{parseFloat(order.total).toFixed(2)}</span>
            </div>
          </div>

          {/* Footer meta chips */}
          <div className="order-detail-footer">
            <div className="order-meta-chip">
              <span className="order-meta-label">Payment Method</span>
              <span className="order-meta-value">UPI / Demo Mode</span>
            </div>
            <div className="order-meta-chip">
              <span className="order-meta-label">Order Status</span>
              <span className="order-meta-value">
                <StatusBadge status={order.status} />
              </span>
            </div>
            <div className="order-meta-chip" style={{ minWidth: 220 }}>
              <span className="order-meta-label">Order ID</span>
              <span className="order-meta-value"
                style={{ fontFamily: 'monospace', fontSize: '0.775rem', wordBreak: 'break-all' }}>
                {order.id}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Orders page ── */
export default function Orders() {
  const [orders,  setOrders]  = useState([]);
  const [filter,  setFilter]  = useState('all');
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetchOrders(filter);
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <h1 className="page-title">📦 Order History</h1>
        <p className="page-subtitle">
          Your complete purchase history — only your orders, always isolated.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="order-filter-tabs">
        {FILTERS.map(f => (
          <button
            key={f.key}
            className={`order-filter-tab ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="loading-screen" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <p style={{ color: 'var(--text-muted)' }}>Loading orders…</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <div className="empty-state-title">
            {filter === 'all' ? 'No orders yet' : `No ${filter.replace('_', ' ')} orders`}
          </div>
          <div className="empty-state-desc">
            {filter === 'all'
              ? 'Your completed orders will appear here after checkout.'
              : 'Try a different filter to see other orders.'}
          </div>
          {filter !== 'all' && (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: '1rem' }}
              onClick={() => setFilter('all')}
            >
              Show All Orders
            </button>
          )}
          {filter === 'all' && (
            <Link to="/medicines" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              💊 Shop Medicines
            </Link>
          )}
        </div>
      ) : (
        <div className="orders-list">
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            {orders.length} order{orders.length !== 1 ? 's' : ''} found
          </p>
          {orders.map(order => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
