import { SkyboLogo } from './SkyboLogo';
import { LegalDocType } from './LegalModal';

interface FooterProps {
  brandName: string;
  footerNote: string;
  onOpenLegal: (doc: LegalDocType) => void;
  onStartChat: () => void;
}

export function Footer({ brandName, footerNote, onOpenLegal, onStartChat }: FooterProps) {
  return (
    <footer className="py-12 px-6">
      <div className="max-w-[1100px] mx-auto">
        <div className="h-px bg-[#272727] mb-10" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <SkyboLogo className="w-5 h-5 text-white" />
            <span className="body-2 text-white">{brandName}</span>
            <span className="caption-2 text-[#9B9B9B]">· {footerNote}</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 caption-2 text-[#9B9B9B]">
            <button
              type="button"
              onClick={onStartChat}
              className="hover:text-white transition-colors duration-200 cursor-pointer"
            >
              Chat
            </button>
            <a href="#modes" className="hover:text-white transition-colors duration-200">
              Modes
            </a>
            <a href="#faq" className="hover:text-white transition-colors duration-200">
              FAQ
            </a>
            <a href="#founders" className="hover:text-white transition-colors duration-200">
              Founders
            </a>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-white transition-colors duration-200 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-white transition-colors duration-200 cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
