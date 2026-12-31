export interface PendulumViewportLayout {
  readonly width: number;
  readonly height: number;
  readonly isMobile: boolean;
  readonly pivotX: number;
  readonly pivotY: number;
  readonly stringPx: number;
  readonly maxStringPx: number;
  readonly bobRadius: number;
  readonly hitRadius: number;
  readonly angleArcRadius: number;
  readonly beamHalfWidth: number;
  readonly labelFontSize: number;
}

export interface TextRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LabelPlacement {
  readonly x: number;
  readonly y: number;
  readonly anchor: "start" | "middle" | "end";
  readonly visible: boolean;
}

export interface PendulumAnnotationPlacement {
  readonly angleLabel: LabelPlacement;
  readonly lengthLabel: LabelPlacement;
}

/**
 * Computes responsive, strictly circular pendulum rendering geometry inside
 * the measured container dimensions. Uses logarithmic schematic scaling so
 * L = 1.0 m sits cleanly at 50% of the visual range while preserving strict
 * monotonicity across 0.1 m–10 m and preventing bob clipping at ±90°.
 */
export function computePendulumLayout(
  width: number,
  height: number,
  lengthMetres: number
): PendulumViewportLayout {
  const safeW = Math.max(260, width);
  const safeH = Math.max(240, height);
  const isMobile = safeW < 520;

  const pivotX = safeW / 2;
  const pivotY = isMobile ? 42 : 48;
  const bobRadius = isMobile ? 16 : 18;
  // Minimum 48×48 CSS px touch hit target (exceeds 44×44 accessibility guideline).
  const hitRadius = Math.max(bobRadius + 14, 24);

  const sidePad = bobRadius + (isMobile ? 16 : 28);
  const bottomPad = bobRadius + (isMobile ? 34 : 38);
  const maxStringPx = Math.max(
    64,
    Math.min(safeH - pivotY - bottomPad, safeW / 2 - sidePad)
  );

  // Logarithmic normalized ratio: 0.1 m -> 0.0, 1.0 m -> 0.5, 10 m -> 1.0
  const clampedL = Math.min(Math.max(lengthMetres, 0.1), 10);
  const logRatio = (Math.log10(clampedL) - Math.log10(0.1)) / (Math.log10(10) - Math.log10(0.1));
  const minPx = Math.max(56, maxStringPx * (isMobile ? 0.58 : 0.42));
  const stringPx = Math.min(maxStringPx, minPx + logRatio * (maxStringPx - minPx));

  const angleArcRadius = Math.min(isMobile ? 36 : 48, Math.max(26, stringPx * 0.28));
  const beamHalfWidth = isMobile ? Math.min(92, safeW * 0.28) : 112;
  const labelFontSize = isMobile ? 12 : 12.5;

  return {
    width: safeW,
    height: safeH,
    isMobile,
    pivotX,
    pivotY,
    stringPx,
    maxStringPx,
    bobRadius,
    hitRadius,
    angleArcRadius,
    beamHalfWidth,
    labelFontSize,
  };
}

function rectsOverlap(a: TextRect, b: TextRect, pad = 6): boolean {
  return !(
    a.x + a.width + pad < b.x ||
    b.x + b.width + pad < a.x ||
    a.y + a.height + pad < b.y ||
    b.y + b.height + pad < a.y
  );
}

function rectHitsCircle(r: TextRect, cx: number, cy: number, radius: number, pad = 6): boolean {
  const nearestX = Math.max(r.x, Math.min(cx, r.x + r.width));
  const nearestY = Math.max(r.y, Math.min(cy, r.y + r.height));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < (radius + pad) * (radius + pad);
}

function makeTextRect(
  x: number,
  y: number,
  anchor: "start" | "middle" | "end",
  text: string,
  fontSize: number
): TextRect {
  const width = text.length * fontSize * 0.62;
  const height = fontSize * 1.25;
  const left =
    anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return { x: left, y: y - fontSize * 0.95, width, height };
}

