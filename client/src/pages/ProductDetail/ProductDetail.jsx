import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiShoppingCart, FiHeart, FiMinus, FiPlus, FiStar, FiTruck, FiShield, FiRefreshCw, FiChevronRight } from 'react-icons/fi';
import { productsAPI } from '../../services/api';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/ProductCard/ProductCard';
import './ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', text: '' });

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const [productRes, relatedRes, reviewsRes] = await Promise.all([
        productsAPI.getById(id),
        productsAPI.getRelated(id),
        productsAPI.getReviews(id),
      ]);
      setProduct(productRes.data.data.product);
      setRelatedProducts(relatedRes.data.data.products || []);
      setReviews(reviewsRes.data.data.reviews || []);
    } catch (error) {
      console.error('Failed to load product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    addToCart(product._id, quantity, product);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await productsAPI.addReview(id, reviewForm);
      const res = await productsAPI.getReviews(id);
      setReviews(res.data.data.reviews || []);
      setReviewForm({ rating: 5, title: '', text: '' });
    } catch (error) {
      console.error('Failed to submit review:', error);
    }
  };

  if (loading) {
    return (
      <div className="product-detail-page">
        <div className="container">
          <div className="detail-skeleton">
            <div className="skeleton" style={{ height: '500px', borderRadius: '16px' }} />
            <div>
              <div className="skeleton" style={{ height: '20px', width: '40%', marginBottom: '16px' }} />
              <div className="skeleton" style={{ height: '32px', width: '80%', marginBottom: '16px' }} />
              <div className="skeleton" style={{ height: '16px', width: '60%', marginBottom: '24px' }} />
              <div className="skeleton" style={{ height: '40px', width: '30%', marginBottom: '24px' }} />
              <div className="skeleton" style={{ height: '100px', marginBottom: '24px' }} />
              <div className="skeleton" style={{ height: '48px', width: '50%' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <div className="container">
          <div className="empty-state">
            <h2>Product Not Found</h2>
            <Link to="/products" className="btn btn-primary">Browse Products</Link>
          </div>
        </div>
      </div>
    );
  }

  const images = product.images?.length > 0 ? product.images : [{ url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600' }];
  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : 0;

  return (
    <div className="product-detail-page">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <FiChevronRight />
          <Link to="/products">Products</Link>
          <FiChevronRight />
          <span>{product.name}</span>
        </nav>

        {/* Product Main */}
        <div className="detail-grid">
          {/* Images */}
          <div className="detail-images">
            <div className="main-image-wrapper">
              <img src={images[selectedImage]?.url} alt={product.name} className="main-image" />
              {discount > 0 && <span className="detail-badge">-{discount}% OFF</span>}
            </div>
            {images.length > 1 && (
              <div className="thumbnail-row">
                {images.map((img, i) => (
                  <button key={i} className={`thumbnail ${selectedImage === i ? 'active' : ''}`} onClick={() => setSelectedImage(i)}>
                    <img src={img.url} alt={`View ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="detail-info">
            {product.brand && <span className="detail-brand">{product.brand}</span>}
            <h1 className="detail-title">{product.name}</h1>
            
            <div className="detail-rating">
              <div className="stars">
                {Array.from({ length: 5 }, (_, i) => (
                  <FiStar key={i} className={i < Math.round(product.rating?.average || 0) ? 'star-filled' : 'star-empty'} />
                ))}
              </div>
              <span>{product.rating?.average?.toFixed(1)}</span>
              <span className="rating-divider">|</span>
              <span>{product.rating?.count || 0} reviews</span>
              <span className="rating-divider">|</span>
              <span>{product.soldCount || 0} sold</span>
            </div>

            <div className="detail-pricing">
              <span className="detail-price">${product.price.toFixed(2)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="detail-compare">${product.compareAtPrice.toFixed(2)}</span>
                  <span className="detail-save badge badge-success">Save ${(product.compareAtPrice - product.price).toFixed(2)}</span>
                </>
              )}
            </div>

            <p className="detail-desc">{product.shortDescription || product.description?.substring(0, 200)}</p>

            {/* Stock Status */}
            <div className={`stock-status ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
              <span className="stock-dot" />
              {product.stock > 0 ? (
                <span>{product.stock > 10 ? 'In Stock' : `Only ${product.stock} left`}</span>
              ) : (
                <span>Out of Stock</span>
              )}
            </div>

            {/* Quantity & Actions */}
            {product.stock > 0 && (
              <div className="detail-actions">
                <div className="qty-selector">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))}><FiMinus /></button>
                  <span>{quantity}</span>
                  <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><FiPlus /></button>
                </div>
                <button className="btn btn-primary btn-lg detail-add-to-cart" onClick={handleAddToCart} id="add-to-cart">
                  <FiShoppingCart /> Add to Cart
                </button>
                <button className={`btn btn-secondary btn-icon wishlist-btn ${isInWishlist(product._id) ? 'active' : ''}`} onClick={() => toggleWishlist(product._id)}>
                  <FiHeart />
                </button>
              </div>
            )}

            {/* Guarantees */}
            <div className="detail-guarantees">
              <div className="guarantee"><FiTruck /> Free shipping on orders over $50</div>
              <div className="guarantee"><FiShield /> 2-year warranty included</div>
              <div className="guarantee"><FiRefreshCw /> 30-day return policy</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="detail-tabs">
          <div className="tab-headers">
            {['description', 'specifications', 'reviews'].map(tab => (
              <button key={tab} className={`tab-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'reviews' && ` (${reviews.length})`}
              </button>
            ))}
          </div>

          <div className="tab-content">
            {activeTab === 'description' && (
              <div className="tab-panel animate-fade-in">
                <p>{product.description}</p>
              </div>
            )}
            {activeTab === 'specifications' && (
              <div className="tab-panel animate-fade-in">
                {product.specifications?.length > 0 ? (
                  <table className="spec-table">
                    <tbody>
                      {product.specifications.map((spec, i) => (
                        <tr key={i}>
                          <td className="spec-key">{spec.key}</td>
                          <td className="spec-value">{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-muted">No specifications available</p>
                )}
              </div>
            )}
            {activeTab === 'reviews' && (
              <div className="tab-panel animate-fade-in">
                {/* Review Form */}
                <form onSubmit={submitReview} className="review-form glass">
                  <h4>Write a Review</h4>
                  <div className="review-rating-input">
                    {[1,2,3,4,5].map(s => (
                      <button type="button" key={s} className={`star-btn ${s <= reviewForm.rating ? 'active' : ''}`} onClick={() => setReviewForm(p => ({...p, rating: s}))}>★</button>
                    ))}
                  </div>
                  <input className="form-input" placeholder="Review title" value={reviewForm.title} onChange={e => setReviewForm(p => ({...p, title: e.target.value}))} />
                  <textarea className="form-input review-textarea" placeholder="Write your review..." rows="4" value={reviewForm.text} onChange={e => setReviewForm(p => ({...p, text: e.target.value}))} />
                  <button type="submit" className="btn btn-primary">Submit Review</button>
                </form>

                {/* Reviews List */}
                <div className="reviews-list">
                  {reviews.map(review => (
                    <div key={review._id} className="review-item">
                      <div className="review-header">
                        <div className="review-user">
                          <div className="review-avatar">{review.user?.name?.[0]?.toUpperCase() || 'U'}</div>
                          <div>
                            <p className="review-name">{review.user?.name || 'Anonymous'}</p>
                            <p className="review-date">{new Date(review.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="review-stars">
                          {Array.from({length: 5}, (_, i) => (
                            <span key={i} className={i < review.rating ? 'star-filled' : 'star-empty'}>★</span>
                          ))}
                        </div>
                      </div>
                      {review.title && <h5 className="review-title">{review.title}</h5>}
                      <p className="review-text">{review.text}</p>
                      {review.isVerifiedPurchase && <span className="badge badge-success">Verified Purchase</span>}
                    </div>
                  ))}
                  {reviews.length === 0 && <p className="no-reviews">No reviews yet. Be the first!</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="related-section">
            <h2 className="section-title">You May Also Like</h2>
            <div className="products-grid">
              {relatedProducts.slice(0, 4).map(p => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
