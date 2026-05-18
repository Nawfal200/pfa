import { useTranslation } from 'react-i18next';
import type { Order } from '../types';
import './OrderTracking.css';

interface OrderTrackingProps {
    order: Order;
}

const OrderTracking = ({ order }: OrderTrackingProps) => {
    const { t } = useTranslation();
    const statuses = [
        { id: 'pending', label: t('orderTracking.status.pending'), icon: '', description: t('orderTracking.desc.pending') },
        { id: 'confirmed', label: t('orderTracking.status.confirmed'), icon: '', description: t('orderTracking.desc.confirmed') },
        { id: 'preparing', label: t('orderTracking.status.preparing'), icon: '', description: t('orderTracking.desc.preparing') },
        { id: 'ready', label: t('orderTracking.status.ready'), icon: '', description: t('orderTracking.desc.ready') },
        { id: 'delivered', label: t('orderTracking.status.delivered'), icon: '', description: t('orderTracking.desc.delivered') },
    ];
    const currentIndex = statuses.findIndex(s => s.id === order.status);
    const isCancelled = order.status === 'cancelled';

    if (isCancelled) {
        return (
            <div className="order-tracking cancelled">
                <div className="tracking-header">
                    <span className="tracking-icon cancelled"></span>
                    <div className="tracking-info">
                        <h4>{t('orderTracking.cancelledTitle')}</h4>
                        <p>{t('orderTracking.cancelledText')}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="order-tracking">
            <div className="tracking-header">
                <h4>{t('orderTracking.title')}</h4>
                <span className="tracking-number">#{order.order_number || order.id.slice(0, 8)}</span>
            </div>

            <div className="tracking-timeline">
                {statuses.map((status, index) => {
                    const isCompleted = index <= currentIndex;
                    const isCurrent = index === currentIndex;

                    return (
                        <div
                            key={status.id}
                            className={`timeline-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                        >
                            <div className="step-marker">
                                <span className="step-icon"></span>
                                {index < statuses.length - 1 && <div className="step-line" />}
                            </div>
                            <div className="step-content">
                                <span className="step-label">{status.label}</span>
                                {isCurrent && <span className="step-desc">{status.description}</span>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {order.delivery_date && (
                <div className="tracking-delivery">
                    <span className="delivery-icon"></span>
                    <span>{t('orderTracking.delivery', { date: order.delivery_date })}</span>
                </div>
            )}
        </div>
    );
};

export default OrderTracking;
