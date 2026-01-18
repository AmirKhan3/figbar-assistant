// ============================================================================
// Figbar Assistant - Color Utilities
// Perceptual color matching using OKLab color space
// ============================================================================

/**
 * RGB color (0-1 range)
 */
export interface RGB {
  r: number;
  g: number;
  b: number;
}

/**
 * OKLab color space values
 * L: Lightness (0-1)
 * a: Green-Red axis
 * b: Blue-Yellow axis
 */
export interface OKLab {
  L: number;
  a: number;
  b: number;
}

// ============================================================================
// sRGB <-> Linear RGB Conversion
// ============================================================================

/**
 * Convert sRGB component to linear RGB
 */
function srgbToLinear(c: number): number {
  if (c <= 0.04045) {
    return c / 12.92;
  }
  return Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Convert linear RGB component to sRGB
 */
function linearToSrgb(c: number): number {
  if (c <= 0.0031308) {
    return c * 12.92;
  }
  return 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

// ============================================================================
// Linear RGB <-> OKLab Conversion
// Based on https://bottosson.github.io/posts/oklab/
// ============================================================================

/**
 * Convert linear RGB to OKLab
 */
export function linearRgbToOklab(r: number, g: number, b: number): OKLab {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  };
}

/**
 * Convert sRGB to OKLab
 */
export function srgbToOklab(r: number, g: number, b: number): OKLab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  return linearRgbToOklab(lr, lg, lb);
}

/**
 * Convert OKLab to linear RGB
 */
export function oklabToLinearRgb(L: number, a: number, b: number): RGB {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  };
}

/**
 * Convert OKLab to sRGB
 */
export function oklabToSrgb(L: number, a: number, b: number): RGB {
  const linear = oklabToLinearRgb(L, a, b);
  return {
    r: Math.max(0, Math.min(1, linearToSrgb(linear.r))),
    g: Math.max(0, Math.min(1, linearToSrgb(linear.g))),
    b: Math.max(0, Math.min(1, linearToSrgb(linear.b))),
  };
}

// ============================================================================
// Color Distance (Perceptual)
// ============================================================================

/**
 * Calculate Euclidean distance in OKLab space
 * This gives perceptually uniform color differences
 */
export function oklabDistance(lab1: OKLab, lab2: OKLab): number {
  const dL = lab1.L - lab2.L;
  const da = lab1.a - lab2.a;
  const db = lab1.b - lab2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

/**
 * Calculate perceptual color distance between two sRGB colors
 * Returns distance in OKLab space (0 = identical, ~1.4 = max different)
 */
export function colorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number
): number {
  const lab1 = srgbToOklab(r1, g1, b1);
  const lab2 = srgbToOklab(r2, g2, b2);
  return oklabDistance(lab1, lab2);
}

/**
 * Convert OKLab distance to match percentage
 * Lower distance = higher match percentage
 *
 * Calibration:
 * - Distance 0 = 100% match
 * - Distance 0.5 = ~0% match (very different colors)
 */
export function distanceToMatchPercentage(distance: number): number {
  // Max distance we consider (beyond this is 0%)
  const maxDistance = 0.5;

  if (distance >= maxDistance) return 0;
  if (distance <= 0) return 100;

  // Linear mapping with slight curve for better UX
  const normalized = 1 - (distance / maxDistance);
  return Math.round(normalized * normalized * 100);
}

/**
 * Calculate match percentage between two colors
 */
export function calculateMatchPercentage(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number
): number {
  const distance = colorDistance(r1, g1, b1, r2, g2, b2);
  return distanceToMatchPercentage(distance);
}

// ============================================================================
// Hex Conversion Utilities
// ============================================================================

/**
 * Convert RGB (0-1) to hex string
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => {
    const hex = Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Parse hex string to RGB (0-1)
 */
export function hexToRgb(hex: string): RGB {
  // Remove # if present
  const clean = hex.replace('#', '');

  // Handle 3-char hex
  const fullHex = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;

  const r = parseInt(fullHex.slice(0, 2), 16) / 255;
  const g = parseInt(fullHex.slice(2, 4), 16) / 255;
  const b = parseInt(fullHex.slice(4, 6), 16) / 255;

  return { r, g, b };
}

/**
 * Normalize a hex color to uppercase 6-char format
 */
export function normalizeHex(hex: string): string {
  const rgb = hexToRgb(hex);
  return rgbToHex(rgb.r, rgb.g, rgb.b);
}

// ============================================================================
// Stable ID Generation
// ============================================================================

/**
 * Generate a stable ID for a discovered color
 * Format: hex_alpha_source_nodeId_paintIndex
 */
export function generateColorId(
  hex: string,
  alpha: number,
  source: string,
  nodeId: string,
  paintIndex: number
): string {
  const normalizedHex = normalizeHex(hex).replace('#', '');
  const normalizedAlpha = Math.round(alpha * 100);
  return `${normalizedHex}_${normalizedAlpha}_${source}_${nodeId}_${paintIndex}`;
}

/**
 * Generate suggested variable name from hex and context
 */
export function generateVariableName(hex: string, styleName?: string): string {
  if (styleName) {
    // Convert style name to kebab-case
    return styleName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // Use hex-based name
  return `color-${hex.replace('#', '').toLowerCase()}`;
}

// ============================================================================
// Color Analysis Utilities
// ============================================================================

/**
 * Get approximate color name from RGB
 * Used for generating meaningful variable names
 */
export function getColorName(r: number, g: number, b: number): string {
  const lab = srgbToOklab(r, g, b);

  // Determine lightness category
  let lightness = '';
  if (lab.L < 0.2) lightness = 'dark';
  else if (lab.L > 0.8) lightness = 'light';

  // Determine hue category based on a/b axes
  let hue = 'gray';
  const chroma = Math.sqrt(lab.a * lab.a + lab.b * lab.b);

  if (chroma > 0.04) {
    const hueAngle = Math.atan2(lab.b, lab.a) * (180 / Math.PI);

    if (hueAngle >= -22.5 && hueAngle < 22.5) hue = 'red';
    else if (hueAngle >= 22.5 && hueAngle < 67.5) hue = 'orange';
    else if (hueAngle >= 67.5 && hueAngle < 112.5) hue = 'yellow';
    else if (hueAngle >= 112.5 && hueAngle < 157.5) hue = 'lime';
    else if (hueAngle >= 157.5 || hueAngle < -157.5) hue = 'green';
    else if (hueAngle >= -157.5 && hueAngle < -112.5) hue = 'cyan';
    else if (hueAngle >= -112.5 && hueAngle < -67.5) hue = 'blue';
    else if (hueAngle >= -67.5 && hueAngle < -22.5) hue = 'purple';
  }

  return lightness ? `${lightness}-${hue}` : hue;
}
