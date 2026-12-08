import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signOut } from '../services/auth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard',     icon: '🏠' },
  { to: '/medicines', label: 'Medicines',      icon: '💊' },
  { to: '/cart',      label: 'My Cart',        icon: '🛒', badgeKey: 'cartCount' },
  { to: '/orders',    label: 'Order History',  icon: '📦' },
  { to: '/profile',   label: 'Profile',        icon: '👤' },
];

export default function Sidebar({ cartCount = 0, isOpen, onClose }) {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const fullName = profile?.full_name
    || user?.user_metadata?.full_name
    || user?.email?.split('@')[0]
    || '';

  const initials = fullName
    ? fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] || 'U').toUpperCase();

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
      navigate('/login');
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'show' : ''}`}
        onClick={onClose}
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Logo */}
        <NavLink to="/dashboard" className="sidebar-logo" onClick={onClose}>
          <div className="sidebar-logo-icon">💊</div>
          <div>
            <div className="sidebar-logo-text">MediCart</div>
            <span className="sidebar-logo-sub">Smart Pharmacy</span>
          </div>
        </NavLink>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badgeKey === 'cartCount' && cartCount > 0 && (
                <span className="sidebar-badge">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div className="sidebar-user-name">
                {fullName || user?.email?.split('@')[0]}
              </div>
              <div className="sidebar-user-email">{user?.email}</div>
            </div>
          </div>

          <button
            className="sidebar-logout-btn"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <span>🚪</span>
            <span>{loggingOut ? 'Logging out…' : 'Logout'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
