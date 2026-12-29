// Start aplikacji: przełączanie ekranów i reakcje na dotknięcia oraz wpisywanie.
import { $, uid, esc, norm, parseNum, setsText, dateKey, stopwatch } from './util.js';
import { plateOf, blank, sample, legacy, legacyDone, loadCopy, saveCopy, closeCopy, newDay, newExercise, newPlan, currentPlan, planOf } from './store.js';
import { LIB } from './exercises.js';
import { partOf, ownPart, setPart } from './muscles.js';
import { startRest, stopRest, initRest, paint as paintRest, DEFAULT as REST } from './rest.js';
import { startPwa, installed, canInstall, install } from './pwa.js';
import * as cloud from './cloud.js';
import { series } from './progress.js';
import { drawChart } from './chart.js';
import * as view from './views.js';
import * as plates from './talerze.js';

// user: zalogowana osoba; S: jej dane; base: ostatni znany stan chmury
let { user = null, S = null, base = null } = loadCopy() || {};
let ready = !!user, needCode = false, busy = false, sync = 'ok', back = null, option = -1;
const now = new Date();
let swap = ''; // id ćwiczenia zamienianego w trakcie treningu
let open = {}; // rozwinięte ćwiczenie na liście: { id dnia lub treningu: numer }
let list = false, at = '', tapped = 0; // motyw „Talerze”: lista zamiast jednej serii, ostatnio dotknięta seria
let week = 0; // ile tygodni temu pokazuje Progres
let month = new Date(now.getFullYear(), now.getMonth(), 1);

const route = () => { const h = location.hash.slice(1), i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; };
const go = h => location.replace('#' + h);
const dayOf = id => planOf(S, id)?.days.find(d => d.id === id);

