import { useEffect, useRef, useState } from 'react';
import { BenefitsSection } from './components/BenefitsSection';
import { FaqSection } from './components/FaqSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { Footer } from './components/Footer';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LegalDocType, LegalModal } from './components/LegalModal';
import { ModesSection } from './components/ModesSection';
import { Navbar } from './components/Navbar';
import { NotFoundView } from './components/NotFoundView';
import { SkyboChatStudio } from './components/SkyboChatStudio';
import { TaglineRevealSection } from './components/TaglineRevealSection';
import { SkyboModeId } from './types/skybo';

const MODE_STORAGE_KEY = 'skybo_active_mode_v1';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [activeMode, setActiveMode] = useState<SkyboModeId>(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === '1.0' || saved === '2.0' || saved === '3.0') {
        return saved;
      }
    } catch {
      // Ignore storage read failure
    }
    return '2.0';
  });

  const [activeSection, setActiveSection] = useState<string>('benefits');
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, activeMode);
    } catch {
      // Ignore storage write failure
    }
  }, [activeMode]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const sectionIds = ['benefits', 'how', 'modes', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [pathname]);

  const scrollToChatAndFocus = () => {
    const chatEl = document.getElementById('chat');
    if (chatEl) {
      chatEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => chatInputRef.current?.focus(), 350);
    }
  };

  const handleSelectModeFromSection = (mode: SkyboModeId) => {
    setActiveMode(mode);
    scrollToChatAndFocus();
  };

  const handleGoHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      setPathname('/');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (pathname !== '/' && pathname !== '/index.html') {
    return <NotFoundView onGoHome={handleGoHome} />;
  }

  return (
    <div id="top" className="min-h-screen bg-[#000000] text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-black button-sm"
      >
        Skip to content
      </a>

      <Navbar
        activeSection={activeSection}
        onStartChat={scrollToChatAndFocus}
        onNavigateHome={handleGoHome}
      />

      <main id="main-content">
        {/* Hero Section */}
        <header className="pt-28 pb-16 md:pt-36 md:pb-20 px-6 text-center">
          <div className="max-w-[1100px] mx-auto">
            <p className="caption-2 text-[#9B9B9B]">
              Free forever · No credit card · Three Skybo modes
            </p>

            <h1 className="heading-1 hero-heading-gradient max-w-[680px] mx-auto mt-6">
              Ask anything.
              <br />
              Get a clear answer.
            </h1>

            <p className="body-3 text-[#B9B9B9] max-w-[680px] mx-auto mt-6">
              Skybo is a free AI chat workspace for students, creators, and builders. Pick speed, balance, or deep reasoning and get answers right in your browser.
            </p>

            <div className="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={scrollToChatAndFocus}
                className="px-4 py-2 rounded-lg bg-white text-black button-md transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                Start chatting free
              </button>
              <p className="caption-2 text-[#9B9B9B]">
                Chats stay saved locally in your browser · Zero account required
              </p>
            </div>

            <div className="mt-10">
              <SkyboChatStudio
                mode={activeMode}
                onModeChange={setActiveMode}
                inputRef={chatInputRef}
              />
            </div>
          </div>
        </header>

        <BenefitsSection />

        <TaglineRevealSection />

        <HowItWorksSection />

        <ModesSection
          activeMode={activeMode}
          onSelectMode={handleSelectModeFromSection}
        />

        <FaqSection />

        <FinalCtaSection onStartChat={scrollToChatAndFocus} />
      </main>

      <Footer
        onOpenLegal={(doc) => setLegalDoc(doc)}
        onStartChat={scrollToChatAndFocus}
      />

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
