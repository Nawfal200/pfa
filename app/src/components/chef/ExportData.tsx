import { useState } from 'react';
import type { Order, Product } from '../../types';
import './ExportData.css';

interface ExportDataProps {
  orders: Order[];
  products: Product[];
}

const ExportData = ({ orders, products }: ExportDataProps) => {
  const [exporting, setExporting] = useState(false);

  const exportToCSV = (data: Record<string, unknown>[], filename: string) => {
    if (data.length === 0) {
      alert('Aucune donnée à exporter');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'object') return JSON.stringify(value);
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportOrders = () => {
    setExporting(true);
    try {
      const ordersData = orders.map(order => ({
        'Numéro': order.order_number || order.id.slice(-8),
        'Date': new Date(order.created_at).toLocaleString('fr-FR'),
        'Client ID': order.user_id,
        'Statut': order.status,
        'Total': order.total,
        'Adresse': order.delivery_address || '',
        'Date livraison': order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('fr-FR') : '',
        'Articles': order.items.map((item) => `${item.quantity}x ${item.product.name}`).join('; '),
      }));
      exportToCSV(ordersData, `commandes_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      alert('Erreur lors de l\'export des commandes');
    } finally {
      setExporting(false);
    }
  };

  const exportProducts = () => {
    setExporting(true);
    try {
      const productsData = products.map(product => ({
        'Nom': product.name,
        'Description': product.description,
        'Prix': product.price,
        'Catégorie': product.category,
        'Disponible': product.available ? 'Oui' : 'Non',
        'Stock': product.stock_quantity || 'N/A',
        'Seuil alerte': product.stock_low_threshold || 'N/A',
        'Date création': new Date(product.created_at).toLocaleDateString('fr-FR'),
      }));
      exportToCSV(productsData, `produits_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      alert('Erreur lors de l\'export des produits');
    } finally {
      setExporting(false);
    }
  };

  const exportStatistics = () => {
    setExporting(true);
    try {
      const totalRevenue = orders
        .filter(o => o.status !== 'cancelled')
        .reduce((acc, o) => acc + o.total, 0);
      
      const stats = {
        'Date export': new Date().toLocaleString('fr-FR'),
        'Total commandes': orders.length,
        'Commandes annulées': orders.filter(o => o.status === 'cancelled').length,
        'Chiffre d\'affaires total': totalRevenue.toFixed(2),
        'Panier moyen': orders.length > 0 ? (totalRevenue / orders.length).toFixed(2) : '0',
        'Produits actifs': products.filter(p => p.available).length,
        'Produits total': products.length,
      };

      exportToCSV([stats], `statistiques_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      alert('Erreur lors de l\'export des statistiques');
    } finally {
      setExporting(false);
    }
  };
 
  const exportMonthlyOrders = () => {
    setExporting(true);
    try {
      const monthly: Record<string, { commandes: number; revenus: number }> = {};
      orders.forEach(o => {
        if (o.status === 'cancelled') return;
        const d = new Date(o.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!monthly[key]) {
          monthly[key] = { commandes: 0, revenus: 0 };
        }
        monthly[key].commandes += 1;
        monthly[key].revenus += o.total || 0;
      });
      const rows = Object.entries(monthly)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([mois, vals]) => ({
          'Mois': mois,
          'Commandes': vals.commandes,
          'Revenus': vals.revenus.toFixed(2),
        }));
      exportToCSV(rows, `rapport_mensuel_commandes_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Erreur lors de l\'export mensuel:', error);
      alert('Erreur lors de l\'export du rapport mensuel');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="export-data">
      <h3>Export de Données</h3>
      <div className="export-buttons">
        <button
          onClick={exportOrders}
          disabled={exporting || orders.length === 0}
          className="export-btn"
        >
          Exporter Commandes ({orders.length})
        </button>
        <button
          onClick={exportMonthlyOrders}
          disabled={exporting || orders.length === 0}
          className="export-btn"
        >
          Rapport Mensuel (Commandes)
        </button>
        <button
          onClick={exportProducts}
          disabled={exporting || products.length === 0}
          className="export-btn"
        >
          Exporter Produits ({products.length})
        </button>
        <button
          onClick={exportStatistics}
          disabled={exporting}
          className="export-btn"
        >
          Exporter Statistiques
        </button>
      </div>
      {exporting && <p className="export-status">Export en cours...</p>}
    </div>
  );
};

export default ExportData;
