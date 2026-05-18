import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import { useAuth } from '../contexts/AuthContext';
import {
  getProducts, createProduct, updateProduct, deleteProduct,
  getChefConfirmationWord, updateChefConfirmationWord,
  getAllVideos, createVideo, updateVideo, deleteVideo,
  getAllOrders, updateOrderStatus
} from '../lib/database';
import { uploadImage, uploadVideo, getFolderImages, deleteFile } from '../lib/storage';
import DashboardStats from '../components/admin/DashboardStats';
import PromoManager from '../components/admin/PromoManager';
import StockAlerts from '../components/chef/StockAlerts';
import ExportData from '../components/chef/ExportData';
import PurchaseManagement from '../components/chef/PurchaseManagement';
import OrderPreparationWorkflow from '../components/chef/OrderPreparationWorkflow';
import type { Product, Video, Order } from '../types';
import './Admin.css';

const Admin = () => {
  const { user, isChef, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debug logs
  console.log('Admin component render:', { user: !!user, isChef, authLoading });
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<'products' | 'videos' | 'settings' | 'analytics' | 'promos' | 'orders' | 'purchases' | 'workflow' | 'chefs'>('analytics');
  const [orders, setOrders] = useState<Order[]>([]);
  // const [chefConfirmationWord, setChefConfirmationWord] = useState<string>('');
  const [newChefConfirmationWord, setNewChefConfirmationWord] = useState<string>('');
  const [videos, setVideos] = useState<Video[]>([]);
  const [chefImages, setChefImages] = useState<string[]>([]);
  const [showChefForm, setShowChefForm] = useState(false);
  const [chefFormData, setChefFormData] = useState({
    image: null as File | null,
    imagePreview: '',
  });
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [videoFormData, setVideoFormData] = useState({
    name: '',
    description: '',
    display_order: 0,
    active: true,
    video: null as File | null,
    videoPreview: '',
  });
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'cake' as Product['category'],
    available: true,
    image: null as File | null,
    imagePreview: '',
    track_stock: false,
    stock_quantity: 0,
    stock_low_threshold: 5,
  });

  // Définir les fonctions de chargement d'abord
  const loadVideos = useCallback(async () => {
    try {
      const data = await getAllVideos();
      setVideos(data || []);
    } catch (error: unknown) {
      console.error('Erreur lors du chargement des vidéos:', error);
      setVideos([]);
    }
  }, []);

  const loadChefImages = useCallback(async () => {
    try {
      const images = await getFolderImages('chefs');
      setChefImages(images);
    } catch (err: unknown) {
      console.error('Error loading chef images:', err);
    }
  }, []);

  const loadChefConfirmationWord = useCallback(async () => {
    try {
      const word = await getChefConfirmationWord();
      if (word) {
        // setChefConfirmationWord(word);
        setNewChefConfirmationWord(word);
      }
    } catch (error: unknown) {
      console.error('Erreur lors du chargement du mot de confirmation:', error);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const data = await getAllOrders();
      setOrders(data || []);
    } catch (err: unknown) {
      console.error('Erreur lors du chargement des commandes:', err);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProducts();
      setProducts(data || []);
    } catch (error: unknown) {
      console.error('Erreur lors du chargement des produits:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate('/auth');
        return;
      }
      if (!isChef) {
        navigate('/shop');
        return;
      }
      // Activer l'onglet via hash ou query (ex: /admin#purchases ou /admin?tab=purchases)
      const hash = location.hash.replace('#', '');
      const params = new URLSearchParams(location.search);
      const tabParam = params.get('tab') as typeof activeTab | null;
      const desiredTab = (tabParam || hash) as typeof activeTab | '';
      if (desiredTab && ['products','videos','settings','analytics','promos','orders','purchases','workflow'].includes(desiredTab)) {
        setActiveTab(desiredTab as typeof activeTab);
      }
      // Charger les données de manière séquentielle pour éviter les erreurs
      const loadData = async () => {
        try {
          setError(null);
          await loadProducts();
          await loadChefConfirmationWord();
          await loadVideos();
          await loadOrders();
          await loadChefImages();
        } catch (error: unknown) {
          console.error('Erreur lors du chargement des données:', error);
          const msg = (error as { message?: string }).message || 'Une erreur est survenue lors du chargement des données';
          setError(msg);
        }
      };
      loadData();
    }
  }, [user, isChef, authLoading, navigate, loadProducts, loadChefConfirmationWord, loadVideos, loadOrders, loadChefImages, location.hash, location.search]);

  // Détecter si un produit est passé depuis Shop pour l'édition
  useEffect(() => {
    const state = location.state as { editProduct?: Product; activeTab?: 'products' | 'videos' | 'settings' } | null;
    if (state?.editProduct && isChef && !authLoading) {
      // Pré-remplir le formulaire avec le produit à modifier
      handleEdit(state.editProduct);
      // Changer l'onglet actif si spécifié
      if (state.activeTab) {
        setActiveTab(state.activeTab);
      }
      // Nettoyer le state pour éviter de réouvrir le formulaire à chaque navigation
      window.history.replaceState({}, document.title);
    }
  }, [location.state, isChef, authLoading]);

  const handleUpdateChefConfirmationWord = async () => {
    if (!newChefConfirmationWord.trim()) {
      alert('Le mot de confirmation ne peut pas être vide');
      return;
    }

    setLoading(true);
    try {
      await updateChefConfirmationWord(newChefConfirmationWord.trim());
      // setChefConfirmationWord(newChefConfirmationWord.trim());
      alert('Mot de confirmation mis à jour avec succès !');
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, imagePreview: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      let imageUrl = editingProduct?.image_url || '';

      // Upload de l'image si une nouvelle image est sélectionnée
      if (formData.image) {
        imageUrl = await uploadImage(formData.image);
      }

      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        category: formData.category,
        available: formData.available,
        image_url: imageUrl,
        created_by: user.id,
        track_stock: formData.track_stock,
        stock_quantity: formData.stock_quantity,
        stock_low_threshold: formData.stock_low_threshold,
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
      } else {
        await createProduct(productData);
      }

      // Réinitialiser le formulaire
      setFormData({
        name: '',
        description: '',
        price: '',
        category: 'cake',
        available: true,
        image: null,
        imagePreview: '',
        track_stock: false,
        stock_quantity: 0,
        stock_low_threshold: 5,
      });
      setEditingProduct(null);
      setShowForm(false);
      loadProducts();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChefSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chefFormData.image) return;

    setLoading(true);
    try {
      await uploadImage(chefFormData.image, 'chefs');
      setChefFormData({ image: null, imagePreview: '' });
      setShowChefForm(false);
      loadChefImages();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChefImage = async (imageUrl: string) => {
    if (!confirm('Supprimer cette image de chef ?')) return;
    try {
      // Extraire le chemin du fichier de l'URL
      // URL format: .../storage/v1/object/public/images/chefs/filename.jpg
      const pathParts = imageUrl.split('/images/');
      if (pathParts.length > 1) {
        await deleteFile(pathParts[1]);
        loadChefImages();
      }
    } catch (err: unknown) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleChefImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setChefFormData(prev => ({
        ...prev,
        image: file,
        imagePreview: URL.createObjectURL(file)
      }));
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      category: product.category,
      available: product.available,
      image: null,
      imagePreview: product.image_url,
      track_stock: product.track_stock || false,
      stock_quantity: product.stock_quantity || 0,
      stock_low_threshold: product.stock_low_threshold || 5,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;

    setLoading(true);
    try {
      await deleteProduct(id);
      loadProducts();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Fonctions pour la gestion des vidéos
  const handleVideoInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setVideoFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else if (type === 'number') {
      setVideoFormData(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else {
      setVideoFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFormData(prev => ({ ...prev, video: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setVideoFormData(prev => ({ ...prev, videoPreview: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      let videoUrl = editingVideo?.video_url || '';

      // Upload de la vidéo si une nouvelle vidéo est sélectionnée
      if (videoFormData.video) {
        videoUrl = await uploadVideo(videoFormData.video);
      }

      const videoData = {
        name: videoFormData.name,
        description: videoFormData.description,
        video_url: videoUrl,
        display_order: videoFormData.display_order,
        active: videoFormData.active,
      };

      if (editingVideo) {
        await updateVideo(editingVideo.id, videoData);
      } else {
        await createVideo(videoData);
      }

      // Réinitialiser le formulaire
      setVideoFormData({
        name: '',
        description: '',
        display_order: 0,
        active: true,
        video: null,
        videoPreview: '',
      });
      setEditingVideo(null);
      setShowVideoForm(false);
      loadVideos();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEditVideo = (video: Video) => {
    setEditingVideo(video);
    setVideoFormData({
      name: video.name,
      description: video.description || '',
      display_order: video.display_order,
      active: video.active,
      video: null,
      videoPreview: video.video_url,
    });
    setShowVideoForm(true);
  };

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette vidéo ?')) return;

    setLoading(true);
    try {
      await deleteVideo(id);
      loadVideos();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Une erreur est survenue';
      alert(`Erreur: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Vérifier si l'utilisateur est connecté et est un chef
  if (!user) {
    console.log('No user, redirecting to auth');
    return null; // Le navigate va rediriger
  }

  if (!isChef) {
    console.log('Not a chef, redirecting to shop');
    return null; // Le navigate va rediriger
  }

  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});

  const handleUpdateQuote = async (orderId: string) => {
    const price = parseFloat(quotePrices[orderId]);
    if (isNaN(price) || price <= 0) {
      alert('Veuillez entrer un prix valide');
      return;
    }

    try {
      const { updateOrderQuote } = await import('../lib/database');
      await updateOrderQuote(orderId, price);
      await loadOrders();
    } catch (err) {
      console.error('Erreur lors de l\'envoi du devis:', err);
      alert('Erreur lors de l\'envoi du devis');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateOrderStatus(orderId, status);
      await loadOrders(); // Recharger les commandes
    } catch (err: unknown) {
      console.error('Erreur lors de la mise à jour de la commande:', err);
      const msg = (err as { message?: string }).message || 'Une erreur est survenue';
      alert('Erreur: ' + msg);
    }
  };

  const getStatusLabel = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'awaiting_quote':
        return 'Demande de devis';
      case 'quote_ready':
        return 'Devis prêt (Client notifié)';
      case 'confirmed':
        return 'Payée / Confirmée';
      case 'preparing':
        return 'En préparation';
      case 'ready':
        return 'Prête';
      case 'delivered':
        return 'Livrée';
      case 'cancelled':
        return 'Annulée';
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

  if (authLoading) {
    console.log('Auth loading...');
    return (
      <div className="admin-page">
        <Header />
        <div className="admin-container">
          <div className="loading">Chargement...</div>
        </div>
      </div>
    );
  }

  console.log('Rendering Admin page');
  return (
    <div className="admin-page">
      <Header />
      <div className="admin-container">
        {error && (
          <div className="error-message" style={{
            padding: '1rem',
            background: '#ffebee',
            color: '#c62828',
            borderRadius: '8px',
            marginBottom: '1rem'
          }}>
            {error}
          </div>
        )}
        {loading && (
          <div className="loading" style={{ textAlign: 'center', padding: '2rem' }}>
            Chargement...
          </div>
        )}
        <div className="admin-header">
          <h1>Dashboard Chef</h1>
        </div>

        {/* Navigation par onglets */}
        <div className="admin-tabs">
          <button
            className={`admin-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
          <button
            className={`admin-tab ${activeTab === 'promos' ? 'active' : ''}`}
            onClick={() => setActiveTab('promos')}
          >
            Promos
          </button>
          <button
            className={`admin-tab ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('products');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Produits
          </button>
          <button
            className={`admin-tab ${activeTab === 'videos' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('videos');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Vidéos
          </button>
          <button
            className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('orders');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Commandes
          </button>
          <button
            className={`admin-tab ${activeTab === 'workflow' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('workflow');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Workflow
          </button>
          <button
            className={`admin-tab ${activeTab === 'purchases' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('purchases');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Achats
          </button>
          <button
            className={`admin-tab ${activeTab === 'chefs' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('chefs');
              setShowForm(false);
              setShowVideoForm(false);
              setShowChefForm(false);
            }}
          >
            Chefs
          </button>
          <button
            className={`admin-tab ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('settings');
              setShowForm(false);
              setShowVideoForm(false);
            }}
          >
            Paramètres
          </button>
        </div>

        {/* Section Analytics */}
        {activeTab === 'analytics' && (
          <>
            <StockAlerts />
            <DashboardStats orders={orders} products={products} />
            <ExportData orders={orders} products={products} />
          </>
        )}

        {/* Section Promos */}
        {activeTab === 'promos' && (
          <PromoManager />
        )}

        {/* Section Chefs */}
        {activeTab === 'chefs' && (
          <div className="admin-chefs-section">
            <div className="admin-section-header">
              <h2>Gestion des Chefs (Notre Histoire)</h2>
              <button onClick={() => setShowChefForm(!showChefForm)} className="add-product-btn">
                {showChefForm ? 'Annuler' : '+ Ajouter un chef'}
              </button>
            </div>

            {showChefForm && (
              <div className="product-form-container">
                <form onSubmit={handleChefSubmit} className="product-form">
                  <div className="form-group">
                    <label>Image du Chef</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleChefImageChange}
                      required
                    />
                    {chefFormData.imagePreview && (
                      <img src={chefFormData.imagePreview} alt="Preview" className="image-preview" />
                    )}
                  </div>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? 'Upload...' : 'Uploader l\'image'}
                  </button>
                </form>
              </div>
            )}

            <div className="products-list">
              <h2>Images des Chefs ({chefImages.length})</h2>
              {chefImages.length === 0 ? (
                <p className="no-products">Aucune image de chef pour le moment. Elles s'afficheront dans la section "Notre Histoire".</p>
              ) : (
                <div className="products-grid">
                  {chefImages.map((url, index) => (
                    <div key={index} className="product-card-admin">
                      <img src={url} alt={`Chef ${index + 1}`} />
                      <div className="product-info-admin">
                        <p className="product-category">{index === 0 ? 'Image Principale' : `Chef #${index + 1}`}</p>
                        <div className="product-actions">
                          <button onClick={() => handleDeleteChefImage(url)} className="delete-btn">
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section Produits */}
        {activeTab === 'products' && (
          <>
            <div className="admin-section-header">
              <h2>Gestion des Produits</h2>
              <button onClick={() => {
                setShowForm(!showForm);
                setEditingProduct(null);
                setFormData({
                  name: '',
                  description: '',
                  price: '',
                  category: 'cake',
                  available: true,
                  image: null,
                  imagePreview: '',
                  track_stock: false,
                  stock_quantity: 0,
                  stock_low_threshold: 5,
                });
              }} className="add-product-btn">
                {showForm ? 'Annuler' : '+ Ajouter un produit'}
              </button>
            </div>
          </>
        )}

        {/* Section Vidéos */}
        {activeTab === 'videos' && (
          <>
            <div className="admin-section-header">
              <h2>Gestion des Vidéos</h2>
              <button onClick={() => {
                setShowVideoForm(!showVideoForm);
                setEditingVideo(null);
                setVideoFormData({
                  name: '',
                  description: '',
                  display_order: 0,
                  active: true,
                  video: null,
                  videoPreview: '',
                });
              }} className="add-product-btn">
                {showVideoForm ? 'Annuler' : '+ Ajouter une vidéo'}
              </button>
            </div>

            {showVideoForm && (
              <div className="product-form-container">
                <h2>{editingVideo ? 'Modifier la vidéo' : 'Nouvelle vidéo'}</h2>
                <form onSubmit={handleVideoSubmit} className="product-form">
                  <div className="form-group">
                    <label>Nom de la vidéo</label>
                    <input
                      type="text"
                      name="name"
                      value={videoFormData.name}
                      onChange={handleVideoInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      name="description"
                      value={videoFormData.description}
                      onChange={handleVideoInputChange}
                      rows={3}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Ordre d'affichage</label>
                      <input
                        type="number"
                        name="display_order"
                        value={videoFormData.display_order}
                        onChange={handleVideoInputChange}
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          name="active"
                          checked={videoFormData.active}
                          onChange={handleVideoInputChange}
                        />
                        Active
                      </label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Vidéo</label>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileChange}
                      required={!editingVideo}
                    />
                    {videoFormData.videoPreview && (
                      <video src={videoFormData.videoPreview} controls className="image-preview" style={{ maxWidth: '300px', marginTop: '0.5rem' }} />
                    )}
                  </div>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? 'Enregistrement...' : editingVideo ? 'Modifier' : 'Créer'}
                  </button>
                </form>
              </div>
            )}

            <div className="products-list">
              <h2>Liste des vidéos ({videos.length})</h2>
              {videos.length === 0 ? (
                <p className="no-products">Aucune vidéo pour le moment</p>
              ) : (
                <div className="products-grid">
                  {videos.map((video) => (
                    <div key={video.id} className="product-card-admin">
                      <video src={video.video_url} controls style={{ width: '100%', height: '200px', objectFit: 'cover' }} />
                      <div className="product-info-admin">
                        <h3>{video.name}</h3>
                        {video.description && <p>{video.description}</p>}
                        <p className="product-category">Ordre: {video.display_order} | {video.active ? 'Active' : 'Inactive'}</p>
                        <div className="product-actions">
                          <button onClick={() => handleEditVideo(video)} className="edit-btn">
                            Modifier
                          </button>
                          <button onClick={() => handleDeleteVideo(video.id)} className="delete-btn">
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Workflow de préparation */}
        {activeTab === 'workflow' && (
          <OrderPreparationWorkflow
            orders={orders}
            onOrderUpdate={loadOrders}
          />
        )}

        {/* Gestion des achats */}
        {activeTab === 'purchases' && (
          <PurchaseManagement />
        )}

        {/* Liste des commandes (Chef) */}
        {activeTab === 'orders' && (
          <div className="orders-management">
            <h2>Gestion des Commandes ({orders.length})</h2>
            <div className="orders-admin-list">
              {orders.length === 0 ? (
                <div className="no-orders" style={{ textAlign: 'center', padding: '3rem', background: '#f5f5f5', borderRadius: '12px' }}>
                  <p>Aucune commande reçue pour le moment.</p>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="admin-order-card" style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    marginBottom: '1.5rem',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                    border: `1px solid ${order.status === 'pending' ? '#ffc107' : '#eee'}`
                  }}>
                    <div className="order-admin-header" style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '1rem',
                      borderBottom: '1px solid #eee',
                      paddingBottom: '1rem'
                    }}>
                      <div>
                        <h3 style={{ margin: 0, color: '#1a1a1a' }}>Commande #{order.order_number || order.id.slice(0, 8)}</h3>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: '#666' }}>
                          Client: {order.user_id.slice(0, 8)} | Date: {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="order-status-badge" style={{
                        background: getStatusColor(order.status),
                        color: 'white',
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        fontSize: '0.85rem',
                        fontWeight: 'bold'
                      }}>
                        {getStatusLabel(order.status)}
                      </div>
                    </div>

                    <div className="order-admin-content" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                      <div className="order-details-col">
                        <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>Articles</h4>
                        <div className="order-items-mini">
                          {order.items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                              <span>{item.quantity}x {item.product.name}</span>
                              <span style={{ fontWeight: 'bold' }}>{(item.product.price * item.quantity).toFixed(2)}€</span>
                            </div>
                          ))}
                          <div style={{ borderTop: '1px solid #eee', marginTop: '0.5rem', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                            <span>Total</span>
                            <span>{order.total.toFixed(2)}€</span>
                          </div>
                        </div>

                        <div className="order-delivery-info" style={{ marginTop: '1.5rem', fontSize: '0.9rem' }}>
                          <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>Livraison</h4>
                          <p style={{ margin: '0.25rem 0' }}><strong>Adresse:</strong> {order.delivery_address}</p>
                          <p style={{ margin: '0.25rem 0' }}><strong>Date souhaitée:</strong> {order.delivery_date}</p>
                        </div>
                      </div>

                      <div className="order-customization-col">
                        <h4 style={{ marginBottom: '0.5rem', color: '#d94646' }}>Personnalisation</h4>
                        {order.customization ? (
                          <div style={{ background: '#fffafa', padding: '1rem', borderRadius: '8px', border: '1px solid #ffebeb', fontSize: '0.9rem' }}>
                            {order.customization.cakeMessage && (
                              <p style={{ margin: '0.25rem 0' }}><strong>Message:</strong> "{order.customization.cakeMessage}"</p>
                            )}
                            {order.customization.numberOfPortions && (
                              <p style={{ margin: '0.25rem 0' }}><strong>Parts:</strong> {order.customization.numberOfPortions}</p>
                            )}
                            {order.customization.eventType && (
                              <p style={{ margin: '0.25rem 0' }}><strong>Événement:</strong> {order.customization.eventType}</p>
                            )}
                            {order.customization.allergies && order.customization.allergies.length > 0 && (
                              <p style={{ margin: '0.25rem 0' }}><strong>Allergies:</strong> {order.customization.allergies.join(', ')}</p>
                            )}
                            {order.customization.specialRequest && (
                              <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#fff', borderRadius: '4px', border: '1px dashed #ffd1d1' }}>
                                <strong>Demande spéciale:</strong>
                                <p style={{ margin: '0.25rem 0', fontStyle: 'italic' }}>{order.customization.specialRequest}</p>
                              </div>
                            )}
                            {order.customization.aiImageUrl && (
                              <div style={{ marginTop: '0.5rem' }}>
                                <strong>Modèle IA :</strong>
                                <div style={{ marginTop: '0.5rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid #eee' }}>
                                  <img 
                                    src={order.customization.aiImageUrl} 
                                    alt="Modèle IA" 
                                    style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }} 
                                    onClick={() => window.open(order.customization?.aiImageUrl, '_blank')}
                                  />
                                </div>
                                <p style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.25rem', textAlign: 'center' }}>
                                  Cliquez pour agrandir
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p style={{ fontSize: '0.9rem', color: '#999', fontStyle: 'italic' }}>Aucune personnalisation demandée.</p>
                        )}

                        <div className="order-actions-admin" style={{ marginTop: '1.5rem' }}>
                          <h4 style={{ marginBottom: '1rem', color: '#333' }}>Actions</h4>
                          
                          {order.status === 'awaiting_quote' ? (
                            <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', border: '1px solid #e1bee7' }}>
                              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', color: '#9c27b0' }}>💰 Définir le prix du devis</p>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input
                                  type="number"
                                  placeholder="Prix en €"
                                  value={quotePrices[order.id] || ''}
                                  onChange={(e) => setQuotePrices(prev => ({ ...prev, [order.id]: e.target.value }))}
                                  style={{
                                    padding: '0.4rem 0.8rem',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    width: '120px'
                                  }}
                                />
                                <button
                                  onClick={() => handleUpdateQuote(order.id)}
                                  style={{
                                    background: '#9c27b0',
                                    color: 'white',
                                    border: 'none',
                                    padding: '0.4rem 1rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: 'bold'
                                  }}
                                >
                                  Envoyer le Devis
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="status-buttons" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              {order.status === 'pending' && (
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')} style={{ background: '#2196f3', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                  Confirmer
                                </button>
                              )}
                              {(order.status === 'confirmed' || order.status === 'pending') && (
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'preparing')} style={{ background: '#9c27b0', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                  Préparer
                                </button>
                              )}
                              {order.status === 'preparing' && (
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'ready')} style={{ background: '#ff9800', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                  Marquer Prête
                                </button>
                              )}
                              {order.status === 'ready' && (
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'delivered')} style={{ background: '#4caf50', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                  Marquer Livrée
                                </button>
                              )}
                              {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                <button onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')} style={{ background: '#f44336', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                  Annuler
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Formulaire d'ajout/modification de produit */}
        {activeTab === 'products' && showForm && (
          <div className="product-form-container">
            <h2>{editingProduct ? 'Modifier le produit' : 'Nouveau produit'}</h2>
            <form onSubmit={handleSubmit} className="product-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Nom du produit</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Prix (€)</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={4}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Catégorie</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="cake">Gâteau</option>
                    <option value="pastry">Pâtisserie</option>
                    <option value="dessert">Dessert</option>
                    <option value="special">Spécial</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      name="available"
                      checked={formData.available}
                      onChange={handleInputChange}
                    />
                    Disponible
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    name="track_stock"
                    checked={formData.track_stock}
                    onChange={(e) => setFormData(prev => ({ ...prev, track_stock: e.target.checked }))}
                  />
                  Activer le suivi de stock
                </label>
              </div>

              {formData.track_stock && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Quantité en stock</label>
                    <input
                      type="number"
                      name="stock_quantity"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: parseInt(e.target.value) || 0 }))}
                      min="0"
                      required={formData.track_stock}
                    />
                  </div>
                  <div className="form-group">
                    <label>Seuil d'alerte (stock faible)</label>
                    <input
                      type="number"
                      name="stock_low_threshold"
                      value={formData.stock_low_threshold}
                      onChange={(e) => setFormData(prev => ({ ...prev, stock_low_threshold: parseInt(e.target.value) || 5 }))}
                      min="0"
                      required={formData.track_stock}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  required={!editingProduct}
                />
                {formData.imagePreview && (
                  <img src={formData.imagePreview} alt="Preview" className="image-preview" />
                )}
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? 'Enregistrement...' : editingProduct ? 'Modifier' : 'Créer'}
              </button>
            </form>
          </div>
        )}

        {/* Liste des produits */}
        {activeTab === 'products' && (
          <div className="products-list">
            <h2>Liste des produits ({products.length})</h2>
            {products.length === 0 ? (
              <p className="no-products">Aucun produit pour le moment</p>
            ) : (
              <div className="products-grid">
                {products.map((product) => (
                  <div key={product.id} className="product-card-admin">
                    <img src={product.image_url} alt={product.name} />
                    <div className="product-info-admin">
                      <h3>{product.name}</h3>
                      <p className="product-price">{product.price.toFixed(2)} €</p>
                      <p className="product-category">{product.category}</p>
                      <div className="product-actions">
                        <button onClick={() => handleEdit(product)} className="edit-btn">
                          Modifier
                        </button>
                        <button onClick={() => handleDelete(product.id)} className="delete-btn">
                          Supprimer
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section Paramètres */}
        {activeTab === 'settings' && (
          <div className="settings-container">
            <h2>Paramètres de l'application</h2>
            <div className="settings-section">
              <h3>Mot de confirmation Chef</h3>
              <p className="settings-description">
                Ce mot est requis pour créer un compte chef lors de l'inscription.
              </p>
              <div className="settings-input-group">
                <label>Mot de confirmation actuel :</label>
                <input
                  type="text"
                  value={newChefConfirmationWord}
                  onChange={(e) => setNewChefConfirmationWord(e.target.value)}
                  placeholder="Entrez le nouveau mot de confirmation"
                  className="settings-input"
                />
                <small className="settings-hint">
                  Le mot de confirmation doit contenir 3 mots séparés par des espaces
                </small>
              </div>
              <button
                onClick={handleUpdateChefConfirmationWord}
                className="update-settings-btn"
                disabled={loading || !newChefConfirmationWord.trim()}
              >
                {loading ? 'Mise à jour...' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
