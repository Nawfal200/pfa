import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useChef } from '../hooks/useChef';
import { useAuth } from '../contexts/AuthContext';

interface ClientOnlyRouteProps {
  children: React.ReactNode;
}

/**
 * Route protégée qui redirige les chefs vers le dashboard
 * Utilisé pour les pages réservées aux clients (Cart, Checkout)
 */
const ClientOnlyRoute = ({ children }: ClientOnlyRouteProps) => {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const { isChef } = useChef();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh' 
      }}>
        <div>{t('common.loading')}</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Rediriger les chefs vers le dashboard
  if (isChef) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

export default ClientOnlyRoute;
