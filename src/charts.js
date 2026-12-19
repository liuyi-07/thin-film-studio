/**
 * Dependency-free SVG spectrum chart with a pointer crosshair.
 *
 * renderChart(container, spectrum, options) replaces the container's contents
 * with a responsive SVG sized to the width you pass in (CSS pixels) and a
 * floating tooltip. Window resizing is the caller's responsibility.
 */

export const CHART_COLORS = {
  R: '#D6401C',
  T: '#1D5BBF',
  A: '#6845B5',
};

const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function linePath(xs, ys) {
  let d = '';
  for (let i = 0; i < xs.length; i++) {
    d += `${i === 0 ? 'M' : 'L'}${xs[i].toFixed(2)} ${ys[i].toFixed(2)}`;
    if (i < xs.length - 1) d += ' ';
  }
  return d;
}

/**
 * @param {HTMLElement} container
 * @param {{R:number[],T:number[],A:number[]}} spectrum
 * @param {{wavelengths:number[], width:number, ariaLabel:string, lang?:'en'|'zh'}} options
 */
export function renderChart(container, spectrum, { wavelengths, width, ariaLabel }) {
  const W = Math.max(260, Math.floor(width));
  const compact = W < 560;
  const H = compact ? 212 : 248;
  const m = { l: 36, r: 12, t: 12, b: 30 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const lambdaMin = wavelengths[0];
  const lambdaMax = wavelengths[wavelengths.length - 1];
  const n = wavelengths.length;

  const x = (i) => m.l + ((wavelengths[i] - lambdaMin) / (lambdaMax - lambdaMin)) * iw;
  const y = (v) => m.t + (1 - clamp01(v)) * ih;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const grid = yTicks.map((t) => {
    const yy = y(t).toFixed(2);
    const strong = t === 0;
    const label = t === 1 ? '100%' : String(Math.round(t * 100));
    return `<line x1="${m.l}" y1="${yy}" x2="${W - m.r}" y2="${yy}" stroke="rgba(16,19,15,${strong ? 0.32 : 0.09})" stroke-width="1"/>` +
      `<text x="${m.l - 8}" y="${(Number(yy) + 3.5).toFixed(2)}" text-anchor="end" class="chart__tick">${label}</text>`;
  }).join('');

  const xTickValues = compact ? [400, 500, 600, 700, 780] : [400, 450, 500, 550, 600, 650, 700, 750];
  const xTicks = xTickValues.map((wl) => {
    const i = wavelengths.indexOf(wl);
    const xx = i >= 0 ? x(i) : m.l + ((wl - lambdaMin) / (lambdaMax - lambdaMin)) * iw;
    return `<line x1="${xx.toFixed(2)}" y1="${m.t + ih}" x2="${xx.toFixed(2)}" y2="${m.t + ih + 4}" stroke="rgba(16,19,15,.32)" stroke-width="1"/>` +
      `<text x="${xx.toFixed(2)}" y="${H - 10}" text-anchor="middle" class="chart__tick">${wl}</text>`;
  }).join('');

  const xs = [], yR = [], yT = [], yA = [];
  for (let i = 0; i < n; i++) {
    xs.push(x(i));
    yR.push(y(spectrum.R[i]));
    yT.push(y(spectrum.T[i]));
    yA.push(y(spectrum.A[i]));
  }
  const areaR = `${linePath(xs, yR)} L${xs[n - 1].toFixed(2)} ${(m.t + ih).toFixed(2)} L${xs[0].toFixed(2)} ${(m.t + ih).toFixed(2)} Z`;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  const svg = `
<svg class="chart__svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(ariaLabel)}">
  <defs>
    <linearGradient id="chart-r-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${CHART_COLORS.R}" stop-opacity="0.13"/>
      <stop offset="1" stop-color="${CHART_COLORS.R}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g aria-hidden="true">${grid}${xTicks}</g>
  <path d="${areaR}" fill="url(#chart-r-fill)" aria-hidden="true"/>
  <path d="${linePath(xs, yT)}" fill="none" stroke="${CHART_COLORS.T}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"/>
  <path d="${linePath(xs, yA)}" fill="none" stroke="${CHART_COLORS.A}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"/>
  <path d="${linePath(xs, yR)}" fill="none" stroke="${CHART_COLORS.R}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"/>
  <text x="${W - m.r}" y="${H - 1}" text-anchor="end" class="chart__unit" aria-hidden="true">nm</text>
  <g class="chart__hover" style="display:none" aria-hidden="true">
    <line class="chart__guide" x1="0" y1="${m.t}" x2="0" y2="${m.t + ih}" stroke="rgba(16,19,15,.55)" stroke-width="1"/>
    <circle class="chart__dot" data-k="R" r="4.5" fill="${CHART_COLORS.R}" stroke="#FBFAF6" stroke-width="2"/>
    <circle class="chart__dot" data-k="T" r="4.5" fill="${CHART_COLORS.T}" stroke="#FBFAF6" stroke-width="2"/>
    <circle class="chart__dot" data-k="A" r="4.5" fill="${CHART_COLORS.A}" stroke="#FBFAF6" stroke-width="2"/>
  </g>
</svg>
<div class="chart__tip" hidden></div>`;

  // The SVG is assembled above from numeric data only; the aria label was escaped.
  container.innerHTML = svg;

  const box = container.querySelector('svg');
  const hover = container.querySelector('.chart__hover');
  const guide = container.querySelector('.chart__guide');
  const dots = {
    R: container.querySelector('.chart__dot[data-k="R"]'),
    T: container.querySelector('.chart__dot[data-k="T"]'),
    A: container.querySelector('.chart__dot[data-k="A"]'),
  };
  const tip = container.querySelector('.chart__tip');

  const show = (clientX) => {
    const rect = box.getBoundingClientRect();
    if (!rect.width) return;
    const px = (clientX - rect.left) * (W / rect.width);
    const frac = clamp01((px - m.l) / iw);
    const i = Math.round(frac * (n - 1));
    const xx = x(i);
    guide.setAttribute('x1', xx.toFixed(2));
    guide.setAttribute('x2', xx.toFixed(2));
    for (const k of ['R', 'T', 'A']) {
      const v = spectrum[k][i];
      dots[k].setAttribute('cx', xx.toFixed(2));
      dots[k].setAttribute('cy', y(v).toFixed(2));
    }
    hover.style.display = '';
    tip.hidden = false;
    const pct = (v) => `${(v * 100).toFixed(1)}%`;
    tip.innerHTML =
      `<span class="chart__tip-wl">${wavelengths[i]} nm</span>` +
      `<span class="chart__tip-row"><i style="--c:${CHART_COLORS.R}"></i><span>R</span><b>${pct(spectrum.R[i])}</b></span>` +
      `<span class="chart__tip-row"><i style="--c:${CHART_COLORS.T}"></i><span>T</span><b>${pct(spectrum.T[i])}</b></span>` +
      `<span class="chart__tip-row"><i style="--c:${CHART_COLORS.A}"></i><span>A</span><b>${pct(spectrum.A[i])}</b></span>`;
    const relX = (xx / W) * rect.width;
    let left = relX + 14;
    const tw = tip.offsetWidth || 128;
    if (left + tw > rect.width - 2) left = relX - tw - 14;
    left = Math.max(0, Math.min(rect.width - tw, left));
    tip.style.left = `${left.toFixed(1)}px`;
  };

  const hide = () => {
    hover.style.display = 'none';
    tip.hidden = true;
  };

  box.addEventListener('pointermove', (e) => show(e.clientX));
  box.addEventListener('pointerdown', (e) => show(e.clientX));
  box.addEventListener('pointerleave', hide);
  box.addEventListener('pointercancel', hide);
}
