import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type SkyboMode = '1.0' | '2.0' | '3.0';

interface HistoryItem {
  role: 'user' | 'model';
  text: string;
}

const MODE_CONFIG: Record<
  SkyboMode,
  {
    model: string;
    thinkingLevel: ThinkingLevel;
    systemInstruction: string;
  }
> = {
  '1.0': {
    model: 'gemini-3.1-flash-lite',
    thinkingLevel: ThinkingLevel.MINIMAL,
    systemInstruction:
      'You are Skybo 1.0, the fast mode of Skybo. Deliver clear, direct, accurate answers right away in concise sentences or short numbered lists. Keep replies focused and easy to scan without unnecessary preamble.',
  },
  '2.0': {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.LOW,
    systemInstruction:
      'You are Skybo 2.0, the balanced everyday mode of Skybo. Explain ideas clearly with practical structure, helpful examples, and step by step guidance when useful. Keep tone calm, natural, and direct.',
  },
  '3.0': {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.XHIGH,
    systemInstruction:
      'You are Skybo 3.0, the deep reasoning mode of Skybo. Work through complex questions, architecture, writing plans, and multi part code step by step. Address edge cases, trade offs, and provide complete working examples when code is requested.',
  },
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'API access was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Rate limit reached for the current key. Wait a moment and send your message again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The selected model endpoint was not found. Please try again shortly.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Skybo could not complete that request. Please try again.',
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      mode?: string;
      message?: string;
      history?: unknown;
    };

    const rawMode = body?.mode;
    const mode: SkyboMode = rawMode === '1.0' || rawMode === '2.0' || rawMode === '3.0' ? rawMode : '2.0';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Please enter a message before sending.' });
      return;
    }

    if (message.length > 12000) {
      res.status(400).json({ error: 'Message exceeds the 12,000 character limit. Please shorten your prompt.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Skybo is not configured with a server API key yet. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const sanitizedHistory: HistoryItem[] = rawHistory
      .filter(
        (item): item is { role: 'user' | 'model'; text: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'model') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .slice(-20)
      .map((item) => ({
        role: item.role,
        text: item.text.slice(0, 8000),
      }));

    const config = MODE_CONFIG[mode];
    const contents = [
      ...sanitizedHistory.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: message }],
      },
    ];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const startedAt = Date.now();
    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      const stream = await ai.models.generateContentStream({
        model: config.model,
        contents,
        config: {
          systemInstruction: config.systemInstruction,
          thinkingConfig: {
            thinkingLevel: config.thinkingLevel,
          },
        },
      });

      for await (const chunk of stream) {
        if (clientClosed) break;
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
        }
      }

      if (!clientClosed) {
        const latencyMs = Date.now() - startedAt;
        res.write(`data: ${JSON.stringify({ type: 'done', latencyMs, mode })}\n\n`);
        res.end();
      }
    } catch (err) {
      const formatted = formatApiError(err);
      if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Skybo server running at http://localhost:${port}`);
  });
}

startServer();
