const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');
const emailService = require('../services/emailService');
const stitchService = require('../services/stitchService');
const PDFDocument = require('pdfkit');

// Shipping rates
const SHIPPING_RATES = {
  standard: { cost: 5.99, days: '5-7 business days' },
  express: { cost: 14.99, days: '2-3 business days' },
  overnight: { cost: 29.99, days: '1 business day' },
};

const TAX_RATE = 0.08; // 8%

// @route   POST /api/orders
// @desc    Create new order
router.post('/', protect, async (req, res, next) => {
  try {
    const { shippingAddress, billingAddress, shippingMethod = 'standard', paymentIntentId } = req.body;

    // Get cart
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    // Validate stock
    for (const item of cart.items) {
      if (!item.product || item.product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `${item.product?.name || 'Product'} is out of stock or insufficient quantity`,
        });
      }
    }

    // Calculate totals
    const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shippingCost = SHIPPING_RATES[shippingMethod]?.cost || SHIPPING_RATES.standard.cost;
    const taxAmount = Math.round(subtotal * TAX_RATE * 100) / 100;
    const totalPrice = Math.round((subtotal + shippingCost + taxAmount) * 100) / 100;

    // Create order
    const order = await Order.create({
      user: req.user._id,
      items: cart.items.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        image: item.product.images?.[0]?.url || '',
        price: item.price,
        quantity: item.quantity,
      })),
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      subtotal,
      shippingCost,
      taxAmount,
      totalPrice,
      shippingMethod,
      stripePaymentIntentId: paymentIntentId,
      paymentStatus: paymentIntentId ? 'paid' : 'pending',
      status: paymentIntentId ? 'confirmed' : 'pending',
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
    });

    // Update product stock
    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity, soldCount: item.quantity },
      });
    }

    // Clear cart
    cart.items = [];
    await cart.save();

    // Send order confirmation email
    const user = await User.findById(req.user._id);
    try {
      await emailService.sendOrderConfirmation(user, order);
    } catch (err) {
      console.error('Order confirmation email failed:', err);
    }

    // Notify via Stitch
    await stitchService.notifyOrderStatusChange(order._id, order.status);

    res.status(201).json({ success: true, data: { order } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders
// @desc    Get user's orders
router.get('/', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalOrders: total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/:id
// @desc    Get order details
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id })
      .populate('items.product', 'name images slug');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, data: { order } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/orders/:id/cancel
// @desc    Cancel order
router.put('/:id/cancel', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled at this stage' });
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelReason = req.body.reason || 'Cancelled by customer';
    order.statusHistory.push({ status: 'cancelled', note: order.cancelReason });

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      });
    }

    await order.save();
    await stitchService.notifyOrderStatusChange(order._id, 'cancelled');

    res.json({ success: true, data: { order } });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/orders/:id/return
// @desc    Request return
router.post('/:id/return', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'Only delivered orders can be returned' });
    }

    order.returnRequested = true;
    order.returnReason = req.body.reason;
    order.returnStatus = 'requested';
    order.statusHistory.push({ status: 'return_requested', note: req.body.reason });
    await order.save();

    res.json({ success: true, data: { order }, message: 'Return request submitted' });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/:id/invoice
// @desc    Generate invoice PDF
router.get('/:id/invoice', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.orderNumber}.pdf`);

    doc.pipe(res);

    // Header
    doc.fontSize(24).fillColor('#667eea').text('ShopVerse', 50, 50);
    doc.fontSize(10).fillColor('#666').text('Premium E-Commerce', 50, 80);

    // Invoice details
    doc.fontSize(18).fillColor('#333').text('INVOICE', 400, 50, { align: 'right' });
    doc.fontSize(10).fillColor('#666')
      .text(`Order: ${order.orderNumber}`, 400, 75, { align: 'right' })
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 90, { align: 'right' });

    // Line
    doc.moveTo(50, 120).lineTo(550, 120).strokeColor('#ddd').stroke();

    // Shipping address
    doc.fontSize(12).fillColor('#333').text('Ship To:', 50, 140);
    doc.fontSize(10).fillColor('#666')
      .text(order.shippingAddress.street, 50, 158)
      .text(`${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}`, 50, 173)
      .text(order.shippingAddress.country, 50, 188);

    // Table header
    const tableTop = 230;
    doc.fontSize(10).fillColor('#333');
    doc.text('Item', 50, tableTop).text('Qty', 350, tableTop).text('Price', 420, tableTop).text('Total', 490, tableTop);
    doc.moveTo(50, tableTop + 18).lineTo(550, tableTop + 18).strokeColor('#ddd').stroke();

    // Items
    let yPos = tableTop + 30;
    order.items.forEach((item) => {
      doc.fontSize(10).fillColor('#444')
        .text(item.name, 50, yPos, { width: 280 })
        .text(item.quantity.toString(), 350, yPos)
        .text(`$${item.price.toFixed(2)}`, 420, yPos)
        .text(`$${(item.price * item.quantity).toFixed(2)}`, 490, yPos);
      yPos += 25;
    });

    // Totals
    yPos += 10;
    doc.moveTo(350, yPos).lineTo(550, yPos).strokeColor('#ddd').stroke();
    yPos += 15;
    doc.text('Subtotal:', 350, yPos).text(`$${order.subtotal.toFixed(2)}`, 490, yPos);
    yPos += 18;
    doc.text('Shipping:', 350, yPos).text(`$${order.shippingCost.toFixed(2)}`, 490, yPos);
    yPos += 18;
    doc.text('Tax:', 350, yPos).text(`$${order.taxAmount.toFixed(2)}`, 490, yPos);
    yPos += 25;
    doc.fontSize(14).fillColor('#667eea').text('Total:', 350, yPos).text(`$${order.totalPrice.toFixed(2)}`, 490, yPos);

    // Footer
    doc.fontSize(8).fillColor('#999').text('Thank you for shopping with ShopVerse!', 50, 700, { align: 'center' });

    doc.end();
  } catch (error) {
    next(error);
  }
});

// ============ ADMIN ORDER ROUTES ============

// @route   GET /api/orders/admin/all
// @desc    Get all orders (Admin)
router.get('/admin/all', protect, adminOnly, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, search, startDate, endDate } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
      ];
    }
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalOrders: total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/orders/admin/:id/status
// @desc    Update order status (Admin)
router.put('/admin/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const { status, trackingNumber, carrier, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (carrier) order.carrier = carrier;
    if (status === 'delivered') order.deliveredAt = new Date();
    if (status === 'shipped') {
      order.estimatedDelivery = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    order.statusHistory.push({ status, note: note || `Status updated to ${status}` });
    await order.save();

    // Send email notifications based on status
    const user = await User.findById(order.user);
    if (user) {
      if (status === 'shipped') {
        await emailService.sendShippingNotification(user, order);
      }
    }

    await stitchService.notifyOrderStatusChange(order._id, status);

    res.json({ success: true, data: { order } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
