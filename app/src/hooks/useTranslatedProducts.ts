import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Product } from '../types';
import { translateProducts } from '../utils/translate';

interface UseTranslatedProductsResult {
  translatedProducts: Product[];
  isTranslating: boolean;
}

/**
 * Hook qui traduit automatiquement les produits (name + description)
 * en fonction de la langue active via l'API Google Translate gratuite.
 * En français (langue par défaut), les produits sont retournés tels quels.
 *
 * IMPORTANT: On utilise `productsKey` (string stable) et `lang` (string stable)
 * comme dépendances plutôt que le tableau `products` (nouvelle référence à chaque render)
 * pour éviter la boucle infinie "Maximum update depth exceeded".
 */
export function useTranslatedProducts(products: Product[]): UseTranslatedProductsResult {
  const { i18n } = useTranslation();
  const [translatedProducts, setTranslatedProducts] = useState<Product[]>(products);
  const [isTranslating, setIsTranslating] = useState(false);

  // Ref pour annuler une traduction en cours si la langue change
  const abortRef = useRef(false);

  // Ref pour accéder aux derniers produits dans l'effet SANS en faire une dépendance.
  // Cela évite la boucle infinie causée par les nouvelles références de tableaux à chaque render.
  const productsRef = useRef(products);
  productsRef.current = products;

  // Clé stable basée sur les IDs — ne change que si les produits changent vraiment
  const productsKey = products.map((p) => p.id).join(',');
  const lang = (i18n.language || 'fr').split('-')[0];

  useEffect(() => {
    const currentProducts = productsRef.current;

    // En français (langue source), pas de traduction nécessaire
    if (lang === 'fr' || currentProducts.length === 0) {
      setTranslatedProducts(currentProducts);
      setIsTranslating(false);
      return;
    }

    abortRef.current = false;
    setIsTranslating(true);

    translateProducts(currentProducts, lang, 'fr')
      .then((translated) => {
        if (!abortRef.current) {
          setTranslatedProducts(translated);
        }
      })
      .catch(() => {
        if (!abortRef.current) {
          setTranslatedProducts(currentProducts);
        }
      })
      .finally(() => {
        if (!abortRef.current) {
          setIsTranslating(false);
        }
      });

    return () => {
      abortRef.current = true;
    };
    // Strings stables → pas de boucle infinie (contrairement aux arrays)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productsKey, lang]);

  return { translatedProducts, isTranslating };
}

/**
 * Hook qui traduit un seul produit.
 * Utile pour le modal de détails.
 */
export function useTranslatedProduct(product: Product | null): {
  translatedProduct: Product | null;
  isTranslating: boolean;
} {
  const { translatedProducts, isTranslating } = useTranslatedProducts(
    product ? [product] : []
  );

  return {
    translatedProduct: translatedProducts[0] ?? product,
    isTranslating,
  };
}
