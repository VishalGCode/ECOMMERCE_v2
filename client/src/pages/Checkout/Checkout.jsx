import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCheck, FiPackage, FiCreditCard, FiMapPin } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { ordersAPI, paymentsAPI } from '../../services/api';
import toast from 'react-hot-toast';
import './Checkout.css';

const STEPS = ['Shipping', 'Payment', 'Confirmation'];
const SHIPPING_METHODS = [
  { id: 'standard', label: 'Standard Shipping', cost: 5.99, time: '5-7 business days' },
  { id: 'express', label: 'Express Shipping', cost: 14.99, time: '2-3 business days' },
  { id: 'overnight', label: 'Overnight Shipping', cost: 29.99, time: '1 business day' },
];

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [orderComplete, setOrderComplete] = useState(null);

  const [shipping, setShipping] = useState({
    street: user?.addresses?.[0]?.street || '',
    city: user?.addresses?.[0]?.city || '',
    state: user?.addresses?.[0]?.state || '',
    zipCode: user?.addresses?.[0]?.zipCode || '',
    country: user?.addresses?.[0]?.country || 'US',
    phone: user?.phone || '',
  });

  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('card');

  const shippingCost = SHIPPING_METHODS.find(m => m.id === shippingMethod)?.cost || 5.99;
  const tax = Math.round(totalPrice * 0.08 * 100) / 100;
  const orderTotal = Math.round((totalPrice + shippingCost + tax) * 100) / 100;

  const handlePlaceOrder = async () => {
    setLoading(true);
    try {
      // Create payment intent
      let paymentIntentId = null;
      try {
        const paymentRes = await paymentsAPI.createIntent(orderTotal);
        paymentIntentId = paymentRes.data.data.paymentIntentId;
      } catch {
        // Continue without actual Stripe payment in demo mode
      }

      // Create order
      const { data } = await ordersAPI.create({
        shippingAddress: shipping,
        shippingMethod,
        paymentIntentId,
      });

      setOrderComplete(data.data.order);
      setStep(2);
      toast.success('Order placed successfully! 🎉');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0 && !orderComplete) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <h1 className="page-title">Checkout</h1>

        {/* Steps */}
        <div className="checkout-steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`step ${i <= step ? 'active' : ''} ${i < step ? 'completed' : ''}`}>
              <div className="step-circle">
                {i < step ? <FiCheck /> : i + 1}
              </div>
              <span className="step-label">{s}</span>
              {i < STEPS.length - 1 && <div className="step-line" />}
            </div>
          ))}
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            {/* Step 1: Shipping */}
            {step === 0 && (
              <div className="checkout-section animate-fade-in">
                <h2><FiMapPin /> Shipping Information</h2>
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label className="form-label">Street Address</label>
                    <input className="form-input" value={shipping.street} onChange={e => setShipping({...shipping, street: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input" value={shipping.city} onChange={e => setShipping({...shipping, city: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input" value={shipping.state} onChange={e => setShipping({...shipping, state: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ZIP Code</label>
                    <input className="form-input" value={shipping.zipCode} onChange={e => setShipping({...shipping, zipCode: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Country</label>
                    <input className="form-input" value={shipping.country} onChange={e => setShipping({...shipping, country: e.target.value})} required />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={shipping.phone} onChange={e => setShipping({...shipping, phone: e.target.value})} />
                  </div>
                </div>

                <h3 style={{ marginTop: '24px', marginBottom: '16px' }}>Shipping Method</h3>
                <div className="shipping-methods">
                  {SHIPPING_METHODS.map(method => (
                    <label key={method.id} className={`shipping-option ${shippingMethod === method.id ? 'active' : ''}`}>
                      <input type="radio" name="shipping" value={method.id} checked={shippingMethod === method.id} onChange={() => setShippingMethod(method.id)} />
                      <div>
                        <p className="method-name">{method.label}</p>
                        <p className="method-time">{method.time}</p>
                      </div>
                      <span className="method-cost">${method.cost.toFixed(2)}</span>
                    </label>
                  ))}
                </div>

                <button className="btn btn-primary btn-lg" onClick={() => setStep(1)} disabled={!shipping.street || !shipping.city || !shipping.state || !shipping.zipCode}>
                  Continue to Payment
                </button>
              </div>
            )}

            {/* Step 2: Payment */}
            {step === 1 && (
              <div className="checkout-section animate-fade-in">
                <h2><FiCreditCard /> Payment</h2>
                <div className="payment-notice glass">
                  <p>💡 <strong>Demo Mode:</strong> This is a demonstration. No actual payment will be processed.</p>
                  <p>In production, Stripe Elements would be integrated here for secure card input.</p>
                </div>
                <div className="payment-summary">
                  <h3>Order Items</h3>
                  {items.map(item => (
                    <div key={item._id} className="payment-item">
                      <span>{item.product?.name || 'Product'} × {item.quantity}</span>
                      <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="checkout-btns">
                  <button className="btn btn-secondary" onClick={() => setStep(0)}>← Back</button>
                  <button className="btn btn-primary btn-lg" onClick={handlePlaceOrder} disabled={loading}>
                    {loading ? <div className="spinner" style={{width:20,height:20,borderWidth:2}}/> : `Place Order — $${orderTotal.toFixed(2)}`}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 2 && orderComplete && (
              <div className="checkout-section confirmation animate-fade-in">
                <div className="confirm-icon">✅</div>
                <h2>Order Placed Successfully!</h2>
                <p className="confirm-order-id">Order #{orderComplete.orderNumber}</p>
                <p className="confirm-msg">Thank you for your purchase! You'll receive a confirmation email shortly.</p>
                <div className="confirm-actions">
                  <button className="btn btn-primary" onClick={() => navigate(`/orders`)}>
                    <FiPackage /> View My Orders
                  </button>
                  <button className="btn btn-secondary" onClick={() => navigate('/products')}>
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          {step < 2 && (
            <div className="checkout-sidebar glass">
              <h3>Order Summary</h3>
              <div className="summary-items">
                {items.map(item => (
                  <div key={item._id} className="summary-item">
                    <img src={item.product?.images?.[0]?.url || 'https://via.placeholder.com/60'} alt="" />
                    <div>
                      <p>{item.product?.name}</p>
                      <span>Qty: {item.quantity}</span>
                    </div>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="summary-divider" />
              <div className="summary-row"><span>Subtotal</span><span>${totalPrice.toFixed(2)}</span></div>
              <div className="summary-row"><span>Shipping</span><span>${shippingCost.toFixed(2)}</span></div>
              <div className="summary-row"><span>Tax</span><span>${tax.toFixed(2)}</span></div>
              <div className="summary-divider" />
              <div className="summary-row summary-total"><span>Total</span><span>${orderTotal.toFixed(2)}</span></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
