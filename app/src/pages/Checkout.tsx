import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Elements } from '@stripe/react-stripe-js';
import { stripePromise } from '../lib/stripe';
import Header from '../components/Header';
import PromoCode from '../components/checkout/PromoCode';
import PaymentForm from '../components/checkout/PaymentForm';
import ProductConfigurator from '../components/product/ProductConfigurator';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useChef } from '../hooks/useChef';
import { useToast } from '../components/ui/Toast';
import { createOrder, decrementProductStock, getOrderById, completeOrder } from '../lib/database';
import AICustomizer from '../components/product/AICustomizer';
import './Checkout.css';

type CheckoutStep = 'cart' | 'delivery' | 'payment' | 'confirm';

interface DeliveryInfo {
    address: string;
    city: string;
    postalCode: string;
    phone: string;
    date: string;
    timeSlot: string;
    notes: string;
}

// Options de personnalisation client
interface CustomizationInfo {
    cakeMessage: string;
    numberOfPortions: string;
    allergies: string[];
    eventType: '' | 'birthday' | 'wedding' | 'baptism' | 'corporate' | 'other';
    specialRequest: string;
    aiImageUrl?: string;
}

interface PaymentInfo {
    method: 'card' | 'cash_on_delivery';
    cardLast4?: string;
}

const TIME_SLOTS = [
    { id: 'morning', label: '10:00 - 12:00' },
    { id: 'afternoon', label: '14:00 - 16:00' },
    { id: 'evening', label: '16:00 - 18:00' },
];

