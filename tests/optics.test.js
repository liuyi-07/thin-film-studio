import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, MATERIAL_BY_ID, AIR, CATEGORY_ORDER } from '../src/catalog.js';
import { MATERIALS, GRID_MIN, GRID_MAX, GRID_STEP } from '../src/data/materials.js';
import { WAVELENGTHS, spectrumOf, sweepThickness, evaluate, opticalStack } from '../src/optics.js';
import { PRESETS } from '../src/presets.js';
import { DEFAULT_STATE } from '../src/state.js';
import { reflectanceToColor } from '../src/color.js';

test('catalogue: 16 measured materials plus air, on a complete 5 nm grid', () => {
  assert.equal(MATERIALS.length, 16);
  assert.equal(CATALOG.length, 17);
  assert.equal(WAVELENGTHS.length, 81);
  assert.equal(WAVELENGTHS[0], 380);
  assert.equal(WAVELENGTHS.at(-1), 780);
  assert.equal((GRID_MAX - GRID_MIN) / GRID_STEP + 1, 81);
  assert.equal(new Set(CATALOG.map((m) => m.id)).size, CATALOG.length);
  for (const m of CATALOG) {
    assert.ok(CATEGORY_ORDER.includes(m.category), m.id);
    assert.equal(m.n.length, 81, m.id);
    assert.equal(m.k.length, 81, m.id);
    for (let i = 0; i < 81; i++) {
      assert.ok(Number.isFinite(m.n[i]) && m.n[i] > 0, `${m.id} n[${i}]`);
      assert.ok(Number.isFinite(m.k[i]) && m.k[i] >= 0, `${m.id} k[${i}]`);
    }
    assert.ok(m.source && m.source.ref && m.source.dataset, `${m.id} provenance`);
    assert.ok(m.name.en && m.name.zh, `${m.id} bilingual name`);
  }
  assert.equal(MATERIAL_BY_ID.get('air'), AIR);
  assert.ok(MATERIAL_BY_ID.get('au').k[30] > 2);
  assert.ok(MATERIAL_BY_ID.get('sio2').n[30] > 1.4 && MATERIAL_BY_ID.get('sio2').n[30] < 1.5);
});

test('presets are valid, physically sensible and energy-conserving', () => {
  assert.ok(PRESETS.length >= 6);
  const seen = new Set();
  for (const p of PRESETS) {
    assert.ok(!seen.has(p.id));
    seen.add(p.id);
    assert.ok(p.name.en && p.name.zh && p.blurb.en && p.blurb.zh);
    const { R, T, A } = spectrumOf(p.state);
    let sum = 0;
    for (let i = 0; i < 81; i++) {
      for (const v of [R[i], T[i], A[i]]) assert.ok(v >= 0 && v <= 1, `${p.id} value out of range`);
      sum += Math.abs(R[i] + T[i] + A[i] - 1);
    }
    assert.ok(sum / 81 < 1e-9, `${p.id} energy sum`);
    for (const key of ['substrate', 'polarization']) assert.ok(p.state[key]);
    for (const l of p.state.layers) assert.ok(MATERIAL_BY_ID.has(l.material) && l.thickness >= 0);
  }
});

test('evaluate agrees with raw spectra and reflectanceToColor', () => {
  const e = evaluate(DEFAULT_STATE);
  assert.equal(e.spectrum.R.length, 81);
  const direct = reflectanceToColor(e.spectrum.R);
  assert.equal(e.color.hex, direct.hex);
  assert.ok(e.mean.R > 0.1 && e.mean.R < 0.4);
  assert.ok(e.mean.R + e.mean.T + e.mean.A > 0.999 && e.mean.R + e.mean.T + e.mean.A < 1.001);
  const stack = opticalStack(DEFAULT_STATE);
  assert.equal(stack.layers.length, 1);
  assert.equal(stack.layers[0].n.length, 81);
});

test('angle and polarisation change the result; normal incidence does not depend on polarisation', () => {
  const s = evaluate({ ...DEFAULT_STATE, angleDeg: 0, polarization: 's' });
  const p = evaluate({ ...DEFAULT_STATE, angleDeg: 0, polarization: 'p' });
  assert.ok(Math.abs(s.mean.R - p.mean.R) < 1e-12);
  const u60 = evaluate({ ...DEFAULT_STATE, angleDeg: 60, polarization: 'u' });
  const s60 = evaluate({ ...DEFAULT_STATE, angleDeg: 60, polarization: 's' });
  const p60 = evaluate({ ...DEFAULT_STATE, angleDeg: 60, polarization: 'p' });
  assert.ok(Math.abs(u60.mean.R - (s60.mean.R + p60.mean.R) / 2) < 1e-12);
  assert.ok(Math.abs(s60.mean.R - p60.mean.R) > 1e-4);
});

test('thickness sweep: colour at the current thickness equals the live swatch', () => {
  const state = { layers: [{ material: 'sio2', thickness: 300 }], substrate: 'si', angleDeg: 20, polarization: 'u' };
  const res = sweepThickness(state, 0, { min: 0, max: 600, samples: 161 });
  assert.equal(res.thicknesses.length, 161);
  assert.equal(res.colors.length, 161);
  assert.equal(res.reflectances.length, 161);
  assert.equal(res.thicknesses[0], 0);
  assert.equal(res.thicknesses.at(-1), 600);
  assert.ok(Math.abs(res.thicknesses[80] - 300) < 1e-9);
  assert.equal(res.colors[80], evaluate(state).color.hex);
  assert.equal(res.reflectances[80], spectrumOf(state).R[WAVELENGTHS.indexOf(550)]); // 550 nm
  assert.notEqual(res.colors[0], res.colors[80]);
  assert.ok(res.colors.every((c) => /^#[0-9A-F]{6}$/.test(c)));
  // The input state must not be mutated by the sweep.
  assert.equal(state.layers[0].thickness, 300);
});

test('bare substrate and an absorbing mirror behave sensibly', () => {
  const bare = { layers: [], substrate: 'si', angleDeg: 0, polarization: 'u' };
  const si = evaluate(bare);
  assert.ok(si.mean.R > 0.25 && si.mean.R < 0.5);
  const gold = PRESETS.find((p) => p.id === 'gold');
  const g = evaluate(gold.state);
  assert.ok(g.mean.R > 0.5 && g.mean.A > 0.2);
  const mirror = evaluate({ layers: [{ material: 'ag', thickness: 300 }], substrate: 'sio2', angleDeg: 0, polarization: 'u' });
  assert.ok(mirror.mean.R > 0.9 && mirror.color.rgb.every((c) => c > 200));
});
