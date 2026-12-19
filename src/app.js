/**
 * Thin-Film Studio — UI wiring.
 *
 * State flows one way: `state` → evaluate() → swatch, metrics, ribbon, chart.
 * The URL hash is a permalink to the state; the ribbon's sweep layer is the
 * only piece of view state that is not serialised.
 */
import {
  CATALOG, CATEGORY_ORDER, MATERIAL_BY_ID, materialLabel,
} from './catalog.js';
import { WAVELENGTHS, evaluate, sweepThickness } from './optics.js';
import { PRESETS, PRESET_BY_ID } from './presets.js';
import {
  cloneState, decodeState, encodeState, DEFAULT_STATE,
  MAX_LAYERS, MAX_THICKNESS, MIN_ANGLE, MAX_ANGLE, POLARIZATIONS,
} from './state.js';
import { renderChart } from './charts.js';
import { createShareCard } from './sharecard.js';
import { inkFor } from './color.js';
import { detectLang, t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const IDX_550 = WAVELENGTHS.indexOf(550);
const SITE = 'https://github.com/liuyi-07/thin-film-studio';

const els = {
  bench: $('bench'),
  layers: $('layers'),
  empty: $('layersEmpty'),
  addLayer: $('addLayer'),
  substrate: $('substrate'),
  angle: $('angle'),
  angleOut: $('angleOut'),
  polGroup: $('polGroup'),
  polDesc: $('polDesc'),
  swatch: $('swatch'),
  swatchHex: $('swatchHex'),
  swatchRgb: $('swatchRgb'),
  statR: $('statR'), statT: $('statT'), statA: $('statA'),
  barR: $('barR'), barT: $('barT'), barA: $('barA'),
  gamutNote: $('gamutNote'),
  ribbonBlock: $('ribbonBlock'),
  sweepSelect: $('sweepSelect'),
  ribbonTrack: $('ribbonTrack'),
  ribbonCanvas: $('ribbonCanvas'),
  ribbonMarker: $('ribbonMarker'),
  ribbonValue: $('ribbonValue'),
  ribbonTicks: $('ribbonTicks'),
  chart: $('chart'),
  presetGrid: $('presetGrid'),
  copyLink: $('copyLink'),
  exportCsv: $('exportCsv'),
  savePng: $('savePng'),
  toast: $('toast'),
};

let storage = null;
try { storage = window.localStorage; } catch { /* storage can be blocked */ }

let lang = detectLang(storage);
let state = cloneState(DEFAULT_STATE);
let sweepIndex = 0;
let layerEls = [];
let sweepMax = 600;
let result = null;
let rafId = 0;
let toastTimer = 0;
let draggingRibbon = false;
let lastChartWidth = 0;
let fontsPromise = null;
const presetCache = new Map();

const fromHash = decodeState(location.hash);
if (fromHash) state = fromHash;

// ---------------------------------------------------------------- formatting

const fmtThickness = (v) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};
const fmtAngle = (v) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};
const pct = (v) => `${(v * 100).toFixed(1)}%`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const symbolOf = (id) => {
  const m = MATERIAL_BY_ID.get(id);
  return m ? m.symbol : id;
};

// ------------------------------------------------------------------- i18n

