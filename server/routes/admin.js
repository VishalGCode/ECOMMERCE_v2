const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const Inventory = require('../models/Inventory');
const { protect, adminOnly } = require('../middleware/auth');

// All admin routes require auth + admin role
router.use(protect, adminOnly);

// ============ DASHBOARD ANALYTICS ============

// @route   GET /api/admin/dashboard
// @desc    Get dashboard analytics
router.get('/dashboard', async (req, res, next) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisYear = new Date(now.getFullYear(), 0, 1);

    // Revenue & order stats
    const [todayStats, weekStats, monthStats, yearStats] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: today }, paymentStatus: 'paid' } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: thisWeek }, paymentStatus: 'paid' } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: thisMonth }, paymentStatus: 'paid' } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: thisYear }, paymentStatus: 'paid' } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
      ]),
    ]);

    // Counts
    const [totalUsers, totalProducts, pendingOrders, newCustomers] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Product.countDocuments({ status: 'published' }),
      Order.countDocuments({ status: 'pending' }),
      User.countDocuments({ createdAt: { $gte: thisMonth }, role: 'user' }),
    ]);

    // Top selling products
    const topProducts = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          totalSold: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
    ]);

    // Revenue by category
    const revenueByCategory = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      { $unwind: '$productInfo' },
      {
        $lookup: {
          from: 'categories',
          localField: 'productInfo.category',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: '$categoryInfo.name',
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    // Sales trend (last 30 days)
    const salesTrend = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          paymentStatus: 'paid',
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Order status distribution
    const orderStatusDist = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Low stock products
    const lowStockProducts = await Product.find({
      status: 'published',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .select('name stock lowStockThreshold images')
      .sort('stock')
      .limit(10)
      .lean();

    // Recent orders
    const recentOrders = await Order.find()
      .populate('user', 'name email')
      .sort('-createdAt')
      .limit(10)
      .lean();

    res.json({
      success: true,
      data: {
        revenue: {
          today: todayStats[0]?.revenue || 0,
          week: weekStats[0]?.revenue || 0,
          month: monthStats[0]?.revenue || 0,
          year: yearStats[0]?.revenue || 0,
        },
        orders: {
          today: todayStats[0]?.count || 0,
          week: weekStats[0]?.count || 0,
          month: monthStats[0]?.count || 0,
          year: yearStats[0]?.count || 0,
          pending: pendingOrders,
        },
        averageOrderValue: monthStats[0]
          ? Math.round((monthStats[0].revenue / monthStats[0].count) * 100) / 100
          : 0,
        customers: { total: totalUsers, newThisMonth: newCustomers },
        totalProducts,
        topProducts,
        revenueByCategory,
        salesTrend,
        orderStatusDistribution: orderStatusDist,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============ USER MANAGEMENT ============

// @route   GET /api/admin/users
// @desc    Get all users
router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshToken -emailVerificationToken -passwordResetToken')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalUsers: total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user (suspend/activate)
router.put('/users/:id', async (req, res, next) => {
  try {
    const { isActive, role } = req.body;
    const updates = {};
    if (isActive !== undefined) updates.isActive = isActive;
    if (role) updates.role = role;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
      .select('-password -refreshToken');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
});

// ============ CATEGORY MANAGEMENT ============

// @route   POST /api/admin/categories
// @desc    Create category
router.post('/categories', async (req, res, next) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/admin/categories/:id
// @desc    Update category
router.put('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    res.json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/admin/categories/:id
// @desc    Delete category
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    res.json({ success: true, message: 'Category deactivated' });
  } catch (error) {
    next(error);
  }
});

// ============ INVENTORY MANAGEMENT ============

// @route   GET /api/admin/inventory
// @desc    Get inventory status
router.get('/inventory', async (req, res, next) => {
  try {
    const products = await Product.find({ status: { $ne: 'archived' } })
      .select('name stock lowStockThreshold images sku price')
      .sort('stock')
      .lean();

    const totalValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);
    const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold);
    const outOfStock = products.filter((p) => p.stock === 0);

    res.json({
      success: true,
      data: {
        products,
        summary: {
          totalProducts: products.length,
          totalValue: Math.round(totalValue * 100) / 100,
          lowStockCount: lowStock.length,
          outOfStockCount: outOfStock.length,
        },
        lowStock,
        outOfStock,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/admin/inventory/:productId
// @desc    Update inventory
router.put('/inventory/:productId', async (req, res, next) => {
  try {
    const { quantity, adjustment, reason } = req.body;

    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (quantity !== undefined) {
      product.stock = quantity;
    } else if (adjustment) {
      product.stock = Math.max(0, product.stock + adjustment);
    }

    await product.save();

    res.json({ success: true, data: { product: { id: product._id, name: product.name, stock: product.stock } } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
