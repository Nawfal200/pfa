import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { Product, OrderCustomization } from '../../types';
import './ProductConfigurator.css';

interface ProductConfiguratorProps {
  product: Product;
  customization: OrderCustomization;
  onCustomizationChange: (customization: OrderCustomization) => void;
}

const ALLERGIES_OPTIONS = [
  { id: 'gluten-free', label: 'configurator.options.allergies.gluten-free', color: '#f59e0b' },
  { id: 'lactose-free', label: 'configurator.options.allergies.lactose-free', color: '#3b82f6' },
  { id: 'vegan', label: 'configurator.options.allergies.vegan', color: '#10b981' },
  { id: 'nut-free', label: 'configurator.options.allergies.nut-free', color: '#ef4444' },
];

const EVENT_TYPES = [
  { id: 'birthday', label: 'configurator.options.events.birthday', color: '#ec4899' },
  { id: 'wedding', label: 'configurator.options.events.wedding', color: '#a855f7' },
  { id: 'baptism', label: 'configurator.options.events.baptism', color: '#06b6d4' },
  { id: 'corporate', label: 'configurator.options.events.corporate', color: '#6366f1' },
  { id: 'other', label: 'configurator.options.events.other', color: '#f59e0b' },
];

const PORTIONS_OPTIONS = [6, 8, 10, 12, 15, 20, 25, 30, 40, 50];

const COLORS = [
  { name: 'Rose', value: '#f472b6', class: 'color-pink' },
  { name: 'Bleu', value: '#60a5fa', class: 'color-blue' },
  { name: 'Vert', value: '#34d399', class: 'color-green' },
  { name: 'Jaune', value: '#fbbf24', class: 'color-yellow' },
  { name: 'Violet', value: '#a78bfa', class: 'color-purple' },
  { name: 'Blanc', value: '#ffffff', class: 'color-white' },
  { name: 'Chocolat', value: '#92400e', class: 'color-brown' },
];

const DECORATIONS = [
  { id: 'flowers', label: 'configurator.options.decorations.flowers' },
  { id: 'chocolate', label: 'configurator.options.decorations.chocolate' },
  { id: 'fruits', label: 'configurator.options.decorations.fruits' },
  { id: 'gold', label: 'configurator.options.decorations.gold' },
  { id: 'ribbon', label: 'configurator.options.decorations.ribbon' },
];

type PreviewState = {
  message: string;
  portions: number;
  color: string;
  decorations: string[];
  eventType: OrderCustomization['eventType'];
};

