import { useState } from 'react';
import { ArrowLeft, ArrowUp, Check, Code, Copy } from '@phosphor-icons/react';
import { ChatMessage } from '../types/skybo';

interface CodeViewProps {
  messages: ChatMessage[];
  onStartCodingPrompt: (prompt: string) => void;
  onReturnToChat: () => void;
  onTriggerHaptic: () => void;
}

const CODE_TEMPLATES = [
  {
    title: 'Build a responsive landing page',
    prompt: 'Write a complete single-file HTML and Tailwind CSS responsive hero + feature grid component.',
  },
  {
    title: 'Debug a TypeScript function',
    prompt: 'Show common async race condition bugs in React useEffect and the clean cancellation pattern.',
  },
  {
    title: 'Design an Express API route',
    prompt: 'Write a clean Express POST route with input validation, error handling, and JSON responses.',
  },
];

export function CodeView({
  messages,
  onStartCodingPrompt,
  onReturnToChat,
  onTriggerHaptic,
}: CodeViewProps) {
  const [customPrompt, setCustomPrompt] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const codeResponses = messages
    .filter((m) => m.role === 'model' && m.text.includes('```'))
    .slice(-6)
    .reverse();

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-[920px] mx-auto px-4 md:px-6 pt-4 pb-8 overflow-y-auto skybo-scroll">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2.5">
          <Code size={24} className="text-[var(--skybo-text)]" />
          <h1 className="heading-3 text-[var(--skybo-text)]">Code</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            onTriggerHaptic();
            onReturnToChat();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm hover:bg-[var(--skybo-card)] cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Return to chat</span>
        </button>
      </div>

      {/* Interactive code prompt card matching video style */}
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 mb-6">
        <h2 className="title-2 text-[var(--skybo-text)] mb-1">
          Skybo 3.0 coding workspace
        </h2>
        <p className="body-6 text-[var(--skybo-muted)] mb-4">
          Free coding partner connected with Google Search. Ask for bug fixes, full components, APIs, or refactors.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!customPrompt.trim()) return;
            onTriggerHaptic();
            onStartCodingPrompt(customPrompt.trim());
            setCustomPrompt('');
          }}
          className="flex items-center gap-2 bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-xl p-2"
        >
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Describe what to code, debug, or explain..."
            className="flex-1 bg-transparent px-2 py-1.5 text-[var(--skybo-text)] placeholder-[var(--skybo-muted)] body-6 focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm flex items-center gap-1.5 cursor-pointer"
          >
            <span>Run in Skybo 3.0</span>
            <ArrowUp size={14} weight="bold" />
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          {CODE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.title}
              type="button"
              onClick={() => {
                onTriggerHaptic();
                onStartCodingPrompt(tpl.prompt);
              }}
              className="p-3 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-left hover:bg-[var(--skybo-card)] transition-colors cursor-pointer"
            >
              <p className="caption-3 text-[var(--skybo-text)] mb-1">{tpl.title}</p>
              <p className="caption-5 text-[var(--skybo-muted)] line-clamp-2">{tpl.prompt}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent code outputs */}
      <h2 className="title-3 text-[var(--skybo-text)] mb-3">Recent code replies</h2>
      {codeResponses.length === 0 ? (
        <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-6 text-center">
          <p className="body-6 text-[var(--skybo-muted)]">
            Code snippets returned in your Skybo chats will appear here for quick copying.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {codeResponses.map((msg) => {
            const match = /```[^\n]*\n([\s\S]*?)```/.exec(msg.text);
            const snippet = match?.[1]?.trim() || msg.text;
            return (
              <div
                key={msg.id}
                className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--skybo-border)]">
                  <span className="caption-4 text-[var(--skybo-muted)]">
                    Skybo {msg.mode} · {new Date(msg.createdAt).toLocaleTimeString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(msg.id, snippet)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--skybo-card)] text-[var(--skybo-text)] caption-4 cursor-pointer"
                  >
                    {copiedId === msg.id ? <Check size={13} weight="bold" /> : <Copy size={13} />}
                    <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto font-mono text-xs text-[var(--skybo-text)] max-h-[260px]">
                  <code>{snippet}</code>
                </pre>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
