// Odliczanie przerwy między seriami. Liczy od zapisanej godziny końca, więc przetrwa zamknięcie apki.
import { $ } from './util.js';

const KEY = 'plan-treningowy-przerwa';
export const OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
export const DEFAULT = 90;
export const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

let state = null; // { end: godzina końca, total: długość w sekundach, set: odhaczona seria, rang }
let timer = 0, audio = null, lock = null, visible = () => true;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch { /* brak zapisanej przerwy */ }

const keep = () => { try { state ? localStorage.setItem(KEY, JSON.stringify(state)) : localStorage.removeItem(KEY); } catch { /* działa też bez zapisu */ } };

// Dźwięk trzeba odblokować w trakcie dotknięcia, inaczej telefon go nie odtworzy.
function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // nie zatrzymuje muzyki na iPhonie
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch { audio = null; }
}
function ring() {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if (!audio) return;
  for (const i of [0, 1, 2]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .35;
    o.frequency.value = 880; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .25);
  }
}
// Ekran nie gaśnie w czasie przerwy, bo przy zablokowanym telefonie sygnał by nie zadziałał.
async function awake(on) {
  try {
    if (!on) { const l = lock; lock = null; await l?.release(); return; }
    if (lock && !lock.released || document.visibilityState !== 'visible') return;
    lock = await navigator.wakeLock?.request('screen') || null;
    if (!state || state.rang) awake(false);
  } catch { lock = null; }
}

export function paint() {
  const box = $('rest'); box.hidden = !state || !visible();
  document.body.classList.toggle('resting', !box.hidden);
  if (!state) return;
  const left = Math.max(0, Math.ceil((state.end - Date.now()) / 1000));
  if (!left && !state.rang) {
    const late = Date.now() - state.end > 5000; // apka była zamknięta, sygnał nie ma już sensu
    state.rang = true; keep(); clearInterval(timer); awake(false);
    if (!late) ring();
  }
  box.classList.toggle('over', !left);
  $('rest-t').textContent = left ? 'Przerwa' : 'Koniec przerwy, czas na serię';
  $('rest-n').textContent = left ? clock(left) : '';
  $('rest-bar').style.width = 100 * Math.min(1, left / state.total) + '%';
  $('rest-less').hidden = $('rest-more').hidden = !left;
  $('rest-stop').textContent = left ? 'Pomiń' : 'OK';
}
function run() { clearInterval(timer); if (state && !state.rang) { timer = setInterval(paint, 250); awake(true); } paint(); }

export function startRest(seconds, set) { if (!seconds) return stopRest(); unlock(); state = { end: Date.now() + seconds * 1000, total: seconds, set }; keep(); run(); }
export function stopRest(set) { if (set && state?.set !== set) return; state = null; keep(); clearInterval(timer); awake(false); paint(); }
function change(by) {
  if (!state) return;
  unlock(); state.end = Math.max(Date.now(), state.end + by * 1000); state.total = Math.max(state.total, (state.end - Date.now()) / 1000);
  keep(); paint();
}
export function initRest(isVisible) {
  visible = isVisible;
  $('rest-less').onclick = () => change(-15);
  $('rest-more').onclick = () => change(15);
  $('rest-stop').onclick = () => stopRest();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state) run(); });
  run();
}
