import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

// Récupération des variables d'environnement
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Fonction pour vérifier si Supabase est configuré
export const isSupabaseConfigured = () => {
  return !!(supabaseUrl && supabaseAnonKey && 
           supabaseUrl.trim() !== '' && 
           supabaseAnonKey.trim() !== '' &&
           supabaseUrl !== 'https://placeholder.supabase.co' && 
           supabaseAnonKey !== 'placeholder-key' &&
           supabaseUrl.startsWith('http'));
};

// Création du client Supabase uniquement si configuré
// Sinon, créer un client mock qui ne fait pas d'appels réseau
let supabaseClient: SupabaseClient<Database>;

if (isSupabaseConfigured()) {
  supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'apikey': supabaseAnonKey
      }
    }
  });
} else {
  console.warn('Supabase n\'est pas configuré correctement. Utilisation du client mock.');
  // Client mock pour éviter les erreurs si Supabase n'est pas configuré
  supabaseClient = createClient<Database>(
    'https://placeholder.supabase.co',
    'placeholder-key',
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

export const supabase = supabaseClient;
