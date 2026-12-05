import { useState } from 'react';
import {
  ChatCircle,
  Code,
  Folder,
  Gear,
  Globe,
  GoogleLogo,
  MagnifyingGlass,
  NotePencil,
  SquaresFour,
  Trash,
  Users,
  X,
} from '@phosphor-icons/react';
import { User } from 'firebase/auth';
import { ChatThread, WorkspaceTab } from '../types/skybo';
import { SkyboLogo } from './SkyboLogo';

interface DrawerSidebarProps {
  brandName: string;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onNewChat: () => void;
  onDeleteThread: (threadId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopOpen: boolean;
  user: User | null;
  authBusy: boolean;
  onSignInGoogle: () => Promise<void>;
  onTriggerHaptic: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof ChatCircle }[] = [
  { id: 'chats', label: 'Chats', icon: ChatCircle },
  { id: 'projects', label: 'Projects', icon: Folder },
  { id: 'code', label: 'Code', icon: Code },
  { id: 'artifacts', label: 'Artifacts', icon: SquaresFour },
  { id: 'website', label: 'Website', icon: Globe },
  { id: 'founders', label: 'Founders', icon: Users },
];

export function DrawerSidebar({
  brandName,
  activeTab,
  onSelectTab,
  threads,
  activeThreadId,
  onSelectThread,
  onNewChat,
  onDeleteThread,
  mobileOpen,
  onCloseMobile,
  desktopOpen,
  user,
  authBusy,
  onSignInGoogle,
  onTriggerHaptic,
}: DrawerSidebarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllThreads, setShowAllThreads] = useState(false);

  const filteredThreads = threads.filter((t) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });

  const visibleThreads = showAllThreads ? filteredThreads : filteredThreads.slice(0, 7);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--skybo-panel)] text-[var(--skybo-text)] select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onTriggerHaptic();
            onSelectTab('chats');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 px-1 py-1 rounded-lg hover:opacity-80 cursor-pointer"
        >
          <SkyboLogo className="w-6 h-6 text-[var(--skybo-text)] shrink-0" />
          <span className="heading-6 font-semibold tracking-tight">{brandName}</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Start new chat"
            onClick={() => {
              onTriggerHaptic();
              onNewChat();
              onCloseMobile();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--skybo-card)] text-[var(--skybo-text)] transition-colors cursor-pointer"
          >
            <NotePencil size={20} />
          </button>
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={onCloseMobile}
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--skybo-card)] text-[var(--skybo-muted)] cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Workspace sections" className="px-3 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTriggerHaptic();
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl title-4 transition-colors duration-150 cursor-pointer text-left ${
                isActive
                  ? 'bg-[var(--skybo-card)] text-[var(--skybo-text)] font-semibold'
                  : 'text-[var(--skybo-muted)] hover:bg-[var(--skybo-card)] hover:text-[var(--skybo-text)]'
              }`}
            >
              <Icon size={19} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Search & Recents */}
      <div className="px-4 mt-5 mb-2 flex items-center justify-between">
        <span className="caption-4 text-[var(--skybo-muted)]">Recents</span>
        {threads.length > 4 && (
          <button
            type="button"
            onClick={() => setShowAllThreads((prev) => !prev)}
            className="caption-4 text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer"
          >
            {showAllThreads ? 'Show less' : 'View all'}
          </button>
        )}
      </div>

      {threads.length > 3 && (
        <div className="px-3 mb-2">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--skybo-bg)] border border-[var(--skybo-border)]">
            <MagnifyingGlass size={14} className="text-[var(--skybo-muted)] shrink-0" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search chats"
              aria-label="Search recent chats"
              className="w-full bg-transparent caption-4 text-[var(--skybo-text)] placeholder-[var(--skybo-muted)] focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="skybo-scroll flex-1 overflow-y-auto px-3 flex flex-col gap-1 pb-4">
        {visibleThreads.length === 0 ? (
          <p className="px-3 py-2 caption-5 text-[var(--skybo-muted)]">
            No conversations yet. Ask a question to begin.
          </p>
        ) : (
          visibleThreads.map((thread) => {
            const isSelected = thread.id === activeThreadId && activeTab === 'chats';
            return (
              <div
                key={thread.id}
                className={`group flex items-center justify-between gap-1 rounded-xl transition-colors ${
                  isSelected
                    ? 'bg-[var(--skybo-card)] text-[var(--skybo-text)]'
                    : 'text-[var(--skybo-muted)] hover:bg-[var(--skybo-card)] hover:text-[var(--skybo-text)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onTriggerHaptic();
                    onSelectThread(thread.id);
                    onCloseMobile();
                  }}
                  className="flex-1 min-h-[40px] px-3 py-2 text-left caption-2 truncate cursor-pointer"
                >
                  {thread.title}
                </button>
                {threads.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Delete ${thread.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    className="opacity-70 md:opacity-0 md:group-hover:opacity-100 p-2 rounded-lg text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer shrink-0"
                  >
                    <Trash size={14} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer: Google Account + Settings */}
      <div className="p-3 border-t border-[var(--skybo-border)] flex items-center justify-between gap-2">
        {user ? (
          <button
            type="button"
            onClick={() => {
              onTriggerHaptic();
              onSelectTab('settings');
              onCloseMobile();
            }}
            className="flex-1 min-h-[44px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--skybo-card)] text-left overflow-hidden cursor-pointer"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Google user'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[var(--skybo-elevated)] flex items-center justify-center caption-3 shrink-0">
                {(user.displayName || user.email || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="caption-3 text-[var(--skybo-text)] truncate">
                {user.displayName || user.email}
              </p>
              <p className="caption-5 text-[var(--skybo-muted)] truncate">
                Google connected
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => {
              onTriggerHaptic();
              void onSignInGoogle();
            }}
            className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--skybo-card)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm hover:bg-[var(--skybo-elevated)] disabled:opacity-50 cursor-pointer"
          >
            <GoogleLogo size={15} weight="bold" />
            <span>{authBusy ? 'Connecting...' : 'Connect Google'}</span>
          </button>
        )}

        <button
          type="button"
          aria-label="Open settings"
          onClick={() => {
            onTriggerHaptic();
            onSelectTab('settings');
            onCloseMobile();
          }}
          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
            activeTab === 'settings'
              ? 'bg-[var(--skybo-card)] text-[var(--skybo-text)]'
              : 'text-[var(--skybo-muted)] hover:bg-[var(--skybo-card)] hover:text-[var(--skybo-text)]'
          }`}
        >
          <Gear size={20} weight={activeTab === 'settings' ? 'fill' : 'regular'} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      {desktopOpen && (
        <aside className="hidden md:block w-[272px] shrink-0 h-screen sticky top-0 border-r border-[var(--skybo-border)]">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[84%] max-w-[320px] h-full border-r border-[var(--skybo-border)] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
