import { describe, it, expect } from 'vitest';
import {
    validateEmail,
    validatePhone,
    validatePostalCode,
    validatePassword,
    validatePrice,
    validateQuantity,
    formatPrice,
    formatPhoneNumber,
    sanitizeText,
} from '../utils/validation';

describe('Validation Utilities', () => {
    describe('validateEmail', () => {
        it('should accept valid email', () => {
            expect(validateEmail('test@example.com').isValid).toBe(true);
        });

        it('should reject empty email', () => {
            const result = validateEmail('');
            expect(result.isValid).toBe(false);
            expect(result.error).toBe("L'email est requis");
        });

        it('should reject invalid email format', () => {
            const result = validateEmail('not-an-email');
            expect(result.isValid).toBe(false);
            expect(result.error).toBe("Format d'email invalide");
        });
    });

    describe('validatePhone', () => {
        it('should accept valid French phone number', () => {
            expect(validatePhone('06 12 34 56 78').isValid).toBe(true);
            expect(validatePhone('0612345678').isValid).toBe(true);
        });

        it('should reject empty phone', () => {
            const result = validatePhone('');
            expect(result.isValid).toBe(false);
        });
    });

    describe('validatePostalCode', () => {
        it('should accept valid French postal codes', () => {
            expect(validatePostalCode('75001').isValid).toBe(true);
            expect(validatePostalCode('13000').isValid).toBe(true);
        });

        it('should reject invalid postal codes', () => {
            expect(validatePostalCode('123').isValid).toBe(false);
            expect(validatePostalCode('ABCDE').isValid).toBe(false);
        });
    });

    describe('validatePassword', () => {
        it('should accept strong password', () => {
            expect(validatePassword('Password123').isValid).toBe(true);
        });

        it('should reject short password', () => {
            const result = validatePassword('Abc1');
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('8 caractères');
        });

        it('should require uppercase', () => {
            const result = validatePassword('password123');
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('majuscule');
        });

        it('should require lowercase', () => {
            const result = validatePassword('PASSWORD123');
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('minuscule');
        });

        it('should require number', () => {
            const result = validatePassword('Passwordd');
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('chiffre');
        });
    });

    describe('validatePrice', () => {
        it('should accept valid prices', () => {
            expect(validatePrice(10).isValid).toBe(true);
            expect(validatePrice(0).isValid).toBe(true);
            expect(validatePrice(9999).isValid).toBe(true);
        });

        it('should reject negative prices', () => {
            expect(validatePrice(-1).isValid).toBe(false);
        });

        it('should reject excessively high prices', () => {
            expect(validatePrice(100000).isValid).toBe(false);
        });
    });

    describe('validateQuantity', () => {
        it('should accept valid quantities', () => {
            expect(validateQuantity(1).isValid).toBe(true);
            expect(validateQuantity(100).isValid).toBe(true);
        });

        it('should reject zero or negative', () => {
            expect(validateQuantity(0).isValid).toBe(false);
            expect(validateQuantity(-1).isValid).toBe(false);
        });

        it('should check against max stock', () => {
            expect(validateQuantity(5, 10).isValid).toBe(true);
            expect(validateQuantity(15, 10).isValid).toBe(false);
        });
    });
});

describe('Formatting Utilities', () => {
    describe('formatPrice', () => {
        it('should format price in French locale', () => {
            const formatted = formatPrice(29.99);
            expect(formatted).toContain('29,99');
            expect(formatted).toContain('€');
        });
    });

    describe('formatPhoneNumber', () => {
        it('should format 10-digit phone number', () => {
            expect(formatPhoneNumber('0612345678')).toBe('06 12 34 56 78');
        });

        it('should return original for non-10-digit', () => {
            expect(formatPhoneNumber('123')).toBe('123');
        });
    });

    describe('sanitizeText', () => {
        it('should escape HTML characters', () => {
            expect(sanitizeText('<script>alert("xss")</script>')).not.toContain('<');
            expect(sanitizeText('<script>alert("xss")</script>')).not.toContain('>');
        });

        it('should trim whitespace', () => {
            expect(sanitizeText('  hello  ')).toBe('hello');
        });
    });
});
