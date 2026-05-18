/**
 * Centralized Error Handling
 * User-friendly error messages with logging
 */

export interface AppError {
    code: string;
    message: string;
    userMessage: string;
    details?: unknown;
}

// Error code to user-friendly message mapping
const ERROR_MESSAGES: Record<string, string> = {
    // Network errors
    'NETWORK_ERROR': 'Problème de connexion. Vérifiez votre connexion internet.',
    'TIMEOUT': 'La requête a pris trop de temps. Veuillez réessayer.',
    'OFFLINE': 'Vous êtes hors ligne. Reconnectez-vous pour continuer.',

    // Auth errors
    'AUTH_INVALID_CREDENTIALS': 'Email ou mot de passe incorrect.',
    'AUTH_USER_NOT_FOUND': 'Aucun compte trouvé avec cet email.',
    'AUTH_EMAIL_TAKEN': 'Cet email est déjà utilisé.',
    'AUTH_WEAK_PASSWORD': 'Le mot de passe est trop faible.',
    'AUTH_SESSION_EXPIRED': 'Votre session a expiré. Veuillez vous reconnecter.',

    // Database errors
    'DB_NOT_FOUND': 'Élément non trouvé.',
    'DB_DUPLICATE': 'Cet élément existe déjà.',
    'DB_PERMISSION_DENIED': 'Vous n\'avez pas la permission d\'effectuer cette action.',

    // Payment errors
    'PAYMENT_DECLINED': 'Le paiement a été refusé. Vérifiez vos informations bancaires.',
    'PAYMENT_INSUFFICIENT_FUNDS': 'Fonds insuffisants.',
    'PAYMENT_CARD_ERROR': 'Erreur avec votre carte. Veuillez en utiliser une autre.',

    // Cart errors
    'CART_EMPTY': 'Votre panier est vide.',
    'CART_ITEM_UNAVAILABLE': 'Un ou plusieurs articles ne sont plus disponibles.',
    'CART_STOCK_INSUFFICIENT': 'Stock insuffisant pour certains articles.',

    // Generic
    'UNKNOWN': 'Une erreur inattendue s\'est produite. Veuillez réessayer.',
    'VALIDATION_ERROR': 'Veuillez vérifier les informations saisies.',
};

// Map Supabase error codes to our codes
const SUPABASE_ERROR_MAP: Record<string, string> = {
    'PGRST116': 'DB_NOT_FOUND',
    'PGRST301': 'DB_PERMISSION_DENIED',
    '23505': 'DB_DUPLICATE',
    'invalid_credentials': 'AUTH_INVALID_CREDENTIALS',
    'user_not_found': 'AUTH_USER_NOT_FOUND',
    'email_taken': 'AUTH_EMAIL_TAKEN',
    'weak_password': 'AUTH_WEAK_PASSWORD',
    '406': 'DB_PERMISSION_DENIED',
};

// Parse error into AppError
export const parseError = (error: unknown): AppError => {
    // Already an AppError
    if (isAppError(error)) {
        return error;
    }

    // Network/fetch errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
            code: 'NETWORK_ERROR',
            message: error.message,
            userMessage: ERROR_MESSAGES['NETWORK_ERROR'],
            details: error,
        };
    }

    // Supabase errors
    if (typeof error === 'object' && error !== null) {
        const err = error as Record<string, unknown>;

        if ('code' in err && typeof err.code === 'string') {
            const mappedCode = SUPABASE_ERROR_MAP[err.code] || 'UNKNOWN';
            return {
                code: mappedCode,
                message: String(err.message || err.code),
                userMessage: ERROR_MESSAGES[mappedCode] || ERROR_MESSAGES['UNKNOWN'],
                details: error,
            };
        }

        if ('message' in err && typeof err.message === 'string') {
            // Check message content for known patterns
            const message = err.message.toLowerCase();

            if (message.includes('network') || message.includes('fetch')) {
                return {
                    code: 'NETWORK_ERROR',
                    message: err.message as string,
                    userMessage: ERROR_MESSAGES['NETWORK_ERROR'],
                    details: error,
                };
            }

            if (message.includes('permission') || message.includes('rls')) {
                return {
                    code: 'DB_PERMISSION_DENIED',
                    message: err.message as string,
                    userMessage: ERROR_MESSAGES['DB_PERMISSION_DENIED'],
                    details: error,
                };
            }

            return {
                code: 'UNKNOWN',
                message: err.message as string,
                userMessage: err.message as string,
                details: error,
            };
        }
    }

    // String errors
    if (typeof error === 'string') {
        return {
            code: 'UNKNOWN',
            message: error,
            userMessage: error,
        };
    }

    // Unknown error type
    return {
        code: 'UNKNOWN',
        message: 'Unknown error',
        userMessage: ERROR_MESSAGES['UNKNOWN'],
        details: error,
    };
};

// Type guard for AppError
export const isAppError = (error: unknown): error is AppError => {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        'message' in error &&
        'userMessage' in error
    );
};

// Get user-friendly message
export const getUserMessage = (error: unknown): string => {
    return parseError(error).userMessage;
};

// Log error with context
export const logError = (
    error: unknown,
    context?: { component?: string; action?: string; userId?: string }
): void => {
    const appError = parseError(error);

    console.group(`Error: ${appError.code}`);
    console.error('Message:', appError.message);
    console.error('User Message:', appError.userMessage);
    if (context) {
        console.error('Context:', context);
    }
    if (appError.details) {
        console.error('Details:', appError.details);
    }
    console.groupEnd();

    // In production, you would send this to an error tracking service
    // e.g., Sentry, LogRocket, etc.
};

// Create a retry mechanism for failed operations
export const withRetry = async <T>(
    operation: () => Promise<T>,
    options: { maxAttempts?: number; delayMs?: number; onRetry?: (attempt: number) => void } = {}
): Promise<T> => {
    const { maxAttempts = 3, delayMs = 1000, onRetry } = options;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await operation();
        } catch (error) {
            lastError = error;

            // Don't retry on certain errors
            const appError = parseError(error);
            if (['AUTH_INVALID_CREDENTIALS', 'DB_PERMISSION_DENIED', 'VALIDATION_ERROR'].includes(appError.code)) {
                throw error;
            }

            if (attempt < maxAttempts) {
                onRetry?.(attempt);
                await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
            }
        }
    }

    throw lastError;
};
