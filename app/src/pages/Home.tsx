import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import '../css/variables.css';
import '../css/animations.css';
import '../css/global.css';
import './Home.css';
import ImageCarousel from '../components/ImageCarousel';
import { getVideos } from '../lib/database';
import { getFolderImages } from '../lib/storage';

const Home = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, userRole, loading: authLoading } = useAuth();
  const isLoaded = true;
  const [videos, setVideos] = useState<string[]>([]);
  const [chefImages, setChefImages] = useState<string[]>([]);
  const [currentChefIndex, setCurrentChefIndex] = useState(0);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleDiscoverClick = () => {
    navigate('/shop');
  };

  useEffect(() => {
    // Si l'utilisateur est déjà connecté, on le redirige vers sa page principale
    if (!authLoading && user) {
      if (userRole === 'chef') {
        navigate('/admin');
      } else {
        navigate('/shop');
      }
    }
  }, [user, userRole, authLoading, navigate]);

  useEffect(() => {
    const loadVideos = async () => {
      try {
        const videosData = await getVideos();
        if (videosData && videosData.length > 0) {
          const videoUrls = videosData.map(v => v.video_url);
          setVideos(videoUrls);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des vidéos pour le hero:', error);
      }
    };

    loadVideos();
  }, []);

  useEffect(() => {
    const loadChefImages = async () => {
      try {
        const images = await getFolderImages('chefs');
        if (images && images.length > 0) {
          setChefImages(images);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des images des chefs:', error);
      }
    };

    loadChefImages();
  }, []);

  useEffect(() => {
    if (chefImages.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentChefIndex((prev) => (prev + 1) % chefImages.length);
    }, 5000); // Change toutes les 5 secondes

    return () => clearInterval(interval);
  }, [chefImages.length]);

  const features = [
    {
      title: t('home.features.quality.title'),
      description: t('home.features.quality.desc'),
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
      )
    },
    {
      title: t('home.features.ingredients.title'),
      description: t('home.features.ingredients.desc'),
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 3v19M5 8h14M8 13h8M10 18h4" />
        </svg>
      )
    },
    {
      title: t('home.features.love.title'),
      description: t('home.features.love.desc'),
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      )
    },
    {
      title: t('home.features.custom.title'),
      description: t('home.features.custom.desc'),
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      )
    },
  ];

  return (
    <div className={`home ${isLoaded ? 'loaded' : ''}`}>
      {/* Header is fixed, so it shows on top */}
      <Header />

      {/* Section Hero */}
      <section className="hero-section luxury-hero">
        <div className="hero-visual">
          {videos.length > 0 ? (
            <video
              ref={videoRef}
              key={currentVideoIndex}
              className="hero-main-image"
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
            <img src="/images/luxury/hero.png" alt="Haute Pâtisserie" className="hero-main-image" />
          )}
          <div className="hero-overlay-cinematic"></div>
        </div>
        <div className="hero-content luxury-content">
          <span className="hero-badge luxury-badge animate-fadeInDown">{t('home.hero.badge')}</span>
          <h1 className="hero-title luxury-title">
            {t('home.hero.title').split(' ')[0]} {t('home.hero.title').split(' ')[1]} {t('home.hero.title').split(' ')[2]} <span className="text-accent underline-gold">{t('home.hero.title').split(' ')[3]}</span>
          </h1>
          <p className="hero-subtitle luxury-subtitle">
            {t('home.hero.subtitle1')}
            <br />
            {t('home.hero.subtitle2')}
          </p>
          <div className="hero-actions luxury-actions">
            <button className="btn btn-accent btn-lg premium-btn" onClick={handleDiscoverClick}>
              {t('home.hero.cta')}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
            <a href="#about" className="btn btn-ghost btn-lg luxury-secondary-btn">
              {t('home.hero.secondaryCta')}
            </a>
          </div>
        </div>
        <div className="hero-scroll-indicator luxury-scroll">
          <span>{t('home.hero.scroll')}</span>
          <div className="scroll-arrow gold"></div>
        </div>
      </section>

      {/* Section Carousel */}
      <section className="carousel-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">{t('home.gallery.badge')}</span>
            <h2 className="section-title">{t('home.gallery.title')}</h2>
            <p className="section-subtitle">
              {t('home.gallery.subtitle')}
            </p>
          </div>
          <ImageCarousel />
        </div>
      </section>

      {/* Section About */}
      <section id="about" className="about-section">
        <div className="container">
          <div className="about-grid">
            <div className="about-content">
              <span className="section-badge">{t('home.about.badge')}</span>
              <h2 className="about-title">
                {t('home.about.title')}
              </h2>
              <p className="about-text">
                {t('home.about.text')}
              </p>
              <div className="about-stats">
                <div className="stat">
                  <span className="stat-number">15+</span>
                  <span className="stat-label">{t('home.about.stats.experience')}</span>
                </div>
                <div className="stat">
                  <span className="stat-number">500+</span>
                  <span className="stat-label">{t('home.about.stats.creations')}</span>
                </div>
                <div className="stat">
                  <span className="stat-number">1000+</span>
                  <span className="stat-label">{t('home.about.stats.clients')}</span>
                </div>
              </div>
            </div>
            <div className="about-image">
              {chefImages.length > 0 && (
                <>
                  <div className="image-decorator"></div>
                  <div className="chef-slider-wrapper">
                    {chefImages.map((src, index) => (
                      <div 
                        key={index} 
                        className={`chef-slide ${index === currentChefIndex ? 'active' : ''}`}
                      >
                        <img
                          src={src}
                          alt={`Notre Chef ${index + 1}`}
                          className="chef-slide-img"
                        />
                        <div className="chef-slide-overlay"></div>
                      </div>
                    ))}
                    
                    {chefImages.length > 1 && (
                      <div className="chef-slider-indicators">
                        {chefImages.map((_, index) => (
                          <span 
                            key={index} 
                            className={`chef-dot ${index === currentChefIndex ? 'active' : ''}`}
                            onClick={() => setCurrentChefIndex(index)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section Features */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">{t('home.features.badge')}</span>
            <h2 className="section-title">{t('home.features.title')}</h2>
          </div>
          <div className="features-grid stagger-children">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon-wrapper">
                  {feature.icon}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section CTA */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-content">
              <h2 className="cta-title">{t('home.cta.title')}</h2>
              <p className="cta-text">
                {t('home.cta.text')}
              </p>
              <button className="btn btn-accent btn-lg" onClick={handleDiscoverClick}>
                {t('home.cta.button')}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <div className="cta-decoration"></div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="footer-logo">
                <span>Pâtisserie Artisanale</span>
              </div>
              <p className="footer-description">
                {t('home.footer.description')}
              </p>
              <div className="footer-socials">
                <a href="#" aria-label="Instagram">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                </a>
                <a href="#" aria-label="Facebook">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                  </svg>
                </a>
              </div>
            </div>

            <div className="footer-links">
              <h4 className="footer-title">{t('home.footer.navTitle')}</h4>
              <ul>
                <li><a href="#about">{t('home.about.badge')}</a></li>
                <li><a onClick={() => navigate('/shop')}>{t('nav.shop')}</a></li>
                <li><a onClick={() => navigate('/customize')}>{t('home.footer.surMesure')}</a></li>
                <li><a href="#">{t('home.footer.contact')}</a></li>
              </ul>
            </div>

            <div className="footer-contact">
              <h4 className="footer-title">{t('home.footer.contactTitle')}</h4>
              <ul>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span>Anfa, Casablanca, Maroc</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 18.33z"></path>
                  </svg>
                  <span>+212 522 00 00 00</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                  <span>contact@patisserie.ma</span>
                </li>
              </ul>
            </div>

            <div className="footer-map-container">
              <h4 className="footer-title">{t('home.footer.findUs')}</h4>
              <div className="footer-map">
                <iframe 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13295.3175851448!2d-7.632551!3d33.583344!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda7d292530d979b%3A0x960d3d6229497063!2sCasablanca!5e0!3m2!1sfr!2sma!4v1700000000000!5m2!1sfr!2sma" 
                  width="100%" 
                  height="150" 
                  style={{ border: 0, borderRadius: 'var(--radius-lg)' }} 
                  allowFullScreen={true} 
                  loading="lazy" 
                  referrerPolicy="no-referrer-when-downgrade"
                ></iframe>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p className="footer-text">
              {t('home.footer.rights')}
            </p>
            <div className="footer-legal">
              <a href="/legal">{t('home.footer.legal')}</a>
              <a href="/cgv">{t('home.footer.cgv')}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
