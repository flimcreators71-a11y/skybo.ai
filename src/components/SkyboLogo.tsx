import { useState } from 'react';

interface SkyboLogoProps {
  className?: string;
}

const SKYBO_LOGO_SRC = '/assets/aistudio/IMG-20261203-WA0011_1__2e9d4e51.jpg';

export function SkyboLogo({ className = 'w-6 h-6' }: SkyboLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-[22%] overflow-hidden bg-[#229EFF] shrink-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={SKYBO_LOGO_SRC}
          alt="Skybo logo"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.06] select-none"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="14" fill="#229EFF" />
          <path
            d="M42 18L18 27L42 36L18 48"
            stroke="#FFFFFF"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="42" cy="18" r="8" fill="#FFFFFF" />
          <circle cx="18" cy="27" r="4.5" fill="#FFFFFF" />
          <circle cx="42" cy="36" r="4.5" fill="#FFFFFF" />
          <circle cx="18" cy="48" r="4.5" fill="#FFFFFF" />
        </svg>
      )}
    </span>
  );
}
