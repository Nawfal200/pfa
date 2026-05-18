import { loadStripe } from '@stripe/stripe-js';

// Publishable key from environment variables
const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder_value';

// Initialize Stripe
export const stripePromise = loadStripe(stripePublishableKey);

/**
 * Helper to create a payment intent (client side)
 * In a real app, this would call your backend (e.g. Supabase Edge Function)
 */
export const createPaymentIntent = async (amount: number, currency: string = 'eur') => {
    // Simuler un appel API
    console.info(`Creating payment intent for ${amount} ${currency}`);

    // NOTE: In production, you would use supabase.functions.invoke('create-payment-intent', { body: { amount } })
    // For demonstration, we'll simulate a successful client secret response
    await new Promise(resolve => setTimeout(resolve, 800));

    return {
        clientSecret: 'pi_fake_secret_for_demo_' + Math.random().toString(36).slice(2),
    };
};