const ProductConfigurator = ({ product, customization, onCustomizationChange }: ProductConfiguratorProps) => {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<PreviewState>({
    message: customization.cakeMessage || '',
    portions: customization.numberOfPortions || 8,
    color: '#f472b6',
    decorations: [] as string[],
    eventType: (customization.eventType || 'birthday') as OrderCustomization['eventType'],
  });

  useEffect(() => {
    // Mettre à jour la prévisualisation quand la personnalisation change
    setPreview(prev => ({
      ...prev,
      message: customization.cakeMessage || '',
      portions: customization.numberOfPortions || 8,
      eventType: customization.eventType || 'birthday',
    }));
  }, [customization]);

  const updateCustomization = (updates: Partial<OrderCustomization>) => {
    const newCustomization = { ...customization, ...updates };
    onCustomizationChange(newCustomization);
  };

  const toggleAllergy = (allergyId: string) => {
    const allergies = customization.allergies || [];
    const newAllergies = allergies.includes(allergyId)
      ? allergies.filter(a => a !== allergyId)
      : [...allergies, allergyId];
    updateCustomization({ allergies: newAllergies });
  };

  const toggleDecoration = (decorationId: string) => {
    const newDecorations = preview.decorations.includes(decorationId)
      ? preview.decorations.filter(d => d !== decorationId)
      : [...preview.decorations, decorationId];
    setPreview(prev => ({ ...prev, decorations: newDecorations }));
  };

  const calculatePrice = () => {
    let basePrice = product.price;
    // Ajouter des frais selon les options
    if (preview.portions > 20) basePrice *= 1.2;
    if (preview.decorations.length > 2) basePrice += 5;
    if (customization.allergies && customization.allergies.length > 0) basePrice += 3;
    return basePrice;
  };

  return (
    <div className="product-configurator">
      <div className="configurator-layout">
        {/* Panneau de prévisualisation en temps réel */}
        <div className="preview-panel">
          <div className="preview-header">
            <h3>{t('configurator.preview')}</h3>
            <div className="preview-price">
              {t('configurator.estimatedPrice')} <strong>{calculatePrice().toFixed(2)} €</strong>
            </div>
          </div>
          
          <div className="preview-container">
            <div 
              className="preview-cake"
              style={{ 
                backgroundColor: preview.color,
                backgroundImage: preview.decorations.includes('flowers') 
                  ? 'radial-gradient(circle, rgba(255,182,193,0.3) 0%, transparent 70%)' 
                  : 'none'
              }}
            >
              {/* Image du produit */}
              <img 
                src={product.image_url} 
                alt={product.name}
                className="preview-product-image"
              />
              
              {/* Message sur le gâteau */}
              {preview.message && (
                <div className="preview-message" style={{ color: preview.color === '#ffffff' ? '#000' : '#fff' }}>
                  {preview.message}
                </div>
              )}
              
              <div className="preview-decorations"></div>
              
              {preview.eventType && (
                <div className="preview-event-badge"></div>
              )}
            </div>
            
            {/* Informations de personnalisation */}
            <div className="preview-info">
              <div className="preview-info-item">
                <span className="info-label">{t('configurator.parts')}</span>
                <span className="info-value">{preview.portions}</span>
              </div>
              {customization.allergies && customization.allergies.length > 0 && (
                <div className="preview-info-item">
                  <span className="info-label">{t('configurator.allergies')}</span>
                  <div className="allergy-badges">
                    {customization.allergies.map(allergy => {
                      const option = ALLERGIES_OPTIONS.find(a => a.id === allergy);
                      return option ? (
                        <span key={allergy} className="allergy-badge" style={{ backgroundColor: option.color }}>
                          {t(option.label)}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panneau de configuration */}
        <div className="config-panel">
          <h3 className="config-title">{t('configurator.title')}</h3>
          
          {/* Message sur le gâteau */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.messageLabel')}
            </label>
            <input
              type="text"
              className="config-input"
              maxLength={30}
              placeholder={t('configurator.messagePlaceholder')}
              value={customization.cakeMessage || ''}
              onChange={(e) => {
                updateCustomization({ cakeMessage: e.target.value });
                setPreview(prev => ({ ...prev, message: e.target.value }));
              }}
            />
            <div className="char-count">
              {(customization.cakeMessage || '').length}/30
            </div>
          </div>

          {/* Nombre de parts */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.portionsLabel')}
            </label>
            <div className="portions-grid">
              {PORTIONS_OPTIONS.map(portions => (
                <button
                  key={portions}
                  type="button"
                  className={`portion-btn ${preview.portions === portions ? 'active' : ''}`}
                  onClick={() => {
                    updateCustomization({ numberOfPortions: portions });
                    setPreview(prev => ({ ...prev, portions }));
                  }}
                >
                  {portions}
                </button>
              ))}
            </div>
          </div>

          {/* Type d'événement */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.eventLabel')}
            </label>
            <div className="event-grid">
              {EVENT_TYPES.map(event => (
                <button
                  key={event.id}
                  type="button"
                  className={`event-btn ${preview.eventType === event.id ? 'active' : ''}`}
                  style={{ 
                    borderColor: preview.eventType === event.id ? event.color : '#e5e7eb',
                    backgroundColor: preview.eventType === event.id ? `${event.color}15` : 'transparent'
                  }}
                  onClick={() => {
                    updateCustomization({ eventType: event.id as OrderCustomization['eventType'] });
                    setPreview(prev => ({ ...prev, eventType: event.id as OrderCustomization['eventType'] }));
                  }}
                >
                  <span className="event-label">{t(event.label)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Couleur principale */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.colorLabel')}
            </label>
            <div className="colors-grid">
              {COLORS.map(color => (
                <button
                  key={color.name}
                  type="button"
                  className={`color-btn ${preview.color === color.value ? 'active' : ''}`}
                  style={{ backgroundColor: color.value }}
                  onClick={() => setPreview(prev => ({ ...prev, color: color.value }))}
                  title={t(`configurator.options.colors.${color.name}`)}
                />
              ))}
            </div>
          </div>

          {/* Décorations */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.decorationsLabel')}
            </label>
            <div className="decorations-grid">
              {DECORATIONS.map(decoration => (
                <button
                  key={decoration.id}
                  type="button"
                  className={`decoration-btn ${preview.decorations.includes(decoration.id) ? 'active' : ''}`}
                  onClick={() => toggleDecoration(decoration.id)}
                >
                  <span className="decoration-label">{t(decoration.label)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Allergies */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.allergiesLabel')}
            </label>
            <div className="allergies-grid">
              {ALLERGIES_OPTIONS.map(option => (
                <button
                  key={option.id}
                  type="button"
                  className={`allergy-btn ${(customization.allergies || []).includes(option.id) ? 'active' : ''}`}
                  style={{ 
                    borderColor: (customization.allergies || []).includes(option.id) ? option.color : '#e5e7eb',
                    backgroundColor: (customization.allergies || []).includes(option.id) ? `${option.color}15` : 'transparent'
                  }}
                  onClick={() => toggleAllergy(option.id)}
                >
                  <span className="option-label">{t(option.label)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Demande spéciale */}
          <div className="config-section">
            <label className="config-label">
              {t('configurator.specialRequestLabel')}
            </label>
            <textarea
              className="config-textarea"
              rows={4}
              placeholder={t('configurator.specialRequestPlaceholder')}
              value={customization.specialRequest || ''}
              onChange={(e) => updateCustomization({ specialRequest: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductConfigurator;
