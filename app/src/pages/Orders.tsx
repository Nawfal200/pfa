import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import Header from '../components/Header';
import { useAuth } from '../contexts/AuthContext';
import { getUserOrders, getAllOrders } from '../lib/database';
import OrderTracking from '../components/OrderTracking';
import OrderFilters from '../components/chef/OrderFilters';
import OrderNotifications from '../components/chef/OrderNotifications';
import { useToast } from '../components/ui/Toast';
import { useCart } from '../contexts/CartContext';
import type { Order } from '../types';
import './Orders.css';

const Orders = () => {
  const { t, i18n } = useTranslation();
  const { user, isChef } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      let data: Order[];

      // Si c'est un chef, charger toutes les commandes, sinon seulement celles de l'utilisateur
      if (user && isChef) {
        data = await getAllOrders();
      } else if (user) {
        data = await getUserOrders(user.id);
      } else {
        data = [];
      }

      // Transformer les données Supabase en format Order
      const transformedOrders: Order[] = data.map((order: Order) => ({
        id: order.id,
        user_id: order.user_id,
        order_number: order.order_number || `CMD-${order.id.slice(-8).toUpperCase()}`,
        items: order.items,
        total: order.total,
        status: order.status,
        created_at: order.created_at,
        delivery_address: order.delivery_address,
        delivery_date: order.delivery_date,
      }));

      setOrders(transformedOrders);
      setFilteredOrders(transformedOrders); // Initialiser les commandes filtrées
    } catch (err: unknown) {
      console.error(t('orders.logs.loadError'), err);
      setOrders([]);
      setFilteredOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user, isChef]);

  // Gérer les nouvelles commandes en temps réel
  const handleNewOrder = useCallback((newOrder: Order) => {
    setOrders(prev => [newOrder, ...prev]);
    // Les filtres seront appliqués automatiquement
  }, []);

  useEffect(() => {
    if (user) {
      loadOrders();

      // Mettre en place la souscription temps réel
      const subscription = supabase
        .channel('orders-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'orders',
            filter: isChef ? undefined : `user_id=eq.${user.id}`,
          },
          () => {
            loadOrders(); // Recharger quand il y a un changement
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [user, isChef, loadOrders]);



  const getStatusLabel = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return t('orders.status.pending');
      case 'awaiting_quote':
        return t('orders.status.awaiting_quote');
      case 'quote_ready':
        return t('orders.status.quote_ready');
      case 'confirmed':
        return t('orders.status.confirmed');
      case 'preparing':
        return t('orders.status.preparing');
      case 'ready':
        return t('orders.status.ready');
      case 'delivered':
        return t('orders.status.delivered');
      case 'cancelled':
        return t('orders.status.cancelled');
      default:
        return status;
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return '#ffc107';
      case 'awaiting_quote':
        return '#9c27b0';
      case 'quote_ready':
        return '#4caf50';
      case 'confirmed':
        return '#2196f3';
      case 'preparing':
        return '#673ab7';
      case 'ready':
        return '#00bcd4';
      case 'delivered':
        return '#4caf50';
      case 'cancelled':
        return '#f44336';
      default:
        return '#9e9e9e';
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: Order['status']) => {
    if (!isChef) return;

    setLoading(true);
    try {
      const { updateOrderStatus } = await import('../lib/database');
      await updateOrderStatus(orderId, newStatus);
      showToast(t('orders.messages.statusUpdated', { status: getStatusLabel(newStatus) }), 'success');
      loadOrders(); // Recharger les commandes
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || t('orders.messages.genericError');
      alert(t('orders.messages.updateError', { message: msg }));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuote = async (orderId: string) => {
    const price = parseFloat(quotePrices[orderId]);
    if (isNaN(price) || price <= 0) {
      showToast(t('orders.messages.invalidPrice'), 'error');
      return;
    }

    setLoading(true);
    try {
      const { updateOrderQuote } = await import('../lib/database');
      await updateOrderQuote(orderId, price);
      showToast(t('orders.messages.quoteSent'), 'success');
      loadOrders();
    } catch (err) {
      showToast(t('orders.messages.quoteError'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSetInProgress = (orderId: string) => {
    handleStatusChange(orderId, 'preparing');
  };

  const handleSetDone = (orderId: string) => {
    handleStatusChange(orderId, 'ready');
  };

  const handleReorder = (order: Order) => {
    if (!order.items || order.items.length === 0) {
      return;
    }
    order.items.forEach(item => {
      if (item.product) {
        addToCart(item.product, item.quantity);
      }
    });
    showToast(t('orders.messages.reorderAdded'), 'success');
  };

  const exportCSV = () => {
      const headers = [
        t('orders.csv.number'),
        t('orders.csv.date'),
        t('orders.csv.total'),
        t('orders.csv.status'),
        t('orders.csv.delivery'),
        t('orders.csv.address')
      ];
    const csvContent = [
      headers.join(','),
      ...filteredOrders.map(o => [
        o.order_number,
        new Date(o.created_at).toLocaleDateString(),
        o.total,
        getStatusLabel(o.status),
        o.delivery_date || '',
        `"${(o.delivery_address || '').replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `orders_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (!user) {
    return (
      <div className="orders-page">
        <Header />
        <div className="orders-container">
          <div className="no-auth">
            <h2>{t('orders.authRequired')}</h2>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="orders-page">
        <Header />
        <div className="orders-container">
          <div className="loading">{t('common.loading')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <Header />
      <div className="orders-container">
        {/* Notifications en temps réel pour le chef */}
        {isChef && <OrderNotifications onNewOrder={handleNewOrder} />}

        <div className="orders-header">
          <div className="orders-title-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h1 className="orders-title" style={{ margin: 0 }}>
              {isChef ? t('orders.titles.chef') : t('orders.titles.client')}
            </h1>
            {isChef && (
              <button className="btn-export-orders" onClick={exportCSV} style={{ 
                background: 'white', 
                border: '1px solid var(--color-primary)', 
                color: 'var(--color-primary)',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 600
              }}>
                {t('orders.actions.exportCsv')}
              </button>
            )}
          </div>
          {isChef && orders.length > 0 && (
            <div className="orders-stats">
              <span className="stat-item">
                {t('orders.stats.total')}: <strong>{orders.length}</strong>
              </span>
              <span className="stat-item">
                {t('orders.stats.pending')}: <strong>{orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Filtres pour le chef */}
        {isChef && orders.length > 0 && (
          <OrderFilters
            orders={orders}
            onFilteredOrdersChange={setFilteredOrders}
          />
        )}

        {(isChef ? filteredOrders : orders).length === 0 ? (
          <div className="no-orders">
            <h2>{isChef ? t('orders.empty.chefTitle') : t('orders.empty.clientTitle')}</h2>
            <p>
              {isChef
                ? t('orders.empty.chefText')
                : t('orders.empty.clientText')}
            </p>
          </div>
        ) : (
          <div className="orders-list">
            {(isChef ? filteredOrders : orders).map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-header">
                  <div className="order-info">
                    <h3 className="order-id">
                      {t('orders.orderLabel')} {order.order_number || `#${order.id.slice(-8)}`}
                    </h3>
                    <p className="order-date">
                      {new Date(order.created_at).toLocaleDateString(i18n.language.startsWith('en') ? 'en-GB' : 'fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div
                    className="order-status"
                    style={{ backgroundColor: getStatusColor(order.status) }}
                  >
                    {getStatusLabel(order.status)}
                  </div>
                </div>

                <div className="order-tracking-wrapper" style={{ margin: 'var(--spacing-4) 0' }}>
                  <OrderTracking order={order} />
                </div>

                <div className="order-items">
                  <h4>{t('orders.itemsTitle')}</h4>
                  {order.items.map((item, index) => (
                    <div key={index} className="order-item">
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="order-item-image"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/croiss.jpeg';
                        }}
                      />
                      <div className="order-item-info">
                        <span className="order-item-name">{item.product.name}</span>
                        <span className="order-item-quantity">x{item.quantity}</span>
                      </div>
                      <span className="order-item-price">
                        {item.product.price === 0 ? t('orders.quote') : `${(item.product.price * item.quantity).toFixed(2)} €`}
                      </span>
                    </div>
                  ))}

                  {/* Modèle IA si présent */}
                  {order.customization?.aiImageUrl && (
                    <div className="order-ai-model" style={{ 
                      marginTop: '1rem', 
                      padding: '1rem', 
                      background: '#f9f9f9', 
                      borderRadius: '12px',
                      border: '1px solid #eee'
                    }}>
                      <h4 style={{ marginBottom: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                        {t('orders.aiModelTitle')}
                      </h4>
                      <div style={{ borderRadius: '8px', overflow: 'hidden', border: '1px solid #ddd' }}>
                        <img 
                          src={order.customization.aiImageUrl} 
                          alt="Modèle IA" 
                          style={{ width: '100%', maxHeight: '250px', objectFit: 'contain', display: 'block' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="order-footer">
                  <div className="order-details">
                    {order.delivery_address && (
                      <p>
                        <strong>{t('orders.labels.address')}:</strong> {order.delivery_address}
                      </p>
                    )}
                    {order.delivery_date && (
                      <p>
                        <strong>{t('orders.labels.deliveryDate')}:</strong>{' '}
                        {new Date(order.delivery_date).toLocaleDateString(i18n.language.startsWith('en') ? 'en-GB' : 'fr-FR')}
                      </p>
                    )}
                    {isChef && (
                      <p>
                        <strong>{t('orders.labels.clientId')}:</strong> {order.user_id.slice(0, 8)}...
                      </p>
                    )}
                  </div>
                  <div className="order-total">
                    <strong>
                      {t('orders.labels.total')}: {order.status === 'awaiting_quote' ? t('orders.status.awaiting_quote_short') : `${order.total.toFixed(2)} €`}
                    </strong>
                  </div>
                  {!isChef && (
                    <div className="order-actions">
                      {order.status === 'quote_ready' ? (
                        <button
                          className="order-action-btn pay-btn"
                          onClick={() => navigate('/checkout', { state: { orderId: order.id } })}
                          style={{ background: 'var(--color-primary)', color: 'white' }}
                        >
                          {t('orders.actions.payOrder')}
                        </button>
                      ) : (
                        <button
                          className="order-action-btn reorder-btn"
                          onClick={() => handleReorder(order)}
                          disabled={loading}
                        >
                          {t('orders.actions.reorder')}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Boutons de gestion pour le chef */}
                {isChef && (
                  <div className="order-actions">
                    {order.status === 'awaiting_quote' && (
                      <div className="quote-action-container" style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', marginBottom: '10px' }}>
                        <input
                          type="number"
                          placeholder={t('orders.actions.quotePricePlaceholder')}
                          value={quotePrices[order.id] || ''}
                          onChange={(e) => setQuotePrices(prev => ({ ...prev, [order.id]: e.target.value }))}
                          style={{
                            padding: '0.5rem',
                            borderRadius: '8px',
                            border: '1px solid #ddd',
                            flex: 1
                          }}
                        />
                        <button
                          className="order-action-btn done-btn"
                          onClick={() => handleUpdateQuote(order.id)}
                          disabled={loading}
                          style={{ margin: 0 }}
                        >
                          {t('orders.actions.validateQuote')}
                        </button>
                      </div>
                    )}
                    {order.status === 'pending' || order.status === 'confirmed' ? (
                      <button
                        className="order-action-btn in-progress-btn"
                        onClick={() => handleSetInProgress(order.id)}
                        disabled={loading}
                      >
                        {t('orders.actions.inProgress')}
                      </button>
                    ) : null}
                    {order.status === 'preparing' || order.status === 'ready' ? (
                      <button
                        className="order-action-btn done-btn"
                        onClick={() => handleSetDone(order.id)}
                        disabled={loading || order.status === 'ready'}
                      >
                        {t('orders.actions.complete')}
                      </button>
                    ) : null}
                    {order.status === 'ready' && (
                      <button
                        className="order-action-btn delivered-btn"
                        onClick={() => handleStatusChange(order.id, 'delivered')}
                        disabled={loading}
                      >
                        {t('orders.actions.markDelivered')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
