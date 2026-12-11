const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Wishlist = require('../models/Wishlist');
const { protect } = require('../middleware/auth');

// @route   GET /api/cart
// @desc    Get user's cart
router.get('/', protect, async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      select: 'name price images stock status slug',
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    // Check stock warnings
    const warnings = [];
    cart.items.forEach((item) => {
      if (item.product && item.quantity > item.product.stock) {
        warnings.push({
          productId: item.product._id,
          name: item.product.name,
          requested: item.quantity,
          available: item.product.stock,
        });
      }
    });

    res.json({
      success: true,
      data: {
        cart: {
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems: cart.totalItems,
        },
        warnings,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/cart
// @desc    Add item to cart
router.post('/', protect, async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} items available`,
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      existingItem.quantity += quantity;
      existingItem.price = product.price;
    } else {
      cart.items.push({
        product: productId,
        quantity,
        price: product.price,
      });
    }

    await cart.save();
    await cart.populate({
      path: 'items.product',
      select: 'name price images stock status slug',
    });

    res.json({
      success: true,
      data: {
        cart: {
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems: cart.totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/cart/:itemId
// @desc    Update item quantity
router.put('/:itemId', protect, async (req, res, next) => {
  try {
    const { quantity } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    if (quantity <= 0) {
      cart.items.pull(req.params.itemId);
    } else {
      const product = await Product.findById(item.product);
      if (product && quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} items available`,
        });
      }
      item.quantity = quantity;
    }

    await cart.save();
    await cart.populate({
      path: 'items.product',
      select: 'name price images stock status slug',
    });

    res.json({
      success: true,
      data: {
        cart: {
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems: cart.totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/cart/:itemId
// @desc    Remove item from cart
router.delete('/:itemId', protect, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items.pull(req.params.itemId);
    await cart.save();
    await cart.populate({
      path: 'items.product',
      select: 'name price images stock status slug',
    });

    res.json({
      success: true,
      data: {
        cart: {
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems: cart.totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/cart
// @desc    Clear entire cart
router.delete('/', protect, async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    res.json({
      success: true,
      data: { cart: { items: [], totalPrice: 0, totalItems: 0 } },
    });
  } catch (error) {
    next(error);
  }
});

// ============ WISHLIST ============

// @route   GET /api/cart/wishlist
// @desc    Get wishlist items
router.get('/wishlist/items', protect, async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products.product',
      select: 'name price images stock status slug rating',
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    res.json({ success: true, data: { wishlist: wishlist.products } });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/cart/wishlist
// @desc    Add to wishlist
router.post('/wishlist', protect, async (req, res, next) => {
  try {
    const { productId } = req.body;

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({ user: req.user._id, products: [] });
    }

    const exists = wishlist.products.find(
      (p) => p.product.toString() === productId
    );

    if (exists) {
      // Remove from wishlist (toggle)
      wishlist.products = wishlist.products.filter(
        (p) => p.product.toString() !== productId
      );
    } else {
      wishlist.products.push({ product: productId });
    }

    await wishlist.save();
    await wishlist.populate({
      path: 'products.product',
      select: 'name price images stock status slug rating',
    });

    res.json({ success: true, data: { wishlist: wishlist.products } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
