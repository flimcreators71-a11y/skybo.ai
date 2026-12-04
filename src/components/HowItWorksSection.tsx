import { RevealSection } from './RevealSection';

const STEPS = [
  {
    number: '01',
    title: 'Pick a mode',
    description:
      'Choose Skybo 1.0 for instant replies, Skybo 2.0 for everyday balance, or Skybo 3.0 for deep reasoning.',
  },
  {
    number: '02',
    title: 'Ask in plain words',
    description:
      'Type any question, paste notes to summarize, or drop in code you want explained or improved.',
  },
  {
    number: '03',
    title: 'Copy, export, or switch',
    description:
      'Grab code snippets in one click, export the full thread as text, or change modes for follow up questions.',
  },
];

export function HowItWorksSection() {
  return (
    <RevealSection id="how" className="py-20 px-6 scroll-mt-24">
      <div className="max-w-[1100px] mx-auto">
        <div className="max-w-[680px]">
          <p className="caption-2 text-[#9B9B9B] mb-3">How it works</p>
          <h2 className="heading-2 text-white">Three steps from question to answer</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="bg-[#181818] border border-[#313131] rounded-2xl p-8 flex flex-col gap-4"
            >
              <span className="caption-1 font-mono text-[#9B9B9B] tabular-nums">
                {step.number}
              </span>
              <h3 className="title-1 text-white">{step.title}</h3>
              <p className="body-3 text-[#B9B9B9]">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