function applyI18n() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t(lang, 'meta.title');
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', t(lang, 'meta.description'));
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(lang, el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(lang, el.dataset.i18nHtml);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(lang, el.dataset.i18nAria));
  for (const b of document.querySelectorAll('[data-lang]')) {
    const on = b.dataset.lang === lang;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

function setLang(next) {
  if ((next !== 'en' && next !== 'zh') || next === lang) return;
  lang = next;
  try { if (storage) storage.setItem('tfs-lang', lang); } catch { /* ignore */ }
  applyI18n();
  fillMaterialSelect(els.substrate, state.substrate);
  rebuildLayerRows();
  renderPresets();
  render();
}

// -------------------------------------------------------------- layer rows

function fillMaterialSelect(select, current) {
  select.textContent = '';
  for (const cat of CATEGORY_ORDER) {
    const items = CATALOG.filter((m) => m.category === cat);
    if (!items.length) continue;
    const g = document.createElement('optgroup');
    g.label = t(lang, 'cat.' + cat);
    for (const m of items) {
      const o = document.createElement('option');
      o.value = m.id;
      o.textContent = materialLabel(m, lang);
      g.appendChild(o);
    }
    select.appendChild(g);
  }
  if (current) select.value = current;
}

function buildLayerRow(i) {
  const l = state.layers[i];
  const row = document.createElement('div');
  row.className = 'layer';
  row.dataset.index = String(i);

  const num = document.createElement('span');
  num.className = 'layer__num';
  num.textContent = String(i + 1).padStart(2, '0');

  const sel = document.createElement('select');
  sel.className = 'layer__mat';
  sel.dataset.role = 'mat';
  sel.setAttribute('aria-label', t(lang, 'bench.aria.mat', { n: i + 1 }));
  fillMaterialSelect(sel, l.material);

  const wrap = document.createElement('label');
  wrap.className = 'layer__thick';
  const input = document.createElement('input');
  input.type = 'number';
  input.inputMode = 'decimal';
  input.min = '0';
  input.max = String(MAX_THICKNESS);
  input.step = '1';
  input.dataset.role = 'thick';
  input.value = fmtThickness(l.thickness);
  input.setAttribute('aria-label', t(lang, 'bench.aria.thick', { n: i + 1 }));
  const unit = document.createElement('span');
  unit.textContent = 'nm';
  wrap.append(input, unit);

  const rm = document.createElement('button');
  rm.type = 'button';
  rm.className = 'layer__remove';
  rm.dataset.role = 'remove';
  rm.setAttribute('aria-label', t(lang, 'bench.aria.remove', { n: i + 1 }));
  rm.innerHTML = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  row.append(num, sel, wrap, rm);
  return { root: row, mat: sel, thick: input, num };
}

function rebuildLayerRows() {
  els.layers.textContent = '';
  layerEls = state.layers.map((_, i) => {
    const r = buildLayerRow(i);
    els.layers.appendChild(r.root);
    return r;
  });
  syncLayerRows();
}

/** Update existing rows in place so typing never loses focus. */
function syncLayerRows() {
  if (layerEls.length !== state.layers.length) {
    rebuildLayerRows();
    return;
  }
  state.layers.forEach((l, i) => {
    const r = layerEls[i];
    if (r.mat.value !== l.material) r.mat.value = l.material;
    if (document.activeElement !== r.thick) {
      const next = fmtThickness(l.thickness);
      if (r.thick.value !== next) r.thick.value = next;
    }
  });
  els.empty.hidden = state.layers.length > 0;
  els.addLayer.disabled = state.layers.length >= MAX_LAYERS;
}

// -------------------------------------------------------------- observation

function renderRibbon() {
  const has = state.layers.length > 0;
  els.ribbonBlock.dataset.empty = has ? 'false' : 'true';
  syncSweepSelect();
  if (!has) {
    els.ribbonTrack.setAttribute('aria-valuenow', '0');
    els.ribbonTrack.setAttribute('aria-label', t(lang, 'obs.ribbon.empty'));
    return;
  }
  sweepIndex = clamp(sweepIndex, 0, state.layers.length - 1);
  const layer = state.layers[sweepIndex];
  const m = MATERIAL_BY_ID.get(layer.material);
  const mag = Math.hypot(m.n[IDX_550], m.k[IDX_550]) || 1;
  const period = 550 / (2 * mag);
  const want = Math.max(2 * period, layer.thickness * 1.15 + 50, 120);
  sweepMax = clamp(Math.ceil(want / 50) * 50, 100, MAX_THICKNESS);

  const sw = sweepThickness(state, sweepIndex, { min: 0, max: sweepMax, samples: 161 });
  const data = new Uint8ClampedArray(sw.colors.length * 4);
  for (let i = 0; i < sw.colors.length; i++) {
    const hex = sw.colors[i];
    data[i * 4] = parseInt(hex.slice(1, 3), 16);
    data[i * 4 + 1] = parseInt(hex.slice(3, 5), 16);
    data[i * 4 + 2] = parseInt(hex.slice(5, 7), 16);
    data[i * 4 + 3] = 255;
  }
  els.ribbonCanvas.width = sw.colors.length;
  els.ribbonCanvas.height = 1;
  els.ribbonCanvas.getContext('2d').putImageData(new ImageData(data, sw.colors.length, 1), 0, 0);

  const ratio = clamp(layer.thickness / sweepMax, 0, 1);
  els.ribbonMarker.style.left = `${(ratio * 100).toFixed(2)}%`;
  els.ribbonValue.textContent = `${fmtThickness(layer.thickness)} nm`;
  els.ribbonTrack.setAttribute('aria-valuemin', '0');
  els.ribbonTrack.setAttribute('aria-valuemax', String(MAX_THICKNESS));
  els.ribbonTrack.setAttribute('aria-valuenow', String(Math.round(layer.thickness)));
  els.ribbonTrack.setAttribute('aria-valuetext', `${fmtThickness(layer.thickness)} nm`);
  els.ribbonTrack.setAttribute('aria-label', t(lang, 'obs.ribbon.aria', { v: fmtThickness(layer.thickness), max: fmtThickness(sweepMax) }));

  els.ribbonTicks.textContent = '';
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const s = document.createElement('span');
    s.textContent = String(Math.round(sweepMax * f));
    els.ribbonTicks.appendChild(s);
  }
}

