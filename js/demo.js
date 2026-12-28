// TYMCZASOWE: przykładowe treningi do podglądu kalendarza.
// Mają znacznik demo: true, więc łatwo je potem usunąć i nie liczą się jako poprzedni wynik.
const entry = (dayNo, minutes, dayName, ex) => {
  const start = new Date(2026, 11, dayNo, 17, 30).getTime();
  return {
    id: 'demo' + dayNo, demo: true, dayId: 'demo', dayName, start, end: start + minutes * 6e4,
    ex: ex.map(([name, ...sets]) => ({ name, sets: sets.map(([r, w], n) => ({ r, w, n })) }))
  };
};
const DEMO = [
  entry(14, 62, 'Trening 1: nogi', [
    ['Przysiad ze sztangą', [10, 50], [8, 60], [6, 70]],
    ['Martwy ciąg rumuński', [10, 50], [10, 55], [8, 60]],
    ['Wykroki', [12, 20], [12, 20]]]),
  entry(17, 55, 'Trening 2: klatka i barki', [
    ['Wyciskanie sztangi na ławce płaskiej', [10, 40], [8, 50], [6, 55]],
    ['Wyciskanie żołnierskie', [10, 25], [8, 30], [7, 30]],
    ['Wznosy hantli bokiem', [12, 8], [12, 8], [10, 8]]]),
  entry(19, 68, 'Trening 3: plecy', [
    ['Martwy ciąg', [8, 60], [6, 80], [5, 90]],
    ['Podciąganie na drążku', [8, 0], [6, 0], [5, 0]],
    ['Wiosłowanie sztangą', [10, 40], [10, 45], [8, 50]]])];

// Dodaje przykłady tylko raz, więc usunięte nie wracają.
export function withDemo(state) {
  if (state.demoAdded) return state;
  state.log = [...state.log, ...DEMO].sort((a, b) => a.start - b.start);
  state.demoAdded = true;
  return state;
}
