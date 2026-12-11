const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const connectDB = require('./config/database');
const stitchService = require('./services/stitchService');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Load env vars
dotenv.config();

// Connect to MongoDB
connectDB();

// Initialize Stitch
stitchService.initialize();

const app = express();

// Security headers
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
});

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Body parsing - except for webhook route
app.use((req, res, next) => {
  if (req.originalUrl === '/api/payments/webhook') {
    next();
  } else {
    express.json({ limit: '10mb' })(req, res, next);
  }
});
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/products', limiter, require('./routes/products'));
app.use('/api/cart', limiter, require('./routes/cart'));
app.use('/api/orders', limiter, require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/users', limiter, require('./routes/users'));
app.use('/api/admin', limiter, require('./routes/admin'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    stitch: stitchService.isConnected ? 'connected' : 'not configured',
  });
});

// API documentation info
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'ShopVerse E-Commerce API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      cart: '/api/cart',
      orders: '/api/orders',
      payments: '/api/payments',
      users: '/api/users',
      admin: '/api/admin',
      health: '/api/health',
    },
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════╗
  ║     🛍️  ShopVerse API Server              ║
  ║     ────────────────────────────          ║
  ║     Port:  ${PORT}                          ║
  ║     Mode:  ${process.env.NODE_ENV || 'development'}                  ║
  ║     API:   http://localhost:${PORT}/api      ║
  ╚═══════════════════════════════════════════╝
  `);
});

module.exports = app;
