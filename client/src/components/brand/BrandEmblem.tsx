interface BrandEmblemProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export function BrandEmblem({
  size = 'md',
  showSubtitle = false,
}: BrandEmblemProps) {
  const iconSizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11',
    lg: 'w-20 h-20',
  };

  return (
    <div className={`inline-flex ${size === 'lg' ? 'flex-col items-center gap-3' : 'items-center gap-3'}`}>
      <div className={`relative flex items-center justify-center ${iconSizes[size]} shrink-0`}>
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full drop-shadow-[0_0_12px_rgba(212,163,89,0.28)]">
          <circle cx="32" cy="32" r="29" stroke="#D4A359" strokeOpacity="0.3" strokeWidth="1" />
          <circle
            cx="32"
            cy="32"
            r="23"
            stroke="#D4A359"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeDasharray="2.5 3.5"
          />
          <circle cx="32" cy="32" r="15" stroke="#2DD4BF" strokeOpacity="0.28" strokeWidth="1" />
          {/* Cardinal compass rose */}
          <path d="M32 4L35.2 25L32 28.5L28.8 25L32 4Z" fill="#E8C07D" />
          <path d="M32 60L34.5 39L32 35.5L29.5 39L32 60Z" fill="#D4A359" fillOpacity="0.5" />
          <path d="M4 32L24.5 29.5L27.5 32L24.5 34.5L4 32Z" fill="#D4A359" fillOpacity="0.5" />
          <path d="M60 32L39.5 29.5L36.5 32L39.5 34.5L60 32Z" fill="#D4A359" fillOpacity="0.5" />
          {/* Minor diagonal ticks */}
          <path d="M16 16L24 24M48 16L40 24M16 48L24 40M48 48L40 40" stroke="#D4A359" strokeOpacity="0.35" strokeWidth="1" />
          {/* Vessel silhouette & horizon wave */}
          <path d="M21 36.5H43L40.5 32.5H35.5L34.5 30H29.5L28.5 32.5H23.5L21 36.5Z" fill="#E8EEF5" />
          <path
            d="M17.5 39.8C22 41.5 27 41.5 32 39.8C37 38.1 42 38.1 46.5 39.8"
            stroke="#2DD4BF"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className={size === 'lg' ? 'text-center' : 'text-left'}>
        <span
          className={`font-display font-bold tracking-[0.14em] uppercase text-mist leading-none block ${
            size === 'lg' ? 'text-4xl sm:text-5xl' : size === 'md' ? 'text-xl sm:text-2xl' : 'text-lg'
          }`}
        >
          Ochin Doriya
        </span>
        {showSubtitle && (
          <p
            className={`font-mono uppercase tracking-[0.26em] text-sonar/80 ${
              size === 'lg' ? 'text-[11px] mt-2.5' : 'text-[9px] mt-0.5'
            }`}
          >
            The Unknown Sea
          </p>
        )}
      </div>
    </div>
  );
}
