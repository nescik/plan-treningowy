// Widoki: każda funkcja dostaje dane i zwraca HTML ekranu.
import { exercises, series, minutes, averageTime } from './progress.js';
import { PARTS, partOf, week } from './muscles.js';
import { OPTIONS, DEFAULT, clock } from './rest.js';
import { currentPlan, planOf, plateOf } from './store.js';
import { esc, norm, fmt, exText, setsText, result, dateKey, fromKey, ago, plural, stopwatch, minText } from './util.js';

const PATHS = {
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', fold: '<path d="M7 10l5 5 5-5"/>', ok: '<path d="M5 13l5 5 9-11"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', chart: '<path d="M4 4v16h16M8 15l4-5 3 3 5-7"/>',
  user: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
};
export const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[k]}</svg>`;
const icon = (a, id, label, k, off) =>
  `<button class="icon" id="${a}-${esc(id)}" data-a="${a}" data-id="${esc(id)}" aria-label="${esc(label)}" ${off ? 'disabled' : ''}>${svg(k)}</button>`;
const head = (title, back) =>
  `<div class="head"><a href="#${back}" aria-label="Wróć">${svg('back')}</a><h1 tabindex="-1">${esc(title)}</h1></div>`;
const count = ex => ex.reduce((n, e) => n + e.sets.length, 0);
const kg = w => esc(String(w).replace('.', ','));
const field = (f, id, v, label) =>
  `<input id="${f}-${esc(id)}" data-f="${f}" data-id="${esc(id)}" inputmode="${f === 'w' ? 'decimal' : 'numeric'}" maxlength="6" autocomplete="off" value="${kg(v)}" aria-label="${label}">`;
const cap = first => `<div class="row cap"><span>${first}</span><span>kg</span><span>powt.</span><span></span></div>`;

// Dolny pasek zakładek, widoczny tylko na głównych ekranach.
export const tabs = on => `<nav class="tabs" aria-label="Zakładki"><div>${[['start', 'cal', 'Trening'], ['progres', 'chart', 'Progres'], ['konto', 'user', 'Konto']].map(([h, i, t]) =>
  `<a href="#${h}" ${on === h ? 'aria-current="page"' : ''}>${svg(i)}${t}</a>`).join('')}</div></nav>`;

export function calendar(S, month) {
  const y = month.getFullYear(), m = month.getMonth(), now = new Date(), today = dateKey(now);
  const done = new Map(S.log.map(t => [dateKey(t.start), t.dayId]));
  const blanks = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  let cells = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map(d => `<span class="wd">${d}</span>`).join('') + '<span></span>'.repeat(blanks);
  let n = 0;
  for (let d = 1; d <= days; d++) {
    const k = dateKey(new Date(y, m, d)), c = k === today ? 'today' : '';
    if (done.has(k)) { n++; cells += `<a class="done ${c}" data-plate="${plateOf(S, done.get(k))}" href="#data-${k}" aria-label="${d}, był trening">${d}</a>`; }
    else cells += `<span class="${c}">${d}</span>`;
  }
  const last = y === now.getFullYear() && m === now.getMonth();
  return `<section aria-label="Kalendarz treningów"><div class="cal-top">
    <button class="icon" id="m-prev" data-a="month" data-v="-1" aria-label="Poprzedni miesiąc">${svg('back')}</button>
    <h1 tabindex="-1">${month.toLocaleDateString('pl-PL', { month: 'long' }).replace(/^./, c => c.toUpperCase())} <span class="yr">${y}</span></h1>
    <button class="icon" id="m-next" data-a="month" data-v="1" aria-label="Następny miesiąc" ${last ? 'disabled' : ''}>${svg('next')}</button></div>
    <div class="cal">${cells}</div>
    <p class="mute cal-note" style="text-align:center;margin-top:8px">${n ? plural(n, 'dzień treningowy', 'dni treningowe', 'dni treningowych') + ' w tym miesiącu. Dotknij zaznaczonego dnia, żeby zobaczyć trening.' : 'Brak treningów w tym miesiącu'}</p></section>`;
}

export function home(S, month) {
  const a = S.active;
  return calendar(S, month) +
    (a ? `<a class="item live" id="live" href="#trening" style="margin-top:20px"><span><b>${esc(a.dayName)}</b><span class="mute">Trening w toku, dotknij, żeby wrócić</span></span>${svg('next')}</a>` : '') +
    `<div class="pick"><h2>Wybierz trening</h2><p class="mute">Plan: ${esc(currentPlan(S).name)}</p></div>
    <div class="two"><a class="sec" id="to-plans" href="#plany">Wybierz plan</a><a class="sec" id="to-plan" href="#plan">Edytuj plan</a></div>` +
    currentPlan(S).days.map(d => {
      const l = S.log.findLast(t => t.dayId === d.id);
      return `<a class="item" data-plate="${plateOf(S, d.id)}" href="#dzien-${esc(d.id)}"><span><b>${esc(d.name)}</b><span class="mute">${d.ex.length ? exText(d.ex.length) : 'Brak ćwiczeń'}${l ? ', ostatnio ' + ago(l.start) : ''}</span></span>${svg('next')}</a>`;
    }).join('') + tabs('start');
}

// Ćwiczenie pokazywane na wykresie: wybrane przez użytkownika albo ostatnio robione.
export function chosen(S) {
  const list = exercises(S.log);
  return list.find(x => x.key === S.chart) || list[0];
}
const longDate = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });

// Liczba zrobionych serii na każdą partię w wybranym tygodniu.
export function weekCard(S, back) {
  const w = week(S, back), max = Math.max(...w.rows.map(r => r[1]), w.unknown.reduce((a, u) => a + u.n, 0));
  const short = d => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
  const from = w.from.getMonth() === w.last.getMonth() ? w.from.getDate() : short(w.from);
  const row = (name, n, c) => `<li class="mus ${c}"><span>${esc(name)}</span><i style="width:${100 * n / max}%"></i><b>${n}</b></li>`;
  return `<section class="card week" aria-label="Serie na partię"><h2>Serie na partię</h2><div class="week-top">
    <button class="icon" id="w-prev" data-a="week" data-v="1" aria-label="Wcześniejszy tydzień" ${w.older ? '' : 'disabled'}>${svg('back')}</button>
    <p aria-live="polite"><b>${back ? back === 1 ? 'Poprzedni tydzień' : back + ' tyg. temu' : 'Ten tydzień'}</b><span class="mute">${from} – ${short(w.last)}, ${plural(w.trainings, 'trening', 'treningi', 'treningów')}</span></p>
    <button class="icon" id="w-next" data-a="week" data-v="-1" aria-label="Późniejszy tydzień" ${back ? '' : 'disabled'}>${svg('next')}</button></div>` +
    (w.trainings ? `<ul>${w.rows.map(([p, n]) => row(p, n, '')).join('')}${w.unknown.length ? row('Bez partii', w.unknown.reduce((a, u) => a + u.n, 0), 'nopart') : ''}</ul>` +
      (w.unknown.length ? `<div class="none"><p class="mute">Wybierz partię</p>${w.unknown.map((u, i) => `<div class="part"><label for="u-${i}">${esc(u.name)}</label><select id="u-${i}" data-name="${esc(u.name)}"><option value="">Wybierz</option>${PARTS.map(p => `<option>${p}</option>`).join('')}</select></div>`).join('')}</div>` : '') +
      (w.none.length ? `<p class="mute none">Bez serii: ${w.none.join(', ').toLowerCase()}</p>` : '')
      : '<p class="mute none">Brak treningów w tym tygodniu</p>') + '</section>';
}

export function timeCard(S) {
  const time = averageTime(S.log);
  return time ? `<section class="card time"><p class="mute">Średni czas treningu</p><p class="big">${minText(time.avg)}</p><p>Ostatni trening: ${minText(time.last)}</p></section>` : '';
}
export const resultList = p => `<div class="sect"><h2>Wyniki po kolei</h2></div><ul class="ex-list card" style="margin-top:0">${p.toReversed().map(q => `<li class="line"><a href="#data-${dateKey(q.t)}">${longDate(q.t)}</a><b>${q.text}</b></li>`).join('')}</ul>`;

export function progressTab(S, back) {
  const x = chosen(S);
  const title = '<h1 class="title" tabindex="-1">Progres</h1>' + timeCard(S) + (x ? weekCard(S, back) : '');
  if (!x) return title + '<p class="mute">Zakończ pierwszy trening, a tutaj pojawi się wykres Twoich ciężarów.</p>' + tabs('progres');
  const { points: p, weighted, unit } = series(x), last = p.at(-1), diff = last.v - p[0].v;
  const change = p.length < 2 ? 'Wykres pokaże zmianę po drugim treningu z tym ćwiczeniem.'
    : (diff ? `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))} ${unit}` : 'Bez zmian') + ' od ' + longDate(p[0].t);
  return title + `<label for="chart-ex" style="margin-top:0">Ćwiczenie</label><select id="chart-ex">${exercises(S.log).map(e => `<option value="${esc(e.key)}" ${e.key === x.key ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
    <section class="card"><p class="mute">${weighted ? 'Najcięższa seria' : 'Najwięcej powtórzeń w serii'}, ostatni trening</p><p class="big">${fmt(last.v)} ${unit}</p><p>${change}</p>
    <div id="chart" role="slider" tabindex="0" aria-label="Wykres postępu: ${esc(x.name)}"></div></section>
    ${resultList(p)}` + tabs('progres');
}

// Lista ćwiczeń dnia: serie × najwięcej powtórzeń, a w rozwiniętym także najwyższy ciężar.
// open: numer rozwiniętego ćwiczenia; -1, gdy wszystkie są zwinięte.
function overview(id, ex, open = 0) {
  return `<ul class="day">${ex.map((e, i) => {
    const w = Math.max(0, ...e.sets.map(s => s.w)), on = i === open;
    const size = `<span class="num">${e.sets.length}${e.sets.length ? ' × ' + Math.max(...e.sets.map(s => s.r)) : ''}</span>`;
    return `<li class="${on ? 'on' : ''}"><button id="o-${esc(id)}-${i}" data-a="open" data-id="${esc(id)}" data-v="${on ? -1 : i}" aria-expanded="${on}"><span class="name">${esc(e.name)}</span>${
      on ? `<span class="load">${size}<b>${w ? fmt(w) + ' kg' : 'bez kg'}</b></span>` : size + svg('fold')}</button></li>`;
  }).join('')}</ul>`;
}

export function day(S, d, open) {
  if (!d.ex.length) return head(d.name, 'start') + `<p class="mute">Ten dzień nie ma jeszcze ćwiczeń.</p><div class="btns"><a class="pri" href="#edycja-${esc(d.id)}">Dodaj ćwiczenia</a></div>`;
  const list = `<p class="mute">${exText(d.ex.length)}, ${setsText(count(d.ex))}</p>` + overview(d.id, d.ex, open[d.id]);
  if (S.active) return head(d.name, 'start') + `<p>Masz niezakończony trening: <b>${esc(S.active.dayName)}</b>. Zakończ go, zanim zaczniesz następny.</p><div class="btns" style="margin-bottom:22px"><a class="pri" href="#trening">Wróć do treningu</a></div>` + list;
  return head(d.name, 'start') + list + `<div class="startbar"><div><button class="pri" id="begin" data-a="begin" data-id="${esc(d.id)}">Rozpocznij trening</button></div></div>`;
}

// Wybór ćwiczenia z listy albo wpisanie własnego.
const adder = (label, button) => `<div id="adder"><label for="add-name">${label}</label><form id="add-form"><input id="add-name" autocomplete="off" maxlength="60" placeholder="Wybierz lub wpisz" role="combobox" aria-expanded="false" aria-controls="opts"><button class="pri">${button}</button></form><div id="opts" role="listbox" aria-label="Ćwiczenia" hidden></div></div>`;

// Ostatni wynik ćwiczenia: najpierw z tego samego dnia planu, potem z dowolnego.
export function previous(S, name, dayId) {
  const has = t => t.ex.find(e => norm(e.name) === norm(name));
  const t = S.log.findLast(t => t.dayId === dayId && has(t)) || S.log.findLast(has);
  return t ? has(t).sets : [];
}

export const progress = a => {
  const all = a.ex.flatMap(e => e.sets), n = all.filter(s => s.d).length;
  return `<p class="line"><span class="mute">Zrobione ${n} z ${all.length} serii</span><b id="clock" role="timer" aria-label="Czas treningu">${stopwatch(Date.now() - a.start)}</b></p><div><i style="width:${all.length ? 100 * n / all.length : 0}%"></i></div>`;
};

// swap: id ćwiczenia, które użytkownik właśnie zamienia
export function workout(S, swap, solo) {
  const a = S.active, swapping = a.ex.some(e => e.id === swap);
  return head(a.dayName, 'start').replace('</h1>', solo ? '</h1><button class="txt" id="solo" data-a="solo">Po jednej</button>' : '</h1>') + `<div class="prog" id="prog">${progress(a)}</div>
    <div class="rest-set"><label for="rest-len">Przerwa po serii</label><select id="rest-len">${OPTIONS.map(s => `<option value="${s}" ${s === (S.rest ?? DEFAULT) ? 'selected' : ''}>${s ? clock(s) : 'Wyłączona'}</option>`).join('')}</select></div>` +
    a.ex.map(e => {
      const p = previous(S, e.name, a.dayId);
      return `<section class="card"><div class="ex-top"><h3>${esc(e.name)}</h3><button id="sw-${esc(e.id)}" data-a="swap" data-id="${esc(e.id)}" aria-expanded="${e.id === swap}" aria-label="${e.id === swap ? 'Anuluj zamianę' : 'Zamień: ' + esc(e.name)}">${e.id === swap ? 'Anuluj' : 'Zamień'}</button></div>${e.id === swap ? adder('Zamień na', 'Zamień') : ''}${cap('Ostatnio')}${e.sets.map((s, j) =>
        `<div class="row"><div class="n"><b>Seria ${j + 1}</b><span>${p.find(x => x.n === j) ? result(p.find(x => x.n === j)) : 'brak'}</span></div>${field('w', s.id, s.w, 'Ciężar w kg, seria ' + (j + 1))}${field('r', s.id, s.r, 'Powtórzenia, seria ' + (j + 1))}
        <button class="tick" id="t-${esc(s.id)}" data-a="tick" data-id="${esc(s.id)}" aria-pressed="${!!s.d}" aria-label="Seria ${j + 1} zrobiona">${svg('ok')}</button></div>`).join('')}
        <div class="exfoot"><button class="grow" id="as-${esc(e.id)}" data-a="addset" data-id="${esc(e.id)}">+ Dodaj serię</button><button class="less" id="ds-${esc(e.id)}" data-a="dropset" data-id="${esc(e.id)}" ${e.sets.length < 2 ? 'disabled' : ''}>− Usuń serię</button></div></section>`;
    }).join('') + (swapping ? '' : adder('Dodaj ćwiczenie', 'Dodaj')) +
    `<div class="btns"><button class="pri" id="finish" data-a="finish">Zakończ trening</button><button class="txt danger" id="abandon" data-a="abandon">Porzuć bez zapisywania</button></div>`;
}

export function date(S, key, open) {
  const list = S.log.filter(t => dateKey(t.start) === key);
  const title = fromKey(key).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
  return head(title, 'start') + (list.length ? list.map(t => {
    const min = minutes(t);
    return `<section class="past"><div class="edit-row"><h2 style="flex:1">${esc(t.dayName)}</h2>${icon('dellog', t.id, 'Usuń ten trening z historii', 'bin')}</div>
      <p class="mute">${t.planName ? esc(t.planName) + ', ' : ''}${setsText(count(t.ex))}</p>${min ? `<p>Czas treningu: <b>${minText(min)}</b></p>` : ''}${overview(t.id, t.ex, open[t.id])}</section>`;
  }).join('') : '<p class="mute">Tego dnia nie ma zapisanego treningu.</p>') + `<div class="btns"><a class="sec" href="#start">Wróć do kalendarza</a></div>`;
}

const daysText = n => plural(n, 'dzień', 'dni', 'dni');
export function plans(S) {
  const now = currentPlan(S);
  return head('Wybierz plan', 'start') + S.plans.map(p =>
    `<button class="item" id="use-${esc(p.id)}" data-a="useplan" data-id="${esc(p.id)}" ${p === now ? 'aria-current="true"' : ''}><span><b>${esc(p.name)}</b><span class="mute">${daysText(p.days.length)}, ${exText(p.days.reduce((n, d) => n + d.ex.length, 0))}</span></span>${p === now ? '<span class="now">Wybrany</span>' + svg('ok') : ''}</button>`).join('') +
    `<div class="btns"><button class="pri" id="new-plan" data-a="newplan">Nowy plan</button></div><p class="mute" style="margin-top:16px">Kalendarz i progres są wspólne dla wszystkich planów.</p>`;
}

export function plan(S) {
  const P = currentPlan(S), D = P.days;
  return head('Edytuj plan', 'start') + `<label for="plan-name" style="margin-top:0">Nazwa planu</label><input id="plan-name" data-f="plan" maxlength="40" autocomplete="off" value="${esc(P.name)}">
    <h2 style="margin-top:24px">Dni treningowe</h2>` +
    D.map(d => `<a class="item" data-plate="${plateOf(S, d.id)}" href="#edycja-${esc(d.id)}"><span><b>${esc(d.name)}</b><span class="mute">${d.ex.length ? exText(d.ex.length) : 'Brak ćwiczeń'}</span></span>${svg('next')}</a>`).join('') +
    `<div class="btns"><button class="sec" id="add-day" data-a="addday" ${D.length > 6 ? 'disabled' : ''}>${D.length > 6 ? 'Masz już 7 dni' : 'Dodaj dzień'}</button>
    ${S.plans.length > 1 ? '<button class="txt danger" id="del-plan" data-a="delplan">Usuń ten plan</button>' : ''}</div>`;
}

export function edit(S, d) {
  return head('Edycja dnia', 'plan') + `<label for="day-name" style="margin-top:0">Nazwa dnia</label><input id="day-name" data-f="day" data-id="${esc(d.id)}" maxlength="40" autocomplete="off" value="${esc(d.name)}">` +
    d.ex.map((e, i) => `<section class="card"><input id="n-${esc(e.id)}" data-f="ex" data-id="${esc(e.id)}" maxlength="60" autocomplete="off" value="${esc(e.name)}" aria-label="Nazwa ćwiczenia" style="font-weight:600">
      <div class="part"><label for="p-${esc(e.id)}">Partia</label><select id="p-${esc(e.id)}" data-part="${esc(e.id)}"><option value="">Wybierz</option>${PARTS.map(p => `<option ${p === partOf(S, e.name) ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      ${cap('')}${e.sets.map((s, j) => `<div class="row"><b>Seria ${j + 1}</b>${field('w', s.id, s.w, 'Ciężar w kg, seria ' + (j + 1))}${field('r', s.id, s.r, 'Powtórzenia, seria ' + (j + 1))}${icon('delset', s.id, 'Usuń serię ' + (j + 1), 'x', e.sets.length < 2)}</div>`).join('')}
      <div class="exfoot"><button class="grow" id="as-${esc(e.id)}" data-a="addset" data-id="${esc(e.id)}">+ Dodaj serię</button>${icon('up', e.id, 'Przesuń wyżej', 'up', !i)}${icon('down', e.id, 'Przesuń niżej', 'down', i === d.ex.length - 1)}${icon('delex', e.id, 'Usuń ćwiczenie', 'bin')}</div></section>`).join('') +
    adder('Dodaj ćwiczenie', 'Dodaj') + `
    <div class="btns"><a class="sec" href="#plan">Gotowe</a>${planOf(S, d.id).days.length > 1 ? `<button class="txt danger" id="del-day" data-a="delday" data-id="${esc(d.id)}">Usuń ten dzień</button>` : ''}</div>`;
}

const input = (id, label, type, auto, hint = '') =>
  `<label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${auto}" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60" required>${hint && `<p class="mute hint">${hint}</p>`}`;
const error = '<p class="danger" id="form-err" role="alert"></p>';
const codeInput = input('f-code', 'Kod zaproszenia', 'text', 'off', 'Dostaniesz go od osoby, która udostępniła Ci apkę.');

// mode: 'login' logowanie, 'nowe' zakładanie konta, 'kod' dokończenie zakładania
export function gate(mode, moves) {
  const title = '<h1 class="title" tabindex="-1">';
  if (mode === 'kod') return `${title}Dokończ zakładanie konta</h1><form id="code-form">${codeInput}${error}<div class="btns"><button class="pri">Dalej</button><button type="button" class="sec" data-a="logout">Wyloguj</button></div></form>`;
  const isNew = mode === 'nowe';
  return `${title}${isNew ? 'Załóż konto' : 'Zaloguj się'}</h1>${isNew && moves ? '<p class="mute">Plany i historia z tego telefonu przejdą na nowe konto.</p>' : ''}
    <form id="${isNew ? 'new-form' : 'login-form'}">${input('f-login', 'Login', 'text', 'username', isNew ? 'Od 3 do 20 znaków: litery bez polskich znaków, cyfry, kropka, - lub _.' : '')}
    ${input('f-pass', 'Hasło', 'password', isNew ? 'new-password' : 'current-password', isNew ? 'Co najmniej 6 znaków. Zapisz je w telefonie, bo nie da się go odzyskać e-mailem.' : '')}
    ${isNew ? codeInput : ''}${error}<div class="btns"><button class="pri" id="f-go">${isNew ? 'Załóż konto' : 'Zaloguj się'}</button><a class="sec" href="#${isNew ? 'logowanie' : 'nowe'}">${isNew ? 'Mam już konto' : 'Załóż konto'}</a></div></form>`;
}

export const SYNC = { ok: 'Wszystko zapisane w chmurze.', busy: 'Zapisuję w chmurze…', wait: 'Zmiany są zapisane w telefonie. Wyślą się do chmury, gdy będzie internet.', error: 'Nie udało się zapisać w chmurze. Dane są bezpieczne w telefonie.' };
const LOOKS = [['', 'Ciemny', 'dark'], ['talerze', 'Talerze', 'plates']];
export function account(user, sync, moves, setup, look) {
  return `<h1 class="title" tabindex="-1">Konto</h1><section class="card"><p class="mute">Zalogowano jako</p><h2 style="overflow-wrap:anywhere">${esc(user.login)}</h2><p class="mute" id="sync" role="status" style="margin-top:8px">${SYNC[sync]}</p></section>
    <section class="card"><h3 id="look-t">Wygląd</h3><div class="looks" role="radiogroup" aria-labelledby="look-t">${LOOKS.map(([v, name, c]) => `<button id="look-${c}" data-a="look" data-v="${v}" role="radio" aria-checked="${v === look}"><span class="look ${c}"><i></i><i></i>${v ? '<i></i>' : ''}</span>${name}</button>`).join('')}</div></section>
    ${moves ? '<section class="card"><h3>Dane sprzed założenia konta</h3><p class="mute">Na tym telefonie są jeszcze plany i treningi zapisane bez konta.</p><div class="btns" style="margin-top:14px"><button class="sec" id="move" data-a="move">Dodaj je do mojego konta</button></div></section>' : ''}
    ${setup ? `<section class="card"><h3>Dodaj apkę do ekranu telefonu</h3>${setup === 'button' ? '<div class="btns" style="margin-top:14px"><button class="sec" id="install" data-a="install">Zainstaluj</button></div>'
      : '<p class="mute" style="margin-top:6px"><b>iPhone:</b> otwórz w Safari, dotknij Udostępnij, potem „Do ekranu początkowego”.<br><b>Android:</b> otwórz w Chrome, dotknij ⋮, potem „Dodaj do ekranu głównego”.</p>'}</section>` : ''}
    <details class="card"><summary>Zmień hasło</summary><form id="pass-form"><input type="text" autocomplete="username" value="${esc(user.login)}" hidden>${input('f-old', 'Obecne hasło', 'password', 'current-password')}${input('f-next', 'Nowe hasło', 'password', 'new-password', 'Co najmniej 6 znaków.')}${error}<div class="btns"><button class="pri">Zmień hasło</button></div></form></details>
    <div class="btns"><button class="sec" id="logout" data-a="logout">Wyloguj</button></div>` + tabs('konto');
}
