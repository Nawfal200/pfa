import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { getProductReviews, upsertReview, deleteReview } from '../../lib/database';
import { useToast } from '../ui/Toast';
import type { ProductReview } from '../../types';
import './ProductReviews.css';

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

const ProductReviews = ({ productId, productName }: ProductReviewsProps) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProductReviews(productId);
      setReviews(data);
    } catch (error) {
      console.error(t('productReviews.logs.loadError'), error);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast(t('productReviews.messages.loginRequired'), 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await upsertReview(productId, user.id, rating, comment);
      showToast(t('productReviews.messages.saved'), 'success');
      setShowForm(false);
      setComment('');
      setRating(5);
      loadReviews();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || t('productReviews.messages.saveError');
      showToast(`${t('productReviews.messages.errorPrefix')}${msg}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm(t('productReviews.messages.confirmDelete'))) return;

    try {
      await deleteReview(reviewId);
      showToast(t('productReviews.messages.deleted'), 'success');
      loadReviews();
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || t('productReviews.messages.deleteError');
      showToast(`${t('productReviews.messages.errorPrefix')}${msg}`, 'error');
    }
  };

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const userReview = user ? reviews.find(r => r.user_id === user.id) : null;

  return (
    <div className="product-reviews">
      <div className="reviews-header">
        <h3>{t('productReviews.title', { name: productName, count: reviews.length })}</h3>
        {averageRating > 0 && (
          <div className="average-rating">
            <span className="rating-stars">
              {'★'.repeat(Math.round(averageRating))}
              {'☆'.repeat(5 - Math.round(averageRating))}
            </span>
            <span className="rating-value">{averageRating.toFixed(1)}</span>
          </div>
        )}
      </div>

      {user && !userReview && !showForm && (
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          {t('productReviews.actions.leaveReview')}
        </button>
      )}

      {showForm && (
        <form className="review-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('productReviews.fields.rating')}</label>
            <div className="rating-input">
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`rating-btn ${rating >= r ? 'active' : ''}`}
                  onClick={() => setRating(r)}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="comment">{t('productReviews.fields.comment')}</label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              placeholder={t('productReviews.fields.commentPlaceholder')}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
              {t('productReviews.actions.cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? t('productReviews.actions.sending') : t('productReviews.actions.publish')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="loading">{t('productReviews.loading')}</div>
      ) : reviews.length === 0 ? (
        <div className="no-reviews">
          <p>{t('productReviews.empty')}</p>
        </div>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => (
            <div key={review.id} className="review-item">
              <div className="review-header">
                <div className="review-rating">
                  {'★'.repeat(review.rating)}
                  {'☆'.repeat(5 - review.rating)}
                </div>
                <div className="review-date">
                  {new Date(review.created_at).toLocaleDateString(i18n.language.startsWith('en') ? 'en-GB' : 'fr-FR')}
                </div>
                {user && review.user_id === user.id && (
                  <button
                    className="delete-review-btn"
                    onClick={() => handleDelete(review.id)}
                    aria-label={t('productReviews.actions.deleteAria')}
                  >
                    ✕
                  </button>
                )}
              </div>
              {review.comment && <p className="review-comment">{review.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductReviews;
