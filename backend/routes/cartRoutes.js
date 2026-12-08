const express        = require('express');
const router         = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const {
  calculateCart,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cartController');

// POST /api/cart/calculate — no auth required (public billing preview)
router.post('/calculate', calculateCart);

// All routes below require authentication
router.use(requireAuth);

// GET /api/cart
router.get('/', getCart);

// POST /api/cart/items
router.post('/items', addCartItem);

// PUT /api/cart/items/:itemId
router.put('/items/:itemId', updateCartItem);

// DELETE /api/cart/items/:itemId
router.delete('/items/:itemId', removeCartItem);

// DELETE /api/cart
router.delete('/', clearCart);

module.exports = router;
