import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

app.post('/api/ai/director', async (req, res) => {
  try {
    const { prompt, totalDuration } = req.body as {
      prompt?: string;
      totalDuration?: number;
    };

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Veuillez décrire l’ambiance souhaitée.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Clé API Gemini manquante. Configurez GEMINI_API_KEY dans le panneau Settings > Secrets.',
      });
      return;
    }

    const durationLimit =
      typeof totalDuration === 'number' && totalDuration > 1
        ? Math.round(totalDuration * 10) / 10
        : 12;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Durée totale actuelle du montage : ${durationLimit} secondes.\nDemande de l'utilisateur : "${prompt.trim()}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "Tu es le directeur artistique de Horror Studio Pro. Traduis la description libre de l'utilisateur (en français, arabe ou anglais) en paramètres précis d'effets visuels, météo, créature, ambiance audio et éventuellement un jump scare ou un sous-titre cinématique (en arabe RTL si l'utilisateur mentionne l'arabe, sinon en français). Sois fidèle au mood demandé et retourne uniquement du JSON conforme au schéma. La variable summary doit être courte (1 à 2 phrases en français).",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Résumé court en français des réglages appliqués.',
            },
            mood: {
              type: Type.STRING,
              enum: ['anguish', 'panic', 'possessed', 'dead-silence'],
            },
            weather: {
              type: Type.STRING,
              enum: ['none', 'fog', 'rain', 'storm', 'ash'],
            },
            weatherIntensity: {
              type: Type.INTEGER,
              description: '0 à 100',
            },
            effects: {
              type: Type.OBJECT,
              properties: {
                blur: { type: Type.NUMBER, description: '0 à 20' },
                grain: { type: Type.INTEGER, description: '0 à 100' },
                glitch: { type: Type.INTEGER, description: '0 à 100' },
                rgbShift: { type: Type.INTEGER, description: '0 à 100' },
                tapeTear: { type: Type.INTEGER, description: '0 à 100' },
                vignette: { type: Type.INTEGER, description: '0 à 100' },
                desaturation: { type: Type.INTEGER, description: '0 à 100' },
                colorGrade: {
                  type: Type.STRING,
                  enum: [
                    'none',
                    'sickly-green',
                    'blood-red',
                    'cold-cobalt',
                    'ash-sepia',
                  ],
                },
                bloodSplatter: { type: Type.INTEGER, description: '0 à 100' },
                vhsScratches: { type: Type.INTEGER, description: '0 à 100' },
                recOverlay: { type: Type.BOOLEAN },
                cameraShake: { type: Type.INTEGER, description: '0 à 100' },
              },
              required: [
                'blur',
                'grain',
                'glitch',
                'rgbShift',
                'tapeTear',
                'vignette',
                'desaturation',
                'colorGrade',
                'bloodSplatter',
                'vhsScratches',
                'recOverlay',
                'cameraShake',
              ],
            },
            creature: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                type: {
                  type: Type.STRING,
                  enum: [
                    'ghost',
                    'wolf',
                    'shadow',
                    'reaper',
                    'haunted-house',
                    'cemetery',
                    'dark-magic',
                    'red-eyes',
                  ],
                },
                x: { type: Type.INTEGER, description: '15 à 85' },
                y: { type: Type.INTEGER, description: '20 à 80' },
                scale: { type: Type.NUMBER, description: '0.5 à 1.6' },
                opacity: { type: Type.INTEGER, description: '25 à 95' },
                flicker: { type: Type.BOOLEAN },
              },
              required: ['type', 'x', 'y', 'scale', 'opacity', 'flicker'],
            },
            jumpScare: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                time: {
                  type: Type.NUMBER,
                  description: `Instant en secondes entre 1 et ${Math.max(2, durationLimit - 1)}`,
                },
                intensity: { type: Type.INTEGER, description: '40 à 100' },
                creatureType: {
                  type: Type.STRING,
                  enum: ['ghost', 'wolf', 'shadow', 'reaper', 'red-eyes'],
                },
                sound: {
                  type: Type.STRING,
                  enum: ['scream', 'sting', 'slam'],
                },
              },
              required: ['time', 'intensity', 'creatureType', 'sound'],
            },
            audio: {
              type: Type.OBJECT,
              properties: {
                droneEnabled: { type: Type.BOOLEAN },
                droneLevel: { type: Type.INTEGER },
                heartbeatEnabled: { type: Type.BOOLEAN },
                heartbeatBpm: { type: Type.INTEGER },
                heartbeatLevel: { type: Type.INTEGER },
                whisperEnabled: { type: Type.BOOLEAN },
                whisperLevel: { type: Type.INTEGER },
              },
              required: [
                'droneEnabled',
                'droneLevel',
                'heartbeatEnabled',
                'heartbeatBpm',
                'heartbeatLevel',
                'whisperEnabled',
                'whisperLevel',
              ],
            },
            subtitle: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                text: { type: Type.STRING },
                rtl: { type: Type.BOOLEAN },
                style: {
                  type: Type.STRING,
                  enum: ['cinema', 'found-footage', 'blood', 'minimal'],
                },
              },
              required: ['text', 'rtl', 'style'],
            },
          },
          required: [
            'summary',
            'mood',
            'weather',
            'weatherIntensity',
            'effects',
            'audio',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    console.error('AI Director error:', err);
    const message =
      err instanceof Error
        ? err.message
        : 'Erreur lors de la génération des réglages IA.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Horror Studio Pro running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
