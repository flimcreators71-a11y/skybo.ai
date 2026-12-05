import { useEffect, useState } from 'react';
import { SkyboLogo } from './SkyboLogo';

interface NavbarProps {
  brandName: string;
  activeSection: string;
  onStartChat: () => void;
  onNavigateHome: () => void;
}

const NAV_LINKS = [
  { id: 'benefits', label: 'Benefits' },
  { id: 'how', label: 'How it works' },
  { id: 'modes', label: 'Modes' },
  { id: 'faq', label: 'FAQ' },
  { id: 'founders', label: 'Founders' },
];

export function Navbar({ brandName, activeSection, onStartChat, onNavigateHome }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <header className="fixed top-4 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center justify-between gap-8 bg-[#181818]/85 backdrop-blur-md border border-[#313131] rounded-2xl p-2 max-w-full"
        >
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigateHome();
            }}
            className="flex items-center gap-2 px-2 py-1 rounded-lg text-white whitespace-nowrap shrink-0 transition-opacity duration-300 skybo-ease hover:opacity-80"
          >
            <SkyboLogo className="w-5 h-5 text-white shrink-0" />
            <span className="title-3 font-semibold tracking-tight">{brandName}</span>
          </a>

          {/* Zone 2: Concise single-line text links */}
          <div className="hidden md:flex items-center gap-2">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(link.id);
                  }}
                  aria-current={isActive ? 'location' : undefined}
                  className={`px-3 py-2 rounded-lg title-4 whitespace-nowrap shrink-0 transition-colors duration-300 skybo-ease ${
                    isActive
                      ? 'bg-[#272727] text-white'
                      : 'text-[#B9B9B9] hover:text-white hover:bg-[#1F1F1F]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>

          {/* Zone 3: Single primary action + mobile drawer toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartChat();
              }}
              className="px-3 py-2 rounded-lg bg-white text-black button-sm transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              Start free
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden relative w-10 h-10 flex items-center justify-center rounded-lg bg-[#1F1F1F] border border-[#313131] text-white transition-transform duration-300 skybo-ease active:scale-[0.98] cursor-pointer"
            >
              <span className="sr-only">{mobileOpen ? 'Close menu' : 'Open menu'}</span>
              <span
                className={`absolute w-4 h-0.5 bg-white rounded-full transition-transform duration-500 skybo-ease ${
                  mobileOpen ? 'translate-y-0 rotate-45' : '-translate-y-1.5 rotate-0'
                }`}
              />
              <span
                className={`absolute w-4 h-0.5 bg-white rounded-full transition-transform duration-500 skybo-ease ${
                  mobileOpen ? 'translate-y-0 -rotate-45' : 'translate-y-1.5 rotate-0'
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Full-height mobile navigation overlay */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-40 md:hidden bg-[#000000]/95 backdrop-blur-xl transition-opacity duration-500 skybo-ease ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex flex-col justify-between h-full px-6 pt-24 pb-10">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link, index) => {
              const delayMs = Math.min(index * 60, 400);
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(link.id);
                  }}
                  style={{
                    transitionDelay: mobileOpen ? `${delayMs}ms` : '0ms',
                  }}
                  className={`px-4 py-4 rounded-xl heading-4 border transition-all duration-500 skybo-ease ${
                    mobileOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                  } ${
                    isActive
                      ? 'bg-[#272727] border-[#313131] text-white'
                      : 'bg-[#181818] border-[#313131] text-[#B9B9B9] hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartChat();
            }}
            style={{
              transitionDelay: mobileOpen ? '240ms' : '0ms',
            }}
            className={`w-full px-3 py-3 rounded-xl bg-white text-black button-md transition-all duration-500 skybo-ease active:scale-[0.98] cursor-pointer ${
              mobileOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            Start chatting free
          </button>
        </div>
      </div>
    </>
  );
}
