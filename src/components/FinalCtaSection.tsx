import { FormEvent, useState } from 'react';
import { CheckCircle } from '@phosphor-icons/react';
import { RevealSection } from './RevealSection';

interface FinalCtaSectionProps {
  onStartChat: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function FinalCtaSection({ onStartChat }: FinalCtaSectionProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) {
      setError('Enter your email address to receive release notes.');
      return;
    }
    if (!EMAIL_PATTERN.test(cleaned)) {
      setError('Enter a valid email address such as name@domain.com.');
      return;
    }
    setError(null);
    setSubmittedEmail(cleaned);
    setEmail('');
  };

  return (
    <RevealSection className="py-20 px-6">
      <div className="max-w-[880px] mx-auto bg-[#181818] border border-[#313131] rounded-2xl p-8 md:p-12 text-center">
        <p className="caption-2 text-[#9B9B9B] mb-3">
          Free forever · No credit card · Local browser history
        </p>
        <h2 className="heading-2 text-white max-w-[680px] mx-auto">
          Your next answer is one prompt away
        </h2>
        <p className="body-3 text-[#B9B9B9] max-w-[540px] mx-auto mt-4">
          Pick Skybo 1.0, 2.0, or 3.0 and start writing, learning, or debugging without paying a cent.
        </p>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onStartChat}
            className="px-4 py-2 rounded-lg bg-white text-black button-md transition-transform duration-300 skybo-ease hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            Start chatting free
          </button>
        </div>

        {/* Optional updates form with real client-side validation */}
        <div className="mt-12 pt-8 max-w-[460px] mx-auto">
          <p className="title-4 text-white mb-2">Get Skybo release notes</p>
          <p className="caption-2 text-[#9B9B9B] mb-4">
            Occasional updates when new Skybo modes ship. Zero spam.
          </p>

          {submittedEmail ? (
            <div className="flex items-center justify-center gap-2 p-3 rounded-lg bg-[#1F1F1F] border border-[#313131] caption-1 text-white">
              <CheckCircle size={18} weight="bold" />
              <span>Updates confirmed for {submittedEmail}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="skybo-updates-email" className="sr-only">
                  Email address for Skybo release notes
                </label>
                <input
                  id="skybo-updates-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#000000] border border-[#313131] text-white placeholder-[#9B9B9B] body-6 focus:outline-none focus:border-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-[#272727] border border-[#313131] text-white button-sm transition-colors duration-200 hover:bg-[#313131] active:scale-[0.98] cursor-pointer"
                >
                  Notify me
                </button>
              </div>
              {error && (
                <p role="alert" className="caption-4 text-white text-left">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </RevealSection>
  );
}
