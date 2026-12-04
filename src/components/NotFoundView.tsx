import { ArrowLeft } from '@phosphor-icons/react';
import { SkyboLogo } from './SkyboLogo';

interface NotFoundViewProps {
  onGoHome: () => void;
}

export function NotFoundView({ onGoHome }: NotFoundViewProps) {
  return (
    <main className="min-h-screen bg-[#000000] text-white flex items-center justify-center px-6">
      <div className="max-w-[520px] w-full bg-[#181818] border border-[#313131] rounded-2xl p-8 text-center">
        <div className="flex justify-center mb-4">
          <SkyboLogo className="w-8 h-8 text-white" />
        </div>
        <p className="caption-2 text-[#9B9B9B] mb-2">Error 404</p>
        <h1 className="heading-3 text-white mb-3">Page not found</h1>
        <p className="body-3 text-[#B9B9B9] mb-8">
          The route you opened does not exist on Skybo. Return to the main workspace to start chatting.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-black button-md transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <ArrowLeft size={16} weight="bold" />
          <span>Back to Skybo</span>
        </button>
      </div>
    </main>
  );
}
