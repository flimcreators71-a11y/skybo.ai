import { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { SKYBO_MODES, SkyboModeId } from '../types/skybo';
import { SiteConfig } from '../types/siteConfig';
import { RevealSection } from './RevealSection';

interface ModesSectionProps {
  activeMode: SkyboModeId;
  onSelectMode: (mode: SkyboModeId) => void;
  siteConfig: SiteConfig;
}

export function ModesSection({ activeMode, onSelectMode, siteConfig }: ModesSectionProps) {
  const [previewMode, setPreviewMode] = useState<SkyboModeId>('2.0');

  const resolvedModes = SKYBO_MODES.map((m) => {
    if (m.id === '1.0') {
      return { ...m, name: siteConfig.mode1Title, summary: siteConfig.mode1Desc };
    }
    if (m.id === '2.0') {
      return { ...m, name: siteConfig.mode2Title, summary: siteConfig.mode2Desc };
    }
    return { ...m, name: siteConfig.mode3Title, summary: siteConfig.mode3Desc };
  });

  const selectedSample =
    resolvedModes.find((m) => m.id === previewMode) ?? resolvedModes[1];

  return (
    <RevealSection id="modes" className="py-20 px-6 scroll-mt-24">
      <div className="max-w-[1100px] mx-auto">
        <div className="max-w-[680px]">
          <p className="caption-2 text-[#9B9B9B] mb-3">Three modes</p>
          <h2 className="heading-2 text-white">
            One workspace. Three distinct levels of thinking.
          </h2>
          <p className="body-3 text-[#B9B9B9] mt-4">
            Every mode is free to use. Switch anytime depending on whether you need a rapid answer or careful reasoning.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          {resolvedModes.map((item) => {
            const isCurrent = activeMode === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-2xl p-8 bg-[#181818] border flex flex-col justify-between gap-8 ${
                  isCurrent ? 'border-white' : 'border-[#313131]'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <p className="caption-2 text-[#9B9B9B]">
                    {item.label} · {item.speedNote}
                  </p>
                  <h3 className="heading-4 text-white">{item.name}</h3>
                  <p className="body-3 text-[#B9B9B9]">{item.summary}</p>
                  <p className="caption-2 text-[#9B9B9B] pt-2">
                    Best for: {item.bestFor}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMode(item.id)}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg button-md transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                    isCurrent
                      ? 'bg-white text-black'
                      : 'bg-[#272727] border border-[#313131] text-white hover:bg-[#313131]'
                  }`}
                >
                  <span>Use {item.name}</span>
                  <ArrowRight size={16} weight="bold" />
                </button>
              </article>
            );
          })}
        </div>

        {/* Sample output comparison block adjacent to the mode claims */}
        <div className="mt-10 bg-[#181818] border border-[#313131] rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6">
            <div>
              <h3 className="title-1 text-white">Inspect sample outputs by mode</h3>
              <p className="body-6 text-[#9B9B9B] mt-1">
                See how each mode shapes its answer for its core task.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#1F1F1F] border border-[#313131] rounded-xl w-fit">
              {resolvedModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewMode(m.id)}
                  className={`px-3 py-2 rounded-lg button-xsm transition-colors duration-200 cursor-pointer ${
                    previewMode === m.id
                      ? 'bg-white text-black'
                      : 'text-[#B9B9B9] hover:text-white hover:bg-[#272727]'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#000000] border border-[#313131] rounded-xl p-4">
              <p className="caption-4 text-[#9B9B9B] mb-2">Sample prompt</p>
              <p className="body-5 text-white">{selectedSample.samplePrompt}</p>
            </div>
            <div className="bg-[#000000] border border-[#313131] rounded-xl p-4">
              <p className="caption-4 text-[#9B9B9B] mb-2">
                {selectedSample.name} output style
              </p>
              <p className="body-6 text-[#B9B9B9] whitespace-pre-wrap">
                {selectedSample.sampleOutput}
              </p>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
