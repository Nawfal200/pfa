import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    CardElement,
    useStripe,
    useElements,
} from '@stripe/react-stripe-js';
import './PaymentForm.css';

interface PaymentFormProps {
    amount: number;
    onSuccess: (paymentId: string) => void;
    onError: (message: string) => void;
    loading: boolean;
    setLoading: (loading: boolean) => void;
}

const PaymentForm = ({ amount, onSuccess, onError, loading, setLoading }: PaymentFormProps) => {
    const { t } = useTranslation();
    const stripe = useStripe();
    const elements = useElements();
    const [cardError, setCardError] = useState<string | null>(null);
    const [isCardComplete, setIsCardComplete] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!stripe || !elements) {
            return;
        }

        const cardElement = elements.getElement(CardElement);
        if (!cardElement) return;

        if (!isCardComplete) {
            setCardError(t('paymentForm.errors.cardIncomplete'));
            return;
        }

        setLoading(true);
        setCardError(null);

        try {
            // Dans une application réelle, nous appellerions stripe.confirmCardPayment avec un clientSecret
            // Pour ce projet, nous utilisons stripe.createPaymentMethod pour VALIDER la carte côté Stripe
            // Cela renverra une erreur si la carte est invalide (numéro faux, date expirée, etc.)
            const { error, paymentMethod } = await stripe.createPaymentMethod({
                type: 'card',
                card: cardElement,
            });

            if (error) {
                console.error('[Stripe Error]', error);
                const msg = error.message || t('paymentForm.errors.cardDeclined');
                setCardError(msg);
                onError(msg);
                setLoading(false);
            } else {
                console.info('[Stripe Success]', paymentMethod);
                // Simulation d'un délai de traitement
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // En mode test/démo, on accepte le paiement si Stripe a pu créer le PaymentMethod
                onSuccess(paymentMethod.id);
            }
        } catch (err) {
            console.error('[Payment Error]', err);
            const msg = t('paymentForm.errors.processing');
            setCardError(msg);
            onError(msg);
            setLoading(false);
        }
    };

    return (
        <div className="payment-form-container">
            <form onSubmit={handleSubmit} id="payment-form">
                <label htmlFor="card-element">{t('paymentForm.cardInfo')}</label>
                <div className="card-element-wrapper">
                    <CardElement
                        id="card-element"
                        options={{
                            style: {
                                base: {
                                    fontSize: '16px',
                                    color: '#432927',
                                    '::placeholder': {
                                        color: '#aab7c4',
                                    },
                                    fontFamily: 'Inter, system-ui, sans-serif',
                                },
                                invalid: {
                                    color: '#dc3545',
                                },
                            },
                        }}
                        onChange={(e) => {
                            setCardError(e.error ? e.error.message : null);
                            setIsCardComplete(e.complete);
                        }}
                    />
                </div>

                {cardError && <div className="card-error" role="alert">{cardError}</div>}

                <p className="payment-note">
                    <span className="secure-badge">🔒</span> {t('paymentForm.secureNote')}
                </p>

                <button
                    className="btn btn-primary btn-lg w-full"
                    disabled={!stripe || loading || !isCardComplete}
                    type="submit"
                >
                    {loading ? t('paymentForm.processing') : t('paymentForm.pay', { amount: amount.toFixed(2) })}
                </button>
            </form>
        </div>
    );
};

export default PaymentForm;
