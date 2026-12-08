import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchMedicineCount, fetchRecentMedicines } from '../services/api';
import '../styles/dashboard.css';

const FALLBACK = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80';

export default function Dashboard({ cartCount = 0, cartSubtotal = 0 }) {
  const { profile, user } = useAuth();
  const [medCount, setMedCount] = useState(null);
  const [recent,   setRecent]   = useState([]);
  const [loading,  setLoading]  = useState(true);

  // Resolve the actual full name from profile → user metadata → email fallback
  const fullName = profile?.full_name
    || user?.user_metadata?.full_name
    || user?.email?.split('@')[0]
    || 'User';

  const firstName = fullName.split(' ')[0];

  // Live greeting — recalculates every minute so it stays correct all day
  function getGreeting() {
    const h = new Date().getHours();
    if (h >= 5  && h < 12) return { text: 'Good Morning',   icon: '🌅' };
    if (h >= 12 && h < 17) return { text: 'Good Afternoon', icon: '☀️' };
    if (h >= 17 && h < 21) return { text: 'Good Evening',   icon: '🌆' };
    return                         { text: 'Good Night',     icon: '🌙' };
  }

  const [greeting, setGreeting] = useState(getGreeting);

  useEffect(() => {
    // Recalculate immediately, then every 60 seconds
    const tick = () => setGreeting(getGreeting());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [countRes, recentRes] = await Promise.all([
          fetchMedicineCount(),
          fetchRecentMedicines(6),
        ]);
        setMedCount(countRes.count);
        setRecent(recentRes.data || []);
      } catch {
        // non-fatal
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const stats = [
    { icon: '💊', iconClass: 'stat-icon-blue',   value: medCount ?? '—', label: 'Available Medicines' },
    { icon: '🛒', iconClass: 'stat-icon-green',  value: cartCount,        label: 'Items in Cart'       },
    { icon: '₹',  iconClass: 'stat-icon-yellow', value: `₹${cartSubtotal.toFixed(2)}`, label: 'Cart Subtotal' },
    { icon: '🏷',  iconClass: 'stat-icon-purple', value: '8',              label: 'Categories'          },
  ];

  return (
    <div className="page-wrapper">

      {/* Welcome banner */}
      <div className="welcome-banner">
        <div className="welcome-greeting">{greeting.text}, {firstName}! {greeting.icon}</div>
        <p className="welcome-sub">
          Welcome to MediCart — your smart pharmacy. Browse medicines, add to cart and get instant billing.
        </p>
        <Link to="/medicines" className="welcome-shop-btn">
          🛍 Shop Medicines
        </Link>
      </div>

      {/* Stats */}
      <div className="dashboard-stats-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className={`stat-icon-wrap ${s.iconClass}`}>{s.icon}</div>
            <div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="dashboard-grid">

        {/* Recent medicines */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="section-header">
            <h2 className="section-title">🆕 Recently Added</h2>
            <Link to="/medicines" className="section-link">View all →</Link>
          </div>

          {loading ? (
            <div className="loading-screen" style={{ minHeight: '200px' }}>
              <div className="spinner" />
            </div>
          ) : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">💊</div>
              <div className="empty-state-title">No medicines yet</div>
              <div className="empty-state-desc">Run seed.sql in Supabase to populate.</div>
            </div>
          ) : (
            <div className="recent-medicines-grid">
              {recent.map((med) => (
                <Link to="/medicines" key={med.id} className="recent-medicine-card">
                  <img
                    src={med.image_url || FALLBACK}
                    alt={med.name}
                    className="recent-medicine-img"
                    onError={(e) => { e.target.src = FALLBACK; }}
                  />
                  <div className="recent-medicine-name">{med.name}</div>
                  <div className="recent-medicine-price">₹{parseFloat(med.price).toFixed(2)}</div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Activity panel */}
        <div className="activity-panel">
          <div className="section-header">
            <h2 className="section-title">🛒 Cart Summary</h2>
          </div>

          {/* Profile chip */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            padding: '0.875rem', background: 'var(--bg-muted)',
            borderRadius: 'var(--radius)', marginBottom: '1rem',
            border: '1px solid var(--border-light)',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'var(--hero-gradient)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: '1rem', flexShrink: 0,
            }}>
              {fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {fullName}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-faint)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
          </div>

          {cartCount === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🛒</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                Your cart is empty
              </p>
              <Link to="/medicines" className="btn btn-primary btn-sm">Start Shopping</Link>
            </div>
          ) : (
            <div>
              <div style={{
                padding: '1rem', background: 'var(--bg-muted)', borderRadius: 'var(--radius)',
                marginBottom: '0.75rem', border: '1px solid var(--border-light)',
              }}>
                {[
                  { label: 'Items',    value: cartCount },
                  { label: 'Subtotal', value: `₹${cartSubtotal.toFixed(2)}` },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{label}</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{value}</span>
                  </div>
                ))}
                {/* Delivery hint */}
                <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-light)', fontSize: '0.78rem', color: cartSubtotal >= 500 ? 'var(--teal)' : 'var(--warning)', fontWeight: 600 }}>
                  {cartSubtotal >= 500
                    ? '🚚 Free delivery applied!'
                    : `Add ₹${(500 - cartSubtotal).toFixed(2)} more for free delivery`}
                </div>
              </div>
              <Link to="/cart" className="btn btn-primary" style={{ width: '100%', marginBottom: '0.5rem', display: 'flex' }}>
                View Cart & Bill
              </Link>
              <Link to="/medicines" className="btn btn-ghost" style={{ width: '100%', display: 'flex' }}>
                Continue Shopping
              </Link>
            </div>
          )}

          <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border-light)' }} />

          <div className="section-title" style={{ marginBottom: '0.875rem', fontSize: '0.9rem' }}>⚡ Quick Actions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { to: '/medicines', label: '💊 Browse Medicines' },
              { to: '/cart',      label: '🧾 View Full Bill'   },
              { to: '/profile',   label: '👤 Edit Profile'     },
            ].map(({ to, label }) => (
              <Link key={to} to={to} className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}>{label}</Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
