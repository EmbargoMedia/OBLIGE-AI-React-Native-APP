/**
 * Digital Clock Drawing Test (dCDT) Automated Computer-Vision & Vector Scoring Engine
 * 
 * Clinical Standards:
 * - Borson et al. (2000, 2006): Standard Mini-Cog© Scoring Criteria
 * - Rouleau et al. (1992) / Shulman (2000): Quantitative Clock Geometry & Anchor Metrics
 * 
 * Criteria Evaluated:
 * 1. hasAllNumbers: Spatial occupancy across radial clock face sectors (>= 9 of 12 sectors with ink)
 * 2. isPositionsAccurate: Presence of numbers at the 4 cardinal anchors (12, 3, 6, 9 o'clock)
 * 3. isClockwise: Spatial radial progression and absence of hemispatial neglect (balanced ink distribution)
 * 4. isHandsCorrect: Distinct directional hand strokes originating near the center pivot dot
 *    pointing to 11 o'clock (~330°) and 2 o'clock (~60°) to denote 11:10
 */

export interface ClockEvaluationResult {
  criteria: {
    hasAllNumbers: boolean;
    isClockwise: boolean;
    isPositionsAccurate: boolean;
    isHandsCorrect: boolean;
  };
  score: 0 | 2;
  details: {
    occupiedSectorsCount: number;
    cardinalCount: number;
    has11Hand: boolean;
    has2Hand: boolean;
    totalInkPixels: number;
    leftHemisphereInk: number;
    rightHemisphereInk: number;
  };
}

export function evaluateClockCanvas(canvas: HTMLCanvasElement): ClockEvaluationResult {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      criteria: {
        hasAllNumbers: false,
        isClockwise: false,
        isPositionsAccurate: false,
        isHandsCorrect: false,
      },
      score: 0,
      details: {
        occupiedSectorsCount: 0,
        cardinalCount: 0,
        has11Hand: false,
        has2Hand: false,
        totalInkPixels: 0,
        leftHemisphereInk: 0,
        rightHemisphereInk: 0,
      },
    };
  }

  const { width, height } = canvas;
  const cx = width / 2;
  const cy = height / 2;
  const R = width / 2 - 25;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Track ink in 12 sectors for the number perimeter ring (0.50R to 1.15R)
  const sectorPixelCounts = new Array(12).fill(0);

  // Track hand vectors in the center-to-mid radial zone (0.15R to 0.78R)
  let sector11HandPixels = 0; // Hour hand at 11 o'clock (approx 305° to 345°)
  let sector2HandPixels = 0;  // Minute hand at 10 past / 2 o'clock (approx 45° to 85°)
  let leftHemisphereInk = 0;  // 180° to 360°
  let rightHemisphereInk = 0; // 0° to 180°
  let totalUserInk = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      // Detect user-drawn ink (very dark stroke: r < 75, g < 75, b < 75, alpha > 120)
      // Excludes the lighter template ticks (#94a3b8 has r:148, g:163, b:184)
      if (a > 120 && r < 75 && g < 75 && b < 75) {
        totalUserInk++;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Angle in degrees clockwise from 12 o'clock (0° = Top / 12 o'clock)
        let angle = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;

        // Sector index 0 to 11 (0 = 12 o'clock [-15° to 15°], 1 = 1 o'clock [15° to 45°], etc.)
        const sectorIndex = Math.floor(((angle + 15) % 360) / 30);

        // 1. Number perimeter ring evaluation (between 0.48R and 1.15R)
        if (dist >= 0.48 * R && dist <= 1.15 * R) {
          sectorPixelCounts[sectorIndex]++;
        }

        // 2. Hand vector evaluation (between 0.15R and 0.78R)
        if (dist >= 0.15 * R && dist <= 0.78 * R) {
          // Sector 11 wedge (approx 305° to 345°): Hour hand pointing to 11
          if (angle >= 305 && angle <= 345) {
            sector11HandPixels++;
          }
          // Sector 2 wedge (approx 45° to 85°): Minute hand pointing to 2 (10 min)
          if (angle >= 45 && angle <= 85) {
            sector2HandPixels++;
          }
        }

        // 3. Hemisphere symmetry (checking for hemispatial neglect)
        if (angle >= 180 && angle < 360) {
          leftHemisphereInk++;
        } else {
          rightHemisphereInk++;
        }
      }
    }
  }

  // A sector is considered occupied with a drawn number if it contains >= 15 user ink pixels
  const minSectorPixels = 15;
  const occupiedSectors = sectorPixelCounts.filter((cnt) => cnt >= minSectorPixels).length;

  // Cardinal sectors: 0 (12 o'clock), 3 (3 o'clock), 6 (6 o'clock), 9 (9 o'clock)
  const cardinalCount = [0, 3, 6, 9].filter((s) => sectorPixelCounts[s] >= minSectorPixels).length;

  // 1. hasAllNumbers: Minimum stroke density covering at least 9 of 12 sectors
  const hasAllNumbers = totalUserInk >= 200 && occupiedSectors >= 9;

  // 2. isPositionsAccurate: All 4 cardinal anchors (12, 3, 6, 9) contain user marks
  const isPositionsAccurate = totalUserInk >= 180 && cardinalCount >= 4;

  // 3. isClockwise: Spatial radial progression across both hemispheres (ratio 0.3 to 3.0)
  const hemiRatio = rightHemisphereInk > 0 ? leftHemisphereInk / rightHemisphereInk : 0;
  const isClockwise = totalUserInk >= 180 && occupiedSectors >= 6 && hemiRatio >= 0.3 && hemiRatio <= 3.0;

  // 4. isHandsCorrect: Both the 11 o'clock hour hand and 2 o'clock minute hand (11:10) have detected stroke rays
  const has11Hand = sector11HandPixels >= 20;
  const has2Hand = sector2HandPixels >= 20;
  const isHandsCorrect = has11Hand && has2Hand;

  // Standard Borson Mini-Cog: All 4 criteria must be met for a 2-point Normal Clock score
  const score: 0 | 2 = (hasAllNumbers && isClockwise && isPositionsAccurate && isHandsCorrect) ? 2 : 0;

  return {
    criteria: {
      hasAllNumbers,
      isClockwise,
      isPositionsAccurate,
      isHandsCorrect,
    },
    score,
    details: {
      occupiedSectorsCount: occupiedSectors,
      cardinalCount,
      has11Hand,
      has2Hand,
      totalInkPixels: totalUserInk,
      leftHemisphereInk,
      rightHemisphereInk,
    },
  };
}

