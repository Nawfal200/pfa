import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../types';
import './ProductDetailsModal.css';

interface ProductDetailsModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  isChef: boolean;
}

const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  isChef,
}) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  const categories = {
    cake: t('shop.categories.cake'),
    pastry: t('shop.categories.pastry'),
    dessert: t('shop.categories.dessert'),
    special: t('shop.categories.special'),
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const stockStatus = product.track_stock && product.stock_quantity !== undefined
    ? product.stock_quantity > 0 
      ? t('productDetails.inStock', { count: product.stock_quantity })
      : t('shop.product.outOfStock')
    : t('productDetails.available');

  const isLowStock = product.track_stock && 
                    product.stock_quantity !== undefined && 
                    product.stock_quantity > 0 && 
                    product.stock_quantity <= (product.stock_low_threshold || 5);

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="product-details-modal">
        <button className="modal-close" onClick={onClose} aria-label={t('productDetails.close')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="modal-content">
          <div className="modal-image-section">
            <img
              src={product.image_url}
              alt={product.name}
              className="modal-image"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
              }}
            />
            {product.average_rating && product.average_rating > 0 && (
              <div className="modal-rating">
                <span className="rating-stars">
                  {'★'.repeat(Math.round(product.average_rating))}
                  {'☆'.repeat(5 - Math.round(product.average_rating))}
                </span>
                <span className="rating-value">{t('productDetails.reviewsCount', { count: product.review_count || 0 })}</span>
              </div>
            )}
          </div>

          <div className="modal-info-section">
            <div className="modal-header">
              <span className="modal-category">{categories[product.category]}</span>
              <h2 className="modal-title">{product.name}</h2>
              <div className="modal-price-stock">
                <span className="modal-price">{product.price.toFixed(2)} €</span>
                <span className={`modal-stock ${isLowStock ? 'low' : ''} ${product.stock_quantity === 0 ? 'out' : ''}`}>
                  {stockStatus}
                </span>
              </div>
            </div>

            <div className="modal-body">
              <h3>{t('productDetails.description')}</h3>
              <p className="modal-description">{product.description}</p>
              
              {product.track_stock && product.stock_quantity !== undefined && product.stock_quantity > 0 && (
                <div className="stock-info-box">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 8V21H3V8" />
                    <path d="M1 3H23V8H1V3Z" />
                    <path d="M10 12H14" />
                  </svg>
                  <span>{t('productDetails.lowStock', { count: product.stock_quantity })}</span>
                </div>
              )}
            </div>

            <div className="modal-actions">
              {!isChef && (
                <button
                  className="btn btn-primary btn-lg modal-add-btn"
                  onClick={() => onAddToCart(product)}
                  disabled={!product.available || (product.track_stock && (product.stock_quantity || 0) === 0)}
                >
                  {product.available && (product.stock_quantity || 0) > 0 || !product.track_stock
                    ? t('shop.product.ajouter')
                    : t('shop.product.unavailable')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsModal;
