import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CaretRight,
  Check,
  Clock,
  CurrencyDollar,
  DownloadSimple,
  Eye,
  GoogleLogo,
  Info,
  Link as LinkIcon,
  Microphone,
  Palette,
  Plug,
  ShareNetwork,
  ShieldCheck,
  SignOut,
  Sparkle,
  SpeakerHigh,
  Trash,
  UserCircle,
  Vibrate,
} from '@phosphor-icons/react';
import { User } from 'firebase/auth';
import {
  ChatThemeId,
  ColorMode,
  FontStyle,
  ResponseFont,
  SkyboSettings,
  SpeechSpeed,
  VoicePreset,
} from '../types/skybo';
import { LegalDocType } from './LegalModal';

type SettingsSubPage =
  | 'root'
  | 'profile'
  | 'plan'
  | 'notifications'
  | 'focus'
  | 'privacy'
  | 'sharing'
  | 'capabilities'
  | 'connectors'
  | 'voice';

interface SettingsViewProps {
  settings: SkyboSettings;
  onUpdateSettings: (patch: Partial<SkyboSettings>) => void;
  onResetSettings: () => void;
  user: User | null;
  authBusy: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  shareUrl: string | null;
  onClearAllChats: () => Promise<void>;
  onExportAllChats: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
  onOpenFounders: () => void;
  onOpenWebsiteEditor: () => void;
  onTriggerHaptic: () => void;
  speakText: (text: string) => boolean;
}

