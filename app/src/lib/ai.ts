
export interface AIImageResult {
  imageUrl: string;
  usedRemote: boolean;
}

export interface AITextParams {
  mood: string;
  message: string;
  apiKey?: string;
  eventType?: string;
  deliveryDate?: string;
  portions?: number;
  budget?: number;
  flavors?: string;
  allergies?: string;
  cakeMessage?: string;
}

export interface AITextResult {
  text: string;
  technicalPrompt?: string;
  usedRemote: boolean;
  serviceUsed?: string;
}

// Configuration
// Clé Google Cloud (Vertex AI) : créer dans Console Cloud > APIs & Services > Credentials
// Utiliser "Clé API 2" (ou la clé avec Vertex AI API + Generative Language API), pas le client OAuth
const API_KEY = import.meta.env.VITE_GOOGLE_CLOUD_API_KEY || import.meta.env.VITE_GEMINI_API_KEY || '';
/** Utiliser Vertex AI (Google Cloud, essai gratuit) au lieu de l'API Gemini (generativelanguage) */
const USE_VERTEX_AI = import.meta.env.VITE_USE_VERTEX_AI !== 'false';

if (import.meta.env.DEV && typeof console !== 'undefined') {
  if (!API_KEY) console.info('[Chatbot] Aucune clé Google. Réponses via Pollinations / local.');
  else console.info('[Chatbot] Clé Google chargée. Ordre: Gemini puis Vertex si 429.');
}

// Monitoring & Circuit Breaker State
interface ServiceStatus {
  failures: number;
  lastFailure: number;
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
}

const CIRCUIT_THRESHOLD = 2;
const RESET_TIMEOUT = 60000;
/** Ne pas rappeler Vertex avant ce timestamp si on a eu 401 (clé invalide pour Vertex) */
let vertex401Until = 0;
const VERTEX_401_COOLDOWN_MS = 5 * 60 * 1000; // 5 min

const services: Record<string, ServiceStatus> = {
  vertex: { failures: 0, lastFailure: 0, state: 'CLOSED' },
  openai: { failures: 0, lastFailure: 0, state: 'CLOSED' }
};

/**
 * Chatbot toujours fonctionnel : on évite d'appeler Gemini en premier pour ne pas
 * subir le 429 (quota). Ordre : Pollinations → OpenAI → Gemini → local.
 */
export async function generateWithFallback(params: AITextParams) {
  const systemPrompt = "Tu es un expert pâtissier. Ta mission est de suggérer un gâteau gourmand et original basé sur l'humeur et l'envie du client. Réponds par une seule phrase courte, chaleureuse et très descriptive en français.";
  const userPrompt = `Humeur : ${params.mood}, Envie : ${params.message}`;
  const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

  // 1. Pollinations en premier (gratuit, anonyme, pas de 429)
  try {
    const pollResponse = await fetchPollinationsAI(systemPrompt, userPrompt);
    if (pollResponse) return { text: pollResponse, serviceUsed: 'Pollinations' };
  } catch (e) {
    console.error('Pollinations failed:', e);
  }

  // 2. OpenAI (si clé configurée)
  const openAIKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (openAIKey) {
    try {
      const openaiResponse = await fetchOpenAI(fullPrompt, openAIKey);
      if (openaiResponse) return { text: openaiResponse, serviceUsed: 'OpenAI' };
    } catch (e) {
      console.error('OpenAI failed:', e);
    }
  }

  // 3. Vertex AI (Google Cloud, essai gratuit) ou ancienne API Gemini
  if (API_KEY) {
    try {
      const vertexResponse = await fetchVertexAI(fullPrompt);
      if (vertexResponse) return { text: vertexResponse, serviceUsed: 'Vertex AI' };
    } catch (error) {
      console.error('Vertex AI failed:', error);
    }
  }

  // 4. Fallback final : réponses locales
  return {
    text: getLocalFallbackResponse(params.mood),
    serviceUsed: 'Local Fallback'
  };
}

/** Appel à l’API Gemini (generativelanguage) — fonctionne avec la clé AI Studio / Gemini */
async function tryGeminiApi(
  prompt: string,
  body: { contents: unknown[]; generationConfig: object },
  svc: ServiceStatus
): Promise<string | null> {
  const models = ['gemini-2.0-flash', 'gemini-flash-latest', 'gemini-pro-latest'];
  for (const modelId of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: body.generationConfig,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      } else {
        if (res.status === 429) {
          svc.state = 'OPEN';
          svc.lastFailure = Date.now();
          break;
        }
      }
    } catch (err) {
      console.error(`Gemini (${modelId}):`, err);
    }
  }
  return null;
}

