/**
 * Service de traduction automatique via l'API Google Translate gratuite.
 * Pas de clé API nécessaire pour de petits volumes.
 * Les traductions sont mises en cache dans localStorage pendant 7 jours.
 */

const CACHE_KEY = 'patisserie_translation_cache';
const CACHE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

interface CacheEntry {
  translation: string;
  timestamp: number;
}

interface TranslationCache {
  [key: string]: CacheEntry;
}

function getCache(): TranslationCache {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setCache(cache: TranslationCache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // localStorage plein — on vide et on réessaie
    try {
      localStorage.removeItem(CACHE_KEY);
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // silencieux
    }
  }
}

/**
 * Traduit un texte d'une langue source vers une langue cible.
 * Utilise le cache localStorage pour éviter les appels répétés.
 */
export async function translateText(
  text: string,
  targetLang: string,
  sourceLang = 'fr'
): Promise<string> {
  if (!text?.trim() || targetLang === sourceLang) return text;

  const cacheKey = `${sourceLang}|${targetLang}|${text}`;
  const cache = getCache();

  // Retourner depuis le cache si récent
  const cached = cache[cacheKey];
  if (cached && Date.now() - cached.timestamp < CACHE_EXPIRY_MS) {
    return cached.translation;
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);

    if (!response.ok) {
      return text;
    }

    const data = await response.json();

    // Format de réponse: [ [ ["traduit", "original", ...], ... ], ... ]
    const translation: string = data[0]
      .map((item: string[]) => item[0])
      .join('');

    if (!translation) return text;

    // Mise en cache
    cache[cacheKey] = { translation, timestamp: Date.now() };
    setCache(cache);

    return translation;
  } catch (error) {
    console.warn('[translate] Erreur de traduction, retour texte original:', error);
    return text;
  }
}

/**
 * Traduit les champs `name` et `description` d'un produit.
 */
export async function translateProductFields<T extends { name: string; description: string }>(
  product: T,
  targetLang: string,
  sourceLang = 'fr'
): Promise<T> {
  if (targetLang === sourceLang) return product;

  const [translatedName, translatedDescription] = await Promise.all([
    translateText(product.name, targetLang, sourceLang),
    translateText(product.description, targetLang, sourceLang),
  ]);

  return {
    ...product,
    name: translatedName,
    description: translatedDescription,
  };
}

/**
 * Traduit un tableau de produits en parallèle.
 */
export async function translateProducts<T extends { id: string; name: string; description: string }>(
  products: T[],
  targetLang: string,
  sourceLang = 'fr'
): Promise<T[]> {
  if (targetLang === sourceLang || products.length === 0) return products;

  return Promise.all(
    products.map((p) => translateProductFields(p, targetLang, sourceLang))
  );
}
