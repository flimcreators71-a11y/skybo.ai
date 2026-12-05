export type SurfaceTone = 'obsidian' | 'graphite' | 'warm';

export interface SiteConfig {
  brandName: string;
  heroKicker: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  taglineText: string;
  mode1Title: string;
  mode1Desc: string;
  mode2Title: string;
  mode2Desc: string;
  mode3Title: string;
  mode3Desc: string;
  footerNote: string;
  surfaceTone: SurfaceTone;
  isPublished: boolean;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'Skybo',
  heroKicker: 'Free forever · No credit card · Three Skybo modes',
  heroHeadlineLine1: 'Ask anything.',
  heroHeadlineLine2: 'Get a clear answer.',
  heroSubheadline:
    'Skybo is a free AI chat workspace for students, creators, and builders. Pick speed, balance, or deep reasoning and get answers right in your browser.',
  heroCtaLabel: 'Start chatting free',
  taglineText: 'Great AI should stay fast, clear, and free for everyone who builds.',
  mode1Title: 'Skybo 1.0',
  mode1Desc:
    'Built for sub second replies, short outlines, catchy titles, and quick facts without filler.',
  mode2Title: 'Skybo 2.0',
  mode2Desc:
    'Pairs fast response speed with structured explanations, clear steps, and helpful examples.',
  mode3Title: 'Skybo 3.0',
  mode3Desc:
    'Applies fast step by step reasoning for multi file architecture, debugging, math proofs, and full plans.',
  footerNote: 'Free AI chat workspace',
  surfaceTone: 'obsidian',
  isPublished: true,
};

export const SITE_FIELD_LIMITS = {
  brandName: 40,
  heroKicker: 120,
  heroHeadlineLine1: 80,
  heroHeadlineLine2: 80,
  heroSubheadline: 280,
  heroCtaLabel: 48,
  taglineText: 220,
  mode1Title: 40,
  mode1Desc: 240,
  mode2Title: 40,
  mode2Desc: 240,
  mode3Title: 40,
  mode3Desc: 240,
  footerNote: 120,
} as const;

export function sanitizeSiteConfig(raw: Partial<SiteConfig> | null | undefined): SiteConfig {
  const merged = { ...DEFAULT_SITE_CONFIG, ...(raw ?? {}) };
  const clip = (val: unknown, fallback: string, max: number) => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed.slice(0, max) : fallback;
  };

  const tone: SurfaceTone =
    merged.surfaceTone === 'obsidian' ||
    merged.surfaceTone === 'graphite' ||
    merged.surfaceTone === 'warm'
      ? merged.surfaceTone
      : 'obsidian';

  const tagline = clip(merged.taglineText, DEFAULT_SITE_CONFIG.taglineText, SITE_FIELD_LIMITS.taglineText);

  return {
    brandName: clip(merged.brandName, DEFAULT_SITE_CONFIG.brandName, SITE_FIELD_LIMITS.brandName),
    heroKicker: clip(merged.heroKicker, DEFAULT_SITE_CONFIG.heroKicker, SITE_FIELD_LIMITS.heroKicker),
    heroHeadlineLine1: clip(
      merged.heroHeadlineLine1,
      DEFAULT_SITE_CONFIG.heroHeadlineLine1,
      SITE_FIELD_LIMITS.heroHeadlineLine1
    ),
    heroHeadlineLine2: clip(
      merged.heroHeadlineLine2,
      DEFAULT_SITE_CONFIG.heroHeadlineLine2,
      SITE_FIELD_LIMITS.heroHeadlineLine2
    ),
    heroSubheadline: clip(
      merged.heroSubheadline,
      DEFAULT_SITE_CONFIG.heroSubheadline,
      SITE_FIELD_LIMITS.heroSubheadline
    ),
    heroCtaLabel: clip(merged.heroCtaLabel, DEFAULT_SITE_CONFIG.heroCtaLabel, SITE_FIELD_LIMITS.heroCtaLabel),
    taglineText: tagline.length >= 10 ? tagline : DEFAULT_SITE_CONFIG.taglineText,
    mode1Title: clip(merged.mode1Title, DEFAULT_SITE_CONFIG.mode1Title, SITE_FIELD_LIMITS.mode1Title),
    mode1Desc: clip(merged.mode1Desc, DEFAULT_SITE_CONFIG.mode1Desc, SITE_FIELD_LIMITS.mode1Desc),
    mode2Title: clip(merged.mode2Title, DEFAULT_SITE_CONFIG.mode2Title, SITE_FIELD_LIMITS.mode2Title),
    mode2Desc: clip(merged.mode2Desc, DEFAULT_SITE_CONFIG.mode2Desc, SITE_FIELD_LIMITS.mode2Desc),
    mode3Title: clip(merged.mode3Title, DEFAULT_SITE_CONFIG.mode3Title, SITE_FIELD_LIMITS.mode3Title),
    mode3Desc: clip(merged.mode3Desc, DEFAULT_SITE_CONFIG.mode3Desc, SITE_FIELD_LIMITS.mode3Desc),
    footerNote: clip(merged.footerNote, DEFAULT_SITE_CONFIG.footerNote, SITE_FIELD_LIMITS.footerNote),
    surfaceTone: tone,
    isPublished: typeof merged.isPublished === 'boolean' ? merged.isPublished : true,
  };
}