// Wygląd wybrany w Koncie. Kopia w telefonie działa, zanim apka się wczyta i po wylogowaniu.
const LOOK = 'plan-treningowy-motyw';
function paintLook(plate) {
  const root = document.documentElement;
  if (S && user) { root.dataset.look = S.theme || ''; try { S.theme ? localStorage.setItem(LOOK, S.theme) : localStorage.removeItem(LOOK); } catch { /* brak miejsca */ } }
  if (plate === null) delete $('app').dataset.plate; else $('app').dataset.plate = plate;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

function draw() {
  const [name, id] = route(), focus = document.activeElement?.id, d = S && dayOf(id);
  const T = S?.theme === 'talerze'; // ten motyw ma własny układ trzech ekranów
  let html;
  if (!ready) html = '<p class="mute" style="padding:40vh 0;text-align:center">Wczytuję…</p>';
  else if (!user || needCode) html = view.gate(needCode ? 'kod' : name === 'nowe' ? 'nowe' : 'login', !!legacy());
  else if (name === 'konto') html = view.account(user, sync, !!legacy(), installed() ? '' : canInstall() ? 'button' : 'text', S.theme || '');
  else if (name === 'trening' && S.active) html = T && !list ? plates.solo(S, at) : view.workout(S, swap, T);
  else if (name === 'dzien' && d) html = view.day(S, d, open);
  else if (name === 'data' && /^\d{4}-\d\d-\d\d$/.test(id)) html = view.date(S, id, open);
  else if (name === 'plany') html = view.plans(S);
  else if (name === 'plan') html = view.plan(S);
  else if (name === 'edycja' && d) html = view.edit(S, d);
  else if (name === 'progres') html = (T ? plates : view).progressTab(S, week);
  else html = (T ? plates : view).home(S, month);
  paintLook(!S ? null : name === 'trening' && S.active ? plateOf(S, S.active.dayId) : name === 'dzien' && d ? plateOf(S, id) : null);
  $('app').innerHTML = html;
  if ($('chart')) { const c = series(view.chosen(S)); drawChart($('chart'), c.points, c.unit); }
  if (focus) $(focus)?.focus({ preventScroll: true });
  paintRest();
}
function keep() { if (!saveCopy({ user, S, base })) toast('Nie udało się zapisać danych w telefonie.', false); }
function store() { keep(); later(); }
function commit() { store(); draw(); }
function toast(msg, undo) { $('toast-t').textContent = msg; $('undo').hidden = !undo; $('toast').hidden = false; }
function hideToast() { back = null; $('toast').hidden = true; }
// Zmiana, którą można cofnąć przyciskiem na dole ekranu.
function undoable(msg, fn) { const b = JSON.stringify(S); fn(); back = b; toast(msg, true); commit(); }

function ask(title, text, yes, fn) {
  $('ask-t').textContent = title; $('ask-d').textContent = text; $('ask-yes').textContent = yes;
  $('ask-yes').onclick = () => { $('ask').close(); fn(); };
  $('ask').showModal();
}
$('ask-no').onclick = () => $('ask').close();

// Ćwiczenia bieżącego ekranu: z trwającego treningu albo z edytowanego dnia.
const current = () => { const [n, id] = route(); return n === 'trening' ? S.active?.ex || [] : dayOf(id)?.ex || []; };
function find(id) {
  const list = current();
  for (let i = 0; i < list.length; i++) {
    const e = list[i], j = e.sets.findIndex(s => s.id === id);
    if (e.id === id || j >= 0) return { list, e, i, j, s: e.sets[j] };
  }
  return {};
}
const move = (id, k) => { const { list, e, i } = find(id); list.splice(i, 1); list.splice(i + k, 0, e); };

function begin(id) {
  const d = dayOf(id);
  S.active = {
    dayId: d.id, dayName: d.name, planName: planOf(S, id).name, start: Date.now(),
    ex: d.ex.map(e => ({ id: uid(), planId: e.id, name: e.name, sets: e.sets.map(s => ({ id: uid(), planId: s.id, r: s.r, w: s.w, d: false })) }))
  };
  store(); go('trening');
}
// Licznik czasu treningu liczy od zapisanej godziny startu, więc nie gubi się po zamknięciu apki.
setInterval(() => { if (S?.active && $('clock')) $('clock').textContent = stopwatch(Date.now() - S.active.start); }, 1000);

// Synchronizacja z chmurą: po zmianach, po powrocie do apki i po odzyskaniu internetu.
let timer = 0, running = null;
function status(s) { sync = s; if ($('sync')) $('sync').textContent = view.SYNC[s]; }
function later() { status('busy'); clearTimeout(timer); timer = setTimeout(() => syncNow(false), 1500); }
function syncNow(pull = true) {
  if (running) return running.then(() => syncNow(pull));
  clearTimeout(timer);
  running = run(pull).finally(() => { running = null; });
  return running;
}
async function run(pull) {
  if (!user || !S || needCode) return;
  const uid = user.uid, same = () => user?.uid === uid;
  try {
    if (pull) {
      const all = await cloud.fetchAll(uid);
      if (!same()) return;
      if (!all) { needCode = true; draw(); return; }
      if (cloud.merge(S, base, all)) { hideToast(); draw(); }
      keep();
    }
    if (cloud.isDirty(S, base)) { status('busy'); await cloud.push(uid, S, base); if (!same()) return; keep(); }
    if (cloud.isDirty(S, base)) later(); else status('ok');
  } catch (e) {
    console.warn('Synchronizacja:', e.code || e.message);
    if (same()) status(navigator.onLine && e.code === 'permission-denied' ? 'error' : 'wait');
  }
}
addEventListener('online', () => syncNow());
document.addEventListener('visibilitychange', () => { if (user) syncNow(document.visibilityState === 'visible'); });

// Dołącza dane sprzed kont do zalogowanego użytkownika.
function addLegacy() {
  const old = legacy(); if (!old) return;
  const has = (list, x) => list.some(y => y.id === x.id);
  S.plans.push(...old.plans.filter(p => !has(S.plans, p)));
  S.log = [...S.log, ...old.log.filter(t => !has(S.log, t))].sort((a, b) => a.start - b.start);
  S.active ||= old.active;
  legacyDone();
}
async function register(code) {
  const start = legacy() || sample();
  const b = await cloud.create(start, code);
  legacyDone(); S = start; base = b; needCode = false; ready = true;
  store(); go('start'); draw();
}
cloud.onUser(async u => {
  if (busy) return; // zakładanie konta samo ustawi dane
  if (!u) { user = S = base = null; needCode = false; ready = true; closeCopy(); draw(); return; }
  if (user?.uid !== u.uid) {
    const c = loadCopy(u.uid);
    user = u; ready = false; S = null;
    if (c) ({ S, base } = c);
    else {
      draw();
      try {
        const all = await cloud.fetchAll(u.uid);
        if (user?.uid !== u.uid) return;
        S = blank(); base = cloud.blankBase(S);
        if (all) { cloud.merge(S, base, all); keep(); } else needCode = true;
      } catch { user = null; ready = true; await cloud.signOut(); draw(); formError('Nie udało się pobrać danych. Sprawdź internet i spróbuj ponownie.'); return; }
    }
    ready = true; if (/^(nowe|logowanie)?$/.test(route()[0])) go('start'); draw();
  }
  syncNow();
});
function formError(msg) { if ($('form-err')) $('form-err').textContent = msg; }
// Formularze kont: blokuje przycisk na czas wysyłania i pokazuje błąd pod polami.
async function submit(form, fn) {
  const b = form.querySelector('.pri'); if (b.disabled) return;
  b.disabled = true; formError('');
  try { await fn(); } catch (e) { formError(e.text || cloud.message(e)); } finally { b.disabled = false; }
}
const val = id => $(id).value;
const loginOf = () => cloud.cleanLogin(val('f-login')) || (() => { throw { text: 'Login musi mieć od 3 do 20 znaków: litery bez polskich znaków, cyfry, kropka, - lub _.' }; })();
const forms = {
  'login-form': () => cloud.signIn(loginOf(), val('f-pass')),
  'new-form': async () => {
    const login = loginOf(), code = val('f-code').trim();
    busy = true;
    try {
      const { user: u } = await cloud.signUp(login, val('f-pass'));
      try { user = { uid: u.uid, login }; await register(code); }
      catch (e) { user = null; await cloud.removeUser().catch(() => cloud.signOut()); throw e; }
    } finally { busy = false; }
  },
  'code-form': () => register(val('f-code').trim()),
  'pass-form': async () => {
    try { await cloud.changePassword(val('f-old'), val('f-next')); }
    catch (e) { throw e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' ? { text: 'Obecne hasło jest złe.' } : e; }
    draw(); toast('Hasło zmienione.', false);
  }
};

function finish() {
  const a = S.active, start = a.start;
  S.log.push({
    id: uid(), dayId: a.dayId, dayName: a.dayName, planName: a.planName, start, end: Date.now(),
    ex: a.ex.map(e => ({ name: e.name, sets: e.sets.map((s, n) => ({ ...s, n })).filter(s => s.d).map(({ r, w, n }) => ({ r, w, n })) })).filter(e => e.sets.length)
  });
  // Zrobione ciężary i powtórzenia stają się wartościami na następny raz.
  const planSets = new Map((dayOf(a.dayId)?.ex || []).flatMap(e => e.sets.map(s => [s.id, s])));
  for (const s of a.ex.flatMap(e => e.sets)) { const p = planSets.get(s.planId); if (p && s.d) { p.r = s.r; p.w = s.w; } }
  S.active = null; stopRest();
  month = new Date(new Date(start).getFullYear(), new Date(start).getMonth(), 1);
  store(); go('data-' + dateKey(start));
}

// Akcje przycisków. Te, które zwracają true, same zapisują i rysują ekran.
const act = {
  month: b => { month = new Date(month.getFullYear(), month.getMonth() + +b.dataset.v, 1); },
  look: b => { S.theme = b.dataset.v; },
  solo: () => { list = !list; swap = ''; draw(); scrollTo(0, 0); return true; },
  done: b => {
    if (Date.now() - tapped < 600) return true; // podwójne dotknięcie nie zalicza dwóch serii
    tapped = Date.now();
    const { s } = find(b.dataset.id); s.d = true; at = s.id;
    if (plates.queue(S.active, at).length) startRest(S.rest ?? REST, s.id); else stopRest();
    hideToast(); commit(); return true;
  },
  skip: b => { at = b.dataset.id; draw(); return true; },
  weight: b => { $('w-' + b.dataset.id).focus(); return true; },
  week: b => { week = Math.max(0, week + +b.dataset.v); draw(); return true; },
  open: b => { open[b.dataset.id] = +b.dataset.v; draw(); return true; },
  begin: b => { if (!S.active) begin(b.dataset.id); return true; },
  tick: b => {
    const { s } = find(b.dataset.id); s.d = !s.d;
    if (!s.d) stopRest(s.id);
    else if (S.active.ex.some(e => e.sets.some(x => !x.d))) startRest(S.rest ?? REST, s.id);
    else stopRest(); // to była ostatnia seria treningu
    b.setAttribute('aria-pressed', s.d); $('prog').innerHTML = view.progress(S.active); store(); return true;
  },
  finish: () => {
    const all = S.active.ex.flatMap(e => e.sets), left = all.filter(s => !s.d).length;
    if (left === all.length) toast('Odhacz najpierw przynajmniej jedną serię.', false);
    else if (left) ask('Zakończyć trening?', `Nieodhaczone: ${setsText(left)}. W historii zapiszą się tylko zrobione.`, 'Zakończ trening', finish);
    else finish();
    return true;
  },
  abandon: () => { ask('Porzucić trening?', 'Odhaczone serie nie zapiszą się w historii.', 'Porzuć trening', () => { undoable('Trening porzucony.', () => { S.active = null; }); stopRest(); go('start'); }); return true; },
  dellog: b => { undoable('Usunięto trening z historii.', () => { S.log = S.log.filter(t => t.id !== b.dataset.id); }); return true; },
  addday: () => { const D = currentPlan(S).days, d = newDay('Dzień ' + (D.length + 1)); D.push(d); store(); location.hash = 'edycja-' + d.id; return true; },
  delday: b => { undoable(`Usunięto „${dayOf(b.dataset.id).name}”.`, () => { const p = planOf(S, b.dataset.id); p.days = p.days.filter(d => d.id !== b.dataset.id); }); go('plan'); return true; },
  useplan: b => { S.planId = b.dataset.id; store(); go('start'); return true; },
  newplan: () => { const p = newPlan('Plan ' + (S.plans.length + 1)); S.plans.push(p); S.planId = p.id; store(); location.hash = 'plan'; return true; },
  delplan: () => {
    const p = currentPlan(S);
    undoable(`Usunięto plan „${p.name}”. Historia została.`, () => { S.plans = S.plans.filter(x => x !== p); S.planId = S.plans[0].id; });
    go('plany'); return true;
  },
  swap: b => {
    const { e } = find(b.dataset.id);
    if (swap === e.id) swap = '';
    else if (e.sets.every(s => s.d)) { toast('Wszystkie serie są już zrobione. Nowe ćwiczenie dodasz na dole.', false); return true; }
    else swap = e.id;
    draw(); if (swap) options(); return true;
  },
  addset: b => { const { e } = find(b.dataset.id), l = e.sets.at(-1); e.sets.push({ id: uid(), r: l.r, w: l.w }); },
  // Usuwa ostatnią serię tylko z trwającego treningu, plan zostaje bez zmian.
  dropset: b => { const { e } = find(b.dataset.id); if (e.sets.length > 1) undoable(`Usunięto serię ${e.sets.length}: ${e.name}.`, () => e.sets.pop()); return true; },
  delset: b => { const { e, j } = find(b.dataset.id); e.sets.splice(j, 1); },
  delex: b => { const { list, e, i } = find(b.dataset.id); undoable(`Usunięto „${e.name}”.`, () => list.splice(i, 1)); return true; },
  up: b => move(b.dataset.id, -1),
  down: b => move(b.dataset.id, 1),
  pick: b => { add(b.dataset.v); return true; },
  install: () => { install(); return true; },
  move: () => { addLegacy(); commit(); toast('Dane dodane do konta.', false); return true; },
  logout: () => {
    const out = async () => { const id = user.uid; stopRest(); closeCopy(id, needCode || !cloud.isDirty(S, base)); await cloud.signOut(); go('logowanie'); };
    if (needCode) { out(); return true; }
    syncNow(false).then(() => cloud.isDirty(S, base)
      ? ask('Wylogować?', 'Część zmian nie trafiła jeszcze do chmury. Zostaną w tym telefonie i wyślą się po ponownym zalogowaniu.', 'Wyloguj', out) : out());
    return true;
  },
  undo: () => { if (back) S = JSON.parse(back); }
};
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]');
  if (!b) { if (!ev.target.closest('#adder')) closeOptions(); return; }
  if (b.dataset.a !== 'undo') hideToast();
  if (act[b.dataset.a](b)) return;
  hideToast(); commit();
});

