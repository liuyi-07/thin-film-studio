/**
 * Coherent transfer-matrix solver for planar, isotropic, non-magnetic thin films.
 *
 * Conventions
 *   - Wavelengths and thicknesses are both in nanometres (only their ratio matters).
 *   - Time dependence exp(-i w t); a passive medium has k >= 0.
 *   - The incident medium is lossless (n0 real), the exit medium may be absorbing.
 *   - Light enters from `incident` (index n0) and leaves into `exit` (complex n, k).
 *
 * Each layer is described by { n, k, d }. The stack is evaluated with the
 * characteristic-matrix method (Born & Wolf; Macleod), including both
 * polarisations and oblique incidence.
 */

const DEG2RAD = Math.PI / 180;

/** Multiply two complex numbers given as [re, im]. */
function cmul(a, b) {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

function cdiv(a, b) {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}

function cadd(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

/**
 * Principal square root of a complex number, with the branch chosen so that
 * a passive medium (k >= 0) has Im(q) >= 0.
 */
export function csqrt(a, b = 0) {
  const r = Math.hypot(a, b);
  let re = Math.sqrt(Math.max((r + a) / 2, 0));
  let im = Math.sqrt(Math.max((r - a) / 2, 0));
  if (b < 0) im = -im;
  if (im < 0) {
    re = -re;
    im = -im;
  }
  return [re, im];
}

/** Complex N^2 for a medium with refractive index n + i k. */
function nSquared(n, k) {
  return [n * n - k * k, 2 * n * k];
}

/**
 * Normalised transverse wavevector q = N cos(theta), from
 *   q^2 = N^2 - (n0 sin(theta0))^2.
 */
function qOf(n, k, alpha) {
  const n2 = nSquared(n, k);
  return csqrt(n2[0] - alpha * alpha, n2[1]);
}

/** Complex cos and sin of delta. */
function cosSin(delta) {
  const a = delta[0];
  const b = delta[1];
  const coshB = Math.cosh(b);
  const sinhB = Math.sinh(b);
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  return {
    cos: [cosA * coshB, -sinA * sinhB],
    sin: [sinA * coshB, cosA * sinhB],
  };
}

function clamp01(x) {
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

/**
 * Solve one polarisation at one wavelength.
 *
 * @param {object} p
 * @param {number} p.wavelengthNm
 * @param {number} [p.n0=1]            refractive index of the incident medium (real)
 * @param {{n:number,k:number}[]} [p.layers=[]]  layers from the incident side to the exit side
 * @param {{n:number,k:number}} p.exit  semi-infinite exit medium
 * @param {number} [p.angleDeg=0]      angle of incidence in the incident medium
 * @param {'s'|'p'} [p.polarization='s']
 * @returns {{R:number,T:number,A:number}}
 */
export function solvePolarized({ wavelengthNm, n0 = 1, layers = [], exit, angleDeg = 0, polarization = 's' }) {
  if (!(wavelengthNm > 0)) throw new RangeError('wavelengthNm must be positive');
  if (angleDeg < 0 || angleDeg >= 90) throw new RangeError('angleDeg must be in [0, 90)');
  if (!exit || !(exit.n >= 0) || !(exit.k >= 0)) throw new RangeError('exit medium must have n >= 0 and k >= 0');
  if (!(n0 > 0)) throw new RangeError('n0 must be positive');
  const isP = polarization === 'p';
  if (!isP && polarization !== 's') throw new RangeError("polarization must be 's' or 'p'");

  const theta = angleDeg * DEG2RAD;
  const alpha = n0 * Math.sin(theta);
  const q0 = n0 * Math.cos(theta);

  // Matrix product of all layers: M = M_1 M_2 ... M_N.
  let m00 = [1, 0], m01 = [0, 0], m10 = [0, 0], m11 = [1, 0];
  const k0 = (2 * Math.PI) / wavelengthNm;

  for (const layer of layers) {
    const { n, k, d } = layer;
    if (!(d >= 0)) throw new RangeError('layer thickness must be >= 0');
    const q = qOf(n, k, alpha);
    const N2 = nSquared(n, k);
    // Admittance eta (s: q; p: N^2 / q) and phase delta = k0 * d * q.
    let eta;
    if (isP) eta = cdiv(N2, q);
    else eta = q;
    const delta = [k0 * d * q[0], k0 * d * q[1]];
    const { cos, sin } = cosSin(delta);
    // -i * sin(delta), consistent with the exp(-i w t) convention used here
    // (Macleod's exp(+i w t) form has +i instead; mixing the two flips the
    // sign of the phase term and breaks absorbing layers).
    const iSin = [sin[1], -sin[0]];
    const a01 = cdiv(iSin, eta);
    const a10 = cmul(eta, iSin);

    const n00 = cadd(cmul(m00, cos), cmul(m01, a10));
    const n01 = cadd(cmul(m00, a01), cmul(m01, cos));
    const n10 = cadd(cmul(m10, cos), cmul(m11, a10));
    const n11 = cadd(cmul(m10, a01), cmul(m11, cos));
    m00 = n00; m01 = n01; m10 = n10; m11 = n11;
  }

  // Exit admittance.
  const qs = qOf(exit.n, exit.k, alpha);
  const ex = isP ? cdiv(nSquared(exit.n, exit.k), qs) : qs;
  const eta0 = isP ? (n0 * n0) / q0 : q0;

  // B = M00 + M01 eta_s ; C = M10 + M11 eta_s
  const B = cadd(m00, cmul(m01, ex));
  const C = cadd(m10, cmul(m11, ex));
  const eta0B = [eta0 * B[0], eta0 * B[1]];
  const den = cadd(eta0B, C);
  const num = [eta0B[0] - C[0], eta0B[1] - C[1]];
  const den2 = den[0] * den[0] + den[1] * den[1];
  const R = clamp01((num[0] * num[0] + num[1] * num[1]) / den2);
  const T = clamp01((4 * eta0 * ex[0]) / den2);
  const A = Math.max(0, 1 - R - T);
  return { R, T, A };
}

/**
 * Solve both polarisations and (unless a single one is requested) return
 * their arithmetic mean: the response of unpolarised light.
 *
 * @param {object} p  same as solvePolarized, plus `polarization: 's'|'p'|'u'`
 */
export function solveAtWavelength({ wavelengthNm, n0 = 1, layers = [], exit, angleDeg = 0, polarization = 'u' }) {
  if (polarization === 's' || polarization === 'p') {
    return solvePolarized({ wavelengthNm, n0, layers, exit, angleDeg, polarization });
  }
  if (polarization !== 'u') throw new RangeError("polarization must be 's', 'p' or 'u'");
  const s = solvePolarized({ wavelengthNm, n0, layers, exit, angleDeg, polarization: 's' });
  const p = solvePolarized({ wavelengthNm, n0, layers, exit, angleDeg, polarization: 'p' });
  const R = (s.R + p.R) / 2;
  const T = (s.T + p.T) / 2;
  return { R, T, A: Math.max(0, 1 - R - T) };
}

/**
 * Evaluate a stack over a wavelength grid.
 *
 * @param {object} p
 * @param {number[]} p.wavelengths
 * @param {number} [p.n0=1]
 * @param {{n:number[]|number,k:number[]|number,d:number}[]} p.layers  n/k may be scalars or per-wavelength arrays
 * @param {{n:number[]|number,k:number[]|number}} p.exit
 * @param {number} [p.angleDeg=0]
 * @param {'s'|'p'|'u'} [p.polarization='u']
 */
export function solveSpectrum({ wavelengths, n0 = 1, layers = [], exit, angleDeg = 0, polarization = 'u' }) {
  const n = wavelengths.length;
  const R = new Array(n), T = new Array(n), A = new Array(n);
  for (let i = 0; i < n; i++) {
    const ls = layers.map((l) => ({
      n: Array.isArray(l.n) ? l.n[i] : l.n,
      k: Array.isArray(l.k) ? l.k[i] : l.k,
      d: l.d,
    }));
    const ex = {
      n: Array.isArray(exit.n) ? exit.n[i] : exit.n,
      k: Array.isArray(exit.k) ? exit.k[i] : exit.k,
    };
    const res = solveAtWavelength({ wavelengthNm: wavelengths[i], n0, layers: ls, exit: ex, angleDeg, polarization });
    R[i] = res.R; T[i] = res.T; A[i] = res.A;
  }
  return { R, T, A };
}

// Exported for unit tests of the complex helpers.
export const _internal = { cmul, cdiv, cadd, cosSin };
