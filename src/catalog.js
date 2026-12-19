/**
 * Material catalogue: the committed n,k datasets plus the reference medium air.
 */

import MATERIALS from './data/materials.js';

const grid = (value) => Array.from({ length: 81 }, () => value);

/** Air is the incident medium and is also selectable as a layer or exit medium. */
export const AIR = Object.freeze({
  id: 'air',
  symbol: 'Air',
  name: { en: 'Air', zh: '空气' },
  category: 'gas',
  note: { en: 'Reference medium, n = 1 exactly.', zh: '参考介质，n 恒为 1。' },
  source: {
    ref: 'By definition (vacuum / air, n = 1)',
    doi: '',
    database: 'https://en.wikipedia.org/wiki/Refractive_index',
    dataset: 'constant n = 1',
  },
  n: grid(1),
  k: grid(0),
});

/** All selectable materials, in the order the dropdown presents them. */
export const CATALOG = [...MATERIALS, AIR];

export const MATERIAL_BY_ID = new Map(CATALOG.map((m) => [m.id, m]));

/** Category order for <optgroup> and colour coding. */
export const CATEGORY_ORDER = ['high', 'low', 'semi', 'metal', 'liquid', 'gas'];

/** Short label shown in a <select>: symbol + English/Chinese name. */
export function materialLabel(material, lang = 'en') {
  const name = lang === 'zh' ? material.name.zh : material.name.en;
  return `${material.symbol} — ${name}`;
}

/** Muted swatch tint for a material family (used on layer rows, not for simulation). */
export const CATEGORY_TINT = {
  high: { base: '#c9b8ff', ink: '#4b2bb3' },
  low: { base: '#a8e2e4', ink: '#0d6b70' },
  semi: { base: '#b8c3cc', ink: '#36434e' },
  metal: { base: '#f3cf8a', ink: '#7a4a07' },
  liquid: { base: '#a9cff1', ink: '#1a4f86' },
  gas: { base: '#e3e8ec', ink: '#4d5964' },
};
