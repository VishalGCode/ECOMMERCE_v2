import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [wishlist, setWishlist] = useState([]);

  // Load cart from localStorage or API
  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
      fetchWishlist();
    } else {
      // Load from localStorage for guest users
      const savedCart = localStorage.getItem('cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        setItems(parsed.items || []);
        setTotalPrice(parsed.totalPrice || 0);
        setTotalItems(parsed.totalItems || 0);
      }
    }
  }, [isAuthenticated]);

  // Save to localStorage when cart changes
  useEffect(() => {
    if (!isAuthenticated) {
      localStorage.setItem('cart', JSON.stringify({ items, totalPrice, totalItems }));
    }
  }, [items, totalPrice, totalItems, isAuthenticated]);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const { data } = await cartAPI.get();
      const cart = data.data.cart;
      setItems(cart.items);
      setTotalPrice(cart.totalPrice);
      setTotalItems(cart.totalItems);
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWishlist = async () => {
    try {
      const { data } = await cartAPI.getWishlist();
      setWishlist(data.data.wishlist);
    } catch (error) {
      console.error('Failed to fetch wishlist:', error);
    }
  };

  const addToCart = useCallback(async (productId, quantity = 1, product = null) => {
    try {
      if (isAuthenticated) {
        const { data } = await cartAPI.addItem(productId, quantity);
        const cart = data.data.cart;
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setTotalItems(cart.totalItems);
      } else {
        // Guest cart (localStorage only)
        setItems(prev => {
          const existing = prev.find(i => i.product?._id === productId || i.product === productId);
          if (existing) {
            return prev.map(i =>
              (i.product?._id === productId || i.product === productId)
                ? { ...i, quantity: i.quantity + quantity }
                : i
            );
          }
          return [...prev, { product: product || productId, quantity, price: product?.price || 0, _id: Date.now().toString() }];
        });
        recalculate();
      }
      toast.success('Added to cart!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add to cart');
    }
  }, [isAuthenticated]);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    try {
      if (isAuthenticated) {
        const { data } = await cartAPI.updateItem(itemId, quantity);
        const cart = data.data.cart;
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setTotalItems(cart.totalItems);
      } else {
        if (quantity <= 0) {
          setItems(prev => prev.filter(i => i._id !== itemId));
        } else {
          setItems(prev => prev.map(i => i._id === itemId ? { ...i, quantity } : i));
        }
        recalculate();
      }
    } catch (error) {
      toast.error('Failed to update quantity');
    }
  }, [isAuthenticated]);

  const removeFromCart = useCallback(async (itemId) => {
    try {
      if (isAuthenticated) {
        const { data } = await cartAPI.removeItem(itemId);
        const cart = data.data.cart;
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setTotalItems(cart.totalItems);
      } else {
        setItems(prev => prev.filter(i => i._id !== itemId));
        recalculate();
      }
      toast.success('Removed from cart');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  }, [isAuthenticated]);

  const clearCart = useCallback(async () => {
    try {
      if (isAuthenticated) {
        await cartAPI.clear();
      }
      setItems([]);
      setTotalPrice(0);
      setTotalItems(0);
    } catch (error) {
      console.error('Failed to clear cart:', error);
    }
  }, [isAuthenticated]);

  const toggleWishlist = useCallback(async (productId) => {
    if (!isAuthenticated) {
      toast.error('Please login to use wishlist');
      return;
    }
    try {
      const { data } = await cartAPI.toggleWishlist(productId);
      setWishlist(data.data.wishlist);
      toast.success('Wishlist updated');
    } catch (error) {
      toast.error('Failed to update wishlist');
    }
  }, [isAuthenticated]);

  const isInWishlist = useCallback((productId) => {
    return wishlist.some(w => w.product?._id === productId);
  }, [wishlist]);

  const recalculate = () => {
    setItems(prev => {
      const total = prev.reduce((sum, i) => sum + (i.price * i.quantity), 0);
      const count = prev.reduce((sum, i) => sum + i.quantity, 0);
      setTotalPrice(total);
      setTotalItems(count);
      return prev;
    });
  };

  return (
    <CartContext.Provider value={{
      items, totalPrice, totalItems, loading,
      wishlist, addToCart, updateQuantity, removeFromCart,
      clearCart, toggleWishlist, isInWishlist, fetchCart,
    }}>
      {children}
    </CartContext.Provider>
  );
};
