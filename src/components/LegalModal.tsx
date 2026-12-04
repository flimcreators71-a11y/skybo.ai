import { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

export type LegalDocType = 'privacy' | 'terms' | null;

interface LegalModalProps {
  doc: LegalDocType;
  onClose: () => void;
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === 'privacy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[600px] bg-[#181818] border border-[#313131] rounded-2xl p-6 md:p-8 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 id="legal-modal-title" className="heading-4 text-white">
            {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-white hover:bg-[#272727] cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {isPrivacy ? (
          <div className="flex flex-col gap-4 body-6 text-[#B9B9B9]">
            <p>
              Skybo does not require accounts, passwords, or tracking profiles. Your chat messages and selected mode are stored locally inside your own browser storage on this device.
            </p>
            <p>
              When you send a prompt, your active conversation message is transmitted over HTTPS to our backend endpoint to generate a reply and stream it back to your screen.
            </p>
            <p>
              You can clear your local conversation history at any time with the Clear button inside the chat workspace.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 body-6 text-[#B9B9B9]">
            <p>
              Skybo is provided free of cost for personal learning, writing, creative planning, and software development assistance.
            </p>
            <p>
              AI generated answers can occasionally contain mistakes. Always verify important code, medical, legal, or financial details before relying on them in production.
            </p>
            <p>
              Please do not submit abusive requests or attempt to overload the public service endpoint.
            </p>
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-white text-black button-sm cursor-pointer hover:opacity-90"
          >
            Back to Skybo
          </button>
        </div>
      </div>
    </div>
  );
}
