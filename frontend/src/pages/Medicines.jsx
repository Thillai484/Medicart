import React, { useEffect, useState, useCallback } from 'react';
import { fetchMedicines, addToCart } from '../services/api';
import MedicineCard from '../components/MedicineCard';
import '../styles/cart.css';

const CATEGORIES = [
  'all','Pain Relief','Fever and Cold','Vitamins and Supplements',
  'Allergy Relief','Digestive Health','First Aid','Personal Care','Healthcare Products',
];

const CATEGORY_ICONS = {
  'all': '🏪', 'Pain Relief': '💊', 'Fever and Cold': '🤧',
  'Vitamins and Supplements': '💪', 'Allergy Relief': '🌿',
  'Digestive Health': '🫁', 'First Aid': '🩹',
  'Personal Care': '🧴', 'Healthcare Products': '🩺',
};

export default function Medicines({ onCartUpdate }) {
  const [medicines, setMedicines] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [toast,     setToast]     = useState({ msg: '', type: '' });

  const [search,      setSearch]      = useState('');
  const [category,    setCategory]    = useState('all');
  const [sortBy,      setSortBy]      = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const loadMedicines = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetchMedicines({ category, search, sortBy, inStockOnly });
      setMedicines(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load medicines');
    } finally {
      setLoading(false);
    }
  }, [category, search, sortBy, inStockOnly]);

  useEffect(() => {
    const t = setTimeout(loadMedicines, 300);
    return () => clearTimeout(t);
  }, [loadMedicines]);

  async function handleAddToCart(medicineId, medicineName) {
    try {
      await addToCart(medicineId, 1);
      showToast(`✅ ${medicineName} added to cart!`, 'success');
      if (onCartUpdate) onCartUpdate();
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error');
    }
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: '' }), 3000);
  }

  function clearFilters() {
    setSearch(''); setCategory('all'); setSortBy(''); setInStockOnly(false);
  }

  const hasFilters = search || category !== 'all' || sortBy || inStockOnly;

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <h1 className="page-title">💊 Medicines Store</h1>
        <p className="page-subtitle">Browse our complete catalog of medicines and healthcare products</p>
      </div>

      {/* Toast notification */}
      {toast.msg && (
        <div className={`alert ${toast.type === 'error' ? 'alert-error' : 'alert-success'}`}
          style={{ position:'fixed', top:'80px', right:'1.5rem', zIndex:999, maxWidth:'360px', boxShadow:'var(--shadow-xl)', animation:'slideInRight 0.3s ease' }}>
          {toast.msg}
        </div>
      )}

      {/* ── Controls panel ── */}
      <div className="medicines-controls">
        {/* Row 1: Search + Sort + Stock filter + Clear — all in one line */}
        <div className="medicines-filter-row">
          {/* Search */}
          <div className="medicines-search-wrap">
            <span className="medicines-search-icon">🔍</span>
            <input
              type="search"
              className="form-input medicines-search-input"
              placeholder="Search medicines by name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Sort */}
          <select className="filter-select" value={sortBy} onChange={e => setSortBy(e.target.value)} aria-label="Sort">
            <option value="">Sort: Default</option>
            <option value="price_asc">Price ↑ Low to High</option>
            <option value="price_desc">Price ↓ High to Low</option>
          </select>

          {/* In Stock toggle */}
          <button
            className={`filter-toggle-btn ${inStockOnly ? 'active' : ''}`}
            onClick={() => setInStockOnly(s => !s)}
            aria-pressed={inStockOnly}>
            {inStockOnly ? '✓' : ''} In Stock
          </button>

          {/* Clear */}
          {hasFilters && (
            <button className="clear-filters-btn" onClick={clearFilters}>✕ Clear</button>
          )}
        </div>

        {/* Row 2: Category pills */}
        <div className="category-pills">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`category-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}>
              {CATEGORY_ICONS[cat]} {cat === 'all' ? 'All Products' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results info */}
      {!loading && (
        <p className="medicines-results-info">
          {medicines.length === 0
            ? 'No medicines found'
            : `Showing ${medicines.length} product${medicines.length !== 1 ? 's' : ''}${category !== 'all' ? ` in "${category}"` : ''}${search ? ` matching "${search}"` : ''}`}
        </p>
      )}

      {error && <div className="alert alert-error" style={{ marginBottom:'1rem' }}>⚠️ {error}</div>}

      {loading ? (
        <div className="loading-screen" style={{ minHeight:'300px' }}>
          <div className="spinner" />
          <p style={{ color:'var(--text-muted)' }}>Loading medicines…</p>
        </div>
      ) : medicines.length > 0 ? (
        <div className="medicines-grid">
          {medicines.map(med => (
            <MedicineCard key={med.id} medicine={med} onAddToCart={handleAddToCart} />
          ))}
        </div>
      ) : !error && (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <div className="empty-state-title">No medicines found</div>
          <div className="empty-state-desc">Try adjusting your search or filters</div>
          <button className="btn btn-primary" style={{ marginTop:'1rem' }} onClick={clearFilters}>
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
}
