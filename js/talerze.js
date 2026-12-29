// Ekrany motywu „Talerze”, które różnią się układem: start, trening po jednej serii i progres.
import { exercises, series } from './progress.js';
import { currentPlan, plateOf } from './store.js';
import { esc, norm, fmt, exText, result, ago, dateKey, plural, stopwatch } from './util.js';
import { calendar, chosen, previous, svg, tabs, timeCard, weekCard, resultList } from './views.js';

const kg = w => esc(String(w).replace('.', ','));
const rings = '<i class="rings" aria-hidden="true"></i>';

export function home(S, month) {
  const a = S.active, P = currentPlan(S);
  return calendar(S, month) + `<div class="planline"><a id="to-plans" href="#plany">Plan: ${esc(P.name)}</a><a id="to-plan" href="#plan">Edytuj</a></div><div class="bands">` +
    (a ? `<a class="band live" id="live" href="#trening">${rings}<b>${esc(a.dayName)}</b><span>Trening w toku, dotknij, żeby wrócić</span></a>` : '') +
    P.days.map(d => {
      const l = S.log.findLast(t => t.dayId === d.id);
      return `<a class="band" data-plate="${plateOf(S, d.id)}" href="#dzien-${esc(d.id)}">${rings}<b>${esc(d.name)}</b><span>${d.ex.length ? exText(d.ex.length) : 'Brak ćwiczeń'}${l ? ', ' + ago(l.start) : ''}</span></a>`;
    }).join('') + '</div>' + tabs('start');
}

// Ćwiczenia ze sztangą: co założyć na jedną stronę gryfu 20 kg.
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const BARBELL = /sztang|martwy ciag|zolnierskie|hip thrust|przysiad przedni/;
const OTHER = /sztangiel|hantl|smith|maszyn|laman|kettl/; // bez gryfu 20 kg
export function barbell(name, w) {
  if (!BARBELL.test(norm(name)) || OTHER.test(norm(name)) || w < 20) return '';
  let side = (w - 20) / 2; const on = [];
  for (const p of PLATES) while (side >= p - 1e-9) { on.push(p); side -= p; }
  if (side > 1e-9 || on.length > 7) return ''; // takiego ciężaru nie da się złożyć z typowych talerzy
  return `<p>${on.length ? `Załóż na stronę: ${on.map(fmt).join(' + ')} kg` : 'Sam gryf, bez talerzy'}</p>
    <div class="bar" aria-hidden="true"><i class="in"></i><i class="stop"></i>${on.map(p => `<i class="p" data-kg="${p}"></i>`).join('')}<i class="end"></i></div><small>Przy gryfie 20 kg</small>`;
}

