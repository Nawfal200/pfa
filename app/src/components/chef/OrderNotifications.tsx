import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import type { Order } from '../../types';
import './OrderNotifications.css';

interface OrderNotificationsProps {
  onNewOrder: (order: Order) => void;
}

const OrderNotifications = ({ onNewOrder }: OrderNotificationsProps) => {
  const { showToast } = useToast();
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  useEffect(() => {
    // Souscrire aux changements de commandes en temps réel
    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          const newOrder = payload.new as Order;
          
          // Vérifier que c'est une nouvelle commande (pas une mise à jour)
          if (newOrder.id !== lastOrderId) {
            setLastOrderId(newOrder.id);
            
            // Transformer en format Order
            const order: Order = {
              id: newOrder.id,
              user_id: newOrder.user_id,
              order_number: newOrder.order_number,
              items: newOrder.items,
              total: newOrder.total,
              status: newOrder.status,
              created_at: newOrder.created_at,
              delivery_address: newOrder.delivery_address,
              delivery_date: newOrder.delivery_date,
            };

            // Notifier le parent
            onNewOrder(order);

            // Afficher une notification toast
            showToast(
              `🆕 Nouvelle commande ${order.order_number || `#${order.id.slice(-8)}`} - ${order.total.toFixed(2)} €`,
              'success'
            );

            // Jouer un son de notification (Web Audio API)
            try {
              const AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof window.AudioContext }).webkitAudioContext;
              if (AudioContext) {
                const audioContext = new AudioContext();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.value = 800;
                oscillator.type = 'sine';
                
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
              }
            } catch (error) {
              // Ignorer les erreurs audio (autoplay peut être bloqué)
              console.debug('Impossible de jouer le son de notification:', error);
            }

            // Notification du navigateur (si autorisée)
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Nouvelle commande', {
                body: `Commande ${order.order_number || `#${order.id.slice(-8)}`} - ${order.total.toFixed(2)} €`,
                icon: '/images/croiss.jpeg',
                tag: `order-${order.id}`,
              });
            }
          }
        }
      )
      .subscribe();

    // Demander la permission pour les notifications
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      channel.unsubscribe();
    };
  }, [lastOrderId, onNewOrder, showToast]);

  return null; // Ce composant ne rend rien visuellement
};

export default OrderNotifications;
