import { Link } from 'react-router-dom';
import { FiMinus, FiPlus, FiTrash2, FiShoppingBag, FiArrowRight } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './Cart.css';

const Cart = () => {
  const { items, totalPrice, totalItems, updateQuantity, removeFromCart, clearCart } = useCart();
  const { isAuthenticated } = useAuth();

  const shipping = totalPrice > 50 ? 0 : 5.99;
  const tax = Math.round(totalPrice * 0.08 * 100) / 100;
  const orderTotal = Math.round((totalPrice + shipping + tax) * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-cart animate-fade-in">
            <span className="empty-cart-icon">🛒</span>
            <h2>Your Cart is Empty</h2>
            <p>Looks like you haven't added anything to your cart yet.</p>
            <Link to="/products" className="btn btn-primary btn-lg">
              <FiShoppingBag /> Start Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-header">
          <h1 className="page-title">Shopping Cart</h1>
          <p className="page-subtitle">{totalItems} item{totalItems !== 1 ? 's' : ''}</p>
        </div>

        <div className="cart-layout">
          {/* Cart Items */}
          <div className="cart-items">
            {items.map((item) => {
              const product = item.product || {};
              const imgUrl = product.images?.[0]?.url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200';
              return (
                <div key={item._id} className="cart-item card animate-fade-in">
                  <Link to={`/products/${product._id}`} className="cart-item-image">
                    <img src={imgUrl} alt={product.name || 'Product'} />
                  </Link>
                  <div className="cart-item-info">
                    <Link to={`/products/${product._id}`}>
                      <h3 className="cart-item-name">{product.name || 'Product'}</h3>
                    </Link>
                    {product.stock !== undefined && product.stock < 10 && (
                      <span className="cart-item-stock badge badge-warning">Only {product.stock} left</span>
                    )}
                  </div>
                  <div className="cart-item-qty">
                    <button onClick={() => updateQuantity(item._id, item.quantity - 1)}><FiMinus /></button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item._id, item.quantity + 1)}><FiPlus /></button>
                  </div>
                  <div className="cart-item-price">
                    <span className="item-total">${(item.price * item.quantity).toFixed(2)}</span>
                    {item.quantity > 1 && <span className="item-unit">${item.price.toFixed(2)} each</span>}
                  </div>
                  <button className="cart-item-remove" onClick={() => removeFromCart(item._id)}>
                    <FiTrash2 />
                  </button>
                </div>
              );
            })}
            <div className="cart-actions-row">
              <Link to="/products" className="btn btn-ghost">← Continue Shopping</Link>
              <button className="btn btn-secondary btn-sm" onClick={clearCart}>Clear Cart</button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="cart-summary glass">
            <h3 className="summary-title">Order Summary</h3>
            <div className="summary-row">
              <span>Subtotal ({totalItems} items)</span>
              <span>${totalPrice.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>{shipping === 0 ? <span className="free-shipping">FREE</span> : `$${shipping.toFixed(2)}`}</span>
            </div>
            <div className="summary-row">
              <span>Tax (8%)</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            {shipping === 0 && (
              <div className="free-shipping-banner badge badge-success">
                🎉 You qualify for free shipping!
              </div>
            )}
            <div className="summary-divider" />
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>${orderTotal.toFixed(2)}</span>
            </div>
            {isAuthenticated ? (
              <Link to="/checkout" className="btn btn-primary btn-lg checkout-btn">
                Proceed to Checkout <FiArrowRight />
              </Link>
            ) : (
              <Link to="/login?redirect=/checkout" className="btn btn-primary btn-lg checkout-btn">
                Sign In to Checkout <FiArrowRight />
              </Link>
            )}
            <div className="secure-checkout">
              <span>🔒 Secure checkout powered by Stripe</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
