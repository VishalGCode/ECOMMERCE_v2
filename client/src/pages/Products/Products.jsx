import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiGrid, FiList, FiFilter, FiX, FiChevronDown } from 'react-icons/fi';
import { productsAPI } from '../../services/api';
import ProductCard from '../../components/ProductCard/ProductCard';
import './Products.css';

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({});

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'newest',
    rating: searchParams.get('rating') || '',
    inStock: searchParams.get('inStock') || '',
    page: 1,
  });

  useEffect(() => {
    productsAPI.getCategories().then(res => {
      setCategories(res.data.data.categories || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [filters]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.query = filters.search;
      if (filters.category) params.category = filters.category;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.rating) params.rating = filters.rating;
      if (filters.inStock) params.inStock = filters.inStock;
      params.page = filters.page;
      params.limit = 12;

      switch (filters.sort) {
        case 'price-low': params.sort = 'price'; break;
        case 'price-high': params.sort = '-price'; break;
        case 'rating': params.sort = '-rating.average'; break;
        case 'popular': params.sort = '-soldCount'; break;
        default: params.sort = '-createdAt';
      }

      const res = filters.search
        ? await productsAPI.search({ ...params, sort: filters.sort })
        : await productsAPI.getAll(params);

      setProducts(res.data.data.products || []);
      setPagination(res.data.data.pagination || {});
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };

  const clearFilters = () => {
    setFilters({
      search: '', category: '', minPrice: '', maxPrice: '',
      sort: 'newest', rating: '', inStock: '', page: 1,
    });
    setSearchParams({});
  };

  const activeFilterCount = [filters.category, filters.minPrice, filters.maxPrice, filters.rating, filters.inStock].filter(Boolean).length;

  return (
    <div className="products-page">
      <div className="container">
        {/* Header */}
        <div className="products-header">
          <div>
            <h1 className="page-title">
              {filters.search ? `Results for "${filters.search}"` : 'All Products'}
            </h1>
            <p className="page-subtitle">{pagination.totalProducts || 0} products found</p>
          </div>
          <div className="products-controls">
            <button className={`filter-toggle-btn btn btn-secondary btn-sm ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
              <FiFilter /> Filters {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>
            <select className="sort-select form-select" value={filters.sort} onChange={e => updateFilter('sort', e.target.value)}>
              <option value="newest">Newest</option>
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="price-low">Price: Low → High</option>
              <option value="price-high">Price: High → Low</option>
            </select>
            <div className="view-toggles">
              <button className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}><FiGrid /></button>
              <button className={`view-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}><FiList /></button>
            </div>
          </div>
        </div>

        <div className="products-layout">
          {/* Filters Sidebar */}
          <aside className={`filters-sidebar ${showFilters ? 'active' : ''}`}>
            <div className="filters-header">
              <h3>Filters</h3>
              {activeFilterCount > 0 && (
                <button className="clear-filters" onClick={clearFilters}>Clear All</button>
              )}
              <button className="close-filters" onClick={() => setShowFilters(false)}><FiX /></button>
            </div>

            {/* Category */}
            <div className="filter-group">
              <h4 className="filter-label">Category</h4>
              <div className="filter-options">
                <button className={`filter-option ${!filters.category ? 'active' : ''}`} onClick={() => updateFilter('category', '')}>All</button>
                {categories.map(cat => (
                  <button key={cat._id} className={`filter-option ${filters.category === cat._id ? 'active' : ''}`} onClick={() => updateFilter('category', cat._id)}>
                    {cat.icon} {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="filter-group">
              <h4 className="filter-label">Price Range</h4>
              <div className="price-inputs">
                <input type="number" placeholder="Min" className="form-input price-input" value={filters.minPrice} onChange={e => updateFilter('minPrice', e.target.value)} />
                <span className="price-sep">–</span>
                <input type="number" placeholder="Max" className="form-input price-input" value={filters.maxPrice} onChange={e => updateFilter('maxPrice', e.target.value)} />
              </div>
            </div>

            {/* Rating */}
            <div className="filter-group">
              <h4 className="filter-label">Minimum Rating</h4>
              <div className="filter-options">
                {[4, 3, 2, 1].map(r => (
                  <button key={r} className={`filter-option ${filters.rating === String(r) ? 'active' : ''}`} onClick={() => updateFilter('rating', filters.rating === String(r) ? '' : String(r))}>
                    {'★'.repeat(r)}{'☆'.repeat(5-r)} & Up
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="filter-group">
              <h4 className="filter-label">Availability</h4>
              <label className="filter-checkbox">
                <input type="checkbox" checked={filters.inStock === 'true'} onChange={e => updateFilter('inStock', e.target.checked ? 'true' : '')} />
                <span>In Stock Only</span>
              </label>
            </div>
          </aside>

          {/* Products */}
          <div className="products-content">
            {loading ? (
              <div className={`products-grid ${viewMode === 'list' ? 'list-view' : ''}`}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="skeleton-card">
                    <div className="skeleton" style={{ height: viewMode === 'list' ? '160px' : '250px' }} />
                    <div style={{ padding: '16px' }}>
                      <div className="skeleton" style={{ height: '14px', width: '70%', marginBottom: '8px' }} />
                      <div className="skeleton" style={{ height: '18px', width: '40%' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">🔍</span>
                <h3>No products found</h3>
                <p>Try adjusting your filters or search terms</p>
                <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
              </div>
            ) : (
              <>
                <div className={`products-grid ${viewMode === 'list' ? 'list-view' : ''}`}>
                  {products.map(product => (
                    <ProductCard key={product._id} product={product} viewMode={viewMode} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="pagination">
                    {Array.from({ length: pagination.totalPages }, (_, i) => (
                      <button
                        key={i}
                        className={`page-btn ${filters.page === i + 1 ? 'active' : ''}`}
                        onClick={() => setFilters(prev => ({ ...prev, page: i + 1 }))}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Products;
