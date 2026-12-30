export function ProjectileIllustration() {
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      role="img"
      aria-label="Diagram of projectile motion showing axes, launch angle, velocity vector, and parabolic trajectory"
    >
      {/* Subtle grid */}
      <g stroke="#E2E8F0" strokeWidth="1">
        <line x1="48" y1="36" x2="292" y2="36" strokeDasharray="3 4" />
        <line x1="48" y1="74" x2="292" y2="74" strokeDasharray="3 4" />
        <line x1="48" y1="112" x2="292" y2="112" strokeDasharray="3 4" />
        <line x1="108" y1="24" x2="108" y2="150" strokeDasharray="3 4" />
        <line x1="168" y1="24" x2="168" y2="150" strokeDasharray="3 4" />
        <line x1="228" y1="24" x2="228" y2="150" strokeDasharray="3 4" />
      </g>

      {/* Coordinate axes */}
      <line x1="48" y1="150" x2="296" y2="150" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="48" y1="150" x2="48" y2="20" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M291 146L297 150L291 154" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 25L48 19L52 25" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Axis labels */}
      <text x="304" y="153" fill="#64748B" fontSize="10" fontFamily="var(--font-mono)" textAnchor="start">x</text>
      <text x="36" y="28" fill="#64748B" fontSize="11" fontFamily="var(--font-mono)" textAnchor="end">y</text>

      {/* Peak elevation guide */}
      <line x1="168" y1="49" x2="168" y2="150" stroke="#0D9488" strokeWidth="1.25" strokeDasharray="4 4" />
      <text x="174" y="96" fill="#0D9488" fontSize="10" fontFamily="var(--font-mono)">H max</text>

      {/* Predicted trajectory */}
      <path
        d="M 48 150 Q 168 -52 288 150"
        stroke="#2563EB"
        strokeWidth="2.25"
        strokeDasharray="6 5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Angle arc */}
      <path d="M 86 150 A 38 38 0 0 0 74.5 122.5" stroke="#0D9488" strokeWidth="1.5" fill="none" />
      <text x="90" y="138" fill="#0D9488" fontSize="11" fontFamily="var(--font-mono)">θ</text>

      {/* Launch velocity vector */}
      <line x1="48" y1="150" x2="104" y2="72" stroke="#2563EB" strokeWidth="2.25" strokeLinecap="round" />
      <path d="M97 73L105 70.5L103 78.5" stroke="#2563EB" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <text x="74" y="94" fill="#2563EB" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600">v₀</text>

      {/* Range bracket */}
      <circle cx="288" cy="150" r="3" fill="#2563EB" />
      <text x="288" y="167" fill="#2563EB" fontSize="10" fontFamily="var(--font-mono)" textAnchor="middle">R</text>

      {/* Projectile marker along trajectory */}
      <circle cx="195" cy="57" r="10" fill="#F97316" fillOpacity="0.16" />
      <circle cx="195" cy="57" r="5.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.75" />

      {/* Launch origin */}
      <circle cx="48" cy="150" r="3.5" fill="#0F172A" />
    </svg>
  );
}
