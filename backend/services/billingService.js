const { getMedicinesByIds } = require('./medicineService');
const { calculateBilling }  = require('../utils/calculations');

/**
 * Validates and calculates the full billing for a cart
 * @param {Array<{ medicineId: number, quantity: number }>} items
 * @returns {Object} full billing result
 */
async function processCartCalculation(items) {
  if (!items || items.length === 0) {
    throw new Error('Cart is empty');
  }

  // Extract unique medicine IDs
  const medicineIds = [...new Set(items.map((item) => item.medicineId))];

  // Fetch actual prices from database – NEVER trust frontend prices
  const medicines = await getMedicinesByIds(medicineIds);
  const medicineMap = new Map(medicines.map((m) => [m.id, m]));

  const errors = [];
  const enrichedItems = [];

  for (const item of items) {
    const medicine = medicineMap.get(item.medicineId);

    if (!medicine) {
      errors.push(`Medicine ID ${item.medicineId} not found`);
      continue;
    }

    if (item.quantity <= 0) {
      errors.push(`Invalid quantity for ${medicine.name}`);
      continue;
    }

    if (item.quantity > medicine.stock) {
      errors.push(
        `Insufficient stock for ${medicine.name}. Available: ${medicine.stock}, Requested: ${item.quantity}`
      );
      continue;
    }

    enrichedItems.push({
      id:       medicine.id,
      name:     medicine.name,
      price:    parseFloat(medicine.price),  // Always use DB price
      quantity: item.quantity,
      stock:    medicine.stock,
    });
  }

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  if (enrichedItems.length === 0) {
    throw new Error('No valid items to calculate');
  }

  return calculateBilling(enrichedItems);
}

module.exports = { processCartCalculation };
