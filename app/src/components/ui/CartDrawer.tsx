import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../../contexts/CartContext';
import { useChef } from '../../hooks/useChef';
import { useTranslatedProducts } from '../../hooks/useTranslatedProducts';
import './CartDrawer.css';

interface CartDrawerProps {
    isOpen: boolean;
    onClose: () => void;
}

export const CartDrawer = ({ isOpen, onClose }: CartDrawerProps) => {
    const { t } = useTranslation();
    const { items, updateQuantity, removeFromCart, getTotal, getItemCount } = useCart();
    const { isChef } = useChef();
    const navigate = useNavigate();
    const drawerRef = useRef<HTMLDivElement>(null);

    // Traduction automatique des noms de produits
    const rawProducts = items.map((i) => i.product);
    const { translatedProducts } = useTranslatedProducts(rawProducts);
    const translatedNameMap = Object.fromEntries(
        translatedProducts.map((p) => [p.id, p.name])
    );

    // Le chef ne peut pas accéder au panier - fermer automatiquement si ouvert
    useEffect(() => {
        if (isChef && isOpen) {
            onClose();
        }
    }, [isChef, isOpen, onClose]);

    // Close on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    // Focus trap
    useEffect(() => {
        if (isOpen && drawerRef.current) {
            drawerRef.current.focus();
        }
    }, [isOpen]);

    // Si le chef essaie d'ouvrir le panier, ne rien afficher
    if (isChef) {
        return null;
    }

    const handleCheckout = () => {
        onClose();
        navigate('/checkout');
    };

    const handleQuantityChange = (productId: string, delta: number, currentQty: number) => {
        const newQty = currentQty + delta;
        if (newQty <= 0) {
            removeFromCart(productId);
        } else {
            updateQuantity(productId, newQty);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div className="cart-drawer-backdrop" onClick={onClose} aria-hidden="true" />

            {/* Drawer */}
            <div
                ref={drawerRef}
                className="cart-drawer"
                role="dialog"
                aria-modal="true"
                aria-label={t('cartDrawer.aria.cart')}
                tabIndex={-1}
            >
                {/* Header */}
                <div className="cart-drawer-header">
                    <h2 className="cart-drawer-title">
                        {t('cartDrawer.title')}
                        {getItemCount() > 0 && (
                            <span className="cart-count-badge">{getItemCount()}</span>
                        )}
                    </h2>
                    <button className="cart-drawer-close" onClick={onClose} aria-label={t('cartDrawer.aria.close')}>
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="cart-drawer-content">
                    {items.length === 0 ? (
                        <div className="cart-empty">
                            <p className="cart-empty-text">{t('cartDrawer.empty.title')}</p>
                            <p className="cart-empty-subtext">{t('cartDrawer.empty.subtitle')}</p>
                            <button className="btn btn-primary" onClick={() => { onClose(); navigate('/shop'); }}>
                                {t('cartDrawer.empty.cta')}
                            </button>
                        </div>
                    ) : (
                        <ul className="cart-items-list">
                            {items.map((item) => (
                                <li key={item.product.id} className="cart-item">
                                    <div className="cart-item-image">
                                        <img
                                            src={item.product.image_url}
                                            alt={item.product.name}
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                                            }}
                                        />
                                    </div>
                                    <div className="cart-item-details">
                                        <h4 className="cart-item-name">{translatedNameMap[item.product.id] ?? item.product.name}</h4>
                                        <p className="cart-item-price">{item.product.price.toFixed(2)} €</p>
                                    </div>
                                    <div className="cart-item-actions">
                                        <div className="quantity-stepper">
                                            <button
                                                className="qty-btn"
                                                onClick={() => handleQuantityChange(item.product.id, -1, item.quantity)}
                                                aria-label={t('cartDrawer.aria.decreaseQty')}
                                            >
                                                −
                                            </button>
                                            <span className="qty-value">{item.quantity}</span>
                                            <button
                                                className="qty-btn"
                                                onClick={() => handleQuantityChange(item.product.id, 1, item.quantity)}
                                                aria-label={t('cartDrawer.aria.increaseQty')}
                                            >
                                                +
                                            </button>
                                        </div>
                                        <button
                                            className="cart-item-remove"
                                            onClick={() => removeFromCart(item.product.id)}
                                            aria-label={t('cartDrawer.aria.removeFromCart', { name: translatedNameMap[item.product.id] ?? item.product.name })}
                                        >
                                            {t('cartDrawer.actions.remove')}
                                        </button>
                                    </div>
                                    <div className="cart-item-total">
                                        {(item.product.price * item.quantity).toFixed(2)} €
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Footer */}
                {items.length > 0 && (
                    <div className="cart-drawer-footer">
                        <div className="cart-total">
                            <span>{t('cartDrawer.total')}</span>
                            <span className="cart-total-price">{getTotal().toFixed(2)} €</span>
                        </div>
                        <button className="btn btn-primary btn-lg cart-checkout-btn" onClick={handleCheckout}>
                            {t('cartDrawer.actions.checkout')}
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};

export default CartDrawer;
