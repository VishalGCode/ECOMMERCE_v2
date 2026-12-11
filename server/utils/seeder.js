const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Category.deleteMany({}),
      Review.deleteMany({}),
    ]);

    console.log('Cleared existing data');

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@shopverse.com',
      password: 'admin123',
      role: 'admin',
      isEmailVerified: true,
      phone: '+1234567890',
    });

    // Create test user
    const testUser = await User.create({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      role: 'user',
      isEmailVerified: true,
      phone: '+1987654321',
      addresses: [
        {
          label: 'Home',
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'US',
          isDefault: true,
        },
      ],
    });

    console.log('✅ Users created');

    // Create categories
    const categories = await Category.create([
      {
        name: 'Electronics',
        description: 'Latest electronic gadgets and devices',
        icon: '📱',
        order: 1,
      },
      {
        name: 'Fashion',
        description: 'Trendy clothing and accessories',
        icon: '👕',
        order: 2,
      },
      {
        name: 'Home & Living',
        description: 'Home decor, furniture, and kitchenware',
        icon: '🏠',
        order: 3,
      },
      {
        name: 'Sports & Outdoors',
        description: 'Sports equipment and outdoor gear',
        icon: '⚽',
        order: 4,
      },
      {
        name: 'Books & Media',
        description: 'Books, music, and entertainment',
        icon: '📚',
        order: 5,
      },
      {
        name: 'Beauty & Health',
        description: 'Skincare, cosmetics, and wellness',
        icon: '💄',
        order: 6,
      },
    ]);

    console.log('✅ Categories created');

    // Create products
    const products = await Product.create([
      {
        name: 'Premium Wireless Headphones',
        description: 'Experience crystal-clear audio with our premium wireless headphones featuring active noise cancellation, 30-hour battery life, and ultra-comfortable memory foam ear cushions. Perfect for music lovers and professionals who demand the best sound quality.',
        shortDescription: 'ANC wireless headphones with 30hr battery',
        price: 299.99,
        compareAtPrice: 399.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', alt: 'Wireless Headphones', isPrimary: true, order: 0 },
          { url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600', alt: 'Headphones Side View', order: 1 },
        ],
        category: categories[0]._id,
        brand: 'AudioPro',
        sku: 'AP-WH-001',
        stock: 150,
        rating: { average: 4.7, count: 234 },
        specifications: [
          { key: 'Driver Size', value: '40mm' },
          { key: 'Battery Life', value: '30 hours' },
          { key: 'Noise Cancellation', value: 'Active (ANC)' },
          { key: 'Connectivity', value: 'Bluetooth 5.2' },
          { key: 'Weight', value: '250g' },
        ],
        tags: ['wireless', 'headphones', 'audio', 'noise-cancelling', 'bluetooth'],
        isFeatured: true,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Ultra-Slim Laptop Pro 15"',
        description: 'The thinnest and most powerful laptop in its class. Featuring a stunning 15.6" 4K OLED display, latest-gen processor, 32GB RAM, and 1TB NVMe SSD. Built for creators, developers, and power users who refuse to compromise.',
        shortDescription: 'Ultra-thin 4K OLED laptop with 32GB RAM',
        price: 1499.99,
        compareAtPrice: 1799.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600', alt: 'Ultra-Slim Laptop', isPrimary: true, order: 0 },
          { url: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=600', alt: 'Laptop Open', order: 1 },
        ],
        category: categories[0]._id,
        brand: 'TechVault',
        sku: 'TV-LP-002',
        stock: 75,
        rating: { average: 4.9, count: 189 },
        specifications: [
          { key: 'Display', value: '15.6" 4K OLED' },
          { key: 'Processor', value: 'Latest Gen i9' },
          { key: 'RAM', value: '32GB DDR5' },
          { key: 'Storage', value: '1TB NVMe SSD' },
          { key: 'Weight', value: '1.6kg' },
        ],
        tags: ['laptop', 'ultrabook', '4k', 'oled', 'productivity'],
        isFeatured: true,
        status: 'published',
      },
      {
        name: 'Smart Watch Series X',
        description: 'Stay connected and track your fitness with the Smart Watch Series X. Features include heart rate monitoring, GPS, sleep tracking, blood oxygen level, and 100+ workout modes. Water-resistant up to 50m with a stunning always-on AMOLED display.',
        shortDescription: 'Advanced fitness smartwatch with AMOLED display',
        price: 349.99,
        compareAtPrice: 449.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600', alt: 'Smart Watch', isPrimary: true, order: 0 },
          { url: 'https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=600', alt: 'Smart Watch on Wrist', order: 1 },
        ],
        category: categories[0]._id,
        brand: 'WristTech',
        sku: 'WT-SW-003',
        stock: 200,
        rating: { average: 4.5, count: 567 },
        specifications: [
          { key: 'Display', value: '1.4" AMOLED' },
          { key: 'Battery', value: '7 days' },
          { key: 'Water Resistant', value: '50m' },
          { key: 'Sensors', value: 'Heart Rate, SpO2, GPS' },
          { key: 'Compatibility', value: 'iOS & Android' },
        ],
        tags: ['smartwatch', 'fitness', 'wearable', 'health'],
        isFeatured: true,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Designer Leather Jacket',
        description: 'Crafted from premium genuine leather, this designer jacket offers both style and durability. Features a classic biker cut with modern tailoring, satin lining, and YKK zippers. A timeless piece for any wardrobe.',
        shortDescription: 'Premium genuine leather biker jacket',
        price: 599.99,
        compareAtPrice: 799.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600', alt: 'Leather Jacket', isPrimary: true, order: 0 },
        ],
        category: categories[1]._id,
        brand: 'UrbanEdge',
        sku: 'UE-LJ-004',
        stock: 45,
        rating: { average: 4.6, count: 123 },
        specifications: [
          { key: 'Material', value: 'Genuine Leather' },
          { key: 'Lining', value: 'Satin' },
          { key: 'Closure', value: 'YKK Zipper' },
          { key: 'Pockets', value: '4 External, 2 Internal' },
        ],
        tags: ['leather', 'jacket', 'fashion', 'designer', 'biker'],
        isFeatured: true,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Minimalist Running Shoes',
        description: 'Engineered for speed and comfort with a featherlight mesh upper, responsive foam midsole, and grippy rubber outsole. Ideal for distance runners and everyday athletes looking for a shoe that performs.',
        shortDescription: 'Lightweight performance running shoes',
        price: 129.99,
        compareAtPrice: 159.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600', alt: 'Running Shoes', isPrimary: true, order: 0 },
          { url: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600', alt: 'Shoes Side View', order: 1 },
        ],
        category: categories[3]._id,
        brand: 'Swift',
        sku: 'SW-RS-005',
        stock: 300,
        rating: { average: 4.4, count: 890 },
        specifications: [
          { key: 'Upper', value: 'Engineered Mesh' },
          { key: 'Midsole', value: 'Response Foam' },
          { key: 'Outsole', value: 'Carbon Rubber' },
          { key: 'Weight', value: '220g' },
          { key: 'Drop', value: '8mm' },
        ],
        tags: ['shoes', 'running', 'athletic', 'lightweight'],
        isFeatured: true,
        status: 'published',
      },
      {
        name: 'Artisan Coffee Maker Pro',
        description: 'Brew café-quality coffee at home with the Artisan Coffee Maker Pro. Features precision temperature control, built-in grinder, 15-bar pressure system, and programmable brew schedules. Makes espresso, americano, cappuccino, and more.',
        shortDescription: 'Professional all-in-one coffee maker',
        price: 449.99,
        compareAtPrice: 549.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600', alt: 'Coffee Maker', isPrimary: true, order: 0 },
        ],
        category: categories[2]._id,
        brand: 'BrewMaster',
        sku: 'BM-CM-006',
        stock: 60,
        rating: { average: 4.8, count: 345 },
        specifications: [
          { key: 'Pressure', value: '15 bar' },
          { key: 'Grinder', value: 'Built-in Burr' },
          { key: 'Water Tank', value: '2.0L' },
          { key: 'Beverages', value: 'Espresso, Cappuccino, Latte, Americano' },
        ],
        tags: ['coffee', 'kitchen', 'appliance', 'espresso'],
        isFeatured: true,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Wireless Gaming Mouse RGB',
        description: 'Dominate the competition with our high-performance wireless gaming mouse. Features a 25K DPI sensor, 70-hour battery life, 6 programmable buttons, and customizable RGB lighting. Ultra-lightweight at just 63g.',
        shortDescription: '25K DPI wireless gaming mouse',
        price: 79.99,
        compareAtPrice: 99.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=600', alt: 'Gaming Mouse', isPrimary: true, order: 0 },
        ],
        category: categories[0]._id,
        brand: 'GameForce',
        sku: 'GF-GM-007',
        stock: 500,
        rating: { average: 4.6, count: 1200 },
        specifications: [
          { key: 'Sensor', value: '25K DPI' },
          { key: 'Battery', value: '70 hours' },
          { key: 'Buttons', value: '6 Programmable' },
          { key: 'Weight', value: '63g' },
          { key: 'Connection', value: 'Wireless 2.4GHz + Bluetooth' },
        ],
        tags: ['gaming', 'mouse', 'wireless', 'rgb', 'esports'],
        isFeatured: false,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Organic Skincare Set',
        description: 'Luxurious 5-piece organic skincare set including cleanser, toner, serum, moisturizer, and eye cream. Made with all-natural, cruelty-free ingredients. Suitable for all skin types.',
        shortDescription: '5-piece organic facial skincare collection',
        price: 189.99,
        compareAtPrice: 249.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600', alt: 'Skincare Set', isPrimary: true, order: 0 },
        ],
        category: categories[5]._id,
        brand: 'PureGlow',
        sku: 'PG-SS-008',
        stock: 120,
        rating: { average: 4.7, count: 456 },
        specifications: [
          { key: 'Pieces', value: '5' },
          { key: 'Ingredients', value: '100% Organic' },
          { key: 'Skin Type', value: 'All Types' },
          { key: 'Cruelty Free', value: 'Yes' },
        ],
        tags: ['skincare', 'organic', 'beauty', 'natural', 'cruelty-free'],
        isFeatured: false,
        status: 'published',
      },
      {
        name: 'Professional DSLR Camera Kit',
        description: 'Full-frame DSLR camera kit with 24.5MP sensor, 4K video recording, dual card slots, and weather-sealed body. Includes 24-70mm f/2.8 lens, camera bag, extra battery, and 128GB memory card.',
        shortDescription: 'Full-frame DSLR with 24-70mm lens kit',
        price: 2499.99,
        compareAtPrice: 2999.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600', alt: 'DSLR Camera', isPrimary: true, order: 0 },
          { url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600', alt: 'Camera Lens', order: 1 },
        ],
        category: categories[0]._id,
        brand: 'OptiFrame',
        sku: 'OF-DC-009',
        stock: 25,
        rating: { average: 4.9, count: 87 },
        specifications: [
          { key: 'Sensor', value: '24.5MP Full-Frame' },
          { key: 'Video', value: '4K 60fps' },
          { key: 'ISO Range', value: '100-51200' },
          { key: 'AF Points', value: '153' },
          { key: 'Included Lens', value: '24-70mm f/2.8' },
        ],
        tags: ['camera', 'dslr', 'photography', 'professional', '4k'],
        isFeatured: true,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Bamboo Desk Organizer Set',
        description: 'Sustainable bamboo desk organizer set with phone holder, pen cup, file sorter, and wireless charging pad. Keep your workspace clean and organized while reducing your environmental footprint.',
        shortDescription: 'Eco-friendly bamboo desk organization set',
        price: 59.99,
        compareAtPrice: 79.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600', alt: 'Desk Organizer', isPrimary: true, order: 0 },
        ],
        category: categories[2]._id,
        brand: 'EcoSpace',
        sku: 'ES-DO-010',
        stock: 200,
        rating: { average: 4.3, count: 234 },
        specifications: [
          { key: 'Material', value: 'Sustainable Bamboo' },
          { key: 'Pieces', value: '4' },
          { key: 'Charging', value: 'Wireless Qi' },
          { key: 'Dimensions', value: '12" x 8" x 6"' },
        ],
        tags: ['desk', 'organizer', 'bamboo', 'eco-friendly', 'office'],
        isFeatured: false,
        isOnSale: true,
        status: 'published',
      },
      {
        name: 'Bluetooth Portable Speaker',
        description: 'Take the party anywhere with this rugged, waterproof Bluetooth speaker. With 360° sound, 20-hour battery, and IP67 waterproof rating. Pair two together for stereo sound.',
        shortDescription: 'Waterproof 360° Bluetooth speaker',
        price: 89.99,
        compareAtPrice: 119.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600', alt: 'Bluetooth Speaker', isPrimary: true, order: 0 },
        ],
        category: categories[0]._id,
        brand: 'SoundWave',
        sku: 'SW-BS-011',
        stock: 350,
        rating: { average: 4.5, count: 678 },
        specifications: [
          { key: 'Output', value: '30W' },
          { key: 'Battery', value: '20 hours' },
          { key: 'Waterproof', value: 'IP67' },
          { key: 'Bluetooth', value: '5.3' },
        ],
        tags: ['speaker', 'bluetooth', 'portable', 'waterproof', 'audio'],
        isFeatured: false,
        status: 'published',
      },
      {
        name: 'Yoga Mat Premium',
        description: 'Non-slip eco-friendly yoga mat with alignment guide lines. Made from natural rubber with a microfiber surface. 6mm thick for cushion and support. Comes with a carrying strap.',
        shortDescription: 'Eco-friendly non-slip yoga mat with alignment guides',
        price: 69.99,
        compareAtPrice: 89.99,
        images: [
          { url: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600', alt: 'Yoga Mat', isPrimary: true, order: 0 },
        ],
        category: categories[3]._id,
        brand: 'ZenFit',
        sku: 'ZF-YM-012',
        stock: 180,
        rating: { average: 4.6, count: 345 },
        specifications: [
          { key: 'Material', value: 'Natural Rubber + Microfiber' },
          { key: 'Thickness', value: '6mm' },
          { key: 'Dimensions', value: '72" x 26"' },
          { key: 'Eco-Friendly', value: 'Yes' },
        ],
        tags: ['yoga', 'fitness', 'mat', 'eco-friendly', 'exercise'],
        isFeatured: false,
        status: 'published',
      },
    ]);

    console.log('✅ Products created');

    // Create some reviews
    const reviews = await Review.create([
      {
        product: products[0]._id,
        user: testUser._id,
        rating: 5,
        title: 'Best headphones ever!',
        text: 'Amazing sound quality and the noise cancellation is top-notch. Battery lasts forever. Very comfortable for long listening sessions.',
        isVerifiedPurchase: true,
      },
      {
        product: products[1]._id,
        user: testUser._id,
        rating: 5,
        title: 'Incredible laptop',
        text: 'The display is absolutely stunning and the performance is unmatched. Everything from web browsing to video editing is buttery smooth.',
        isVerifiedPurchase: true,
      },
      {
        product: products[4]._id,
        user: testUser._id,
        rating: 4,
        title: 'Great running shoes',
        text: 'Very lightweight and comfortable. Good cushioning for long runs. Took a few days to break in but now they feel perfect.',
        isVerifiedPurchase: true,
      },
    ]);

    console.log('✅ Reviews created');

    console.log(`
  ╔═══════════════════════════════════════════╗
  ║     ✅ Database Seeded Successfully!      ║
  ║     ────────────────────────────          ║
  ║     Admin:  admin@shopverse.com           ║
  ║     Pass:   admin123                      ║
  ║     ────────────────────────────          ║
  ║     User:   john@example.com              ║
  ║     Pass:   password123                   ║
  ║     ────────────────────────────          ║
  ║     Products: ${products.length}                          ║
  ║     Categories: ${categories.length}                        ║
  ║     Reviews: ${reviews.length}                           ║
  ╚═══════════════════════════════════════════╝
    `);

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();
