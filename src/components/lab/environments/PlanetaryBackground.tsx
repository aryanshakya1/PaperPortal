import type { EnvironmentId } from "@/lib/lab/projectile-lab";

interface PlanetaryBackgroundProps {
  readonly environment: EnvironmentId;
  readonly width: number;
  readonly height: number;
  readonly groundY: number;
  readonly visible: boolean;
}

/** Deterministic star positions (normalized 0..1) for the lunar backdrop. */
const MOON_STARS: readonly { x: number; y: number; r: number; o: number }[] = [
  { x: 0.08, y: 0.14, r: 1.1, o: 0.7 },
  { x: 0.16, y: 0.28, r: 0.8, o: 0.45 },
  { x: 0.23, y: 0.09, r: 1.3, o: 0.8 },
  { x: 0.31, y: 0.22, r: 0.9, o: 0.5 },
  { x: 0.42, y: 0.11, r: 1.0, o: 0.65 },
  { x: 0.51, y: 0.25, r: 0.7, o: 0.4 },
  { x: 0.58, y: 0.07, r: 1.2, o: 0.75 },
  { x: 0.64, y: 0.19, r: 0.9, o: 0.5 },
  { x: 0.72, y: 0.12, r: 1.0, o: 0.6 },
  { x: 0.79, y: 0.31, r: 0.8, o: 0.45 },
  { x: 0.88, y: 0.15, r: 1.2, o: 0.7 },
  { x: 0.94, y: 0.26, r: 0.9, o: 0.55 },
  { x: 0.12, y: 0.42, r: 0.7, o: 0.35 },
  { x: 0.37, y: 0.38, r: 0.8, o: 0.4 },
  { x: 0.69, y: 0.41, r: 0.7, o: 0.35 },
  { x: 0.84, y: 0.44, r: 0.9, o: 0.42 },
  { x: 0.27, y: 0.33, r: 0.6, o: 0.3 },
  { x: 0.47, y: 0.16, r: 0.8, o: 0.48 },
];

