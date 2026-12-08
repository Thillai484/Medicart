const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const {
  createOrder, getOrder, createPaymentSession, verifyPayment,
} = require('../controllers/orderController');

router.use(requireAuth);

// POST /api/orders              — create order from cart
router.post('/', createOrder);

// GET  /api/orders/:orderId     — get order detail
router.get('/:orderId', getOrder);

// POST /api/orders/payment-session  — create/renew QR payment session
router.post('/payment-session', createPaymentSession);

// POST /api/orders/verify-payment   — confirm or fail payment
router.post('/verify-payment', verifyPayment);

module.exports = router;
