import {
  ChangeEvent,
  FormEvent,
  KeyboardEvent,
  ReactNode,
  RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ArrowCounterClockwise,
  ArrowUp,
  CaretDown,
  Check,
  Checks,
  Copy,
  DownloadSimple,
  FileText,
  GoogleLogo,
  Microphone,
  MicrophoneSlash,
  Palette,
  PencilSimple,
  Plus,
  SpeakerHigh,
  SpeakerSlash,
  SquaresFour,
  Stop,
  Trash,
} from '@phosphor-icons/react';
import { User } from 'firebase/auth';
import {
  ChatMessage,
  ChatThemeId,
  SKYBO_MODES,
  SkyboArtifact,
  SkyboModeId,
  SkyboProject,
  SkyboSettings,
  STARTER_PROMPTS,
} from '../types/skybo';
import { SiteConfig } from '../types/siteConfig';
import { SkyboLogo } from './SkyboLogo';

const CHAT_THEME_OPTIONS: { id: ChatThemeId; label: string; swatch: string }[] = [
  { id: 'sky-blue', label: 'Sky Blue', swatch: 'linear-gradient(135deg, #dbeafe 0%, #38bdf8 48%, #0c4a6e 100%)' },
  { id: 'ocean', label: 'Ocean Navy', swatch: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)' },
  { id: 'minimal', label: 'Minimal', swatch: 'linear-gradient(135deg, #272725 0%, #111110 100%)' },
];

