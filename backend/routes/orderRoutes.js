const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const {
  listOrders,
  createOrder,
  getOrder,
  createPaymentSession,
  verifyPayment,
} = require('../controllers/orderController');

router.use(requireAuth);

// GET  /api/orders          — list current user's orders (optional ?status=)
router.get('/', listOrders);

// POST /api/orders          — create order from cart
router.post('/', createOrder);

// IMPORTANT: specific sub-routes BEFORE /:orderId to avoid route conflict
// POST /api/orders/payment-session
router.post('/payment-session', createPaymentSession);

// POST /api/orders/verify-payment
router.post('/verify-payment', verifyPayment);

// GET  /api/orders/:orderId — single order detail
router.get('/:orderId', getOrder);

module.exports = router;
