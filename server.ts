import 'dotenv/config';
import dns from 'node:dns';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dns.setDefaultResultOrder('ipv4first');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type SkyboMode = '1.0' | '2.0' | '3.0';

interface HistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface WebSource {
  title: string;
  uri: string;
}

const MODE_CONFIG: Record<
  SkyboMode,
  {
    model: string;
    thinkingLevel: ThinkingLevel;
    firstTokenTimeoutMs: number;
    systemInstruction: string;
  }
> = {
  '1.0': {
    model: 'gemini-3.1-flash-lite',
    thinkingLevel: ThinkingLevel.MINIMAL,
    firstTokenTimeoutMs: 2200,
    systemInstruction:
      'You are Skybo 1.0, the ultra-fast mode connected with Google AI and Google Search. Reply immediately, concisely, and factually without unsolicited personal opinions or filler.',
  },
  '2.0': {
    model: 'gemini-3.1-flash-lite',
    thinkingLevel: ThinkingLevel.MINIMAL,
    firstTokenTimeoutMs: 2800,
    systemInstruction:
      'You are Skybo 2.0, the fast balanced mode connected with Google AI and Google Search. Answer clearly, accurately, and objectively with helpful structure and without unsolicited personal opinions.',
  },
  '3.0': {
    model: 'gemini-3.1-flash-lite',
    thinkingLevel: ThinkingLevel.LOW,
    firstTokenTimeoutMs: 4000,
    systemInstruction:
      'You are Skybo 3.0, the fast deep reasoning mode connected with Google AI and Google Search. Answer objectively across coding, architecture, math, science, and planning step by step without unsolicited opinions.',
  },
};

function hasExternalUrl(text: string): boolean {
  return /https?:\/\/[^\s]+/i.test(text);
}

