// ============================================================
// MediCart – Business Logic & Billing Calculations
// All monetary rules are centralised here for easy modification
// ============================================================

const BUSINESS_RULES = {
  discountTiers: [
    { minSubtotal: 1000, discountPercent: 10 },
    { minSubtotal: 500,  discountPercent: 5  },
    { minSubtotal: 0,    discountPercent: 0  },
  ],
  deliveryFee: 40,
  freeDeliveryThreshold: 500,
};

/**
 * Returns the applicable discount percentage for a given subtotal
 * @param {number} subtotal
 * @returns {number} discount percentage (0, 5, or 10)
 */
function getDiscountPercentage(subtotal) {
  for (const tier of BUSINESS_RULES.discountTiers) {
    if (subtotal >= tier.minSubtotal) {
      return tier.discountPercent;
    }
  }
  return 0;
}

/**
 * Returns the delivery fee based on subtotal (after discount)
 * @param {number} subtotalAfterDiscount
 * @returns {number} delivery fee in INR
 */
function getDeliveryFee(subtotalAfterDiscount) {
  return subtotalAfterDiscount >= BUSINESS_RULES.freeDeliveryThreshold
    ? 0
    : BUSINESS_RULES.deliveryFee;
}

/**
 * Rounds a number to 2 decimal places (banker's rounding avoided – use standard)
 * @param {number} value
 * @returns {number}
 */
function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Calculates the complete billing summary from enriched cart items
 * @param {Array<{ price: number, quantity: number, name: string }>} items
 * @returns {Object} billing breakdown
 */
function calculateBilling(items) {
  // Step 1: Calculate subtotal using backend prices only
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  // Step 2: Apply discount
  const discountPercent = getDiscountPercentage(subtotal);
  const discountAmount   = roundCurrency((discountPercent / 100) * subtotal);
  const subtotalAfterDiscount = roundCurrency(subtotal - discountAmount);

  // Step 3: Calculate delivery fee
  const deliveryFee = getDeliveryFee(subtotalAfterDiscount);

  // Step 4: Final total
  const total = roundCurrency(subtotalAfterDiscount + deliveryFee);

  // Step 5: Per-item breakdown
  const itemBreakdown = items.map((item) => ({
    medicineId:  item.id,
    name:        item.name,
    unitPrice:   item.price,
    quantity:    item.quantity,
    itemTotal:   roundCurrency(item.price * item.quantity),
  }));

  return {
    itemBreakdown,
    subtotal,
    discountPercent,
    discountAmount,
    deliveryFee,
    total,
    isFreeDelivery: deliveryFee === 0,
    discountApplied: discountAmount > 0,
  };
}

/**
 * Business Health Score (0–100)
 * Calculated from revenue vs target metrics if data is available
 * @param {Object|null} data - { totalRevenue, targetRevenue, totalOrders }
 * @returns {Object}
 */
function calculateBusinessHealthScore(data) {
  if (!data || !data.totalRevenue || data.totalRevenue === 0) {
    return {
      score: null,
      message: 'Business health score not yet calculated. Insufficient sales data.',
    };
  }

  const revenueScore = Math.min((data.totalRevenue / data.targetRevenue) * 60, 60);
  const ordersScore  = Math.min((data.totalOrders / 100) * 40, 40);
  const score        = Math.round(revenueScore + ordersScore);

  let status = 'Poor';
  if (score >= 80) status = 'Excellent';
  else if (score >= 60) status = 'Good';
  else if (score >= 40) status = 'Fair';

  return { score, status, message: `Business health is ${status} (${score}/100)` };
}

module.exports = {
  calculateBilling,
  getDiscountPercentage,
  getDeliveryFee,
  roundCurrency,
  calculateBusinessHealthScore,
  BUSINESS_RULES,
};
