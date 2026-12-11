const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');
const { productValidation } = require('../middleware/validation');

// @route   GET /api/products
// @desc    Get all products with filtering, sorting, pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      sort = '-createdAt',
      category,
      minPrice,
      maxPrice,
      rating,
      inStock,
      featured,
      search,
      brand,
      status = 'published',
    } = req.query;

    const filter = { status };

    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (featured === 'true') filter.isFeatured = true;
    if (inStock === 'true') filter.stock = { $gt: 0 };

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (rating) {
      filter['rating.average'] = { $gte: Number(rating) };
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalProducts: total,
          hasMore: skip + products.length < total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/search
// @desc    Advanced search
router.get('/search', async (req, res, next) => {
  try {
    const { query, category, minPrice, maxPrice, sort = 'relevance', page = 1, limit = 12 } = req.query;

    const filter = { status: 'published' };

    if (query) {
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query, 'i')] } },
        { brand: { $regex: query, $options: 'i' } },
      ];
    }

    if (category) filter.category = category;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    let sortOption = {};
    switch (sort) {
      case 'price-low': sortOption = { price: 1 }; break;
      case 'price-high': sortOption = { price: -1 }; break;
      case 'rating': sortOption = { 'rating.average': -1 }; break;
      case 'newest': sortOption = { createdAt: -1 }; break;
      case 'popular': sortOption = { soldCount: -1 }; break;
      default: sortOption = { createdAt: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalProducts: total,
          hasMore: skip + products.length < total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/featured
// @desc    Get featured products
router.get('/featured', async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true, status: 'published' })
      .populate('category', 'name slug')
      .sort('-createdAt')
      .limit(8)
      .lean();

    res.json({ success: true, data: { products } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/:id
// @desc    Get single product
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate({
        path: 'reviews',
        populate: { path: 'user', select: 'name avatar' },
        options: { sort: { createdAt: -1 }, limit: 10 },
      });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Increment views
    product.views += 1;
    await product.save();

    res.json({ success: true, data: { product } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/:id/related
// @desc    Get related products
router.get('/:id/related', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const relatedProducts = await Product.find({
      _id: { $ne: product._id },
      status: 'published',
      $or: [{ category: product.category }, { tags: { $in: product.tags } }],
    })
      .populate('category', 'name slug')
      .sort({ 'rating.average': -1 })
      .limit(6)
      .lean();

    res.json({ success: true, data: { products: relatedProducts } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/:id/reviews
// @desc    Get product reviews
router.get('/:id/reviews', async (req, res, next) => {
  try {
    const { page = 1, limit = 10, sort = '-createdAt' } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [reviews, total] = await Promise.all([
      Review.find({ product: req.params.id, isApproved: true })
        .populate('user', 'name avatar')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments({ product: req.params.id, isApproved: true }),
    ]);

    res.json({
      success: true,
      data: {
        reviews,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalReviews: total,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/products/:id/reviews
// @desc    Add a review
router.post('/:id/reviews', protect, async (req, res, next) => {
  try {
    const { rating, title, text } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const existingReview = await Review.findOne({ product: req.params.id, user: req.user._id });
    if (existingReview) {
      return res.status(400).json({ success: false, message: 'You already reviewed this product' });
    }

    const review = await Review.create({
      product: req.params.id,
      user: req.user._id,
      rating,
      title,
      text,
    });

    await review.populate('user', 'name avatar');

    res.status(201).json({ success: true, data: { review } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/categories
// @desc    Get all categories
router.get('/categories/all', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate('subcategories')
      .sort('order')
      .lean();

    res.json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
});

// ============ ADMIN ROUTES ============

// @route   POST /api/products (Admin)
// @desc    Create new product
router.post('/', protect, adminOnly, productValidation, async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    await product.populate('category', 'name slug');

    res.status(201).json({ success: true, data: { product } });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/products/:id (Admin)
// @desc    Update product
router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, data: { product } });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/products/:id (Admin)
// @desc    Soft delete product
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { status: 'archived' },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product archived successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
