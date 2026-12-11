import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiTruck, FiShield, FiHeadphones, FiRefreshCw, FiStar } from 'react-icons/fi';
import { productsAPI } from '../../services/api';
import ProductCard from '../../components/ProductCard/ProductCard';
import './Home.css';

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          productsAPI.getFeatured(),
          productsAPI.getCategories(),
        ]);
        setFeaturedProducts(productsRes.data.data.products || []);
        setCategories(categoriesRes.data.data.categories || []);
      } catch (error) {
        console.error('Failed to load home data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero" id="hero">
        <div className="hero-bg">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
          <div className="hero-orb hero-orb-3" />
          <div className="hero-grid-pattern" />
        </div>
        <div className="container hero-content">
          <div className="hero-text animate-slide-up">
            <span className="hero-badge">✦ Premium Collection 2026</span>
            <h1 className="hero-title">
              Discover the <span className="gradient-text">Future</span> of Shopping
            </h1>
            <p className="hero-subtitle">
              Curated collections of premium electronics, fashion, and lifestyle products. 
              Experience next-generation e-commerce with real-time updates and lightning-fast delivery.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg" id="hero-shop-btn">
                Shop Now <FiArrowRight />
              </Link>
              <Link to="/products?featured=true" className="btn btn-secondary btn-lg" id="hero-featured-btn">
                View Featured
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <span className="stat-number">10K+</span>
                <span className="stat-label">Products</span>
              </div>
              <div className="hero-stat">
                <span className="stat-number">50K+</span>
                <span className="stat-label">Customers</span>
              </div>
              <div className="hero-stat">
                <span className="stat-number">4.9</span>
                <span className="stat-label">Rating</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-card-stack">
              <div className="hero-floating-card fc-1">
                <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300" alt="Featured Product" />
              </div>
              <div className="hero-floating-card fc-2">
                <img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300" alt="Featured Product" />
              </div>
              <div className="hero-floating-card fc-3">
                <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300" alt="Featured Product" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="trust-section">
        <div className="container">
          <div className="trust-grid">
            <div className="trust-item">
              <div className="trust-icon"><FiTruck /></div>
              <h4>Free Shipping</h4>
              <p>On orders over $50</p>
            </div>
            <div className="trust-item">
              <div className="trust-icon"><FiShield /></div>
              <h4>Secure Payment</h4>
              <p>100% protected</p>
            </div>
            <div className="trust-item">
              <div className="trust-icon"><FiHeadphones /></div>
              <h4>24/7 Support</h4>
              <p>Dedicated help</p>
            </div>
            <div className="trust-item">
              <div className="trust-icon"><FiRefreshCw /></div>
              <h4>Easy Returns</h4>
              <p>30-day policy</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="section categories-section" id="categories">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Shop by <span className="gradient-text">Category</span></h2>
              <p className="section-desc">Browse our curated collections</p>
            </div>
            <div className="categories-grid">
              {categories.map((cat, index) => (
                <Link
                  to={`/products?category=${cat._id}`}
                  className="category-card glass"
                  key={cat._id}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <span className="category-icon">{cat.icon || '📦'}</span>
                  <h3 className="category-name">{cat.name}</h3>
                  <p className="category-count">{cat.productCount || 0} products</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="section featured-section" id="featured-products">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Featured <span className="gradient-text">Products</span></h2>
            <p className="section-desc">Hand-picked premium items just for you</p>
            <Link to="/products?featured=true" className="section-link">
              View All <FiArrowRight />
            </Link>
          </div>
          {loading ? (
            <div className="products-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton" style={{ height: '250px' }} />
                  <div style={{ padding: '16px' }}>
                    <div className="skeleton" style={{ height: '12px', width: '60%', marginBottom: '8px' }} />
                    <div className="skeleton" style={{ height: '16px', width: '90%', marginBottom: '8px' }} />
                    <div className="skeleton" style={{ height: '14px', width: '40%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="products-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card glass">
            <div className="cta-content">
              <h2 className="cta-title">Ready to Experience <span className="gradient-text">ShopVerse</span>?</h2>
              <p className="cta-desc">Join 50,000+ happy customers and discover why ShopVerse is the #1 destination for premium products.</p>
              <Link to="/signup" className="btn btn-primary btn-lg">
                Create Account <FiArrowRight />
              </Link>
            </div>
            <div className="cta-decoration">
              <div className="cta-circle" />
              <div className="cta-circle cta-circle-2" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
