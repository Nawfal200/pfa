import { useState, useEffect, useCallback } from 'react';
import { getProducts } from '../../lib/database';
import { useToast } from '../ui/Toast';
import type { Product } from '../../types';
import './StockAlerts.css';

const StockAlerts = () => {
  const { showToast } = useToast();
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [outOfStockProducts, setOutOfStockProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStockAlerts = useCallback(async () => {
    try {
      setLoading(true);
      const products = await getProducts();
      
      const lowStock = products.filter(p => 
        p.track_stock && 
        p.stock_quantity !== undefined && 
        p.stock_quantity > 0 &&
        p.stock_quantity <= (p.stock_low_threshold || 5)
      );
      
      const outOfStock = products.filter(p => 
        p.track_stock && 
        p.stock_quantity !== undefined && 
        p.stock_quantity === 0
      );

      setLowStockProducts(lowStock);
      setOutOfStockProducts(outOfStock);

      // Notifier si nouveau produit en rupture
      if (outOfStock.length > 0 && outOfStockProducts.length !== outOfStock.length) {
        const newOutOfStock = outOfStock.filter(p => 
          !outOfStockProducts.find(op => op.id === p.id)
        );
        if (newOutOfStock.length > 0) {
          showToast(
            `${newOutOfStock.length} produit(s) en rupture de stock`,
            'error'
          );
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des alertes de stock:', error);
    } finally {
      setLoading(false);
    }
  }, [outOfStockProducts, showToast]);

  useEffect(() => {
    loadStockAlerts();
    
    // Recharger toutes les 5 minutes
    const interval = setInterval(loadStockAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadStockAlerts]);

  if (loading) {
    return null;
  }

  if (lowStockProducts.length === 0 && outOfStockProducts.length === 0) {
    return null;
  }

  return (
    <div className="stock-alerts">
      {outOfStockProducts.length > 0 && (
        <div className="stock-alert critical">
          <div className="alert-header">
            <h3>Rupture de Stock ({outOfStockProducts.length})</h3>
          </div>
          <div className="alert-products">
            {outOfStockProducts.map(product => (
              <div key={product.id} className="alert-product">
                <span className="product-name">{product.name}</span>
                <span className="product-status">Rupture</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {lowStockProducts.length > 0 && (
        <div className="stock-alert warning">
          <div className="alert-header">
            <h3>Stock Faible ({lowStockProducts.length})</h3>
          </div>
          <div className="alert-products">
            {lowStockProducts.map(product => (
              <div key={product.id} className="alert-product">
                <span className="product-name">{product.name}</span>
                <span className="product-stock">
                  {product.stock_quantity} / Seuil: {product.stock_low_threshold || 5}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StockAlerts;
