import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { isFavorite, addToFavorites, removeFromFavorites } from '../../lib/database';
import { useToast } from '../ui/Toast';
import './FavoriteButton.css';

interface FavoriteButtonProps {
  productId: string;
  className?: string;
}

const FavoriteButton = ({ productId, className = '' }: FavoriteButtonProps) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const checkFavorite = useCallback(async () => {
    if (!user) return;
    try {
      const isFav = await isFavorite(user.id, productId);
      setFavorited(isFav);
    } catch (error) {
      console.error('Erreur lors de la vérification des favoris:', error);
    } finally {
      setLoading(false);
    }
  }, [user, productId]);

  useEffect(() => {
    if (user) {
      checkFavorite();
    } else {
      setLoading(false);
    }
  }, [user, productId, checkFavorite]);

  const handleToggle = async () => {
    if (!user) {
      showToast('Veuillez vous connecter pour ajouter aux favoris', 'warning');
      return;
    }

    setToggling(true);
    try {
      if (favorited) {
        await removeFromFavorites(user.id, productId);
        setFavorited(false);
        showToast('Retiré des favoris', 'success');
      } else {
        await addToFavorites(user.id, productId);
        setFavorited(true);
        showToast('Ajouté aux favoris', 'success');
      }
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || 'Action impossible';
      showToast('Erreur: ' + msg, 'error');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <button className={`favorite-btn ${className}`} disabled>
        <span className="favorite-icon">♡</span>
      </button>
    );
  }

  return (
    <button
      className={`favorite-btn ${favorited ? 'favorited' : ''} ${className}`}
      onClick={handleToggle}
      disabled={toggling || !user}
      aria-label={favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      <span className="favorite-icon">{favorited ? '♥' : '♡'}</span>
    </button>
  );
};

export default FavoriteButton;