function syncSweepSelect() {
  const sel = els.sweepSelect;
  const key = `${lang}|${state.layers.map((l, i) => `${i}:${l.material}`).join(',')}`;
  if (sel.dataset.key !== key) {
    sel.textContent = '';
    state.layers.forEach((l, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = t(lang, 'obs.ribbon.layer', { n: i + 1, m: symbolOf(l.material) });
      sel.appendChild(o);
    });
    sel.dataset.key = key;
  }
  sweepIndex = clamp(sweepIndex, 0, Math.max(0, state.layers.length - 1));
  sel.value = String(sweepIndex);
  sel.disabled = state.layers.length === 0;
}

function renderObservation() {
  result = evaluate(state);
  const { color, mean, spectrum } = result;

  els.swatch.style.background = color.hex;
  els.swatch.style.color = inkFor(color.rgb);
  els.swatch.setAttribute('aria-label', t(lang, 'obs.swatch.aria', { hex: color.hex.toUpperCase() }));
  els.swatchHex.textContent = color.hex.toUpperCase();
  els.swatchRgb.textContent = `sRGB ${color.rgb.join(' ')}`;

  els.statR.textContent = pct(mean.R);
  els.statT.textContent = pct(mean.T);
  els.statA.textContent = pct(mean.A);
  els.barR.style.width = `${clamp(mean.R * 100, 1, 100)}%`;
  els.barT.style.width = `${clamp(mean.T * 100, 1, 100)}%`;
  els.barA.style.width = `${clamp(mean.A * 100, 1, 100)}%`;

  els.gamutNote.hidden = !color.gamutMapped;
  if (color.gamutMapped) {
    els.gamutNote.textContent = t(lang, 'obs.gamut', { p: String(Math.round(color.desaturation * 100)) });
  }

  const w = Math.round(els.chart.getBoundingClientRect().width) || 560;
  lastChartWidth = w;
  renderChart(els.chart, spectrum, {
    wavelengths: WAVELENGTHS,
    width: w,
    ariaLabel: t(lang, 'obs.chart.aria', { r: (mean.R * 100).toFixed(1), t: (mean.T * 100).toFixed(1), a: (mean.A * 100).toFixed(1) }),
  });

  renderRibbon();
}

// ------------------------------------------------------------------- presets

function presetResult(p) {
  if (!presetCache.has(p.id)) presetCache.set(p.id, evaluate(p.state));
  return presetCache.get(p.id);
}

function stackSummary(st) {
  if (st.layers.length > 3) return `${t(lang, 'presets.layers', { n: st.layers.length })} → ${symbolOf(st.substrate)}`;
  if (st.layers.length === 0) return symbolOf(st.substrate);
  return `${st.layers.map((l) => `${symbolOf(l.material)} ${fmtThickness(l.thickness)} nm`).join(' / ')} → ${symbolOf(st.substrate)}`;
}

