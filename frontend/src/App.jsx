import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }  from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute    from './components/ProtectedRoute';
import Sidebar   from './components/Sidebar';
import Navbar    from './components/Navbar';
import Login     from './pages/Login';
import Signup    from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Medicines from './pages/Medicines';
import Cart      from './pages/Cart';
import Checkout  from './pages/Checkout';
import Profile   from './pages/Profile';
import { fetchCart } from './services/api';

/* ── Authenticated layout wrapper ──────────────────────────── */
function AppLayout({ children, cartCount, cartSubtotal, onCartUpdate }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar
        cartCount={cartCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-content">
        <Navbar
          cartCount={cartCount}
          onMenuToggle={() => setSidebarOpen(s => !s)}
        />
        {React.cloneElement(children, { onCartUpdate, cartCount, cartSubtotal })}
      </div>
    </div>
  );
}

/* ── Root App ───────────────────────────────────────────────── */
export default function App() {
  const [cartCount,    setCartCount]    = useState(0);
  const [cartSubtotal, setCartSubtotal] = useState(0);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetchCart();
      const items = res.items || [];

      // BUG FIX: count total quantity across all items, not just line count
      const totalQty = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
      setCartCount(totalQty);

      // Local subtotal estimate (server billing is used for the actual invoice)
      const sub = items.reduce((sum, it) => {
        return sum + parseFloat(it.medicines?.price || 0) * it.quantity;
      }, 0);
      setCartSubtotal(Math.round(sub * 100) / 100);
    } catch {
      // Silently ignore — user may not be authenticated yet
    }
  }, []);

  useEffect(() => { refreshCart(); }, [refreshCart]);

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/login"  element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Protected */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
                  <Dashboard />
                </AppLayout>
              </ProtectedRoute>
            } />

            <Route path="/medicines" element={
              <ProtectedRoute>
                <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
                  <Medicines />
                </AppLayout>
              </ProtectedRoute>
            } />

            <Route path="/cart" element={
              <ProtectedRoute>
                <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
                  <Cart />
                </AppLayout>
              </ProtectedRoute>
            } />

            <Route path="/checkout" element={
              <ProtectedRoute>
                <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
                  <Checkout />
                </AppLayout>
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
                  <Profile />
                </AppLayout>
              </ProtectedRoute>
            } />

            {/* Fallbacks */}
            <Route path="/"  element={<Navigate to="/dashboard" replace />} />
            <Route path="*"  element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
