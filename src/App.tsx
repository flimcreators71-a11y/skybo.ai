import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GoogleLogo,
  List,
  NotePencil,
  PencilSimple,
  SidebarSimple,
} from '@phosphor-icons/react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { ArtifactsView } from './components/ArtifactsView';
import { BenefitsSection } from './components/BenefitsSection';
import { ChatWorkspace } from './components/ChatWorkspace';
import { CodeView } from './components/CodeView';
import { DrawerSidebar } from './components/DrawerSidebar';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { FoundersSection } from './components/FoundersSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LegalDocType, LegalModal } from './components/LegalModal';
import { ModesSection } from './components/ModesSection';
import { NotFoundView } from './components/NotFoundView';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { SkyboChatStudio } from './components/SkyboChatStudio';
import { SkyboLogo } from './components/SkyboLogo';
import { TaglineRevealSection } from './components/TaglineRevealSection';
import { WebsiteEditorDrawer } from './components/WebsiteEditorDrawer';
import { useFirebase } from './context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import { useSkyboSettings } from './hooks/useSkyboSettings';
import {
  DEFAULT_SITE_CONFIG,
  sanitizeSiteConfig,
  SiteConfig,
  SurfaceTone,
} from './types/siteConfig';
import {
  ChatMessage,
  ChatThread,
  SkyboArtifact,
  SkyboModeId,
  SkyboProject,
  WorkspaceTab,
} from './types/skybo';

const MODE_STORAGE_KEY = 'skybo_active_mode_v1';
const SITE_STORAGE_KEY = 'skybo_custom_site_v1';
const THREADS_STORAGE_KEY = 'skybo_threads_v2';
const PROJECTS_STORAGE_KEY = 'skybo_projects_v2';
const ARTIFACTS_STORAGE_KEY = 'skybo_artifacts_v2';

const SURFACE_CLASS: Record<SurfaceTone, string> = {
  obsidian: 'bg-[#000000]',
  graphite: 'bg-[#181818]',
  warm: 'bg-[#131209]',
};

