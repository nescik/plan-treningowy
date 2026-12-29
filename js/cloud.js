// Konta i wymiana danych z Firebase. Reszta apki nie wie, skąd pochodzą dane.
import * as fb from '../vendor/firebase.js';
import { config, emulator } from './firebase-config.js';

const app = fb.initializeApp(config);
const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
const db = fb.getFirestore(app);
if (emulator) { fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); fb.connectFirestoreEmulator(db, '127.0.0.1', 8080); }

// Firebase wymaga e-maila, więc login dostaje techniczną końcówkę. Taki adres nie istnieje.
const END = '@plan-treningowy.invalid';
const email = login => login + END;
export const cleanLogin = text => { const t = text.trim().toLowerCase(); return /^[a-z0-9][a-z0-9._-]{2,19}$/.test(t) && !/\.\.|\.$/.test(t) ? t : null; };
export const onUser = fn => fb.onAuthStateChanged(auth, u => fn(u ? { uid: u.uid, login: u.email.replace(END, '') } : null));

const ERRORS = {
  'auth/invalid-credential': 'Zły login lub hasło.', 'auth/user-not-found': 'Zły login lub hasło.', 'auth/wrong-password': 'Zły login lub hasło.',
  'auth/email-already-in-use': 'Ten login jest już zajęty.', 'auth/weak-password': 'Hasło musi mieć co najmniej 6 znaków.',
  'auth/too-many-requests': 'Za dużo prób. Odczekaj kilka minut.', 'auth/network-request-failed': 'Brak połączenia z internetem.',
  'permission-denied': 'Zły kod zaproszenia.'
};
export const message = e => ERRORS[e.code] || 'Coś poszło nie tak, spróbuj ponownie.';

export const signIn = (login, pass) => fb.signInWithEmailAndPassword(auth, email(login), pass);
export const signUp = (login, pass) => fb.createUserWithEmailAndPassword(auth, email(login), pass);
export const removeUser = () => fb.deleteUser(auth.currentUser);
export const signOut = () => fb.signOut(auth);
export async function changePassword(old, next) {
  await fb.reauthenticateWithCredential(auth.currentUser, fb.EmailAuthProvider.credential(auth.currentUser.email, old));
  await fb.updatePassword(auth.currentUser, next);
}

/* Synchronizacja. `base` pamięta, co ostatnio było w chmurze:
   - różni się tylko telefon: wysyłamy zmianę,
   - różni się tylko chmura: pobieramy zmianę,
   - różnią się oba: wygrywa ten telefon. */
const FIELDS = ['plans', 'planId', 'active', 'chart', 'rest', 'muscles', 'theme'];
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, sorted(v[k])])) : v ?? null;
const text = v => JSON.stringify(sorted(v));

// Pole dodane w nowszej wersji apki może nie mieć jeszcze zapamiętanego stanu.
const was = (base, f) => base[f] ?? 'null';

export const blankBase = S => ({ log: [], ...Object.fromEntries(FIELDS.map(f => [f, text(S[f])])) });
export const isDirty = (S, base) => !base || FIELDS.some(f => text(S[f]) !== was(base, f)) ||
  S.log.length !== base.log.length || S.log.some(t => !base.log.includes(t.id));

const mainDoc = uid => fb.doc(db, 'users', uid);
const logDoc = (uid, id) => fb.doc(db, 'users', uid, 'log', id);

// Zakłada dokument użytkownika. Reguły bazy przyjmą go tylko z dobrym kodem zaproszenia.
export async function create(S, code) {
  const data = Object.fromEntries(FIELDS.map(f => [f, sorted(S[f])]));
  await fb.setDoc(mainDoc(auth.currentUser.uid), { ...data, code });
  return { log: [], ...Object.fromEntries(FIELDS.map(f => [f, JSON.stringify(data[f])])) };
}

// Pobiera chmurę. Zwraca null, gdy konto nie ma jeszcze dokumentu.
export async function fetchAll(uid) {
  const [main, log] = await Promise.all([fb.getDoc(mainDoc(uid)), fb.getDocs(fb.collection(db, 'users', uid, 'log')).catch(e => { if (e.code === 'permission-denied') return null; throw e; })]);
  if (!main.exists()) return null;
  if (!log) throw new Error('Brak dostępu do historii');
  return { main: main.data(), log: log.docs.map(d => d.data()) };
}

// Włącza dane z chmury do S. Zwraca true, gdy coś się zmieniło na ekranie.
export function merge(S, base, cloud) {
  let changed = false;
  for (const f of FIELDS) {
    const remote = text(cloud.main[f]);
    if (text(S[f]) === was(base, f) && remote !== was(base, f)) { S[f] = cloud.main[f] ?? null; changed = true; }
    base[f] = remote;
  }
  const here = new Set(S.log.map(t => t.id)), there = new Set(cloud.log.map(t => t.id)), before = new Set(base.log);
  const kept = S.log.filter(t => there.has(t.id) || !before.has(t.id));
  const added = cloud.log.filter(t => !here.has(t.id) && !before.has(t.id));
  if (added.length || kept.length !== S.log.length) { S.log = [...kept, ...added].sort((a, b) => a.start - b.start); changed = true; }
  base.log = [...there];
  return changed;
}

// Wysyła różnice i po udanym zapisie aktualizuje `base`.
export async function push(uid, S, base) {
  const now = Object.fromEntries(FIELDS.map(f => [f, text(S[f])]));
  const fields = FIELDS.filter(f => now[f] !== was(base, f));
  if (fields.length) {
    await fb.updateDoc(mainDoc(uid), Object.fromEntries(fields.map(f => [f, JSON.parse(now[f])])));
    for (const f of fields) base[f] = now[f];
  }
  const ids = new Set(S.log.map(t => t.id)), known = new Set(base.log);
  const jobs = [...S.log.filter(t => !known.has(t.id)).map(t => ({ id: t.id, data: sorted(t) })), ...base.log.filter(id => !ids.has(id)).map(id => ({ id }))];
  for (let i = 0; i < jobs.length; i += 200) {
    const part = jobs.slice(i, i + 200), batch = fb.writeBatch(db);
    for (const j of part) j.data ? batch.set(logDoc(uid, j.id), j.data) : batch.delete(logDoc(uid, j.id));
    await batch.commit();
    for (const j of part) j.data ? known.add(j.id) : known.delete(j.id);
    base.log = [...known];
  }
}
