import { RevealSection } from './RevealSection';

const BENEFIT_ITEMS = [
  {
    span: 'md:col-span-2',
    kicker: 'Three modes in one thread',
    title: 'Match the model depth to the question in front of you',
    description:
      'Start with Skybo 1.0 when you want three quick video titles, then switch to Skybo 3.0 in the same chat when you need full step by step reasoning or working code.',
  },
  {
    span: 'md:col-span-1',
    kicker: 'Direct answers first',
    title: 'Short replies without padded intros',
    description:
      'Every mode leads with the actual answer instead of repeating your question back to you.',
  },
  {
    span: 'md:col-span-1',
    kicker: 'Built for daily creation',
    title: 'Study guides, scripts, and clean code',
    description:
      'Format code blocks with one click copying, plan video outlines, or break down tough class topics in seconds.',
  },
  {
    span: 'md:col-span-2',
    kicker: 'Local browser storage',
    title: 'Free forever with zero sign up friction',
    description:
      'Open Skybo and start typing right away. There is no account wall, no credit card prompt, and your recent chat history stays saved locally on your device.',
  },
];

export function BenefitsSection() {
  return (
    <RevealSection id="benefits" className="py-20 px-6 scroll-mt-24">
      <div className="max-w-[1100px] mx-auto">
        <div className="max-w-[680px]">
          <p className="caption-2 text-[#9B9B9B] mb-3">Why Skybo</p>
          <h2 className="heading-2 text-white">
            Speed when you want a spark. Depth when the problem is hard.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          {BENEFIT_ITEMS.map((item) => (
            <article
              key={item.title}
              className={`${item.span} bg-[#181818] border border-[#313131] rounded-2xl p-8 flex flex-col justify-between gap-6`}
            >
              <div className="flex flex-col gap-3">
                <p className="caption-2 text-[#9B9B9B]">{item.kicker}</p>
                <h3 className="title-1 text-white">{item.title}</h3>
              </div>
              <p className="body-3 text-[#B9B9B9]">{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
