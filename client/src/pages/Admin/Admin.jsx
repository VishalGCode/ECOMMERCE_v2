import { useState, useEffect } from 'react';
import { FiDollarSign, FiShoppingBag, FiUsers, FiPackage, FiTrendingUp, FiAlertTriangle, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import { adminAPI } from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import './Admin.css';

const COLORS = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#43e97b', '#4facfe'];

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const { data } = await adminAPI.getDashboard();
      setDashboard(data.data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="admin-page"><div className="container"><div className="loading-screen"><div className="spinner" /><p>Loading dashboard...</p></div></div></div>;
  }

  if (!dashboard) {
    return <div className="admin-page"><div className="container"><div className="empty-state"><h3>Failed to load dashboard</h3><p>Please check your admin credentials and try again.</p></div></div></div>;
  }

  return (
    <div className="admin-page">
      <div className="container">
        {/* Header */}
        <div className="admin-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Welcome back! Here's your store overview.</p>
          </div>
        </div>

        {/* Navigation */}
        <div className="admin-nav">
          {['overview', 'orders', 'products', 'customers'].map(s => (
            <button key={s} className={`admin-nav-btn ${activeSection === s ? 'active' : ''}`} onClick={() => setActiveSection(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {activeSection === 'overview' && (
          <>
            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-icon revenue"><FiDollarSign /></div>
                <div className="stat-card-info">
                  <p className="stat-card-label">Monthly Revenue</p>
                  <h3 className="stat-card-value">${dashboard.revenue?.month?.toFixed(2) || '0.00'}</h3>
                  <span className="stat-card-change positive"><FiArrowUp /> vs last month</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-icon orders"><FiShoppingBag /></div>
                <div className="stat-card-info">
                  <p className="stat-card-label">Orders This Month</p>
                  <h3 className="stat-card-value">{dashboard.orders?.month || 0}</h3>
                  <span className="stat-card-change">{dashboard.orders?.pending || 0} pending</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-icon customers"><FiUsers /></div>
                <div className="stat-card-info">
                  <p className="stat-card-label">Total Customers</p>
                  <h3 className="stat-card-value">{dashboard.customers?.total || 0}</h3>
                  <span className="stat-card-change positive"><FiArrowUp /> {dashboard.customers?.newThisMonth || 0} new</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-icon aov"><FiTrendingUp /></div>
                <div className="stat-card-info">
                  <p className="stat-card-label">Avg Order Value</p>
                  <h3 className="stat-card-value">${dashboard.averageOrderValue?.toFixed(2) || '0.00'}</h3>
                  <span className="stat-card-change">{dashboard.totalProducts || 0} products</span>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
              {/* Sales Trend */}
              <div className="chart-card card">
                <h3 className="chart-title">Sales Trend (30 Days)</h3>
                {dashboard.salesTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dashboard.salesTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="_id" stroke="var(--text-muted)" fontSize={12} tickFormatter={v => v?.split('-').slice(1).join('/')} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                      <Line type="monotone" dataKey="revenue" stroke="#667eea" strokeWidth={3} dot={{ fill: '#667eea', r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="no-chart-data">No sales data available yet</div>
                )}
              </div>

              {/* Revenue by Category */}
              <div className="chart-card card">
                <h3 className="chart-title">Revenue by Category</h3>
                {dashboard.revenueByCategory?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={dashboard.revenueByCategory} dataKey="revenue" nameKey="_id" cx="50%" cy="50%" outerRadius={100} label={({_id, percent}) => `${_id} ${(percent*100).toFixed(0)}%`}>
                        {dashboard.revenueByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="no-chart-data">No category data available yet</div>
                )}
              </div>
            </div>

            {/* Bottom Grid */}
            <div className="bottom-grid">
              {/* Top Products */}
              <div className="card bottom-card">
                <h3 className="chart-title">Top Selling Products</h3>
                <div className="top-list">
                  {dashboard.topProducts?.length > 0 ? dashboard.topProducts.map((p, i) => (
                    <div key={i} className="top-item">
                      <span className="top-rank">#{i + 1}</span>
                      <div className="top-info">
                        <p className="top-name">{p.name}</p>
                        <span>{p.totalSold} sold</span>
                      </div>
                      <span className="top-revenue">${p.totalRevenue?.toFixed(2)}</span>
                    </div>
                  )) : <p className="no-data">No data yet</p>}
                </div>
              </div>

              {/* Low Stock Alerts */}
              <div className="card bottom-card">
                <h3 className="chart-title"><FiAlertTriangle style={{color:'var(--warning)'}}/> Low Stock Alerts</h3>
                <div className="top-list">
                  {dashboard.lowStockProducts?.length > 0 ? dashboard.lowStockProducts.map((p, i) => (
                    <div key={i} className="top-item">
                      <div className="top-info">
                        <p className="top-name">{p.name}</p>
                        <span className={p.stock === 0 ? 'text-error' : 'text-warning'}>
                          {p.stock === 0 ? 'Out of stock' : `${p.stock} remaining`}
                        </span>
                      </div>
                      <span className={`badge ${p.stock === 0 ? 'badge-error' : 'badge-warning'}`}>
                        {p.stock}
                      </span>
                    </div>
                  )) : <p className="no-data">All products are well-stocked!</p>}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="card bottom-card recent-orders-card">
                <h3 className="chart-title">Recent Orders</h3>
                <div className="top-list">
                  {dashboard.recentOrders?.slice(0, 5).map((order, i) => (
                    <div key={i} className="top-item">
                      <div className="top-info">
                        <p className="top-name">{order.orderNumber}</p>
                        <span>{order.user?.name || 'N/A'} · {new Date(order.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <span className="top-revenue">${order.totalPrice?.toFixed(2)}</span>
                        <br />
                        <span className={`badge badge-${order.status === 'delivered' ? 'success' : order.status === 'cancelled' ? 'error' : 'info'}`} style={{fontSize:'10px'}}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeSection !== 'overview' && (
          <div className="admin-placeholder glass">
            <h3>{activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} Management</h3>
            <p>Full CRUD operations available via the API endpoints. This section can be expanded with detailed management views for {activeSection}.</p>
            <p className="text-muted">API endpoints: <code>/api/admin/{activeSection}</code></p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
