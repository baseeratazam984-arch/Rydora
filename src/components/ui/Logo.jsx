export default function Logo({ size = 38, withWordmark = true, className = "", wordmarkClass = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_6px_18px_rgba(214,168,79,0.28)]"
      >
        <defs>
          <linearGradient id="rydora-mark" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F5D58A" />
            <stop offset="0.5" stopColor="#D6A84F" />
            <stop offset="1" stopColor="#B98B37" />
          </linearGradient>
        </defs>
        <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="#161616" stroke="#353535" />
        <rect x="4" y="4" width="40" height="40" rx="11" stroke="url(#rydora-mark)" strokeOpacity="0.35" />
        <path
          d="M16 35V14h10.4a6.6 6.6 0 0 1 0 13.2H20.4"
          stroke="url(#rydora-mark)"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M25.2 27.2 34 35" stroke="url(#rydora-mark)" strokeWidth="4.2" strokeLinecap="round" />
      </svg>
      {withWordmark ? (
        <span className={`font-display text-xl font-bold tracking-[0.16em] ${wordmarkClass}`}>
          <span className="gold-text">RYDORA</span>
        </span>
      ) : null}
    </span>
  );
}
