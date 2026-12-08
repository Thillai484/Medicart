import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }  from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute    from './components/ProtectedRoute';
import ErrorBoundary     from './components/ErrorBoundary';
import Sidebar   from './components/Sidebar';
import Navbar    from './components/Navbar';
import Login        from './pages/Login';
import Signup       from './pages/Signup';
import AuthCallback from './pages/AuthCallback';
import Dashboard from './pages/Dashboard';
import Medicines from './pages/Medicines';
import Cart      from './pages/Cart';
import Checkout  from './pages/Checkout';
import Orders    from './pages/Orders';
import Profile   from './pages/Profile';
import { fetchCart } from './services/api';
import { supabase }  from './services/auth';

/* ── Authenticated layout wrapper ─────────────────────────── */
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
        {/* Pass shared props down to every page */}
        {React.cloneElement(children, { onCartUpdate, cartCount, cartSubtotal })}
      </div>
    </div>
  );
}

/* ── Root App ──────────────────────────────────────────────── */
export default function App() {
  const [cartCount,    setCartCount]    = useState(0);
  const [cartSubtotal, setCartSubtotal] = useState(0);

  /** Zero-out cart state immediately on logout so no stale data shows */
  const clearCartState = useCallback(() => {
    setCartCount(0);
    setCartSubtotal(0);
  }, []);

  /** Fetch the signed-in user's cart and update global counters */
  const refreshCart = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        clearCartState();
        return;
      }
      const res   = await fetchCart();
      const items = res.items || [];
      // Sum all quantities, not just line count
      setCartCount(items.reduce((s, it) => s + (it.quantity || 1), 0));
      // Local subtotal estimate — server billing used for invoices
      setCartSubtotal(
        Math.round(
          items.reduce((s, it) =>
            s + parseFloat(it.medicines?.price || 0) * it.quantity, 0
          ) * 100
        ) / 100
      );
    } catch {
      clearCartState();
    }
  }, [clearCartState]);

  useEffect(() => {
    refreshCart();

    // Keep cart counts in sync with auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT')  clearCartState();
      if (event === 'SIGNED_IN')   refreshCart();
    });

    return () => subscription.unsubscribe();
  }, [refreshCart, clearCartState]);

  /* Helper: wrap a page in ProtectedRoute + AppLayout */
  const page = (Page) => (
    <ProtectedRoute>
      <AppLayout cartCount={cartCount} cartSubtotal={cartSubtotal} onCartUpdate={refreshCart}>
        <Page />
      </AppLayout>
    </ProtectedRoute>
  );

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Routes>
            {/* Public */}
            <Route path="/login"         element={<Login />} />
            <Route path="/signup"        element={<Signup />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Protected */}
            <Route path="/dashboard" element={page(Dashboard)} />
            <Route path="/medicines" element={page(Medicines)} />
            <Route path="/cart"      element={page(Cart)}      />
            <Route path="/checkout"  element={page(Checkout)}  />
            <Route path="/orders"    element={page(Orders)}    />
            <Route path="/profile"   element={page(Profile)}   />

            {/* Fallbacks */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
