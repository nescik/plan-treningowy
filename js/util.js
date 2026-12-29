export const $ = id => document.getElementById(id);
export const uid = () => Math.random().toString(36).slice(2, 10);
// Zabezpiecza tekst użytkownika przed potraktowaniem go jako HTML.
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const fmt = n => n.toLocaleString('pl-PL', { maximumFractionDigits: 2 });
export const plural = (n, one, few, many) =>
  fmt(n) + ' ' + (n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
export const setsText = n => plural(n, 'seria', 'serie', 'serii');
export const exText = n => plural(n, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń');
export const result = s => s.r + ' × ' + (s.w ? fmt(s.w) + ' kg' : 'bez kg');

// Czas trwania: licznik 42:07 albo 1:05:30 i opis 42 min albo 1 h 5 min.
export const stopwatch = ms => {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`;
};
export const minText = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');

// Data w czasie lokalnym, np. 2026-12-28.
export const dateKey = t => {
  const d = new Date(t), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const ago = t => {
  const n = Math.round((fromKey(dateKey(Date.now())) - fromKey(dateKey(t))) / 864e5);
  return n < 1 ? 'dzisiaj' : n === 1 ? 'wczoraj' : n + ' dni temu';
};
// Zamienia wpisany tekst na liczbę albo zwraca null, gdy wpis jest błędny.
export const parseNum = (text, min, decimals) => {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$/.test(t)) return null;
  const n = decimals ? Math.round(t * 100) / 100 : Math.floor(t);
  return n >= min && n <= 999 ? n : null;
};
