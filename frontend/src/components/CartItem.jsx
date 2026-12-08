import React, { useState } from 'react';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80';

export default function CartItem({ item, onUpdateQuantity, onRemove }) {
  const [imgSrc, setImgSrc] = useState(item.medicines?.image_url || FALLBACK_IMAGE);
  const [updating, setUpdating] = useState(false);

  const medicine  = item.medicines;
  const unitPrice = parseFloat(medicine?.price || 0);
  const itemTotal = unitPrice * item.quantity;

  async function handleQtyChange(newQty) {
    if (newQty < 1 || newQty > (medicine?.stock || 1) || updating) return;
    setUpdating(true);
    try {
      await onUpdateQuantity(item.id, newQty);
    } finally {
      setUpdating(false);
    }
  }

  async function handleRemove() {
    setUpdating(true);
    try {
      await onRemove(item.id);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className={`cart-item ${updating ? 'opacity-50' : ''}`} style={{ opacity: updating ? 0.6 : 1 }}>
      {/* Image */}
      <img
        src={imgSrc}
        alt={medicine?.name}
        className="cart-item-image"
        onError={() => setImgSrc(FALLBACK_IMAGE)}
        loading="lazy"
      />

      {/* Info */}
      <div className="cart-item-info">
        <h4 className="cart-item-name">{medicine?.name}</h4>
        <p className="cart-item-brand">by {medicine?.brand}</p>
        <p className="cart-item-unit-price">₹{unitPrice.toFixed(2)} each</p>
        {medicine?.prescription_required && (
          <span className="badge badge-rx" style={{ marginTop: '0.25rem' }}>Rx Required</span>
        )}
      </div>

      {/* Controls */}
      <div className="cart-item-controls">
        <div className="cart-item-total">₹{itemTotal.toFixed(2)}</div>

        <div className="qty-controls">
          <button
            className="qty-btn"
            onClick={() => handleQtyChange(item.quantity - 1)}
            disabled={item.quantity <= 1 || updating}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="qty-value">{item.quantity}</span>
          <button
            className="qty-btn"
            onClick={() => handleQtyChange(item.quantity + 1)}
            disabled={item.quantity >= (medicine?.stock || 1) || updating}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>

        <button
          className="cart-remove-btn"
          onClick={handleRemove}
          disabled={updating}
          aria-label={`Remove ${medicine?.name} from cart`}
          title="Remove item"
        >
          🗑
        </button>
      </div>
    </div>
  );
}
