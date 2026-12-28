// Praca bez internetu, aktualizacje i dodawanie ikony do ekranu telefonu.
import { $ } from './util.js';

let prompt = null;
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const canInstall = () => !!prompt;
export async function install() { const p = prompt; prompt = null; await p?.prompt(); }

export function startPwa(redraw) {
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); prompt = ev; redraw(); });
  addEventListener('appinstalled', () => { prompt = null; redraw(); });
  if (!('serviceWorker' in navigator)) return;
  const hadWorker = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadWorker && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const offer = () => { if (reg.waiting && navigator.serviceWorker.controller) $('update').hidden = false; };
    offer();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
    $('update-go').onclick = () => { $('update').hidden = true; reg.waiting?.postMessage('aktualizuj'); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(e => console.warn('Praca bez internetu niedostępna:', e.message));
}
