# ShopVerse - MERN E-Commerce Platform

A full-stack, production-ready e-commerce application built with the MERN stack (MongoDB, Express, React, Node.js) featuring MongoDB Stitch integration for real-time data synchronization.

## ✨ Features

### Frontend (React + Vite)
- 🎨 Modern dark-themed UI with glassmorphism design
- 🛍️ Product catalog with grid/list view toggle
- 🔍 Advanced search with filters (price, category, rating)
- 📱 Fully responsive mobile-first design
- 🛒 Shopping cart with localStorage persistence
- ❤️ Wishlist functionality
- 💳 Multi-step checkout with Stripe integration
- 👤 User authentication (signup, login, JWT)
- 📦 Order tracking and history
- ⭐ Product reviews and ratings
- 📊 Admin dashboard with analytics & charts
- 🔔 Toast notifications

### Backend (Node.js + Express)
- 🔐 JWT authentication with refresh tokens
- 📧 Email service (Nodemailer) for verification, orders, shipping
- 💰 Stripe payment processing with webhooks
- 🖼️ Cloudinary image management
- 📡 MongoDB Stitch real-time sync
- 🛡️ Security (helmet, CORS, rate limiting, input validation)
- 📄 PDF invoice generation
- 📊 Admin analytics API (revenue, sales trends, inventory)

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MongoDB (local or Atlas)
- npm or yarn

### Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your credentials
npm run dev
```

### Frontend Setup
```bash
cd client
npm install
npm run dev
```

### Seed Database
```bash
cd server
npm run seed
```

**Default Credentials After Seeding:**
- **Admin:** admin@shopverse.com / admin123
- **User:** john@example.com / password123

## 📁 Project Structure
```
ECOMMERCE/
├── server/
│   ├── config/          # DB, Cloudinary, Stripe config
│   ├── middleware/       # Auth, error handling, validation
│   ├── models/          # Mongoose schemas (User, Product, Order, etc.)
│   ├── routes/          # API routes (auth, products, cart, orders, admin)
│   ├── services/        # Email, Stitch services
│   ├── utils/           # Seeder, helpers
│   └── server.js        # Express app entry point
├── client/
│   ├── src/
│   │   ├── components/  # Reusable UI (Navbar, Footer, ProductCard)
│   │   ├── context/     # React context (Auth, Cart)
│   │   ├── pages/       # Page components
│   │   ├── services/    # API service layer
│   │   └── App.jsx      # Main router
│   └── index.html
└── README.md
```

## 🔌 API Endpoints

| Route | Method | Description |
|-------|--------|-------------|
| `/api/auth/signup` | POST | Register user |
| `/api/auth/login` | POST | Login user |
| `/api/products` | GET | List products (with filters) |
| `/api/products/:id` | GET | Get product details |
| `/api/cart` | GET/POST | Get/Add cart items |
| `/api/orders` | GET/POST | Get orders/Create order |
| `/api/payments/create-intent` | POST | Stripe payment intent |
| `/api/admin/dashboard` | GET | Admin analytics |
| `/api/users/profile` | GET/PUT | Profile management |

## 🛠️ Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Vanilla CSS (custom design system) |
| Charts | Recharts |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcrypt |
| Payments | Stripe |
| Email | Nodemailer |
| Images | Cloudinary |
| Real-time | MongoDB Stitch/Realm |

## 📝 License
MIT
