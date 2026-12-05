import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  CloudArrowUp,
  Copy,
  Globe,
  GoogleLogo,
  X,
} from '@phosphor-icons/react';
import {
  DEFAULT_SITE_CONFIG,
  SITE_FIELD_LIMITS,
  SiteConfig,
  SurfaceTone,
} from '../types/siteConfig';

interface WebsiteEditorDrawerProps {
  open: boolean;
  onClose: () => void;
  config: SiteConfig;
  onChange: (next: SiteConfig) => void;
  onSaveToCloud: () => Promise<void>;
  onResetDefaults: () => void;
  isSignedIn: boolean;
  onSignInGoogle: () => Promise<void>;
  isSaving: boolean;
  saveFeedback: string | null;
  saveError: string | null;
  shareUrl: string | null;
}

const SURFACE_TONES: { id: SurfaceTone; label: string; swatch: string }[] = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#000000' },
  { id: 'graphite', label: 'Graphite', swatch: '#181818' },
  { id: 'warm', label: 'Warm Dark', swatch: '#131209' },
];

export function WebsiteEditorDrawer({
  open,
  onClose,
  config,
  onChange,
  onSaveToCloud,
  onResetDefaults,
  isSignedIn,
  onSignInGoogle,
  isSaving,
  saveFeedback,
  saveError,
  shareUrl,
}: WebsiteEditorDrawerProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    onChange({
      ...config,
      [key]: value,
    });
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="website-editor-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#000000]/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] h-full bg-[#181818] border border-[#313131] flex flex-col overflow-hidden text-left"
      >
        <div className="flex items-center justify-between gap-4 p-6 border-b border-[#272727]">
          <div>
            <h2 id="website-editor-title" className="heading-5 text-white">
              Edit website
            </h2>
            <p className="caption-2 text-[#9B9B9B] mt-1">
              Changes appear live on the page as you type.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close website editor"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-white hover:bg-[#272727] cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <div className="skybo-scroll flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Cloud save & share status */}
          <div className="bg-[#1F1F1F] border border-[#313131] rounded-xl p-4 flex flex-col gap-3">
            {isSignedIn ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe size={16} className="text-white" />
                    <span className="title-4 text-white">Public share link</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.isPublished}
                    onClick={() => updateField('isPublished', !config.isPublished)}
                    className={`px-3 py-1 rounded-lg caption-4 border transition-colors duration-200 cursor-pointer ${
                      config.isPublished
                        ? 'bg-white text-black border-white'
                        : 'bg-[#181818] text-[#B9B9B9] border-[#313131]'
                    }`}
                  >
                    {config.isPublished ? 'Public' : 'Private'}
                  </button>
                </div>

                {config.isPublished && shareUrl && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      aria-label="Shareable website URL"
                      className="flex-1 px-2 py-1.5 rounded-lg bg-[#000000] border border-[#313131] caption-5 text-[#B9B9B9] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyShareUrl()}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#272727] border border-[#313131] text-white caption-4 hover:bg-[#313131] cursor-pointer"
                    >
                      {copiedLink ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                      <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void onSaveToCloud()}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white text-black button-sm transition-transform duration-200 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  <CloudArrowUp size={16} weight="bold" />
                  <span>{isSaving ? 'Saving changes...' : 'Save to Google cloud'}</span>
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="body-6 text-[#B9B9B9]">
                  Anyone can edit this page locally right now. Connect with Google to save your edits in the cloud and share a public link.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white text-black button-sm transition-transform duration-200 hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
                >
                  <GoogleLogo size={16} weight="bold" />
                  <span>Connect with Google</span>
                </button>
              </div>
            )}

            {saveFeedback && (
              <p className="caption-4 text-white">{saveFeedback}</p>
            )}
            {saveError && (
              <p role="alert" className="caption-4 text-white">{saveError}</p>
            )}
          </div>

          {/* Surface theme */}
          <div className="flex flex-col gap-2">
            <span className="title-4 text-white">Canvas surface</span>
            <div className="grid grid-cols-3 gap-2">
              {SURFACE_TONES.map((tone) => {
                const active = config.surfaceTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => updateField('surfaceTone', tone.id)}
                    className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border caption-4 transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'bg-white text-black border-white'
                        : 'bg-[#1F1F1F] text-[#B9B9B9] border-[#313131] hover:text-white'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-[#313131]"
                      style={{ backgroundColor: tone.swatch }}
                    />
                    <span>{tone.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand & Hero */}
          <div className="flex flex-col gap-4">
            <h3 className="title-3 text-white">Brand and Hero</h3>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Brand name</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.brandName}
                value={config.brandName}
                onChange={(e) => updateField('brandName', e.target.value)}
                placeholder={DEFAULT_SITE_CONFIG.brandName}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Top kicker text</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.heroKicker}
                value={config.heroKicker}
                onChange={(e) => updateField('heroKicker', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Headline line one</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.heroHeadlineLine1}
                value={config.heroHeadlineLine1}
                onChange={(e) => updateField('heroHeadlineLine1', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Headline line two</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.heroHeadlineLine2}
                value={config.heroHeadlineLine2}
                onChange={(e) => updateField('heroHeadlineLine2', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Subheadline</span>
              <textarea
                rows={3}
                maxLength={SITE_FIELD_LIMITS.heroSubheadline}
                value={config.heroSubheadline}
                onChange={(e) => updateField('heroSubheadline', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Primary button label</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.heroCtaLabel}
                value={config.heroCtaLabel}
                onChange={(e) => updateField('heroCtaLabel', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>
          </div>

          {/* Tagline & Modes */}
          <div className="flex flex-col gap-4">
            <h3 className="title-3 text-white">Tagline and Modes</h3>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Scroll reveal tagline</span>
              <textarea
                rows={2}
                maxLength={SITE_FIELD_LIMITS.taglineText}
                value={config.taglineText}
                onChange={(e) => updateField('taglineText', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 1.0 title</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.mode1Title}
                value={config.mode1Title}
                onChange={(e) => updateField('mode1Title', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 1.0 description</span>
              <textarea
                rows={2}
                maxLength={SITE_FIELD_LIMITS.mode1Desc}
                value={config.mode1Desc}
                onChange={(e) => updateField('mode1Desc', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 2.0 title</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.mode2Title}
                value={config.mode2Title}
                onChange={(e) => updateField('mode2Title', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 2.0 description</span>
              <textarea
                rows={2}
                maxLength={SITE_FIELD_LIMITS.mode2Desc}
                value={config.mode2Desc}
                onChange={(e) => updateField('mode2Desc', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 3.0 title</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.mode3Title}
                value={config.mode3Title}
                onChange={(e) => updateField('mode3Title', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Mode 3.0 description</span>
              <textarea
                rows={2}
                maxLength={SITE_FIELD_LIMITS.mode3Desc}
                value={config.mode3Desc}
                onChange={(e) => updateField('mode3Desc', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[#9B9B9B]">Footer tagline</span>
              <input
                type="text"
                maxLength={SITE_FIELD_LIMITS.footerNote}
                value={config.footerNote}
                onChange={(e) => updateField('footerNote', e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white body-6 focus:outline-none focus:border-white"
              />
            </label>
          </div>
        </div>

        <div className="p-6 border-t border-[#272727] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-[#B9B9B9] button-sm hover:text-white hover:bg-[#272727] cursor-pointer"
          >
            <ArrowCounterClockwise size={15} />
            <span>Reset defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white text-black button-sm hover:opacity-90 cursor-pointer"
          >
            Done editing
          </button>
        </div>
      </aside>
    </div>
  );
}
