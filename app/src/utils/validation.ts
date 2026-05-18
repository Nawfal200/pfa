/**
 * Validation Utilities
 * Professional form validation with French locale support
 */

export interface ValidationResult {
    isValid: boolean;
    error?: string;
}

// Email validation
export const validateEmail = (email: string): ValidationResult => {
    const trimmed = email.trim();
    if (!trimmed) {
        return { isValid: false, error: 'L\'email est requis' };
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
        return { isValid: false, error: 'Format d\'email invalide' };
    }
    return { isValid: true };
};

// French phone number validation
export const validatePhone = (phone: string): ValidationResult => {
    const cleaned = phone.replace(/\s/g, '');
    if (!cleaned) {
        return { isValid: false, error: 'Le téléphone est requis' };
    }
    // French phone: 06, 07, 01-05, 08, 09 + 8 digits OR +33...
    const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/;
    if (!phoneRegex.test(phone)) {
        return { isValid: false, error: 'Format de téléphone invalide (ex: 06 12 34 56 78)' };
    }
    return { isValid: true };
};

// French postal code validation
export const validatePostalCode = (code: string): ValidationResult => {
    const trimmed = code.trim();
    if (!trimmed) {
        return { isValid: false, error: 'Le code postal est requis' };
    }
    const postalRegex = /^(?:0[1-9]|[1-8]\d|9[0-5])\d{3}$/;
    if (!postalRegex.test(trimmed)) {
        return { isValid: false, error: 'Code postal invalide (5 chiffres)' };
    }
    return { isValid: true };
};

// Address validation
export const validateAddress = (address: string): ValidationResult => {
    const trimmed = address.trim();
    if (!trimmed) {
        return { isValid: false, error: 'L\'adresse est requise' };
    }
    if (trimmed.length < 5) {
        return { isValid: false, error: 'L\'adresse est trop courte' };
    }
    return { isValid: true };
};

// City validation
export const validateCity = (city: string): ValidationResult => {
    const trimmed = city.trim();
    if (!trimmed) {
        return { isValid: false, error: 'La ville est requise' };
    }
    if (trimmed.length < 2) {
        return { isValid: false, error: 'Nom de ville invalide' };
    }
    return { isValid: true };
};

// Password validation
export const validatePassword = (password: string): ValidationResult => {
    if (!password) {
        return { isValid: false, error: 'Le mot de passe est requis' };
    }
    if (password.length < 8) {
        return { isValid: false, error: 'Le mot de passe doit contenir au moins 8 caractères' };
    }
    if (!/[A-Z]/.test(password)) {
        return { isValid: false, error: 'Le mot de passe doit contenir au moins une majuscule' };
    }
    if (!/[a-z]/.test(password)) {
        return { isValid: false, error: 'Le mot de passe doit contenir au moins une minuscule' };
    }
    if (!/[0-9]/.test(password)) {
        return { isValid: false, error: 'Le mot de passe doit contenir au moins un chiffre' };
    }
    return { isValid: true };
};

// Generic required field validation
export const validateRequired = (value: string, fieldName: string): ValidationResult => {
    if (!value.trim()) {
        return { isValid: false, error: `${fieldName} est requis` };
    }
    return { isValid: true };
};

// Price validation
export const validatePrice = (price: number): ValidationResult => {
    if (isNaN(price) || price < 0) {
        return { isValid: false, error: 'Le prix doit être un nombre positif' };
    }
    if (price > 10000) {
        return { isValid: false, error: 'Le prix semble trop élevé' };
    }
    return { isValid: true };
};

// Quantity validation
export const validateQuantity = (quantity: number, maxStock?: number): ValidationResult => {
    if (!Number.isInteger(quantity) || quantity < 1) {
        return { isValid: false, error: 'La quantité doit être un entier positif' };
    }
    if (maxStock !== undefined && quantity > maxStock) {
        return { isValid: false, error: `Stock insuffisant (${maxStock} disponibles)` };
    }
    return { isValid: true };
};

// Date validation (must be in the future)
export const validateFutureDate = (dateString: string, minDaysAhead: number = 1): ValidationResult => {
    if (!dateString) {
        return { isValid: false, error: 'La date est requise' };
    }
    const date = new Date(dateString);
    const now = new Date();
    const minDate = new Date(now.getTime() + minDaysAhead * 24 * 60 * 60 * 1000);
    minDate.setHours(0, 0, 0, 0);

    if (date < minDate) {
        return { isValid: false, error: `La date doit être au moins ${minDaysAhead} jour(s) dans le futur` };
    }
    return { isValid: true };
};

// Promo code format validation
export const validatePromoCode = (code: string): ValidationResult => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
        return { isValid: false, error: 'Le code promo est requis' };
    }
    if (!/^[A-Z0-9]{3,20}$/.test(trimmed)) {
        return { isValid: false, error: 'Le code doit contenir entre 3 et 20 caractères alphanumériques' };
    }
    return { isValid: true };
};

// Sanitize text input (prevent XSS)
export const sanitizeText = (text: string): string => {
    return text
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .trim();
};

// Format phone number for display
export const formatPhoneNumber = (phone: string): string => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return cleaned.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
    }
    return phone;
};

// Format price for display
export const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR',
    }).format(price);
};

// Validate delivery form
export interface DeliveryFormData {
    address: string;
    city: string;
    postalCode: string;
    phone: string;
    date: string;
    timeSlot: string;
}

export const validateDeliveryForm = (data: DeliveryFormData): Record<string, string> => {
    const errors: Record<string, string> = {};

    const addressResult = validateAddress(data.address);
    if (!addressResult.isValid) errors.address = addressResult.error!;

    const cityResult = validateCity(data.city);
    if (!cityResult.isValid) errors.city = cityResult.error!;

    const postalResult = validatePostalCode(data.postalCode);
    if (!postalResult.isValid) errors.postalCode = postalResult.error!;

    const phoneResult = validatePhone(data.phone);
    if (!phoneResult.isValid) errors.phone = phoneResult.error!;

    const dateResult = validateFutureDate(data.date);
    if (!dateResult.isValid) errors.date = dateResult.error!;

    if (!data.timeSlot) errors.timeSlot = 'Veuillez sélectionner un créneau horaire';

    return errors;
};
