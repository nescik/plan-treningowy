// Liczy postęp ćwiczeń na podstawie historii treningów.
import { norm, dateKey, result } from './util.js';

// Ćwiczenia z historii, od ostatnio robionego.
export function exercises(log) {
  const map = new Map();
  for (const t of log) for (const e of t.ex) {
    const k = norm(e.name), x = map.get(k) || { key: k, rows: [] };
    x.name = e.name; x.last = Math.max(x.last || 0, t.start);
    x.rows.push({ t: t.start, sets: e.sets });
    map.set(k, x);
  }
  return [...map.values()].sort((a, b) => b.last - a.last);
}

// Najcięższa seria każdego dnia, a dla ćwiczeń bez ciężaru największa liczba powtórzeń.
export function series({ rows }) {
  const weighted = rows.some(r => r.sets.some(s => s.w > 0));
  const better = (a, b) => weighted ? a.w - b.w || a.r - b.r : a.r - b.r;
  const days = new Map();
  for (const r of rows) for (const s of r.sets) {
    const k = dateKey(r.t), d = days.get(k);
    if (!d || better(s, d.s) > 0) days.set(k, { t: d ? d.t : r.t, s });
  }
  const points = [...days.values()].sort((a, b) => a.t - b.t).map(d => ({ t: d.t, v: weighted ? d.s.w : d.s.r, text: result(d.s) }));
  return { points, weighted, unit: weighted ? 'kg' : 'powt.' };
}

// Długość treningu w minutach. Bez próbnych poniżej minuty i takich, których ktoś zapomniał zakończyć.
export const minutes = t => { const m = Math.round((t.end - t.start) / 6e4); return m > 0 && m < 360 ? m : null; };
export function averageTime(log) {
  const all = log.map(minutes).filter(m => m);
  return all.length ? { avg: Math.round(all.reduce((a, b) => a + b, 0) / all.length), last: all.at(-1), n: all.length } : null;
}
