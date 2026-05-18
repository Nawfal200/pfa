import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/ui/Toast';
import { SkeletonProductGrid } from '../components/ui/Skeleton';
import FavoriteButton from '../components/product/FavoriteButton';
import { getProducts } from '../lib/database';
import type { Product } from '../types';
import ProductDetailsModal from '../components/product/ProductDetailsModal';
import { useTranslatedProducts } from '../hooks/useTranslatedProducts';
import './Shop.css';

const Shop = () => {
  const { t } = useTranslation();
  const { addToCart } = useCart();
  const { isChef } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Traduction automatique des produits (name + description) selon la langue active
  const { translatedProducts, isTranslating } = useTranslatedProducts(products);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const data = await getProducts();
        setProducts(data);
        if (data.length === 0) {
          console.warn(t('shop.messages.noProducts'));
        }
      } catch (error) {
        console.error('Erreur lors du chargement des produits:', error);
        setProducts([]);
        showToast(t('shop.messages.errorLoading'), 'error');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [showToast, t]);

  const categories = [
    { id: 'all', name: t('shop.categories.all') },
    { id: 'cake', name: t('shop.categories.cake') },
    { id: 'pastry', name: t('shop.categories.pastry') },
    { id: 'dessert', name: t('shop.categories.dessert') },
    { id: 'special', name: t('shop.categories.special') },
  ];

  // Filtrer sur les produits traduits pour que la recherche fonctionne dans les deux langues
  const filteredProducts = translatedProducts.filter((product) => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.description.toLowerCase().includes(searchTerm.toLowerCase());
    if (isChef) {
      return matchesCategory && matchesSearch;
    }
    return matchesCategory && matchesSearch && product.available;
  });

  const handleOpenDetails = (product: Product) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleAddToCart = (product: Product) => {
    // Le chef ne peut pas ajouter au panier
    if (isChef) {
      showToast(t('shop.messages.chefNoOrder'), 'warning');
      return;
    }

    // Vérifier le stock si le suivi est activé
    if (product.track_stock && product.stock_quantity !== undefined) {
      if (product.stock_quantity <= 0) {
        showToast(t('shop.messages.outOfStock', { name: product.name }), 'error');
        return;
      }
      if (product.stock_quantity < 1) {
        showToast(t('shop.messages.insufficientStock', { name: product.name }), 'error');
        return;
      }
    }

    addToCart(product, 1);
    showToast(t('shop.messages.addedToCart', { name: product.name }), 'success');
  };

  const handleEditProduct = (product: Product) => {
    navigate('/admin', {
      state: {
        editProduct: product,
        activeTab: 'products'
      }
    });
  };

  return (
    <div className="shop-page">
      <Header />

      <main className="shop-main">
        <div className="container">
          {/* Hero */}
          <div className="shop-hero">
            <span className="shop-badge">{isChef ? t('shop.hero.chefBadge') : t('shop.hero.badge')}</span>
            <h1 className="shop-title">
              {isChef ? t('shop.hero.chefTitle') : t('shop.hero.title')}
            </h1>
            <p className="shop-subtitle">
              {isChef
                ? t('shop.hero.chefSubtitle')
                : t('shop.hero.subtitle')}
            </p>
          </div>

          {/* Filters */}
          <div className="shop-filters">
            <div className="search-wrapper">
              <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder={t('shop.filters.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button className="search-clear" onClick={() => setSearchTerm('')}>
                  ✕
                </button>
              )}
            </div>

            <div className="category-pills">
              {categories.map((category) => (
                <button
                  key={category.id}
                  className={`category-pill ${selectedCategory === category.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(category.id)}
                >
                  <span className="pill-text">{category.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Products */}
          {isTranslating && !loading && (
            <div style={{
              textAlign: 'center',
              fontSize: '0.8rem',
              color: 'var(--color-gold, #c9a84c)',
              padding: '0.4rem 0',
              opacity: 0.75,
              letterSpacing: '0.05em'
            }}>
              ✦ {t('common.loading')}
            </div>
          )}
          {loading ? (
            <SkeletonProductGrid count={6} />
          ) : filteredProducts.length > 0 ? (
            <div className="products-grid">
              {filteredProducts.map((product, index) => (
                <article
                  key={product.id}
                  className="product-card"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="product-image-wrapper">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="product-image"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                      }}
                    />
                    <div className="product-overlay">
                      {isChef ? (
                        <button
                          className="btn btn-secondary overlay-btn"
                          onClick={() => handleEditProduct(product)}
                        >
                          {t('shop.product.modifier')}
                        </button>
                      ) : (
                        <div className="overlay-actions">
                          <button
                            className="btn btn-accent overlay-btn"
                            onClick={() => handleAddToCart(product)}
                            disabled={!product.available || (product.track_stock && (product.stock_quantity || 0) === 0)}
                          >
                            {t('shop.product.ajouter')}
                          </button>
                          <button
                            className="btn btn-secondary overlay-btn"
                            onClick={() => handleOpenDetails(product)}
                          >
                            {t('shop.product.details')}
                          </button>
                        </div>
                      )}
                    </div>
                    {!isChef && (
                      <div className="product-favorite">
                        <FavoriteButton productId={product.id} />
                      </div>
                    )}
                    {!product.available && (
                      <div className="product-badge unavailable">{t('shop.product.unavailable')}</div>
                    )}
                    {product.track_stock && product.stock_quantity !== undefined && (
                      <div className={`product-badge stock ${product.stock_quantity <= (product.stock_low_threshold || 5) ? 'low' : ''}`}>
                        {product.stock_quantity > 0 ? t('shop.product.stock', { count: product.stock_quantity }) : t('shop.product.outOfStock')}
                      </div>
                    )}
                    <div className="product-badge category">
                      {categories.find(c => c.id === product.category)?.name}
                    </div>
                    {product.average_rating && product.average_rating > 0 && (
                      <div className="product-rating">
                        <span className="rating-stars">
                          {'★'.repeat(Math.round(product.average_rating))}
                          {'☆'.repeat(5 - Math.round(product.average_rating))}
                        </span>
                        <span className="rating-value">({product.review_count || 0})</span>
                      </div>
                    )}
                  </div>
                  <div className="product-content">
                    <h3 className="product-name">{product.name}</h3>
                    <p className="product-description">{product.description}</p>
                    <div className="product-footer">
                      <span className="product-price">
                        {product.price.toFixed(2)} <span className="currency">€</span>
                      </span>
                      {!isChef && (
                        <button
                          className="add-btn"
                          onClick={() => handleAddToCart(product)}
                          disabled={!product.available}
                          aria-label={t('shop.product.addToCartAria', { name: product.name })}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>{t('shop.empty.title')}</h3>
              <p>{t('shop.empty.text')}</p>
              <button className="btn btn-secondary" onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}>
                {t('shop.empty.reset')}
              </button>
            </div>
          )}
        </div>
      </main>

      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onAddToCart={handleAddToCart}
          isChef={isChef}
        />
      )}
    </div>
  );
};

export default Shop;
