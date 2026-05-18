import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import './PurchaseManagement.css';

interface Purchase {
  id: string;
  supplier_name: string;
  item_name: string;
  category: 'ingredient' | 'equipment' | 'packaging' | 'other';
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  purchase_date: string;
  delivery_date?: string;
  status: 'pending' | 'ordered' | 'delivered' | 'cancelled';
  notes?: string;
  created_at: string;
}

const TABLE_MISSING_CODE = 'PGRST205';

const PurchaseManagement = () => {
  const { showToast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [tableUnavailable, setTableUnavailable] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'ordered' | 'delivered'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Purchase['category']>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [formData, setFormData] = useState({
    supplier_name: '',
    item_name: '',
    category: 'ingredient' as Purchase['category'],
    quantity: 0,
    unit: 'kg',
    unit_price: 0,
    purchase_date: new Date().toISOString().split('T')[0],
    delivery_date: '',
    status: 'pending' as Purchase['status'],
    notes: '',
  });

  const loadPurchases = useCallback(async () => {
    try {
      setLoading(true);
      setTableUnavailable(false);
      const { data, error } = await supabase
        .from('purchases')
        .select('*')
        .order('purchase_date', { ascending: false });

      if (error) {
        if (error.code === TABLE_MISSING_CODE) {
          setTableUnavailable(true);
          setPurchases([]);
          return;
        }
        throw error;
      }
      setPurchases(data || []);
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err?.code === TABLE_MISSING_CODE) {
        setTableUnavailable(true);
        setPurchases([]);
        return;
      }
      showToast('Erreur lors du chargement des achats', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPurchases();
  }, [loadPurchases]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tableUnavailable) {
      showToast('Activez la table "purchases" dans Supabase (voir instructions ci‑dessous)', 'warning');
      return;
    }
    try {
      setLoading(true);
      const total_price = formData.quantity * formData.unit_price;

      const purchaseData = {
        ...formData,
        total_price,
      };

      if (editingPurchase) {
        const { error } = await supabase
          .from('purchases')
          .update(purchaseData as never)
          .eq('id', editingPurchase.id);

        if (error) throw error;
        showToast('Achat mis à jour avec succès', 'success');
      } else {
        const { error } = await supabase
          .from('purchases')
          .insert([purchaseData] as never);

        if (error) throw error;
        showToast('Achat enregistré avec succès', 'success');
      }

      resetForm();
      loadPurchases();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      showToast('Erreur: ' + msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Date', 'Fournisseur', 'Article', 'Catégorie', 'Quantité', 'Unité', 'Prix U.', 'Total', 'Statut'];
    const csvContent = [
      headers.join(','),
      ...filteredPurchases.map(p => [
        p.purchase_date,
        `"${p.supplier_name.replace(/"/g, '""')}"`,
        `"${p.item_name.replace(/"/g, '""')}"`,
        p.category,
        p.quantity,
        p.unit,
        p.unit_price,
        p.total_price,
        p.status
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `achats_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };
 
  const exportMonthlyReport = () => {
    const monthly: Record<string, { total: number; count: number }> = {};
    filteredPurchases.forEach(p => {
      const d = new Date(p.purchase_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthly[key]) {
        monthly[key] = { total: 0, count: 0 };
      }
      monthly[key].total += p.total_price;
      monthly[key].count += 1;
    });
    const rows: Record<string, string | number>[] = Object.entries(monthly)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mois, vals]) => ({
        'Mois': mois,
        'Achats': vals.count,
        'Montant': vals.total.toFixed(2),
      }));
    const headers = Object.keys(rows[0] || { 'Mois': '', 'Achats': 0, 'Montant': '0' });
    const csvContent = [
      headers.join(','),
      ...rows.map(row => headers.map(h => `"${String(row[h] ?? '')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `rapport_mensuel_achats_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetForm = () => {
    setFormData({
      supplier_name: '',
      item_name: '',
      category: 'ingredient',
      quantity: 0,
      unit: 'kg',
      unit_price: 0,
      purchase_date: new Date().toISOString().split('T')[0],
      delivery_date: '',
      status: 'pending',
      notes: '',
    });
    setEditingPurchase(null);
    setShowForm(false);
  };

  const handleEdit = (purchase: Purchase) => {
    setEditingPurchase(purchase);
    setFormData({
      supplier_name: purchase.supplier_name,
      item_name: purchase.item_name,
      category: purchase.category,
      quantity: purchase.quantity,
      unit: purchase.unit,
      unit_price: purchase.unit_price,
      purchase_date: purchase.purchase_date.split('T')[0],
      delivery_date: purchase.delivery_date?.split('T')[0] || '',
      status: purchase.status,
      notes: purchase.notes || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet achat ?')) return;

    try {
      const { error } = await supabase
        .from('purchases')
        .delete()
        .eq('id', id);

      if (error) throw error;
      showToast('Achat supprimé avec succès', 'success');
      loadPurchases();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      showToast('Erreur: ' + msg, 'error');
    }
  };

  const handleStatusUpdate = async (id: string, status: Purchase['status']) => {
    try {
      const { error } = await supabase
        .from('purchases')
        .update({ status } as never)
        .eq('id', id);

      if (error) throw error;
      showToast('Statut mis à jour', 'success');
      loadPurchases();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      showToast('Erreur: ' + msg, 'error');
    }
  };

  const suppliers = useMemo(() => {
    const set = new Set<string>();
    purchases.forEach(p => set.add(p.supplier_name));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [purchases]);

  const filteredPurchases = purchases.filter(purchase => {
    const matchesStatus = filter === 'all' || purchase.status === filter;
    const matchesCategory = categoryFilter === 'all' || purchase.category === categoryFilter;
    const matchesSearch = 
      purchase.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      purchase.supplier_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSupplier =
      supplierFilter.trim() === '' ||
      purchase.supplier_name === supplierFilter;
    const purchaseDate = purchase.purchase_date.split('T')[0];
    const matchesStart = startDate ? purchaseDate >= startDate : true;
    const matchesEnd = endDate ? purchaseDate <= endDate : true;
    return matchesStatus && matchesCategory && matchesSearch && matchesSupplier && matchesStart && matchesEnd;
  });

  const totalSpent = purchases
    .filter(p => p.status === 'delivered')
    .reduce((sum, p) => sum + p.total_price, 0);

  const pendingTotal = purchases
    .filter(p => p.status === 'pending' || p.status === 'ordered')
    .reduce((sum, p) => sum + p.total_price, 0);

  return (
    <div className="purchase-management">
      <div className="purchase-header">
        <h2>Gestion des Achats</h2>
        <div className="header-actions">
          <button className="btn btn-secondary btn-sm" onClick={exportMonthlyReport} disabled={tableUnavailable}>
            Rapport Mensuel
          </button>
          <button className="btn btn-secondary btn-sm" onClick={exportCSV} disabled={tableUnavailable}>
            Exporter CSV
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm(!showForm)} disabled={tableUnavailable}>
            {showForm ? 'Annuler' : '+ Nouvel Achat'}
          </button>
        </div>
      </div>

      {tableUnavailable && (
        <div className="purchase-table-unavailable">
          <div className="unavailable-icon">📦</div>
          <h3>Table &quot;purchases&quot; absente</h3>
          <p>Pour activer la gestion des achats, exécutez le script SQL dans Supabase :</p>
          <ol>
            <li>Ouvrez votre projet Supabase → SQL Editor</li>
            <li>Créez une nouvelle requête et copiez le contenu du fichier <code>purchases-schema.sql</code></li>
            <li>Exécutez la requête, puis actualisez cette page</li>
          </ol>
          <button type="button" className="btn btn-primary" onClick={() => loadPurchases()}>
            Réessayer
          </button>
        </div>
      )}

      {/* Statistiques */}
      <div className="purchase-stats">
        <div className="stat-card">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Total dépensé</div>
            <div className="stat-value">{totalSpent.toFixed(2)} €</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">En attente</div>
            <div className="stat-value">{pendingTotal.toFixed(2)} €</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Total achats</div>
            <div className="stat-value">{purchases.length}</div>
          </div>
        </div>
      </div>

      {/* Filtres avancés */}
      <div className="filters-bar">
        <input
          className="search-input"
          type="text"
          placeholder="Rechercher fournisseur ou article..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <input
          className="search-input"
          type="text"
          placeholder="Filtrer par fournisseur"
          value={supplierFilter}
          onChange={(e) => setSupplierFilter(e.target.value)}
        />
        <input
          className="filter-select"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <input
          className="filter-select"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <select
          className="filter-select"
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
        >
          <option value="all">Tous statuts</option>
          <option value="pending">En attente</option>
          <option value="ordered">Commandé</option>
          <option value="delivered">Livré</option>
        </select>
        <select
          className="filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
        >
          <option value="all">Toutes catégories</option>
          <option value="ingredient">Ingrédients</option>
          <option value="equipment">Équipements</option>
          <option value="packaging">Emballages</option>
          <option value="other">Autre</option>
        </select>
      </div>

      {filteredPurchases.length > 0 && (
        <div className="analytics-panel">
          <div className="analytics-section">
            <h4>Par catégorie</h4>
            <ul className="analytics-list">
              {(['ingredient','equipment','packaging','other'] as Purchase['category'][]).map(cat => {
                const total = filteredPurchases
                  .filter(p => p.category === cat)
                  .reduce((sum, p) => sum + p.total_price, 0);
                return (
                  <li key={cat} className="analytics-item">
                    <span className="analytics-label">{cat}</span>
                    <span className="analytics-value">{total.toFixed(2)} €</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="analytics-section">
            <h4>Top fournisseurs</h4>
            <ul className="analytics-list">
              {Object.entries(
                filteredPurchases.reduce<Record<string, number>>((acc, p) => {
                  acc[p.supplier_name] = (acc[p.supplier_name] || 0) + p.total_price;
                  return acc;
                }, {})
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([supplier, total]) => (
                  <li key={supplier} className="analytics-item">
                    <span className="analytics-label">{supplier}</span>
                    <span className="analytics-value">{total.toFixed(2)} €</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {showForm && (
        <div className="purchase-form-container">
          <h3>{editingPurchase ? 'Modifier l\'achat' : 'Nouvel achat'}</h3>
          <form onSubmit={handleSubmit} className="purchase-form">
            <div className="form-row">
              <div className="form-group">
                <label>Fournisseur *</label>
                <input
                  type="text"
                  required
                  value={formData.supplier_name}
                  onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Article *</label>
                <input
                  type="text"
                  required
                  value={formData.item_name}
                  onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Catégorie *</label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as Purchase['category'] })}
                >
                  <option value="ingredient">Ingrédient</option>
                  <option value="equipment">Équipement</option>
                  <option value="packaging">Emballage</option>
                  <option value="other">Autre</option>
                </select>
              </div>
              <div className="form-group">
                <label>Statut *</label>
                <select
                  required
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as Purchase['status'] })}
                >
                  <option value="pending">En attente</option>
                  <option value="ordered">Commandé</option>
                  <option value="delivered">Livré</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Quantité *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label>Unité *</label>
                <select
                  required
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="L">L</option>
                  <option value="mL">mL</option>
                  <option value="unité">Unité</option>
                  <option value="paquet">Paquet</option>
                </select>
              </div>
              <div className="form-group">
                <label>Prix unitaire (€) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Date d'achat *</label>
                <input
                  type="date"
                  required
                  value={formData.purchase_date}
                  onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Date de livraison</label>
                <input
                  type="date"
                  value={formData.delivery_date}
                  onChange={(e) => setFormData({ ...formData, delivery_date: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Notes</label>
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={resetForm}>
                Annuler
              </button>
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Enregistrement...' : editingPurchase ? 'Modifier' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="purchase-filters">
        <div className="search-box">
          <input
            type="text"
            placeholder="Rechercher un achat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-groups">
          <div className="filter-group">
            <span className="filter-label">Statut</span>
            <select
              className="filter-select"
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
            >
              <option value="all">Tous statuts</option>
              <option value="pending">En attente</option>
              <option value="ordered">Commandé</option>
              <option value="delivered">Livré</option>
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Catégorie</span>
            <select
              className="filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            >
              <option value="all">Toutes catégories</option>
              <option value="ingredient">Ingrédients</option>
              <option value="equipment">Équipements</option>
              <option value="packaging">Emballages</option>
              <option value="other">Autre</option>
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Fournisseur</span>
            <select
              className="filter-select"
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
            >
              <option value="">Tous fournisseurs</option>
              {suppliers.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Liste des achats */}
      <div className="purchases-list">
        {loading && <div className="loading">Chargement...</div>}
        {!loading && filteredPurchases.length === 0 && (
          <div className="empty-state">
            <p>Aucun achat trouvé</p>
          </div>
        )}
        {!loading && filteredPurchases.map((purchase) => (
          <div key={purchase.id} className="purchase-card">
            <div className="purchase-header-card">
              <div>
                <h4>{purchase.item_name}</h4>
                <p className="purchase-supplier">{purchase.supplier_name}</p>
              </div>
              <div className="purchase-status" data-status={purchase.status}>
                {purchase.status === 'pending' && 'En attente'}
                {purchase.status === 'ordered' && 'Commandé'}
                {purchase.status === 'delivered' && 'Livré'}
                {purchase.status === 'cancelled' && 'Annulé'}
              </div>
            </div>
            <div className="purchase-details">
              <div className="detail-item">
                <span className="detail-label">Catégorie:</span>
                <span className="detail-value">{purchase.category}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Quantité:</span>
                <span className="detail-value">{purchase.quantity} {purchase.unit}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Prix unitaire:</span>
                <span className="detail-value">{purchase.unit_price.toFixed(2)} €</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Total:</span>
                <span className="detail-value total-price">{purchase.total_price.toFixed(2)} €</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Date:</span>
                <span className="detail-value">{new Date(purchase.purchase_date).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
            {purchase.notes && (
              <div className="purchase-notes">
                <strong>Notes:</strong> {purchase.notes}
              </div>
            )}
            <div className="purchase-actions">
              {purchase.status === 'pending' && (
                <button
                  className="btn-status"
                  onClick={() => handleStatusUpdate(purchase.id, 'ordered')}
                >
                  Marquer comme commandé
                </button>
              )}
              {purchase.status === 'ordered' && (
                <button
                  className="btn-status"
                  onClick={() => handleStatusUpdate(purchase.id, 'delivered')}
                >
                  Marquer comme livré
                </button>
              )}
              <button
                className="btn-edit"
                onClick={() => handleEdit(purchase)}
              >
                Modifier
              </button>
              <button
                className="btn-delete"
                onClick={() => handleDelete(purchase.id)}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PurchaseManagement;
