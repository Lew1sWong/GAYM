// Self-contained tough-guy logo: a skull-plate barbell mark drawn in SVG.
// No external images — renders instantly, works fully offline.
export default function Logo({ size = 92 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="GAYM logo"
    >
      <defs>
        <linearGradient id="lg-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3a42" />
          <stop offset="0.5" stopColor="#16161a" />
          <stop offset="1" stopColor="#0a0a0c" />
        </linearGradient>
        <linearGradient id="lg-fire" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a00" />
          <stop offset="1" stopColor="#ff2d0e" />
        </linearGradient>
        <radialGradient id="lg-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff4d1c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff4d1c" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* glow halo */}
      <circle cx="60" cy="60" r="58" fill="url(#lg-glow)" />

      {/* hex plate */}
      <path
        d="M60 8 L102 32 L102 88 L60 112 L18 88 L18 32 Z"
        fill="url(#lg-metal)"
        stroke="url(#lg-fire)"
        strokeWidth="3.5"
      />
      <path
        d="M60 8 L102 32 L102 88 L60 112 L18 88 L18 32 Z"
        fill="none"
        stroke="#000"
        strokeOpacity="0.4"
        strokeWidth="1"
      />

      {/* barbell */}
      <g stroke="url(#lg-fire)" strokeLinecap="round">
        {/* bar */}
        <line x1="30" y1="60" x2="90" y2="60" strokeWidth="6" />
        {/* inner plates */}
        <line x1="38" y1="48" x2="38" y2="72" strokeWidth="9" />
        <line x1="82" y1="48" x2="82" y2="72" strokeWidth="9" />
        {/* outer plates */}
        <line x1="30" y1="52" x2="30" y2="68" strokeWidth="9" />
        <line x1="90" y1="52" x2="90" y2="68" strokeWidth="9" />
      </g>

      {/* spark center */}
      <circle cx="60" cy="60" r="4.5" fill="#fff" />
    </svg>
  );
}