document.addEventListener('input', ev => {
  const t = ev.target, f = t.dataset.f;
  if (t.id === 'add-name') { option = -1; options(); return; }
  if (!f) return;
  hideToast();
  if (f === 'plan') currentPlan(S).name = t.value;
  else if (f === 'day') dayOf(t.dataset.id).name = t.value;
  else if (f === 'ex') find(t.dataset.id).e.name = t.value;
  else { const n = parseNum(t.value || t.placeholder, f === 'r' ? 1 : 0, f === 'w'); if (n === null) return; const { e, s } = find(t.dataset.id); s[f] = n;
    if (t.dataset.len) t.dataset.len = t.value.length || 1;
    if (f === 'w' && $('load')) $('load').innerHTML = plates.barbell(e.name, n);
  }
  store();
});
// Po wyjściu z pola: puste nazwy dostają domyślną, błędne liczby wracają do poprzednich.
document.addEventListener('change', ev => {
  const t = ev.target, f = t.dataset.f;
  if (t.id === 'rest-len') { S.rest = +t.value; if (!S.rest) stopRest(); store(); return; }
  if (t.id === 'chart-ex') { S.chart = t.value; commit(); return; }
  if (t.dataset.name) { setPart(S, t.dataset.name, t.value); commit(); return; }
  if (t.dataset.part) { setPart(S, find(t.dataset.part).e.name, t.value); commit(); return; }
  if (f === 'plan' && !t.value.trim()) currentPlan(S).name = t.value = 'Mój plan';
  else if (f === 'day' && !t.value.trim()) dayOf(t.dataset.id).name = t.value = 'Dzień treningowy';
  else if (f === 'ex' && !t.value.trim()) find(t.dataset.id).e.name = t.value = 'Ćwiczenie';
  else if (f === 'r' || f === 'w') { const { s } = find(t.dataset.id); if (s) t.value = String(s[f]).replace('.', ','); }
  else if (f !== 'ex') return;
  if (f === 'ex') { // po zmianie nazwy ćwiczenie zachowuje wybraną partię
    if (!partOf(S, t.value) && oldPart) setPart(S, t.value, oldPart);
    oldPart = ownPart(S, t.value); $('p-' + t.dataset.id).value = partOf(S, t.value);
  }
  store();
});
let oldPart = '';
// Dotknięta liczba szarzeje i czeka na nową. Bez wpisania niczego wraca poprzednia.
const isNumber = t => /^[rw]$/.test(t.dataset?.f);
document.addEventListener('focusout', ev => {
  const t = ev.target; if (!isNumber(t)) return;
  const { s } = find(t.dataset.id) || {}; if (s) t.value = String(s[t.dataset.f]).replace('.', ',');
  if (t.dataset.len) t.dataset.len = t.value.length;
  t.placeholder = '';
});
document.addEventListener('focusin', ev => {
  if (isNumber(ev.target)) { ev.target.placeholder = ev.target.value; ev.target.value = ''; }
  if (ev.target.dataset?.f === 'ex') oldPart = ownPart(S, ev.target.value);
  if (ev.target.id === 'add-name') options();
});

