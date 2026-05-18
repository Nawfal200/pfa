import { supabase } from './supabase';
import type { Product, Order, UserProfile, UserRole, Video, PromoCode, ProductReview, Favorite } from '../types';

/**
 * Récupère le profil utilisateur avec son rôle
 */
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      // Si l'erreur est 406 ou PGRST116, c'est probablement un problème RLS
      if (error.code === 'PGRST116' || error.message?.includes('406')) {
        console.warn('Profil non trouvé ou accès refusé pour user_id:', userId);
        return null;
      }
      console.error('Erreur lors de la récupération du profil:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Exception lors de la récupération du profil:', err);
    return null;
  }
};

/**
 * Crée ou met à jour le profil utilisateur
 */
export const upsertUserProfile = async (
  userId: string,
  role: UserRole = 'client'
): Promise<UserProfile | null> => {
  try {
    // D'abord, essayer de mettre à jour si le profil existe déjà
    const { data: existingProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (existingProfile) {
      // Le profil existe, le mettre à jour
      const { data, error } = await supabase
        .from('user_profiles')
        .update({ role } as never)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        console.error('Erreur lors de la mise à jour du profil:', error);
        return null;
      }

      return data;
    } else {
      // Le profil n'existe pas, le créer
      const { data, error } = await supabase
        .from('user_profiles')
        .insert([{ user_id: userId, role }] as never)
        .select()
        .single();

      if (error) {
        // Si l'insertion échoue (conflit), essayer la mise à jour
        if (error.code === '23505' || error.message?.includes('duplicate')) {
          const { data: updateData, error: updateError } = await supabase
            .from('user_profiles')
            .update({ role } as never)
            .eq('user_id', userId)
            .select()
            .single();

          if (updateError) {
            console.error('Erreur lors de la mise à jour du profil (après conflit):', updateError);
            return null;
          }

          return updateData;
        }

        console.error('Erreur lors de la création du profil:', error);
        return null;
      }

      return data;
    }
  } catch (err) {
    console.error('Exception lors de la création/mise à jour du profil:', err);
    return null;
  }
};

/**
 * Récupère tous les produits
 */
export const getProducts = async (): Promise<Product[]> => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des produits:', error);
      // Si erreur 406, c'est un problème RLS
      if (error.code === 'PGRST116' || error.message?.includes('406')) {
        console.warn('Accès refusé aux produits. Vérifiez les politiques RLS.');
      }
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('Exception lors de la récupération des produits:', err);
    return [];
  }
};

/**
 * Récupère un produit par ID
 */
export const getProduct = async (id: string): Promise<Product | null> => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    return null;
  }

  return data;
};

/**
 * Crée un nouveau produit (seulement pour les chefs)
 */
export const createProduct = async (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Promise<Product | null> => {
  const { data, error } = await supabase
    .from('products')
    .insert([product] as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la création du produit:', error);
    throw error;
  }

  return data;
};

/**
 * Met à jour un produit (seulement pour les chefs)
 */
export const updateProduct = async (
  id: string,
  updates: Partial<Omit<Product, 'id' | 'created_at' | 'created_by'>>
): Promise<Product | null> => {
  const { data, error } = await supabase
    .from('products')
    .update({ ...updates, updated_at: new Date().toISOString() } as never)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du produit:', error);
    throw error;
  }

  return data;
};

/**
 * Supprime un produit (seulement pour les chefs)
 */
export const deleteProduct = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Erreur lors de la suppression du produit:', error);
    throw error;
  }
};

/**
 * Crée une commande
 */
export const createOrder = async (order: Omit<Order, 'id' | 'created_at'>): Promise<Order | null> => {
  const { data, error } = await supabase
    .from('orders')
    .insert([order] as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la création de la commande:', error);
    throw error;
  }

  return data;
};

/**
 * Récupère les commandes d'un utilisateur
 * IMPORTANT: Cette fonction utilise auth.uid() via RLS, donc elle retourne uniquement les commandes de l'utilisateur connecté
 */
export const getUserOrders = async (userId: string): Promise<Order[]> => {
  try {
    // Ne pas filtrer par user_id dans la requête car RLS le fait automatiquement
    // Cela garantit que l'utilisateur ne peut voir que ses propres commandes
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des commandes:', error);
      // Si erreur RLS, essayer avec le filtre explicite
      if (error.code === 'PGRST301' || error.message?.includes('RLS')) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (fallbackError) {
          console.error('Erreur fallback:', fallbackError);
          return [];
        }
        return fallbackData || [];
      }
      return [];
    }

    // Filtrer côté client pour sécurité supplémentaire (au cas où RLS ne fonctionne pas)
    const filteredData = ((data as unknown as Order[]) || []).filter(order => order.user_id === userId);
    return filteredData;
  } catch (err) {
    console.error('Exception lors de la récupération des commandes:', err);
    return [];
  }
};

/**
 * Récupère toutes les commandes (pour les chefs)
 * Filtre automatiquement les commandes livrées depuis plus de 2 heures
 */
