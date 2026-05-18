import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { generateImage } from '../../lib/ai';
import './AICustomizer.css';

interface AICustomizerProps {
  onImageGenerated: (imageUrl: string) => void;
}

const AICustomizer = ({ onImageGenerated }: AICustomizerProps) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<'idle' | 'requesting' | 'polling' | 'loading'>('idle');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const pendingPrompt = localStorage.getItem('pending_ai_prompt');
    if (pendingPrompt) {
      setPrompt(pendingPrompt);
      localStorage.removeItem('pending_ai_prompt');
    }
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGenerationStep('requesting');
    setImageError(false);
    setGeneratedImage(null);
    
    try {
      // Le polling est géré à l'intérieur de generateImage
      // On passe en mode 'polling' juste après l'envoi initial (approximatif)
      setTimeout(() => setGenerationStep('polling'), 2000);

      const result = await generateImage(prompt);
      
      if (result.imageUrl) {
        setGenerationStep('loading');
        setGeneratedImage(result.imageUrl);
        onImageGenerated(result.imageUrl);
      } else {
        setImageError(true);
        setIsGenerating(false);
        setGenerationStep('idle');
      }
    } catch (error) {
      setImageError(true);
      setIsGenerating(false);
      setGenerationStep('idle');
    }
  };

  const getButtonText = () => {
    return t(`ai.steps.${generationStep}`);
  };

  return (
    <div className="ai-customizer">
      <div className="ai-image-section">
        <div className="ai-header">
          <span className="ai-icon">✨</span>
          <h3>{t('ai.title')}</h3>
        </div>
        
        <p className="ai-description">
          {t('ai.description')}
        </p>

        <div className="ai-input-group">
          <textarea
            className="ai-textarea"
            placeholder={t('ai.placeholder')}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isGenerating}
          />
          <button 
            className={`ai-generate-btn ${isGenerating ? 'loading' : ''}`}
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? (
              <>
                <span className="spinner"></span>
                {getButtonText()}
              </>
            ) : t('ai.generate')}
          </button>
        </div>

        {imageError && (
          <div className="ai-error animate-fadeIn">
            <p>❌ {t('ai.error')}</p>
            <div className="ai-error-actions">
              <button 
                className="ai-retry-btn"
                onClick={() => handleGenerate()}
              >
                {t('ai.retry')}
              </button>
              <p className="ai-error-hint">
                {t('ai.hint')}
              </p>
            </div>
          </div>
        )}

        {generatedImage && (
          <div className={`ai-result animate-fadeIn ${isGenerating && generationStep !== 'loading' ? 'hidden-loading' : ''}`}>
            <div className="ai-preview-wrapper">
              <img 
                src={generatedImage} 
                alt={t('ai.preview')} 
                className="ai-preview-img"
                onLoad={() => {
                  setIsGenerating(false);
                  setGenerationStep('idle');
                }}
                onError={(_e) => {
                  console.error('Erreur de chargement de l\'image générée:', generatedImage);
                  setImageError(true);
                  setIsGenerating(false);
                  setGenerationStep('idle');
                }}
              />
              <div className="ai-badge">{t('ai.generated')}</div>
            </div>
            {!isGenerating && (
              <p className="ai-success-msg">
                ✅ {t('ai.success')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AICustomizer;
