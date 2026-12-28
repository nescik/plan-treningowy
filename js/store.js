// Jedyne miejsce, które wie, gdzie są dane. Zmiana na bazę w chmurze dotyczy tego pliku.
import { uid } from './util.js';

const KEY = 'plan-treningowy-v2', OLD = 'plan-treningowy-v1';

export const newExercise = (name, sets = [[10, 20], [10, 20], [10, 20]]) =>
  ({ id: uid(), name, sets: sets.map(([r, w]) => ({ id: uid(), r, w })) });
export const newDay = (name, ex = []) => ({ id: uid(), name, ex });

export const newPlan = (name, days = [newDay('Dzień 1')]) => ({ id: uid(), name, days });
// Plan wybrany przez użytkownika oraz plan, do którego należy dany dzień.
export const currentPlan = s => s.plans.find(p => p.id === s.planId) || s.plans[0];
export const planOf = (s, dayId) => s.plans.find(p => p.days.some(d => d.id === dayId));

// plans: ułożone plany; planId: wybrany plan; active: trwający trening; log: zakończone treningi
const wrap = days => { const p = newPlan('Mój plan', days); return { plans: [p], planId: p.id, active: null, log: [] }; };
const sample = () => wrap([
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

export function load() {
  const s = read(KEY);
  if (s && !s.plans && okDays(s.plan?.days)) { // wersja z jednym planem
    const { plan, ...rest } = s, p = newPlan('Mój plan', plan.days);
    if (Array.isArray(s.log)) return { ...rest, plans: [p], planId: p.id };
  }
  if (s && Array.isArray(s.plans) && s.plans.length && s.plans.every(p => okDays(p.days)) && Array.isArray(s.log)) return s;
  const old = read(OLD); // plan z pierwszego demo
  if (old && okDays(old.days) && old.days.length)
    return wrap(old.days.map(d => ({ id: d.id, name: d.name, ex: d.ex.map(e => ({ id: e.id, name: e.name, sets: e.sets.map(({ id, r, w }) => ({ id, r, w })) })) })));
  return sample();
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
