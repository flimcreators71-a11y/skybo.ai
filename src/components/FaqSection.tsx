import { useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { RevealSection } from './RevealSection';

const FAQ_ITEMS = [
  {
    q: 'Is Skybo really free to use?',
    a: 'Yes. Skybo runs on our hosted server endpoint with zero subscription fees, no credit card, and no sign up wall.',
  },
  {
    q: 'What is Skybo 1.0 built for?',
    a: 'Skybo 1.0 is the fast mode for short replies, YouTube titles, social captions, definitions, and quick fixes.',
  },
  {
    q: 'When should I choose Skybo 2.0?',
    a: 'Skybo 2.0 is the balanced everyday mode for study explanations, email edits, summaries, and standard coding questions.',
  },
  {
    q: 'What makes Skybo 3.0 different?',
    a: 'Skybo 3.0 enables deep step by step reasoning for architecture decisions, multi file code, debugging, and detailed project plans.',
  },
  {
    q: 'Do I need to create an account or enter a key?',
    a: 'No. Open the page, pick a mode, and start chatting immediately.',
  },
  {
    q: 'Where are my conversations saved?',
    a: 'Your messages stay saved in your own browser storage on this device. You can export a transcript or clear your history at any time.',
  },
  {
    q: 'Can I switch modes inside the same conversation?',
    a: 'Yes. Switch between Skybo 1.0, 2.0, and 3.0 at the top of the chat box at any time while keeping your conversation context.',
  },
  {
    q: 'Does Skybo work well on mobile screens?',
    a: 'Yes. Every control, mode tab, and code block is built to fit cleanly down to 390px wide screens with no horizontal overflow.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <RevealSection id="faq" className="py-20 px-6 scroll-mt-24">
      <div className="max-w-[680px] mx-auto">
        <div className="text-center mb-10">
          <p className="caption-2 text-[#9B9B9B] mb-3">FAQ</p>
          <h2 className="heading-2 text-white">Questions, answered</h2>
        </div>

        <div className="flex flex-col gap-4">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="bg-[#181818] border border-[#313131] rounded-2xl p-6"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="title-2 text-white">{item.q}</span>
                  <span
                    className={`shrink-0 text-[#B9B9B9] transition-transform duration-300 skybo-ease ${
                      isOpen ? 'rotate-45 text-white' : 'rotate-0'
                    }`}
                  >
                    <Plus size={20} weight="bold" />
                  </span>
                </button>
                {isOpen && (
                  <p className="body-3 text-[#B9B9B9] mt-3">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
