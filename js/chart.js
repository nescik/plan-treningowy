// Wykres liniowy postępu: jeden punkt na dzień treningowy, oś pozioma według prawdziwych dat.
import { esc, fmt } from './util.js';

const shortDate = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
const STEPS = [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200];

// points: [{ t: czas, v: wartość, text: opis serii }], od najstarszego
export function drawChart(box, points, unit) {
  let active = points.length - 1, drawn = 0;
  const paint = () => {
    const W = box.clientWidth, H = 230, L = 40, R = 16, T = 46, B = 28;
    if (!W) return;
    drawn = W;
    const values = points.map(p => p.v), lo = Math.min(...values), hi = Math.max(...values);
    const step = STEPS.find(s => (hi - lo) / s <= 3) || 500;
    const y0 = Math.max(0, Math.floor(lo / step) * step - (lo === hi ? step : 0)), y1 = Math.max(Math.ceil(hi / step) * step, y0 + step);
    const t0 = points[0].t, t1 = points.at(-1).t;
    const x = t => t1 === t0 ? (L + W - R) / 2 : L + (W - L - R) * (t - t0) / (t1 - t0);
    const y = v => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
    let grid = '';
    for (let v = y0; v <= y1 + 1e-9; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    const marks = t1 === t0 ? [[t0, 'middle']] : [[t0, 'start'], [(t0 + t1) / 2, 'middle'], [t1, 'end']];
    const p = points[active], px = x(p.t), py = y(p.v);
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="grid">${grid}${marks.map(([t, a]) => `<text x="${x(t)}" y="${H - 6}" text-anchor="${a}">${shortDate(t)}</text>`).join('')}</g>
      <line class="cross" x1="${px}" x2="${px}" y1="${T}" y2="${H - B}"/>
      <polyline points="${points.map(q => x(q.t) + ',' + y(q.v)).join(' ')}"/>
      ${points.length <= 30 ? points.map(q => `<circle cx="${x(q.t)}" cy="${y(q.v)}" r="4"/>`).join('') : ''}<circle class="on" cx="${px}" cy="${py}" r="7"/></svg>
      <div class="tip"><b>${fmt(p.v)} ${unit}</b> <span>${esc(shortDate(p.t))}, ${esc(p.text)}</span></div>`;
    const tip = box.querySelector('.tip'), w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(W - w, px - w / 2)) + 'px';
    box.setAttribute('aria-valuenow', active + 1);
    box.setAttribute('aria-valuetext', `${shortDate(p.t)}: ${fmt(p.v)} ${unit}, ${p.text}`);
    box.onpointerdown = box.onpointermove = ev => {
      const at = ev.clientX - box.getBoundingClientRect().left;
      const i = points.reduce((best, q, j) => Math.abs(x(q.t) - at) < Math.abs(x(points[best].t) - at) ? j : best, 0);
      if (i !== active) { active = i; paint(); }
    };
  };
  box.onkeydown = ev => {
    const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (!k) return;
    ev.preventDefault(); active = Math.max(0, Math.min(points.length - 1, active + k)); paint();
  };
  box.setAttribute('aria-valuemin', 1); box.setAttribute('aria-valuemax', points.length);
  paint();
  const ro = new ResizeObserver(() => { if (!box.isConnected) ro.disconnect(); else if (drawn !== box.clientWidth) paint(); });
  ro.observe(box);
}
