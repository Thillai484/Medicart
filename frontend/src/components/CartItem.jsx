import React, { useState, useEffect } from 'react';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80';

export default function CartItem({ item, onUpdateQuantity, onRemove }) {
  // BUG FIX: derive imgSrc from prop so it updates if the item prop changes
  const [imgSrc,   setImgSrc]   = useState(item.medicines?.image_url || FALLBACK_IMAGE);
  const [updating, setUpdating] = useState(false);

  // Keep image in sync if the parent re-renders with a different item
  useEffect(() => {
    setImgSrc(item.medicines?.image_url || FALLBACK_IMAGE);
  }, [item.medicines?.image_url]);

  const medicine  = item.medicines;
  const unitPrice = parseFloat(medicine?.price || 0);
  const itemTotal = unitPrice * item.quantity;

  // BUG FIX: use ?? instead of || so stock=0 is treated as 0, not 1
  const maxQty = medicine?.stock ?? 0;

  async function handleQtyChange(newQty) {
    if (newQty < 1 || newQty > maxQty || updating) return;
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
    <div className="cart-item" style={{ opacity: updating ? 0.6 : 1, transition: 'opacity 0.2s' }}>
      {/* Image */}
      <img
        src={imgSrc}
        alt={medicine?.name || 'Medicine'}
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
          <span className="badge badge-rx" style={{ marginTop: '0.25rem' }}>
            Rx Required
          </span>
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
            disabled={item.quantity >= maxQty || updating}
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
