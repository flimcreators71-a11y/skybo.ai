export type SkyboModeId = '1.0' | '2.0' | '3.0';

export interface SkyboModeSpec {
  id: SkyboModeId;
  name: string;
  label: string;
  speedNote: string;
  summary: string;
  bestFor: string;
  samplePrompt: string;
  sampleOutput: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  mode: SkyboModeId;
  createdAt: number;
  latencyMs?: number;
  isError?: boolean;
}

export const SKYBO_MODES: SkyboModeSpec[] = [
  {
    id: '1.0',
    name: 'Skybo 1.0',
    label: 'Fast',
    speedNote: 'Low latency',
    summary: 'Built for instant replies, short outlines, catchy titles, and quick facts without filler.',
    bestFor: 'Video titles, quick definitions, social captions, and grammar checks',
    samplePrompt: 'Give me three YouTube titles for a video about editing faster on a laptop.',
    sampleOutput:
      '1. Cut Your Laptop Editing Time in Half With Four Timeline Habits\n2. How I Edit Ten Minute Videos in Under Two Hours\n3. Five Proxy and Shortcut Fixes Every Laptop Editor Needs',
  },
  {
    id: '2.0',
    name: 'Skybo 2.0',
    label: 'Balanced',
    speedNote: 'Everyday clarity',
    summary: 'Balances response speed with structured explanations, clear steps, and helpful examples.',
    bestFor: 'Study guides, email rewrites, creator scripts, and everyday code',
    samplePrompt: 'Explain how async and await work in JavaScript with a short example.',
    sampleOutput:
      'Async and await let you write asynchronous code that reads top to bottom instead of chaining callbacks.\n\n1. Mark a function with async so it always returns a promise.\n2. Place await before a promise to pause that function until the value resolves.\n\nExample:\nconst loadUser = async (id) => {\n  const res = await fetch(`/api/users/${id}`);\n  return res.json();\n};',
  },
  {
    id: '3.0',
    name: 'Skybo 3.0',
    label: 'Deep',
    speedNote: 'Step by step depth',
    summary: 'Applies extended reasoning for multi file architecture, debugging, math proofs, and full plans.',
    bestFor: 'System architecture, deep debugging, full video scripts, and study breakdowns',
    samplePrompt: 'Design a clean rate limiter strategy for a free public API with low memory use.',
    sampleOutput:
      'Use a sliding window counter keyed by client IP in an in memory ring buffer or Redis hash:\n\n1. Split time into fixed buckets (for example 60 seconds) and track only current and previous bucket counts.\n2. Estimate the rolling request rate by weighting the previous bucket by remaining overlap time.\n3. Return standard Retry After headers when requests exceed the threshold so legitimate clients back off cleanly.',
  },
];

export const STARTER_PROMPTS: { label: string; mode: SkyboModeId; prompt: string }[] = [
  {
    label: 'Write three video titles',
    mode: '1.0',
    prompt: 'Write three clear, high retention YouTube titles for a tutorial on color grading travel footage.',
  },
  {
    label: 'Explain a concept clearly',
    mode: '2.0',
    prompt: 'Explain how HTTP caching works in plain language with practical header examples.',
  },
  {
    label: 'Plan a full study roadmap',
    mode: '3.0',
    prompt: 'Build a four week study plan to learn TypeScript and React from scratch with daily practice tasks.',
  },
  {
    label: 'Review a code snippet',
    mode: '3.0',
    prompt: 'Show me how to debounce a search input cleanly in React without extra libraries and explain edge cases.',
  },
];