const CheckoutContent = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const orderIdFromState = location.state?.orderId;
    
    const { items, updateQuantity, removeFromCart, clearCart, appliedPromo, applyPromoCode, removePromoCode, getDiscount, getFinalTotal } = useCart();
    const { user } = useAuth();
    const { isChef } = useChef();
    const { showToast } = useToast();

    const STEPS: { id: CheckoutStep; label: string }[] = [
        { id: 'cart', label: t('checkout.steps.cart') },
        { id: 'delivery', label: t('checkout.steps.delivery') },
        { id: 'payment', label: t('checkout.steps.payment') },
        { id: 'confirm', label: t('checkout.steps.confirm') },
    ];

    const [currentStep, setCurrentStep] = useState<CheckoutStep>('cart');
    const [loading, setLoading] = useState(false);
    const [existingOrder, setExistingOrder] = useState<any>(null);

    // Charger la commande existante si orderId est présent (cas d'un devis payé)
    useEffect(() => {
        if (orderIdFromState) {
            const loadExistingOrder = async () => {
                setLoading(true);
                try {
                    const order = await getOrderById(orderIdFromState);
                    if (order && order.status === 'quote_ready') {
                        setExistingOrder(order);
                        setCurrentStep('delivery'); // Passer directement à la livraison car le panier est déjà validé
                    } else {
                        showToast(t('checkout.errors.orderNotFound'), 'error');
                        navigate('/orders');
                    }
                } catch (error) {
                    showToast(t('checkout.errors.loadError'), 'error');
                } finally {
                    setLoading(false);
                }
            };
            loadExistingOrder();
        }
    }, [orderIdFromState, navigate, showToast, t]);

    // Pre-fill delivery info from user profile
    useEffect(() => {
        if (user?.user_metadata) {
            const { address, city, postal_code, phone } = user.user_metadata;
            setDeliveryInfo(prev => ({
                ...prev,
                address: address || prev.address,
                city: city || prev.city,
                postalCode: postal_code || prev.postalCode,
                phone: phone || prev.phone,
            }));
        }
    }, [user]);

    // Utiliser les items de la commande existante ou du panier
    const checkoutItems = existingOrder ? existingOrder.items : items;
    const checkoutTotal = existingOrder ? existingOrder.total : getFinalTotal();
    const isPayingQuote = !!existingOrder;

    const [deliveryInfo, setDeliveryInfo] = useState<DeliveryInfo>({
        address: '',
        city: '',
        postalCode: '',
        phone: '',
        date: '',
        timeSlot: '',
        notes: '',
    });

    const [paymentInfo, setPaymentInfo] = useState<PaymentInfo>({
        method: 'card',
    });

    const [acceptedTerms, setAcceptedTerms] = useState(false);

    // État de personnalisation client (compatible avec OrderCustomization)
    const [customization, setCustomization] = useState<CustomizationInfo>({
        cakeMessage: '',
        numberOfPortions: '',
        allergies: [],
        eventType: '',
        specialRequest: '',
    });

    if (isChef) {
        return (
            <div className="checkout-page">
                <Header />
                <main className="checkout-main">
                    <div className="container">
                        <div className="checkout-empty">
                            <span className="empty-icon"></span>
                            <h2>{t('checkout.chef.title')}</h2>
                            <p>{t('checkout.chef.text')}</p>
                            <button className="btn btn-primary btn-lg" onClick={() => navigate('/admin')}>
                                {t('checkout.chef.dashboard')}
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    // Get step index
    // const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);

    // Calculate delivery fee and totals
    const subtotalAfterDiscount = isPayingQuote && existingOrder ? existingOrder.total : getFinalTotal();
    const deliveryFee = subtotalAfterDiscount >= 50 ? 0 : 5;
    const finalTotal = subtotalAfterDiscount + deliveryFee;
    const discount = isPayingQuote ? (existingOrder.discount_amount || 0) : getDiscount();

    // Get minimum delivery date (24h from now)
    const getMinDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 1);
        return date.toISOString().split('T')[0];
    };

    // Validation
    const isDeliveryValid = () => {
        return (
            deliveryInfo.address.trim() !== '' &&
            deliveryInfo.city.trim() !== '' &&
            deliveryInfo.postalCode.trim() !== '' &&
            deliveryInfo.phone.trim() !== '' &&
            deliveryInfo.date !== '' &&
            deliveryInfo.timeSlot !== ''
        );
    };

    const isPaymentValid = () => {
        return paymentInfo.method === 'cash_on_delivery' || paymentInfo.method === 'card';
    };

    // Navigation
    const goToStep = (step: CheckoutStep) => {
        setCurrentStep(step);
    };

    const nextStep = () => {
        const stepOrder: CheckoutStep[] = ['cart', 'delivery', 'payment', 'confirm'];
        const currentIndex = stepOrder.indexOf(currentStep);
        if (currentIndex < stepOrder.length - 1) {
            setCurrentStep(stepOrder[currentIndex + 1]);
        }
    };

    const prevStep = () => {
        const stepOrder: CheckoutStep[] = ['cart', 'delivery', 'payment', 'confirm'];
        const currentIndex = stepOrder.indexOf(currentStep);
        if (currentIndex > 0) {
            // Si on paye un devis, on ne revient pas au panier
            if (isPayingQuote && stepOrder[currentIndex - 1] === 'cart') {
                return;
            }
            setCurrentStep(stepOrder[currentIndex - 1]);
        }
    };

    // Submit order
    const handleSubmitOrder = async (/* paymentId?: string */) => {
        if (!user) {
            showToast(t('checkout.errors.loginRequired'), 'error');
            navigate('/auth');
            return;
        }

        if (!acceptedTerms) {
            showToast(t('checkout.errors.termsRequired'), 'warning');
            return;
        }

        setLoading(true);

        try {
            if (isPayingQuote && existingOrder) {
                // Finaliser la commande existante (devis)
                await completeOrder(existingOrder.id, {
                    status: 'confirmed',
                    delivery_address: `${deliveryInfo.address}, ${deliveryInfo.postalCode} ${deliveryInfo.city}`,
                    delivery_date: `${deliveryInfo.date} (${TIME_SLOTS.find(s => s.id === deliveryInfo.timeSlot)?.label})`,
                    total: finalTotal // Inclure les frais de livraison
                });
            } else {
                // 1. Créer la commande
                await createOrder({
                    user_id: user.id,
                    items: items,
                    total: finalTotal,
                    status: paymentInfo.method === 'card' ? 'confirmed' : 'pending',
                    delivery_address: `${deliveryInfo.address}, ${deliveryInfo.postalCode} ${deliveryInfo.city}`,
                    delivery_date: `${deliveryInfo.date} (${TIME_SLOTS.find(s => s.id === deliveryInfo.timeSlot)?.label})`,
                    promo_code: appliedPromo?.code,
                    discount_amount: discount,
                    customization: {
                        cakeMessage: customization.cakeMessage || undefined,
                        numberOfPortions: customization.numberOfPortions ? parseInt(customization.numberOfPortions) : undefined,
                        allergies: customization.allergies.length > 0 ? customization.allergies : undefined,
                        eventType: customization.eventType ? customization.eventType : undefined,
                        specialRequest: customization.specialRequest || undefined,
                        aiImageUrl: customization.aiImageUrl || undefined
                    }
                });

                // 2. Mettre à jour les stocks pour chaque produit
                const stockUpdates = items.map(item => {
                    if (item.product.track_stock) {
                        return decrementProductStock(item.product.id, item.quantity);
                    }
                    return Promise.resolve(null);
                });

                await Promise.all(stockUpdates);
                
                // On vide le panier seulement pour une nouvelle commande
                // Pour un devis, le panier a déjà été vidé lors de la demande
                clearCart();
            }

            showToast(t('checkout.messages.success'), 'success');
            navigate('/orders');
        } catch (err: unknown) {
            const msg = (err as { message?: string }).message || t('checkout.messages.error');
            showToast(t('checkout.errors.errorPrefix') + msg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentSuccess = (paymentId: string) => {
        console.group('Paiement Stripe');
        console.info('Payment ID:', paymentId);
        console.groupEnd();
        showToast(t('checkout.messages.paymentSuccess'), 'success');
        nextStep(); // Go to confirmation step
    };

    // Redirect if cart is empty
    if (items.length === 0 && currentStep === 'cart') {
        return (
            <div className="checkout-page">
                <Header />
                <main className="checkout-main">
                    <div className="container">
                        <div className="checkout-empty">
                            <span className="empty-icon"></span>
                            <h2>{t('checkout.cart.empty')}</h2>
                            <p>{t('checkout.cart.emptyText')}</p>
                            <button className="btn btn-primary btn-lg" onClick={() => navigate('/shop')}>
                                {t('checkout.cart.viewShop')}
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <Header />

            <main className="checkout-main">
                <div className="container">
                    {/* Progress Steps */}
                    <div className="checkout-progress">
                        {STEPS.filter(step => !isPayingQuote || step.id !== 'cart').map((step, index, filteredSteps) => {
                            const originalIndex = STEPS.findIndex(s => s.id === step.id);
                            const isActive = currentStep === step.id;
                            const isCompleted = STEPS.findIndex(s => s.id === currentStep) > originalIndex;

                            return (
                                <div
                                    key={step.id}
                                    className={`progress-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`}
                                    onClick={() => isCompleted && goToStep(step.id)}
                                >
                                    <div className="step-indicator">
                                        <span className="step-number">{index + 1}</span>
                                    </div>
                                    <span className="step-label">{step.label}</span>
                                    {index < filteredSteps.length - 1 && <div className="step-connector" />}
                                </div>
                            );
                        })}
                    </div>

                    <div className="checkout-content">
                        {/* Step Content */}
                        <div className="checkout-step-content">
                            {/* STEP 1: Cart Review */}
                            {currentStep === 'cart' && (
                                <div className="step-cart animate-fadeIn">
                                    <h2 className="step-title">{t('checkout.cart.title')}</h2>

                                    <div className="cart-items-list">
                                        {items.map((item) => (
                                            <div key={item.product.id} className="checkout-item">
                                                <img
                                                    src={item.product.image_url}
                                                    alt={item.product.name}
                                                    className="item-image"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                                                    }}
                                                />
                                                <div className="item-details">
                                                    <h4 className="item-name">{item.product.name}</h4>
                                                    <p className="item-price">{item.product.price.toFixed(2)} €</p>
                                                </div>
                                                <div className="item-quantity">
                                                    <button
                                                        className="qty-btn"
                                                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                                    >
                                                        −
                                                    </button>
                                                    <span>{item.quantity}</span>
                                                    <button
                                                        className="qty-btn"
                                                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                                <div className="item-total">
                                                    {(item.product.price * item.quantity).toFixed(2)} €
                                                </div>
                                                <button
                                                    className="item-remove"
                                                    onClick={() => removeFromCart(item.product.id)}
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* STEP 2: Delivery */}
                            {currentStep === 'delivery' && (
                                <div className="step-delivery animate-fadeIn">
                                    <h2 className="step-title">{t('checkout.delivery.title')}</h2>

                                    <div className="delivery-form">
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="address">{t('checkout.delivery.address')}</label>
                                                <input
                                                    type="text"
                                                    id="address"
                                                    className="input"
                                                    placeholder={t('checkout.delivery.addressPlaceholder')}
                                                    value={deliveryInfo.address}
                                                    onChange={(e) => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className="form-row two-cols">
                                            <div className="form-group">
                                                <label htmlFor="postalCode">{t('checkout.delivery.postalCode')}</label>
                                                <input
                                                    type="text"
                                                    id="postalCode"
                                                    className="input"
                                                    placeholder={t('checkout.delivery.postalCodePlaceholder')}
                                                    value={deliveryInfo.postalCode}
                                                    onChange={(e) => setDeliveryInfo({ ...deliveryInfo, postalCode: e.target.value })}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="city">{t('checkout.delivery.city')}</label>
                                                <input
                                                    type="text"
                                                    id="city"
                                                    className="input"
                                                    placeholder={t('checkout.delivery.cityPlaceholder')}
                                                    value={deliveryInfo.city}
                                                    onChange={(e) => setDeliveryInfo({ ...deliveryInfo, city: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="phone">{t('checkout.delivery.phone')}</label>
                                            <input
                                                type="tel"
                                                id="phone"
                                                className="input"
                                                placeholder={t('checkout.delivery.phonePlaceholder')}
                                                value={deliveryInfo.phone}
                                                onChange={(e) => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="deliveryDate">{t('checkout.delivery.date')}</label>
                                            <input
                                                type="date"
                                                id="deliveryDate"
                                                className="input"
                                                min={getMinDate()}
                                                value={deliveryInfo.date}
                                                onChange={(e) => setDeliveryInfo({ ...deliveryInfo, date: e.target.value })}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label>{t('checkout.delivery.timeSlot')}</label>
                                            <div className="time-slots">
                                                {TIME_SLOTS.map((slot) => (
                                                    <button
                                                        key={slot.id}
                                                        type="button"
                                                        className={`time-slot ${deliveryInfo.timeSlot === slot.id ? 'active' : ''}`}
                                                        onClick={() => setDeliveryInfo({ ...deliveryInfo, timeSlot: slot.id })}
                                                    >
                                                        <span className="slot-label">{slot.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="notes">{t('checkout.delivery.notes')}</label>
                                            <textarea
                                                id="notes"
                                                className="input textarea"
                                                placeholder={t('checkout.delivery.notesPlaceholder')}
                                                value={deliveryInfo.notes}
                                                onChange={(e) => setDeliveryInfo({ ...deliveryInfo, notes: e.target.value })}
                                            />
                                        </div>

                                                <div className="checkout-divider" />

                                                {/* Personnalisation par IA */}
                                                <AICustomizer 
                                                    onImageGenerated={(imageUrl) => {
                                                        setCustomization(prev => ({ ...prev, aiImageUrl: imageUrl }));
                                                    }} 
                                                />

                                                <div className="checkout-divider" />

                                                {/* Configurateur de produits en temps réel */}
                                        {items.length > 0 && (
                                            <div className="customization-section luxury-bespoke">
                                                <div className="bespoke-header">
                                                    <h3 className="section-subtitle gold-text">{t('checkout.customization.title')}</h3>
                                                    <p className="bespoke-intro">{t('checkout.customization.subtitle')}</p>
                                                </div>
                                                
                                                {/* Afficher le configurateur pour le premier produit (ou permettre de choisir) */}
                                                {items[0] && (
                                                    <ProductConfigurator
                                                        product={items[0].product}
                                                        customization={{
                                                            cakeMessage: customization.cakeMessage || undefined,
                                                            numberOfPortions: customization.numberOfPortions ? parseInt(customization.numberOfPortions) : undefined,
                                                            allergies: customization.allergies.length ? customization.allergies : undefined,
                                                            eventType: customization.eventType ? customization.eventType : undefined,
                                                            specialRequest: customization.specialRequest || undefined,
                                                        }}
                                                        onCustomizationChange={(newCustomization) => {
                                                            setCustomization({
                                                                cakeMessage: newCustomization.cakeMessage || '',
                                                                numberOfPortions: newCustomization.numberOfPortions?.toString() || '',
                                                                allergies: newCustomization.allergies || [],
                                                                eventType: newCustomization.eventType || '',
                                                                specialRequest: newCustomization.specialRequest || '',
                                                            });
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* STEP 3: Payment */}
                            {currentStep === 'payment' && (
                                <div className="step-payment animate-fadeIn">
                                    <h2 className="step-title">{t('checkout.payment.title')}</h2>

                                    <div className="payment-methods">
                                        <label
                                            className={`payment-option ${paymentInfo.method === 'card' ? 'active' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="payment"
                                                value="card"
                                                checked={paymentInfo.method === 'card'}
                                                onChange={() => setPaymentInfo({ method: 'card' })}
                                            />
                                            <div className="payment-content">
                                                <span className="payment-icon"></span>
                                                <div className="payment-details">
                                                    <span className="payment-name">{t('checkout.payment.card')}</span>
                                                    <span className="payment-desc">{t('checkout.payment.cardDesc')}</span>
                                                </div>
                                                <span className="payment-badge secure">{t('checkout.payment.secure')}</span>
                                            </div>
                                        </label>

                                        <label
                                            className={`payment-option ${paymentInfo.method === 'cash_on_delivery' ? 'active' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="payment"
                                                value="cash_on_delivery"
                                                checked={paymentInfo.method === 'cash_on_delivery'}
                                                onChange={() => setPaymentInfo({ method: 'cash_on_delivery' })}
                                            />
                                            <div className="payment-content">
                                                <span className="payment-icon"></span>
                                                <div className="payment-details">
                                                    <span className="payment-name">{t('checkout.payment.cash')}</span>
                                                    <span className="payment-desc">{t('checkout.payment.cashDesc')}</span>
                                                </div>
                                            </div>
                                        </label>
                                    </div>

                                    {paymentInfo.method === 'card' && (
                                        <div className="card-form">
                                            <PaymentForm
                                                amount={finalTotal}
                                                onSuccess={handlePaymentSuccess}
                                                onError={(msg) => showToast(msg, 'error')}
                                                loading={loading}
                                                setLoading={setLoading}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STEP 4: Confirmation */}
                            {currentStep === 'confirm' && (
                                <div className="step-confirm animate-fadeIn">
                                    <h2 className="step-title">{t('checkout.confirm.title')}</h2>

                                    <div className="confirm-sections">
                                        {/* Items */}
                                        <div className="confirm-section">
                                            <h3>{t('checkout.confirm.itemsTitle', { count: checkoutItems.length })}</h3>
                                            <div className="confirm-items">
                                                {checkoutItems.map((item: any) => (
                                                    <div key={item.product.id} className="confirm-item">
                                                        <span>{item.quantity}x {item.product.name}</span>
                                                        <span>{item.product.price === 0 ? t('checkout.confirm.quote') : `${(item.product.price * item.quantity).toFixed(2)} €`}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Delivery */}
                                        <div className="confirm-section">
                                            <h3>{t('checkout.confirm.deliveryTitle')}</h3>
                                            <p className="confirm-address">
                                                {deliveryInfo.address}<br />
                                                {deliveryInfo.postalCode} {deliveryInfo.city}
                                            </p>
                                            <p className="confirm-date">
                                                {new Date(deliveryInfo.date).toLocaleDateString(t('common.locale') || 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                                                <br />
                                                {TIME_SLOTS.find(s => s.id === deliveryInfo.timeSlot)?.label}
                                            </p>
                                            <p className="confirm-phone">{deliveryInfo.phone}</p>
                                        </div>

                                        {/* Payment */}
                                        <div className="confirm-section">
                                            <h3>{t('checkout.confirm.paymentTitle')}</h3>
                                            <p>{paymentInfo.method === 'card' ? t('checkout.payment.card') : t('checkout.payment.cash')}</p>
                                        </div>
                                    </div>

                                    {/* Terms */}
                                    <label className="terms-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={acceptedTerms}
                                            onChange={(e) => setAcceptedTerms(e.target.checked)}
                                        />
                                        <span>
                                            {t('checkout.payment.terms')} <a href="#" onClick={(e) => e.preventDefault()}>{t('checkout.payment.termsLink')}</a>
                                        </span>
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Order Summary Sidebar */}
                        <div className="checkout-summary">
                            <h3 className="summary-title">{t('checkout.summary.title')}</h3>

                            <div className="summary-items">
                                {checkoutItems.map((item: any) => (
                                    <div key={item.product.id} className="summary-item-row">
                                        <div className="item-info">
                                            <span className="item-name">{item.product.name}</span>
                                            <span className="item-qty">x{item.quantity}</span>
                                        </div>
                                        <span className="item-price">
                                            {item.product.price === 0 ? t('checkout.summary.toDefine') : `${(item.product.price * item.quantity).toFixed(2)} €`}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="summary-lines">
                                <div className="summary-line">
                                    <span>{t('checkout.summary.itemsCount', { count: checkoutItems.reduce((acc: number, i: any) => acc + i.quantity, 0) })}</span>
                                    <span>{checkoutTotal.toFixed(2)} €</span>
                                </div>
                                {!isPayingQuote && discount > 0 && (
                                    <div className="summary-line discount">
                                        <span>{t('checkout.summary.discount', { code: appliedPromo?.code })}</span>
                                        <span className="discount-value">-{discount.toFixed(2)} €</span>
                                    </div>
                                )}
                                <div className="summary-line">
                                    <span>{t('checkout.cart.deliveryFee')}</span>
                                    <span className={deliveryFee === 0 ? 'free' : ''}>
                                        {deliveryFee === 0 ? t('checkout.summary.free') : `${deliveryFee.toFixed(2)} €`}
                                    </span>
                                </div>
                                {!isPayingQuote && deliveryFee > 0 && (
                                    <p className="free-delivery-note">
                                        {t('checkout.summary.freeDeliveryNote', { amount: (50 - subtotalAfterDiscount).toFixed(2) })}
                                    </p>
                                )}
                            </div>

                            {/* Promo Code */}
                            {!isPayingQuote && (
                                <PromoCode
                                    onApply={applyPromoCode}
                                    onRemove={removePromoCode}
                                    appliedCode={appliedPromo?.code || null}
                                    discount={discount}
                                />
                            )}

                            <div className="summary-total">
                                <span>{t('checkout.summary.total')}</span>
                                <span>{(checkoutTotal + deliveryFee).toFixed(2)} €</span>
                            </div>

                            {/* Navigation Buttons */}
                            <div className="checkout-actions">
                                {currentStep !== 'cart' && (!isPayingQuote || currentStep !== 'delivery') && (
                                    <button className="btn btn-secondary" onClick={prevStep}>
                                        {t('checkout.actions.back')}
                                    </button>
                                )}

                                {currentStep === 'cart' && (
                                    <button className="btn btn-primary btn-lg" onClick={nextStep}>
                                        {t('checkout.actions.continue')}
                                    </button>
                                )}

                                {currentStep === 'delivery' && (
                                    <button
                                        className="btn btn-primary btn-lg"
                                        onClick={nextStep}
                                        disabled={!isDeliveryValid()}
                                    >
                                        {t('checkout.actions.nextPayment')}
                                    </button>
                                )}

                                {currentStep === 'payment' && paymentInfo.method === 'cash_on_delivery' && (
                                    <button
                                        className="btn btn-primary btn-lg"
                                        onClick={nextStep}
                                        disabled={!isPaymentValid()}
                                    >
                                        {t('checkout.actions.verifyOrder')}
                                    </button>
                                )}

                                {currentStep === 'confirm' && (
                                    <button
                                        className="btn btn-accent btn-lg"
                                        onClick={() => handleSubmitOrder()}
                                        disabled={loading || !acceptedTerms}
                                    >
                                        {loading ? t('checkout.actions.processing') : t('checkout.actions.confirm', { amount: finalTotal.toFixed(2) })}
                                    </button>
                                )}
                            </div>

                            {/* Security badges */}
                            <div className="security-badges">
                                <span>{t('checkout.security.securePayment')}</span>
                                <span>{t('checkout.security.carefulDelivery')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const Checkout = () => {
    return (
        <Elements stripe={stripePromise}>
            <CheckoutContent />
        </Elements>
    );
};

export default Checkout;
