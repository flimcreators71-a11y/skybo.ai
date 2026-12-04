import { FormEvent, KeyboardEvent, RefObject, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  Copy,
  DownloadSimple,
  PaperPlaneRight,
  Stop,
  Trash,
} from '@phosphor-icons/react';
import { ChatMessage, SKYBO_MODES, SkyboModeId, STARTER_PROMPTS } from '../types/skybo';

interface SkyboChatStudioProps {
  mode: SkyboModeId;
  onModeChange: (mode: SkyboModeId) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

const STORAGE_MESSAGES_KEY = 'skybo_chat_messages_v1';

interface MessageBlockProps {
  text: string;
}

function FormattedMessage({ text }: MessageBlockProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const segments = text.split(/(```[\s\S]*?```)/g);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard write unavailable
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {segments.map((segment, index) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const lines = segment.slice(3, -3).split('\n');
          const firstLine = lines[0]?.trim() ?? '';
          const hasLang = /^[a-zA-Z0-9_+]+$/.test(firstLine);
          const langLabel = hasLang ? firstLine : 'Code';
          const codeBody = (hasLang ? lines.slice(1) : lines).join('\n').trim();

          return (
            <div
              key={index}
              className="bg-[#000000] border border-[#313131] rounded-lg overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-2 bg-[#181818] border-b border-[#272727]">
                <span className="caption-4 font-mono text-[#9B9B9B]">{langLabel}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeBody, index)}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[#B9B9B9] hover:text-white hover:bg-[#272727] caption-4 transition-colors duration-200 cursor-pointer"
                >
                  {copiedIndex === index ? (
                    <>
                      <Check size={14} weight="bold" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 overflow-x-auto font-mono text-xs leading-5 text-white">
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const cleanParagraph = segment.trim();
        if (!cleanParagraph) return null;

        return (
          <div key={index} className="body-6 text-white whitespace-pre-wrap break-words">
            {cleanParagraph}
          </div>
        );
      })}
    </div>
  );
}

export function SkyboChatStudio({ mode, onModeChange, inputRef }: SkyboChatStudioProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore invalid localStorage data
    }
    return [];
  });

  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeModeSpec = SKYBO_MODES.find((m) => m.id === mode) ?? SKYBO_MODES[1];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages));
    } catch {
      // Storage quota reached or disabled
    }
  }, [messages]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isStreaming]);

  const showNotice = (text: string) => {
    setStatusNotice(text);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const sendPrompt = async (promptText: string, overrideMode?: SkyboModeId) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setValidationError('Enter a question or prompt to start chatting.');
      inputRef.current?.focus();
      return;
    }

    if (isStreaming) return;

    const targetMode = overrideMode ?? mode;
    if (overrideMode && overrideMode !== mode) {
      onModeChange(overrideMode);
    }

    setValidationError(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      mode: targetMode,
      createdAt: Date.now(),
    };

    const aiMsgId = `a_${Date.now() + 1}`;
    const aiPlaceholder: ChatMessage = {
      id: aiMsgId,
      role: 'model',
      text: '',
      mode: targetMode,
      createdAt: Date.now() + 1,
    };

    const priorHistory = messages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-16)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setDraft('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: targetMode,
          message: trimmed,
          history: priorHistory,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage = 'Unable to reach Skybo right now. Please try again.';
        try {
          const data = (await response.json()) as { error?: string };
          if (data?.error) errorMessage = data.error;
        } catch {
          // Non-JSON error
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, text: errorMessage, isError: true } : m
          )
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response body is unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const line = rawEvent.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const payload = JSON.parse(jsonStr) as {
              type: 'chunk' | 'done' | 'error';
              text?: string;
              latencyMs?: number;
              message?: string;
            };

            if (payload.type === 'chunk' && payload.text) {
              accumulated += payload.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId ? { ...m, text: accumulated } : m
                )
              );
            } else if (payload.type === 'done') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? { ...m, latencyMs: payload.latencyMs }
                    : m
                )
              );
            } else if (payload.type === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        text: payload.message || 'Response interrupted. Please try again.',
                        isError: true,
                      }
                    : m
                )
              );
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId && !m.text
              ? { ...m, text: 'Generation stopped.', isError: false }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: 'Connection failed. Check your network and try again.',
                  isError: true,
                }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(draft);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(draft);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleClear = () => {
    if (isStreaming) abortRef.current?.abort();
    setMessages([]);
    setValidationError(null);
    showNotice('Chat cleared');
  };

  const handleExport = () => {
    if (messages.length === 0) return;
    const content = messages
      .map(
        (m) =>
          `${m.role === 'user' ? 'You' : `Skybo ${m.mode}`}\n${m.text}\n`
      )
      .join('\n---\n\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skybo-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('Transcript exported');
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRetryFromError = (errorIndex: number) => {
    const previousUser = [...messages]
      .slice(0, errorIndex)
      .reverse()
      .find((m) => m.role === 'user');
    if (!previousUser) return;

    setMessages((prev) => prev.filter((_, idx) => idx < errorIndex - 1));
    void sendPrompt(previousUser.text, previousUser.mode);
  };

  return (
    <div
      id="chat"
      className="w-full max-w-[880px] mx-auto bg-[#181818] border border-[#313131] rounded-2xl p-4 text-left scroll-mt-24"
    >
      {/* Top workspace bar: 3-mode selector + utility controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4">
        <div
          role="tablist"
          aria-label="Skybo intelligence modes"
          className="flex items-center gap-1 p-1 bg-[#1F1F1F] border border-[#313131] rounded-xl w-full sm:w-auto"
        >
          {SKYBO_MODES.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onModeChange(item.id)}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-lg button-xsm transition-colors duration-200 skybo-ease cursor-pointer ${
                  active
                    ? 'bg-white text-black'
                    : 'text-[#B9B9B9] hover:text-white hover:bg-[#272727]'
                }`}
              >
                {item.name} · {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          {statusNotice && (
            <span className="caption-4 text-[#B9B9B9] px-2">{statusNotice}</span>
          )}
          <button
            type="button"
            onClick={handleExport}
            disabled={messages.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-[#B9B9B9] button-xsm transition-colors duration-200 hover:text-white hover:bg-[#272727] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <DownloadSimple size={15} />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={messages.length === 0 && !isStreaming}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-[#B9B9B9] button-xsm transition-colors duration-200 hover:text-white hover:bg-[#272727] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash size={15} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Mode context strip */}
      <div className="flex flex-wrap items-center gap-2 pb-3 caption-4 text-[#9B9B9B]">
        <span className="text-white">{activeModeSpec.name}</span>
        <span aria-hidden="true">·</span>
        <span>{activeModeSpec.speedNote}</span>
        <span aria-hidden="true">·</span>
        <span>{activeModeSpec.bestFor}</span>
      </div>

      {/* Message thread container */}
      <div
        aria-live="polite"
        className="skybo-scroll h-[340px] md:h-[380px] overflow-y-auto bg-[#000000] border border-[#313131] rounded-xl p-4 flex flex-col gap-4"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col justify-between h-full gap-4">
            <div className="flex flex-col gap-2 max-w-[540px]">
              <p className="title-2 text-white">Start a free conversation</p>
              <p className="body-6 text-[#9B9B9B]">
                Choose a starter prompt below or type your own question. You can switch between Skybo 1.0, 2.0, and 3.0 at any moment.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTER_PROMPTS.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => void sendPrompt(starter.prompt, starter.mode)}
                  className="text-left p-3 rounded-lg bg-[#181818] border border-[#313131] transition-colors duration-200 skybo-ease hover:bg-[#1F1F1F] active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="title-4 text-white">{starter.label}</span>
                    <span className="caption-5 text-[#9B9B9B] shrink-0">
                      Skybo {starter.mode}
                    </span>
                  </div>
                  <p className="caption-5 text-[#9B9B9B] line-clamp-2">
                    {starter.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isEmptyStreaming = !isUser && !msg.text && !msg.isError;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 max-w-[90%] sm:max-w-[82%] ${
                    isUser ? 'self-end items-end' : 'self-start items-start w-full'
                  }`}
                >
                  <div className="flex items-center gap-2 caption-5 text-[#9B9B9B]">
                    <span>{isUser ? 'You' : `Skybo ${msg.mode}`}</span>
                    {msg.latencyMs !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {(msg.latencyMs / 1000).toFixed(1)}s
                        </span>
                      </>
                    )}
                  </div>

                  <div
                    className={`w-full rounded-lg p-3 border ${
                      isUser
                        ? 'bg-[#272727] border-[#313131] text-white'
                        : msg.isError
                          ? 'bg-[#131209] border-[#313131] text-white'
                          : 'bg-[#181818] border-[#313131] text-white'
                    }`}
                  >
                    {isEmptyStreaming ? (
                      <div className="flex flex-col gap-2 py-1" aria-label="Skybo is generating a response">
                        <div className="h-3 w-3/4 rounded bg-[#272727] animate-pulse" />
                        <div className="h-3 w-1/2 rounded bg-[#272727] animate-pulse" />
                      </div>
                    ) : (
                      <FormattedMessage text={msg.text} />
                    )}

                    {msg.isError && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRetryFromError(idx)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-black button-xsm cursor-pointer hover:opacity-90"
                        >
                          <ArrowCounterClockwise size={14} weight="bold" />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!isUser && !isEmptyStreaming && !msg.isError && (
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(msg)}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[#9B9B9B] hover:text-white caption-5 transition-colors duration-200 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check size={13} weight="bold" />
                          <span>Copied answer</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copy answer</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
            <div ref={threadEndRef} />
          </>
        )}
      </div>

      {/* Composer form */}
      <form onSubmit={handleSubmit} className="mt-3" noValidate>
        <div className="flex items-end gap-2 bg-[#000000] border border-[#313131] rounded-xl p-2 focus-within:border-white transition-colors duration-200">
          <label htmlFor="skybo-prompt-input" className="sr-only">
            Ask Skybo a question
          </label>
          <textarea
            id="skybo-prompt-input"
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (validationError) setValidationError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Ask Skybo ${mode} anything...`}
            className="flex-1 bg-transparent text-white placeholder-[#9B9B9B] px-2 py-2 body-6 resize-none focus:outline-none min-h-[40px] max-h-[140px]"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#272727] border border-[#313131] text-white button-sm transition-transform duration-200 active:scale-[0.98] cursor-pointer"
            >
              <Stop size={16} weight="fill" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-black button-sm transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <span>Send</span>
              <PaperPlaneRight size={16} weight="bold" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 px-1">
          {validationError ? (
            <p role="alert" className="caption-4 text-white">
              {validationError}
            </p>
          ) : (
            <p className="caption-5 text-[#9B9B9B]">
              Press Enter to send · Shift and Enter for a new line · Saved locally in this browser
            </p>
          )}
          <span className="caption-5 text-[#9B9B9B] tabular-nums">
            {draft.length}/12000
          </span>
        </div>
      </form>
    </div>
  );
}
