import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Dedicated v1beta client for Gemini 3.8 TTS
const audioAi = process.env.GEMINI_API_KEY?.trim()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY.trim(),
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const RIVAL_TTS_VOICE: Record<string, string> = {
  barnaby: 'Puck',
  clara: 'Kore',
  toby: 'Fenrir',
};

const TAUNT_WAV_CACHE = new Map<string, Buffer>();
const TAUNT_IN_FLIGHT = new Map<string, Promise<Buffer | null>>();
const KHMER_TAUNT_TEXT = 'ហាសហាហាសហា អន់ម្លេះ!';

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface TutorPayload {
  message?: string;
  level?: string;
  scenario?: string;
  scenarioGoal?: string;
  rivalName?: string;
  history?: ChatHistoryItem[];
}

const VALID_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/taunt-audio', async (req: Request, res: Response) => {
    const rawRivalId = typeof req.body?.rivalId === 'string' ? req.body.rivalId.trim() : 'barnaby';
    const rivalId = rawRivalId in RIVAL_TTS_VOICE ? rawRivalId : 'barnaby';
    const cached = TAUNT_WAV_CACHE.get(rivalId);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    if (!audioAi) {
      res.status(503).json({ error: 'TTS not configured.' });
      return;
    }

    try {
      let pending = TAUNT_IN_FLIGHT.get(rivalId);
      if (!pending) {
        pending = (async () => {
          const voice = RIVAL_TTS_VOICE[rivalId] ?? 'Puck';
          const interaction = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-tts',
            input: [
              {
                type: 'text',
                text: `<laugh> ${KHMER_TAUNT_TEXT}`,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: 'Playful, cheeky, teasing cartoon game-show host speaking natural Khmer with a big burst of laughter',
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ language: 'km-KH', voice }],
            },
            store: false,
          });
          const data = interaction.output_audio?.data;
          if (!data) return null;
          const buf = Buffer.from(data, 'base64');
          TAUNT_WAV_CACHE.set(rivalId, buf);
          return buf;
        })();
        TAUNT_IN_FLIGHT.set(rivalId, pending);
      }

      const wavBuf = await pending;
      TAUNT_IN_FLIGHT.delete(rivalId);
      if (!wavBuf) {
        res.status(502).json({ error: 'Empty taunt audio.' });
        return;
      }

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuf);
    } catch (error) {
      TAUNT_IN_FLIGHT.delete(rivalId);
      const msg = error instanceof Error ? error.message : 'TTS error';
      console.error('Taunt TTS error:', msg);
      res.status(500).json({ error: 'Could not generate taunt audio.' });
    }
  });

  app.post('/api/voice-tutor', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as TutorPayload;
      const userMessage = typeof body.message === 'string' ? body.message.trim() : '';

      if (!userMessage) {
        res.status(400).json({ error: 'Please say or type a message first.' });
        return;
      }
      if (userMessage.length > 600) {
        res.status(400).json({ error: 'Message is too long. Please keep it under 600 characters.' });
        return;
      }

      const level = VALID_LEVELS.has(String(body.level)) ? String(body.level) : 'A1';
      const scenario = typeof body.scenario === 'string' ? body.scenario.slice(0, 120) : 'Everyday Chat';
      const scenarioGoal =
        typeof body.scenarioGoal === 'string'
          ? body.scenarioGoal.slice(0, 200)
          : 'Practice speaking clear, natural English.';
      const rivalName = typeof body.rivalName === 'string' ? body.rivalName.slice(0, 60) : 'Coach Barnaby';

      const history = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .filter(
              (item): item is ChatHistoryItem =>
                item !== null &&
                typeof item === 'object' &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.text === 'string',
            )
            .map((item) => ({
              role: item.role,
              text: item.text.slice(0, 400),
            }))
        : [];

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Voice tutor AI is not configured yet. Please check that GEMINI_API_KEY is set in Settings > Secrets.',
        });
        return;
      }

      const transcriptBlock =
        history.length > 0
          ? history.map((h) => `${h.role === 'user' ? 'Student' : rivalName}: ${h.text}`).join('\n')
          : '(Start of conversation)';

      const systemInstruction = [
        `You are ${rivalName}, a witty, dramatic, family-friendly English game-show host & tutor playing against a 16+ student who speaks Khmer natively.`,
        `Target CEFR level: ${level}. Roleplay scenario: "${scenario}". Goal: ${scenarioGoal}.`,
        'Rules:',
        '1. Reply in natural spoken English suited to the student CEFR level (keep "reply" under 2 short sentences so TTS feels snappy).',
        '2. Provide a concise Khmer translation of your reply in "khmerHint".',
        '3. Gently score the student message from 0 to 100 on clarity, grammar, and relevance for their CEFR level.',
        '4. If there is a grammar or phrasing improvement, give a crisp 1-line tip in "correction" (or empty string if great).',
        '5. Set "rivalReaction": "punish" if score >= 70 (the student wins this round and you act hilariously shocked/ready to be dunked or bonked!), or "taunt" if score < 70 (give a playful, teasing, non-mean game-show jab to push them to retry!).',
        '6. Give a short 1-sentence playful English reaction in "reactionLine" and a matching Khmer translation in "reactionKhmer" (if "rivalReaction" is "taunt", set "reactionKhmer" to "ហាសហាហាសហា អន់ម្លេះ!").',
        '7. End "reply" with an easy follow-up question to keep the voice conversation rolling!',
        '8. Stay completely respectful, fun, upbeat, and appropriate for ages 16+.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: `Recent conversation:\n${transcriptBlock}\n\nStudent just said:\n"${userMessage}"\n\nRespond strictly matching the JSON schema.`,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string', description: 'Short natural spoken English reply (1-2 sentences) ending with a follow-up question.' },
              khmerHint: { type: 'string', description: 'Natural Khmer translation of the reply.' },
              correction: { type: 'string', description: 'Short English grammar/phrasing suggestion, or empty string if the sentence is already strong.' },
              score: { type: 'integer', description: 'Score from 0 to 100 for clarity, grammar, and CEFR-level relevance.' },
              rivalReaction: { type: 'string', enum: ['punish', 'taunt'], description: 'Use punish when score >= 70, taunt when score < 70.' },
              reactionLine: { type: 'string', description: 'Short playful English host reaction (max 10 words).' },
              reactionKhmer: { type: 'string', description: 'Khmer translation of reactionLine.' },
            },
            required: ['reply', 'khmerHint', 'correction', 'score', 'rivalReaction', 'reactionLine', 'reactionKhmer'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The voice tutor returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply: string;
        khmerHint: string;
        correction: string;
        score: number;
        rivalReaction: 'punish' | 'taunt';
        reactionLine: string;
        reactionKhmer: string;
      };

      const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));

      res.json({
        reply: String(parsed.reply || ''),
        khmerHint: String(parsed.khmerHint || ''),
        correction: String(parsed.correction || ''),
        score: clampedScore,
        rivalReaction: clampedScore >= 70 ? 'punish' : 'taunt',
        reactionLine: String(parsed.reactionLine || ''),
        reactionKhmer: String(parsed.reactionKhmer || ''),
      });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message = errObj?.message || 'Unable to reach the voice tutor service right now.';

      if (status === 403 || status === 400 && /API_KEY/i.test(message)) {
        res.status(status).json({
          error: 'Please check your API key configuration in Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Rate limit reached for the voice tutor. Please wait a few seconds and try again.',
        });
        return;
      }

      console.error('Voice tutor API error:', message);
      res.status(500).json({ error: 'Voice tutor encountered an error. Please try again.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LexiDunk server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
