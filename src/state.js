/**
 * Stack state: shape, bounds, and the compact URL-hash serialisation.
 *
 *   #l=sio2:300,tio2:56,si&a=20&p=u
 *
 * `l` lists layers top-to-bottom as material:thickness(nm); the final bare
 * material is the substrate. `a` is the angle of incidence in degrees and
 * `p` the polarisation ('s', 'p' or 'u' for unpolarised).
 */

import { MATERIAL_BY_ID } from './catalog.js';

export const MAX_LAYERS = 12;
export const MAX_THICKNESS = 2000;
export const MIN_ANGLE = 0;
export const MAX_ANGLE = 85;
export const POLARIZATIONS = ['u', 's', 'p'];

/** The state a first-time visitor sees: the classic thermal-oxide wafer. */
export const DEFAULT_STATE = Object.freeze({
  layers: Object.freeze([Object.freeze({ material: 'sio2', thickness: 300 })]),
  substrate: 'si',
  angleDeg: 20,
  polarization: 'u',
});

export function cloneState(state) {
  return {
    layers: state.layers.map((l) => ({ material: l.material, thickness: l.thickness })),
    substrate: state.substrate,
    angleDeg: state.angleDeg,
    polarization: state.polarization,
  };
}

function formatNumber(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function encodeState(state) {
  const items = state.layers.map((l) => `${l.material}:${formatNumber(l.thickness)}`);
  items.push(state.substrate);
  return `l=${items.join(',')}&a=${formatNumber(state.angleDeg)}&p=${state.polarization}`;
}

function parseParams(raw) {
  const out = {};
  for (const part of raw.split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const key = i < 0 ? part : part.slice(0, i);
    const value = i < 0 ? '' : part.slice(i + 1);
    try {
      out[key] = decodeURIComponent(value.replace(/\+/g, ' '));
    } catch {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Parse a location hash. Returns null when the string is not a usable state
 * (empty, unknown material, malformed layer list...). Angle and polarisation
 * fall back to defaults; numbers are clamped to their legal range.
 *
 * @param {string} hash
 */
export function decodeState(hash) {
  if (typeof hash !== 'string') return null;
  const raw = hash.trim().replace(/^#/, '');
  if (!raw) return null;
  const params = parseParams(raw);
  if (params.l === undefined && params.a === undefined && params.p === undefined) return null;
  const layers = [];
  let substrate = DEFAULT_STATE.substrate;

  if (typeof params.l === 'string' && params.l.length > 0) {
    const items = params.l.split(',').map((s) => s.trim()).filter(Boolean);
    if (items.length < 1) return null;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const isLast = i === items.length - 1;
      const colon = item.indexOf(':');
      if (colon < 0) {
        if (!isLast) return null;
        if (!MATERIAL_BY_ID.has(item)) return null;
        substrate = item;
      } else {
        const id = item.slice(0, colon);
        const t = Number(item.slice(colon + 1));
        if (!MATERIAL_BY_ID.has(id)) return null;
        if (!Number.isFinite(t)) return null;
        if (layers.length >= MAX_LAYERS) return null;
        layers.push({
          material: id,
          thickness: Math.round(Math.min(MAX_THICKNESS, Math.max(0, t)) * 10) / 10,
        });
      }
    }
  } else {
    layers.push(...DEFAULT_STATE.layers.map((l) => ({ ...l })));
  }

  let angleDeg = DEFAULT_STATE.angleDeg;
  if (params.a !== undefined) {
    const a = Number(params.a);
    if (Number.isFinite(a)) angleDeg = Math.round(Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, a)) * 10) / 10;
  }
  let polarization = DEFAULT_STATE.polarization;
  if (POLARIZATIONS.includes(params.p)) polarization = params.p;
  return { layers, substrate, angleDeg, polarization };
}
