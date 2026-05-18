import { useState } from 'react';
import Header from '../components/Header';
import AICustomizer from '../components/product/AICustomizer';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import type { Product } from '../types';
import './CustomizationPage.css';

const CustomizationPage = () => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [aiImageUrl, setAiImageUrl] = useState<string | null>(null);

  const handleOrderCustom = () => {
    if (!aiImageUrl) {
      showToast('Veuillez d\'abord générer un visuel avec l\'IA', 'error');
      return;
    }

    // Créer une demande de devis au lieu d'un produit panier
    const quoteRequest: Product = {
      id: 'quote-' + Date.now(),
      name: 'Demande de Devis : Gâteau Sur-Mesure',
      description: 'Création personnalisée générée par IA - En attente d\'estimation du Chef',
      price: 0, // Prix à 0 car c'est un devis
      category: 'cake',
      image_url: aiImageUrl,
      available: true,
      created_by: user?.id || 'system',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Ajouter au panier (ou un flux dédié aux devis)
    addToCart(quoteRequest, 1);
    
    showToast('Votre demande de devis a été ajoutée au panier ! Le Chef estimera le prix final.', 'success');
    navigate('/cart');
  };

  return (
    <div className="customization-page">
      <Header />
      <main className="custom-container animate-fadeIn">
        <div className="custom-hero">
          <h1 className="gold-text">Atelier de Création IA</h1>
          <p>Imaginez votre gâteau, notre IA le dessine, notre Chef le réalise.</p>
        </div>

        <div className="custom-content">
          <div className="custom-card">
            <AICustomizer onImageGenerated={(url) => setAiImageUrl(url)} />
            
            {aiImageUrl && (
              <div className="custom-actions animate-slideUp">
                <div className="price-estimate">
                  <span>Prix :</span>
                  <span className="price">Sur Devis (par le Chef)</span>
                </div>
                <button className="btn btn-primary btn-lg" onClick={handleOrderCustom}>
                  Demander un devis
                </button>
              </div>
            )}
          </div>

          <div className="custom-info">
            <h3>Comment ça marche ?</h3>
            <div className="info-steps">
              <div className="step">
                <span className="step-num">1</span>
                <h4>Discutez</h4>
                <p>Expliquez votre idée à notre assistant DeepSeek pour obtenir le prompt parfait.</p>
              </div>
              <div className="step">
                <span className="step-num">2</span>
                <h4>Générez</h4>
                <p>Copiez le prompt et lancez la génération du visuel haute fidélité.</p>
              </div>
              <div className="step">
                <span className="step-num">3</span>
                <h4>Commandez</h4>
                <p>Le Chef réalise votre gâteau sur-mesure à partir du modèle généré.</p>
              </div>
            </div>

            <div className="ai-guide-section animate-slideUp">
              <h3>Besoin d'inspiration ?</h3>
              <div className="guide-grid">
                <div className="guide-item">
                  <h5>📐 Formes</h5>
                  <ul>
                    <li>Rond, Carré, Cœur, Étoile</li>
                    <li>Sculpté (3D), Multi-étages</li>
                    <li>Naked ou Bords Arrondis</li>
                  </ul>
                </div>
                <div className="guide-item">
                  <h5>🎨 Couleurs</h5>
                  <ul>
                    <li>Pastels (Rose, Bleu, Pêche)</li>
                    <li>Luxe (Or, Argent, Noir)</li>
                    <li>Dégradés (Ombré), Marbré</li>
                  </ul>
                </div>
                <div className="guide-item">
                  <h5>🎭 Thèmes</h5>
                  <ul>
                    <li>Mariage Bohème, Vintage</li>
                    <li>Enfant (Licorne, Espace)</li>
                    <li>Minimaliste, Floral, Artistique</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomizationPage;
