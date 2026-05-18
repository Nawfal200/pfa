import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useChef } from '../hooks/useChef';
import { useCart } from '../contexts/CartContext';
import { CartDrawer } from './ui/CartDrawer';
import LanguageSelector from './LanguageSelector';
import './Header.css';

const Header = () => {
  const { t, i18n } = useTranslation();
  const { user, signOut, loading } = useAuth();
  const { isChef: chefRole, isClient } = useChef();
  const { getItemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Track scroll for glassmorphism effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const userIsChef = chefRole;
  const itemCount = getItemCount();

  // Chef Navigation
  if (user && !loading && userIsChef) {
    return (
      <header className={`app-header chef-header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="header-container">
          <Link to="/admin" className="header-logo">
            <span className="logo-text">Pâtisserie</span>
            <span className="logo-badge">Chef</span>
          </Link>

          <button
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={t('nav.menu')}
          >
            <span className={`hamburger ${isMobileMenuOpen ? 'open' : ''}`}></span>
          </button>

          <nav className={`header-nav chef-nav ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
            <Link
              to="/admin"
              className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
            >
              {t('nav.dashboard')}
            </Link>
            <Link
              to="/admin#analytics"
              className={`nav-link ${location.pathname === '/admin' && location.hash === '#analytics' ? 'active' : ''}`}
            >
              {t('nav.analytics')}
            </Link>
            <Link
              to="/admin#orders"
              className={`nav-link ${location.pathname === '/admin' && location.hash === '#orders' ? 'active' : ''}`}
            >
              {t('nav.orders')}
            </Link>
            <Link
              to="/admin#purchases"
              className={`nav-link ${location.pathname === '/admin' && location.hash === '#purchases' ? 'active' : ''}`}
            >
              {t('nav.purchases')}
            </Link>
            <Link
              to="/admin#products"
              className={`nav-link ${location.pathname === '/admin' && location.hash === '#products' ? 'active' : ''}`}
            >
              {t('nav.products')}
            </Link>
            <div className="nav-divider" />
            
            {/* Language Switcher */}
            <LanguageSelector />

            <div className="user-menu">
              <div className="user-avatar">
                {user.email?.[0].toUpperCase() || 'C'}
              </div>
              <div className="user-info">
                <span className="user-role">{t('common.chefRole')}</span>
                <span className="user-email">{user.email}</span>
              </div>
              <button onClick={handleSignOut} className="sign-out-btn" aria-label={t('nav.logout')}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16,17 21,12 16,7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          </nav>
        </div>
      </header>
    );
  }

  // Client Navigation
  return (
    <>
      <header className={`app-header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="header-container">
          <Link to="/" className="header-logo">
            <span className="logo-text">Pâtisserie</span>
          </Link>

          <button
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={t('nav.menu')}
          >
            <span className={`hamburger ${isMobileMenuOpen ? 'open' : ''}`}></span>
          </button>

          <nav className={`header-nav ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              {t('nav.home')}
            </Link>

            {/* Boutique visible pour tous, mais route protégée */}
            <Link
              to="/shop"
              className={`nav-link ${location.pathname === '/shop' ? 'active' : ''}`}
            >
              {t('nav.shop')}
            </Link>

            {/* Personnalisation IA - Nouveau */}
            {user && isClient && (
              <Link
                to="/customize"
                className={`nav-link special-link ${location.pathname === '/customize' ? 'active' : ''}`}
              >
                <span className="ai-sparkle">✨</span> {t('nav.createCake')}
              </Link>
            )}

            {/* Mes Commandes - seulement pour utilisateurs connectés */}
            {user && isClient && (
              <Link
                to="/orders"
                className={`nav-link ${location.pathname === '/orders' ? 'active' : ''}`}
              >
                {t('nav.myOrders')}
              </Link>
            )}

            <div className="nav-divider" />

            {/* Language Switcher */}
            <LanguageSelector />

            {/* Cart Button - Seulement pour clients connectés */}
            {user && isClient && (
              <button
                className="cart-btn"
                onClick={() => setIsCartOpen(true)}
                aria-label={t('nav.cart', { count: itemCount })}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {itemCount > 0 && (
                  <span className="cart-badge">{itemCount}</span>
                )}
              </button>
            )}

            {/* User Menu */}
            {user && isClient ? (
              <div className="user-menu">
                <Link to="/profile" className="user-avatar" title="Mon Profil">
                  {user.email?.[0].toUpperCase() || 'U'}
                </Link>
                <button onClick={handleSignOut} className="sign-out-btn" aria-label={t('nav.logout')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16,17 21,12 16,7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn btn-primary">
                {t('nav.login')}
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Cart Drawer - Seulement pour les clients */}
      {isClient && (
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      )}
    </>
  );
};

export default Header;
