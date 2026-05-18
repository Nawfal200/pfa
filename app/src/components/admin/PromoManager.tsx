import { useState, useEffect } from 'react';
import { getPromoCodes, createPromoCode, deletePromoCode, updatePromoCode } from '../../lib/database';
import type { PromoCode } from '../../types';
import './PromoManager.css';

const PromoManager = () => {
    const [promos, setPromos] = useState<PromoCode[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [newPromo, setNewPromo] = useState<{
        code: string;
        discount_type: 'percent' | 'fixed';
        discount_value: number;
        min_order_amount: number;
        active: boolean;
    }>({
        code: '',
        discount_type: 'percent',
        discount_value: 0,
        min_order_amount: 0,
        active: true,
    });

    useEffect(() => {
        loadPromos();
    }, []);

    const loadPromos = async () => {
        setLoading(true);
        try {
            const data = await getPromoCodes();
            setPromos(data);
        } catch (error: unknown) {
            console.error('Error loading promos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleActive = async (id: string, currentStatus: boolean) => {
        try {
            await updatePromoCode(id, { active: !currentStatus });
            setPromos(promos.map(p => p.id === id ? { ...p, active: !currentStatus } : p));
        } catch (error: unknown) {
            const msg = (error as { message?: string }).message || 'Erreur lors de la mise à jour';
            alert(msg);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Supprimer ce code promo ?')) {
            try {
                await deletePromoCode(id);
                setPromos(promos.filter(p => p.id !== id));
            } catch (error: unknown) {
                const msg = (error as { message?: string }).message || 'Erreur lors de la suppression';
                alert(msg);
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const created = await createPromoCode(newPromo);
            if (created) {
                setPromos([created, ...promos]);
                setShowForm(false);
                setNewPromo({
                    code: '',
                    discount_type: 'percent',
                    discount_value: 0,
                    min_order_amount: 0,
                    active: true,
                });
            }
        } catch (error: unknown) {
            const msg = (error as { message?: string }).message || 'Erreur lors de la création';
            alert(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="promo-manager">
            <div className="section-header">
                <h2>Codes Promo</h2>
                <button className="add-btn" onClick={() => setShowForm(!showForm)}>
                    {showForm ? 'Annuler' : '+ Nouveau Code'}
                </button>
            </div>

            {loading ? (
                <div className="loading">Chargement...</div>
            ) : (
                <>
                    {showForm && (
                        <div className="promo-form-container card animate-fadeIn">
                            <form onSubmit={handleSubmit} className="promo-form">
                                <div className="form-group">
                                    <label>Code</label>
                                    <input
                                        type="text"
                                        className="input"
                                        placeholder="EX: ETE2024"
                                        value={newPromo.code}
                                        onChange={e => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                                        required
                                    />
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Type de remise</label>
                                        <select
                                            className="input"
                                            value={newPromo.discount_type}
                                            onChange={e => setNewPromo({ ...newPromo, discount_type: e.target.value as PromoCode['discount_type'] })}
                                        >
                                            <option value="percent">Pourcentage (%)</option>
                                            <option value="fixed">Montant fixe (€)</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Valeur</label>
                                        <input
                                            type="number"
                                            className="input"
                                            value={newPromo.discount_value}
                                            onChange={e => setNewPromo({ ...newPromo, discount_value: parseFloat(e.target.value) })}
                                            required
                                            min="0"
                                        />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Min. Commande (€)</label>
                                    <input
                                        type="number"
                                        className="input"
                                        value={newPromo.min_order_amount}
                                        onChange={e => setNewPromo({ ...newPromo, min_order_amount: parseFloat(e.target.value) })}
                                        min="0"
                                    />
                                </div>
                                <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                                    {submitting ? 'Création...' : 'Créer le code'}
                                </button>
                            </form>
                        </div>
                    )}

                    <div className="promo-list">
                        {promos.length === 0 ? (
                            <p className="no-promos">Aucun code promo actif.</p>
                        ) : (
                            promos.map(promo => (
                                <div key={promo.id} className={`promo-item-card ${!promo.active ? 'inactive' : ''}`}>
                                    <div className="promo-info">
                                        <span className="promo-code-tag">{promo.code}</span>
                                        <span className="promo-details">
                                            {promo.discount_value}{promo.discount_type === 'percent' ? '%' : '€'} de remise
                                            {promo.min_order_amount > 0 && ` dès ${promo.min_order_amount}€`}
                                        </span>
                                    </div>
                                    <div className="promo-actions">
                                        <button
                                            className={`toggle-btn ${promo.active ? 'active' : ''}`}
                                            onClick={() => handleToggleActive(promo.id, promo.active)}
                                        >
                                            {promo.active ? 'Actif' : 'Inactif'}
                                        </button>
                                        <button className="del-btn" onClick={() => handleDelete(promo.id)}>Supprimer</button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default PromoManager;
