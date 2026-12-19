/**
 * Bridge between the data-driven material catalogue and the TMM solver.
 *
 * A stack state is: { layers: [{material, thickness}], substrate, angleDeg, polarization }
 * where `thickness` is in nm, `polarization` is 's' | 'p' | 'u' and the incident
 * medium is always air (n = 1).
 */

import { GRID_MAX, GRID_MIN, GRID_STEP } from './data/materials.js';
import { MATERIAL_BY_ID } from './catalog.js';
import { solveSpectrum } from './tmm.js';
import { reflectanceToColor } from './color.js';

/** The visible-spectrum sample grid: 380, 385, ..., 780 nm (81 points). */
export const WAVELENGTHS = Object.freeze(
  Array.from({ length: Math.round((GRID_MAX - GRID_MIN) / GRID_STEP) + 1 }, (_, i) => GRID_MIN + i * GRID_STEP),
);

export const INCIDENT_INDEX = 1;

function lookup(id) {
  const m = MATERIAL_BY_ID.get(id);
  if (!m) throw new Error(`Unknown material: ${id}`);
  return m;
}

/** Turn a stack state into the layer list expected by solveSpectrum. */
export function opticalStack(state) {
  const layers = state.layers.map((l) => {
    const m = lookup(l.material);
    return { n: m.n, k: m.k, d: l.thickness };
  });
  const s = lookup(state.substrate);
  return { layers, exit: { n: s.n, k: s.k } };
}

/**
 * R, T, A spectra (each 81 numbers, 0..1) for a state.
 * @param {object} state
 */
export function spectrumOf(state) {
  const { layers, exit } = opticalStack(state);
  return solveSpectrum({
    wavelengths: WAVELENGTHS,
    n0: INCIDENT_INDEX,
    layers,
    exit,
    angleDeg: state.angleDeg,
    polarization: state.polarization,
  });
}

/**
 * Colours of many thicknesses of one layer, all else held fixed.
 * @param {object} state
 * @param {number} layerIndex
 * @param {{min?:number,max?:number,samples?:number}} [options]
 * @returns {{thicknesses:number[], colors:string[], reflectances:number[]}}
 */
export function sweepThickness(state, layerIndex, { min = 0, max = 600, samples = 161 } = {}) {
  const count = Math.max(2, Math.floor(samples));
  const step = (max - min) / (count - 1);
  const thicknesses = [];
  const colors = [];
  const reflectances = [];
  const probe = { ...state, layers: state.layers.map((l) => ({ ...l })) };
  for (let i = 0; i < count; i++) {
    const t = min + step * i;
    probe.layers[layerIndex].thickness = t;
    const { R } = spectrumOf(probe);
    thicknesses.push(t);
    colors.push(reflectanceToColor(R).hex);
    reflectances.push(R[WAVELENGTHS.indexOf(550)]);
  }
  return { thicknesses, colors, reflectances };
}

/**
 * Everything derived from a state: spectra, colour, and summary metrics.
 */
export function evaluate(state) {
  const spectrum = spectrumOf(state);
  const color = reflectanceToColor(spectrum.R);
  let sumR = 0, sumT = 0, sumA = 0;
  for (let i = 0; i < WAVELENGTHS.length; i++) {
    sumR += spectrum.R[i];
    sumT += spectrum.T[i];
    sumA += spectrum.A[i];
  }
  const n = WAVELENGTHS.length;
  return {
    spectrum,
    color,
    mean: { R: sumR / n, T: sumT / n, A: sumA / n },
  };
}