const VOICE_PRESETS: { id: VoicePreset; label: string }[] = [
  { id: 'buttery', label: 'Buttery' },
  { id: 'airy', label: 'Airy' },
  { id: 'mellow', label: 'Mellow' },
  { id: 'glassy', label: 'Glassy' },
  { id: 'rounded', label: 'Rounded' },
];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
        checked ? 'bg-[var(--skybo-accent-bg)]' : 'bg-[var(--skybo-elevated)] border border-[var(--skybo-border)]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full transition-transform duration-200 ${
          checked
            ? 'translate-x-5 bg-[var(--skybo-accent-text)]'
            : 'translate-x-0 bg-[var(--skybo-muted)]'
        }`}
      />
    </button>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
  user,
  authBusy,
  onSignInGoogle,
  onSignOutGoogle,
  shareUrl,
  onClearAllChats,
  onExportAllChats,
  onOpenLegal,
  onOpenFounders,
  onOpenWebsiteEditor,
  onTriggerHaptic,
  speakText,
}: SettingsViewProps) {
  const [subPage, setSubPage] = useState<SettingsSubPage>('root');
  const [infoOpen, setInfoOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const notifySaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2200);
  };

  const renderRowButton = (
    icon: typeof UserCircle,
    label: string,
    target: SettingsSubPage,
    detail?: string
  ) => {
    const Icon = icon;
    return (
      <button
        type="button"
        onClick={() => {
          onTriggerHaptic();
          setSubPage(target);
        }}
        className="w-full min-h-[54px] flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--skybo-card)] transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon size={19} className="text-[var(--skybo-text)] shrink-0" />
          <div className="min-w-0">
            <p className="body-2 text-[var(--skybo-text)]">{label}</p>
            {detail && <p className="caption-5 text-[var(--skybo-muted)] truncate">{detail}</p>}
          </div>
        </div>
        <CaretRight size={16} className="text-[var(--skybo-muted)] shrink-0" />
      </button>
    );
  };

  if (subPage !== 'root') {
    const titles: Record<Exclude<SettingsSubPage, 'root'>, string> = {
      profile: 'Profile',
      plan: 'Plan',
      notifications: 'Notifications',
      focus: 'Time and focus',
      privacy: 'Privacy',
      sharing: 'Sharing',
      capabilities: 'Capabilities',
      connectors: 'Connectors',
      voice: 'Voice and dictation',
    };

    return (
      <div className="flex flex-col h-full w-full max-w-[720px] mx-auto px-4 md:px-6 pt-4 pb-16 overflow-y-auto skybo-scroll">
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={() => setSubPage('root')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] cursor-pointer"
            aria-label="Back to settings"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="heading-5 text-[var(--skybo-text)] flex-1">{titles[subPage]}</h1>
          {savedNotice && <span className="caption-4 text-[var(--skybo-muted)]">{savedNotice}</span>}
        </div>

        {subPage === 'profile' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-3 py-2">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border border-[var(--skybo-border)]"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[var(--skybo-card)] border border-[var(--skybo-border)] flex items-center justify-center heading-4 text-[var(--skybo-text)]">
                  {(settings.nickname || settings.fullName || user?.email || 'S').charAt(0).toUpperCase()}
                </div>
              )}
              <p className="caption-4 text-[var(--skybo-muted)]">
                {user ? user.email : 'Local browser profile'}
              </p>
            </div>

            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="caption-4 text-[var(--skybo-muted)]">Full name</span>
                <input
                  type="text"
                  value={settings.fullName}
                  onChange={(e) => onUpdateSettings({ fullName: e.target.value })}
                  placeholder={user?.displayName || 'Your full name'}
                  className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="caption-4 text-[var(--skybo-muted)]">Nickname</span>
                <input
                  type="text"
                  value={settings.nickname}
                  onChange={(e) => onUpdateSettings({ nickname: e.target.value })}
                  placeholder="Skybo calls you by your nickname"
                  className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="caption-4 text-[var(--skybo-muted)]">
                  How you would like Skybo to respond
                </span>
                <textarea
                  rows={3}
                  value={settings.customInstructions}
                  maxLength={1000}
                  onChange={(e) => onUpdateSettings({ customInstructions: e.target.value })}
                  placeholder="Your preferences will apply to all conversations."
                  className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 resize-none focus:outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => {
                onResetSettings();
                notifySaved('Preferences reset');
              }}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-sm hover:bg-[var(--skybo-card)] cursor-pointer"
            >
              <Trash size={16} />
              <span>Reset local preferences</span>
            </button>
          </div>
        )}

        {subPage === 'plan' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 flex items-center justify-between">
              <span className="title-2 text-[var(--skybo-text)]">Account plan</span>
              <span className="caption-2 text-[var(--skybo-muted)]">Free forever</span>
            </div>
            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 flex flex-col gap-2">
              <p className="title-3 text-[var(--skybo-text)]">Included with Skybo</p>
              <p className="body-6 text-[var(--skybo-muted)]">
                All three intelligence modes (Skybo 1.0 Fast, Skybo 2.0 Balanced, Skybo 3.0 Deep), live Google Search answers, Projects, Code workspace, Artifacts, and the editable Website builder are unlocked at zero cost.
              </p>
            </div>
          </div>
        )}

        {subPage === 'notifications' && (
          <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Replies</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Show a brief completion notice when replies finish.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle reply notifications"
                checked={settings.notifyReplies}
                onChange={(v) => onUpdateSettings({ notifyReplies: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Product updates</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Show notes when new Skybo modes or tools are added.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle product updates"
                checked={settings.notifyUpdates}
                onChange={(v) => onUpdateSettings({ notifyUpdates: v })}
              />
            </div>
          </div>
        )}

        {subPage === 'focus' && (
          <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Break reminders</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Get a gentle nudge to take a break during long sessions.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle break reminders"
                checked={settings.breakReminders}
                onChange={(v) => onUpdateSettings({ breakReminders: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Quiet hours</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Silence completion notices and voice alerts.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle quiet hours"
                checked={settings.quietHours}
                onChange={(v) => onUpdateSettings({ quietHours: v })}
              />
            </div>
          </div>
        )}

        {subPage === 'privacy' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 flex flex-col gap-2">
              <p className="title-3 text-[var(--skybo-text)]">Data & storage</p>
              <p className="body-6 text-[var(--skybo-muted)]">
                Your chats stay saved locally on your device, and sync securely to your private Firebase account when connected with Google.
              </p>
            </div>

            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
              <button
                type="button"
                onClick={() => {
                  onExportAllChats();
                  notifySaved('Chats exported');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-[var(--skybo-card)] text-left cursor-pointer"
              >
                <span className="body-2 text-[var(--skybo-text)]">Export all chat history (JSON)</span>
                <DownloadSimple size={18} className="text-[var(--skybo-muted)]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  void onClearAllChats();
                  notifySaved('All chats cleared');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-[var(--skybo-card)] text-left cursor-pointer"
              >
                <span className="body-2 text-[var(--skybo-text)]">Clear all chat conversations</span>
                <Trash size={18} className="text-[var(--skybo-muted)]" />
              </button>
            </div>
          </div>
        )}

        {subPage === 'sharing' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="title-3 text-[var(--skybo-text)]">Shared website link</p>
                <button
                  type="button"
                  onClick={onOpenWebsiteEditor}
                  className="caption-4 text-[var(--skybo-text)] underline cursor-pointer"
                >
                  Edit website
                </button>
              </div>
              {shareUrl ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label="Your shared website link"
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] caption-5 text-[var(--skybo-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(shareUrl);
                      setCopiedShare(true);
                      setTimeout(() => setCopiedShare(false), 1800);
                    }}
                    className="px-3 py-2 rounded-xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm cursor-pointer"
                  >
                    {copiedShare ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ) : (
                <p className="body-6 text-[var(--skybo-muted)]">
                  Connect with Google to publish and share a custom Skybo website URL.
                </p>
              )}
            </div>

            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Always start in a new chat</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Open links and prompts in a fresh conversation thread.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle always share to a new chat"
                checked={settings.alwaysShareNewChat}
                onChange={(v) => onUpdateSettings({ alwaysShareNewChat: v })}
              />
            </div>
          </div>
        )}

        {subPage === 'capabilities' && (
          <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Always connect with Google Search</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Connect AI answers directly to live Google Search and source links.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle Google Search grounding"
                checked={settings.alwaysConnectGoogleSearch}
                onChange={(v) => onUpdateSettings({ alwaysConnectGoogleSearch: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Interactive artifacts</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Allow saving HTML pages and code blocks directly into Artifacts.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle artifacts"
                checked={settings.enableArtifacts}
                onChange={(v) => onUpdateSettings({ enableArtifacts: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Code workspace</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Enable Skybo 3.0 code formatting and snippet collection.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle code execution"
                checked={settings.enableCodeExecution}
                onChange={(v) => onUpdateSettings({ enableCodeExecution: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="body-2 text-[var(--skybo-text)]">Memory across messages</p>
                <p className="caption-5 text-[var(--skybo-muted)]">
                  Include recent conversation turns when answering follow up questions.
                </p>
              </div>
              <ToggleSwitch
                label="Toggle conversation memory"
                checked={settings.rememberContext}
                onChange={(v) => onUpdateSettings({ rememberContext: v })}
              />
            </div>
          </div>
        )}

        {subPage === 'connectors' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="body-2 text-[var(--skybo-text)]">Google Search + AI</p>
                  <p className="caption-5 text-[var(--skybo-muted)]">
                    Connected automatically for live web answers and citations.
                  </p>
                </div>
                <span className="caption-3 text-[var(--skybo-text)]">Connected</span>
              </div>

              <div className="flex items-center justify-between p-4 gap-3">
                <div>
                  <p className="body-2 text-[var(--skybo-text)]">Google Account & Firebase</p>
                  <p className="caption-5 text-[var(--skybo-muted)]">
                    {user ? `Signed in as ${user.email}` : 'Sync chats and custom website'}
                  </p>
                </div>
                {user ? (
                  <span className="caption-3 text-[var(--skybo-text)]">Connected</span>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void onSignInGoogle()}
                    className="px-3 py-1.5 rounded-lg bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm cursor-pointer"
                  >
                    Connect
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between p-4 gap-3">
                <div>
                  <p className="body-2 text-[var(--skybo-text)]">Live Website Editor</p>
                  <p className="caption-5 text-[var(--skybo-muted)]">
                    Anyone can edit and customize their Skybo website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWebsiteEditor}
                  className="px-3 py-1.5 rounded-lg bg-[var(--skybo-card)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm cursor-pointer"
                >
                  Open
                </button>
              </div>
            </div>
          </div>
        )}

        {subPage === 'voice' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="caption-4 text-[var(--skybo-muted)] mb-2.5">Voice mode</p>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {VOICE_PRESETS.map((preset) => {
                  const active = settings.voicePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onTriggerHaptic();
                        onUpdateSettings({ voicePreset: preset.id });
                      }}
                      className={`min-w-[110px] h-24 rounded-2xl border flex items-center justify-center title-4 transition-colors cursor-pointer shrink-0 ${
                        active
                          ? 'bg-[var(--skybo-card)] border-[var(--skybo-text)] text-[var(--skybo-text)]'
                          : 'bg-[var(--skybo-panel)] border-[var(--skybo-border)] text-[var(--skybo-muted)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  const ok = speakText(
                    `Skybo voice mode ${settings.voicePreset} is active and ready.`
                  );
                  if (!ok) notifySaved('Speech playback unavailable in this browser');
                }}
                className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--skybo-panel)] border border-[var(--skybo-border)] caption-4 text-[var(--skybo-text)] cursor-pointer"
              >
                <SpeakerHigh size={15} />
                <span>Test voice</span>
              </button>
            </div>

            <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)]">
              <label className="flex items-center justify-between p-4 gap-3">
                <span className="body-2 text-[var(--skybo-text)]">Language</span>
                <select
                  value={settings.voiceLanguage}
                  onChange={(e) => onUpdateSettings({ voiceLanguage: e.target.value })}
                  className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                </select>
              </label>

              <label className="flex items-center justify-between p-4 gap-3">
                <span className="body-2 text-[var(--skybo-text)]">Speed</span>
                <select
                  value={settings.speechSpeed}
                  onChange={(e) => onUpdateSettings({ speechSpeed: e.target.value as SpeechSpeed })}
                  className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
                >
                  <option value="slow">Slow</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>
              </label>

              <label className="flex items-center justify-between p-4 gap-3">
                <span className="body-2 text-[var(--skybo-text)]">Dictation language</span>
                <select
                  value={settings.dictationLanguage}
                  onChange={(e) => onUpdateSettings({ dictationLanguage: e.target.value })}
                  className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
                >
                  <option value="auto">Auto</option>
                  <option value="en-IN">English (India)</option>
                  <option value="en-US">English (US)</option>
                </select>
              </label>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col h-full w-full max-w-[720px] mx-auto px-4 md:px-6 pt-4 pb-16 overflow-y-auto skybo-scroll">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="heading-3 text-[var(--skybo-text)]">Settings</h1>
        <div className="relative">
          <button
            type="button"
            aria-label="About Skybo"
            onClick={() => setInfoOpen((prev) => !prev)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] cursor-pointer"
          >
            <Info size={19} />
          </button>

          {infoOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] shadow-2xl p-2 z-30 flex flex-col gap-1">
              <div className="px-3 py-2 caption-5 text-[var(--skybo-muted)] border-b border-[var(--skybo-border)]">
                Skybo · Free AI Workspace
              </div>
              <button
                type="button"
                onClick={() => {
                  setInfoOpen(false);
                  onOpenFounders();
                }}
                className="px-3 py-2 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                Founders (8 builders)
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoOpen(false);
                  onOpenLegal('privacy');
                }}
                className="px-3 py-2 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoOpen(false);
                  onOpenLegal('terms');
                }}
                className="px-3 py-2 rounded-xl hover:bg-[var(--skybo-card)] text-left caption-2 text-[var(--skybo-text)] cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Account banner */}
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 flex items-center justify-between gap-3 mb-6">
        {user ? (
          <>
            <div className="min-w-0">
              <p className="body-2 text-[var(--skybo-text)] truncate">
                {user.email || user.displayName}
              </p>
              <p className="caption-5 text-[var(--skybo-muted)]">Connected with Google</p>
            </div>
            <span className="caption-3 text-[var(--skybo-muted)] shrink-0">Free</span>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <p className="body-2 text-[var(--skybo-text)]">Connect with Google</p>
              <p className="caption-5 text-[var(--skybo-muted)]">
                Sync chats and your custom website across devices
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignInGoogle()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-xsm cursor-pointer shrink-0"
            >
              <GoogleLogo size={14} weight="bold" />
              <span>{authBusy ? 'Connecting...' : 'Connect'}</span>
            </button>
          </>
        )}
      </div>

      {/* Account Section */}
      <p className="caption-3 text-[var(--skybo-muted)] mb-2 px-1">Account</p>
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)] overflow-hidden mb-6">
        {renderRowButton(UserCircle, 'Profile', 'profile', settings.nickname || 'Name and response style')}
        {renderRowButton(CurrencyDollar, 'Plan', 'plan', 'Free forever · All 3 modes')}
        {renderRowButton(Bell, 'Notifications', 'notifications')}
        {renderRowButton(Clock, 'Time and focus', 'focus')}
        {renderRowButton(ShieldCheck, 'Privacy', 'privacy')}
        {renderRowButton(ShareNetwork, 'Sharing', 'sharing')}
      </div>

      {/* App Section */}
      <p className="caption-3 text-[var(--skybo-muted)] mb-2 px-1">App</p>
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl divide-y divide-[var(--skybo-border)] overflow-hidden mb-6">
        {renderRowButton(Sparkle, 'Capabilities', 'capabilities', 'Google Search · Artifacts · Code')}
        {renderRowButton(Plug, 'Connectors', 'connectors', 'Google AI · Firebase · Website Editor')}
        {renderRowButton(Microphone, 'Voice and dictation', 'voice', `${settings.voicePreset} · ${settings.speechSpeed}`)}

        <label className="w-full min-h-[54px] flex items-center justify-between gap-3 px-4 py-3 cursor-pointer">
          <div className="flex items-center gap-3">
            <LinkIcon size={19} className="text-[var(--skybo-text)] shrink-0" />
            <div>
              <p className="body-2 text-[var(--skybo-text)]">Default tab</p>
              <p className="caption-5 text-[var(--skybo-muted)] capitalize">{settings.defaultTab}</p>
            </div>
          </div>
          <select
            value={settings.defaultTab}
            onChange={(e) =>
              onUpdateSettings({ defaultTab: e.target.value as 'chats' | 'projects' | 'artifacts' })
            }
            className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
          >
            <option value="chats">Chats</option>
            <option value="projects">Projects</option>
            <option value="artifacts">Artifacts</option>
          </select>
        </label>

        <div className="w-full min-h-[54px] flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Vibrate size={19} className="text-[var(--skybo-text)] shrink-0" />
            <span className="body-2 text-[var(--skybo-text)]">Haptic feedback</span>
          </div>
          <ToggleSwitch
            label="Toggle haptic feedback"
            checked={settings.hapticFeedback}
            onChange={(v) => onUpdateSettings({ hapticFeedback: v })}
          />
        </div>
      </div>

      {/* Appearance Section */}
      <p className="caption-3 text-[var(--skybo-muted)] mb-2 px-1">Appearance</p>
      <div className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-4 flex flex-col gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Palette size={18} className="text-[var(--skybo-text)]" />
            <span className="body-2 text-[var(--skybo-text)]">Chatbot colors</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'sky-blue',
                  label: 'Sky Blue',
                  bgStyle: 'linear-gradient(135deg, #0c4a6e 0%, #38bdf8 55%, #e0f2fe 100%)',
                  bubbleUser: '#e2f0ff',
                  bubbleAi: '#ffffff',
                },
                {
                  id: 'ocean',
                  label: 'Ocean Navy',
                  bgStyle: 'linear-gradient(135deg, #060d1f 0%, #1d4ed8 100%)',
                  bubbleUser: '#2563eb',
                  bubbleAi: '#0f1c36',
                },
                {
                  id: 'minimal',
                  label: 'Minimal',
                  bgStyle: 'linear-gradient(135deg, #161615 0%, #2b2b28 100%)',
                  bubbleUser: '#3a3a36',
                  bubbleAi: '#1f1f1d',
                },
              ] as {
                id: ChatThemeId;
                label: string;
                bgStyle: string;
                bubbleUser: string;
                bubbleAi: string;
              }[]
            ).map((opt) => {
              const active = settings.chatTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onTriggerHaptic();
                    onUpdateSettings({ chatTheme: opt.id });
                  }}
                  className={`flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--skybo-text)] bg-[var(--skybo-card)]'
                      : 'border-[var(--skybo-border)] bg-[var(--skybo-bg)]'
                  }`}
                >
                  <div
                    className="w-full h-14 rounded-xl border border-[var(--skybo-border)] p-1.5 flex flex-col justify-between overflow-hidden"
                    style={{ background: opt.bgStyle }}
                  >
                    <span
                      className="self-end w-8 h-2.5 rounded-full"
                      style={{ backgroundColor: opt.bubbleUser }}
                    />
                    <span
                      className="self-start w-10 h-2.5 rounded-full"
                      style={{ backgroundColor: opt.bubbleAi }}
                    />
                  </div>
                  <span className="caption-4 text-[var(--skybo-text)]">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--skybo-border)]">
          <div className="flex items-center gap-2 mb-3">
            <Eye size={18} className="text-[var(--skybo-text)]" />
            <span className="body-2 text-[var(--skybo-text)]">Color mode</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(['light', 'dark', 'system'] as ColorMode[]).map((modeOption) => {
              const active = settings.colorMode === modeOption;
              return (
                <button
                  key={modeOption}
                  type="button"
                  onClick={() => {
                    onTriggerHaptic();
                    onUpdateSettings({ colorMode: modeOption });
                  }}
                  className={`flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--skybo-text)] bg-[var(--skybo-card)]'
                      : 'border-[var(--skybo-border)] bg-[var(--skybo-bg)]'
                  }`}
                >
                  <div
                    className={`w-full h-12 rounded-xl border border-[var(--skybo-border)] flex items-center justify-center ${
                      modeOption === 'light'
                        ? 'bg-[#f5f5f3] text-[#111110]'
                        : modeOption === 'dark'
                          ? 'bg-[#161615] text-[#f5f5f3]'
                          : 'bg-gradient-to-br from-[#f5f5f3] via-[#f5f5f3] to-[#161615] text-[#111110]'
                    }`}
                  >
                    {active && <Check size={16} weight="bold" />}
                  </div>
                  <span className="caption-4 text-[var(--skybo-text)] capitalize">
                    {modeOption}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--skybo-border)]">
          <span className="body-2 text-[var(--skybo-text)]">Font style</span>
          <select
            value={settings.fontStyle}
            onChange={(e) => onUpdateSettings({ fontStyle: e.target.value as FontStyle })}
            className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
          >
            <option value="default">Default (Manrope)</option>
            <option value="system">System</option>
            <option value="mono">Monospace</option>
          </select>
        </label>

        <label className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--skybo-border)]">
          <span className="body-2 text-[var(--skybo-text)]">Response font</span>
          <select
            value={settings.responseFont}
            onChange={(e) => onUpdateSettings({ responseFont: e.target.value as ResponseFont })}
            className="bg-[var(--skybo-bg)] border border-[var(--skybo-border)] rounded-lg px-2.5 py-1.5 caption-4 text-[var(--skybo-text)]"
          >
            <option value="match">Match interface</option>
            <option value="serif">Editorial Serif</option>
            <option value="mono">Monospace</option>
          </select>
        </label>
      </div>

      {/* Sign out / Sign in */}
      {user ? (
        <button
          type="button"
          disabled={authBusy}
          onClick={() => void onSignOutGoogle()}
          className="w-full min-h-[50px] flex items-center gap-3 px-4 py-3 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] text-[var(--skybo-text)] hover:bg-[var(--skybo-card)] cursor-pointer"
        >
          <SignOut size={19} />
          <span className="body-2">Sign out</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={authBusy}
          onClick={() => void onSignInGoogle()}
          className="w-full min-h-[50px] flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-sm cursor-pointer"
        >
          <GoogleLogo size={17} weight="bold" />
          <span>Connect with Google</span>
        </button>
      )}
    </div>
  );
}
