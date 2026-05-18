import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useChef } from '../../hooks/useChef';
import { generateText } from '../../lib/ai';
import './ClientChatbot.css';
import { useToast } from '../ui/Toast';

const moods = ['heureux', 'stressé', 'romantique', 'fatigué', 'festif'];

const ClientChatbot = () => {
  const { t } = useTranslation();
  const { isClient } = useChef();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<string>('heureux');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [assistantText, setAssistantText] = useState<string>('');
  const [serviceUsed, setServiceUsed] = useState<string>('');

  // Pas de chargement catalogue requis pour une réponse 100% texte

  const fallbackLocalText = useCallback(() => {
    const normMood = mood.toLowerCase();
    if (normMood.includes('romantique')) {
      return t('chatbot.fallback.romantic');
    }
    if (normMood.includes('stressé') || normMood.includes('fatigué')) {
      return t('chatbot.fallback.relax');
    }
    return t('chatbot.fallback.default');
  }, [mood, t]);

  const handleSuggest = async () => {
    setLoading(true);
    setAssistantText('');
    setServiceUsed('');
    try {
      const res = await generateText({
        mood,
        message,
      });
      
      const text = res.text && res.text.trim().length > 0 ? res.text : fallbackLocalText();
      setAssistantText(text);
      if (res.serviceUsed) setServiceUsed(res.serviceUsed);
    } catch {
      setAssistantText(fallbackLocalText());
      setServiceUsed(t('chatbot.service.localFallback'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoToGenerator = () => {
    if (!assistantText) {
      showToast(t('chatbot.messages.getSuggestionFirst'), 'warning');
      return;
    }
    localStorage.setItem('pending_ai_prompt', assistantText);
    navigate('/customize');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(assistantText);
      showToast(t('chatbot.messages.copied'), 'success');
    } catch {
      showToast(t('chatbot.messages.copyError'), 'error');
    }
  };

  if (!isClient) return null;

  return (
    <>
      <button className="chatbot-fab" onClick={() => setOpen(v => !v)} aria-label={t('chatbot.aria.assistant')}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a4 4 0 0 1-4 4H7l-4 4V5a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v10z" />
        </svg>
      </button>
      {open && (
        <div className="chatbot-panel">
          <div className="chatbot-header">
            <div className="chatbot-title">{t('chatbot.title')}</div>
            <div className="chatbot-actions">
              <button className="chatbot-action" onClick={() => setOpen(false)} aria-label={t('chatbot.aria.close')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
          <div className="chatbot-body">
            <div className="mood-list">
              {moods.map(m => (
                <button
                  key={m}
                  className={`mood-chip ${mood === m ? 'active' : ''}`}
                  onClick={() => setMood(m)}
                >
                  {m}
                </button>
              ))}
            </div>

            <textarea
              className="chat-textarea"
              placeholder={t('chatbot.inputPlaceholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            {assistantText && (
              <div className="assistant-response">
                <div className="response-header">
                  <span>{t('chatbot.suggestionTitle')}</span>
                  {serviceUsed && (
                    <span className={`service-badge ${serviceUsed.toLowerCase().replace(' ', '-')}`}>
                      via {serviceUsed}
                    </span>
                  )}
                </div>
                <div className="assistant-text">{assistantText}</div>
                <div className="response-actions">
                  <button className="copy-btn" onClick={handleCopyText}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    {t('chatbot.actions.copy')}
                  </button>
                  <button className="generate-btn" onClick={handleGoToGenerator}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    {t('chatbot.actions.visual')}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="chat-footer">
            <div className="footer-info">
              <span>{t('chatbot.footerLine1')}</span>
              <span>{t('chatbot.footerLine2')}</span>
            </div>
            <div className="footer-buttons">
              <button className="suggest-btn" onClick={handleSuggest} disabled={loading}>
                {loading ? t('chatbot.actions.analyzing') : t('chatbot.actions.suggest')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ClientChatbot;
