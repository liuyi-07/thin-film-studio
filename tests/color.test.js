import test from 'node:test';
import assert from 'node:assert/strict';
import {
  spectrumToXyz, xyzToLinearSrgb, mapLinearGamut, linearToSrgb8, rgbToHex, hexToRgb,
  relativeLuminance, inkFor, reflectanceToColor, _internal,
} from '../src/color.js';

const flat = (v) => Array.from({ length: 81 }, () => v);

test('D65 normalisation is consistent with the observer grid', () => {
  const n = _internal.normalisation;
  assert.ok(n > 10 && Number.isFinite(n));
  const white = spectrumToXyz(flat(1));
  assert.ok(Math.abs(white.Y - 100) < 1e-9);
  assert.ok(Math.abs(white.X - 95.047) < 0.2);
  assert.ok(Math.abs(white.Z - 108.883) < 0.3);
  assert.ok(Math.abs(spectrumToXyz(flat(0.5)).Y - 50) < 1e-9);
});

test('perfect mirror -> white, black body -> black', () => {
  assert.equal(reflectanceToColor(flat(1)).hex, '#FFFFFF');
  assert.equal(reflectanceToColor(flat(0)).hex, '#000000');
  const r = reflectanceToColor(flat(1));
  assert.ok(r.desaturation < 1e-3);
  assert.deepEqual(r.rgb, [255, 255, 255]);
});

test('sRGB matrix and gamma round-trip on primaries', () => {
  assert.deepEqual(linearToSrgb8([0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(linearToSrgb8([1, 1, 1]), [255, 255, 255]);
  assert.equal(rgbToHex([0, 15, 255]), '#000FFF');
  assert.deepEqual(hexToRgb('#000FFF'), [0, 15, 255]);
  assert.ok(Math.abs(_internal.gammaDecode(_internal.gammaEncode(0.2)) - 0.2) < 1e-12);
  assert.ok(Math.abs(_internal.gammaDecode(_internal.gammaEncode(0.005)) - 0.005) < 1e-12);
  const red = xyzToLinearSrgb({ X: 41.24564, Y: 21.26729, Z: 1.93339 });
  assert.ok(Math.abs(red[0] - 1) < 1e-4 && Math.abs(red[1]) < 1e-4 && Math.abs(red[2]) < 1e-4);
});

test('gamut mapping preserves luminance and stays inside the cube', () => {
  const rgb = [1.25, 0.55, -0.08];
  const mapped = mapLinearGamut(rgb);
  assert.equal(mapped.gamutMapped, true);
  assert.ok(mapped.rgb.every((c) => c >= 0 && c <= 1));
  const Y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const Y2 = 0.2126 * mapped.rgb[0] + 0.7152 * mapped.rgb[1] + 0.0722 * mapped.rgb[2];
  assert.ok(Math.abs(Y - Y2) < 1e-12);
  const inside = mapLinearGamut([0.2, 0.5, 0.1]);
  assert.equal(inside.gamutMapped, false);
  assert.deepEqual(inside.rgb, [0.2, 0.5, 0.1]);
});

test('reflectance spectra map to plausible hues', () => {
  const redBand = Array.from({ length: 81 }, (_, i) => { const wl = 380 + i * 5; return wl >= 600 && wl <= 700 ? 1 : 0; });
  const blueBand = Array.from({ length: 81 }, (_, i) => 380 + i * 5 <= 480 ? 1 : 0);
  const cr = reflectanceToColor(redBand);
  const cb = reflectanceToColor(blueBand);
  assert.ok(cr.rgb[0] > cr.rgb[1] && cr.rgb[0] > cr.rgb[2], 'red band should be red-dominant');
  assert.ok(cb.rgb[2] > cb.rgb[0], 'blue band should be blue-dominant');
});

test('ink choice always meets WCAG AA contrast for 4.5:1', () => {
  for (let i = 0; i < 256; i += 5) {
    for (const rgb of [[i, i, i], [i, 20, 255 - i], [255 - i, i, 30]]) {
      assert.ok(contrast(rgb, hexToRgb(inkFor(rgb))) >= 4.5, `${rgb}`);
    }
  }
});

function contrast(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
