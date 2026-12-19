/**
 * Ready-made stacks. Every preset is an ordinary state; nothing is special-cased.
 */

import { DEFAULT_STATE } from './state.js';

export const PRESETS = [
  {
    id: 'wafer',
    name: { en: 'Silicon wafer', zh: '硅片' },
    blurb: { en: '300 nm of thermal oxide on silicon.', zh: '硅上 300 nm 热氧化层。' },
    state: {
      layers: [{ material: 'sio2', thickness: 300 }],
      substrate: 'si', angleDeg: 20, polarization: 'u',
    },
  },
  {
    id: 'soap',
    name: { en: 'Soap film', zh: '肥皂膜' },
    blurb: { en: 'A 320 nm water film hanging in air.', zh: '悬在空气中的 320 nm 水膜。' },
    state: {
      layers: [{ material: 'h2o', thickness: 320 }],
      substrate: 'air', angleDeg: 10, polarization: 'u',
    },
  },
  {
    id: 'ar',
    name: { en: 'Antireflection', zh: '减反射膜' },
    blurb: { en: 'A quarter-wave MgF₂ layer on silicon.', zh: '硅上四分之一波长的 MgF₂ 层。' },
    state: {
      layers: [{ material: 'mgf2', thickness: 98 }],
      substrate: 'si', angleDeg: 8, polarization: 'u',
    },
  },
  {
    id: 'bragg',
    name: { en: 'Bragg mirror', zh: '布拉格反射镜' },
    blurb: { en: 'Four TiO₂/SiO₂ pairs tuned near 550 nm.', zh: '四对 TiO₂/SiO₂，调谐在 550 nm 附近。' },
    state: {
      layers: [
        { material: 'tio2', thickness: 56 }, { material: 'sio2', thickness: 94 },
        { material: 'tio2', thickness: 56 }, { material: 'sio2', thickness: 94 },
        { material: 'tio2', thickness: 56 }, { material: 'sio2', thickness: 94 },
        { material: 'tio2', thickness: 56 }, { material: 'sio2', thickness: 94 },
      ],
      substrate: 'sio2', angleDeg: 10, polarization: 'u',
    },
  },
  {
    id: 'gold',
    name: { en: 'Gold mirror', zh: '金镜' },
    blurb: { en: '80 nm of gold over a thin chromium layer.', zh: '80 nm 金层，下面是一层薄铬。' },
    state: {
      layers: [{ material: 'cr', thickness: 5 }, { material: 'au', thickness: 80 }],
      substrate: 'si', angleDeg: 20, polarization: 'u',
    },
  },
  {
    id: 'titania',
    name: { en: 'Titania on glass', zh: '玻璃上的二氧化钛' },
    blurb: { en: 'A single 120 nm high-index film.', zh: '单层 120 nm 高折射率薄膜。' },
    state: {
      layers: [{ material: 'tio2', thickness: 120 }],
      substrate: 'sio2', angleDeg: 20, polarization: 'u',
    },
  },
];

export const PRESET_BY_ID = new Map(PRESETS.map((p) => [p.id, p]));

export { DEFAULT_STATE };