// Lista podpowiedzi przy dodawaniu ćwiczenia.
function add(name) {
  if (!name.trim()) return;
  if (route()[0] === 'trening' && S.active) addToWorkout(name.trim());
  else { hideToast(); current().push(newExercise(name.trim())); commit(); }
  closeOptions();
}
// Dodaje lub zamienia ćwiczenie tylko w trwającym treningu. Ciężary bierze z ostatniego razu.
function addToWorkout(name) {
  const list = S.active.ex, i = list.findIndex(e => e.id === swap), old = list[i];
  swap = '';
  if (old && norm(old.name) === norm(name)) { draw(); return; }
  const last = view.previous(S, name, S.active.dayId), left = old && old.sets.filter(s => !s.d);
  const plan = left || (last.length ? last : [{ r: 10 }, { r: 10 }, { r: 10 }]);
  const sets = plan.map((s, n) => { const p = last[n] || last.at(-1) || { r: s.r, w: 0 }; return { id: uid(), r: p.r, w: p.w, d: false }; });
  const e = { id: uid(), name, sets };
  undoable(old ? `Zamieniono na: ${name}.` : `Dodano: ${name}.`, () => {
    if (!old) list.push(e);
    else if (left.length === old.sets.length) list.splice(i, 1, e);
    else { old.sets = old.sets.filter(s => s.d); list.splice(i + 1, 0, e); } // zrobione serie zostają przy starym
  });
}
function closeOptions() {
  option = -1;
  if (!$('opts')) return;
  $('opts').hidden = true; $('add-name').setAttribute('aria-expanded', 'false'); $('add-name').removeAttribute('aria-activedescendant');
}
function options() {
  const raw = $('add-name').value.trim(), q = norm(raw); let n = 0, exact = false;
  const item = (v, label) => `<button type="button" tabindex="-1" role="option" id="opt-${n++}" data-a="pick" data-v="${esc(v)}">${esc(label)}</button>`;
  const now = find(swap).e, part = now && partOf(S, now.name); // przy zamianie najpierw ta sama partia
  const groups = Object.entries(LIB).map(([g, l]) => [g, now ? l.filter(x => norm(x) !== norm(now.name)) : l]).sort((a, b) => (b[0] === part) - (a[0] === part));
  let html = groups.map(([group, list]) => {
    const m = list.filter(x => q.split(/\s+/).every(w => norm(x).includes(w)));
    if (list.some(x => norm(x) === q)) exact = true;
    return m.length ? `<p>${group}</p>` + m.map(x => item(x, x)).join('') : '';
  }).join('');
  if (raw && !exact) html += '<p>Własne ćwiczenie</p>' + item(raw, `${now ? 'Zamień na' : 'Dodaj'} „${raw}”`);
  $('opts').innerHTML = html; $('opts').hidden = false; $('add-name').setAttribute('aria-expanded', 'true');
}
document.addEventListener('keydown', ev => {
  if (ev.target.id !== 'add-name') return;
  if (ev.key === 'Escape' || ev.key === 'Tab') return closeOptions();
  if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
  ev.preventDefault(); if ($('opts').hidden) options();
  const b = [...$('opts').querySelectorAll('button')]; if (!b.length) return;
  b[option]?.classList.remove('on');
  option = ev.key === 'ArrowDown' ? (option + 1) % b.length : (option < 1 ? b.length : option) - 1;
  b[option].classList.add('on'); b[option].scrollIntoView({ block: 'nearest' });
  ev.target.setAttribute('aria-activedescendant', b[option].id);
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (forms[ev.target.id]) { submit(ev.target, forms[ev.target.id]); return; }
  if (ev.target.id !== 'add-form') return;
  const v = $('add-name').value, on = $('opts').querySelector('.on');
  if (on) return add(on.dataset.v);
  if (!v.trim()) { $('add-name').focus(); options(); return; }
  add(Object.values(LIB).flat().find(x => norm(x) === norm(v)) || v);
});

addEventListener('hashchange', () => { swap = ''; list = false; open = {}; $('ask').close(); draw(); scrollTo(0, 0); $('app').querySelector('h1')?.focus({ preventScroll: true }); });
draw();
initRest(() => route()[0] === 'trening' && !!S?.active);
startPwa(() => { if (route()[0] === 'konto') draw(); });
