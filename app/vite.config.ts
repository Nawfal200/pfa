import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
const vertexMiddlewarePlugin: Plugin = {
  name: 'vertex-middleware',
  configureServer(server) {
    server.middlewares.use('/api/vertex/suggest', async (req, res) => {
      const method = req.method || 'GET';
      if (method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const chunks: Uint8Array[] = [];
        await new Promise<void>((resolve) => {
          req.on('data', (chunk) => chunks.push(chunk));
          req.on('end', () => resolve());
        });
        const raw = Buffer.concat(chunks).toString('utf-8');
        const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        const auth = (req.headers['authorization'] || '').toString();
        const keyFromHeader = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : '';
        const keyFromEnv = process.env.GENERATIVE_AI_API_KEY || process.env.VERTEX_AI_API_KEY || '';
        const apiKey = keyFromHeader || keyFromEnv;
        if (!apiKey) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Missing API key' }));
          return;
        }
        const mood = String(body['mood'] ?? '');
        const message = String(body['message'] ?? '');
        // Deprecated: timeOfDay, dietary (retenu si nécessaire)
        const favorites = Array.isArray(body['favorites']) ? (body['favorites'] as unknown[]).map((x) => String(x)) : [];

        const eventType = String(body['eventType'] ?? '');
        const deliveryDate = String(body['deliveryDate'] ?? '');
        const portions = String(body['portions'] ?? '');
        const budget = String(body['budget'] ?? '');
        const flavors = String(body['flavors'] ?? '');
        const allergiesText = String(body['allergies'] ?? '');
        const cakeMessage = String(body['cakeMessage'] ?? '');

        const prompt =
          `Tu es l'assistant virtuel de "Maison d'Exception", une pâtisserie artisanale de luxe. ` +
          `Ton ton doit être élégant, chaleureux, et expert. ` +
          `Réponds en français avec un texte libre clair et structuré en puces. ` +
          `Propose des idées personnalisées et raffinées, mettant en avant le savoir-faire artisanal et les ingrédients nobles (chocolat grand cru, vanille de Madagascar, fruits de saison). ` +
          `Inclue explicitement une suggestion de création sur mesure (ex: "Entremets signature") et donne une estimation indicative de prix et de délai. ` +
          `\nContexte Client:` +
          `\n- Mood: ${mood}` +
          `\n- Envie: ${message}` +
          `\n- Événement: ${eventType}` +
          `\n- Date de livraison: ${deliveryDate}` +
          `\n- Portions: ${portions}` +
          `\n- Budget (indicatif): ${budget} €` +
          `\n- Saveurs: ${flavors}` +
          `\n- Allergies: ${allergiesText}` +
          `\n- Message sur le gâteau: ${cakeMessage}` +
          `\n- Favoris: ${favorites.join(', ')}` +
          `\nConsigne: Donne une réponse concise (5–10 lignes) avec des suggestions concrètes et appétissantes. Termine par une phrase invitant à finaliser la commande sur mesure avec le Chef.`;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        const aiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: prompt }],
              },
            ],
          }),
        });
        if (!aiRes.ok) {
          const text = await aiRes.text();
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'AI request failed', details: text }));
          return;
        }
        const data = (await aiRes.json()) as Record<string, unknown>;
        const candidates = (data['candidates'] as unknown[]) || [];
        const textParts: string[] = [];
        candidates.forEach((c: unknown) => {
          if (c && typeof c === 'object') {
            const o = c as Record<string, unknown>;
            const content = o['content'] as Record<string, unknown> | undefined;
            const parts = (content?.['parts'] as unknown[]) || [];
            parts.forEach((p) => {
              if (p && typeof p === 'object' && typeof (p as Record<string, unknown>)['text'] === 'string') {
                textParts.push(String((p as Record<string, unknown>)['text']));
              }
            });
          }
        });
        const joinedText = textParts.join('\n').trim();
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ text: joinedText }));
      } catch {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Internal error' }));
      }
    });
  },
};

export default defineConfig({
  plugins: [react(), vertexMiddlewarePlugin],
  server: {
    host: true, // Permet l'accès depuis d'autres appareils sur le réseau local
    port: 5173,
  },
})
