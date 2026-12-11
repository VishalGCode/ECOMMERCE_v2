import { Link } from 'react-router-dom';
import { FiShoppingCart, FiHeart, FiStar, FiEye } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './ProductCard.css';

const ProductCard = ({ product, viewMode = 'grid' }) => {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { isAuthenticated } = useAuth();

  const primaryImage = product.images?.find(img => img.isPrimary)?.url
    || product.images?.[0]?.url
    || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400';

  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <FiStar key={i} className={i < Math.round(rating) ? 'star-filled' : 'star-empty'} />
    ));
  };

  if (viewMode === 'list') {
    return (
      <div className="product-card-list card" id={`product-${product._id}`}>
        <Link to={`/products/${product._id}`} className="product-list-image">
          <img src={primaryImage} alt={product.name} loading="lazy" />
          {discount > 0 && <span className="product-badge-sale">-{discount}%</span>}
        </Link>
        <div className="product-list-info">
          <div className="product-list-top">
            <Link to={`/products/${product._id}`}>
              <h3 className="product-name">{product.name}</h3>
            </Link>
            <p className="product-short-desc">{product.shortDescription || product.description?.substring(0, 120)}...</p>
            <div className="product-rating">
              <div className="stars">{renderStars(product.rating?.average || 0)}</div>
              <span className="rating-count">({product.rating?.count || 0})</span>
            </div>
            {product.brand && <span className="product-brand">{product.brand}</span>}
          </div>
          <div className="product-list-bottom">
            <div className="product-pricing">
              <span className="product-price">${product.price.toFixed(2)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="product-compare-price">${product.compareAtPrice.toFixed(2)}</span>
              )}
            </div>
            <div className="product-list-actions">
              <button className="btn btn-primary btn-sm" onClick={() => addToCart(product._id, 1, product)} disabled={product.stock === 0}>
                <FiShoppingCart /> {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="product-card card" id={`product-${product._id}`}>
      <div className="product-image-wrapper">
        <Link to={`/products/${product._id}`}>
          <img src={primaryImage} alt={product.name} className="product-image" loading="lazy" />
        </Link>
        {discount > 0 && <span className="product-badge-sale">-{discount}%</span>}
        {product.stock === 0 && <span className="product-badge-oos">Out of Stock</span>}
        {product.isFeatured && product.stock > 0 && discount === 0 && <span className="product-badge-featured">Featured</span>}

        <div className="product-actions-overlay">
          <button
            className={`action-btn ${isInWishlist(product._id) ? 'active' : ''}`}
            onClick={() => toggleWishlist(product._id)}
            title="Add to Wishlist"
          >
            <FiHeart />
          </button>
          <Link to={`/products/${product._id}`} className="action-btn" title="View Details">
            <FiEye />
          </Link>
          <button
            className="action-btn cart-btn"
            onClick={() => addToCart(product._id, 1, product)}
            disabled={product.stock === 0}
            title="Add to Cart"
          >
            <FiShoppingCart />
          </button>
        </div>
      </div>

      <div className="product-info">
        {product.brand && <span className="product-brand">{product.brand}</span>}
        <Link to={`/products/${product._id}`}>
          <h3 className="product-name">{product.name}</h3>
        </Link>
        <div className="product-rating">
          <div className="stars">{renderStars(product.rating?.average || 0)}</div>
          <span className="rating-count">({product.rating?.count || 0})</span>
        </div>
        <div className="product-pricing">
          <span className="product-price">${product.price.toFixed(2)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="product-compare-price">${product.compareAtPrice.toFixed(2)}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
