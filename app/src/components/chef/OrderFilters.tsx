import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { Order } from '../../types';
import './OrderFilters.css';

interface OrderFiltersProps {
  orders: Order[];
  onFilteredOrdersChange: (filtered: Order[]) => void;
}

const OrderFilters = ({ orders, onFilteredOrdersChange }: OrderFiltersProps) => {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<Order['status'] | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'total' | 'status'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Appliquer les filtres et le tri
  useEffect(() => {
    let filtered = [...orders];

    // Filtre par statut
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    // Recherche
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(order => {
        const orderNumber = order.order_number?.toLowerCase() || '';
        const userId = order.user_id.toLowerCase();
        const address = order.delivery_address?.toLowerCase() || '';
        return orderNumber.includes(search) || userId.includes(search) || address.includes(search);
      });
    }

    // Tri
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'total':
          comparison = a.total - b.total;
          break;
        case 'status':
          {
            const statusOrder: Record<Order['status'], number> = {
              pending: 1,
              confirmed: 2,
              preparing: 3,
              ready: 4,
              delivered: 5,
              cancelled: 6,
              awaiting_quote: 7,
              quote_ready: 8,
            };
            comparison = statusOrder[a.status] - statusOrder[b.status];
          }
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    onFilteredOrdersChange(filtered);
  }, [statusFilter, searchTerm, sortBy, sortOrder, orders, onFilteredOrdersChange]);

  const handleStatusChange = (status: Order['status'] | 'all') => {
    setStatusFilter(status);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
  };

  const handleSortChange = (by: 'date' | 'total' | 'status') => {
    setSortBy(by);
  };

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  const statusCounts = {
    all: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    confirmed: orders.filter(o => o.status === 'confirmed').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    ready: orders.filter(o => o.status === 'ready').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  };

  return (
    <div className="order-filters">
      <div className="filters-row">
        {/* Recherche */}
        <div className="filter-group">
          <label htmlFor="order-search">{t('orderFilters.search')}</label>
          <input
            id="order-search"
            type="text"
            placeholder={t('orderFilters.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="filter-input"
          />
        </div>

        {/* Tri */}
        <div className="filter-group">
          <label htmlFor="order-sort">{t('orderFilters.sortBy')}</label>
          <select
            id="order-sort"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as 'date' | 'total' | 'status')}
            className="filter-select"
          >
            <option value="date">{t('orderFilters.sort.date')}</option>
            <option value="total">{t('orderFilters.sort.total')}</option>
            <option value="status">{t('orderFilters.sort.status')}</option>
          </select>
          <button
            onClick={toggleSortOrder}
            className="sort-order-btn"
            aria-label={t('orderFilters.sortAria', { order: sortOrder === 'asc' ? t('orderFilters.asc') : t('orderFilters.desc') })}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Filtres par statut */}
      <div className="status-filters">
        {(['all', 'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'] as const).map((status) => (
          <button
            key={status}
            className={`status-filter-btn ${statusFilter === status ? 'active' : ''}`}
            onClick={() => handleStatusChange(status)}
          >
            {status === 'all' ? t('orderFilters.status.all') :
             status === 'pending' ? t('orderFilters.status.pending') :
             status === 'confirmed' ? t('orderFilters.status.confirmed') :
             status === 'preparing' ? t('orderFilters.status.preparing') :
             status === 'ready' ? t('orderFilters.status.ready') :
             status === 'delivered' ? t('orderFilters.status.delivered') :
             t('orderFilters.status.cancelled')}
            <span className="status-count">({statusCounts[status]})</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default OrderFilters;