export const getAllOrders = async (): Promise<Order[]> => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur lors de la récupération des commandes:', error);
    return [];
  }

  if (!data) return [];

  // Filtrer les commandes livrées depuis plus de 2 heures
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  const filteredOrders = data.filter((order: Order) => {
    // Si la commande est livrée, vérifier si elle a été livrée il y a plus de 2 heures
    if (order.status === 'delivered') {
      const deliveredAt = order.delivered_at
        ? new Date(order.delivered_at)
        : order.updated_at
          ? new Date(order.updated_at)
          : null;

      // Si delivered_at n'existe pas, utiliser created_at comme approximation
      const checkDate = deliveredAt || new Date(order.created_at);

      // Garder seulement si livrée il y a moins de 2 heures
      return checkDate > twoHoursAgo;
    }

    // Garder toutes les autres commandes (non livrées)
    return true;
  });

  return filteredOrders;
};

/**
 * Récupère une commande par son ID
 */
export const getOrderById = async (orderId: string): Promise<Order | null> => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (error) {
    console.error('Erreur lors de la récupération de la commande:', error);
    return null;
  }

  return data;
};

/**
 * Met à jour le statut d'une commande (pour les chefs).
 * N'envoie que la colonne status pour rester compatible avec le schéma sans updated_at/delivered_at.
 * Après exécution de migration-orders-columns.sql, vous pouvez ajouter delivered_at si besoin.
 */
export const updateOrderStatus = async (
  orderId: string,
  status: Order['status']
): Promise<Order | null> => {
  const updateData: any = { status, updated_at: new Date().toISOString() };
  
  if (status === 'delivered') {
    updateData.delivered_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('orders')
    .update(updateData as never)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du statut de la commande:', error);
    throw error;
  }

  return data;
};

/**
 * Finalise une commande existante avec les détails de livraison et paiement
 */
export const completeOrder = async (
  orderId: string,
  details: Partial<Order>
): Promise<Order | null> => {
  const { data, error } = await supabase
    .from('orders')
    .update({ 
      ...details,
      updated_at: new Date().toISOString()
    } as never)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la finalisation de la commande:', error);
    throw error;
  }

  return data;
};

/**
 * Met à jour un devis avec un prix et change son statut
 */
export const updateOrderQuote = async (
  orderId: string,
  price: number
): Promise<Order | null> => {
  const { data, error } = await supabase
    .from('orders')
    .update({ 
      total: price,
      status: 'quote_ready',
      updated_at: new Date().toISOString()
    } as never)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du devis:', error);
    throw error;
  }

  return data;
};

/**
 * Récupère le mot de confirmation chef depuis la base de données
 */
export const getChefConfirmationWord = async (): Promise<string | null> => {
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'chef_confirmation_word')
    .single();

  if (error) {
    console.error('Erreur lors de la récupération du mot de confirmation:', error);
    return null;
  }

  return (data as unknown as { value?: string })?.value || null;
};

/**
 * Met à jour le mot de confirmation chef (seulement pour les chefs)
 */
export const updateChefConfirmationWord = async (newWord: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('app_settings')
    .upsert({
      key: 'chef_confirmation_word',
      value: newWord,
      updated_at: new Date().toISOString(),
    } as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du mot de confirmation:', error);
    throw error;
  }

  return !!data;
};

/**
 * Récupère toutes les vidéos actives
 */
export const getVideos = async (): Promise<Video[]> => {
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .eq('active', true)
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Erreur lors de la récupération des vidéos:', error);
    return [];
  }

  return data || [];
};

/**
 * Récupère toutes les vidéos (pour les chefs)
 */
export const getAllVideos = async (): Promise<Video[]> => {
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Erreur lors de la récupération des vidéos:', error);
    return [];
  }

  return data || [];
};

/**
 * Crée une vidéo (seulement pour les chefs)
 */
export const createVideo = async (video: Omit<Video, 'id' | 'created_at' | 'updated_at'>): Promise<Video | null> => {
  const { data, error } = await supabase
    .from('videos')
    .insert([video] as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la création de la vidéo:', error);
    throw error;
  }

  return data;
};

/**
 * Met à jour une vidéo (seulement pour les chefs)
 */
export const updateVideo = async (
  id: string,
  updates: Partial<Omit<Video, 'id' | 'created_at'>>
): Promise<Video | null> => {
  const { data, error } = await supabase
    .from('videos')
    .update({ ...updates, updated_at: new Date().toISOString() } as never)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour de la vidéo:', error);
    throw error;
  }

  return data;
};

/**
 * Supprime une vidéo (seulement pour les chefs)
 */
export const deleteVideo = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('videos')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Erreur lors de la suppression de la vidéo:', error);
    throw error;
  }
};

/**
 * Récupère tous les codes promo (pour les chefs)
 */
export const getPromoCodes = async (): Promise<PromoCode[]> => {
  const { data, error } = await supabase
    .from('promo_codes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur lors de la récupération des codes promo:', error);
    return [];
  }

  return data || [];
};

