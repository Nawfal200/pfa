import { useState } from 'react';
import { getPromoCode } from '../../lib/database';
import { useCart } from '../../contexts/CartContext';
import './PromoCode.css';

interface PromoCodeProps {
    onApply: (code: string, discount: { type: 'percentage' | 'fixed'; value: number }) => void;
    onRemove: () => void;
    appliedCode: string | null;
    discount?: number;
}

const PromoCode = ({ onApply, onRemove, appliedCode, discount = 0 }: PromoCodeProps) => {
    const { getTotal } = useCart();
    const [code, setCode] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleApply = async () => {
        const upperCode = code.trim().toUpperCase();

        if (!upperCode) {
            setError('Veuillez entrer un code promo');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const promo = await getPromoCode(upperCode);

            if (!promo) {
                setError('Code promo invalide');
                return;
            }

            if (!promo.active) {
                setError('Ce code promo n\'est plus actif');
                return;
            }

            if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
                setError('Ce code promo a expiré');
                return;
            }

            const total = getTotal();
            if (promo.min_order_amount && total < promo.min_order_amount) {
                setError(`Minimum de commande de ${promo.min_order_amount}€ requis pour ce code`);
                return;
            }

            onApply(upperCode, {
                type: promo.discount_type === 'percent' ? 'percentage' : 'fixed',
                value: promo.discount_value
            });
            setCode('');
        } catch (err) {
            console.error(err);
            setError('Erreur lors de la vérification du code');
        } finally {
            setLoading(false);
        }
    };

    const handleRemove = () => {
        onRemove();
        setCode('');
        setError(null);
    };

    if (appliedCode) {
        return (
            <div className="promo-applied">
                <div className="promo-success">
                    <span className="promo-icon"></span>
                    <div className="promo-info">
                        <span className="promo-code-text">{appliedCode}</span>
                        <span className="promo-discount">-{discount.toFixed(2)} € de réduction</span>
                    </div>
                    <button className="promo-remove" onClick={handleRemove} aria-label="Retirer le code promo">
                        ✕
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="promo-code">
            <div className="promo-input-group">
                <input
                    type="text"
                    className="promo-input"
                    placeholder="Code promo"
                    value={code}
                    onChange={(e) => {
                        setCode(e.target.value.toUpperCase());
                        setError(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleApply()}
                />
                <button
                    className="promo-btn"
                    onClick={handleApply}
                    disabled={loading || !code.trim()}
                >
                    {loading ? '...' : 'Appliquer'}
                </button>
            </div>
            {error && <p className="promo-error">{error}</p>}
        </div>
    );
};

export default PromoCode;
