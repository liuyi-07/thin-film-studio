/**
 * Reflectance spectrum -> displayable colour.
 *
 * Pipeline: reflected radiance R(λ)·D65(λ) → CIE 1931 XYZ (2° observer)
 * → linear sRGB (D65) → constant-luminance gamut mapping → gamma-encoded sRGB.
 *
 * A perfect mirror (R = 1 everywhere) maps to white. This is a perceptual
 * rendering of the specular reflection, not a calibrated display measurement.
 */

import { CMF_X, CMF_Y, CMF_Z, D65 } from './data/observers.js';

/** sRGB (D65) from CIE XYZ, IEC 61966-2-1 matrix. */
const XYZ_TO_RGB = [
  [3.2404542, -1.5371385, -0.4985314],
  [-0.969266, 1.8760108, 0.041556],
  [0.0556434, -0.2040259, 1.0572252],
];

function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

let normalisation = 0;
for (let i = 0; i < D65.length; i++) normalisation += D65[i] * CMF_Y[i];

/**
 * Integrate a reflectance spectrum to CIE XYZ (Y = 100 for a perfect mirror).
 * The reflectance array must match the observer grid: 380–780 nm in 5 nm steps.
 *
 * @param {ArrayLike<number>} reflectance
 * @returns {{X:number,Y:number,Z:number}}
 */
export function spectrumToXyz(reflectance) {
  let X = 0, Y = 0, Z = 0;
  for (let i = 0; i < D65.length; i++) {
    const r = clamp(reflectance[i] ?? 0, 0, 1);
    const weight = D65[i] * r;
    X += weight * CMF_X[i];
    Y += weight * CMF_Y[i];
    Z += weight * CMF_Z[i];
  }
  const k = 100 / normalisation;
  return { X: X * k, Y: Y * k, Z: Z * k };
}

/** CIE XYZ (Y=100 scale) → linear sRGB, nominally 0..1 but may leave the gamut. */
export function xyzToLinearSrgb(xyz) {
  const x = xyz.X / 100, y = xyz.Y / 100, z = xyz.Z / 100;
  return XYZ_TO_RGB.map((row) => row[0] * x + row[1] * y + row[2] * z);
}

function gammaEncode(c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function gammaDecode(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Bring an out-of-gamut linear RGB colour back to the sRGB cube by moving it
 * toward its own luminance (desaturating at constant luminance). In-gamut
 * colours are returned unchanged.
 *
 * @param {number[]} rgb linear sRGB
 * @param {number} [eps=2e-3]  tolerance for channel rounding / dataset precision
 */
export function mapLinearGamut(rgb, eps = 2e-3) {
  const lo = Math.min(...rgb);
  const hi = Math.max(...rgb);
  if (lo >= -eps && hi <= 1 + eps) {
    return { rgb: rgb.map((c) => clamp(c, 0, 1)), gamutMapped: false, desaturation: 0 };
  }
  const Y = clamp(0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2], 0, 1);
  let t = 1;
  for (const c of rgb) {
    if (c > 1) t = Math.min(t, (1 - Y) / (c - Y));
    else if (c < 0) t = Math.min(t, Y / (Y - c));
  }
  t = clamp(t, 0, 1);
  return {
    rgb: rgb.map((c) => clamp(Y + t * (c - Y), 0, 1)),
    gamutMapped: true,
    desaturation: 1 - t,
  };
}

/** Linear sRGB in 0..1 → sRGB 0..255 integers. */
export function linearToSrgb8(rgb) {
  return rgb.map((c) => Math.round(clamp(gammaEncode(clamp(c, 0, 1)), 0, 1) * 255));
}

export function rgbToHex(rgb) {
  return '#' + rgb.map((c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Parse "#RRGGBB" to [r,g,b] 0..255. */
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** WCAG 2.x relative luminance of an sRGB colour (0..255 channels). */
export function relativeLuminance(rgb255) {
  const [r, g, b] = rgb255.map((c) => gammaDecode(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Pick dark or light ink for text drawn on top of a swatch. */
export function inkFor(rgb255) {
  // Pure black / white maximise the worst-case contrast: one of them always
  // reaches at least sqrt(21) ~ 4.58:1 (WCAG AA for normal text).
  const L = relativeLuminance(rgb255);
  const dark = '#000000';
  const light = '#ffffff';
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? dark : light;
}

/**
 * Convert reflectance samples on the 380–780 nm / 5 nm grid to a colour.
 *
 * @param {ArrayLike<number>} reflectance length 81
 * @returns {{hex:string, rgb:number[], linearRgb:number[], xyz:{X:number,Y:number,Z:number}, gamutMapped:boolean, desaturation:number}}
 */
export function reflectanceToColor(reflectance) {
  const xyz = spectrumToXyz(reflectance);
  const rawLinear = xyzToLinearSrgb(xyz);
  const fitted = mapLinearGamut(rawLinear);
  const rgb = linearToSrgb8(fitted.rgb);
  return {
    hex: rgbToHex(rgb),
    rgb,
    linearRgb: fitted.rgb,
    xyz,
    gamutMapped: fitted.gamutMapped,
    desaturation: fitted.desaturation,
  };
}

export const _internal = { gammaEncode, gammaDecode, normalisation };
