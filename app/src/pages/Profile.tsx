import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import Header from '../components/Header';
import './Profile.css';

interface UserMetadata {
  full_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  postal_code?: string;
}

const Profile = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<UserMetadata>({
    full_name: '',
    phone: '',
    address: '',
    city: '',
    postal_code: '',
  });

  useEffect(() => {
    if (user?.user_metadata) {
      const { full_name, phone, address, city, postal_code } = user.user_metadata;
      setFormData({
        full_name: full_name || '',
        phone: phone || '',
        address: address || '',
        city: city || '',
        postal_code: postal_code || '',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        data: formData,
      });

      if (error) throw error;

      showToast(t('profile.messages.updated'), 'success');
    } catch (error: unknown) {
      const msg = (error as { message?: string }).message || t('profile.messages.genericError');
      showToast(`${t('profile.messages.errorPrefix')}${msg}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="profile-page">
      <Header />
      <div className="profile-container">
        <div className="profile-header">
          <h1>{t('profile.title')}</h1>
          <p className="profile-subtitle">{t('profile.subtitle')}</p>
        </div>

        <div className="profile-content">
          <div className="profile-card">
            <div className="card-header">
              <span className="card-icon"></span>
              <h2>{t('profile.sections.personal')}</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="profile-form">
              <div className="form-group">
                <label htmlFor="email">{t('profile.fields.email')}</label>
                <input
                  type="email"
                  id="email"
                  value={user.email}
                  disabled
                  className="input-disabled"
                />
                <span className="input-hint">{t('profile.fields.emailHint')}</span>
              </div>

              <div className="form-group">
                <label htmlFor="full_name">{t('profile.fields.fullName')}</label>
                <input
                  type="text"
                  id="full_name"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder={t('profile.placeholders.fullName')}
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">{t('profile.fields.phone')}</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder={t('profile.placeholders.phone')}
                />
              </div>

              <div className="divider"></div>
              
              <div className="card-header">
                <span className="card-icon"></span>
                <h2>{t('profile.sections.delivery')}</h2>
              </div>

              <div className="form-group">
                <label htmlFor="address">{t('profile.fields.address')}</label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder={t('profile.placeholders.address')}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="postal_code">{t('profile.fields.postalCode')}</label>
                  <input
                    type="text"
                    id="postal_code"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleChange}
                    placeholder={t('profile.placeholders.postalCode')}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="city">{t('profile.fields.city')}</label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder={t('profile.placeholders.city')}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-save" disabled={loading}>
                  {loading ? t('profile.actions.saving') : t('profile.actions.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
