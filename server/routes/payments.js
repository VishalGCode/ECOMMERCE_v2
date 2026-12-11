const express = require('express');
const router = express.Router();
const stripe = require('../config/stripe');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');

// @route   POST /api/payments/create-intent
// @desc    Create a Stripe payment intent
router.post('/create-intent', protect, async (req, res, next) => {
  try {
    const { amount, currency = 'usd', orderId } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects cents
      currency,
      metadata: {
        userId: req.user._id.toString(),
        orderId: orderId || '',
      },
      automatic_payment_methods: { enabled: true },
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/payments/webhook
// @desc    Stripe webhook for payment confirmation
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ success: false, message: 'Webhook error' });
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus: 'paid',
          status: 'confirmed',
          stripeChargeId: paymentIntent.latest_charge,
          $push: { statusHistory: { status: 'confirmed', note: 'Payment confirmed via Stripe' } },
        });
      }
      break;
    }
    case 'payment_intent.payment_failed': {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus: 'failed',
          $push: { statusHistory: { status: 'payment_failed', note: paymentIntent.last_payment_error?.message } },
        });
      }
      break;
    }
  }

  res.json({ received: true });
});

// @route   GET /api/payments/:orderId/status
// @desc    Check payment status
router.get('/:orderId/status', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    let stripeStatus = null;
    if (order.stripePaymentIntentId) {
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
        stripeStatus = paymentIntent.status;
      } catch (err) {
        console.error('Stripe status check failed:', err.message);
      }
    }

    res.json({
      success: true,
      data: {
        paymentStatus: order.paymentStatus,
        stripeStatus,
        orderStatus: order.status,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/payments/:orderId/refund
// @desc    Process refund (Admin)
router.post('/:orderId/refund', protect, async (req, res, next) => {
  try {
    const { amount } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (!order.stripePaymentIntentId) {
      return res.status(400).json({ success: false, message: 'No payment to refund' });
    }

    const refund = await stripe.refunds.create({
      payment_intent: order.stripePaymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined, // Partial or full refund
    });

    order.paymentStatus = 'refunded';
    order.status = 'refunded';
    order.refundAmount = amount || order.totalPrice;
    order.refundedAt = new Date();
    order.returnStatus = 'completed';
    order.statusHistory.push({ status: 'refunded', note: `Refund of $${order.refundAmount}` });
    await order.save();

    res.json({ success: true, data: { refundId: refund.id, order } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
