export interface SpringViewportLayout {
  readonly width: number;
  readonly height: number;
  readonly isMobile: boolean;
  readonly wallX: number;
  readonly wallTop: number;
  readonly wallBottom: number;
  readonly trackY: number;
  readonly springY: number;
  readonly damperY: number;
  readonly blockWidth: number;
  readonly blockHeight: number;
  readonly equilibriumX: number;
  readonly pixelsPerMetre: number;
  readonly displacementDomain: number;
  readonly coilCount: number;
}

/**
 * Computes responsive horizontal spring-mass track geometry using a stable
 * energy-based displacement domain so the block never hits the wall or clips
 * off-screen at either maximum extension or compression.
 */
export function computeSpringLayout(
  width: number,
  height: number,
  displacementBound: number
): SpringViewportLayout {
  const safeW = Math.max(260, width);
  const safeH = Math.max(220, height);
  const isMobile = safeW < 520;

  const wallX = isMobile ? 28 : 48;
  const blockWidth = isMobile ? 56 : 74;
  const blockHeight = isMobile ? 48 : 58;
  const trackY = isMobile ? 164 : 206;
  const wallTop = isMobile ? 44 : 58;
  const wallBottom = trackY + 26;

  const springY = trackY - blockHeight * 0.62;
  const damperY = trackY - blockHeight * 0.25;

  const rightMargin = isMobile ? 18 : 34;
  const minSpringClearance = isMobile ? 74 : 112;
  const usableMinX = wallX + minSpringClearance + blockWidth / 2;
  const usableMaxX = safeW - rightMargin - blockWidth / 2;
  const halfSpanPx = Math.max(52, (usableMaxX - usableMinX) / 2);
  const equilibriumX = usableMinX + halfSpanPx;

  const displacementDomain = Math.max(0.25, Math.min(1, displacementBound * 1.15));
  const pixelsPerMetre = halfSpanPx / displacementDomain;
  const coilCount = isMobile ? 10 : 13;

  return {
    width: safeW,
    height: safeH,
    isMobile,
    wallX,
    wallTop,
    wallBottom,
    trackY,
    springY,
    damperY,
    blockWidth,
    blockHeight,
    equilibriumX,
    pixelsPerMetre,
    displacementDomain,
    coilCount,
  };
}

/**
 * Generates a clean procedural helical zigzag SVG path from `startX` to `endX`
 * with a fixed number of coils so coil spacing compresses and stretches naturally.
 */
export function buildSpringPath(
  startX: number,
  endX: number,
  y: number,
  coilCount: number,
  amplitude = 12
): string {
  const safeEndX = Math.max(startX + 18, endX);
  const totalLen = safeEndX - startX;
  const lead = Math.min(18, totalLen * 0.14);
  const coilStart = startX + lead;
  const coilEnd = safeEndX - lead;
  const coilSpan = Math.max(6, coilEnd - coilStart);
  const step = coilSpan / (coilCount * 2);

  const parts: string[] = [
    `M ${startX.toFixed(2)} ${y.toFixed(2)}`,
    `L ${coilStart.toFixed(2)} ${y.toFixed(2)}`,
  ];

  for (let i = 0; i < coilCount * 2; i++) {
    const cx = coilStart + step * (i + 0.5);
    const cy = y + (i % 2 === 0 ? -amplitude : amplitude);
    parts.push(`L ${cx.toFixed(2)} ${cy.toFixed(2)}`);
  }

  parts.push(`L ${coilEnd.toFixed(2)} ${y.toFixed(2)}`);
  parts.push(`L ${safeEndX.toFixed(2)} ${y.toFixed(2)}`);
  return parts.join(" ");
}
