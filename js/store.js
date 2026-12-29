// Kształt danych i ich kopia w telefonie. Wymianą z chmurą zajmuje się cloud.js.
import { uid } from './util.js';

const KEY = 'plan-treningowy-v2', OLD = 'plan-treningowy-v1';

export const newExercise = (name, sets = [[10, 20], [10, 20], [10, 20]]) =>
  ({ id: uid(), name, sets: sets.map(([r, w]) => ({ id: uid(), r, w })) });
export const newDay = (name, ex = []) => ({ id: uid(), name, ex });

export const newPlan = (name, days = [newDay('Dzień 1')]) => ({ id: uid(), name, days });
// Plan wybrany przez użytkownika oraz plan, do którego należy dany dzień.
export const currentPlan = s => s.plans.find(p => p.id === s.planId) || s.plans[0];
// Numer dnia w planie, według którego motyw „Talerze” dobiera kolor. Usunięte dni dostają szary.
export const plateOf = (s, dayId) => { const i = planOf(s, dayId)?.days.findIndex(d => d.id === dayId) ?? -1; return i < 0 ? 'x' : i % 4; };
export const planOf = (s, dayId) => s.plans.find(p => p.days.some(d => d.id === dayId));

// plans: ułożone plany; planId: wybrany plan; active: trwający trening; log: zakończone treningi
const wrap = days => { const p = newPlan('Mój plan', days); return { plans: [p], planId: p.id, active: null, log: [] }; };
export const blank = () => wrap([]);
export const sample = () => wrap([
  newDay('Dzień 1: nogi', [
    newExercise('Przysiad ze sztangą', [[10, 50], [8, 60], [6, 70]]),
    newExercise('Martwy ciąg rumuński', [[10, 50], [10, 55], [8, 60]]),
    newExercise('Wykroki', [[12, 20], [12, 20], [12, 20]])]),
  newDay('Dzień 2: klatka i barki', [
    newExercise('Wyciskanie sztangi na ławce płaskiej', [[10, 40], [8, 50], [6, 55]]),
    newExercise('Wyciskanie żołnierskie', [[10, 25], [8, 30], [8, 30]])]),
  newDay('Dzień 3: plecy', [
    newExercise('Martwy ciąg', [[8, 60], [6, 80], [5, 90]]),
    newExercise('Podciąganie na drążku', [[8, 0], [6, 0], [6, 0]])])]);

const okDays = d => Array.isArray(d) && d.every(x => Array.isArray(x.ex) && x.ex.every(e => Array.isArray(e.sets)));
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

// Dane zapisane, zanim apka miała konta. Przykładowe treningi (demo) są pomijane.
export function legacy() {
  const s = readLegacy();
  return s && { plans: s.plans, planId: s.planId, chart: s.chart, active: s.active || null, log: s.log.filter(t => !t.demo) };
}
export function legacyDone() { // zostaje kopia na wszelki wypadek
  for (const k of [KEY, OLD]) { const v = localStorage.getItem(k); if (v) { localStorage.setItem(k + '-kopia', v); localStorage.removeItem(k); } }
}
function readLegacy() {
  const s = read(KEY);
  if (s && !s.plans && okDays(s.plan?.days)) { // wersja z jednym planem
    const { plan, ...rest } = s, p = newPlan('Mój plan', plan.days);
    if (Array.isArray(s.log)) return { ...rest, plans: [p], planId: p.id };
  }
  if (s && Array.isArray(s.plans) && s.plans.length && s.plans.every(p => okDays(p.days)) && Array.isArray(s.log)) return s;
  const old = read(OLD); // plan z pierwszego demo
  if (old && okDays(old.days) && old.days.length)
    return wrap(old.days.map(d => ({ id: d.id, name: d.name, ex: d.ex.map(e => ({ id: e.id, name: e.name, sets: e.sets.map(({ id, r, w }) => ({ id, r, w })) })) })));
  return null;
}

// Kopia danych konta w telefonie: { user, S, base }. Dzięki niej apka działa bez zasięgu.
const USER = 'plan-treningowy-konto', copyKey = uid => 'plan-treningowy-v3-' + uid;
export function loadCopy(uid) {
  const c = read(copyKey(uid || read(USER)));
  return c && c.S && Array.isArray(c.S.plans) && Array.isArray(c.S.log) ? c : null;
}
export function saveCopy(copy) {
  try { localStorage.setItem(copyKey(copy.user.uid), JSON.stringify(copy)); localStorage.setItem(USER, JSON.stringify(copy.user.uid)); return true; } catch { return false; }
}
export function closeCopy(uid, remove) { localStorage.removeItem(USER); if (remove) localStorage.removeItem(copyKey(uid)); }
