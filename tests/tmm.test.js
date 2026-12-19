import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { csqrt, solvePolarized as solve, solveAtWavelength, solveSpectrum, _internal } from '../src/tmm.js';

const fixtures = JSON.parse(fs.readFileSync(new URL('./fixtures/tmm_reference.json', import.meta.url), 'utf8'));

function fresnelR(n0, n1, angleDeg, pol) {
  const th = (angleDeg * Math.PI) / 180;
  const st = (n0 * Math.sin(th)) / n1;
  const ct = Math.sqrt(1 - st * st);
  const rs = (n0 * Math.cos(th) - n1 * ct) / (n0 * Math.cos(th) + n1 * ct);
  const rp = (n1 * Math.cos(th) - n0 * ct) / (n1 * Math.cos(th) + n0 * ct);
  const r = pol === 's' ? rs : rp;
  return r * r;
}

test('complex helpers: multiply/divide round-trip and sqrt branch', () => {
  const { cmul, cdiv, cadd, cosSin } = _internal;
  const a = [1.2, -3.4];
  const b = [-0.7, 2.2];
  const sum = cadd(a, b);
  assert.ok(Math.abs(sum[0] - 0.5) < 1e-12 && Math.abs(sum[1] + 1.2) < 1e-12);
  const q = cdiv(cmul(a, b), b);
  assert.ok(Math.abs(q[0] - a[0]) < 1e-12 && Math.abs(q[1] - a[1]) < 1e-12);
  for (const [re, im] of [[4, 0], [0, 1], [-5, 0], [3, -4], [-0.79, 21.2], [1e-12, -1e-12]]) {
    const [x, y] = csqrt(re, im);
    assert.ok(Math.abs(x * x - y * y - re) < 1e-9 * (1 + Math.abs(re)));
    assert.ok(Math.abs(2 * x * y - im) < 1e-9 * (1 + Math.abs(im)));
    if (im >= 0) assert.ok(y >= -1e-12);
  }
  const d = [1.3, 2.1];
  const { cos, sin } = cosSin(d);
  const ident = cadd(cmul(cos, cos), cmul(sin, sin));
  assert.ok(Math.abs(ident[0] - 1) < 1e-12 && Math.abs(ident[1]) < 1e-12);
});

test('single dielectric interface matches Fresnel equations at any angle', () => {
  for (const pol of ['s', 'p']) {
    for (const angleDeg of [0, 15, 40, 70, 85]) {
      const r = solve({ wavelengthNm: 550, layers: [], exit: { n: 1.5, k: 0 }, angleDeg, polarization: pol });
      assert.ok(Math.abs(r.R - fresnelR(1, 1.5, angleDeg, pol)) < 1e-12, `${pol} ${angleDeg}`);
      assert.ok(Math.abs(r.R + r.T + r.A - 1) < 1e-12);
      assert.ok(r.T >= 0 && r.T <= 1);
    }
  }
});

test('Brewster angle: p reflectance vanishes for a dielectric interface', () => {
  const brewster = (Math.atan(1.5) * 180) / Math.PI;
  const p = solve({ wavelengthNm: 550, layers: [], exit: { n: 1.5, k: 0 }, angleDeg: brewster, polarization: 'p' });
  const s = solve({ wavelengthNm: 550, layers: [], exit: { n: 1.5, k: 0 }, angleDeg: brewster, polarization: 's' });
  assert.ok(p.R < 1e-12);
  assert.ok(s.R > 0.1);
});

test('absorbing substrate: power entering it is counted as T (tmm convention)', () => {
  const r = solve({ wavelengthNm: 550, layers: [], exit: { n: 0.4241, k: 2.4721 }, angleDeg: 0, polarization: 's' });
  assert.ok(Math.abs(r.R - 0.7915801327) < 1e-8);
  assert.ok(Math.abs(r.T - 0.2084198673) < 1e-8);
  const thick = solve({ wavelengthNm: 550, layers: [{ n: 0.4241, k: 2.4721, d: 80 }], exit: { n: 4.077, k: 0.028 }, angleDeg: 0, polarization: 's' });
  assert.ok(thick.R > 0.78 && thick.R < 1);
  assert.ok(Math.abs(thick.R + thick.T + thick.A - 1) < 1e-12);
});

test('quantum of agreement with the independent Python tmm package (51 cases)', () => {
  for (const c of fixtures.cases) {
    const r = solveAtWavelength({ ...c });
    const err = Math.max(Math.abs(r.R - c.reference.R), Math.abs(r.T - c.reference.T));
    assert.ok(err < 1e-9, `${c.id}: |dR|,|dT| = ${err}`);
    assert.ok(Math.abs(r.R + r.T + r.A - 1) < 1e-12, `${c.id}: energy sum`);
    assert.ok(r.A >= 0 && r.A <= 1, `${c.id}: A out of range`);
  }
});

test('unpolarised light is the mean of s and p', () => {
  const base = { wavelengthNm: 500, layers: [{ n: 2.3, k: 0, d: 60 }, { n: 1.46, k: 0, d: 90 }], exit: { n: 1.52, k: 0 }, angleDeg: 50 };
  const s = solveAtWavelength({ ...base, polarization: 's' });
  const p = solveAtWavelength({ ...base, polarization: 'p' });
  const u = solveAtWavelength({ ...base, polarization: 'u' });
  assert.ok(Math.abs(u.R - (s.R + p.R) / 2) < 1e-15);
  assert.ok(Math.abs(u.T - (s.T + p.T) / 2) < 1e-15);
});

test('spectrum solver agrees with single-wavelength solver', () => {
  const wavelengths = [380, 500, 550, 700, 780];
  const n = [2.4, 2.42, 2.43, 2.4, 2.36];
  const k = [0, 0, 0, 0, 0];
  const layers = [{ n, k, d: 56 }, { n: 1.46, k: [0.01, 0, 0, 0, 0.02], d: 94 }];
  const exit = { n: [4, 3.9, 3.8, 3.7, 3.6], k: [0.3, 0.1, 0.02, 0.05, 0.2] };
  const spec = solveSpectrum({ wavelengths, layers, exit, angleDeg: 25, polarization: 'u' });
  for (let i = 0; i < wavelengths.length; i++) {
    const one = solveAtWavelength({
      wavelengthNm: wavelengths[i],
      layers: [{ n: n[i], k: k[i], d: 56 }, { n: 1.46, k: layers[1].k[i], d: 94 }],
      exit: { n: exit.n[i], k: exit.k[i] }, angleDeg: 25, polarization: 'u',
    });
    assert.ok(Math.abs(one.R - spec.R[i]) < 1e-15);
    assert.ok(Math.abs(one.T - spec.T[i]) < 1e-15);
    assert.ok(Math.abs(one.A - spec.A[i]) < 1e-15);
  }
});

test('rejects invalid input', () => {
  const exit = { n: 1.5, k: 0 };
  assert.throws(() => solve({ wavelengthNm: 0, exit }));
  assert.throws(() => solve({ wavelengthNm: 500, exit, angleDeg: 90 }));
  assert.throws(() => solve({ wavelengthNm: 500, exit, polarization: 'x' }));
  assert.throws(() => solve({ wavelengthNm: 500, layers: [{ n: 1.5, k: 0, d: -1 }], exit }));
});
