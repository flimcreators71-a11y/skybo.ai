import { FormEvent, KeyboardEvent, ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  Checks,
  Copy,
  DownloadSimple,
  GoogleLogo,
  PaperPlaneRight,
  Stop,
  Trash,
} from '@phosphor-icons/react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ChatMessage, ChatThemeId, SKYBO_MODES, SkyboModeId, STARTER_PROMPTS, WebSource } from '../types/skybo';
import { SiteConfig } from '../types/siteConfig';

interface SkyboChatStudioProps {
  mode: SkyboModeId;
  onModeChange: (mode: SkyboModeId) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  siteConfig: SiteConfig;
  chatTheme?: ChatThemeId;
}

const STORAGE_MESSAGES_KEY = 'skybo_chat_messages_v1';

interface MessageBlockProps {
  text: string;
  isLightBubble?: boolean;
}

function formatStudioTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderInlineFormatting(line: string, keyPrefix: string, isLightBubble = false): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong
          key={`${keyPrefix}-b-${idx}`}
          className={`font-semibold ${isLightBubble ? 'text-[#0B1526]' : 'text-white'}`}
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className={`px-1.5 py-0.5 rounded font-mono text-xs ${
            isLightBubble ? 'bg-[#E2EEF9] text-[#0B1526]' : 'bg-[#272727] text-white'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function FormattedMessage({ text, isLightBubble = false }: MessageBlockProps) {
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
          const hasLang = /^[a-zA-Z0-9_+#.-]+$/.test(firstLine);
          const langLabel = hasLang ? firstLine : 'Code';
          const codeBody = (hasLang ? lines.slice(1) : lines).join('\n').trim();

          return (
            <div
              key={index}
              className={`rounded-lg overflow-hidden border ${
                isLightBubble
                  ? 'bg-[#F4F8FD] border-[#CFE2F7]'
                  : 'bg-[#000000] border-[#313131]'
              }`}
            >
              <div
                className={`flex items-center justify-between px-3 py-2 border-b ${
                  isLightBubble
                    ? 'bg-[#E8F2FC] border-[#CFE2F7]'
                    : 'bg-[#181818] border-[#272727]'
                }`}
              >
                <span className={`caption-4 font-mono ${isLightBubble ? 'text-[#435B78]' : 'text-[#9B9B9B]'}`}>
                  {langLabel}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeBody, index)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md caption-4 transition-colors duration-200 cursor-pointer ${
                    isLightBubble
                      ? 'text-[#435B78] hover:text-[#0B1526] hover:bg-[#DCEAF9]'
                      : 'text-[#B9B9B9] hover:text-white hover:bg-[#272727]'
                  }`}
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
              <pre className={`p-3 overflow-x-auto font-mono text-xs leading-5 ${isLightBubble ? 'text-[#0B1526]' : 'text-white'}`}>
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const cleanParagraph = segment.trim();
        if (!cleanParagraph) return null;

        const lines = cleanParagraph.split('\n');
        return (
          <div key={index} className={`body-6 whitespace-pre-wrap break-words ${isLightBubble ? 'text-[#0B1526]' : 'text-white'}`}>
            {lines.map((line, lineIdx) => (
              <span key={lineIdx}>
                {renderInlineFormatting(line, `${index}-${lineIdx}`, isLightBubble)}
                {lineIdx < lines.length - 1 ? '\n' : null}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function SkyboChatStudio({
  mode,
  onModeChange,
  inputRef,
  siteConfig,
  chatTheme = 'sky-blue',
}: SkyboChatStudioProps) {
  const { user, authReady, ensureProfileSynced } = useFirebase();

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (m): m is ChatMessage =>
              Boolean(m) &&
              typeof m === 'object' &&
              typeof m.id === 'string' &&
              (m.role === 'user' || m.role === 'model') &&
              typeof m.text === 'string' &&
              (m.mode === '1.0' || m.mode === '2.0' || m.mode === '3.0')
          );
        }
      }
    } catch {
      // Ignore invalid localStorage data
    }
    return [];
  });

  const [draft, setDraft] = useState('');
  const [googleSearchMode, setGoogleSearchMode] = useState<'auto' | 'on'>('auto');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const threadContainerRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hasMountedRef = useRef(false);

  const resolvedModes = SKYBO_MODES.map((m) => {
    if (m.id === '1.0') return { ...m, name: siteConfig.mode1Title };
    if (m.id === '2.0') return { ...m, name: siteConfig.mode2Title };
    return { ...m, name: siteConfig.mode3Title };
  });

  const activeModeSpec = resolvedModes.find((m) => m.id === mode) ?? resolvedModes[1];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages));
    } catch {
      // Storage quota reached or disabled
    }
  }, [messages]);

  useEffect(() => {
    if (!authReady || !user) return;
    const messagesPath = `users/${user.uid}/messages`;
    const q = query(
      collection(db, 'users', user.uid, 'messages'),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (isStreaming) return;
        const cloudMessages: ChatMessage[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as {
            role?: 'user' | 'model';
            text?: string;
            mode?: SkyboModeId;
            createdAt?: { toMillis?: () => number };
          };
          if (
            (data.role === 'user' || data.role === 'model') &&
            typeof data.text === 'string' &&
            (data.mode === '1.0' || data.mode === '2.0' || data.mode === '3.0')
          ) {
            cloudMessages.push({
              id: docSnap.id,
              role: data.role,
              text: data.text,
              mode: data.mode,
              createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            });
          }
        });

        cloudMessages.sort((a, b) => a.createdAt - b.createdAt);
        if (cloudMessages.length > 0) {
          setMessages(cloudMessages);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, messagesPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, user, isStreaming]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const container = threadContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft, inputRef]);

  const showNotice = (text: string) => {
    setStatusNotice(text);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const persistMessageToCloud = async (msg: ChatMessage) => {
    if (!user || !user.emailVerified) return;
    const cleanedText = msg.text.trim().slice(0, 16000);
    if (!cleanedText) return;
    const msgId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `m_${Date.now()}`;
    const docPath = `users/${user.uid}/messages/${msgId}`;
    try {
      await ensureProfileSynced(user);
      await setDoc(doc(db, 'users', user.uid, 'messages', msgId), {
        ownerId: user.uid,
        role: msg.role,
        text: cleanedText,
        mode: msg.mode,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  };

  const sendPrompt = async (
    promptText: string,
    overrideMode?: SkyboModeId,
    baseMessages?: ChatMessage[]
  ) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setValidationError('Enter a question or prompt to start chatting.');
      inputRef.current?.focus();
      return;
    }

    const lowerCmd = trimmed.toLowerCase();
    if (lowerCmd === '/clear') {
      setDraft('');
      await handleClear();
      return;
    }
    if (lowerCmd === '/1' || lowerCmd === '/1.0' || lowerCmd === '/fast') {
      onModeChange('1.0');
      setDraft('');
      showNotice(`Switched to ${siteConfig.mode1Title}`);
      return;
    }
    if (lowerCmd === '/2' || lowerCmd === '/2.0' || lowerCmd === '/balanced') {
      onModeChange('2.0');
      setDraft('');
      showNotice(`Switched to ${siteConfig.mode2Title}`);
      return;
    }
    if (lowerCmd === '/3' || lowerCmd === '/3.0' || lowerCmd === '/deep') {
      onModeChange('3.0');
      setDraft('');
      showNotice(`Switched to ${siteConfig.mode3Title}`);
      return;
    }

    if (isStreaming) return;

    const targetMode = overrideMode ?? mode;
    if (overrideMode && overrideMode !== mode) {
      onModeChange(overrideMode);
    }

    setValidationError(null);

    const sourceMessages = baseMessages ?? messages;
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u_${now}`,
      role: 'user',
      text: trimmed,
      mode: targetMode,
      createdAt: now,
    };

    const aiMsgId = `a_${now + 1}`;
    const aiPlaceholder: ChatMessage = {
      id: aiMsgId,
      role: 'model',
      text: '',
      mode: targetMode,
      createdAt: now + 1,
    };

    const priorHistory = sourceMessages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-16)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages([...sourceMessages, userMsg, aiPlaceholder]);
    setDraft('');
    setIsStreaming(true);

    void persistMessageToCloud(userMsg);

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
          useWebSearch: googleSearchMode === 'on' ? true : 'auto',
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
      let receivedTerminalEvent = false;

      const handleEventBlock = (rawEvent: string) => {
        const dataLines = rawEvent
          .split(/\r?\n/)
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim());
        const jsonStr = dataLines.join('\n');
        if (!jsonStr) return;

        try {
          const payload = JSON.parse(jsonStr) as {
            type: 'chunk' | 'done' | 'error';
            text?: string;
            latencyMs?: number;
            ttftMs?: number;
            sources?: WebSource[];
            usedGoogleSearch?: boolean;
            searchFallback?: boolean;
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
            receivedTerminalEvent = true;
            const completedAiMsg: ChatMessage = {
              id: aiMsgId,
              role: 'model',
              text: accumulated,
              mode: targetMode,
              createdAt: now + 1,
              latencyMs: payload.latencyMs,
              ttftMs: payload.ttftMs,
              sources: payload.sources,
              usedGoogleSearch: payload.usedGoogleSearch,
              searchFallback: payload.searchFallback,
            };
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? completedAiMsg : m))
            );
            void persistMessageToCloud(completedAiMsg);
          } else if (payload.type === 'error') {
            receivedTerminalEvent = true;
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
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          handleEventBlock(rawEvent);
        }
      }

      if (buffer.trim()) {
        handleEventBlock(buffer);
      }

      if (!receivedTerminalEvent && !accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: 'No response was received from the server. Please retry.',
                  isError: true,
                }
              : m
          )
        );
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

  const handleClear = async () => {
    if (isStreaming) abortRef.current?.abort();
    const toDelete = [...messages];
    setMessages([]);
    setValidationError(null);
    showNotice('Chat cleared');

    if (user && toDelete.length > 0) {
      for (const m of toDelete) {
        const msgId = m.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
        if (!msgId) continue;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'messages', msgId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/messages/${msgId}`);
        }
      }
    }
  };

  const handleExport = () => {
    if (messages.length === 0) return;
    const content = messages
      .map(
        (m) =>
          `${m.role === 'user' ? 'You' : `${siteConfig.brandName} ${m.mode}`}\n${m.text}\n`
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
    let userIndex = -1;
    for (let i = errorIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        userIndex = i;
        break;
      }
    }
    if (userIndex === -1) return;

    const retryTarget = messages[userIndex];
    const trimmedBase = messages.slice(0, userIndex);
    void sendPrompt(retryTarget.text, retryTarget.mode, trimmedBase);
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
          {resolvedModes.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onModeChange(item.id)}
                className={`flex-1 sm:flex-initial px-2 sm:px-3 py-2 rounded-lg button-xsm transition-colors duration-200 skybo-ease cursor-pointer ${
                  active
                    ? 'bg-white text-black'
                    : 'text-[#B9B9B9] hover:text-white hover:bg-[#272727]'
                }`}
              >
                <span>{item.name}</span>
                <span className="hidden sm:inline"> · {item.label}</span>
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
            onClick={() => void handleClear()}
            disabled={messages.length === 0 && !isStreaming}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-[#B9B9B9] button-xsm transition-colors duration-200 hover:text-white hover:bg-[#272727] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash size={15} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Mode context strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 caption-4 text-[#9B9B9B]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-white">{activeModeSpec.name}</span>
          <span aria-hidden="true">·</span>
          <span>{activeModeSpec.speedNote}</span>
          <span aria-hidden="true">·</span>
          <span>{activeModeSpec.bestFor}</span>
        </div>
        {user ? (
          <span className="text-[#B9B9B9]">Connected to Google + Firebase</span>
        ) : (
          <span className="text-[#9B9B9B]">Google AI connected</span>
        )}
      </div>

      {/* Message thread container */}
      <div
        className={`relative rounded-xl border border-[#313131] overflow-hidden ${
          chatTheme === 'ocean'
            ? 'bg-[radial-gradient(circle_at_22%_18%,#1d4ed8_0%,#0f2966_48%,#060d1f_100%)]'
            : chatTheme === 'sky-blue'
              ? 'bg-[radial-gradient(circle_at_68%_38%,#f0f9ff_0%,#7dd3fc_26%,#2563eb_72%,#061838_100%)]'
              : 'bg-[#000000]'
        }`}
      >
        <div
          ref={threadContainerRef}
          aria-live="polite"
          className="relative z-10 skybo-scroll h-[340px] md:h-[380px] overflow-y-auto p-4 flex flex-col gap-3.5"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col justify-between h-full gap-4">
              <div
                className={`flex flex-col gap-2 max-w-[540px] p-3.5 rounded-2xl border ${
                  chatTheme === 'sky-blue'
                    ? 'bg-white/90 backdrop-blur-md border-white/80 text-[#0B1526]'
                    : chatTheme === 'ocean'
                      ? 'bg-[#0B1730]/82 backdrop-blur-md border-white/15 text-white'
                      : 'border-transparent p-0'
                }`}
              >
                <p className="title-2">Ask any question</p>
                <p
                  className={`body-6 ${
                    chatTheme === 'sky-blue'
                      ? 'text-[#4B6380]'
                      : chatTheme === 'ocean'
                        ? 'text-blue-200'
                        : 'text-[#9B9B9B]'
                  }`}
                >
                  Choose a starter prompt below or type your own question. Switch between Skybo 1.0, 2.0, and 3.0 anytime, with Google Search ready for live answers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => void sendPrompt(starter.prompt, starter.mode)}
                    className={`text-left p-3 rounded-xl border transition-colors duration-200 skybo-ease active:scale-[0.99] cursor-pointer ${
                      chatTheme === 'sky-blue'
                        ? 'bg-white/92 backdrop-blur-md border-white/80 text-[#0B1526] hover:bg-white'
                        : chatTheme === 'ocean'
                          ? 'bg-[#0B1730]/85 backdrop-blur-md border-white/15 text-white hover:bg-[#112247]'
                          : 'bg-[#181818] border-[#313131] text-white hover:bg-[#1F1F1F]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="title-4">{starter.label}</span>
                      <span
                        className={`caption-5 shrink-0 ${
                          chatTheme === 'sky-blue'
                            ? 'text-[#0284C7] font-medium'
                            : chatTheme === 'ocean'
                              ? 'text-blue-200'
                              : 'text-[#9B9B9B]'
                        }`}
                      >
                        Skybo {starter.mode}
                      </span>
                    </div>
                    <p
                      className={`caption-5 line-clamp-2 ${
                        chatTheme === 'sky-blue'
                          ? 'text-[#4B6380]'
                          : chatTheme === 'ocean'
                            ? 'text-blue-100/80'
                            : 'text-[#9B9B9B]'
                      }`}
                    >
                      {starter.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isEmptyStreaming = !isUser && !msg.text && !msg.isError;
              const isSkyBlue = chatTheme === 'sky-blue';
              const isOcean = chatTheme === 'ocean';
              const timeLabel = formatStudioTime(msg.createdAt);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 max-w-[90%] sm:max-w-[82%] ${
                    isUser ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  <div
                    className={`px-3.5 py-2.5 border ${
                      isUser
                        ? isSkyBlue
                          ? 'bg-[#E2F0FF]/95 backdrop-blur-sm border-white/80 text-[#0B1526] rounded-[18px] rounded-br-[6px] shadow-sm'
                          : isOcean
                            ? 'bg-[#1D4ED8]/92 border-blue-300/25 text-white rounded-[18px] rounded-br-[6px]'
                            : 'bg-[#272727] border-[#313131] text-white rounded-lg'
                        : isSkyBlue
                          ? 'bg-white/95 backdrop-blur-sm border-white/85 text-[#0B1526] rounded-[18px] rounded-bl-[6px] shadow-sm'
                          : isOcean
                            ? 'bg-[#0B1730]/92 border-white/15 text-white rounded-[18px] rounded-bl-[6px]'
                            : msg.isError
                              ? 'bg-[#131209] border-[#313131] text-white rounded-lg'
                              : 'bg-[#181818] border-[#313131] text-white rounded-lg'
                    }`}
                  >
                    {!isUser && (msg.usedGoogleSearch || msg.latencyMs !== undefined) && (
                      <div
                        className={`flex items-center gap-2 caption-5 mb-1 ${
                          isSkyBlue ? 'text-[#526A85]' : isOcean ? 'text-blue-200' : 'text-[#9B9B9B]'
                        }`}
                      >
                        <span>{siteConfig.brandName} {msg.mode}</span>
                        {msg.usedGoogleSearch && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Google Search</span>
                          </>
                        )}
                        {msg.latencyMs !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {(msg.latencyMs / 1000).toFixed(1)}s
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    {isEmptyStreaming ? (
                      <div className="flex flex-col gap-2 py-1 min-w-[120px]" aria-label="Skybo is generating a response">
                        <div className={`h-3 w-36 rounded animate-pulse ${isSkyBlue ? 'bg-[#D7E8FB]' : 'bg-[#272727]'}`} />
                        <div className={`h-3 w-24 rounded animate-pulse ${isSkyBlue ? 'bg-[#E5F1FD]' : 'bg-[#272727]'}`} />
                      </div>
                    ) : (
                      <FormattedMessage text={msg.text} isLightBubble={isSkyBlue} />
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className={`mt-2.5 pt-2 border-t flex flex-wrap gap-2 ${isSkyBlue ? 'border-[#DCEAF9]' : 'border-[#272727]'}`}>
                        <span className={`caption-5 ${isSkyBlue ? 'text-[#526A85]' : 'text-[#9B9B9B]'}`}>Sources:</span>
                        {msg.sources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`caption-5 underline underline-offset-2 hover:opacity-80 ${
                              isSkyBlue ? 'text-[#0284C7]' : 'text-white'
                            }`}
                          >
                            {src.title}
                          </a>
                        ))}
                      </div>
                    )}

                    {msg.searchFallback && (
                      <p className={`mt-2 caption-5 ${isSkyBlue ? 'text-[#526A85]' : 'text-[#9B9B9B]'}`}>
                        Answered from model knowledge because live web search quota was reached.
                      </p>
                    )}

                    {msg.isError && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRetryFromError(idx)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md button-xsm cursor-pointer hover:opacity-90 ${
                            isSkyBlue ? 'bg-[#0284C7] text-white' : 'bg-white text-black'
                          }`}
                        >
                          <ArrowCounterClockwise size={14} weight="bold" />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}

                    {!isEmptyStreaming && (
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[11px] tabular-nums select-none ${
                          isSkyBlue
                            ? isUser
                              ? 'text-[#526C8C]'
                              : 'text-[#64748B]'
                            : isOcean
                              ? 'text-blue-200/80'
                              : 'text-[#9B9B9B]'
                        }`}
                      >
                        <span>{timeLabel}</span>
                        {isUser && (
                          <Checks
                            size={15}
                            weight="bold"
                            aria-label="Sent"
                            className={isSkyBlue ? 'text-[#0284C7]' : isOcean ? 'text-sky-300' : 'text-white'}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {!isUser && !isEmptyStreaming && !msg.isError && (
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(msg)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg caption-5 transition-colors duration-200 cursor-pointer ${
                        isSkyBlue
                          ? 'bg-white/85 text-[#334E6E] hover:bg-white'
                          : 'text-[#9B9B9B] hover:text-white'
                      }`}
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
            })
          )}
        </div>
      </div>

      {/* Composer form */}
      <form onSubmit={handleSubmit} className="mt-3" noValidate>
        <div className="flex items-end gap-2 bg-[#000000] border border-[#313131] rounded-xl p-2 focus-within:border-white transition-colors duration-200">
          <button
            type="button"
            aria-pressed={googleSearchMode === 'on'}
            onClick={() => setGoogleSearchMode((prev) => (prev === 'auto' ? 'on' : 'auto'))}
            title={
              googleSearchMode === 'on'
                ? 'Google Search is forced on for every prompt'
                : 'Google Search auto connects for live and web questions (click to force on)'
            }
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg button-xsm border transition-colors duration-200 cursor-pointer shrink-0 ${
              googleSearchMode === 'on'
                ? 'bg-white text-black border-white'
                : 'bg-[#181818] text-[#B9B9B9] border-[#313131] hover:text-white'
            }`}
          >
            <GoogleLogo size={15} weight="bold" />
            <span>{googleSearchMode === 'on' ? 'Google On' : 'Google'}</span>
          </button>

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
            placeholder={`Ask ${siteConfig.brandName} ${mode} any question...`}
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
              Enter to send · Google Search connects automatically or click Google to force on · Type /1, /2, /3, or /clear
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
