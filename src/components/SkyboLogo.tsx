interface SkyboLogoProps {
  className?: string;
}

export function SkyboLogo({ className = 'w-6 h-6' }: SkyboLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9.5 23.5H23C26.0376 23.5 28.5 21.0376 28.5 18C28.5 15.182 26.3802 12.8598 23.6458 12.5382C22.7128 8.78671 19.322 6 15.25 6C10.4895 6 6.63038 9.85915 6.63038 14.6196C6.63038 14.8739 6.64139 15.1256 6.66292 15.3742C4.82885 16.091 3.5 17.8758 3.5 19.9688C3.5 21.919 5.08099 23.5 7.03125 23.5H9.5Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