function insideBounds(r: TextRect, width: number, height: number, beamBottom: number): boolean {
  return (
    r.x >= 8 &&
    r.x + r.width <= width - 8 &&
    r.y >= beamBottom + 6 &&
    r.y + r.height <= height - 8
  );
}

/**
 * Deterministic collision-aware placement for the angle displacement label
 * and string-length label so they never overlap each other, the bob, pivot,
 * support beam, or canvas boundaries.
 */
export function placePendulumAnnotations(
  layout: PendulumViewportLayout,
  angleRad: number,
  angleText: string,
  lengthText: string,
  showAngle: boolean,
  showLength: boolean
): PendulumAnnotationPlacement {
  const { pivotX, pivotY, stringPx, bobRadius, angleArcRadius, labelFontSize, width, height } =
    layout;
  const bobX = pivotX + stringPx * Math.sin(angleRad);
  const bobY = pivotY + stringPx * Math.cos(angleRad);

  const absAngle = Math.abs(angleRad);
  const hasVisibleAngle = showAngle && absAngle > 0.03;

  // Angle label sits centered along the arc bisector θ/2 just outside the arc
  const bisector = angleRad / 2;
  const angleDist = angleArcRadius + 16;
  const angleAnchor: "start" | "middle" | "end" =
    absAngle < 0.25 ? (angleRad >= 0 ? "start" : "end") : "middle";
  const angleX = pivotX + Math.sin(bisector) * angleDist + (absAngle < 0.25 ? (angleRad >= 0 ? 8 : -8) : 0);
  const angleY = pivotY + Math.cos(bisector) * angleDist + 6;
  const angleRect = makeTextRect(angleX, angleY, angleAnchor, angleText, labelFontSize);

  const angleLabel: LabelPlacement = {
    x: angleX,
    y: angleY,
    anchor: angleAnchor,
    visible: hasVisibleAngle,
  };

  if (!showLength) {
    return {
      angleLabel,
      lengthLabel: { x: 0, y: 0, anchor: "start", visible: false },
    };
  }

  // Candidate positions perpendicular to the string at ~62% down the string
  const ux = Math.sin(angleRad);
  const uy = Math.cos(angleRad);
  const nx = Math.cos(angleRad); // perpendicular pointing right when θ=0
  const ny = -Math.sin(angleRad);
  const sideSign = angleRad >= 0 ? 1 : -1;
  const offset = 18;

  const candidates: { frac: number; sign: number }[] = [
    { frac: 0.62, sign: sideSign },
    { frac: 0.68, sign: -sideSign },
    { frac: 0.48, sign: sideSign },
    { frac: 0.48, sign: -sideSign },
  ];

  for (const c of candidates) {
    const px = pivotX + stringPx * c.frac * ux + nx * c.sign * offset;
    const py = pivotY + stringPx * c.frac * uy + ny * c.sign * offset + 4;
    const anchor: "start" | "end" = c.sign * nx >= 0 ? "start" : "end";
    const rect = makeTextRect(px, py, anchor, lengthText, labelFontSize);

    const hitsAngle = hasVisibleAngle && rectsOverlap(rect, angleRect, 8);
    const hitsBob = rectHitsCircle(rect, bobX, bobY, bobRadius, 8);
    const hitsPivot = rectHitsCircle(rect, pivotX, pivotY, 8, 8);

    if (!hitsAngle && !hitsBob && !hitsPivot && insideBounds(rect, width, height, pivotY + 4)) {
      return {
        angleLabel,
        lengthLabel: { x: px, y: py, anchor, visible: true },
      };
    }
  }

  // Hide redundant length label cleanly if genuinely crowded (still shown in canvas header).
  return {
    angleLabel,
    lengthLabel: { x: 0, y: 0, anchor: "start", visible: false },
  };
}