function createEmptyThread(mode: SkyboModeId, projectId?: string): ChatThread {
  return {
    id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'New chat',
    mode,
    projectId,
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function App() {
  const {
    user,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    signOutGoogle,
    ensureProfileSynced,
  } = useFirebase();

  const {
    settings,
    updateSettings,
    resetSettings,
    triggerHaptic,
    speakText,
    stopSpeaking,
  } = useSkyboSettings();

  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [sharedSiteOwnerId, setSharedSiteOwnerId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('site')?.trim() ?? '';
    return /^[a-zA-Z0-9_-]{1,128}$/.test(s) ? s : null;
  });

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    try {
      const saved = localStorage.getItem(SITE_STORAGE_KEY);
      if (saved) {
        return sanitizeSiteConfig(JSON.parse(saved) as Partial<SiteConfig>);
      }
    } catch {
      // Ignore invalid site storage
    }
    return DEFAULT_SITE_CONFIG;
  });

  const [activeMode, setActiveMode] = useState<SkyboModeId>(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === '1.0' || saved === '2.0' || saved === '3.0') {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return '2.0';
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    sharedSiteOwnerId ? 'website' : settings.defaultTab
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  const [threads, setThreads] = useState<ChatThread[]>(() => {
    try {
      const saved = localStorage.getItem(THREADS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore invalid threads storage
    }
    return [createEmptyThread('2.0')];
  });

  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id || '');

  const [projects, setProjects] = useState<SkyboProject[]>(() => {
    try {
      const saved = localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid projects storage
    }
    return [];
  });

  const [artifacts, setArtifacts] = useState<SkyboArtifact[]>(() => {
    try {
      const saved = localStorage.getItem(ARTIFACTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid artifacts storage
    }
    return [];
  });

  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [isSavingSite, setIsSavingSite] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [breakDismissed, setBreakDismissed] = useState(false);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? createEmptyThread(activeMode);

  const activeProject = activeThread.projectId
    ? projects.find((p) => p.id === activeThread.projectId) ?? null
    : null;

  useEffect(() => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, activeMode);
    } catch {
      // Ignore storage error
    }
  }, [activeMode]);

  useEffect(() => {
    if (sharedSiteOwnerId) return;
    try {
      localStorage.setItem(SITE_STORAGE_KEY, JSON.stringify(siteConfig));
    } catch {
      // Ignore storage error
    }
  }, [siteConfig, sharedSiteOwnerId]);

  useEffect(() => {
    try {
      localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // Ignore storage error
    }
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage error
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(ARTIFACTS_STORAGE_KEY, JSON.stringify(artifacts));
    } catch {
      // Ignore storage error
    }
  }, [artifacts]);

  // Load shared site via ?site=uid if present, otherwise load signed-in user's saved site
  useEffect(() => {
    let cancelled = false;

    if (sharedSiteOwnerId) {
      const sitePath = `sites/${sharedSiteOwnerId}`;
      void getDoc(doc(db, 'sites', sharedSiteOwnerId))
        .then((snap) => {
          if (!cancelled && snap.exists()) {
            setSiteConfig(sanitizeSiteConfig(snap.data() as Partial<SiteConfig>));
          }
        })
        .catch((err) => {
          if (!cancelled) {
            handleFirestoreError(err, OperationType.GET, sitePath);
          }
        });
      return () => {
        cancelled = true;
      };
    }

    if (!authReady || !user) return;
    const sitePath = `sites/${user.uid}`;
    void getDoc(doc(db, 'sites', user.uid))
      .then((snap) => {
        if (!cancelled && snap.exists()) {
          setSiteConfig(sanitizeSiteConfig(snap.data() as Partial<SiteConfig>));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.GET, sitePath);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, sharedSiteOwnerId]);

  // Cloud messages listener for signed-in Google users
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

        if (cloudMessages.length > 0) {
          cloudMessages.sort((a, b) => a.createdAt - b.createdAt);
          setThreads((prev) => {
            const firstUserMsg = cloudMessages.find((m) => m.role === 'user')?.text;
            const cloudTitle = firstUserMsg ? firstUserMsg.slice(0, 42) : 'Google Synced Chat';
            const existingCloud = prev.find((t) => t.id === 'cloud_synced_thread');
            if (existingCloud) {
              if (existingCloud.messages.length > cloudMessages.length) {
                return prev;
              }
              return prev.map((t) =>
                t.id === 'cloud_synced_thread'
                  ? { ...t, messages: cloudMessages, updatedAt: Date.now() }
                  : t
              );
            }
            const syncedThread: ChatThread = {
              id: 'cloud_synced_thread',
              title: cloudTitle,
              mode: cloudMessages[cloudMessages.length - 1]?.mode ?? '2.0',
              updatedAt: cloudMessages[cloudMessages.length - 1]?.createdAt ?? Date.now(),
              messages: cloudMessages,
            };
            return [syncedThread, ...prev.filter((t) => t.messages.length > 0)];
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, messagesPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
      const params = new URLSearchParams(window.location.search);
      const s = params.get('site')?.trim() ?? '';
      const validSite = /^[a-zA-Z0-9_-]{1,128}$/.test(s) ? s : null;
      setSharedSiteOwnerId(validSite);
      if (validSite) setActiveTab('website');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const persistMessageToCloud = useCallback(
    async (msg: ChatMessage) => {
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
    },
    [user, ensureProfileSynced]
  );

  const handleUpdateActiveMessages = useCallback(
    (nextMessages: ChatMessage[]) => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeThread.id) return t;
          const firstUser = nextMessages.find((m) => m.role === 'user')?.text;
          return {
            ...t,
            title: firstUser ? firstUser.slice(0, 44) : t.title,
            mode: activeMode,
            updatedAt: Date.now(),
            messages: nextMessages,
          };
        })
      );
    },
    [activeThread.id, activeMode]
  );

  const handleClearActiveThread = useCallback(async () => {
    const toDelete = [...activeThread.messages];
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id ? { ...t, title: 'New chat', messages: [], updatedAt: Date.now() } : t
      )
    );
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
  }, [activeThread.id, activeThread.messages, user]);

  const handleClearAllChats = useCallback(async () => {
    const fresh = createEmptyThread(activeMode);
    setThreads([fresh]);
    setActiveThreadId(fresh.id);
    if (user) {
      for (const t of threads) {
        for (const m of t.messages) {
          const msgId = m.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
          if (!msgId) continue;
          try {
            await deleteDoc(doc(db, 'users', user.uid, 'messages', msgId));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/messages/${msgId}`);
          }
        }
      }
    }
  }, [activeMode, threads, user]);

  const handleNewChat = useCallback(
    (projectId?: string) => {
      const next = createEmptyThread(activeMode, projectId);
      setThreads((prev) => [next, ...prev]);
      setActiveThreadId(next.id);
      setActiveTab('chats');
      setTimeout(() => chatInputRef.current?.focus(), 60);
    },
    [activeMode]
  );

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (remaining.length === 0) {
          const fresh = createEmptyThread(activeMode);
          setActiveThreadId(fresh.id);
          return [fresh];
        }
        if (activeThreadId === threadId) {
          setActiveThreadId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeMode, activeThreadId]
  );

  const handleSaveArtifact = useCallback(
    (data: Omit<SkyboArtifact, 'id' | 'updatedAt'>) => {
      const nextArtifact: SkyboArtifact = {
        ...data,
        id: `art_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: Date.now(),
      };
      setArtifacts((prev) => [nextArtifact, ...prev]);
    },
    []
  );

  const handleStartCodingPrompt = useCallback(
    (prompt: string) => {
      setActiveMode('3.0');
      const next = createEmptyThread('3.0');
      next.title = prompt.slice(0, 44);
      setThreads((prev) => [next, ...prev]);
      setActiveThreadId(next.id);
      setActiveTab('chats');
      setTimeout(() => {
        if (chatInputRef.current) {
          chatInputRef.current.focus();
        }
      }, 80);
      // Pre-populate draft or directly let user run in chat
      const now = Date.now();
      const userMsg: ChatMessage = {
        id: `u_${now}`,
        role: 'user',
        text: prompt,
        mode: '3.0',
        createdAt: now,
      };
      const aiPlaceholder: ChatMessage = {
        id: `a_${now + 1}`,
        role: 'model',
        text: '',
        mode: '3.0',
        createdAt: now + 1,
      };
      setThreads((prev) =>
        prev.map((t) => (t.id === next.id ? { ...t, messages: [userMsg, aiPlaceholder] } : t))
      );
      void persistMessageToCloud(userMsg);
      void (async () => {
        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: '3.0',
              message: prompt,
              history: [],
              useWebSearch: settings.alwaysConnectGoogleSearch,
              customInstructions: settings.customInstructions,
            }),
          });
          const reader = response.body?.getReader();
          if (!reader) return;
          const decoder = new TextDecoder();
          let buffer = '';
          let acc = '';
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split(/\r?\n\r?\n/);
            buffer = events.pop() ?? '';
            for (const ev of events) {
              const line = ev
                .split(/\r?\n/)
                .filter((l) => l.startsWith('data:'))
                .map((l) => l.slice(5).trim())
                .join('\n');
              if (!line) continue;
              const p = JSON.parse(line) as {
                type: string;
                text?: string;
                latencyMs?: number;
                sources?: { title: string; uri: string }[];
                usedGoogleSearch?: boolean;
              };
              if (p.type === 'chunk' && p.text) {
                acc += p.text;
                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === next.id
                      ? {
                          ...t,
                          messages: t.messages.map((m) =>
                            m.id === aiPlaceholder.id ? { ...m, text: acc } : m
                          ),
                        }
                      : t
                  )
                );
              } else if (p.type === 'done') {
                const doneMsg: ChatMessage = {
                  ...aiPlaceholder,
                  text: acc,
                  latencyMs: p.latencyMs,
                  sources: p.sources,
                  usedGoogleSearch: p.usedGoogleSearch,
                };
                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === next.id
                      ? {
                          ...t,
                          messages: t.messages.map((m) =>
                            m.id === aiPlaceholder.id ? doneMsg : m
                          ),
                        }
                      : t
                  )
                );
                void persistMessageToCloud(doneMsg);
              }
            }
          }
        } catch {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === next.id
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === aiPlaceholder.id
                        ? { ...m, text: 'Could not reach Skybo right now.', isError: true }
                        : m
                    ),
                  }
                : t
            )
          );
        }
      })();
    },
    [persistMessageToCloud, settings.alwaysConnectGoogleSearch, settings.customInstructions]
  );

  const handleGoHome = () => {
    if (window.location.pathname !== '/' || window.location.search) {
      window.history.pushState({}, '', '/');
      setPathname('/');
      setSharedSiteOwnerId(null);
    }
    setActiveTab('chats');
  };

  const handleSaveSiteToCloud = async () => {
    if (!user) return;
    if (!user.emailVerified) {
      setSaveError('Please verify your Google email before saving to the cloud.');
      return;
    }

    setIsSavingSite(true);
    setSaveError(null);
    setSaveFeedback(null);

    const cleaned = sanitizeSiteConfig(siteConfig);
    setSiteConfig(cleaned);

    const sitePath = `sites/${user.uid}`;
    const siteRef = doc(db, 'sites', user.uid);

    try {
      const existing = await getDoc(siteRef);
      if (!existing.exists()) {
        await setDoc(siteRef, {
          ownerId: user.uid,
          ...cleaned,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(
          siteRef,
          {
            ...cleaned,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      setSharedSiteOwnerId(null);
      setSaveFeedback('Website changes saved to Google cloud.');
      setTimeout(() => setSaveFeedback(null), 3000);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, sitePath);
      } catch {
        setSaveError('Could not save website changes. Please retry.');
      }
    } finally {
      setIsSavingSite(false);
    }
  };

  const handleResetSiteDefaults = () => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setSharedSiteOwnerId(null);
    setSaveFeedback('Reset to default Skybo layout.');
    setTimeout(() => setSaveFeedback(null), 2400);
  };

  const handleExportAllJson = () => {
    const blob = new Blob([JSON.stringify({ threads, projects, artifacts }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skybo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (pathname !== '/' && pathname !== '/index.html') {
    return <NotFoundView onGoHome={handleGoHome} />;
  }

  const shareUrl = user ? `${window.location.origin}/?site=${user.uid}` : null;
  const fontClass =
    settings.fontStyle === 'system'
      ? 'skybo-font-system'
      : settings.fontStyle === 'mono'
        ? 'skybo-font-mono'
        : '';

  const scrollToWebsiteChat = () => {
    const el = document.getElementById('chat');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Dedicated Editable Website / Shared Site Landing Mode
  if (activeTab === 'website') {
    return (
      <div className={`min-h-screen ${SURFACE_CLASS[siteConfig.surfaceTone]} text-white ${fontClass}`}>
        <header className="sticky top-0 z-40 bg-[#0e0e0d]/90 backdrop-blur-md border-b border-[#272727] px-4 py-2.5">
          <div className="max-w-[1100px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleGoHome}
                className="flex items-center gap-2 text-white hover:opacity-80 cursor-pointer shrink-0"
              >
                <SkyboLogo className="w-5 h-5" />
                <span className="title-3 font-semibold">{siteConfig.brandName}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chats')}
                className="px-3 py-1.5 rounded-lg bg-[#181818] border border-[#313131] caption-4 text-[#B9B9B9] hover:text-white cursor-pointer whitespace-nowrap"
              >
                Open workspace
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!user && (
                <button
                  type="button"
                  disabled={authBusy || !authReady}
                  onClick={() => void signInWithGoogle()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181818] border border-[#313131] text-white button-xsm hover:bg-[#272727] cursor-pointer"
                >
                  <GoogleLogo size={14} weight="bold" />
                  <span>Connect Google</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black button-xsm cursor-pointer"
              >
                <PencilSimple size={14} weight="bold" />
                <span>Edit website</span>
              </button>
            </div>
          </div>
        </header>

        <main>
          <section className="pt-16 pb-16 px-6 text-center">
            <div className="max-w-[1100px] mx-auto">
              <p className="caption-2 text-[#9B9B9B]">{siteConfig.heroKicker}</p>
              <h1 className="heading-1 text-white max-w-[680px] mx-auto mt-5">
                {siteConfig.heroHeadlineLine1}
                <br />
                {siteConfig.heroHeadlineLine2}
              </h1>
              <p className="body-3 text-[#B9B9B9] max-w-[680px] mx-auto mt-5">
                {siteConfig.heroSubheadline}
              </p>
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={scrollToWebsiteChat}
                  className="px-4 py-2 rounded-lg bg-white text-black button-md cursor-pointer"
                >
                  {siteConfig.heroCtaLabel}
                </button>
              </div>
              <div className="mt-8">
                <SkyboChatStudio
                  mode={activeMode}
                  onModeChange={setActiveMode}
                  inputRef={chatInputRef}
                  siteConfig={siteConfig}
                  chatTheme={settings.chatTheme}
                />
              </div>
            </div>
          </section>

          <BenefitsSection />
          <TaglineRevealSection taglineText={siteConfig.taglineText} />
          <HowItWorksSection />
          <ModesSection
            activeMode={activeMode}
            onSelectMode={(m) => {
              setActiveMode(m);
              scrollToWebsiteChat();
            }}
            siteConfig={siteConfig}
          />
          <FaqSection />
          <FoundersSection variant="website" />
        </main>

        <Footer
          brandName={siteConfig.brandName}
          footerNote={siteConfig.footerNote}
          onOpenLegal={(doc) => setLegalDoc(doc)}
          onStartChat={scrollToWebsiteChat}
        />

        <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

        <WebsiteEditorDrawer
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          config={siteConfig}
          onChange={setSiteConfig}
          onSaveToCloud={handleSaveSiteToCloud}
          onResetDefaults={handleResetSiteDefaults}
          isSignedIn={Boolean(user)}
          onSignInGoogle={signInWithGoogle}
          isSaving={isSavingSite}
          saveFeedback={saveFeedback}
          saveError={saveError}
          shareUrl={shareUrl}
        />
      </div>
    );
  }

  return (
    <div className={`h-screen w-full flex bg-[var(--skybo-bg)] text-[var(--skybo-text)] overflow-hidden ${fontClass}`}>
      <DrawerSidebar
        brandName={siteConfig.brandName}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        threads={threads}
        activeThreadId={activeThread.id}
        onSelectThread={(id) => {
          setActiveThreadId(id);
          setActiveTab('chats');
        }}
        onNewChat={() => handleNewChat()}
        onDeleteThread={handleDeleteThread}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        desktopOpen={desktopSidebarOpen}
        user={user}
        authBusy={authBusy}
        onSignInGoogle={signInWithGoogle}
        onTriggerHaptic={triggerHaptic}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Compact Top Workspace Header (<=52px mobile cap compliant) */}
        <header className="h-[52px] shrink-0 px-3 md:px-5 border-b border-[var(--skybo-border)] flex items-center justify-between gap-3 bg-[var(--skybo-bg)]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => {
                triggerHaptic();
                setMobileDrawerOpen(true);
              }}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] cursor-pointer"
            >
              <List size={19} />
            </button>

            <button
              type="button"
              aria-label="Toggle sidebar"
              onClick={() => {
                triggerHaptic();
                setDesktopSidebarOpen((prev) => !prev);
              }}
              className="hidden md:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl hover:bg-[var(--skybo-panel)] text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer"
            >
              <SidebarSimple size={19} />
            </button>

            <span className="title-3 text-[var(--skybo-text)] truncate">
              {activeTab === 'chats'
                ? activeThread.title === 'New chat'
                  ? siteConfig.brandName
                  : activeThread.title
                : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                setEditorOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm hover:bg-[var(--skybo-card)] cursor-pointer"
            >
              <PencilSimple size={14} />
              <span>Edit website</span>
            </button>

            {!user && (
              <button
                type="button"
                disabled={authBusy || !authReady}
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm cursor-pointer disabled:opacity-50"
              >
                <GoogleLogo size={14} weight="bold" />
                <span>{authBusy ? 'Connecting...' : 'Connect Google'}</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Start new chat"
              onClick={() => {
                triggerHaptic();
                handleNewChat();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] hover:bg-[var(--skybo-card)] cursor-pointer"
            >
              <NotePencil size={18} />
            </button>
          </div>
        </header>

        {authError && (
          <div role="alert" className="px-4 py-2 bg-[var(--skybo-panel)] border-b border-[var(--skybo-border)] caption-4 text-[var(--skybo-text)]">
            {authError}
          </div>
        )}

        {settings.breakReminders && !breakDismissed && activeThread.messages.length >= 12 && (
          <div className="px-4 py-2 bg-[var(--skybo-panel)] border-b border-[var(--skybo-border)] flex items-center justify-between gap-2 caption-4">
            <span className="text-[var(--skybo-muted)]">
              Focus reminder: you have sent several prompts in this session. Consider taking a short break.
            </span>
            <button
              type="button"
              onClick={() => setBreakDismissed(true)}
              className="text-[var(--skybo-text)] underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-hidden">
          {activeTab === 'chats' && (
            <ChatWorkspace
              mode={activeMode}
              onModeChange={setActiveMode}
              messages={activeThread.messages}
              onMessagesChange={handleUpdateActiveMessages}
              onPersistMessage={persistMessageToCloud}
              onClearMessages={handleClearActiveThread}
              inputRef={chatInputRef}
              siteConfig={siteConfig}
              settings={settings}
              onUpdateChatTheme={(chatTheme) => updateSettings({ chatTheme })}
              user={user}
              activeProject={activeProject}
              onClearProject={() => {
                setThreads((prev) =>
                  prev.map((t) => (t.id === activeThread.id ? { ...t, projectId: undefined } : t))
                );
              }}
              onSaveArtifact={handleSaveArtifact}
              onOpenWebsiteEditor={() => setEditorOpen(true)}
              onTriggerHaptic={triggerHaptic}
              speakText={speakText}
              stopSpeaking={stopSpeaking}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              projects={projects}
              onCreateProject={(data) => {
                const nextProj: SkyboProject = {
                  ...data,
                  id: `proj_${Date.now()}`,
                  updatedAt: Date.now(),
                };
                setProjects((prev) => [nextProj, ...prev]);
              }}
              onDeleteProject={(id) => {
                setProjects((prev) => prev.filter((p) => p.id !== id));
              }}
              onOpenProjectChat={(project) => handleNewChat(project.id)}
              onTriggerHaptic={triggerHaptic}
            />
          )}

          {activeTab === 'code' && (
            <CodeView
              messages={threads.flatMap((t) => t.messages)}
              onStartCodingPrompt={handleStartCodingPrompt}
              onReturnToChat={() => setActiveTab('chats')}
              onTriggerHaptic={triggerHaptic}
            />
          )}

          {activeTab === 'artifacts' && (
            <ArtifactsView
              artifacts={artifacts}
              siteBrandName={siteConfig.brandName}
              onDeleteArtifact={(id) => {
                setArtifacts((prev) => prev.filter((a) => a.id !== id));
              }}
              onOpenWebsitePreview={() => setActiveTab('website')}
              onOpenWebsiteEditor={() => setEditorOpen(true)}
              onTriggerHaptic={triggerHaptic}
            />
          )}

          {activeTab === 'founders' && <FoundersSection variant="workspace" />}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetSettings={resetSettings}
              user={user}
              authBusy={authBusy}
              onSignInGoogle={signInWithGoogle}
              onSignOutGoogle={signOutGoogle}
              shareUrl={shareUrl}
              onClearAllChats={handleClearAllChats}
              onExportAllChats={handleExportAllJson}
              onOpenLegal={(doc) => setLegalDoc(doc)}
              onOpenFounders={() => setActiveTab('founders')}
              onOpenWebsiteEditor={() => setEditorOpen(true)}
              onTriggerHaptic={triggerHaptic}
              speakText={speakText}
            />
          )}
        </main>
      </div>

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

      <WebsiteEditorDrawer
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        config={siteConfig}
        onChange={setSiteConfig}
        onSaveToCloud={handleSaveSiteToCloud}
        onResetDefaults={handleResetSiteDefaults}
        isSignedIn={Boolean(user)}
        onSignInGoogle={signInWithGoogle}
        isSaving={isSavingSite}
        saveFeedback={saveFeedback}
        saveError={saveError}
        shareUrl={shareUrl}
      />
    </div>
  );
}
