import { RevealSection } from './RevealSection';

interface FounderItem {
  index: string;
  name: string;
  subtitle: string;
}

const FOUNDERS: FounderItem[] = [
  {
    index: '01',
    name: 'Vemula Nikhil',
    subtitle: 'Founder',
  },
  {
    index: '02',
    name: 'Dara Shaurya',
    subtitle: 'Founder',
  },
  {
    index: '03',
    name: 'Lucky',
    subtitle: 'Founder',
  },
  {
    index: '04',
    name: 'Ganesh',
    subtitle: 'Founder',
  },
  {
    index: '05',
    name: 'Arjun',
    subtitle: 'Founder',
  },
  {
    index: '06',
    name: 'Pranav',
    subtitle: 'Founder',
  },
  {
    index: '07',
    name: 'Ketan',
    subtitle: 'Founder · Nickname: Katan',
  },
  {
    index: '08',
    name: 'Aadityaa',
    subtitle: 'Founder',
  },
];

interface FoundersSectionProps {
  variant?: 'website' | 'workspace';
}

export function FoundersSection({ variant = 'website' }: FoundersSectionProps) {
  const isWorkspace = variant === 'workspace';
  return (
    <RevealSection
      id="founders"
      className={
        isWorkspace
          ? 'py-6 px-4 md:px-6 max-w-[960px] mx-auto w-full h-full overflow-y-auto skybo-scroll'
          : 'py-20 px-6 scroll-mt-24'
      }
    >
      <div className="max-w-[1100px] mx-auto">
        <div className="max-w-[680px]">
          <p className={`caption-2 mb-3 ${isWorkspace ? 'text-[var(--skybo-muted)]' : 'text-[#9B9B9B]'}`}>
            Founders
          </p>
          <h2 className={`heading-2 ${isWorkspace ? 'text-[var(--skybo-text)]' : 'text-white'}`}>
            Built by the people behind Skybo
          </h2>
          <p className={`body-3 mt-4 ${isWorkspace ? 'text-[var(--skybo-muted)]' : 'text-[#B9B9B9]'}`}>
            Eight founders working together to keep fast AI modes simple, useful, and free to use.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8 pb-8">
          {FOUNDERS.map((founder) => (
            <article
              key={founder.index}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-6 transition-colors duration-300 skybo-ease ${
                isWorkspace
                  ? 'bg-[var(--skybo-panel)] border border-[var(--skybo-border)] hover:bg-[var(--skybo-card)]'
                  : 'bg-[#181818] border border-[#313131] hover:bg-[#1F1F1F]'
              }`}
            >
              <span
                className={`caption-4 font-mono tabular-nums ${
                  isWorkspace ? 'text-[var(--skybo-muted)]' : 'text-[#9B9B9B]'
                }`}
              >
                {founder.index}
              </span>
              <div className="flex flex-col gap-1.5">
                <h3 className={`title-1 ${isWorkspace ? 'text-[var(--skybo-text)]' : 'text-white'}`}>
                  {founder.name}
                </h3>
                <p className={`caption-2 ${isWorkspace ? 'text-[var(--skybo-muted)]' : 'text-[#9B9B9B]'}`}>
                  {founder.subtitle}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
