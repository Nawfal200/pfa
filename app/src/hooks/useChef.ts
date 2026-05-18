import { useAuth } from '../contexts/AuthContext';
import { useMemo } from 'react';

/**
 * Hook centralisé pour le rôle utilisateur.
 * Si le profil n'est pas encore chargé ou est null, on considère l'utilisateur comme client
 * pour éviter de bloquer l'accès (panier, commandes, etc.).
 */
export const useChef = () => {
  const { user, userProfile, loading } = useAuth();

  const isChefUser = useMemo(() => {
    if (loading || !user) return false;
    if (!userProfile) return false;
    return userProfile.role === 'chef';
  }, [user, userProfile, loading]);

  const isClientUser = useMemo(() => {
    if (loading || !user) return false;
    if (!userProfile) return true;
    return userProfile.role === 'client';
  }, [user, userProfile, loading]);

  return {
    isChef: isChefUser,
    isClient: isClientUser,
    user,
    userProfile,
    loading,
  };
};
