import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getUserProfile, upsertUserProfile, getChefConfirmationWord, getVideos } from '../lib/database';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types';
import './Auth.css';

const Auth = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, userRole: authRole, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailNotConfirmed, setEmailNotConfirmed] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('client');
  const [chefConfirmation, setChefConfirmation] = useState('');
  const [chefConfirmationWord, setChefConfirmationWord] = useState<string | null>(null);
  const [videos, setVideos] = useState<string[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (!authLoading && user) {
      if (authRole === 'chef') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/shop', { replace: true });
      }
    }
  }, [user, authRole, authLoading, navigate]);

  useEffect(() => {
    const loadChefConfirmationWord = async () => {
      if (isSupabaseConfigured()) {
        try {
          const word = await getChefConfirmationWord();
          if (word) {
            // Normaliser le mot (trim + lowercase pour comparaison)
            setChefConfirmationWord(word.trim());
            console.log('Mot de confirmation chef chargé depuis la base de données');
          } else {
            // Fallback si le mot n'est pas trouvé dans la base
            console.warn('Mot de confirmation non trouvé dans la base, utilisation du mot par défaut');
            setChefConfirmationWord('patisserie chef admin');
          }
        } catch (error) {
          console.error('Erreur lors du chargement du mot de confirmation:', error);
          // Fallback en cas d'erreur
          setChefConfirmationWord('patisserie chef admin');
        }
      } else {
        // Fallback si Supabase n'est pas configuré
        console.warn('Supabase non configuré, utilisation du mot par défaut');
        setChefConfirmationWord('patisserie chef admin');
      }
    };
    loadChefConfirmationWord();
  }, []);

  useEffect(() => {
    const loadVideos = async () => {
      try {
        const videosData = await getVideos();
        if (videosData && videosData.length > 0) {
          const videoUrls = videosData.map(v => v.video_url);
          setVideos(videoUrls);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des vidéos pour l\'auth:', error);
      }
    };

    loadVideos();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
    if (emailNotConfirmed) setEmailNotConfirmed(false);
  };

  const handleRoleChange = (role: UserRole) => {
    setUserRole(role);
    setChefConfirmation('');
    if (error) setError(null);
  };

  useEffect(() => {
    if (isLogin) {
      setUserRole('client');
      setChefConfirmation('');
      setFormData({ email: '', password: '', confirmPassword: '' });
    }
  }, [isLogin]);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setError('Supabase n\'est pas configuré. Veuillez ajouter vos credentials dans le fichier .env');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!isSupabaseConfigured()) {
      setError('Veuillez configurer Supabase dans le fichier .env');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (signInError) {
          const errorMsg = signInError.message || '';
          const errorCode = signInError.status || signInError.code || '';

          // Gestion spécifique des erreurs
          if (errorMsg.includes('Email not confirmed') || errorMsg.includes('email_not_confirmed')) {
            setEmailNotConfirmed(true);
            throw new Error(t('auth.errors.emailNotConfirmed'));
          } else if (errorCode === 400 || errorMsg.includes('Invalid login credentials') || errorMsg.includes('invalid_credentials')) {
            throw new Error(t('auth.errors.invalidCredentials'));
          } else if (errorMsg.includes('Too many requests') || errorCode === 429) {
            throw new Error(t('auth.errors.tooManyRequests'));
          } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
            throw new Error(t('auth.errors.network'));
          } else {
            throw new Error(t('auth.errors.unexpected'));
          }
        }

        if (data?.user) {
          // Récupérer le profil pour savoir où rediriger
          const profile = await getUserProfile(data.user.id);
          if (profile?.role === 'chef') {
            navigate('/admin');
          } else {
            navigate('/shop');
          }
        }
      } else {
        if (formData.password !== formData.confirmPassword) {
          throw new Error(t('auth.errors.passwordsDontMatch'));
        }

        if (formData.password.length < 6) {
          throw new Error(t('auth.errors.passwordTooShort'));
        }

        if (userRole === 'chef') {
          // Vérifier que le mot de confirmation est chargé
          if (!chefConfirmationWord) {
            throw new Error(t('auth.errors.chefWordLoading'));
          }
          
          // Comparer les mots en ignorant la casse et les espaces
          const userInput = chefConfirmation.trim().toLowerCase();
          const expectedWord = chefConfirmationWord.trim().toLowerCase();
          
          if (!userInput || userInput !== expectedWord) {
            throw new Error(t('auth.errors.chefWordIncorrect'));
          }
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
        });

        if (signUpError) {
          const errorMsg = signUpError.message || '';
          if (errorMsg.includes('already registered')) {
            throw new Error(t('auth.errors.emailAlreadyRegistered'));
          }
          throw new Error(`${t('auth.errors.unexpected')}: ${errorMsg}`);
        }

        if (!data?.user) {
          throw new Error(t('auth.errors.userNotCreated'));
        }

        // Attendre un peu pour que le trigger crée le profil par défaut (si nécessaire)
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Créer ou mettre à jour le profil avec le bon rôle
        // Le trigger crée un profil 'client' par défaut, mais on veut le rôle choisi par l'utilisateur
        try {
          const profile = await upsertUserProfile(data.user.id, userRole);
          if (!profile) {
            console.warn('Le profil n\'a pas pu être créé/mis à jour, mais l\'utilisateur est créé.');
            // Ne pas bloquer l'inscription si le profil échoue, le trigger l'a peut-être créé
          }
        } catch (profileError: unknown) {
          console.error('Erreur lors de la création/mise à jour du profil:', profileError);
          // Ne pas bloquer l'inscription, le trigger a peut-être créé un profil par défaut
          // L'utilisateur pourra toujours se connecter et le profil sera corrigé lors de la connexion
        }

        // Maintenant on peut débloquer le formulaire
        setLoading(false);

        // Gérer la redirection selon si l'email est confirmé ou non
        if (data.user.email_confirmed_at) {
          // Email déjà confirmé (peut arriver si l'email confirmation est désactivé)
          showToast(t('auth.messages.registerSuccess'), 'success');
          if (userRole === 'chef') {
            navigate('/admin');
          } else {
            navigate('/shop');
          }
        } else {
          // Email non confirmé, demander à l'utilisateur de vérifier son email
          showToast(t('auth.messages.registerSuccessConfirm'), 'success');
          setIsLogin(true);
          setFormData({ email: formData.email, password: '', confirmPassword: '' });
          setUserRole('client');
          setChefConfirmation('');
        }
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message || t('auth.errors.unexpected');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!formData.email) {
      setError(t('auth.errors.enterEmail'));
      return;
    }

    setLoading(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: formData.email,
      });
      if (resendError) throw resendError;
      alert(t('auth.errors.resendSuccess'));
      setEmailNotConfirmed(false);
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message || t('auth.errors.resendError');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'facebook') => {
    setError(null);
    setLoading(true);

    if (!isSupabaseConfigured()) {
      setError('Veuillez configurer Supabase');
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/shop` },
      });
      if (error) throw error;
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message || `${t('auth.errors.unexpected')} ${provider}`;
      setError(msg);
      setLoading(false);
    }
  };

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { level: 0, text: '', color: '' };
    if (password.length < 6) return { level: 1, text: t('auth.passwordStrength.weak'), color: 'var(--color-error)' };
    if (password.length < 10) return { level: 2, text: t('auth.passwordStrength.medium'), color: 'var(--color-warning)' };
    return { level: 3, text: t('auth.passwordStrength.strong'), color: 'var(--color-success)' };
  };

  const passwordStrength = getPasswordStrength(formData.password);

  return (
    <div className="auth-page">
      {/* Left Panel - Brand */}
      <div className="auth-brand">
        {videos.length > 0 ? (
          <video
            ref={videoRef}
            key={currentVideoIndex}
            className="auth-video-bg"
            autoPlay
            muted
            loop={false}
            playsInline
            onEnded={() => {
              setCurrentVideoIndex((prevIndex) => (prevIndex + 1) % videos.length);
            }}
            onError={() => {
              setCurrentVideoIndex((prevIndex) => (prevIndex + 1) % videos.length);
            }}
          >
            <source src={videos[currentVideoIndex]} type="video/mp4" />
          </video>
        ) : (
          <div className="auth-brand-fallback"></div>
        )}
        <div className="auth-brand-overlay"></div>
        <Link to="/" className="brand-logo">
          <span className="brand-icon"></span>
          <span className="brand-name">Pâtisserie</span>
        </Link>
        <div className="brand-content">
          <h1 className="brand-title">
            {t('auth.brand.title')}
          </h1>
          <p className="brand-subtitle">
            {t('auth.brand.subtitle')}
          </p>
        </div>
        <div className="brand-decorations"></div>
      </div>

      {/* Right Panel - Form */}
      <div className="auth-form-panel">
        <div className="auth-form-container">
          {/* Tabs */}
          <div className="auth-tabs">
            <button
              className={`auth-tab ${isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(true)}
            >
              {t('auth.tabs.login')}
            </button>
            <button
              className={`auth-tab ${!isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(false)}
            >
              {t('auth.tabs.register')}
            </button>
          </div>

          {/* Header */}
          <div className="auth-header">
            <h2 className="auth-title">
              {isLogin ? t('auth.header.login.title') : t('auth.header.register.title')}
            </h2>
            <p className="auth-subtitle">
              {isLogin
                ? t('auth.header.login.subtitle')
                : t('auth.header.register.subtitle')}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="auth-error">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="m15 9-6 6M9 9l6 6" />
              </svg>
              <span>{error}</span>
              {emailNotConfirmed && (
                <button onClick={handleResendConfirmation} disabled={loading} className="resend-btn">
                  {t('auth.resendBtn')}
                </button>
              )}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="email">{t('auth.fields.email')}</label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  placeholder={t('auth.fields.emailPlaceholder')}
                  className="input"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">{t('auth.fields.password')}</label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  placeholder={t('auth.fields.passwordPlaceholder')}
                  className="input"
                />
              </div>
              {!isLogin && formData.password && (
                <div className="password-strength">
                  <div className="strength-bars">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`strength-bar ${passwordStrength.level >= level ? 'active' : ''}`}
                        style={{ backgroundColor: passwordStrength.level >= level ? passwordStrength.color : undefined }}
                      />
                    ))}
                  </div>
                  <span className="strength-text" style={{ color: passwordStrength.color }}>
                    {passwordStrength.text}
                  </span>
                </div>
              )}
            </div>

            {!isLogin && (
              <>
                <div className="form-group">
                  <label htmlFor="confirmPassword">{t('auth.fields.confirmPassword')}</label>
                  <div className="input-wrapper">
                    <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                      placeholder={t('auth.fields.passwordPlaceholder')}
                      className="input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>{t('auth.fields.type')}</label>
                  <div className="role-selector">
                    <button
                      type="button"
                      className={`role-option ${userRole === 'client' ? 'active' : ''}`}
                      onClick={() => handleRoleChange('client')}
                    >
                      <span className="role-icon"></span>
                      <span className="role-name">{t('auth.roles.client')}</span>
                      <span className="role-desc">{t('auth.roles.clientDesc')}</span>
                    </button>
                    <button
                      type="button"
                      className={`role-option ${userRole === 'chef' ? 'active' : ''}`}
                      onClick={() => handleRoleChange('chef')}
                    >
                      <span className="role-icon"></span>
                      <span className="role-name">{t('auth.roles.chef')}</span>
                      <span className="role-desc">{t('auth.roles.chefDesc')}</span>
                    </button>
                  </div>
                </div>

                {userRole === 'chef' && (
                  <div className="form-group chef-confirmation">
                    <label htmlFor="chefConfirmation">{t('auth.fields.chefConfirmation')}</label>
                    <input
                      type="text"
                      id="chefConfirmation"
                      value={chefConfirmation}
                      onChange={(e) => setChefConfirmation(e.target.value)}
                      required
                      placeholder={t('auth.fields.chefPlaceholder')}
                      className="input"
                    />
                    <small className="hint">{t('auth.fields.chefHint')}</small>
                  </div>
                )}
              </>
            )}

            <button type="submit" className="btn btn-primary btn-lg submit-btn" disabled={loading}>
              {loading ? (
                <span className="loading-spinner"></span>
              ) : isLogin ? (
                t('auth.login.button')
              ) : (
                t('auth.register.button')
              )}
            </button>
          </form>

          {/* Divider */}
          {isLogin && (
            <>
              <div className="auth-divider">
                <span>{t('auth.divider')}</span>
              </div>

              {/* Social Login */}
              <div className="social-buttons">
                <button
                  type="button"
                  onClick={() => handleOAuth('google')}
                  className="social-btn google"
                  disabled={loading}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {t('auth.social.google')}
                </button>
                <button
                  type="button"
                  onClick={() => handleOAuth('facebook')}
                  className="social-btn facebook"
                  disabled={loading}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  {t('auth.social.facebook')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