export function PlanetaryBackground({
  environment,
  width,
  height,
  groundY,
  visible,
}: PlanetaryBackgroundProps) {
  if (!visible || environment === "custom") {
    return <rect x={0} y={0} width={width} height={height} fill="#0B1220" />;
  }

  const horizon = Math.max(0, Math.min(height, groundY));

  if (environment === "earth") {
    return (
      <g aria-hidden="true">
        <defs>
          <linearGradient id="pp-earth-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#081326" />
            <stop offset="65%" stopColor="#0E2547" />
            <stop offset="100%" stopColor="#163B68" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} fill="url(#pp-earth-sky)" />
        {/* Distant layered mountain silhouettes */}
        <path
          d={`M 0 ${horizon} L ${width * 0.12} ${horizon - 44} L ${width * 0.26} ${horizon - 22} L ${width * 0.42} ${horizon - 58} L ${width * 0.59} ${horizon - 28} L ${width * 0.77} ${horizon - 64} L ${width * 0.91} ${horizon - 30} L ${width} ${horizon - 42} L ${width} ${horizon} Z`}
          fill="#0F2744"
          fillOpacity="0.65"
        />
        <path
          d={`M 0 ${horizon} L ${width * 0.18} ${horizon - 26} L ${width * 0.35} ${horizon - 14} L ${width * 0.53} ${horizon - 34} L ${width * 0.71} ${horizon - 18} L ${width * 0.88} ${horizon - 30} L ${width} ${horizon - 16} L ${width} ${horizon} Z`}
          fill="#0C1E35"
          fillOpacity="0.82"
        />
        {/* Ground plane */}
        <rect x={0} y={horizon} width={width} height={Math.max(0, height - horizon)} fill="#091522" />
      </g>
    );
  }

  if (environment === "moon") {
    return (
      <g aria-hidden="true">
        <defs>
          <linearGradient id="pp-moon-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#04070E" />
            <stop offset="100%" stopColor="#0B111E" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} fill="url(#pp-moon-sky)" />
        {/* Deterministic stars */}
        {MOON_STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x * width}
            cy={star.y * Math.max(horizon, height * 0.8)}
            r={star.r}
            fill="#E2E8F0"
            fillOpacity={star.o}
          />
        ))}
        {/* Small distant Earth */}
        <g transform={`translate(${width * 0.84}, ${Math.max(46, horizon * 0.24)})`}>
          <circle r="17" fill="#1D4ED8" fillOpacity="0.85" />
          <path d="M -8 -7 C -2 -10, 8 -5, 10 3 C 4 8, -5 6, -9 -1 Z" fill="#38BDF8" fillOpacity="0.55" />
          <circle r="17" fill="none" stroke="#93C5FD" strokeWidth="0.75" strokeOpacity="0.45" />
        </g>
        {/* Lunar ridge silhouette */}
        <path
          d={`M 0 ${horizon} Q ${width * 0.22} ${horizon - 22} ${width * 0.45} ${horizon - 8} T ${width} ${horizon - 16} L ${width} ${horizon} Z`}
          fill="#1E2532"
          fillOpacity="0.75"
        />
        {/* Ground surface with subtle craters */}
        <rect x={0} y={horizon} width={width} height={Math.max(0, height - horizon)} fill="#151B26" />
        <ellipse cx={width * 0.24} cy={horizon + 12} rx={22} ry={4.5} fill="#0F141D" />
        <ellipse cx={width * 0.62} cy={horizon + 18} rx={30} ry={5} fill="#0F141D" />
        <ellipse cx={width * 0.86} cy={horizon + 10} rx={14} ry={3} fill="#0F141D" />
      </g>
    );
  }

  if (environment === "mars") {
    return (
      <g aria-hidden="true">
        <defs>
          <linearGradient id="pp-mars-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1A0E0E" />
            <stop offset="60%" stopColor="#331715" />
            <stop offset="100%" stopColor="#4F221C" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} fill="url(#pp-mars-sky)" />
        {/* Layered Martian canyons and mesas */}
        <path
          d={`M 0 ${horizon} L ${width * 0.14} ${horizon - 36} L ${width * 0.28} ${horizon - 36} L ${width * 0.34} ${horizon - 16} L ${width * 0.56} ${horizon - 20} L ${width * 0.66} ${horizon - 52} L ${width * 0.81} ${horizon - 52} L ${width * 0.88} ${horizon - 24} L ${width} ${horizon - 20} L ${width} ${horizon} Z`}
          fill="#3B1A16"
          fillOpacity="0.72"
        />
        <path
          d={`M 0 ${horizon} L ${width * 0.22} ${horizon - 18} L ${width * 0.44} ${horizon - 10} L ${width * 0.64} ${horizon - 24} L ${width * 0.82} ${horizon - 12} L ${width} ${horizon - 22} L ${width} ${horizon} Z`}
          fill="#2B1210"
          fillOpacity="0.88"
        />
        <rect x={0} y={horizon} width={width} height={Math.max(0, height - horizon)} fill="#210E0D" />
      </g>
    );
  }

  // Jupiter — stylized gas-giant atmospheric bands with no solid surface
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="pp-jupiter-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B140F" />
          <stop offset="30%" stopColor="#322117" />
          <stop offset="60%" stopColor="#462C1E" />
          <stop offset="85%" stopColor="#2B1C14" />
          <stop offset="100%" stopColor="#16100C" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={width} height={height} fill="url(#pp-jupiter-sky)" />
      {/* Atmospheric horizontal bands */}
      <rect x={0} y={height * 0.14} width={width} height={height * 0.08} fill="#D9A878" fillOpacity="0.06" />
      <rect x={0} y={height * 0.31} width={width} height={height * 0.12} fill="#B47249" fillOpacity="0.09" />
      <rect x={0} y={height * 0.52} width={width} height={height * 0.1} fill="#E7C8A0" fillOpacity="0.06" />
      {/* Subtle atmospheric swirl */}
      <ellipse cx={width * 0.78} cy={height * 0.42} rx={68} ry={18} fill="#C26D44" fillOpacity="0.14" />
      <ellipse cx={width * 0.78} cy={height * 0.42} rx={42} ry={10} fill="#E5A97C" fillOpacity="0.1" />
      {/* Shaded depth below idealized reference plane */}
      <rect x={0} y={horizon} width={width} height={Math.max(0, height - horizon)} fill="#120C08" fillOpacity="0.72" />
    </g>
  );
}
