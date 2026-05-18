import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Product } from '../types';
import { useAuth } from './AuthContext';

// Note: Ce contexte est utilisé par tous les utilisateurs, mais les fonctions addToCart
// sont protégées au niveau des composants qui les appellent (Shop.tsx vérifie isChef)

type CartItem = {
  product: Product;
  quantity: number;
};

interface PromoCode {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
  // Promo code support
  appliedPromo: PromoCode | null;
  applyPromoCode: (code: string, discount: { type: 'percentage' | 'fixed'; value: number }) => void;
  removePromoCode: () => void;
  getDiscount: () => number;
  getFinalTotal: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const cartKey = user ? `cart_${user.id}` : 'cart_guest';
  const promoKey = user ? `appliedPromo_${user.id}` : 'appliedPromo_guest';

  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Charger le panier au démarrage ou quand l'utilisateur change
  useEffect(() => {
    const savedCart = localStorage.getItem(cartKey);
    const savedPromo = localStorage.getItem(promoKey);
    
    setItems(savedCart ? JSON.parse(savedCart) : []);
    setAppliedPromo(savedPromo ? JSON.parse(savedPromo) : null);
    setIsInitialized(true);
  }, [cartKey, promoKey]);

  // Sauvegarder le panier quand il change (seulement après initialisation)
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem(cartKey, JSON.stringify(items));
    }
  }, [items, cartKey, isInitialized]);

  useEffect(() => {
    if (isInitialized) {
      if (appliedPromo) {
        localStorage.setItem(promoKey, JSON.stringify(appliedPromo));
      } else {
        localStorage.removeItem(promoKey);
      }
    }
  }, [appliedPromo, promoKey, isInitialized]);

  const addToCart = (product: Product, quantity: number = 1) => {
    setItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.product.id === product.id);
      if (existingItem) {
        return prevItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prevItems, { product, quantity }];
    });
  };

  const removeFromCart = (productId: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prevItems) =>
      prevItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setAppliedPromo(null);
  };

  const getTotal = () => {
    return items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  };

  const getItemCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  // Promo code functions
  const applyPromoCode = (code: string, discount: { type: 'percentage' | 'fixed'; value: number }) => {
    setAppliedPromo({
      code,
      type: discount.type,
      value: discount.value,
    });
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
  };

  const getDiscount = () => {
    if (!appliedPromo) return 0;

    const subtotal = getTotal();
    if (appliedPromo.type === 'percentage') {
      return (subtotal * appliedPromo.value) / 100;
    }
    return Math.min(appliedPromo.value, subtotal);
  };

  const getFinalTotal = () => {
    return Math.max(0, getTotal() - getDiscount());
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotal,
        getItemCount,
        appliedPromo,
        applyPromoCode,
        removePromoCode,
        getDiscount,
        getFinalTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
