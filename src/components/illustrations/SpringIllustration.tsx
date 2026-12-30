export function SpringIllustration() {
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      role="img"
      aria-label="Diagram of a spring-mass oscillator showing fixed wall, helical spring, mass block, equilibrium line, and displacement arrow"
    >
      {/* Floor line */}
      <line x1="34" y1="128" x2="292" y2="128" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />

      {/* Fixed vertical wall */}
      <line x1="40" y1="36" x2="40" y2="132" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
      <g stroke="#94A3B8" strokeWidth="1.25" strokeLinecap="round">
        <line x1="40" y1="44" x2="30" y2="54" />
        <line x1="40" y1="60" x2="30" y2="70" />
        <line x1="40" y1="76" x2="30" y2="86" />
        <line x1="40" y1="92" x2="30" y2="102" />
        <line x1="40" y1="108" x2="30" y2="118" />
        <line x1="40" y1="124" x2="30" y2="134" />
      </g>

      {/* Equilibrium dashed line */}
      <line
        x1="184"
        y1="44"
        x2="184"
        y2="148"
        stroke="#94A3B8"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <text x="184" y="160" fill="#64748B" fontSize="10" fontFamily="var(--font-mono)" textAnchor="middle">x = 0</text>

      {/* Helical spring */}
      <path
        d="M 40 94 L 64 94 L 74 72 L 90 116 L 106 72 L 122 116 L 138 72 L 154 116 L 170 72 L 182 94 L 204 94"
        stroke="#2563EB"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <text x="120" y="60" fill="#2563EB" fontSize="11" fontFamily="var(--font-mono)" textAnchor="middle">k</text>

      {/* Mass block */}
      <rect
        x="204"
        y="64"
        width="56"
        height="56"
        rx="8"
        fill="#0F172A"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <rect
        x="209"
        y="69"
        width="46"
        height="46"
        rx="5"
        fill="#1E293B"
      />
      <text
        x="232"
        y="97"
        fill="#FFFFFF"
        fontSize="14"
        fontFamily="var(--font-mono)"
        textAnchor="middle"
        fontWeight="600"
      >
        m
      </text>

      {/* Block rollers */}
      <circle cx="218" cy="124" r="3.5" fill="#64748B" />
      <circle cx="246" cy="124" r="3.5" fill="#64748B" />

      {/* Displacement vector */}
      <line x1="184" y1="44" x2="230" y2="44" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
      <path d="M225 40L232 44L225 48" stroke="#F97316" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <text x="207" y="36" fill="#F97316" fontSize="11" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="600">Δx</text>

      {/* Restoring force arrow */}
      <line x1="202" y1="94" x2="176" y2="94" stroke="#0D9488" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
