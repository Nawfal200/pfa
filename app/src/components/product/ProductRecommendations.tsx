import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getProducts } from '../../lib/database';
import { useCart } from '../../contexts/CartContext';
import { useToast } from '../ui/Toast';
import type { Product } from '../../types';
import { useTranslatedProducts } from '../../hooks/useTranslatedProducts';
import './ProductRecommendations.css';

interface ProductRecommendationsProps {
  currentProductId?: string;
  category?: Product['category'];
  limit?: number;
}

const ProductRecommendations = ({ 
  currentProductId, 
  category, 
  limit = 4 
}: ProductRecommendationsProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Traduction automatique des recommandations
  const { translatedProducts: translatedReco } = useTranslatedProducts(recommendations);

  const loadRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      const allProducts = await getProducts();
      
      // Filtrer et trier les recommandations
      const filtered = allProducts.filter(p => 
        p.available && 
        p.id !== currentProductId &&
        (!category || p.category === category)
      );

      // Trier par popularité (note moyenne) et disponibilité
      filtered.sort((a, b) => {
        const ratingA = a.average_rating || 0;
        const ratingB = b.average_rating || 0;
        if (ratingB !== ratingA) return ratingB - ratingA;
        return (b.review_count || 0) - (a.review_count || 0);
      });

      setRecommendations(filtered.slice(0, limit));
    } catch (error) {
      console.error(t('recommendations.logs.loadError'), error);
    } finally {
      setLoading(false);
    }
  }, [currentProductId, category, limit]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleAddToCart = (product: Product) => {
    if (product.track_stock && product.stock_quantity !== undefined && product.stock_quantity <= 0) {
      showToast(t('shop.messages.outOfStock', { name: product.name }), 'error');
      return;
    }
    addToCart(product, 1);
    showToast(t('shop.messages.addedToCart', { name: product.name }), 'success');
  };

  if (loading) {
    return (
      <div className="product-recommendations">
        <h3 className="recommendations-title">{t('recommendations.title')}</h3>
        <div className="recommendations-loading">{t('common.loading')}</div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="product-recommendations">
      <h3 className="recommendations-title">{t('recommendations.title')}</h3>
      <div className="recommendations-grid">
        {translatedReco.map((product) => (
          <div
            key={product.id}
            className="recommendation-card"
            onClick={() => navigate(`/shop`)}
          >
            <div className="recommendation-image-wrapper">
              <img
                src={product.image_url}
                alt={product.name}
                className="recommendation-image"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                }}
              />
              <div className="recommendation-overlay">
                <button
                  className="recommendation-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(product);
                  }}
                >
                  {t('shop.product.ajouter')}
                </button>
              </div>
              {product.average_rating && product.average_rating > 0 && (
                <div className="recommendation-rating">
                  <span className="rating-stars">
                    {'★'.repeat(Math.round(product.average_rating))}
                    {'☆'.repeat(5 - Math.round(product.average_rating))}
                  </span>
                  <span className="rating-count">({product.review_count || 0})</span>
                </div>
              )}
            </div>
            <div className="recommendation-content">
              <h4 className="recommendation-name">{product.name}</h4>
              <p className="recommendation-description">{product.description}</p>
              <div className="recommendation-footer">
                <span className="recommendation-price">
                  {product.price.toFixed(2)} <span className="currency">€</span>
                </span>
                <button
                  className="recommendation-add-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(product);
                  }}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductRecommendations;
