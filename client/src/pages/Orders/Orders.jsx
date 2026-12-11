import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPackage, FiEye, FiDownload, FiX } from 'react-icons/fi';
import { ordersAPI } from '../../services/api';
import './Orders.css';

const statusColors = {
  pending: 'warning', confirmed: 'info', processing: 'info',
  shipped: 'primary', delivered: 'success', cancelled: 'error', refunded: 'error',
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => { fetchOrders(); }, [filter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter) params.status = filter;
      const { data } = await ordersAPI.getAll(params);
      setOrders(data.data.orders || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadInvoice = async (orderId) => {
    try {
      const response = await ordersAPI.getInvoice(orderId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${orderId}.pdf`;
      link.click();
    } catch (error) {
      console.error('Failed to download invoice:', error);
    }
  };

  return (
    <div className="orders-page">
      <div className="container">
        <div className="orders-header">
          <h1 className="page-title"><FiPackage /> My Orders</h1>
          <div className="order-filters">
            {['', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(s => (
              <button key={s} className={`filter-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
                {s || 'All'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-screen"><div className="spinner" /></div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📦</span>
            <h3>No orders found</h3>
            <p>Start shopping to see your orders here</p>
            <Link to="/products" className="btn btn-primary">Shop Now</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map(order => (
              <div key={order._id} className="order-card card animate-fade-in">
                <div className="order-card-header">
                  <div>
                    <span className="order-number">{order.orderNumber}</span>
                    <span className="order-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>
                  <span className={`badge badge-${statusColors[order.status] || 'info'}`}>
                    {order.status}
                  </span>
                </div>
                <div className="order-items-preview">
                  {order.items?.slice(0, 3).map((item, i) => (
                    <div key={i} className="order-preview-item">
                      <img src={item.image || 'https://via.placeholder.com/48'} alt={item.name} />
                      <div>
                        <p>{item.name}</p>
                        <span>Qty: {item.quantity} × ${item.price?.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                  {order.items?.length > 3 && <p className="more-items">+{order.items.length - 3} more items</p>}
                </div>
                <div className="order-card-footer">
                  <span className="order-total">Total: <strong>${order.totalPrice?.toFixed(2)}</strong></span>
                  <div className="order-actions">
                    <Link to={`/orders/${order._id}`} className="btn btn-secondary btn-sm"><FiEye /> Details</Link>
                    <button className="btn btn-ghost btn-sm" onClick={() => downloadInvoice(order._id)}><FiDownload /> Invoice</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
