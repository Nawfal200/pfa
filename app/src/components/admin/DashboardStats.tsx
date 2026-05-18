import './DashboardStats.css';
import type { Order, Product } from '../../types';

interface DashboardStatsProps {
    orders: Order[];
    products: Product[];
}

const DashboardStats = ({ orders, products }: DashboardStatsProps) => {
    // Calculations
    const totalRevenue = orders
        .filter(o => o.status !== 'cancelled')
        .reduce((acc, o) => acc + (o.total || 0), 0);

    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const awaitingQuoteOrders = orders.filter(o => o.status === 'awaiting_quote').length;
    const confirmedOrders = orders.filter(o => o.status === 'confirmed').length;
    const preparingOrders = orders.filter(o => o.status === 'preparing').length;
    const readyOrders = orders.filter(o => o.status === 'ready').length;
    const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
    const totalOrders = orders.length;

    // Revenue by category
    const revenueByCategory: Record<string, number> = {};
    orders.forEach(order => {
        if (order.status === 'cancelled') return;
        order.items?.forEach((item) => {
            const category = item.product?.category || 'autre';
            revenueByCategory[category] = (revenueByCategory[category] || 0) + (item.product?.price * item.quantity);
        });
    });

    // Stock alerts
    const lowStockProducts = products.filter(p => 
        p.track_stock && 
        p.stock_quantity !== undefined && 
        p.stock_quantity <= (p.stock_low_threshold || 5) &&
        p.stock_quantity > 0
    );
    const outOfStockProducts = products.filter(p => 
        p.track_stock && 
        p.stock_quantity !== undefined && 
        p.stock_quantity === 0
    );

    // Revenue this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const revenueThisMonth = orders
        .filter(o => {
            const orderDate = new Date(o.created_at);
            return orderDate >= startOfMonth && o.status !== 'cancelled';
        })
        .reduce((acc, o) => acc + (o.total || 0), 0);

    // Average order value
    const averageOrderValue = totalOrders > 0 
        ? totalRevenue / totalOrders 
        : 0;

    return (
        <div className="dashboard-stats-container">
            <div className="stats-grid">
                <div className="stat-card">
                    <span className="stat-icon">💰</span>
                    <div className="stat-info">
                        <span className="stat-label">Chiffre d'Affaires</span>
                        <span className="stat-value">{totalRevenue.toFixed(2)} €</span>
                    </div>
                </div>

                <div className="stat-card">
                    <span className="stat-icon">📦</span>
                    <div className="stat-info">
                        <span className="stat-label">Commandes Totales</span>
                        <span className="stat-value">{totalOrders}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <span className="stat-icon">⏳</span>
                    <div className="stat-info">
                        <span className="stat-label">En Attente</span>
                        <span className="stat-value">{pendingOrders}</span>
                    </div>
                </div>

                <div className="stat-card" style={{ borderLeft: '4px solid #9c27b0' }}>
                    <span className="stat-icon">📝</span>
                    <div className="stat-info">
                        <span className="stat-label">Devis à faire</span>
                        <span className="stat-value" style={{ color: '#9c27b0' }}>{awaitingQuoteOrders}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <span className="stat-icon">🥐</span>
                    <div className="stat-info">
                        <span className="stat-label">Produits Actifs</span>
                        <span className="stat-value">{products.filter(p => p.available).length}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <span className="stat-icon">📊</span>
                    <div className="stat-info">
                        <span className="stat-label">Panier Moyen</span>
                        <span className="stat-value">{averageOrderValue.toFixed(2)} €</span>
                    </div>
                </div>

                <div className="stat-card">
                    <span className="stat-icon">📅</span>
                    <div className="stat-info">
                        <span className="stat-label">Ce Mois</span>
                        <span className="stat-value">{revenueThisMonth.toFixed(2)} €</span>
                    </div>
                </div>
            </div>

            <div className="alerts-grid">
                {lowStockProducts.length > 0 && (
                    <div className="stat-card alert">
                        <span className="stat-icon">⚠️</span>
                        <div className="stat-info">
                            <span className="stat-label">Stock Faible</span>
                            <span className="stat-value">{lowStockProducts.length}</span>
                        </div>
                    </div>
                )}

                {outOfStockProducts.length > 0 && (
                    <div className="stat-card alert critical">
                        <span className="stat-icon">🚨</span>
                        <div className="stat-info">
                            <span className="stat-label">Rupture de Stock</span>
                            <span className="stat-value">{outOfStockProducts.length}</span>
                        </div>
                    </div>
                )}
            </div>

            <div className="stats-sections-grid">
                <div className="stats-section">
                    <h3>Statut des commandes</h3>
                    <div className="status-grid-detailed">
                        <div className="status-item">
                            <span className="status-label">En attente</span>
                            <span className="status-value">{pendingOrders}</span>
                        </div>
                        <div className="status-item">
                            <span className="status-label">Confirmées</span>
                            <span className="status-value">{confirmedOrders}</span>
                        </div>
                        <div className="status-item">
                            <span className="status-label">En préparation</span>
                            <span className="status-value">{preparingOrders}</span>
                        </div>
                        <div className="status-item">
                            <span className="status-label">Prêtes</span>
                            <span className="status-value">{readyOrders}</span>
                        </div>
                        <div className="status-item">
                            <span className="status-label">Livrées</span>
                            <span className="status-value">{deliveredOrders}</span>
                        </div>
                    </div>
                </div>

                {Object.keys(revenueByCategory).length > 0 && (
                    <div className="stats-section">
                        <h3>Ventes par catégorie</h3>
                        <div className="category-bars">
                            {Object.entries(revenueByCategory)
                                .sort(([, a], [, b]) => b - a)
                                .map(([category, revenue]) => {
                                    const percentage = (revenue / totalRevenue) * 100;
                                    return (
                                        <div key={category} className="category-bar-row">
                                            <span className="cat-name">{category}</span>
                                            <div className="bar-wrapper">
                                                <div 
                                                    className="bar-fill" 
                                                    style={{ width: `${percentage}%` }}
                                                ></div>
                                            </div>
                                            <span className="cat-value">{revenue.toFixed(0)} €</span>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardStats;
