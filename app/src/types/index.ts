export type UserRole = 'chef' | 'client';

export interface UserProfile {
  id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string; // URL depuis Supabase Storage
  category: 'cake' | 'pastry' | 'dessert' | 'special';
  available: boolean;
  created_by: string; // ID du chef qui a créé le produit
  created_at: string;
  updated_at: string;
  stock_quantity?: number;
  stock_low_threshold?: number;
  track_stock?: boolean;
  average_rating?: number;
  review_count?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderCustomization {
  cakeMessage?: string;        // Message sur le gâteau
  numberOfPortions?: number;   // Nombre de parts
  allergies?: string[];        // Allergies (sans gluten, sans lactose, végan)
  eventType?: 'birthday' | 'wedding' | 'baptism' | 'corporate' | 'other';
  eventDate?: string;          // Date de l'événement
  specialRequest?: string;     // Demande spéciale
  aiImageUrl?: string;         // Image générée par IA
  mood?: string;               // Humeur du client
}

export interface Order {
  id: string;
  user_id: string;
  order_number?: string; // Numéro de commande unique (ex: CMD-20260106-0001)
  items: CartItem[];
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled' | 'awaiting_quote' | 'quote_ready';
  created_at: string;
  updated_at?: string;
  delivered_at?: string;
  delivery_address?: string;
  delivery_date?: string;
  promo_code?: string;
  discount_amount?: number;
  customization?: OrderCustomization; // Personnalisation client
}

export interface Video {
  id: string;
  name: string;
  video_url: string;
  description?: string;
  display_order: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}
export interface PromoCode {
  id: string;
  code: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  active: boolean;
  created_at: string;
  updated_at: string;
  expires_at?: string;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  rating: number; // 1-5
  comment?: string;
  created_at: string;
  updated_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}
