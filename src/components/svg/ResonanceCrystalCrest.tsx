interface ResonanceCrystalCrestProps {
  className?: string;
  decorative?: boolean;
}

export function ResonanceCrystalCrest({
  className = 'h-9 w-9',
  decorative = true,
}: ResonanceCrystalCrestProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Final Fantasy Resonance Crystal Crest'}
    >
      <rect width="64" height="64" rx="14" className="res-crest-bg" />
      <circle cx="32" cy="32" r="22" className="res-crest-ring-outer" />
      <circle cx="32" cy="32" r="16" className="res-crest-ring-inner" />
      <line x1="32" y1="6" x2="32" y2="10" className="res-crest-tick" />
      <line x1="32" y1="54" x2="32" y2="58" className="res-crest-tick" />
      <line x1="6" y1="32" x2="10" y2="32" className="res-crest-tick" />
      <line x1="54" y1="32" x2="58" y2="32" className="res-crest-tick" />
      <polygon points="32,10 47,32 32,54 17,32" className="res-crest-diamond-outer" />
      <polygon points="32,17 41,32 32,47 23,32" className="res-crest-diamond-mid" />
      <polygon points="32,24 37,32 32,40 27,32" className="res-crest-diamond-core" />
    </svg>
  );
}
