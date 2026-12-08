import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, getUserProfile } from '../services/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) { setProfile(null); return; }
    try {
      const data = await getUserProfile(authUser.id);
      setProfile(data);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    // Restore session on first load
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      loadProfile(u).finally(() => setLoading(false));
    });

    // React to every auth event — isolate state between accounts
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          // Hard-clear — no stale data bleeds to the next login
          setUser(null);
          setProfile(null);
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          const u = session?.user ?? null;
          setUser(u);
          await loadProfile(u);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const value = {
    user,
    profile,
    loading,
    isAuthenticated: !!user,
    // Actual account creation date from Supabase Auth (not the profiles row timestamp)
    memberSince: user?.created_at ?? null,
    refreshProfile: () => loadProfile(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