/**
 * Récupère un code promo par son code (pour validation)
 */
export const getPromoCode = async (code: string): Promise<PromoCode | null> => {
  const { data, error } = await supabase
    .from('promo_codes')
    .select('*')
    .eq('code', code)
    .eq('active', true)
    .single();

  if (error) {
    // Si pas trouvé, ce n'est pas une erreur critique
    if (error.code !== 'PGRST116') {
      console.error('Erreur lors de la récupération du code promo:', error);
    }
    return null;
  }

  return data;
};

/**
 * Crée un code promo (pour les chefs)
 */
export const createPromoCode = async (promo: Omit<PromoCode, 'id' | 'created_at' | 'updated_at'>): Promise<PromoCode | null> => {
  const { data, error } = await supabase
    .from('promo_codes')
    .insert([promo] as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la création du code promo:', error);
    throw error;
  }

  return data;
};

/**
 * Met à jour un code promo (pour les chefs)
 */
export const updatePromoCode = async (
  id: string,
  updates: Partial<Omit<PromoCode, 'id' | 'created_at'>>
): Promise<PromoCode | null> => {
  const { data, error } = await supabase
    .from('promo_codes')
    .update({ ...updates, updated_at: new Date().toISOString() } as never)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du code promo:', error);
    throw error;
  }

  return data;
};

/**
 * Supprime un code promo (pour les chefs)
 */
export const deletePromoCode = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('promo_codes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Erreur lors de la suppression du code promo:', error);
    throw error;
  }
};

/**
 * Récupère les avis d'un produit
 */
export const getProductReviews = async (productId: string): Promise<ProductReview[]> => {
  const { data, error } = await supabase
    .from('product_reviews')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur lors de la récupération des avis:', error);
    return [];
  }

  return data || [];
};

/**
 * Crée ou met à jour un avis
 */
export const upsertReview = async (
  productId: string,
  userId: string,
  rating: number,
  comment?: string
): Promise<ProductReview | null> => {
  const { data, error } = await supabase
    .from('product_reviews')
    .upsert({
      product_id: productId,
      user_id: userId,
      rating,
      comment,
      updated_at: new Date().toISOString(),
    } as never)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la création/mise à jour de l\'avis:', error);
    throw error;
  }

  return data;
};

/**
 * Supprime un avis
 */
export const deleteReview = async (reviewId: string): Promise<void> => {
  const { error } = await supabase
    .from('product_reviews')
    .delete()
    .eq('id', reviewId);

  if (error) {
    console.error('Erreur lors de la suppression de l\'avis:', error);
    throw error;
  }
};

/**
 * Récupère les favoris d'un utilisateur
 */
export const getUserFavorites = async (userId: string): Promise<Favorite[]> => {
  const { data, error } = await supabase
    .from('favorites')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur lors de la récupération des favoris:', error);
    return [];
  }

  return data || [];
};

/**
 * Ajoute un produit aux favoris
 */
export const addToFavorites = async (userId: string, productId: string): Promise<Favorite | null> => {
  const { data, error } = await supabase
    .from('favorites')
    .insert({
      user_id: userId,
      product_id: productId,
    } as never)
    .select()
    .single();

  if (error) {
    // Si déjà en favoris, ne pas lever d'erreur
    if (error.code === '23505') {
      return null;
    }
    console.error('Erreur lors de l\'ajout aux favoris:', error);
    throw error;
  }

  return data;
};

/**
 * Retire un produit des favoris
 */
export const removeFromFavorites = async (userId: string, productId: string): Promise<void> => {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);

  if (error) {
    console.error('Erreur lors de la suppression des favoris:', error);
    throw error;
  }
};

/**
 * Vérifie si un produit est en favoris
 */
export const isFavorite = async (userId: string, productId: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Erreur lors de la vérification des favoris:', error);
    return false;
  }

  return !!data;
};

/**
 * Met à jour le stock d'un produit
 */
export const updateProductStock = async (
  productId: string,
  quantity: number,
  trackStock: boolean = true
): Promise<Product | null> => {
  const { data, error } = await supabase
    .from('products')
    .update({
      stock_quantity: quantity,
      track_stock: trackStock,
      available: trackStock ? quantity > 0 : true,
    } as never)
    .eq('id', productId)
    .select()
    .single();

  if (error) {
    console.error('Erreur lors de la mise à jour du stock:', error);
    throw error;
  }

  return data;
};

/**
 * Décrémente le stock d'un produit
 */
export const decrementProductStock = async (productId: string, quantity: number): Promise<Product | null> => {
  // Récupérer le produit actuel
  const product = await getProduct(productId);
  if (!product) {
    throw new Error('Produit non trouvé');
  }

  const currentStock = product.stock_quantity || 0;
  const newStock = Math.max(0, currentStock - quantity);

  return updateProductStock(productId, newStock, product.track_stock || false);
};
