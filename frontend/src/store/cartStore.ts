import { create } from 'zustand';

export interface CartItem {
  productId: string;
  sellerId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartState {
  items: CartItem[];
  fetchCart: () => Promise<void>;
  addItem: (item: CartItem) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  getGroupedItems: () => Record<string, CartItem[]>;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  fetchCart: async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      set({ items: [] });
      return;
    }
    try {
      const res = await fetch('http://localhost:5000/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const formattedItems = data.items.map((item: any) => {
          const product = item.productId || {};
          return {
            productId: product._id,
            sellerId: product.sellerId?._id || product.sellerId,
            title: product.title,
            price: product.finalPrice,
            quantity: item.quantity,
            image: product.images?.[0] || ''
          };
        }).filter((item: any) => item.productId); // Filter out any deleted products
        set({ items: formattedItems });
      }
    } catch (error) {
      console.error('Failed to fetch cart', error);
    }
  },
  addItem: async (item) => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login?intent=buy';
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId: item.productId, quantity: item.quantity })
      });
      if (res.ok) {
        // Optimistic update
        set((state) => {
          const existing = state.items.find(i => i.productId === item.productId);
          if (existing) {
            return {
              items: state.items.map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + item.quantity } : i)
            };
          }
          return { items: [...state.items, item] };
        });
      } else {
        const errorText = await res.text();
        console.error("Failed to add to cart. Backend responded:", errorText);
      }
    } catch (error) {
      console.error('Failed to add item to cart', error);
    }
  },
  removeItem: async (productId) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch(`http://localhost:5000/api/cart/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        set((state) => ({
          items: state.items.filter(i => i.productId !== productId)
        }));
      }
    } catch (error) {
      console.error('Failed to remove item', error);
    }
  },
  clearCart: async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('http://localhost:5000/api/cart', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        set({ items: [] });
      }
    } catch (error) {
      console.error('Failed to clear cart', error);
    }
  },
  getGroupedItems: () => {
    const items = get().items;
    const grouped: Record<string, CartItem[]> = {};
    for (const item of items) {
      if (!grouped[item.sellerId]) {
        grouped[item.sellerId] = [];
      }
      grouped[item.sellerId].push(item);
    }
    return grouped;
  }
}));
