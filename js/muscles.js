// Partie mięśniowe: przypisanie do ćwiczeń i liczba serii w tygodniu.
import { LIB } from './exercises.js';
import { norm } from './util.js';

export const PARTS = Object.keys(LIB);
const known = new Map(Object.entries(LIB).flatMap(([part, list]) => list.map(x => [norm(x), part])));

// S.muscles przechowuje tylko wybory użytkownika: [{ name, part }]. Reszta wynika z gotowej listy.
export const ownPart = (S, name) => (S.muscles || []).find(m => m.name === norm(name))?.part || '';
export const partOf = (S, name) => ownPart(S, name) || known.get(norm(name)) || '';
export function setPart(S, name, part) {
  const key = norm(name), rest = (S.muscles || []).filter(m => m.name !== key);
  S.muscles = part && part !== known.get(key) ? [...rest, { name: key, part }] : rest;
}

// Tydzień od poniedziałku do niedzieli; back mówi, ile tygodni temu.
export function week(S, back) {
  const now = new Date(), monday = i => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 - 7 * back + i);
  const from = monday(0), to = monday(7), log = S.log.filter(t => t.start >= from && t.start < to);
  const sets = new Map(), unknown = new Map();
  for (const e of log.flatMap(t => t.ex)) {
    const part = partOf(S, e.name);
    if (part) sets.set(part, (sets.get(part) || 0) + e.sets.length);
    else unknown.set(norm(e.name), { name: e.name, n: (unknown.get(norm(e.name))?.n || 0) + e.sets.length });
  }
  return {
    from, last: monday(6), trainings: log.length, older: S.log.some(t => t.start < from),
    rows: PARTS.filter(p => sets.has(p)).map(p => [p, sets.get(p)]), none: PARTS.filter(p => !sets.has(p)), unknown: [...unknown.values()]
  };
}
