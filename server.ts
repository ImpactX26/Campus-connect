import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '2mb' }));

// Shared Gemini client utility (server-side only)
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Health check & integration readiness endpoint (no secrets exposed)
app.get('/api/health', (_req, res) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
      process.env.GEMINI_API_KEY.trim() !== ''
  );
  res.json({
    ok: true,
    aiConfigured: hasGeminiKey,
    mapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    firebaseConfigured: Boolean(process.env.VITE_FIREBASE_PROJECT_ID),
  });
});

// Grounded CampusConnect AI Assistant endpoint (uses @google/genai Interactions API)
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history = [], campusContext = {}, userRole = 'student' } = req.body ?? {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'CampusConnect AI is unavailable because GEMINI_API_KEY is not configured in server secrets.',
      });
      return;
    }

    const safeContext = JSON.stringify(campusContext).slice(0, 14000);
    const systemInstruction = `You are CampusConnect AI, the calm, concise, minimalist smart-campus assistant for DSATM (Dayananda Sagar Academy of Technology & Management), Udayapura, Kanakapura Road, Bengaluru (12.8251° N, 77.5150° E).
Active user role: ${String(userRole)}.

Grounded Campus Records (STRICTLY rely only on these records; never invent buildings, room numbers, bookings, documents, or distances):
${safeContext}

Rules:
1. Give crisp, scannable answers (2-4 short sentences or a compact list).
2. Always mention real building names, floor labels, room codes, timings, or service details strictly from the grounded records above.
3. If the user asks about something not present in the grounded records, clearly say it is not configured yet in the campus directory.
4. Never fabricate booking availability or claim you executed a database mutation or emergency dispatch. Tell the user how to confirm inside the app.
5. Respect the user's role permissions.
6. Return valid JSON matching the requested schema, with an optional suggestedAction (navigate to a specific view or building) when genuinely helpful.`;

    const priorTurns = Array.isArray(history)
      ? history
          .slice(-6)
          .filter(
            (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
              m !== null &&
              typeof m === 'object' &&
              'role' in m &&
              'content' in m &&
              typeof (m as Record<string, unknown>).content === 'string'
          )
          .map((m) =>
            m.role === 'user'
              ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.content.slice(0, 800) }] }
              : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.content.slice(0, 1200) }] }
          )
      : [];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        ...priorTurns,
        { type: 'user_input', content: [{ type: 'text', text: message.trim().slice(0, 1000) }] },
      ],
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Concise, grounded answer referencing actual campus records.',
            },
            actionLabel: {
              type: 'string',
              description: 'Optional short action button label, e.g., Open Library Map.',
            },
            actionTarget: {
              type: 'string',
              description:
                'Optional target route key: overview, explorer, library, lost-found, marketplace, bookings, services, timetable, announcements, events, transport, emergency, admin.',
            },
            buildingId: {
              type: 'string',
              description: 'Optional building ID from grounded records when actionTarget is explorer.',
            },
          },
          required: ['reply'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    try {
      const parsed = JSON.parse(rawText);
      res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : rawText,
        action:
          parsed.actionLabel && parsed.actionTarget
            ? {
                label: String(parsed.actionLabel),
                target: String(parsed.actionTarget),
                buildingId: parsed.buildingId ? String(parsed.buildingId) : undefined,
              }
            : null,
      });
    } catch {
      res.json({ reply: rawText || 'I could not generate a response from the campus records.', action: null });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error while contacting Gemini API.';
    const status = /429|RESOURCE_EXHAUSTED/i.test(message)
      ? 429
      : /403|401|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)
        ? 403
        : 500;
    res.status(status).json({ error: message });
  }
});

// Outdoor routes proxy endpoint (never exposes server keys)
app.post('/api/maps/route', async (req, res) => {
  const { origin, destination } = req.body ?? {};
  if (!origin || !destination) {
    res.status(400).json({ error: 'Origin and destination are required.' });
    return;
  }
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Google Routes API key is not configured on the server. Using internal campus walkway graph instead.',
    });
    return;
  }
  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.legs.steps.navigationInstruction',
      },
      body: JSON.stringify({
        origin: { location: { latLng: origin } },
        destination: { location: { latLng: destination } },
        travelMode: 'WALK',
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      res.status(response.status).json({ error: data?.error?.message || 'Google Routes request failed.' });
      return;
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reach Google Routes API.' });
  }
});

async function start() {
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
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
    console.log(`CampusConnect server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
