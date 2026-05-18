/**
 * Environment Configuration
 * Validates environment variables at startup
 */

interface EnvConfig {
    supabaseUrl: string;
    supabaseAnonKey: string;
    stripePublishableKey?: string;
    isDevelopment: boolean;
    isProduction: boolean;
}

const validateEnv = (): EnvConfig => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

    const errors: string[] = [];

    if (!supabaseUrl) {
        errors.push('VITE_SUPABASE_URL is required');
    } else if (!supabaseUrl.startsWith('https://')) {
        errors.push('VITE_SUPABASE_URL must be a valid HTTPS URL');
    }

    if (!supabaseAnonKey) {
        errors.push('VITE_SUPABASE_ANON_KEY is required');
    } else if (supabaseAnonKey.length < 20) {
        errors.push('VITE_SUPABASE_ANON_KEY appears to be invalid');
    }

    if (errors.length > 0) {
        const message = `Environment configuration errors:\n${errors.map(e => `  - ${e}`).join('\n')}`;
        console.error(message);

        // In development, show a warning but don't crash
        if (import.meta.env.DEV) {
            console.warn('App may not function correctly without proper environment variables');
        }
    }

    return {
        supabaseUrl: supabaseUrl || '',
        supabaseAnonKey: supabaseAnonKey || '',
        stripePublishableKey: stripeKey,
        isDevelopment: import.meta.env.DEV,
        isProduction: import.meta.env.PROD,
    };
};

// Singleton pattern - validate once at app startup
let _env: EnvConfig | null = null;

export const getEnv = (): EnvConfig => {
    if (!_env) {
        _env = validateEnv();
    }
    return _env;
};

// Feature flags based on env
export const isFeatureEnabled = (feature: 'stripe' | 'oauth' | 'analytics'): boolean => {
    const env = getEnv();

    switch (feature) {
        case 'stripe':
            return !!env.stripePublishableKey;
        case 'oauth':
            // OAuth is enabled if Supabase is properly configured
            return !!env.supabaseUrl && !!env.supabaseAnonKey;
        case 'analytics':
            return env.isProduction;
        default:
            return false;
    }
};

// Check if app is minimally configured
export const isAppConfigured = (): boolean => {
    const env = getEnv();
    return !!env.supabaseUrl && !!env.supabaseAnonKey;
};

export type { EnvConfig };
