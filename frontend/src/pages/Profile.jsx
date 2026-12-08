import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { updateUserProfile, supabase } from '../services/auth';

export default function Profile() {
  const { user, profile, memberSince, refreshProfile } = useAuth();

  // BUG FIX: sync form when profile loads asynchronously
  const [form, setForm] = useState({ full_name: '', phone: '', address: '' });
  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone:     profile.phone    || '',
        address:   profile.address  || '',
      });
    }
  }, [profile]);

  const [saving,  setSaving]  = useState(false);
  const [success, setSuccess] = useState('');
  const [error,   setError]   = useState('');

  // Change password state
  const [showPwForm, setShowPwForm] = useState(false);
  const [pwForm, setPwForm]   = useState({ current: '', next: '', confirm: '' });
  const [pwSaving, setPwSaving]     = useState(false);
  const [pwError,  setPwError]      = useState('');
  const [pwSuccess, setPwSuccess]   = useState('');
  const [showCurr,  setShowCurr]    = useState(false);
  const [showNext,  setShowNext]    = useState(false);

  const fullName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';
  const initials = fullName
    ? fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] || 'U').toUpperCase();

  // FIX: use user.created_at (Supabase Auth account creation timestamp)
  // NOT profile.created_at (profiles table row insert time — could differ)
  const memberSinceDisplay = memberSince
    ? new Date(memberSince).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '—';

  async function handleSave(evt) {
    evt.preventDefault();
    if (!form.full_name.trim()) { setError('Full name is required'); return; }
    setSaving(true); setError(''); setSuccess('');
    try {
      await updateUserProfile(user.id, {
        full_name: form.full_name.trim(),
        phone:     form.phone.trim(),
        address:   form.address.trim(),
      });
      await refreshProfile();
      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(evt) {
    evt.preventDefault();
    setPwError(''); setPwSuccess('');
    if (pwForm.next.length < 6) { setPwError('New password must be at least 6 characters'); return; }
    if (pwForm.next !== pwForm.confirm) { setPwError('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      // Re-authenticate then update
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: user.email, password: pwForm.current,
      });
      if (signInErr) throw new Error('Current password is incorrect');

      const { error: updateErr } = await supabase.auth.updateUser({ password: pwForm.next });
      if (updateErr) throw updateErr;

      setPwSuccess('Password changed successfully!');
      setPwForm({ current: '', next: '', confirm: '' });
      setTimeout(() => { setPwSuccess(''); setShowPwForm(false); }, 2500);
    } catch (err) {
      setPwError(err.message || 'Failed to change password');
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <h1 className="page-title">👤 My Profile</h1>
        <p className="page-subtitle">Manage your account and personal information</p>
      </div>

      <div style={{ maxWidth: 640 }}>

        {/* ── Avatar / identity card ── */}
        <div className="card" style={{ padding:'2rem', marginBottom:'1.25rem' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'1.5rem', flexWrap:'wrap' }}>
            {/* Avatar */}
            <div style={{
              width:80, height:80, borderRadius:'50%',
              background:'var(--hero-gradient)', color:'#fff',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'2rem', fontWeight:800, flexShrink:0,
              boxShadow:'0 4px 16px rgba(3,105,161,0.3)',
            }}>{initials}</div>

            {/* Name + email + badge */}
            <div style={{ flex:1, minWidth:0 }}>
              <h2 style={{ fontSize:'1.3rem', fontWeight:800, color:'var(--text-primary)', marginBottom:'0.2rem' }}>
                {fullName || 'Your Name'}
              </h2>
              <p style={{ color:'var(--text-muted)', fontSize:'0.9rem', marginBottom:'0.5rem' }}>{user?.email}</p>
              <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
                <span className="badge badge-success" style={{ fontSize:'0.72rem' }}>✓ Verified</span>
                <span className="badge badge-primary"  style={{ fontSize:'0.72rem' }}>Member since {memberSinceDisplay}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Edit profile form ── */}
        <div className="card" style={{ padding:'2rem', marginBottom:'1.25rem' }}>
          <h3 style={{ fontWeight:700, fontSize:'1.05rem', color:'var(--text-primary)', marginBottom:'1.25rem', display:'flex', alignItems:'center', gap:'0.5rem' }}>
            ✏️ Edit Information
          </h3>

          {success && <div className="alert alert-success" style={{ marginBottom:'1rem' }}>✅ {success}</div>}
          {error   && <div className="alert alert-error"   style={{ marginBottom:'1rem' }}>⚠️ {error}</div>}

          <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:'1.1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="full_name">Full Name</label>
              <input id="full_name" name="full_name" type="text" className="form-input"
                value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                placeholder="Dr. Rajan Kumar" disabled={saving} />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" value={user?.email || ''} disabled
                style={{ background:'var(--bg-muted)', cursor:'not-allowed', color:'var(--text-faint)' }} />
              <span style={{ fontSize:'0.78rem', color:'var(--text-faint)' }}>Email cannot be changed here</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="phone">Phone Number</label>
              <input id="phone" name="phone" type="tel" className="form-input"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                placeholder="+91 98765 43210" disabled={saving} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="address">Delivery Address</label>
              <textarea id="address" name="address" className="form-input" rows={3}
                value={form.address}
                onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                placeholder="123, MG Road, Bangalore, Karnataka - 560001"
                disabled={saving} style={{ resize:'vertical' }} />
            </div>

            <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? '⏳ Saving…' : '💾 Save Changes'}
              </button>
              <button type="button" className="btn btn-ghost"
                onClick={() => setForm({ full_name: profile?.full_name||'', phone: profile?.phone||'', address: profile?.address||'' })}
                disabled={saving}>
                ✕ Cancel
              </button>
            </div>
          </form>
        </div>

        {/* ── Change password ── */}
        <div className="card" style={{ padding:'2rem', marginBottom:'1.25rem' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: showPwForm ? '1.25rem' : 0 }}>
            <h3 style={{ fontWeight:700, fontSize:'1.05rem', color:'var(--text-primary)', display:'flex', alignItems:'center', gap:'0.5rem' }}>
              🔒 Change Password
            </h3>
            <button className="btn btn-ghost btn-sm" onClick={() => { setShowPwForm(s => !s); setPwError(''); setPwSuccess(''); }}>
              {showPwForm ? '▲ Hide' : '▼ Change'}
            </button>
          </div>

          {showPwForm && (
            <form onSubmit={handleChangePassword} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              {pwError   && <div className="alert alert-error">⚠️ {pwError}</div>}
              {pwSuccess && <div className="alert alert-success">✅ {pwSuccess}</div>}

              {[
                { id:'current', label:'Current Password', val: pwForm.current, show: showCurr, toggleShow: () => setShowCurr(s=>!s), onChange: v => setPwForm(f=>({...f, current:v})), placeholder:'Your current password' },
                { id:'next',    label:'New Password',     val: pwForm.next,    show: showNext, toggleShow: () => setShowNext(s=>!s), onChange: v => setPwForm(f=>({...f, next:v})),    placeholder:'At least 6 characters' },
                { id:'confirm', label:'Confirm New Password', val: pwForm.confirm, show: showNext, toggleShow: () => setShowNext(s=>!s), onChange: v => setPwForm(f=>({...f, confirm:v})), placeholder:'Repeat new password' },
              ].map(field => (
                <div className="form-group" key={field.id}>
                  <label className="form-label" htmlFor={field.id}>{field.label}</label>
                  <div style={{ position:'relative' }}>
                    <input id={field.id} type={field.show ? 'text' : 'password'}
                      className="form-input" style={{ paddingRight:'2.75rem' }}
                      value={field.val}
                      onChange={e => field.onChange(e.target.value)}
                      placeholder={field.placeholder} disabled={pwSaving} />
                    {field.id !== 'confirm' && (
                      <button type="button" className="password-toggle" onClick={field.toggleShow}
                        style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text-faint)', fontSize:'1rem', display:'flex', alignItems:'center' }}>
                        {field.show ? '🙈' : '👁️'}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div style={{ display:'flex', gap:'0.75rem' }}>
                <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                  {pwSaving ? '⏳ Changing…' : '🔒 Update Password'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowPwForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* ── Minimal account info (clean, no technical UUIDs) ── */}
        <div className="card" style={{ padding:'1.5rem' }}>
          <h3 style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--text-muted)', marginBottom:'1rem', textTransform:'uppercase', letterSpacing:'0.05em' }}>
            Account Info
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'0' }}>
            {[
              { label:'Member Since',   value: memberSinceDisplay },
              { label:'Login Method', value: 'Email & Password' },
              { label:'Account Status', value: '✓ Active & Verified' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.9rem', padding:'0.625rem 0', borderBottom:'1px solid var(--border-light)' }}>
                <span style={{ color:'var(--text-muted)', fontWeight:500 }}>{label}</span>
                <span style={{ color:'var(--text-primary)', fontWeight:600 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick link to Order History */}
        <div className="card" style={{ padding:'1.25rem 1.5rem', marginTop:'1.25rem' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div>
              <div style={{ fontWeight:700, fontSize:'1rem', color:'var(--text-primary)' }}>
                📦 Order History
              </div>
              <div style={{ fontSize:'0.8125rem', color:'var(--text-muted)', marginTop:'0.2rem' }}>
                View all your past orders and payment details
              </div>
            </div>
            <Link to="/orders" className="btn btn-primary btn-sm">View Orders →</Link>
          </div>
        </div>

      </div>
    </div>
  );
}
