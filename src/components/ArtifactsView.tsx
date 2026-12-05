import { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Globe,
  MagnifyingGlass,
  PencilSimple,
  SquaresFour,
  Trash,
  X,
} from '@phosphor-icons/react';
import { SkyboArtifact } from '../types/skybo';

interface ArtifactsViewProps {
  artifacts: SkyboArtifact[];
  siteBrandName: string;
  onDeleteArtifact: (id: string) => void;
  onOpenWebsitePreview: () => void;
  onOpenWebsiteEditor: () => void;
  onTriggerHaptic: () => void;
}

export function ArtifactsView({
  artifacts,
  siteBrandName,
  onDeleteArtifact,
  onOpenWebsitePreview,
  onOpenWebsiteEditor,
  onTriggerHaptic,
}: ArtifactsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArtifact, setSelectedArtifact] = useState<SkyboArtifact | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = artifacts.filter((a) =>
    a.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const handleCopy = async (artifact: SkyboArtifact) => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopiedId(artifact.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-[920px] mx-auto px-4 md:px-6 pt-4 pb-10 overflow-y-auto skybo-scroll">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="heading-3 text-[var(--skybo-text)]">Artifacts</h1>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] w-full sm:w-64">
          <MagnifyingGlass size={16} className="text-[var(--skybo-muted)] shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search artifacts"
            aria-label="Search artifacts"
            className="w-full bg-transparent body-6 text-[var(--skybo-text)] placeholder-[var(--skybo-muted)] focus:outline-none"
          />
        </div>
      </div>

      {/* Featured Interactive Website Artifact (always editable & shareable) */}
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[var(--skybo-card)] border border-[var(--skybo-border)] flex items-center justify-center shrink-0">
            <Globe size={20} className="text-[var(--skybo-text)]" />
          </div>
          <div className="min-w-0">
            <h2 className="title-3 text-[var(--skybo-text)] truncate">
              {siteBrandName} Live Website
            </h2>
            <p className="caption-4 text-[var(--skybo-muted)]">
              Anyone can edit · Public link ready
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onTriggerHaptic();
              onOpenWebsitePreview();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--skybo-card)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm hover:bg-[var(--skybo-elevated)] cursor-pointer"
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onTriggerHaptic();
              onOpenWebsiteEditor();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm hover:opacity-90 cursor-pointer"
          >
            <PencilSimple size={14} weight="bold" />
            <span>Edit website</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-8 text-center">
          <SquaresFour size={28} className="text-[var(--skybo-muted)] mx-auto mb-3" />
          <p className="body-6 text-[var(--skybo-muted)]">
            Save any code or HTML block from a Skybo reply by clicking Artifact to store and preview it here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((artifact) => (
            <div
              key={artifact.id}
              className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 flex items-center justify-between gap-4 hover:bg-[var(--skybo-card)] transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  onTriggerHaptic();
                  setSelectedArtifact(artifact);
                }}
                className="flex-1 flex items-center gap-3.5 text-left min-w-0 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] flex items-center justify-center shrink-0">
                  <SquaresFour size={20} className="text-[var(--skybo-muted)]" />
                </div>
                <div className="min-w-0">
                  <p className="title-3 text-[var(--skybo-text)] truncate">{artifact.title}</p>
                  <p className="caption-4 text-[var(--skybo-muted)]">
                    Only you · {artifact.kind.toUpperCase()} · {new Date(artifact.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </button>

              <button
                type="button"
                aria-label={`Delete ${artifact.title}`}
                onClick={() => onDeleteArtifact(artifact.id)}
                className="p-2 rounded-lg text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer shrink-0"
              >
                <Trash size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Artifact preview & code modal */}
      {selectedArtifact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedArtifact.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={() => setSelectedArtifact(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[780px] max-h-[85vh] bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--skybo-border)]">
              <div>
                <h2 className="title-2 text-[var(--skybo-text)]">{selectedArtifact.title}</h2>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  {selectedArtifact.kind === 'html' ? 'Live HTML preview' : 'Saved snippet'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(selectedArtifact)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--skybo-card)] text-[var(--skybo-text)] caption-4 cursor-pointer"
                >
                  {copiedId === selectedArtifact.id ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === selectedArtifact.id ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Close artifact preview"
                  onClick={() => setSelectedArtifact(null)}
                  className="p-2 rounded-lg text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-[var(--skybo-bg)]">
              {selectedArtifact.kind === 'html' ? (
                <iframe
                  title={selectedArtifact.title}
                  sandbox="allow-scripts"
                  srcDoc={selectedArtifact.content}
                  className="w-full h-[460px] rounded-xl border border-[var(--skybo-border)] bg-white"
                />
              ) : (
                <pre className="p-4 rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] font-mono text-xs text-[var(--skybo-text)] overflow-x-auto">
                  <code>{selectedArtifact.content}</code>
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
