export function CompassBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 chart-grid-bg opacity-80"
    >
      {/* Subtle large astrolabe compass rings in top-right corner */}
      <svg
        viewBox="0 0 600 600"
        fill="none"
        className="absolute -top-44 -right-44 w-[520px] h-[520px] text-brass/10"
      >
        <circle cx="300" cy="300" r="280" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
        <circle cx="300" cy="300" r="210" stroke="currentColor" strokeWidth="1" />
        <circle cx="300" cy="300" r="140" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 6" />
        <line x1="300" y1="0" x2="300" y2="600" stroke="currentColor" strokeWidth="0.75" />
        <line x1="0" y1="300" x2="600" y2="300" stroke="currentColor" strokeWidth="0.75" />
        <line x1="88" y1="88" x2="512" y2="512" stroke="currentColor" strokeWidth="0.5" />
        <line x1="512" y1="88" x2="88" y2="512" stroke="currentColor" strokeWidth="0.5" />
      </svg>

      {/* Bottom-left faint depth contour arc */}
      <svg
        viewBox="0 0 400 400"
        fill="none"
        className="absolute -bottom-32 -left-32 w-[380px] h-[380px] text-sonar/10"
      >
        <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="1" strokeDasharray="4 10" />
        <circle cx="200" cy="200" r="120" stroke="currentColor" strokeWidth="0.75" />
      </svg>
    </div>
  );
}
