export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string;
          user_id: string;
          role: 'chef' | 'client';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role?: 'chef' | 'client';
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: 'chef' | 'client';
          created_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          name: string;
          description: string;
          price: number;
          image_url: string;
          category: 'cake' | 'pastry' | 'dessert' | 'special';
          available: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
          stock_quantity: number | null;
          stock_low_threshold: number | null;
          track_stock: boolean | null;
        };
        Insert: {
          id?: string;
          name: string;
          description: string;
          price: number;
          image_url: string;
          category: 'cake' | 'pastry' | 'dessert' | 'special';
          available?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          stock_quantity?: number | null;
          stock_low_threshold?: number | null;
          track_stock?: boolean | null;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          price?: number;
          image_url?: string;
          category?: 'cake' | 'pastry' | 'dessert' | 'special';
          available?: boolean;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          stock_quantity?: number | null;
          stock_low_threshold?: number | null;
          track_stock?: boolean | null;
        };
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          items: Json;
          total: number;
          status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
          delivery_address: string | null;
          delivery_date: string | null;
          created_at: string;
          updated_at?: string | null;
          delivered_at?: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          items: Json;
          total: number;
          status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
          delivery_address?: string | null;
          delivery_date?: string | null;
          created_at?: string;
          updated_at?: string | null;
          delivered_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          items?: Json;
          total?: number;
          status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
          delivery_address?: string | null;
          delivery_date?: string | null;
          created_at?: string;
          updated_at?: string | null;
          delivered_at?: string | null;
        };
      };
      videos: {
        Row: {
          id: string;
          name: string;
          video_url: string;
          description: string | null;
          display_order: number;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          video_url: string;
          description?: string | null;
          display_order?: number;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          video_url?: string;
          description?: string | null;
          display_order?: number;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      app_settings: {
        Row: {
          id: string;
          key: string;
          value: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      promo_codes: {
        Row: {
          id: string;
          code: string;
          discount_type: 'percent' | 'fixed';
          discount_value: number;
          min_order_amount: number;
          active: boolean;
          created_at: string;
          updated_at: string;
          expires_at?: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          discount_type: 'percent' | 'fixed';
          discount_value: number;
          min_order_amount?: number;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          expires_at?: string | null;
        };
        Update: {
          id?: string;
          code?: string;
          discount_type?: 'percent' | 'fixed';
          discount_value?: number;
          min_order_amount?: number;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          expires_at?: string | null;
        };
      };
      product_reviews: {
        Row: {
          id: string;
          product_id: string;
          user_id: string;
          rating: number;
          comment: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id: string;
          rating: number;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string;
          rating?: number;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      favorites: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          created_at?: string;
        };
      };
      purchases: {
        Row: {
          id: string;
          supplier_name: string;
          item_name: string;
          category: 'ingredient' | 'equipment' | 'packaging' | 'other';
          quantity: number;
          unit: string;
          unit_price: number;
          total_price: number;
          purchase_date: string;
          delivery_date: string | null;
          status: 'pending' | 'ordered' | 'delivered' | 'cancelled';
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          supplier_name: string;
          item_name: string;
          category: 'ingredient' | 'equipment' | 'packaging' | 'other';
          quantity: number;
          unit: string;
          unit_price: number;
          total_price: number;
          purchase_date: string;
          delivery_date?: string | null;
          status?: 'pending' | 'ordered' | 'delivered' | 'cancelled';
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          supplier_name?: string;
          item_name?: string;
          category?: 'ingredient' | 'equipment' | 'packaging' | 'other';
          quantity?: number;
          unit?: string;
          unit_price?: number;
          total_price?: number;
          purchase_date?: string;
          delivery_date?: string | null;
          status?: 'pending' | 'ordered' | 'delivered' | 'cancelled';
          notes?: string | null;
          created_at?: string;
        };
      };
    };
    Views: {
      product_stats: {
        Row: {
          id: string;
          name: string;
          price: number;
          available: boolean;
          stock_quantity: number | null;
          track_stock: boolean | null;
          average_rating: number;
          review_count: number;
        };
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
