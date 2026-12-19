/**
 * Draws a 1600 × 1000 share card on an offscreen canvas.
 * The card uses English labels so it stays portable whichever UI language
 * produced it. Call `await document.fonts.load(...)` for the display faces
 * before calling this, or pass `animate: false` (not used here).
 */

import { MATERIAL_BY_ID } from './catalog.js';
import { CHART_COLORS } from './charts.js';
import { inkFor } from './color.js';

const W = 1600;
const H = 1000;
const INK = '#10130F';
const PAPER = '#F2F1EA';
const SOFT = 'rgba(16,19,15,.62)';
const LINE = 'rgba(16,19,15,.16)';
const SITE = 'github.com/liuyi-07/thin-film-studio';

const DISPLAY = '"Bricolage Grotesque", "Instrument Sans", "Segoe UI", sans-serif';
const UI = '"Instrument Sans", "Segoe UI", Arial, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, Consolas, monospace';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function fmt(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/**
 * @param {{spectrum:{R:number[],T:number[],A:number[]}, color:{hex:string,rgb:number[]}, mean:{R:number,T:number,A:number}}} result
 * @param {{layers:{material:string,thickness:number}[], substrate:string, angleDeg:number, polarization:string}} state
 * @returns {HTMLCanvasElement}
 */
export function createShareCard(result, state) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const { hex, rgb } = result.color;
  const inkOnSwatch = inkFor(rgb);
  const sub = MATERIAL_BY_ID.get(state.substrate);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // ---------- header ----------
  rr(ctx, 72, 44, 36, 36, 9);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const [yy, col] of [[54, PAPER], [62, '#D9F24B'], [70, PAPER]]) {
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(81, yy);
    ctx.lineTo(99, yy);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.font = `600 32px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('Thin-Film Studio', 124, 74);
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = SOFT;
  ctx.textAlign = 'right';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.6px';
  ctx.fillText('REFLECTED COLOUR CARD', 1528, 72);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(72, 116, 1456, 1);
  ctx.globalAlpha = 1;

  // ---------- swatch ----------
  const sx = 72, sy = 148, sw = 672, sh = 630;
  rr(ctx, sx, sy, sw, sh, 28);
  ctx.fillStyle = hex;
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,19,15,.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = inkOnSwatch;
  ctx.globalAlpha = 0.82;
  ctx.font = `500 16px ${MONO}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.8px';
  ctx.fillText('REFLECTED COLOUR', sx + 34, sy + 52);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;
  ctx.font = `700 118px ${DISPLAY}`;
  ctx.fillText(hex, sx + 28, sy + sh - 86);
  ctx.globalAlpha = 0.85;
  ctx.font = `500 19px ${MONO}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
  ctx.fillText(`sRGB ${rgb.join(' ')}`, sx + 34, sy + sh - 40);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;

  // under swatch: incidence + convention
  ctx.fillStyle = INK;
  ctx.font = `600 26px ${UI}`;
  const polName = state.polarization === 'u' ? 'unpolarised' : state.polarization === 's' ? 's-polarised (TE)' : 'p-polarised (TM)';
  ctx.fillText(`${fmt(state.angleDeg)}° incidence  ·  ${polName}`, 72, 840);
  ctx.fillStyle = SOFT;
  ctx.font = `400 15px ${MONO}`;
  ctx.fillText('T = power entering the exit medium  ·  A = absorption in the layers', 72, 880);

  // ---------- stack list (right column) ----------
  const x0 = 790, x1 = 1528;
  ctx.textAlign = 'left';
  ctx.fillStyle = SOFT;
  ctx.font = `500 15px ${MONO}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.8px';
  ctx.fillText('STACK', x0, 170);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  const layers = state.layers;
  let y = 212;
  const rowH = 37;
  if (layers.length === 0) {
    ctx.fillStyle = SOFT;
    ctx.font = `400 21px ${UI}`;
    ctx.fillText('No layers — bare substrate', x0, y);
    y += rowH;
  } else {
    const maxRows = 6;
    const shown = Math.min(layers.length, maxRows);
    for (let i = 0; i < shown; i++) {
      const l = layers[i];
      const m = MATERIAL_BY_ID.get(l.material);
      ctx.fillStyle = SOFT;
      ctx.font = `400 14px ${MONO}`;
      ctx.fillText(String(i + 1).padStart(2, '0'), x0, y - 2);
      ctx.fillStyle = INK;
      ctx.font = `600 24px ${UI}`;
      ctx.fillText(m.symbol, x0 + 38, y);
      const nameX = x0 + 38 + ctx.measureText(m.symbol).width + 12;
      ctx.font = `400 14px ${UI}`;
      ctx.fillStyle = SOFT;
      ctx.fillText(m.name.en, nameX, y - 1);
      ctx.fillStyle = INK;
      ctx.font = `500 19px ${MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${fmt(l.thickness)} nm`, x1, y);
      ctx.textAlign = 'left';
      y += rowH;
    }
    if (layers.length > maxRows) {
      ctx.fillStyle = SOFT;
      ctx.font = `400 17px ${UI}`;
      ctx.fillText(`+ ${layers.length - maxRows} more layer${layers.length - maxRows === 1 ? '' : 's'}`, x0 + 38, y - 2);
      y += rowH;
    }
  }
  // substrate row with hairline above
  y += 4;
  ctx.fillStyle = LINE;
  ctx.fillRect(x0, y, x1 - x0, 1);
  y += 36;
  ctx.fillStyle = INK;
  ctx.font = `600 24px ${UI}`;
  ctx.fillText(sub.symbol, x0 + 38, y);
  const subNameX = x0 + 38 + ctx.measureText(sub.symbol).width + 12;
  ctx.fillStyle = SOFT;
  ctx.font = `400 14px ${UI}`;
  ctx.fillText(sub.name.en, subNameX, y - 1);
  ctx.font = `500 15px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText('substrate', x1, y);
  ctx.textAlign = 'left';

  // ---------- metrics ----------
  const metricY = { label: 562, value: 630, bar: 648 };
  const cols = [
    { key: 'R', label: 'REFLECTED', color: CHART_COLORS.R, value: result.mean.R },
    { key: 'T', label: 'TRANSMITTED', color: CHART_COLORS.T, value: result.mean.T },
    { key: 'A', label: 'ABSORBED', color: CHART_COLORS.A, value: result.mean.A },
  ];
  const colW = 246;
  cols.forEach((c, i) => {
    const cx = x0 + i * colW;
    ctx.fillStyle = SOFT;
    ctx.font = `500 14px ${MONO}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.4px';
    ctx.fillText(c.label, cx, metricY.label);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = INK;
    ctx.font = `600 66px ${DISPLAY}`;
    ctx.fillText(`${(c.value * 100).toFixed(1)}%`, cx - 2, metricY.value);
    // meter
    const bw = 206;
    ctx.fillStyle = 'rgba(16,19,15,.1)';
    ctx.fillRect(cx, metricY.bar, bw, 7);
    ctx.fillStyle = c.color;
    ctx.fillRect(cx, metricY.bar, Math.max(1, bw * Math.min(1, Math.max(0, c.value))), 7);
  });

  // ---------- mini spectrum (bottom right) ----------
  const chartLabelY = 708;
  const px0 = 834, px1 = 1528, py0 = 730, py1 = 866;
  ctx.fillStyle = SOFT;
  ctx.font = `500 15px ${MONO}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.8px';
  ctx.fillText('SPECTRUM · 380–780 nm', x0, chartLabelY);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(16,19,15,.14)';
  for (const f of [0, 0.5, 1]) {
    const yy = py1 - f * (py1 - py0);
    ctx.fillRect(px0, Math.round(yy), px1 - px0, 1);
  }
  ctx.fillStyle = SOFT;
  ctx.font = `400 13px ${MONO}`;
  ctx.textAlign = 'right';
  for (const [f, lab] of [[0, '0'], [0.5, '50'], [1, '100%']]) {
    ctx.fillText(lab, px0 - 10, py1 - f * (py1 - py0) + 4);
  }
  ctx.textAlign = 'left';
  const wls = [400, 450, 500, 550, 600, 650, 700, 750];
  for (const wl of wls) {
    const xx = px0 + ((wl - 380) / 400) * (px1 - px0);
    ctx.fillRect(Math.round(xx), py1, 1, 4);
    ctx.fillStyle = SOFT;
    ctx.textAlign = 'center';
    ctx.fillText(String(wl), xx, py1 + 24);
    ctx.fillStyle = 'rgba(16,19,15,.14)';
  }
  ctx.textAlign = 'left';
  const spec = result.spectrum;
  for (const key of ['T', 'A', 'R']) {
    ctx.strokeStyle = CHART_COLORS[key];
    ctx.lineWidth = key === 'R' ? 2.8 : 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < spec[key].length; i++) {
      const v = Math.min(1, Math.max(0, spec[key][i]));
      const xx = px0 + ((380 + i * 5 - 380) / 400) * (px1 - px0);
      const yy = py1 - v * (py1 - py0);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }

  // ---------- footer ----------
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(72, 924, 1456, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = SOFT;
  ctx.font = `400 15px ${MONO}`;
  ctx.fillText(SITE, 72, 962);
  ctx.textAlign = 'right';
  ctx.fillText('coherent transfer-matrix solver · CIE 1931 2° · D65 · sRGB', 1528, 962);
  ctx.textAlign = 'left';
  return canvas;
}