/** Essaie Vertex AI (Google Cloud) — à appeler après Gemini si besoin. Ne pas appeler si 401 récent. */
async function tryVertexAI(
  _prompt: string,
  body: { contents: unknown[]; generationConfig: object },
  svc: ServiceStatus
): Promise<string | null> {
  if (Date.now() < vertex401Until) return null; // Évite de renvoyer 401 à chaque fois

  const vertexModels = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-1.5-flash'];
  for (const modelId of vertexModels) {
    try {
      const url = `https://aiplatform.googleapis.com/v1/publishers/google/models/${modelId}:generateContent?key=${encodeURIComponent(API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      } else {
        if (res.status === 401) {
          vertex401Until = Date.now() + VERTEX_401_COOLDOWN_MS;
          return null; // Un seul 401, on ne réessaie pas Vertex pendant 5 min
        }
        if (res.status === 429) {
          svc.state = 'OPEN';
          svc.lastFailure = Date.now();
          break;
        }
      }
    } catch (err) {
      console.error(`Vertex AI (${modelId}):`, err);
    }
  }
  return null;
}

/** Appelle d’abord Gemini (Generative Language), puis Vertex si 429 ou échec */
async function fetchVertexAI(prompt: string): Promise<string | null> {
  const svc = services.vertex;
  if (svc.state === 'OPEN' && Date.now() - svc.lastFailure < RESET_TIMEOUT) return null;
  if (!API_KEY) return null;

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: 60,
      temperature: 0.7,
    },
  };

  // 1) Gemini (Generative Language) en premier — évite les 401 Vertex, utilise le quota Gemini
  const geminiResult = await tryGeminiApi(prompt, body, svc);
  if (geminiResult) return geminiResult;

  // 2) Si Gemini a échoué (429 ou autre), essayer Vertex AI sauf si 401 récent (clé invalide pour Vertex)
  if (USE_VERTEX_AI && Date.now() >= vertex401Until) {
    const vertexResult = await tryVertexAI(prompt, body, svc);
    if (vertexResult) return vertexResult;
  }

  svc.failures++;
  svc.lastFailure = Date.now();
  if (svc.failures >= CIRCUIT_THRESHOLD) svc.state = 'OPEN';
  return null;
}

async function fetchOpenAI(prompt: string, key: string): Promise<string | null> {
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 60,
        temperature: 0.7
      })
    });
    const data = await res.json();
    return data.choices?.[0]?.message?.content || null;
  } catch { return null; }
}

/** Détecte si le texte est le message de dépréciation Pollinations (à ne pas afficher comme suggestion). */
function isPollinationsDeprecationNotice(text: string): boolean {
  const t = text.trim();
  return (
    t.includes('IMPORTANT NOTICE') ||
    t.includes('deprecated') && t.toLowerCase().includes('pollinations') ||
    t.includes('enter.pollinations.ai') && t.toLowerCase().includes('migrate')
  );
}

async function fetchPollinationsAI(system: string, user: string): Promise<string | null> {
  try {
    const res = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        model: 'mistral'
      })
    });
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    if (!text || isPollinationsDeprecationNotice(text)) return null;
    return text;
  } catch { return null; }
}

function getLocalFallbackResponse(mood: string): string {
  const responses: Record<string, string> = {
    'heureux': "Un magnifique gâteau festif aux couleurs éclatantes et fruits de saison !",
    'romantique': "Un entremets délicat en forme de cœur, velours rouge et éclats d'or.",
    'stressé': "Une douceur légère à la vanille et au bleuet pour un moment d'apaisement.",
    'default': "Le Royal Chocolat, notre création signature au chocolat noir intense."
  };
  return responses[mood.toLowerCase()] || responses['default'];
}

// Mise à jour de generateText pour utiliser le nouveau flux
export async function generateText(params: AITextParams): Promise<AITextResult> {
  const result = await generateWithFallback(params);
  return {
    text: result.text,
    usedRemote: result.serviceUsed !== 'Local Fallback',
    serviceUsed: result.serviceUsed
  };
}

/**
 * Génère une image de gâteau dynamique via une IA haute qualité (ou fallback Pollinations)
 */
export async function generateImage(prompt: string): Promise<AIImageResult> {
  const customAiKey = import.meta.env.VITE_CUSTOM_AI_KEY;

  if (customAiKey) {
    try {
      // 1. Optimisation du prompt via Vertex AI (Integration complète)
      console.log('Optimisation du prompt via Vertex AI...');
      const optimizationSystem = `Tu es un ingénieur de prompts pour Leonardo AI.
Ta mission est de transformer une description de gâteau en un prompt technique anglais ultra-performant.

RÈGLES DE SÉCURITÉ CRITIQUES :
- Ne JAMAIS utiliser le mot "naked" (même pour un "naked cake").
- Pour un gâteau sans glaçage extérieur, utilise : "rustic semi-frosted", "exposed layers", "unfrosted sides" ou "minimalist icing".
- Évite tout mot pouvant être mal interprété par les filtres de modération.

Format : Subject, Details, Texture, Lighting.
Inclus toujours : Leonardo Vision XL, professional food photography, 8k, cinematic lighting.
Réponds UNIQUEMENT avec le prompt anglais final.`;
      
      let optimizedPrompt = await fetchVertexAI(`${optimizationSystem}\n\nDescription : ${prompt}`) || prompt;
       
       // Sécurité supplémentaire : filtrage manuel des mots interdits par Leonardo
       optimizedPrompt = optimizedPrompt.replace(/\bnaked\b/gi, 'rustic semi-frosted');
       
       console.log('Prompt optimisé :', optimizedPrompt);

      // 2. Initier la génération Leonardo
      const genResponse = await fetch('https://cloud.leonardo.ai/api/rest/v1/generations', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'content-type': 'application/json',
          'authorization': `Bearer ${customAiKey}`
        },
        body: JSON.stringify({
          prompt: optimizedPrompt,
          modelId: '6bef9f1b-29cb-40c7-b9df-32b51c1f67d3', // Modèle Vision XL
          width: 768,
          height: 768,
          num_images: 1,
          promptMagic: false,
          sd_version: 'v1_5'
        })
      });

      if (genResponse.ok) {
        const genData = await genResponse.json();
        const generationId = genData.sdGenerationJob?.generationId;

        if (!generationId) {
          console.error('ID de génération manquant dans la réponse Leonardo');
          throw new Error('Leonardo API error: No generation ID');
        }

        // 2. Polling pour récupérer l'image (max 25 tentatives, toutes les 3s = 75s total)
        console.log('Génération IA démarrée, ID:', generationId);
        
        for (let i = 0; i < 25; i++) {
          console.log(`Attente IA (tentative ${i + 1}/25)...`);
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          const statusResponse = await fetch(`https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`, {
            headers: {
              'accept': 'application/json',
              'authorization': `Bearer ${customAiKey}`
            }
          });

          if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            const generation = statusData.generations_by_pk;
            
            if (generation?.status === 'COMPLETE') {
              const images = generation?.generated_images;
              if (images && images.length > 0) {
                console.log('Image IA générée avec succès !');
                return { imageUrl: images[0].url, usedRemote: true };
              }
            }

            if (generation?.status === 'FAILED') {
              console.error('La génération Leonardo a échoué (Status: FAILED)');
              break;
            }
          } else {
            console.error('Erreur lors du polling Leonardo:', statusResponse.status);
          }
        }
      } else {
        const errorData = await genResponse.json().catch(() => ({}));
        console.error('Erreur initiale Leonardo:', genResponse.status, errorData);
      }
      console.warn('Échec service Leonardo, repli sur Pollinations');
    } catch (error) {
      console.error('Exception service Leonardo:', error);
    }
  }

  // Fallback sur Pollinations (Plus stable pour le rendu direct)
  try {
    const seed = Math.floor(Math.random() * 1000000);
    const cleanPrompt = prompt.trim().replace(/[\n\r]/g, ' ');
    const enhancedPrompt = encodeURIComponent(`${cleanPrompt}, professional cake photography, high detail, gourmet pastry, 8k, sharp focus`);
    
    // Utilisation de l'URL image.pollinations.ai qui est plus robuste pour les balises <img>
    const imageUrl = `https://image.pollinations.ai/prompt/${enhancedPrompt}?width=1024&height=1024&seed=${seed}&nologo=true`;

    console.log('Utilisation du fallback Pollinations:', imageUrl);
    return { 
      imageUrl, 
      usedRemote: true 
    };
  } catch (error) {
    console.error('Erreur génération image dynamique:', error);
    return { 
      imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1000&auto=format&fit=crop', 
      usedRemote: false 
    };
  }
}

// Aliases pour maintenir la compatibilité avec le code existant pendant la transition
export const vertexGenerateText = generateText;
export const vertexGenerateImage = generateImage;
