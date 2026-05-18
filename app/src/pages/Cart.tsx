import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import ProductRecommendations from '../components/product/ProductRecommendations';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useChef } from '../hooks/useChef';
import { createOrder } from '../lib/database';
import { useToast } from '../components/ui/Toast';
import { useTranslatedProducts } from '../hooks/useTranslatedProducts';
import './Cart.css';

const Cart = () => {
  const { t } = useTranslation();
  const { items, updateQuantity, removeFromCart, getTotal, clearCart } = useCart();
  const { user } = useAuth();
  const { isChef } = useChef();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Traduction automatique des noms de produits dans le panier
  const rawProducts = items.map((i) => i.product);
  const { translatedProducts } = useTranslatedProducts(rawProducts);
  const translatedNameMap = Object.fromEntries(
    translatedProducts.map((p) => [p.id, p.name])
  );

  // Le chef ne peut pas accéder au panier
  if (isChef) {
    return (
      <div className="cart-page">
        <Header />
        <div className="cart-container">
          <div className="empty-cart">
            <h2>{t('cart.chef.title')}</h2>
            <p>{t('cart.chef.text')}</p>
            <button onClick={() => navigate('/admin')} className="shop-btn">
              {t('cart.chef.dashboard')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleCheckout = async () => {
    if (!user) {
      showToast(t('cart.messages.loginRequired'), 'warning');
      navigate('/auth');
      return;
    }

    if (items.length === 0) {
      showToast(t('cart.messages.empty'), 'warning');
      return;
    }

    const hasQuoteItem = items.some(item => item.product.id.startsWith('quote-'));

    if (hasQuoteItem) {
      // Récupérer l'image IA de l'item de devis
      const quoteItem = items.find(item => item.product.id.startsWith('quote-'));
      const aiImageUrl = quoteItem?.product.image_url;

      try {
        // Créer une commande avec le statut 'awaiting_quote' et inclure le modèle IA
        await createOrder({
          user_id: user.id,
          items: items,
          total: getTotal(),
          status: 'awaiting_quote',
          customization: aiImageUrl ? { aiImageUrl } : undefined
        });
        
        clearCart();
        showToast(t('cart.messages.quoteSent'), 'success');
        navigate('/orders'); // Rediriger vers ses commandes pour voir le statut
      } catch (error) {
        showToast(t('cart.messages.quoteError'), 'error');
      }
      return;
    }

    navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <Header />
        <div className="cart-container">
          <div className="empty-cart">
            <h2>{t('cart.empty.title')}</h2>
            <p>{t('cart.empty.text')}</p>
            <button onClick={() => navigate('/shop')} className="shop-btn">
              {t('cart.empty.cta')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasQuoteItem = items.some(item => item.product.id.startsWith('quote-'));

  return (
    <div className="cart-page" id="cart">
      <Header />
      <div className="cart-container">
        <h1 className="cart-title">{t('cart.title')}</h1>

        <div className="cart-content">
          <div className="cart-items">
            {items.map((item) => (
              <div key={item.product.id} className="cart-item">
                <img
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="cart-item-image"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                  }}
                />
                <div className="cart-item-info">
                  <h3 className="cart-item-name">{translatedNameMap[item.product.id] ?? item.product.name}</h3>
                  <p className="cart-item-price">
                    {item.product.price === 0 ? t('cart.quote') : `${item.product.price.toFixed(2)} €`}
                  </p>
                </div>
                <div className="cart-item-controls">
                  <div className="quantity-controls">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="quantity-btn"
                    >
                      −
                    </button>
                    <span className="quantity-value">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="quantity-btn"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="remove-btn"
                  >
                    {t('cart.actions.remove')}
                  </button>
                </div>
                <div className="cart-item-total">
                  {item.product.price === 0 ? '—' : `${(item.product.price * item.quantity).toFixed(2)} €`}
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h2 className="summary-title">{t('cart.summary.title')}</h2>
            <div className="summary-row">
              <span>{t('cart.summary.subtotal')}</span>
              <span>{getTotal().toFixed(2)} €</span>
            </div>
            {hasQuoteItem && (
              <div className="quote-notice" style={{ color: 'var(--color-primary)', fontSize: '0.85rem', marginBottom: '1rem', fontStyle: 'italic' }}>
                {t('cart.summary.quoteNotice')}
              </div>
            )}
            <div className="summary-row">
              <span>{t('cart.summary.delivery')}</span>
              <span>{t('cart.summary.deliveryPending')}</span>
            </div>
            <div className="summary-total">
              <span>{t('cart.summary.totalPending')}</span>
              <span>{getTotal().toFixed(2)} €</span>
            </div>

            <button
              onClick={handleCheckout}
              className="checkout-btn"
            >
              {hasQuoteItem ? t('cart.actions.sendQuote') : t('cart.actions.checkout')}
            </button>
          </div>
        </div>

        {/* Recommandations de produits */}
        <ProductRecommendations limit={4} />
      </div>
    </div>
  );
};

export default Cart;
