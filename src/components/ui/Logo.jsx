export default function Logo({ size = 38, withWordmark = true, className = "", wordmarkClass = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_6px_18px_rgba(0,191,166,0.30)]"
      >
        <defs>
          <linearGradient id="rydora-mark" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5FE4D1" />
            <stop offset="0.5" stopColor="#00BFA6" />
            <stop offset="1" stopColor="#0E9C88" />
          </linearGradient>
        </defs>
        <rect
          x="1.5"
          y="1.5"
          width="45"
          height="45"
          rx="13"
          fill="url(#rydora-mark)"
          stroke="#164E63"
          strokeOpacity="0.18"
        />
        <rect x="4" y="4" width="40" height="40" rx="11" stroke="#FFFFFF" strokeOpacity="0.5" />
        <path
          d="M16 35V14h10.4a6.6 6.6 0 0 1 0 13.2H20.4"
          stroke="#164E63"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M25.2 27.2 34 35" stroke="#164E63" strokeWidth="4.2" strokeLinecap="round" />
      </svg>
      {withWordmark ? (
        <span className={`font-display text-xl font-bold tracking-[0.16em] ${wordmarkClass}`}>
          <span className="text-deep">RYDORA</span>
        </span>
      ) : null}
    </span>
  );
}