function renderPresets() {
  els.presetGrid.textContent = '';
  const cur = encodeState(state);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  PRESETS.forEach((p, i) => {
    const ev = presetResult(p);
    const active = encodeState(p.state) === cur;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `preset${active ? ' is-active' : ''}`;
    btn.dataset.preset = p.id;
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', t(lang, 'presets.aria', { name: p.name[lang] }));
    btn.innerHTML = `
      <span class="preset__swatch" style="background:${ev.color.hex};color:${inkFor(ev.color.rgb)}">
        <span class="preset__idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="preset__hex">${ev.color.hex}</span>
      </span>
      <span class="preset__body">
        <span class="preset__name">${p.name[lang]}</span>
        <span class="preset__blurb">${p.blurb[lang]}</span>
        <span class="preset__stack">${stackSummary(p.state)}</span>
        <span class="preset__foot">
          <span class="preset__rt">R ${(ev.mean.R * 100).toFixed(1)}% · T ${(ev.mean.T * 100).toFixed(1)}%</span>
          <span class="preset__badge">${t(lang, 'presets.active')}</span>
        </span>
      </span>`;
    btn.addEventListener('click', () => {
      loadPreset(p.id);
      els.bench.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    els.presetGrid.appendChild(btn);
  });
}

function loadPreset(id) {
  const p = PRESET_BY_ID.get(id);
  if (!p) return;
  state = cloneState(p.state);
  sweepIndex = 0;
  rebuildLayerRows();
  render();
}

// -------------------------------------------------------------------- render

function render() {
  if (els.substrate.value !== state.substrate) els.substrate.value = state.substrate;
  if (els.angle.value !== String(state.angleDeg)) els.angle.value = String(state.angleDeg);
  els.angleOut.textContent = `${fmtAngle(state.angleDeg)}°`;
  els.angle.style.setProperty('--fill', `${((state.angleDeg - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE) * 100).toFixed(1)}%`);
  for (const b of els.polGroup.querySelectorAll('[data-pol]')) {
    const on = b.dataset.pol === state.polarization;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  }
  els.polDesc.textContent = t(lang, 'bench.pol.desc.' + state.polarization);

  syncLayerRows();
  renderObservation();

  try { history.replaceState(null, '', `#${encodeState(state)}`); } catch { /* e.g. sandboxed file:// */ }

  const cur = encodeState(state);
  for (const b of els.presetGrid.querySelectorAll('.preset')) {
    const p = PRESET_BY_ID.get(b.dataset.preset);
    const on = !!p && encodeState(p.state) === cur;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

function scheduleRender() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    render();
  });
}

// --------------------------------------------------------------- interactions

function setSweepThickness(v) {
  if (!state.layers[sweepIndex]) return;
  const next = Math.round(clamp(v, 0, MAX_THICKNESS) * 10) / 10;
  if (state.layers[sweepIndex].thickness === next) return;
  state.layers[sweepIndex].thickness = next;
  scheduleRender();
}

function thicknessFromPointer(e) {
  const rect = els.ribbonTrack.getBoundingClientRect();
  if (!rect.width) return 0;
  const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
  return ratio * sweepMax;
}

function showToast(message, ms = 2800) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  els.toast.classList.remove('is-on');
  void els.toast.offsetWidth;
  els.toast.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('is-on');
    els.toast.hidden = true;
  }, ms);
}

