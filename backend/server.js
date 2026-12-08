require('dotenv').config();

const express        = require('express');
const cors           = require('cors');
const medicineRoutes = require('./routes/medicineRoutes');
const cartRoutes     = require('./routes/cartRoutes');
const orderRoutes    = require('./routes/orderRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ============================================================
// Middleware
// ============================================================
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

if (process.env.NODE_ENV !== 'production' && !allowedOrigins.includes('http://localhost:5173')) {
  allowedOrigins.push('http://localhost:5173');
}

const vercelPreviewRegex = /^https:\/\/(medicart|frontend)-[a-z0-9-]+-thillai-maheshwaran-r-s-projects\.vercel\.app$/;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized) || vercelPreviewRegex.test(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ============================================================
// Routes
// ============================================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'MediCart API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/medicines', medicineRoutes);
app.use('/api/cart',      cartRoutes);
app.use('/api/orders',    orderRoutes);

// ============================================================
// 404 handler
// ============================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
  });
});

// ============================================================
// Global error handler
// ============================================================
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// ============================================================
// Start server
// ============================================================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 MediCart API running on http://0.0.0.0:${PORT}`);
  console.log(`📋 Health check: http://0.0.0.0:${PORT}/api/health`);
  console.log(`💊 Medicines API: http://0.0.0.0:${PORT}/api/medicines`);
  console.log(`🛒 Cart API: http://0.0.0.0:${PORT}/api/cart\n`);
});

module.exports = app;
