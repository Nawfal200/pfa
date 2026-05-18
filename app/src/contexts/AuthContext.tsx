import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { getUserProfile, upsertUserProfile } from '../lib/database';
import type { UserRole, UserProfile } from '../types';

type User = SupabaseUser;

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  userRole: UserRole | null;
  loading: boolean;
  signOut: () => Promise<void>;
  isChef: boolean;
  isClient: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Si Supabase n'est pas configuré, ne pas essayer de charger la session
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    // Vérifier la session actuelle
    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        if (!mounted) return;
        if (error) {
          setUser(null);
          setUserProfile(null);
          setLoading(false);
          return;
        }
        setUser(session?.user ?? null);

        if (!session?.user) {
          setUserProfile(null);
          setLoading(false);
          return;
        }

        try {
          let profile = await getUserProfile(session.user.id);
          const isOAuth = session.user.app_metadata?.provider && session.user.app_metadata.provider !== 'email';
          
          if (!profile && isOAuth) {
            profile = await upsertUserProfile(session.user.id, 'client');
          }
          if (mounted) setUserProfile(profile);
        } catch {
          try {
            const newProfile = await upsertUserProfile(session.user.id, 'client');
            if (mounted) setUserProfile(newProfile);
          } catch {
            if (mounted) setUserProfile(null);
          }
        }
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
          setUserProfile(null);
          setLoading(false);
        }
      });

    // Écouter les changements d'authentification
    let subscription: { unsubscribe: () => void } | null = null;
    try {
      const {
        data: { subscription: sub },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
        if (!session?.user) {
          setUserProfile(null);
          setLoading(false);
          return;
        }
        try {
          let profile = await getUserProfile(session.user.id);
          // Ne créer automatiquement un profil 'client' que si c'est une connexion OAuth (Google/Facebook)
          // et que le profil n'existe pas encore. Pour l'email, c'est géré par Auth.tsx ou le trigger.
          const isOAuth = session.user.app_metadata?.provider && session.user.app_metadata.provider !== 'email';
          
          if (!profile && isOAuth && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
            profile = await upsertUserProfile(session.user.id, 'client');
          }
          if (mounted) setUserProfile(profile ?? null);
        } catch {
          try {
            const p = await upsertUserProfile(session.user.id, 'client');
            if (mounted) setUserProfile(p);
          } catch {
            if (mounted) setUserProfile(null);
          }
        }
        if (mounted) setLoading(false);
      });
      subscription = sub;
    } catch {
      if (mounted) setLoading(false);
    }

    return () => {
      mounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const signOut = async () => {
    // Toujours réinitialiser l'état local, même si la déconnexion Supabase échoue
    setUser(null);
    setUserProfile(null);
    
    if (isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
        // Ignorer l'erreur : l'état local est déjà réinitialisé
      } catch {
        // Ignorer
      }
    }
  };

  const userRole = userProfile?.role ?? null;
  const isChef = userRole === 'chef';
  const isClient = userRole !== 'chef';

  return (
    <AuthContext.Provider value={{ 
      user, 
      userProfile,
      userRole,
      loading, 
      signOut,
      isChef,
      isClient,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
