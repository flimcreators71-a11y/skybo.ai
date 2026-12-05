export type SkyboModeId = '1.0' | '2.0' | '3.0';

export type WorkspaceTab = 'chats' | 'projects' | 'code' | 'artifacts' | 'website' | 'founders' | 'settings';

export type ColorMode = 'light' | 'dark' | 'system';
export type ChatThemeId = 'sky-blue' | 'ocean' | 'minimal';
export type FontStyle = 'default' | 'system' | 'mono';
export type ResponseFont = 'match' | 'serif' | 'mono';
export type VoicePreset = 'buttery' | 'airy' | 'mellow' | 'glassy' | 'rounded';
export type SpeechSpeed = 'slow' | 'normal' | 'fast';

export interface WebSource {
  title: string;
  uri: string;
}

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
  threadId?: string;
  role: 'user' | 'model';
  text: string;
  mode: SkyboModeId;
  createdAt: number;
  latencyMs?: number;
  ttftMs?: number;
  sources?: WebSource[];
  usedGoogleSearch?: boolean;
  searchFallback?: boolean;
  isError?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  mode: SkyboModeId;
  projectId?: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface SkyboProject {
  id: string;
  name: string;
  description: string;
  instructions: string;
  updatedAt: number;
}

export interface SkyboArtifact {
  id: string;
  title: string;
  kind: 'html' | 'code' | 'markdown';
  content: string;
  updatedAt: number;
}

export interface SkyboSettings {
  fullName: string;
  nickname: string;
  customInstructions: string;
  notifyReplies: boolean;
  notifyUpdates: boolean;
  breakReminders: boolean;
  quietHours: boolean;
  alwaysShareNewChat: boolean;
  enableArtifacts: boolean;
  enableCodeExecution: boolean;
  alwaysConnectGoogleSearch: boolean;
  rememberContext: boolean;
  voicePreset: VoicePreset;
  voiceLanguage: string;
  speechSpeed: SpeechSpeed;
  dictationLanguage: string;
  defaultTab: 'chats' | 'projects' | 'artifacts';
  hapticFeedback: boolean;
  colorMode: ColorMode;
  chatTheme: ChatThemeId;
  fontStyle: FontStyle;
  responseFont: ResponseFont;
}

export const DEFAULT_SKYBO_SETTINGS: SkyboSettings = {
  fullName: '',
  nickname: '',
  customInstructions: '',
  notifyReplies: true,
  notifyUpdates: false,
  breakReminders: false,
  quietHours: false,
  alwaysShareNewChat: false,
  enableArtifacts: true,
  enableCodeExecution: true,
  alwaysConnectGoogleSearch: true,
  rememberContext: true,
  voicePreset: 'buttery',
  voiceLanguage: 'en-IN',
  speechSpeed: 'normal',
  dictationLanguage: 'auto',
  defaultTab: 'chats',
  hapticFeedback: true,
  colorMode: 'dark',
  chatTheme: 'sky-blue',
  fontStyle: 'default',
  responseFont: 'match',
};

export const SKYBO_MODES: SkyboModeSpec[] = [
  {
    id: '1.0',
    name: 'Skybo 1.0',
    label: 'Fast',
    speedNote: 'Fast latency · Instant replies',
    summary: 'Built for sub second replies, short outlines, catchy titles, and quick facts without filler.',
    bestFor: 'Video titles, quick definitions, social captions, and grammar checks',
    samplePrompt: 'Give me three YouTube titles for a video about editing faster on a laptop.',
    sampleOutput:
      '1. Cut Your Laptop Editing Time in Half With Four Timeline Habits\n2. How I Edit Ten Minute Videos in Under Two Hours\n3. Five Proxy and Shortcut Fixes Every Laptop Editor Needs',
  },
  {
    id: '2.0',
    name: 'Skybo 2.0',
    label: 'Balanced',
    speedNote: 'Fast latency · Everyday clarity',
    summary: 'Pairs fast response speed with structured explanations, clear steps, and helpful examples.',
    bestFor: 'Study guides, email rewrites, creator scripts, and everyday code',
    samplePrompt: 'Explain how async and await work in JavaScript with a short example.',
    sampleOutput:
      'Async and await let you write asynchronous code that reads top to bottom instead of chaining callbacks.\n\n1. Mark a function with async so it always returns a promise.\n2. Place await before a promise to pause that function until the value resolves.\n\nExample:\nconst loadUser = async (id) => {\n  const res = await fetch(`/api/users/${id}`);\n  return res.json();\n};',
  },
  {
    id: '3.0',
    name: 'Skybo 3.0',
    label: 'Deep',
    speedNote: 'Fast latency · Step by step depth',
    summary: 'Applies fast step by step reasoning for multi file architecture, debugging, math proofs, and full plans.',
    bestFor: 'System architecture, deep debugging, full video scripts, and study breakdowns',
    samplePrompt: 'Design a clean rate limiter strategy for a free public API with low memory use.',
    sampleOutput:
      'Use a sliding window counter keyed by client IP in an in memory ring buffer or Redis hash:\n\n1. Split time into fixed buckets (for example 60 seconds) and track only current and previous bucket counts.\n2. Estimate the rolling request rate by weighting the previous bucket by remaining overlap time.\n3. Return standard Retry After headers when requests exceed the threshold so legitimate clients back off cleanly.',
  },
];

export const STARTER_PROMPTS: { label: string; mode: SkyboModeId; prompt: string }[] = [
  {
    label: 'Live news & facts',
    mode: '1.0',
    prompt: 'What are the top technology stories today with sources?',
  },
  {
    label: 'Explain a concept clearly',
    mode: '2.0',
    prompt: 'Explain how HTTP caching works in plain language with practical header examples.',
  },
  {
    label: 'Build a custom component',
    mode: '3.0',
    prompt: 'Create a single file responsive HTML and CSS pricing comparison card in dark mode.',
  },
  {
    label: 'Solve any coding problem',
    mode: '3.0',
    prompt: 'Show me how to debounce a search input cleanly in React without extra libraries and explain edge cases.',
  },
];