interface ChatWorkspaceProps {
  mode: SkyboModeId;
  onModeChange: (mode: SkyboModeId) => void;
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
  onPersistMessage: (msg: ChatMessage) => Promise<void>;
  onClearMessages: () => Promise<void>;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  siteConfig: SiteConfig;
  settings: SkyboSettings;
  onUpdateChatTheme: (theme: ChatThemeId) => void;
  user: User | null;
  activeProject: SkyboProject | null;
  onClearProject: () => void;
  onSaveArtifact: (artifact: Omit<SkyboArtifact, 'id' | 'updatedAt'>) => void;
  onOpenWebsiteEditor: () => void;
  onTriggerHaptic: () => void;
  speakText: (text: string) => boolean;
  stopSpeaking: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderInlineFormatting(
  line: string,
  keyPrefix: string,
  bubbleTone: 'light-sky' | 'dark-ocean' | 'system'
): ReactNode[] {
  const strongClass =
    bubbleTone === 'light-sky'
      ? 'font-semibold text-[#0B1526]'
      : bubbleTone === 'dark-ocean'
        ? 'font-semibold text-white'
        : 'font-semibold text-[var(--skybo-text)]';
  const codeClass =
    bubbleTone === 'light-sky'
      ? 'px-1.5 py-0.5 rounded bg-[#E2EEF9] font-mono text-xs text-[#0B1526]'
      : bubbleTone === 'dark-ocean'
        ? 'px-1.5 py-0.5 rounded bg-white/15 font-mono text-xs text-white'
        : 'px-1.5 py-0.5 rounded bg-[var(--skybo-card)] font-mono text-xs text-[var(--skybo-text)]';

  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className={strongClass}>
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={`${keyPrefix}-c-${idx}`} className={codeClass}>
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function FormattedMessage({
  text,
  responseFontClass,
  enableArtifacts,
  onSaveArtifact,
  bubbleTone,
}: {
  text: string;
  responseFontClass: string;
  enableArtifacts: boolean;
  onSaveArtifact: (artifact: Omit<SkyboArtifact, 'id' | 'updatedAt'>) => void;
  bubbleTone: 'light-sky' | 'dark-ocean' | 'system';
}) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [savedArtifactIdx, setSavedArtifactIdx] = useState<number | null>(null);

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

  const proseTextClass =
    bubbleTone === 'light-sky'
      ? 'text-[#0B1526]'
      : bubbleTone === 'dark-ocean'
        ? 'text-white'
        : 'text-[var(--skybo-text)]';

  const codeWrapClass =
    bubbleTone === 'light-sky'
      ? 'bg-[#F4F8FD] border border-[#CFE2F7] rounded-xl overflow-hidden'
      : bubbleTone === 'dark-ocean'
        ? 'bg-[#091224] border border-white/15 rounded-xl overflow-hidden'
        : 'bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-xl overflow-hidden';

  const codeHeaderClass =
    bubbleTone === 'light-sky'
      ? 'flex items-center justify-between gap-2 px-3 py-2 bg-[#E8F2FC] border-b border-[#CFE2F7]'
      : bubbleTone === 'dark-ocean'
        ? 'flex items-center justify-between gap-2 px-3 py-2 bg-[#0E1B33] border-b border-white/15'
        : 'flex items-center justify-between gap-2 px-3 py-2 bg-[var(--skybo-panel)] border-b border-[var(--skybo-border)]';

  const codeMetaClass =
    bubbleTone === 'light-sky'
      ? 'text-[#435B78] hover:text-[#0B1526] hover:bg-[#DCEAF9]'
      : bubbleTone === 'dark-ocean'
        ? 'text-blue-200 hover:text-white hover:bg-white/10'
        : 'text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] hover:bg-[var(--skybo-card)]';

  return (
    <div className={`flex flex-col gap-3 ${responseFontClass}`}>
      {segments.map((segment, index) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const lines = segment.slice(3, -3).split('\n');
          const firstLine = lines[0]?.trim() ?? '';
          const hasLang = /^[a-zA-Z0-9_+#.-]+$/.test(firstLine);
          const langLabel = hasLang ? firstLine : 'Code';
          const codeBody = (hasLang ? lines.slice(1) : lines).join('\n').trim();
          const isHtmlLike =
            langLabel.toLowerCase() === 'html' ||
            langLabel.toLowerCase() === 'svg' ||
            codeBody.startsWith('<!doctype') ||
            codeBody.startsWith('<html') ||
            codeBody.startsWith('<svg');

          return (
            <div key={index} className={codeWrapClass}>
              <div className={codeHeaderClass}>
                <span className={`caption-4 font-mono ${bubbleTone === 'light-sky' ? 'text-[#435B78]' : bubbleTone === 'dark-ocean' ? 'text-blue-200' : 'text-[var(--skybo-muted)]'}`}>
                  {langLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  {enableArtifacts && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveArtifact({
                          title: `${langLabel.toUpperCase()} snippet`,
                          kind: isHtmlLike ? 'html' : 'code',
                          content: codeBody,
                        });
                        setSavedArtifactIdx(index);
                        setTimeout(() => setSavedArtifactIdx(null), 2000);
                      }}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md caption-4 transition-colors cursor-pointer ${codeMetaClass}`}
                    >
                      <SquaresFour size={14} />
                      <span>{savedArtifactIdx === index ? 'Saved' : 'Artifact'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(codeBody, index)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md caption-4 transition-colors cursor-pointer ${codeMetaClass}`}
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
              </div>
              <pre className={`p-3 overflow-x-auto font-mono text-xs leading-5 ${proseTextClass}`}>
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const cleanParagraph = segment.trim();
        if (!cleanParagraph) return null;

        const lines = cleanParagraph.split('\n');
        return (
          <div key={index} className={`body-3 ${proseTextClass} whitespace-pre-wrap break-words leading-relaxed`}>
            {lines.map((line, lineIdx) => (
              <span key={lineIdx}>
                {renderInlineFormatting(line, `${index}-${lineIdx}`, bubbleTone)}
                {lineIdx < lines.length - 1 ? '\n' : null}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function ChatWorkspace({
  mode,
  onModeChange,
  messages,
  onMessagesChange,
  onPersistMessage,
  onClearMessages,
  inputRef,
  siteConfig,
  settings,
  onUpdateChatTheme,
  user,
  activeProject,
  onClearProject,
  onSaveArtifact,
  onOpenWebsiteEditor,
  onTriggerHaptic,
  speakText,
  stopSpeaking,
}: ChatWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const threadContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  const resolvedModes = SKYBO_MODES.map((m) => {
    if (m.id === '1.0') return { ...m, name: siteConfig.mode1Title };
    if (m.id === '2.0') return { ...m, name: siteConfig.mode2Title };
    return { ...m, name: siteConfig.mode3Title };
  });

  const activeModeSpec = resolvedModes.find((m) => m.id === mode) ?? resolvedModes[1];
  const greetingName =
    settings.nickname.trim() ||
    user?.displayName?.split(' ')[0]?.trim() ||
    'early bird';

  const responseFontClass =
    settings.responseFont === 'serif'
      ? 'skybo-response-serif'
      : settings.responseFont === 'mono'
        ? 'font-mono text-sm'
        : '';

  useEffect(() => {
    const container = threadContainerRef.current;
    if (container && messages.length > 0) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages.length, isStreaming]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [draft, inputRef]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const showNotice = (text: string) => {
    setStatusNotice(text);
    setTimeout(() => setStatusNotice(null), 2400);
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
      await onClearMessages();
      showNotice('Chat cleared');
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

    onTriggerHaptic();
    setPlusMenuOpen(false);
    setModeMenuOpen(false);
    setValidationError(null);

    const targetMode = overrideMode ?? mode;
    if (overrideMode && overrideMode !== mode) {
      onModeChange(overrideMode);
    }

    const sourceMessages = baseMessages ?? messagesRef.current;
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

    const priorHistory = settings.rememberContext
      ? sourceMessages
          .filter((m) => !m.isError && m.text.trim().length > 0)
          .slice(-16)
          .map((m) => ({ role: m.role, text: m.text }))
      : [];

    const nextWithPlaceholder = [...sourceMessages, userMsg, aiPlaceholder];
    onMessagesChange(nextWithPlaceholder);
    setDraft('');
    setIsStreaming(true);

    void onPersistMessage(userMsg);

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
          useWebSearch: settings.alwaysConnectGoogleSearch,
          customInstructions: settings.customInstructions,
          projectContext: activeProject
            ? `${activeProject.name}: ${activeProject.description}\n${activeProject.instructions}`
            : '',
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
        onMessagesChange(
          nextWithPlaceholder.map((m) =>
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
            sources?: { title: string; uri: string }[];
            usedGoogleSearch?: boolean;
            searchFallback?: boolean;
            message?: string;
          };

          if (payload.type === 'chunk' && payload.text) {
            accumulated += payload.text;
            onMessagesChange(
              nextWithPlaceholder.map((m) =>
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
            onMessagesChange(
              nextWithPlaceholder.map((m) => (m.id === aiMsgId ? completedAiMsg : m))
            );
            void onPersistMessage(completedAiMsg);
            if (settings.notifyReplies && !settings.quietHours) {
              showNotice(`Reply ready in ${((payload.latencyMs ?? 0) / 1000).toFixed(1)}s`);
            }
          } else if (payload.type === 'error') {
            receivedTerminalEvent = true;
            onMessagesChange(
              nextWithPlaceholder.map((m) =>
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
          // Skip malformed SSE chunk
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
        onMessagesChange(
          nextWithPlaceholder.map((m) =>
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
        onMessagesChange(
          nextWithPlaceholder.map((m) =>
            m.id === aiMsgId && !m.text
              ? { ...m, text: 'Generation stopped.', isError: false }
              : m
          )
        );
      } else {
        onMessagesChange(
          nextWithPlaceholder.map((m) =>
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

  const handleAttachFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setPlusMenuOpen(false);
    if (!file) return;
    if (file.size > 200_000) {
      setValidationError('File must be under 200 KB to include in a prompt.');
      return;
    }
    try {
      const content = await file.text();
      setDraft((prev) =>
        `${prev ? `${prev}\n\n` : ''}File (${file.name}):\n\`\`\`\n${content.slice(0, 8000)}\n\`\`\``
      );
      inputRef.current?.focus();
    } catch {
      setValidationError('Could not read the selected file.');
    }
  };

  const toggleVoiceDictation = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setValidationError('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang =
        settings.dictationLanguage === 'auto'
          ? settings.voiceLanguage || 'en-US'
          : settings.dictationLanguage;
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const transcript = event.results[lastIdx]?.[0]?.transcript?.trim();
        if (transcript) {
          setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setValidationError('Microphone input was blocked or unavailable.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
      onTriggerHaptic();
    } catch {
      setValidationError('Could not start voice dictation.');
    }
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

  const handleSpeakMessage = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    const started = speakText(msg.text);
    if (started) {
      setSpeakingId(msg.id);
    } else {
      showNotice('Voice playback is not supported in this browser');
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

  const chatTheme = settings.chatTheme || 'sky-blue';
  const isSkyBlue = chatTheme === 'sky-blue';
  const isOcean = chatTheme === 'ocean';
  const bubbleTone: 'light-sky' | 'dark-ocean' | 'system' = isSkyBlue
    ? 'light-sky'
    : isOcean
      ? 'dark-ocean'
      : 'system';

  return (
    <div
      className={`relative flex flex-col h-full w-full overflow-hidden ${
        isOcean
          ? 'bg-[radial-gradient(circle_at_22%_18%,#1d4ed8_0%,#0f2966_48%,#060d1f_100%)]'
          : isSkyBlue
            ? 'bg-[radial-gradient(circle_at_68%_38%,#f0f9ff_0%,#7dd3fc_26%,#2563eb_72%,#061838_100%)]'
            : 'bg-[var(--skybo-bg)]'
      }`}
    >
      <div className="relative z-10 flex flex-col h-full w-full max-w-[880px] mx-auto px-4 md:px-6 pt-3 pb-4">
        {/* Active project banner if chatting inside a Project */}
        {activeProject && (
          <div
            className={`mb-3 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border backdrop-blur-md ${
              isSkyBlue
                ? 'bg-white/90 border-white/75 text-[#0B1526]'
                : isOcean
                  ? 'bg-[#0B1730]/85 border-white/15 text-white'
                  : 'bg-[var(--skybo-panel)] border-[var(--skybo-border)]'
            }`}
          >
            <div className="min-w-0">
              <p className="caption-3 truncate">Project: {activeProject.name}</p>
              <p
                className={`caption-5 truncate ${
                  isSkyBlue ? 'text-[#4B6380]' : isOcean ? 'text-blue-200' : 'text-[var(--skybo-muted)]'
                }`}
              >
                {activeProject.description || 'Custom instructions active'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearProject}
              className={`caption-4 shrink-0 cursor-pointer ${
                isSkyBlue
                  ? 'text-[#0284C7] hover:text-[#0369A1]'
                  : isOcean
                    ? 'text-blue-200 hover:text-white'
                    : 'text-[var(--skybo-muted)] hover:text-[var(--skybo-text)]'
              }`}
            >
              Exit project
            </button>
          </div>
        )}

        {/* Main thread or clean greeting home */}
        <div
          ref={threadContainerRef}
          aria-live="polite"
          className="skybo-scroll flex-1 overflow-y-auto flex flex-col gap-4 pb-4"
        >
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-5">
              <div
                className={`flex flex-col items-center gap-3 px-6 py-5 rounded-3xl border ${
                  isSkyBlue
                    ? 'bg-white/88 backdrop-blur-md border-white/80 text-[#0B1526] shadow-sm'
                    : isOcean
                      ? 'bg-[#0B1730]/80 backdrop-blur-md border-white/15 text-white shadow-sm'
                      : 'bg-transparent border-transparent text-[var(--skybo-text)]'
                }`}
              >
                <SkyboLogo
                  className={`w-10 h-10 ${
                    isSkyBlue ? 'text-[#0284C7]' : isOcean ? 'text-white' : 'text-[var(--skybo-text)]'
                  }`}
                />
                <h1 className="heading-3">Hey, {greetingName}</h1>
                <p
                  className={`caption-2 ${
                    isSkyBlue
                      ? 'text-[#445C7A]'
                      : isOcean
                        ? 'text-blue-200'
                        : 'text-[var(--skybo-muted)]'
                  }`}
                >
                  Free forever · {activeModeSpec.name} · Connected with Google
                </p>
              </div>

              {/* 3-mode quick selector */}
              <div
                role="tablist"
                aria-label="Skybo intelligence modes"
                className={`flex items-center gap-1 p-1 rounded-xl max-w-full overflow-x-auto border backdrop-blur-md ${
                  isSkyBlue
                    ? 'bg-white/88 border-white/80 shadow-sm'
                    : isOcean
                      ? 'bg-[#0B1730]/80 border-white/15'
                      : 'bg-[var(--skybo-panel)] border-[var(--skybo-border)]'
                }`}
              >
                {resolvedModes.map((item) => {
                  const active = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        onTriggerHaptic();
                        onModeChange(item.id);
                      }}
                      className={`px-3 py-2 rounded-lg button-xsm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? isSkyBlue
                            ? 'bg-[#0284C7] text-white'
                            : isOcean
                              ? 'bg-white text-[#0B1526]'
                              : 'bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)]'
                          : isSkyBlue
                            ? 'text-[#334E6E] hover:text-[#0B1526] hover:bg-[#E4F1FF]'
                            : isOcean
                              ? 'text-blue-100 hover:text-white hover:bg-white/10'
                              : 'text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] hover:bg-[var(--skybo-card)]'
                      }`}
                    >
                      {item.name} · {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Quick starters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[680px] text-left">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => void sendPrompt(starter.prompt, starter.mode)}
                    className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                      isSkyBlue
                        ? 'bg-white/90 backdrop-blur-md border-white/80 text-[#0B1526] hover:bg-white shadow-sm'
                        : isOcean
                          ? 'bg-[#0B1730]/82 backdrop-blur-md border-white/15 text-white hover:bg-[#112247]'
                          : 'bg-[var(--skybo-panel)] border-[var(--skybo-border)] hover:bg-[var(--skybo-card)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="title-4">{starter.label}</span>
                      <span
                        className={`caption-5 shrink-0 ${
                          isSkyBlue
                            ? 'text-[#0284C7] font-medium'
                            : isOcean
                              ? 'text-blue-200'
                              : 'text-[var(--skybo-muted)]'
                        }`}
                      >
                        Skybo {starter.mode}
                      </span>
                    </div>
                    <p
                      className={`caption-5 line-clamp-2 ${
                        isSkyBlue
                          ? 'text-[#4B6380]'
                          : isOcean
                            ? 'text-blue-100/80'
                            : 'text-[var(--skybo-muted)]'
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
              const timeLabel = formatMessageTime(msg.createdAt);

              const userBubbleClass = isSkyBlue
                ? 'bg-[#E2F0FF]/95 backdrop-blur-sm border border-white/80 text-[#0B1526] rounded-[20px] rounded-br-[6px] shadow-sm'
                : isOcean
                  ? 'bg-[#1D4ED8]/92 backdrop-blur-sm border border-blue-300/25 text-white rounded-[20px] rounded-br-[6px] shadow-sm'
                  : 'bg-[var(--skybo-card)] border border-[var(--skybo-border)] text-[var(--skybo-text)] rounded-2xl rounded-br-[6px]';

              const aiBubbleClass = isSkyBlue
                ? 'bg-white/95 backdrop-blur-sm border border-white/85 text-[#0B1526] rounded-[20px] rounded-bl-[6px] shadow-sm'
                : isOcean
                  ? 'bg-[#0B1730]/92 backdrop-blur-sm border border-white/15 text-white rounded-[20px] rounded-bl-[6px] shadow-sm'
                  : msg.isError
                    ? 'bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] rounded-2xl rounded-bl-[6px]'
                    : 'bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] rounded-2xl rounded-bl-[6px]';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    isUser
                      ? 'self-end items-end max-w-[85%]'
                      : 'self-start items-start max-w-[92%] sm:max-w-[86%]'
                  }`}
                >
                  <div
                    className={`px-4 py-2.5 ${isUser ? userBubbleClass : aiBubbleClass}`}
                  >
                    {!isUser && (msg.usedGoogleSearch || msg.latencyMs !== undefined) && (
                      <div
                        className={`flex items-center gap-2 caption-5 mb-1.5 ${
                          isSkyBlue
                            ? 'text-[#526A85]'
                            : isOcean
                              ? 'text-blue-200'
                              : 'text-[var(--skybo-muted)]'
                        }`}
                      >
                        <span>
                          {siteConfig.brandName} {msg.mode}
                        </span>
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
                      <div
                        className="flex flex-col gap-2 py-2 min-w-[140px]"
                        aria-label="Skybo is generating a response"
                      >
                        <div
                          className={`h-3 w-36 rounded animate-pulse ${
                            isSkyBlue
                              ? 'bg-[#D7E8FB]'
                              : isOcean
                                ? 'bg-white/15'
                                : 'bg-[var(--skybo-card)]'
                          }`}
                        />
                        <div
                          className={`h-3 w-24 rounded animate-pulse ${
                            isSkyBlue
                              ? 'bg-[#E5F1FD]'
                              : isOcean
                                ? 'bg-white/10'
                                : 'bg-[var(--skybo-card)]'
                          }`}
                        />
                      </div>
                    ) : (
                      <FormattedMessage
                        text={msg.text}
                        responseFontClass={isUser ? '' : responseFontClass}
                        enableArtifacts={settings.enableArtifacts}
                        onSaveArtifact={onSaveArtifact}
                        bubbleTone={bubbleTone}
                      />
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div
                        className={`mt-2.5 pt-2 border-t flex flex-wrap gap-2 ${
                          isSkyBlue
                            ? 'border-[#DCEAF9]'
                            : isOcean
                              ? 'border-white/15'
                              : 'border-[var(--skybo-border)]'
                        }`}
                      >
                        <span
                          className={`caption-5 ${
                            isSkyBlue
                              ? 'text-[#526A85]'
                              : isOcean
                                ? 'text-blue-200'
                                : 'text-[var(--skybo-muted)]'
                          }`}
                        >
                          Sources:
                        </span>
                        {msg.sources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`caption-5 underline underline-offset-2 hover:opacity-80 ${
                              isSkyBlue
                                ? 'text-[#0284C7]'
                                : isOcean
                                  ? 'text-blue-200'
                                  : 'text-[var(--skybo-text)]'
                            }`}
                          >
                            {src.title}
                          </a>
                        ))}
                      </div>
                    )}

                    {msg.isError && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRetryFromError(idx)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg button-xsm cursor-pointer ${
                            isSkyBlue
                              ? 'bg-[#0284C7] text-white'
                              : isOcean
                                ? 'bg-white text-[#0B1526]'
                                : 'bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)]'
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
                          isUser
                            ? isSkyBlue
                              ? 'text-[#526C8C]'
                              : isOcean
                                ? 'text-blue-100/80'
                                : 'text-[var(--skybo-muted)]'
                            : isSkyBlue
                              ? 'text-[#64748B]'
                              : isOcean
                                ? 'text-blue-200/80'
                                : 'text-[var(--skybo-muted)]'
                        }`}
                      >
                        <span>{timeLabel}</span>
                        {isUser && (
                          <Checks
                            size={15}
                            weight="bold"
                            aria-label="Sent"
                            className={
                              isSkyBlue
                                ? 'text-[#0284C7]'
                                : isOcean
                                  ? 'text-sky-300'
                                  : 'text-[var(--skybo-text)]'
                            }
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {!isUser && !isEmptyStreaming && !msg.isError && (
                    <div
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xl ${
                        isSkyBlue
                          ? 'bg-white/85 backdrop-blur-sm border border-white/75 text-[#334E6E]'
                          : isOcean
                            ? 'bg-[#0B1730]/80 backdrop-blur-sm border border-white/15 text-blue-100'
                            : 'text-[var(--skybo-muted)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 caption-5 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check size={13} weight="bold" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpeakMessage(msg)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 caption-5 transition-colors cursor-pointer"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <SpeakerSlash size={13} />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <SpeakerHigh size={13} />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Hidden file input for + attachment */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.json,.js,.ts,.tsx,.jsx,.html,.css,.py,.csv"
          onChange={handleAttachFile}
          className="hidden"
        />

        {/* Bottom Floating Composer */}
        <div className="relative pt-2">
          {plusMenuOpen && (
            <div className="absolute bottom-full left-0 mb-2 w-60 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] shadow-xl p-1.5 z-30 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                <FileText size={16} />
                <span>Attach text or code file</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlusMenuOpen(false);
                  setThemeMenuOpen(true);
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                <Palette size={16} />
                <span>Chatbot colors</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlusMenuOpen(false);
                  onOpenWebsiteEditor();
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                <PencilSimple size={16} />
                <span>Edit your website</span>
              </button>
              <button
                type="button"
                disabled={messages.length === 0}
                onClick={() => {
                  setPlusMenuOpen(false);
                  handleExport();
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] disabled:opacity-40 cursor-pointer"
              >
                <DownloadSimple size={16} />
                <span>Export chat transcript</span>
              </button>
              <button
                type="button"
                disabled={messages.length === 0 && !isStreaming}
                onClick={() => {
                  setPlusMenuOpen(false);
                  if (isStreaming) abortRef.current?.abort();
                  void onClearMessages();
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] disabled:opacity-40 cursor-pointer"
              >
                <Trash size={16} />
                <span>Clear current chat</span>
              </button>
            </div>
          )}

          {modeMenuOpen && (
            <div className="absolute bottom-full left-12 mb-2 w-60 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] shadow-xl p-1.5 z-30 flex flex-col gap-1">
              {resolvedModes.map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onTriggerHaptic();
                      onModeChange(item.id);
                      setModeMenuOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left cursor-pointer ${
                      active
                        ? 'bg-[var(--skybo-card)] text-[var(--skybo-text)]'
                        : 'hover:bg-[var(--skybo-card)] text-[var(--skybo-muted)]'
                    }`}
                  >
                    <div>
                      <p className="caption-3 text-[var(--skybo-text)]">{item.name}</p>
                      <p className="caption-5 text-[var(--skybo-muted)]">{item.label}</p>
                    </div>
                    {active && <Check size={15} weight="bold" />}
                  </button>
                );
              })}
            </div>
          )}

          {themeMenuOpen && (
            <div className="absolute bottom-full left-24 mb-2 w-56 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] shadow-xl p-1.5 z-30 flex flex-col gap-1">
              <div className="px-3 py-1.5 caption-5 text-[var(--skybo-muted)]">
                Chatbot colors
              </div>
              {CHAT_THEME_OPTIONS.map((opt) => {
                const active = chatTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onTriggerHaptic();
                      onUpdateChatTheme(opt.id);
                      setThemeMenuOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left cursor-pointer ${
                      active
                        ? 'bg-[var(--skybo-card)] text-[var(--skybo-text)]'
                        : 'hover:bg-[var(--skybo-card)] text-[var(--skybo-muted)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full border border-[var(--skybo-border)] shrink-0"
                        style={{ background: opt.swatch }}
                      />
                      <span className="caption-3 text-[var(--skybo-text)]">{opt.label}</span>
                    </div>
                    {active && <Check size={15} weight="bold" />}
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className={`rounded-3xl p-2.5 border transition-colors backdrop-blur-md ${
              isSkyBlue
                ? 'bg-white/94 border-white/85 text-[#0B1526] shadow-lg focus-within:border-[#0284C7]'
                : isOcean
                  ? 'bg-[#0B1730]/90 border-white/20 text-white shadow-lg focus-within:border-sky-300'
                  : 'bg-[var(--skybo-panel)] border-[var(--skybo-border)] focus-within:border-[var(--skybo-text)]'
            }`}
          >
            <div className="px-2 pt-1 pb-2">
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
                placeholder="Ask anything"
                className={`w-full bg-transparent body-3 resize-none focus:outline-none min-h-[32px] max-h-[150px] ${
                  isSkyBlue
                    ? 'text-[#0B1526] placeholder-[#5B7290]'
                    : isOcean
                      ? 'text-white placeholder-blue-200/70'
                      : 'text-[var(--skybo-text)] placeholder-[var(--skybo-muted)]'
                }`}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Open prompt tools"
                  onClick={() => {
                    onTriggerHaptic();
                    setPlusMenuOpen((prev) => !prev);
                    setModeMenuOpen(false);
                    setThemeMenuOpen(false);
                  }}
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border cursor-pointer ${
                    isSkyBlue
                      ? 'bg-[#E8F2FE] border-[#C8DFF8] text-[#0B1526] hover:bg-[#D7E9FD]'
                      : isOcean
                        ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                        : 'bg-[var(--skybo-card)] border-[var(--skybo-border)] text-[var(--skybo-text)] hover:bg-[var(--skybo-elevated)]'
                  }`}
                >
                  <Plus size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTriggerHaptic();
                    setModeMenuOpen((prev) => !prev);
                    setPlusMenuOpen(false);
                    setThemeMenuOpen(false);
                  }}
                  className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-full border caption-3 cursor-pointer whitespace-nowrap ${
                    isSkyBlue
                      ? 'bg-[#E8F2FE] border-[#C8DFF8] text-[#0B1526] hover:bg-[#D7E9FD]'
                      : isOcean
                        ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                        : 'bg-[var(--skybo-card)] border-[var(--skybo-border)] text-[var(--skybo-text)] hover:bg-[var(--skybo-elevated)]'
                  }`}
                >
                  <span>{activeModeSpec.name}</span>
                  <CaretDown size={13} />
                </button>

                <button
                  type="button"
                  aria-label="Change chatbot colors"
                  onClick={() => {
                    onTriggerHaptic();
                    setThemeMenuOpen((prev) => !prev);
                    setPlusMenuOpen(false);
                    setModeMenuOpen(false);
                  }}
                  title="Change chatbot colors"
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border cursor-pointer ${
                    isSkyBlue
                      ? 'bg-[#E8F2FE] border-[#C8DFF8] text-[#0284C7] hover:bg-[#D7E9FD]'
                      : isOcean
                        ? 'bg-white/10 border-white/15 text-sky-300 hover:bg-white/20'
                        : 'bg-[var(--skybo-card)] border-[var(--skybo-border)] text-[var(--skybo-text)] hover:bg-[var(--skybo-elevated)]'
                  }`}
                >
                  <Palette size={17} />
                </button>

                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 caption-5 ${
                    isSkyBlue
                      ? 'text-[#435B78]'
                      : isOcean
                        ? 'text-blue-200'
                        : 'text-[var(--skybo-muted)]'
                  }`}
                  title="Every reply connects directly with Google Search"
                >
                  <GoogleLogo size={13} weight="bold" />
                  <span>Google connected</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={isListening ? 'Stop dictation' : 'Voice dictation'}
                  onClick={toggleVoiceDictation}
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isListening
                      ? isSkyBlue
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)]'
                      : isSkyBlue
                        ? 'text-[#435B78] hover:bg-[#E8F2FE] hover:text-[#0B1526]'
                        : isOcean
                          ? 'text-blue-200 hover:bg-white/10 hover:text-white'
                          : 'text-[var(--skybo-muted)] hover:bg-[var(--skybo-card)] hover:text-[var(--skybo-text)]'
                  }`}
                >
                  {isListening ? <MicrophoneSlash size={19} /> : <Microphone size={19} />}
                </button>

                {isStreaming ? (
                  <button
                    type="button"
                    aria-label="Stop response"
                    onClick={handleStop}
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border cursor-pointer ${
                      isSkyBlue
                        ? 'bg-[#E8F2FE] border-[#C8DFF8] text-[#0B1526]'
                        : isOcean
                          ? 'bg-white/15 border-white/25 text-white'
                          : 'bg-[var(--skybo-card)] border-[var(--skybo-border)] text-[var(--skybo-text)]'
                    }`}
                  >
                    <Stop size={17} weight="fill" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label="Send message"
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:opacity-90 active:scale-[0.97] transition-transform cursor-pointer ${
                      isSkyBlue
                        ? 'bg-[#0284C7] text-white'
                        : isOcean
                          ? 'bg-white text-[#0B1526]'
                          : 'bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)]'
                    }`}
                  >
                    <ArrowUp size={18} weight="bold" />
                  </button>
                )}
              </div>
            </div>
          </form>

          <div
            className={`flex items-center justify-between gap-2 mt-2 px-3 py-1 rounded-xl ${
              isSkyBlue
                ? 'bg-white/82 backdrop-blur-sm text-[#1E3A5F]'
                : isOcean
                  ? 'bg-[#0B1730]/75 backdrop-blur-sm text-blue-100'
                  : 'text-[var(--skybo-muted)]'
            }`}
          >
            {validationError ? (
              <p role="alert" className="caption-5 font-medium">
                {validationError}
              </p>
            ) : statusNotice ? (
              <p className="caption-5">{statusNotice}</p>
            ) : (
              <p className="caption-5">
                Skybo connects with Google Search and AI. Check important answers.
              </p>
            )}
            <span className="caption-5 tabular-nums shrink-0">{draft.length}/12000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
