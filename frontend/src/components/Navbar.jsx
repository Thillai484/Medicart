import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/medicines': 'Medicines',
  '/cart':      'My Cart',
  '/profile':   'Profile',
};

export default function Navbar({ cartCount = 0, onMenuToggle }) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const title = PAGE_TITLES[location.pathname] || 'MediCart';
  const isDark = theme === 'dark';

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          className="sidebar-toggle-btn"
          onClick={onMenuToggle}
          aria-label="Toggle sidebar"
        >
          ☰
        </button>
        <div className="navbar-breadcrumb">
          <span className="navbar-brand">💊 MediCart</span>
          <span className="navbar-sep">›</span>
          <h1 className="navbar-page-title">{title}</h1>
        </div>
      </div>

      <div className="navbar-right">
        {/* Theme toggle */}
        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light Mode' : 'Dark Mode'}
        >
          <span className="theme-toggle-icon">{isDark ? '☀️' : '🌙'}</span>
          <span className="theme-toggle-label">{isDark ? 'Light' : 'Dark'}</span>
        </button>

        {/* Cart button */}
        <Link to="/cart" className="navbar-cart-btn">
          🛒
          <span>Cart</span>
          {cartCount > 0 && (
            <span className="cart-count-badge">{cartCount > 99 ? '99+' : cartCount}</span>
          )}
        </Link>
      </div>
    </header>
  );
}