function ensureFonts() {
  if (!fontsPromise) {
    if (!document.fonts || !document.fonts.load) fontsPromise = Promise.resolve();
    else {
      fontsPromise = Promise.all([
        document.fonts.load('600 32px "Bricolage Grotesque"'),
        document.fonts.load('700 118px "Bricolage Grotesque"'),
        document.fonts.load('600 66px "Bricolage Grotesque"'),
        document.fonts.load('600 26px "Instrument Sans"'),
        document.fonts.load('400 15px "Instrument Sans"'),
        document.fonts.load('500 16px "IBM Plex Mono"'),
        document.fonts.load('400 15px "IBM Plex Mono"'),
      ]).then(() => document.fonts.ready).catch(() => {});
    }
  }
  return fontsPromise;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function fileStem() {
  const r = result || evaluate(state);
  return `thin-film-studio-${r.color.hex.slice(1)}-${Math.round(state.angleDeg)}deg`;
}

function buildCsv(r) {
  const lines = [];
  lines.push('# Thin-Film Studio - coherent transfer-matrix spectrum');
  lines.push(`# angle_deg=${fmtAngle(state.angleDeg)}`);
  lines.push(`# polarization=${state.polarization}`);
  lines.push(`# layers(top to bottom): ${state.layers.length ? state.layers.map((l) => `${l.material}:${fmtThickness(l.thickness)}nm`).join(', ') : 'none (bare substrate)'}`);
  lines.push(`# substrate: ${state.substrate}`);
  lines.push('# incident_medium: air (n=1.000)');
  lines.push('# units: thickness nm, wavelength nm');
  lines.push(`# mean_R=${r.mean.R.toFixed(6)}, mean_T=${r.mean.T.toFixed(6)}, mean_A=${r.mean.A.toFixed(6)}`);
  lines.push('# T is the power entering the exit medium; A is absorption inside the layers; R + T + A = 1.');
  lines.push('wavelength_nm,R,T,A');
  const six = (v) => (Math.abs(v) < 5e-7 ? 0 : clamp(v, 0, 1)).toFixed(6);
  for (let i = 0; i < WAVELENGTHS.length; i++) {
    lines.push(`${WAVELENGTHS[i]},${six(r.spectrum.R[i])},${six(r.spectrum.T[i])},${six(r.spectrum.A[i])}`);
  }
  return `\ufeff${lines.join('\r\n')}\r\n`;
}

async function copyLink() {
  let text = `${SITE}#${encodeState(state)}`;
  try {
    const url = new URL(location.href);
    url.hash = encodeState(state);
    text = url.href;
  } catch { /* fall back to the canonical site URL */ }
  try {
    await navigator.clipboard.writeText(text);
    showToast(t(lang, 'toast.copied'));
  } catch {
    showToast(t(lang, 'toast.copyfail'), 3800);
  }
}

function exportCsv() {
  const r = result || evaluate(state);
  downloadBlob(new Blob([buildCsv(r)], { type: 'text/csv;charset=utf-8' }), `${fileStem()}.csv`);
}

async function savePng() {
  try {
    await ensureFonts();
    const r = result || evaluate(state);
    const canvas = createShareCard(r, state);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas.toBlob returned null');
    downloadBlob(blob, `${fileStem()}.png`);
  } catch (err) {
    console.error(err);
    showToast(t(lang, 'toast.pngfail'));
  }
}

function bindEvents() {
  els.addLayer.addEventListener('click', () => {
    if (state.layers.length >= MAX_LAYERS) return;
    const last = state.layers[state.layers.length - 1];
    state.layers.push({ material: last && last.material === 'sio2' ? 'tio2' : 'sio2', thickness: 100 });
    sweepIndex = state.layers.length - 1;
    rebuildLayerRows();
    render();
  });

  els.layers.addEventListener('change', (e) => {
    const tgt = e.target;
    if (!(tgt instanceof HTMLSelectElement) || tgt.dataset.role !== 'mat') return;
    const row = tgt.closest('.layer');
    if (!row) return;
    const i = Number(row.dataset.index);
    if (!state.layers[i]) return;
    state.layers[i].material = tgt.value;
    render();
  });

  els.layers.addEventListener('input', (e) => {
    const tgt = e.target;
    if (!(tgt instanceof HTMLInputElement) || tgt.dataset.role !== 'thick') return;
    const row = tgt.closest('.layer');
    if (!row) return;
    const i = Number(row.dataset.index);
    if (!state.layers[i]) return;
    const raw = tgt.value.trim();
    if (raw === '' || raw === '-' || raw === '.') return;
    const v = Number(raw);
    if (!Number.isFinite(v)) return;
    const next = Math.round(clamp(v, 0, MAX_THICKNESS) * 10) / 10;
    if (state.layers[i].thickness === next) return;
    state.layers[i].thickness = next;
    scheduleRender();
  });

  els.layers.addEventListener('focusout', (e) => {
    const tgt = e.target;
    if (!(tgt instanceof HTMLInputElement) || tgt.dataset.role !== 'thick') return;
    const row = tgt.closest('.layer');
    if (!row) return;
    const l = state.layers[Number(row.dataset.index)];
    if (l) tgt.value = fmtThickness(l.thickness);
  });

  els.layers.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-role="remove"]') : null;
    if (!btn) return;
    const row = btn.closest('.layer');
    if (!row) return;
    const i = Number(row.dataset.index);
    if (!state.layers[i]) return;
    state.layers.splice(i, 1);
    if (i < sweepIndex) sweepIndex -= 1;
    if (sweepIndex >= state.layers.length) sweepIndex = Math.max(0, state.layers.length - 1);
    rebuildLayerRows();
    render();
  });

  els.substrate.addEventListener('change', () => {
    state.substrate = els.substrate.value;
    render();
  });

  els.angle.addEventListener('input', () => {
    const v = Number(els.angle.value);
    if (!Number.isFinite(v)) return;
    state.angleDeg = Math.round(clamp(v, MIN_ANGLE, MAX_ANGLE) * 10) / 10;
    scheduleRender();
  });

  els.polGroup.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-pol]') : null;
    if (!btn) return;
    const pol = btn.dataset.pol;
    if (!POLARIZATIONS.includes(pol)) return;
    state.polarization = pol;
    render();
  });

  els.sweepSelect.addEventListener('change', () => {
    sweepIndex = Number(els.sweepSelect.value) || 0;
    renderRibbon();
  });

  els.ribbonTrack.addEventListener('pointerdown', (e) => {
    if (!state.layers[sweepIndex]) return;
    draggingRibbon = true;
    try { els.ribbonTrack.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    setSweepThickness(thicknessFromPointer(e));
    e.preventDefault();
  });
  els.ribbonTrack.addEventListener('pointermove', (e) => {
    if (!draggingRibbon) return;
    setSweepThickness(thicknessFromPointer(e));
  });
  const endDrag = (e) => {
    if (!draggingRibbon) return;
    draggingRibbon = false;
    try { els.ribbonTrack.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  els.ribbonTrack.addEventListener('pointerup', endDrag);
  els.ribbonTrack.addEventListener('pointercancel', endDrag);

  els.ribbonTrack.addEventListener('keydown', (e) => {
    if (!state.layers[sweepIndex]) return;
    const cur = state.layers[sweepIndex].thickness;
    const step = e.shiftKey ? 10 : 1;
    let next;
    switch (e.key) {
      case 'ArrowLeft': case 'ArrowDown': next = cur - step; break;
      case 'ArrowRight': case 'ArrowUp': next = cur + step; break;
      case 'PageDown': next = cur - 10; break;
      case 'PageUp': next = cur + 10; break;
      case 'Home': next = 0; break;
      case 'End': next = MAX_THICKNESS; break;
      default: return;
    }
    e.preventDefault();
    setSweepThickness(next);
  });

  els.copyLink.addEventListener('click', copyLink);
  els.exportCsv.addEventListener('click', exportCsv);
  els.savePng.addEventListener('click', savePng);

  for (const b of document.querySelectorAll('[data-lang]')) {
    b.addEventListener('click', () => setLang(b.dataset.lang));
  }

  window.addEventListener('hashchange', () => {
    const next = decodeState(location.hash);
    if (!next) return;
    if (encodeState(next) === encodeState(state)) return;
    state = next;
    sweepIndex = clamp(sweepIndex, 0, Math.max(0, state.layers.length - 1));
    rebuildLayerRows();
    render();
  });

  // Re-render the SVG chart when its container changes width.
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (rafId) return;
      requestAnimationFrame(() => {
        const w = Math.round(els.chart.getBoundingClientRect().width);
        if (w && Math.abs(w - lastChartWidth) > 1) scheduleRender();
      });
    });
    ro.observe(els.chart);
  } else {
    window.addEventListener('resize', scheduleRender);
  }
}

function init() {
  applyI18n();
  fillMaterialSelect(els.substrate, state.substrate);
  rebuildLayerRows();
  bindEvents();
  renderPresets();
  render();
  ensureFonts();
}

init();
