import React, { useState } from 'react';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80';

export default function MedicineCard({ medicine, onAddToCart }) {
  const [imgSrc, setImgSrc]       = useState(medicine.image_url || FALLBACK_IMAGE);
  const [adding, setAdding]       = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const outOfStock = medicine.stock === 0;
  const lowStock   = medicine.stock > 0 && medicine.stock <= 5;

  async function handleAddToCart() {
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await onAddToCart(medicine.id, medicine.name);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1500);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="medicine-card">
      {/* Image */}
      <div className="medicine-card-image-wrap">
        <img
          src={imgSrc}
          alt={medicine.name}
          className="medicine-card-image"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
          loading="lazy"
        />
        <div className="medicine-card-badges">
          {medicine.prescription_required && (
            <span className="badge-rx-required">Rx Required</span>
          )}
          {outOfStock && (
            <span className="badge-out-of-stock">Out of Stock</span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="medicine-card-body">
        <div className="medicine-card-category">{medicine.category}</div>
        <h3 className="medicine-card-name">{medicine.name}</h3>
        <p className="medicine-card-brand">by {medicine.brand}</p>
        <p className="medicine-card-desc">{medicine.description}</p>

        <div className="medicine-card-footer">
          <div className="medicine-price">
            <span className="medicine-price-symbol">₹</span>
            {parseFloat(medicine.price).toFixed(2)}
          </div>
          <div
            className={`medicine-stock ${outOfStock ? 'out' : lowStock ? 'low' : ''}`}
          >
            {outOfStock
              ? '✗ Out of stock'
              : lowStock
              ? `⚠ Only ${medicine.stock} left`
              : `✓ In stock (${medicine.stock})`}
          </div>
        </div>
      </div>

      {/* Add to Cart */}
      <div className="medicine-card-actions">
        <button
          className={`add-to-cart-btn ${justAdded ? 'added' : ''}`}
          onClick={handleAddToCart}
          disabled={outOfStock || adding}
          aria-label={`Add ${medicine.name} to cart`}
        >
          {adding
            ? '⏳ Adding…'
            : justAdded
            ? '✓ Added!'
            : outOfStock
            ? 'Out of Stock'
            : '🛒 Add to Cart'}
        </button>
      </div>
    </article>
  );
}
