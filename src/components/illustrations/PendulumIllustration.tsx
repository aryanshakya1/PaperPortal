export function PendulumIllustration() {
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      role="img"
      aria-label="Diagram of a simple pendulum showing fixed support, pivot, string length, vertical reference line, angular arc, and bob"
    >
      {/* Fixed ceiling support */}
      <line x1="92" y1="26" x2="228" y2="26" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
      <g stroke="#94A3B8" strokeWidth="1.25" strokeLinecap="round">
        <line x1="104" y1="26" x2="112" y2="16" />
        <line x1="120" y1="26" x2="128" y2="16" />
        <line x1="136" y1="26" x2="144" y2="16" />
        <line x1="152" y1="26" x2="160" y2="16" />
        <line x1="168" y1="26" x2="176" y2="16" />
        <line x1="184" y1="26" x2="192" y2="16" />
        <line x1="200" y1="26" x2="208" y2="16" />
        <line x1="216" y1="26" x2="224" y2="16" />
      </g>

      {/* Center vertical equilibrium line */}
      <line
        x1="160"
        y1="26"
        x2="160"
        y2="152"
        stroke="#94A3B8"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Swing arc */}
      <path
        d="M 101 124 A 114 114 0 0 0 219 124"
        stroke="#2563EB"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        fill="none"
      />

      {/* Ghost equilibrium bob */}
      <circle
        cx="160"
        cy="140"
        r="11"
        stroke="#CBD5E1"
        strokeWidth="1.5"
        strokeDasharray="3 3"
        fill="#F8FAFC"
      />

      {/* Angle arc */}
      <path
        d="M 160 66 A 40 40 0 0 0 180 60.5"
        stroke="#0D9488"
        strokeWidth="1.5"
        fill="none"
      />
      <text x="169" y="80" fill="#0D9488" fontSize="11" fontFamily="var(--font-mono)">θ</text>

      {/* Pendulum rod/string */}
      <line x1="160" y1="26" x2="217" y2="125" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      <text x="197" y="76" fill="#64748B" fontSize="11" fontFamily="var(--font-mono)">L</text>

      {/* Pivot */}
      <circle cx="160" cy="26" r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />

      {/* Swinging bob */}
      <circle cx="217" cy="125" r="17" fill="#0D9488" fillOpacity="0.14" />
      <circle cx="217" cy="125" r="11.5" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2" />
      <text x="217" y="129" fill="#FFFFFF" fontSize="10" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="600">m</text>

      {/* Gravity arrow */}
      <line x1="217" y1="142" x2="217" y2="165" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M213.5 160.5L217 166L220.5 160.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="225" y="160" fill="#64748B" fontSize="10" fontFamily="var(--font-mono)">g</text>
    </svg>
  );
}
