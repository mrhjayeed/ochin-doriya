import type { ShipDirection, ShipType } from '../../types/game';

interface ShipHullSvgProps {
  type: ShipType;
  direction: ShipDirection;
  sunk?: boolean;
  revealed?: boolean;
  className?: string;
}

/**
 * Connected multi-cell warship hull vector art tailored to each vessel class.
 * Drawn natively in horizontal orientation (viewBox width = size * 40, height = 40)
 * and cleanly transformed when vertical.
 */
export function ShipHullSvg({
  type,
  direction,
  sunk = false,
  revealed = false,
  className = '',
}: ShipHullSvgProps) {
  const hullFill = sunk
    ? '#3B1519'
    : revealed
      ? '#26384B'
      : '#1B3854';
  const hullStroke = sunk
    ? '#EF4444'
    : revealed
      ? '#D4A359'
      : '#60A5FA';
  const deckAccent = sunk
    ? '#F87171'
    : revealed
      ? '#E8C07D'
      : '#D4A359';

  const lengths: Record<ShipType, number> = {
    carrier: 200,
    battleship: 160,
    cruiser: 120,
    submarine: 120,
    destroyer: 80,
  };

  const w = lengths[type];
  const h = 40;

  const renderHorizontalHull = () => {
    switch (type) {
      case 'carrier':
        return (
          <>
            {/* Angled flight deck hull */}
            <path
              d="M10 10 L174 8 L194 17 L194 23 L174 32 L10 30 L5 24 L5 16 Z"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="1.8"
            />
            {/* Runway center dashed line */}
            <line
              x1="18"
              y1="20"
              x2="180"
              y2="20"
              stroke={deckAccent}
              strokeOpacity="0.7"
              strokeWidth="1.4"
              strokeDasharray="6 5"
            />
            {/* Island superstructure */}
            <rect
              x="115"
              y="11"
              width="24"
              height="7"
              rx="1.5"
              fill={deckAccent}
              fillOpacity="0.85"
            />
            <circle cx="127" cy="14.5" r="2" fill="#050D15" />
            {/* Bow & stern deck marks */}
            <rect x="24" y="13" width="16" height="3" rx="1" fill={hullStroke} fillOpacity="0.45" />
            <rect x="24" y="24" width="16" height="3" rx="1" fill={hullStroke} fillOpacity="0.45" />
          </>
        );

      case 'battleship':
        return (
          <>
            <path
              d="M10 13 L132 10 L155 20 L132 30 L10 27 L5 20 Z"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="1.8"
            />
            {/* Superstructure bridge */}
            <rect x="64" y="14" width="28" height="12" rx="3" fill={deckAccent} fillOpacity="0.35" stroke={deckAccent} strokeWidth="1.2" />
            <rect x="72" y="16.5" width="12" height="7" rx="1.5" fill={deckAccent} fillOpacity="0.85" />
            {/* Forward & aft twin turrets */}
            <circle cx="116" cy="20" r="4.5" fill={deckAccent} fillOpacity="0.75" />
            <line x1="120" y1="18.5" x2="133" y2="18.5" stroke={deckAccent} strokeWidth="1.6" />
            <line x1="120" y1="21.5" x2="133" y2="21.5" stroke={deckAccent} strokeWidth="1.6" />
            <circle cx="38" cy="20" r="4.5" fill={deckAccent} fillOpacity="0.75" />
            <line x1="34" y1="18.5" x2="21" y2="18.5" stroke={deckAccent} strokeWidth="1.6" />
            <line x1="34" y1="21.5" x2="21" y2="21.5" stroke={deckAccent} strokeWidth="1.6" />
          </>
        );

      case 'cruiser':
        return (
          <>
            <path
              d="M9 14 L94 11 L115 20 L94 29 L9 26 L5 20 Z"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="1.8"
            />
            <rect x="44" y="15" width="24" height="10" rx="2.5" fill={deckAccent} fillOpacity="0.4" stroke={deckAccent} strokeWidth="1.2" />
            <circle cx="84" cy="20" r="3.8" fill={deckAccent} fillOpacity="0.85" />
            <line x1="88" y1="20" x2="99" y2="20" stroke={deckAccent} strokeWidth="1.8" />
            <circle cx="28" cy="20" r="3.4" fill={deckAccent} fillOpacity="0.75" />
          </>
        );

      case 'submarine':
        return (
          <>
            {/* Rounded streamlined cigar hull */}
            <rect
              x="6"
              y="12"
              width="108"
              height="16"
              rx="8"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="1.8"
            />
            {/* Dive planes */}
            <line x1="20" y1="10" x2="20" y2="30" stroke={hullStroke} strokeWidth="2" strokeLinecap="round" />
            {/* Conning tower */}
            <rect
              x="54"
              y="15.5"
              width="20"
              height="9"
              rx="4.5"
              fill={deckAccent}
              fillOpacity="0.75"
            />
            <circle cx="64" cy="20" r="2.2" fill="#050D15" />
            <line x1="82" y1="20" x2="104" y2="20" stroke={deckAccent} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 3" />
          </>
        );

      case 'destroyer':
        return (
          <>
            <path
              d="M8 14 L56 12 L75 20 L56 28 L8 26 L5 20 Z"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="1.8"
            />
            <rect x="26" y="15.5" width="18" height="9" rx="2" fill={deckAccent} fillOpacity="0.45" stroke={deckAccent} strokeWidth="1.2" />
            <circle cx="54" cy="20" r="3.2" fill={deckAccent} fillOpacity="0.9" />
            <line x1="57" y1="20" x2="65" y2="20" stroke={deckAccent} strokeWidth="1.5" />
          </>
        );
    }
  };

  if (direction === 'h') {
    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className={`w-full h-full pointer-events-none select-none ${className}`}
      >
        {renderHorizontalHull()}
      </svg>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${h} ${w}`}
      preserveAspectRatio="none"
      className={`w-full h-full pointer-events-none select-none ${className}`}
    >
      <g transform={`translate(${h}, 0) rotate(90)`}>{renderHorizontalHull()}</g>
    </svg>
  );
}