// Kolejność serii: następna niezrobiona po ostatnio dotkniętej, potem od początku.
export function queue(a, after) {
  const all = a.ex.flatMap(e => e.sets.map((s, n) => ({ e, s, n }))), i = all.findIndex(x => x.s.id === after) + 1;
  return [...all.slice(i), ...all.slice(0, i)].filter(x => !x.s.d);
}
export function solo(S, after) {
  const a = S.active, all = a.ex.flatMap(e => e.sets), done = all.filter(s => s.d).length, [now, next] = queue(a, after);
  const top = `<div class="solo-top"><a href="#start" aria-label="Wróć">${svg('back')}</a><b id="clock" role="timer" aria-label="Czas treningu">${stopwatch(Date.now() - a.start)}</b><button id="solo" data-a="solo">Wszystkie serie</button></div>`;
  const dots = `<div class="dots" role="img" aria-label="Zrobione ${done} z ${all.length} serii">${all.map((s, i) => `<i class="${i < done ? 'd' : ''}"></i>`).join('')}</div>`;
  if (!now) return `<div class="solo">${rings}${top}<h1 tabindex="-1">Wszystko zrobione</h1><p>${esc(a.dayName)}</p>
    <div class="kilo"><b class="num" data-len="${String(done).length}">${done}</b><p class="reps">${plural(done, 'seria', 'serie', 'serii').replace(/^\S+ /, '')}</p></div>
    <button class="cta" id="finish" data-a="finish">Zakończ trening</button><div class="under"><button data-a="solo">Dodaj serię lub ćwiczenie</button></div>${dots}</div>`;
  const { e, s, n } = now, last = previous(S, e.name, a.dayId).find(x => x.n === n), w = kg(s.w), r = kg(s.r);
  const then = !next ? 'Ostatnia seria' : next.e === e ? `Potem ${fmt(next.s.w)} kg × ${next.s.r}` : `Potem ${esc(next.e.name)}`;
  const f = (k, v, label) => `<input id="${k}-${esc(s.id)}" data-f="${k}" data-id="${esc(s.id)}" data-len="${v.length}" inputmode="${k === 'w' ? 'decimal' : 'numeric'}" maxlength="6" autocomplete="off" value="${v}" aria-label="${label}">`;
  return `<div class="solo">${rings}${top}<h1 tabindex="-1">${esc(e.name)}</h1><p>Seria ${n + 1} z ${e.sets.length}${last ? ', ostatnio ' + result(last) : ''}</p>
    <div class="kilo">${f('w', w, 'Ciężar w kg')}<div class="reps"><span>kg ×</span>${f('r', r, 'Powtórzenia')}</div></div>
    <div class="load" id="load">${barbell(e.name, s.w)}</div>
    <button class="cta" id="solo-done" data-a="done" data-id="${esc(s.id)}">Seria zrobiona</button>
    <div class="under"><button data-a="weight" data-id="${esc(s.id)}">Zmień ciężar</button>${next ? `<button data-a="skip" data-id="${esc(s.id)}" aria-label="${then}. Przejdź do niej teraz">${then}</button>` : `<span>${then}</span>`}</div>${dots}</div>`;
}

// Siedem ostatnich treningów ćwiczenia jako stosy talerzy. Żółte to przyrost od pierwszego z nich.
export function progressTab(S, back) {
  const x = chosen(S), title = '<h1 class="title" tabindex="-1">Progres</h1>';
  if (!x) return title + '<p>Zakończ pierwszy trening, a tutaj pojawią się Twoje ciężary.</p>' + tabs('progres');
  const { points, unit } = series(x), p = points.slice(-7), base = p[0].v, last = p.at(-1), diff = last.v - base;
  const max = Math.max(...p.map(q => q.v)), step = [1, 2.5, 5, 10, 20, 25, 50].find(s => max / s <= 14) || 100;
  const day = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }), short = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
  const stack = v => {
    let html = '';
    for (let at = 0; at < v - 1e-9;) {
      let to = Math.min(v, (Math.floor(at / step + 1e-9) + 1) * step);
      if (at < base && to > base) to = base;
      html += `<i class="${at >= base ? 'new' : ''}" style="height:${Math.max(4, 23 * (to - at) / step)}px"></i>`; at = to;
    }
    return html;
  };
  return title + `<select id="chart-ex" aria-label="Ćwiczenie">${exercises(S.log).map(e => `<option value="${esc(e.key)}" ${e.key === x.key ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
    <p class="best num" data-len="${fmt(last.v).length}">${fmt(last.v)}<span> ${unit}</span></p>
    <p>${p.length < 2 ? 'Drugi trening pokaże zmianę' : diff ? `${fmt(Math.abs(diff))} ${unit} ${diff > 0 ? 'więcej' : 'mniej'} niż ${day(p[0].t)}` : `Tyle samo co ${day(p[0].t)}`}</p>
    <div class="stacks">${p.map(q => `<a href="#data-${dateKey(q.t)}" aria-label="${day(q.t)}: ${fmt(q.v)} ${unit}"><b>${fmt(q.v)}</b><span>${stack(q.v)}</span></a>`).join('')}</div>
    <div class="axis"><span>${short(p[0].t)}</span>${p.some(q => q.v > base) ? '<span><i></i> tyle przybyło</span>' : ''}<span>${p.length > 1 ? short(last.t) : ''}</span></div>
    <p class="mute">Jeden klocek to ${fmt(step)} ${unit}</p>${weekCard(S, back)}${timeCard(S)}${resultList(points)}` + tabs('progres');
}