function shouldAttachGoogleSearch(message: string, useWebSearch: boolean | 'auto' | 'force' | undefined): boolean {
  if (useWebSearch === false) return false;
  if (useWebSearch === 'force') return true;

  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // Instant zero-search fast path for short greetings and pure conversational starters
  if (
    trimmed.length <= 28 &&
    /^(hi|hii|hello|hey|yo|sup|ok|okay|thanks|thank you|good morning|good evening|good night|hi skybo|hey skybo|hello skybo)[!?. ]*$/i.test(
      trimmed
    )
  ) {
    return false;
  }

  // Always use Google Search for URLs, explicit search/Google triggers, live/news/time-sensitive queries, or factual lookups
  if (
    hasExternalUrl(trimmed) ||
    /\b(google|search|latest|today|yesterday|tonight|now|current|live|news|weather|forecast|price|stock|crypto|bitcoin|score|match|winner|won|released|release date|version|update|who is|what is|when did|where is|how many|compare|best|top \d+|2024|2025|2026|2027)\b/i.test(
      lower
    )
  ) {
    return true;
  }

  // Pure code generation / refactoring / math without live web markers skips search roundtrip for instant first-token streaming
  if (
    /```|\b(html|css|react|typescript|javascript|python|sql|tailwind|regex|function|component|bug|error|debug|refactor|sort|algorithm|calculate|solve)\b/i.test(
      lower
    )
  ) {
    return false;
  }

  // Default for mode 1.0/2.0 general prompts: skip search roundtrip if short conversational sentence, attach if question
  return trimmed.includes('?') || trimmed.length > 60;
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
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
  if (lower.includes('unavailable') || lower.includes('503') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI service is momentarily busy. Please retry your message.',
    };
  }
  if (lower.includes('abort')) {
    return {
      status: 504,
      message: 'Upstream response took too long. Please retry your message.',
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
      useWebSearch?: boolean | 'auto';
      customInstructions?: string;
      projectContext?: string;
    };

    const rawMode = body?.mode;
    const mode: SkyboMode = rawMode === '1.0' || rawMode === '2.0' || rawMode === '3.0' ? rawMode : '2.0';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const requestedWebSearch = shouldAttachGoogleSearch(
      message,
      body?.useWebSearch as boolean | 'auto' | 'force' | undefined
    );
    const requestedUrlContext = requestedWebSearch && hasExternalUrl(message);
    const customInstructions =
      typeof body?.customInstructions === 'string' ? body.customInstructions.trim().slice(0, 1200) : '';
    const projectContext =
      typeof body?.projectContext === 'string' ? body.projectContext.trim().slice(0, 2000) : '';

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
      .slice(-8)
      .map((item) => ({
        role: item.role,
        text: item.text.slice(0, 6000),
      }));

    const config = MODE_CONFIG[mode];
    const combinedInstruction = [
      config.systemInstruction,
      customInstructions ? `User response preferences: ${customInstructions}` : '',
      projectContext ? `Project context: ${projectContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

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

    req.socket?.setNoDelay(true);
    res.socket?.setNoDelay(true);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const startedAt = Date.now();
    let firstChunkMs: number | null = null;
    let clientClosed = false;
    let activeController: AbortController | null = null;

    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
        activeController?.abort();
      }
    });

    const maxAttempts = 2;
    let lastError: unknown = null;
    let enableSearchForAttempt = requestedWebSearch;
    let enableUrlContextForAttempt = requestedUrlContext;
    let searchFallback = false;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (clientClosed) break;
      let streamedChars = 0;
      const attemptController = new AbortController();
      activeController = attemptController;
      let timedOutBeforeFirstChunk = false;
      const extractedSources: WebSource[] = [];
      const seenUris = new Set<string>();

      const firstChunkTimer = setTimeout(() => {
        if (streamedChars === 0) {
          timedOutBeforeFirstChunk = true;
          attemptController.abort();
        }
      }, config.firstTokenTimeoutMs);

      const attemptTools: Array<{ googleSearch?: Record<string, never>; urlContext?: Record<string, never> }> = [];
      if (enableSearchForAttempt) {
        attemptTools.push({ googleSearch: {} });
      }
      if (enableUrlContextForAttempt) {
        attemptTools.push({ urlContext: {} });
      }

      try {
        const stream = await ai.models.generateContentStream({
          model: config.model,
          contents,
          config: {
            abortSignal: attemptController.signal,
            systemInstruction: combinedInstruction,
            thinkingConfig: {
              thinkingLevel: config.thinkingLevel,
            },
            ...(attemptTools.length > 0 ? { tools: attemptTools } : {}),
          },
        });

        for await (const chunk of stream) {
          if (clientClosed) break;
          const text = chunk.text;
          if (text) {
            if (firstChunkMs === null) {
              firstChunkMs = Date.now() - startedAt;
              clearTimeout(firstChunkTimer);
            }
            streamedChars += text.length;
            res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
          }

          const gChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(gChunks)) {
            for (const gc of gChunks) {
              const uri = gc?.web?.uri;
              const title = gc?.web?.title;
              if (uri && !seenUris.has(uri)) {
                seenUris.add(uri);
                extractedSources.push({
                  uri,
                  title: title || uri,
                });
              }
            }
          }
        }

        clearTimeout(firstChunkTimer);

        if (!clientClosed) {
          if (streamedChars === 0) {
            res.write(
              `data: ${JSON.stringify({
                type: 'error',
                message: 'Skybo returned an empty reply. Please try rephrasing your prompt.',
              })}\n\n`
            );
          } else {
            const latencyMs = Date.now() - startedAt;
            res.write(
              `data: ${JSON.stringify({
                type: 'done',
                latencyMs,
                ttftMs: firstChunkMs ?? latencyMs,
                mode,
                sources: extractedSources.slice(0, 6),
                usedGoogleSearch: enableSearchForAttempt,
                searchFallback,
              })}\n\n`
            );
          }
          res.end();
        }
        return;
      } catch (err) {
        clearTimeout(firstChunkTimer);
        lastError = err;
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();

        if (
          !clientClosed &&
          streamedChars === 0 &&
          (enableSearchForAttempt || enableUrlContextForAttempt) &&
          attempt < maxAttempts
        ) {
          if (
            msg.includes('429') ||
            msg.includes('quota') ||
            msg.includes('resource_exhausted') ||
            msg.includes('tool') ||
            msg.includes('400')
          ) {
            enableSearchForAttempt = false;
            enableUrlContextForAttempt = false;
            searchFallback = true;
            continue;
          }
        }

        const isTransient =
          !clientClosed &&
          streamedChars === 0 &&
          attempt < maxAttempts &&
          (timedOutBeforeFirstChunk ||
            msg.includes('503') ||
            msg.includes('unavailable') ||
            msg.includes('429'));
        if (isTransient) {
          continue;
        }
        break;
      }
    }

    const formatted = formatApiError(lastError);
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: formatted.message })}\n\n`);
      res.end();
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const message = err instanceof Error ? err.message : 'Invalid request payload.';
      res.status(400).json({ error: message });
      return;
    }
    next(err);
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isExplicitDev =
    process.env.npm_lifecycle_event === 'dev' || process.env.NODE_ENV === 'development';
  const shouldServeDist = !isExplicitDev && fs.existsSync(distIndex);

  if (!shouldServeDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile(distIndex);
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Skybo server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Skybo server:', err);
  process.exit(1);
});
