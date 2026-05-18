import { useState } from 'react';
import { updateOrderStatus, updateOrderQuote } from '../../lib/database';
import { useToast } from '../ui/Toast';
import type { Order } from '../../types';
import './OrderPreparationWorkflow.css';

interface OrderPreparationWorkflowProps {
  orders: Order[];
  onOrderUpdate: () => void;
}

const OrderPreparationWorkflow = ({ orders, onOrderUpdate }: OrderPreparationWorkflowProps) => {
  const { showToast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [preparationNotes, setPreparationNotes] = useState<{ [key: string]: string }>({});
  const [quotePrice, setQuotePrice] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const workflowSteps = [
    { id: 'awaiting_quote', label: 'Devis à faire', color: '#9c27b0' },
    { id: 'pending', label: 'En attente', color: '#f59e0b' },
    { id: 'confirmed', label: 'Confirmée', color: '#3b82f6' },
    { id: 'preparing', label: 'En préparation', color: '#673ab7' },
    { id: 'ready', label: 'Prête', color: '#ff9800' },
    { id: 'delivered', label: 'Livrée', color: '#10b981' },
  ];

  const getOrderProgress = (order: Order) => {
    const stepIndex = workflowSteps.findIndex(step => step.id === order.status);
    return {
      currentStep: stepIndex >= 0 ? stepIndex : 0,
      steps: workflowSteps,
    };
  };

  const handleStatusChange = async (orderId: string, newStatus: Order['status']) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      showToast(`Commande mise à jour: ${workflowSteps.find(s => s.id === newStatus)?.label}`, 'success');
      onOrderUpdate();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Erreur lors de la mise à jour';
      showToast('Erreur lors de la mise à jour: ' + msg, 'error');
    }
  };

  const handleUpdateQuote = async (orderId: string) => {
    const price = parseFloat(quotePrice);
    if (isNaN(price) || price <= 0) {
      showToast('Veuillez entrer un prix valide', 'error');
      return;
    }

    setLoading(true);
    try {
      await updateOrderQuote(orderId, price);
      showToast('Devis envoyé au client !', 'success');
      setQuotePrice('');
      setSelectedOrder(null);
      onOrderUpdate();
    } catch (err) {
      showToast('Erreur lors de l\'envoi du devis', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getOrdersByStatus = (status: Order['status']) => {
    return orders.filter(order => order.status === status);
  };

  const getEstimatedPrepTime = (order: Order) => {
    const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    // Estimation: 15 minutes par article + 30 minutes de base
    return Math.max(30, totalItems * 15);
  };

  const getUrgentOrders = () => {
    const now = new Date();
    return orders.filter(order => {
      if (order.status === 'delivered' || order.status === 'cancelled') return false;
      if (!order.delivery_date) return false;
      
      // Extraire la date de livraison
      const deliveryDateStr = order.delivery_date.split('(')[0].trim();
      const deliveryDate = new Date(deliveryDateStr);
      const hoursUntilDelivery = (deliveryDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      return hoursUntilDelivery < 24 && hoursUntilDelivery > 0;
    });
  };

  const urgentOrders = getUrgentOrders();

  return (
    <div className="order-preparation-workflow">
      <div className="workflow-header">
        <h2>Workflow de Préparation</h2>
        {urgentOrders.length > 0 && (
          <div className="urgent-badge">
            {urgentOrders.length} commande(s) urgente(s)
          </div>
        )}
      </div>

      {/* Vue Kanban */}
      <div className="kanban-board">
        {workflowSteps.map((step) => {
          const stepOrders = getOrdersByStatus(step.id as Order['status']);
          
          return (
            <div key={step.id} className="kanban-column">
              <div className="kanban-header" style={{ borderColor: step.color }}>
                <div className="kanban-header-content">
                  <span className="kanban-title">{step.label}</span>
                  <span className="kanban-count">{stepOrders.length}</span>
                </div>
              </div>
              
              <div className="kanban-cards">
                {stepOrders.map((order) => {
                  const progress = getOrderProgress(order);
                  const isUrgent = urgentOrders.some(o => o.id === order.id);
                  
                  return (
                    <div
                      key={order.id}
                      className={`kanban-card ${isUrgent ? 'urgent' : ''} ${selectedOrder?.id === order.id ? 'selected' : ''}`}
                      onClick={() => setSelectedOrder(order)}
                    >
                      {isUrgent && <div className="urgent-indicator">URGENT</div>}
                      
                      <div className="card-header">
                        <div className="order-number">
                          #{order.order_number || order.id.slice(0, 8)}
                        </div>
                        <div className="order-total">
                          {order.total.toFixed(2)} €
                        </div>
                      </div>

                      {/* Aperçu Image IA si présent */}
                      {order.customization?.aiImageUrl && (
                        <div className="card-ai-preview" style={{ 
                          width: '100%', 
                          height: '100px', 
                          borderRadius: '8px', 
                          overflow: 'hidden', 
                          marginBottom: '0.75rem',
                          border: '1px solid #eee'
                        }}>
                          <img 
                            src={order.customization.aiImageUrl} 
                            alt="Aperçu IA" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>
                      )}
                      
                      <div className="card-items">
                        {order.items.slice(0, 2).map((item, idx) => (
                          <div key={idx} className="card-item">
                            {item.quantity}x {item.product.name}
                          </div>
                        ))}
                        {order.items.length > 2 && (
                          <div className="card-item-more">
                            +{order.items.length - 2} autre(s)
                          </div>
                        )}
                      </div>
                      
                      <div className="card-footer">
                        <div className="card-date">
                          {new Date(order.created_at).toLocaleDateString('fr-FR')}
                        </div>
                        {order.delivery_date && (
                          <div className="card-delivery">
                            {order.delivery_date.split('(')[0].trim()}
                          </div>
                        )}
                      </div>
                      
                      {/* Personnalisation */}
                      {order.customization && (
                        <div className="card-customization">
                          {order.customization.cakeMessage && (
                            <div className="custom-badge">Message</div>
                          )}
                          {order.customization.allergies && order.customization.allergies.length > 0 && (
                            <div className="custom-badge">Allergies</div>
                          )}
                          {order.customization.specialRequest && (
                            <div className="custom-badge">Spécial</div>
                          )}
                        </div>
                      )}
                      
                      {/* Barre de progression */}
                      <div className="progress-bar">
                        {progress.steps.map((s, idx) => (
                          <div
                            key={s.id}
                            className={`progress-step ${idx <= progress.currentStep ? 'completed' : ''} ${idx === progress.currentStep ? 'current' : ''}`}
                            style={{ backgroundColor: idx <= progress.currentStep ? s.color : '#e5e7eb' }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Panneau de détails */}
      {selectedOrder && (
        <div className="order-details-panel">
          <div className="panel-header">
            <h3>Détails de la commande #{selectedOrder.order_number || selectedOrder.id.slice(0, 8)}</h3>
            <button className="close-btn" onClick={() => setSelectedOrder(null)}>✕</button>
          </div>
          
          <div className="panel-content">
            {/* Informations générales */}
            <div className="detail-section">
              <h4>Informations</h4>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Statut:</span>
                  <span className="detail-value">
                    {workflowSteps.find(s => s.id === selectedOrder.status)?.label}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Total:</span>
                  <span className="detail-value">{selectedOrder.total.toFixed(2)} €</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Date de commande:</span>
                  <span className="detail-value">
                    {new Date(selectedOrder.created_at).toLocaleString('fr-FR')}
                  </span>
                </div>
                {selectedOrder.delivery_date && (
                  <div className="detail-item">
                    <span className="detail-label">Livraison:</span>
                    <span className="detail-value">{selectedOrder.delivery_date}</span>
                  </div>
                )}
                <div className="detail-item">
                  <span className="detail-label">Temps estimé:</span>
                  <span className="detail-value">{getEstimatedPrepTime(selectedOrder)} min</span>
                </div>
              </div>
            </div>

            {/* Articles */}
            <div className="detail-section">
              <h4>Articles ({selectedOrder.items.length})</h4>
              <div className="items-list">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="item-row">
                    <div className="item-info">
                      <span className="item-quantity">{item.quantity}x</span>
                      <span className="item-name">{item.product.name}</span>
                    </div>
                    <span className="item-price">
                      {(item.product.price * item.quantity).toFixed(2)} €
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Personnalisation */}
            {selectedOrder.customization && (
              <div className="detail-section">
                <h4>Personnalisation</h4>
                <div className="customization-details">
                  {selectedOrder.customization.cakeMessage && (
                    <div className="custom-item">
                      <strong>Message:</strong> "{selectedOrder.customization.cakeMessage}"
                    </div>
                  )}
                  {selectedOrder.customization.numberOfPortions && (
                    <div className="custom-item">
                      <strong>Parts:</strong> {selectedOrder.customization.numberOfPortions}
                    </div>
                  )}
                  {selectedOrder.customization.eventType && (
                    <div className="custom-item">
                      <strong>Événement:</strong> {selectedOrder.customization.eventType}
                    </div>
                  )}
                  {selectedOrder.customization.allergies && selectedOrder.customization.allergies.length > 0 && (
                    <div className="custom-item">
                      <strong>Allergies:</strong> {selectedOrder.customization.allergies.join(', ')}
                    </div>
                  )}
                  {selectedOrder.customization.specialRequest && (
                    <div className="custom-item special">
                      <strong>Demande spéciale:</strong>
                      <p>{selectedOrder.customization.specialRequest}</p>
                    </div>
                  )}
                  {selectedOrder.customization.aiImageUrl && (
                    <div className="custom-item ai-model" style={{ marginTop: '1rem' }}>
                      <strong>Modèle IA :</strong>
                      <div style={{ marginTop: '0.5rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid #eee' }}>
                        <img 
                          src={selectedOrder.customization.aiImageUrl} 
                          alt="Modèle IA" 
                          style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }} 
                          onClick={() => window.open(selectedOrder.customization?.aiImageUrl, '_blank')}
                        />
                      </div>
                      <p style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.25rem', textAlign: 'center' }}>
                        Cliquez pour agrandir
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Livraison */}
            {selectedOrder.delivery_address && (
              <div className="detail-section">
                <h4>Livraison</h4>
                <p className="delivery-address">{selectedOrder.delivery_address}</p>
              </div>
            )}

            {/* Notes de préparation */}
            <div className="detail-section">
              <h4>Notes de préparation</h4>
              <textarea
                className="preparation-notes"
                rows={4}
                placeholder="Ajoutez des notes pour cette commande..."
                value={preparationNotes[selectedOrder.id] || ''}
                onChange={(e) => setPreparationNotes({
                  ...preparationNotes,
                  [selectedOrder.id]: e.target.value
                })}
              />
            </div>

            {/* Actions */}
            <div className="detail-actions">
              {selectedOrder.status === 'awaiting_quote' && (
                <div className="quote-action-group" style={{ width: '100%', marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#9c27b0' }}>
                    💰 Définir le prix du devis
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="number"
                      placeholder="Prix en €"
                      className="quote-price-input"
                      value={quotePrice}
                      onChange={(e) => setQuotePrice(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #ddd'
                      }}
                    />
                    <button
                      className="action-btn confirm"
                      onClick={() => handleUpdateQuote(selectedOrder.id)}
                      disabled={loading}
                      style={{ background: '#9c27b0' }}
                    >
                      {loading ? 'Envoi...' : 'Envoyer Devis'}
                    </button>
                  </div>
                </div>
              )}
              {selectedOrder.status === 'pending' && (
                <button
                  className="action-btn confirm"
                  onClick={() => handleStatusChange(selectedOrder.id, 'confirmed')}
                >
                  Confirmer la commande
                </button>
              )}
              {(selectedOrder.status === 'confirmed' || selectedOrder.status === 'pending') && (
                <button
                  className="action-btn preparing"
                  onClick={() => handleStatusChange(selectedOrder.id, 'preparing')}
                >
                  Commencer la préparation
                </button>
              )}
              {selectedOrder.status === 'preparing' && (
                <button
                  className="action-btn ready"
                  onClick={() => handleStatusChange(selectedOrder.id, 'ready')}
                >
                  Marquer comme prête
                </button>
              )}
              {selectedOrder.status === 'ready' && (
                <button
                  className="action-btn delivered"
                  onClick={() => handleStatusChange(selectedOrder.id, 'delivered')}
                >
                  Marquer comme livrée
                </button>
              )}
              {selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                <button
                  className="action-btn cancel"
                  onClick={() => {
                    if (confirm('Êtes-vous sûr de vouloir annuler cette commande ?')) {
                      handleStatusChange(selectedOrder.id, 'cancelled');
                    }
                  }}
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderPreparationWorkflow;
