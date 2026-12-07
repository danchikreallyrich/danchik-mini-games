// Аккаунты Danchik Land: ник + PIN из 4 цифр, профиль (персонаж, DanCoin) хранится в Firebase.
const GLB = ['sky', 'run', 'arrows', 'hide', 'rhythm-znayu', 'rhythm-beat', 'rhythm-anon']; // таблицы рекордов мини-игр
// Надёжность простая: PIN хранится только как хэш, проверку делают правила Firebase.
// Плюс: игроки онлайн, эмоции, лента событий, баны, объявления и вход админа через Google.
// ?local — работать без сервера (всё в браузере), ?test — отдельные тестовые разделы в Firebase.
import { FIREBASE_CONFIG } from './config.js';

const Q = location.search;
const T = /[?&]test\b/.test(Q) ? '_test' : '';
const NICK_RE = /^[a-zа-яё0-9_]{3,12}$/i;
const ADMIN_KEY = 'danchik';
const RESERVED = ['danchik', 'данчик', 'admin', 'админ', 'anon15', 'анон15', 'анон_15', 'anon_15', 'zhibek', 'жибек', 'albina', 'альбина', 'peri', 'пери', 'sumash', 'сумаш', 'mayz2y', 'глори', 'glori', 'орешек', 'oreshek', 'moderator', 'модератор'];
const BAD = ['хуй', 'хуе', 'хуё', 'пизд', 'ебан', 'ебат', 'ёбан', 'ебл', 'бля', 'сука', 'суки', 'мудак', 'мудил', 'пидор', 'пидар', 'пидр', 'гандон', 'шлюх', 'залуп', 'дроч', 'еблан', 'уеб', 'уёб', 'fuck', 'shit', 'bitch', 'dick', 'cunt', 'nigg', 'pussy', 'whore', 'porn', 'sex', 'секс'];
const LAT = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н', '3': 'з', '0': 'о', '6': 'б', '@': 'а' };
export const EMOTES = ['Привет!', 'ХА-ХА', 'GG', 'Пошли в башню!', 'Ура!', '♥'];

const Account = { mode: 'local', ready: null, EMOTES };
window.Account = Account;

export function nickKey(nick) { return String(nick).trim().toLowerCase().replace(/ё/g, 'е'); }
function badWord(n) { const s = n.toLowerCase().replace(/[\s_.\-]/g, ''); const cyr = [...s].map(ch => LAT[ch] || ch).join(''); return BAD.some(b => s.includes(b) || cyr.includes(b)); }
export function checkNick(nick) {
  const n = String(nick || '').trim();
  if (n.length < 3) return 'Ник — минимум 3 символа';
  if (n.length > 12) return 'Ник — максимум 12 символов';
  if (!NICK_RE.test(n)) return 'Только буквы, цифры и _';
  if (badWord(n)) return 'Такой ник нельзя. Придумай другой';
  if (RESERVED.includes(nickKey(n).replace(/-/g, ''))) return 'Этот ник занят персонажем игры';
  return null;
}
async function hashPin(key, pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key + ':' + pin + ':dmg-land'));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const err = (code, msg, extra) => Object.assign(new Error(msg), { code }, extra || {});
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const SESSION = 'dmg_session' + T, PROFILE = 'dmg_profile';
const banActive = b => !!b && (!b.until || b.until > Date.now());

export function newProfile(nick, look) {
  return { nick, base: look.base, hair: look.hair, skin: look.skin, eyes: look.eyes, coins: 100, outfit: { body: 'tee_basic' }, owned: { tee_basic: true }, created: Date.now() };
}
const adminProfile = () => ({ nick: 'Данчик', base: 'danchik', coins: 0, outfit: { body: 'tee_yarrooww' }, owned: {}, created: Date.now() });

// ---------------- локальный режим (для проверки без сервера) ----------------
function localBackend() {
  const DB = 'dmg_local_accounts', EV = 'dmg_local_events', BANS = 'dmg_local_bans', ANN = 'dmg_local_announce';
  const all = () => LS.get(DB, {}), put = a => LS.set(DB, a);
  // онлайн между вкладками одного браузера (для проверки без сервера)
  const ON = 'dmg_local_online';
  const watchers = { ann: [], ev: [], on: [], ban: [], me: [] };
  const onList = () => Object.entries(LS.get(ON, {})).map(([k, v]) => ({ key: k, ...v }));
  const emit = (w, v) => watchers[w].forEach(f => f(v));
  addEventListener('storage', e => {
    if (e.key === ON) emit('on', onList());
    if (e.key === ANN) emit('ann', LS.get(ANN, null));
    if (e.key === EV) emit('ev', LS.get(EV, []).slice().reverse());
    if (e.key === BANS) { const b = LS.get(BANS, {}); watchers.ban.forEach(([k, f]) => f(b[k] || null)); }
    if (e.key === DB) { const a = all(); watchers.me.forEach(([k, f]) => f(a[k] ? a[k].profile : null)); }
  });
  return {
    now: () => Date.now(),
    async open(key, hash, create) {
      const a = all();
      if (!a[key]) { if (!create) throw err('nouser', 'Нет такого ника'); a[key] = { hash, profile: null }; put(a); return { created: true, profile: null }; }
      if (a[key].hash !== hash) throw err('pin', 'Неверный PIN');
      return { created: false, profile: a[key].profile };
    },
    async getProfile(key) { const a = all(); return a[key] ? a[key].profile : null; },
    watchProfile(key, cb) { const w = [key, cb]; watchers.me.push(w); return () => { watchers.me = watchers.me.filter(x => x !== w); }; },
    async saveProfile(key, prof) { const a = all(); if (!a[key]) a[key] = { hash: '', profile: {} }; a[key].profile = { ...(a[key].profile || {}), ...prof }; put(a); },
    async addCoins(key, n) { const a = all(); const p = a[key] && a[key].profile; if (!p) return 0; p.coins = Math.max(0, (p.coins || 0) + n); put(a); return p.coins; },
    async spend(key, n) { const a = all(); const p = a[key] && a[key].profile; if (!p || (p.coins || 0) < n) return null; p.coins -= n; put(a); return p.coins; },
    watchLeaders(cb) { cb([]); return () => {}; },
    watchTower(cb) { cb([]); return () => {}; },
    async towerStart() {}, async towerSave() { return null; }, async reserveJokes() { return null; },
    async getRecord() { return null; }, async resetRecord() {}, async renameRecord() {},
    async gameStart() { return null; }, async gameSave() { return null; }, watchGame(g, cb) { cb([]); return () => {}; },
    // онлайн — в локальном режиме только ты сам
    async presence(key, data) { const o = LS.get(ON, {}); o[key] = { ...(o[key] || {}), ...data, at: Date.now() }; for (const k in o[key]) if (o[key][k] === null) delete o[key][k]; LS.set(ON, o); emit('on', onList()); },
    async removePresence(key) { const o = LS.get(ON, {}); delete o[key]; LS.set(ON, o); emit('on', onList()); },
    async dropPresence(key) { const o = LS.get(ON, {}); delete o[key]; LS.set(ON, o); emit('on', onList()); },
    watchOnline(cb) { cb(onList()); watchers.on.push(cb); return () => { watchers.on = watchers.on.filter(f => f !== cb); }; },
    async logEvent(ev) { const l = LS.get(EV, []); l.push({ ...ev, at: Date.now() }); LS.set(EV, l.slice(-60)); watchers.ev.forEach(f => f(LS.get(EV, []).slice().reverse())); },
    watchEvents(cb) { cb(LS.get(EV, []).slice().reverse()); watchers.ev.push(cb); return () => { watchers.ev = watchers.ev.filter(f => f !== cb); }; },
    async clearEvents() { LS.set(EV, []); },
    async getBan(key) { return LS.get(BANS, {})[key] || null; },
    watchBan(key, cb) { cb(LS.get(BANS, {})[key] || null); const w = [key, cb]; watchers.ban.push(w); return () => { watchers.ban = watchers.ban.filter(x => x !== w); }; },
    async setBan(key, ban) { const b = LS.get(BANS, {}); if (ban) b[key] = ban; else delete b[key]; LS.set(BANS, b); watchers.ban.forEach(([k, f]) => f(b[k] || null)); },
    async announce(a) { a = { ...a, at: Date.now() }; LS.set(ANN, a); watchers.ann.forEach(f => f(a)); },
    watchAnnounce(cb) { cb(LS.get(ANN, null)); watchers.ann.push(cb); return () => { watchers.ann = watchers.ann.filter(f => f !== cb); }; },
    async listProfiles() { const a = all(); return Object.entries(a).filter(([k, v]) => v.profile).map(([k, v]) => ({ key: k, ...v.profile })); },
    // админ в локальном режиме: ?local&admin
    async adminLogin() { if (!/[?&]admin\b/.test(Q)) throw err('notadmin', 'Только с ?admin в локальном режиме'); return { email: 'local@admin' }; },
    async adminCheck() { return /[?&]admin\b/.test(Q) && LS.get('dmg_local_admin', false); },
    async adminLogout() {},
  };
}

// ---------------- Firebase ----------------
async function firebaseBackend() {
  const V = '10.12.2';
  const [{ initializeApp }, A, D] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`),
  ]);
  // ?emu — только для проверки на компьютере разработчика: локальный эмулятор Firebase
  const EMU = /[?&]emu\b/.test(Q) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const app = initializeApp(EMU ? { apiKey: 'demo-key', authDomain: 'demo-dmg.firebaseapp.com', projectId: 'demo-dmg', databaseURL: 'http://127.0.0.1:9000?ns=demo-dmg-default-rtdb' } : FIREBASE_CONFIG);
  const auth = A.getAuth(app), db = D.getDatabase(app);
  if (EMU) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  const r = p => D.ref(db, p);
  let authP = null;
  if (auth.authStateReady) await auth.authStateReady();
  const user = () => auth.currentUser ? Promise.resolve(auth.currentUser) : (authP || (authP = A.signInAnonymously(auth).then(c => { authP = null; return c.user; })));
  await user();
  const isDenied = e => /permission|PERMISSION_DENIED/i.test(String(e && (e.code || e.message)));
  const list = s => { const arr = []; s.forEach(ch => { arr.push({ key: ch.key, ...ch.val() }); }); return arr; };
  // админ ли текущий вход: правила пускают читать ленту событий только админа
  async function isAdminNow() {
    const u = auth.currentUser; if (!u || u.isAnonymous) return false;
    const a = await D.get(r('admins/' + u.uid)).catch(() => null); if (a && a.exists()) return true;
    try { await D.get(D.query(r('events' + T), D.limitToLast(1))); return true; } catch (e) { return false; }
  }
  let onDisc = null, offset = 0;
  D.onValue(r('.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  D.onValue(r('.info/connected'), s => { if (!s.val()) onDisc = null; });
  return {
    now: () => Date.now() + offset,
    async open(key, hash, create) {
      const u = await user();
      const prof = (await D.get(r('profiles' + T + '/' + key))).val();
      const session = () => D.set(r('sessions' + T + '/' + u.uid), { nick: key, pin: hash });
      if (prof) {
        try { await session(); } catch (e) { if (isDenied(e)) throw err('pin', 'Неверный PIN'); throw e; }
        return { created: false, profile: prof };
      }
      let made = false;
      try { await D.set(r('secrets' + T + '/' + key), { pin: hash }); made = true; } catch (e) { if (!isDenied(e)) throw e; }
      try { await session(); } catch (e) { if (isDenied(e)) throw err(made ? 'net' : 'pin', made ? 'Сервер не принял вход' : 'Неверный PIN'); throw e; }
      return { created: true, profile: null };
    },
    async getProfile(key) { return (await D.get(r('profiles' + T + '/' + key))).val(); },
    watchProfile(key, cb) { return D.onValue(r('profiles' + T + '/' + key), s => cb(s.val()), () => {}); },
    async saveProfile(key, prof) { await D.update(r('profiles' + T + '/' + key), prof); },
    async addCoins(key, n) {
      const ref = r('profiles' + T + '/' + key + '/coins'); await D.get(ref);
      const res = await D.runTransaction(ref, v => Math.max(0, (v || 0) + n));
      return res.snapshot.val();
    },
    async spend(key, n) {
      const ref = r('profiles' + T + '/' + key + '/coins'); await D.get(ref);
      const res = await D.runTransaction(ref, v => { if (v === null) return 0; if (v < n) return; return v - n; });
      return res.committed ? res.snapshot.val() : null;
    },
    async towerStart(key) { await D.set(r('runs15' + T + '/' + key), { startedAt: D.serverTimestamp() }); return (await D.get(r('lb15' + T + '/' + key))).val(); },
    async towerSave(key, rec) {
      await D.set(r('lb15' + T + '/' + key), { ...rec, updatedAt: D.serverTimestamp() });
      const s = await D.get(D.query(r('lb15' + T), D.orderByChild('score'), D.startAt(rec.score + 1)));
      let n = 0; s.forEach(() => { n++; }); return n + 1;
    },
    async getRecord(key) { return (await D.get(r('lb15' + T + '/' + key))).val(); },
    // рекорды мини-игр: lbg/{игра}/{ник}
    async gameStart(key, g) { await D.set(r('runsg' + T + '/' + key), { g, startedAt: D.serverTimestamp() }); return (await D.get(r('lbg' + T + '/' + g + '/' + key))).val(); },
    async gameSave(key, g, rec) {
      await D.set(r('lbg' + T + '/' + g + '/' + key), { ...rec, at: D.serverTimestamp() });
      const s = await D.get(D.query(r('lbg' + T + '/' + g), D.orderByChild('score'), D.startAt(rec.score + 1)));
      let n = 0; s.forEach(() => { n++; }); return n + 1;
    },
    watchGame(g, cb) { return D.onValue(D.query(r('lbg' + T + '/' + g), D.orderByChild('score'), D.limitToLast(20)), s => cb(list(s).sort((a, b) => b.score - a.score)), () => cb(null)); },
    async resetRecord(key) { await D.remove(r('lb15' + T + '/' + key)); await Promise.all(GLB.map(g => D.remove(r('lbg' + T + '/' + g + '/' + key)).catch(() => {}))); },
    async renameRecord(key, name) {
      for (const p of ['lb15' + T + '/' + key].concat(GLB.map(g => 'lbg' + T + '/' + g + '/' + key))) { const ref = r(p); if ((await D.get(ref)).exists()) await D.update(ref, { name }).catch(() => {}); }
    },
    watchTower(cb) { return D.onValue(D.query(r('lb15' + T), D.orderByChild('score'), D.limitToLast(40)), s => cb(list(s).sort((a, b) => b.score - a.score)), () => cb(null)); },
    watchLeaders(cb) { return D.onValue(D.query(r('leaderboard' + T), D.orderByChild('score'), D.limitToLast(20)), s => cb(list(s).sort((a, b) => b.score - a.score)), () => cb(null)); },
    async reserveJokes(want) {
      const out = {};
      await Promise.all(Object.entries(want).map(async ([cat, n]) => { const res = await D.runTransaction(r('jokeCursor' + T + '/' + cat), v => (v || 0) + n); if (res.committed) out[cat] = res.snapshot.val() - n; }));
      return out;
    },
    // ---- игроки онлайн ----
    async presence(key, data) {
      const ref = r('online' + T + '/' + key);
      if (onDisc !== key) { await D.onDisconnect(ref).remove(); onDisc = key; }
      await D.update(ref, { ...data, at: D.serverTimestamp() });
    },
    async removePresence(key) { try { await D.remove(r('online' + T + '/' + key)); } catch (e) {} onDisc = null; },
    async dropPresence(key) { await D.remove(r('online' + T + '/' + key)); },
    watchOnline(cb) { return D.onValue(r('online' + T), s => cb(list(s)), () => cb([])); },
    // ---- лента событий (видит только админ) ----
    async logEvent(ev) { try { await D.push(r('events' + T), { ...ev, at: D.serverTimestamp() }); } catch (e) {} },
    watchEvents(cb) { return D.onValue(D.query(r('events' + T), D.limitToLast(60)), s => cb(list(s).reverse()), () => cb(null)); },
    async clearEvents() { await D.remove(r('events' + T)); },
    // ---- баны и объявления ----
    async getBan(key) { return (await D.get(r('bans' + T + '/' + key))).val(); },
    watchBan(key, cb) { return D.onValue(r('bans' + T + '/' + key), s => cb(s.val()), () => {}); },
    async setBan(key, ban) { if (ban) await D.set(r('bans' + T + '/' + key), ban); else await D.remove(r('bans' + T + '/' + key)); },
    async announce(a) { await D.set(r('announce' + T), { ...a, at: D.serverTimestamp() }); },
    watchAnnounce(cb) { return D.onValue(r('announce' + T), s => cb(s.val()), () => {}); },
    async listProfiles() { return list(await D.get(r('profiles' + T))); },
    // ---- админ: вход через Google, права проверяют правила по списку admins ----
    async adminLogin() {
      const prov = new A.GoogleAuthProvider();
      let cred;
      try { cred = await A.signInWithPopup(auth, prov); } catch (e) { throw err('google', 'Вход через Google не удался'); }
      if (!(await isAdminNow())) { const uid = cred.user.uid, email = cred.user.email; await A.signOut(auth); await user(); throw err('notadmin', 'Этот Google-аккаунт не админ', { uid, email }); }
      return { email: cred.user.email };
    },
    async adminCheck() {
      const u = auth.currentUser; if (!u || u.isAnonymous) return false;
      return isAdminNow();
    },
    async adminLogout() { await A.signOut(auth); await user(); },
  };
}

// ---------------- общий интерфейс ----------------
let B = null, key = null, profile = null, admin = false, coinOps = 0;
const coinOp = async f => { coinOps++; try { return await f(); } finally { coinOps--; } };
Account.ready = (async () => {
  if (!/[?&]local\b/.test(Q) && FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey) {
    try { B = await firebaseBackend(); Account.mode = 'firebase'; return; } catch (e) { console.warn('Firebase недоступен, локальный режим', e); }
  }
  B = localBackend(); Account.mode = 'local';
})();

function remember() { if (profile) LS.set(PROFILE, { nick: profile.nick, base: profile.base }); }
async function checkBan(k) { const b = await B.getBan(k).catch(() => null); if (banActive(b)) throw err('ban', 'Ты забанен', { until: b.until || 0 }); }
async function becomeAdmin() {
  admin = true; key = ADMIN_KEY;
  profile = (await B.getProfile(ADMIN_KEY).catch(() => null)) || adminProfile();
  if (!profile.base) Object.assign(profile, adminProfile());
  await B.saveProfile(ADMIN_KEY, { nick: 'Данчик', base: 'danchik', coins: profile.coins || 0, outfit: profile.outfit || { body: 'tee_yarrooww' } }).catch(() => {});
  profile.admin = true; profile.owned = Object.fromEntries((window.ITEMS ? ITEMS.LIST : []).map(i => [i.id, true])); remember();
}
Object.defineProperties(Account, {
  profile: { get: () => profile, enumerable: true },
  key: { get: () => key, enumerable: true },
  isAdmin: { get: () => admin, enumerable: true },
});
Object.assign(Account, {
  nickKey, checkNick, banActive,
  // войти по сохранённой сессии (на этом устройстве уже входили)
  async restore() {
    await Account.ready;
    if (await B.adminCheck().catch(() => false)) { await becomeAdmin(); return { profile, key }; }
    const s = LS.get(SESSION); if (!s || !s.key || !s.hash) return null;
    await checkBan(s.key);
    try { const res = await B.open(s.key, s.hash, false); key = s.key; profile = res.profile; remember(); return { profile, key }; }
    catch (e) { if (e.code === 'pin' || e.code === 'nouser') LS.del(SESSION); return null; }
  },
  async login(nick, pin) {
    await Account.ready;
    const bad = checkNick(nick); if (bad) throw err('nick', bad);
    if (!/^\d{4}$/.test(pin)) throw err('pinfmt', 'PIN — ровно 4 цифры');
    const k = nickKey(nick), hash = await hashPin(k, pin);
    await checkBan(k);
    const res = await B.open(k, hash, true);
    key = k; profile = res.profile; admin = false; LS.set(SESSION, { key: k, hash, nick: String(nick).trim() }); remember();
    return { created: !profile, profile };
  },
  async adminLogin() { await Account.ready; await B.adminLogin(); if (Account.mode === 'local') LS.set('dmg_local_admin', true); await becomeAdmin(); return profile; },
  async createProfile(look) {
    const s = LS.get(SESSION, {}); profile = newProfile(s.nick || key, look);
    await B.saveProfile(key, profile); remember(); return profile;
  },
  async save(patch) { if (!profile) return; Object.assign(profile, patch); await B.saveProfile(key, patch); remember(); },
  async spend(n) { if (admin) return Infinity; if (!profile || n <= 0) return null; const left = await coinOp(() => B.spend(key, n)); if (left === null) return null; profile.coins = left; return left; },
  async addCoins(n) { if (admin || !profile || !n) return profile ? profile.coins : 0; profile.coins = await coinOp(() => B.addCoins(key, n)); return profile.coins; },
  async logout() {
    if (key) await B.removePresence(key).catch(() => {});
    if (admin) { await B.adminLogout().catch(() => {}); LS.del('dmg_local_admin'); }
    LS.del(SESSION); key = null; profile = null; admin = false;
  },
  owns(id) { return admin || !!(profile && profile.owned && profile.owned[id]); },
  // покупка вещи: true — куплено, 'coins' — не хватило монет (админу всё бесплатно)
  async buy(item) {
    if (!profile) return false;
    if (Account.owns(item.id) && !admin) return true;
    if (item.price > 0 && !admin) { const left = await coinOp(() => B.spend(key, item.price)); if (left === null) return 'coins'; profile.coins = left; }
    profile.owned = { ...(profile.owned || {}), [item.id]: true };
    profile.outfit = { ...(profile.outfit || {}), [item.slot]: item.id };
    await B.saveProfile(key, { owned: profile.owned, outfit: profile.outfit }); remember();
    if (!admin) Account.event('buy', item.name);
    return true;
  },
  async equip(slot, id) {
    if (!profile) return;
    const o = { ...(profile.outfit || {}) }; if (id) o[slot] = id; else delete o[slot];
    if (!o.body) o.body = 'tee_basic';
    profile.outfit = o; await B.saveProfile(key, { outfit: o }); remember();
  },
  watchLeaders(cb) { return B ? B.watchLeaders(cb) : () => {}; },
  watchTower(cb) { return B ? B.watchTower(cb) : () => {}; },
  reserveJokes(want) { return B ? B.reserveJokes(want) : Promise.resolve(null); },
  // рекорд башни: этаж (16 = прошёл), сложность d (0..2), время. Админ в таблицы не попадает.
  _best: null,
  async towerProgress(floor, timeMs, d, start) {
    if (!profile || !B || admin) return null;
    if (start) {
      this._best = LS.get('dmg_lb15_' + key, null);
      try { const srv = await B.towerStart(key); if (srv && (!this._best || srv.score > this._best.score)) this._best = srv; } catch (e) {}
      return null;
    }
    timeMs = Math.max(0, Math.round(timeMs));
    const score = floor * 1e9 + d * 1e8 - timeMs, b = this._best;
    if (b && b.score >= score) return null;
    const rec = { name: profile.nick, base: profile.base, floor, d, timeMs, score };
    this._best = rec; LS.set('dmg_lb15_' + key, rec);
    try { return await B.towerSave(key, rec); } catch (e) { return null; }
  },
  // мини-игры: старт забега (время сервера), сохранение лучшего результата, таблица
  _gbest: {},
  gameBest(g) { return this._gbest[g] ?? (key ? LS.get('dmg_g_' + g + '_' + key, null) : null); },
  async gameStart(g) {
    if (!profile || !B || admin) return;
    this._gbest[g] = LS.get('dmg_g_' + g + '_' + key, null);
    try { const srv = await B.gameStart(key, g); if (srv && (this._gbest[g] == null || srv.score > this._gbest[g])) this._gbest[g] = srv.score; } catch (e) {}
  },
  async gameSave(g, score) {
    if (!profile || !B || admin) return { best: score, newBest: false };
    const prev = this.gameBest(g);
    if (prev != null && score <= prev) return { best: prev, newBest: false };
    this._gbest[g] = score; LS.set('dmg_g_' + g + '_' + key, score);
    try { const place = await B.gameSave(key, g, { name: profile.nick, base: profile.base, score }); return { best: score, newBest: true, place }; } catch (e) { return { best: score, newBest: true }; }
  },
  watchGame(g, cb) { return B ? B.watchGame(g, cb) : () => {}; },
  async unlock(id) {
    if (!profile || Account.owns(id)) return false;
    profile.owned = { ...(profile.owned || {}), [id]: true };
    await B.saveProfile(key, { owned: profile.owned }); return true;
  },
  takePending() { let n = 0; try { n = +localStorage.getItem('dmg_pending') || 0; localStorage.removeItem('dmg_pending'); } catch (e) {} return Math.max(0, Math.min(n, 2000)); },
  // ---- онлайн, эмоции, события ----
  presence(data) { if (!profile || !key) return Promise.resolve(); return B.presence(key, { nick: profile.nick, base: profile.base, hair: profile.hair || '', skin: profile.skin || '', eyes: profile.eyes || '', outfit: profile.outfit || {}, admin: admin || null, ...data }).catch(() => {}); },
  move(x, y) { if (!profile || !key) return Promise.resolve(); return B.presence(key, { x: Math.round(x), y: Math.round(y) }).catch(() => {}); },
  leave() { return key ? B.removePresence(key) : Promise.resolve(); },
  now() { return B ? B.now() : Date.now(); },
  watchOnline(cb) { return B ? B.watchOnline(cb) : () => {}; },
  emote(i) { if (!EMOTES[i]) return Promise.resolve(); return Account.presence({ emote: i, emoteAt: Date.now() }); },
  event(type, text) { if (!profile || admin) return; B.logEvent({ nick: profile.nick, key, type, text: String(text || '').slice(0, 80) }); },
  watchBan(cb) { return key && !admin ? B.watchBan(key, cb) : () => {}; },
  // изменения своего профиля со стороны (админ подарил монеты или сменил ник)
  watchMe(cb) {
    if (!key || admin) return () => {};
    return B.watchProfile(key, p => {
      if (!p || !profile || coinOps) return;
      const ch = {};
      if (typeof p.coins === 'number' && p.coins !== profile.coins) { ch.coins = p.coins - (profile.coins || 0); profile.coins = p.coins; }
      if (p.nick && p.nick !== profile.nick) { ch.nick = p.nick; profile.nick = p.nick; remember(); }
      if (Object.keys(ch).length) cb(ch);
    });
  },
  watchAnnounce(cb) { return B ? B.watchAnnounce(cb) : () => {}; },
  // ---- админка (правила Firebase разрешают это только админу) ----
  admin: {
    watchEvents: cb => B.watchEvents(cb),
    clearEvents: () => B.clearEvents(),
    listProfiles: () => B.listProfiles(),
    getProfile: k => B.getProfile(k),
    getRecord: k => B.getRecord(k),
    getBan: k => B.getBan(k),
    giveCoins: (k, n) => B.addCoins(k, n),
    async ban(k, ms, reason) { await B.setBan(k, { until: ms ? Date.now() + ms : 0, reason: reason || '', by: 'Данчик' }); await B.dropPresence(k).catch(() => {}); },
    unban: k => B.setBan(k, null),
    resetRecord: k => B.resetRecord(k),
    async rename(k) { const n = 'Игрок_' + Math.floor(1000 + Math.random() * 9000); await B.saveProfile(k, { nick: n }); await B.renameRecord(k, n).catch(() => {}); return n; },
    announce: (text, sec = 20) => B.announce({ text: String(text).slice(0, 120), sec, until: Date.now() + sec * 1000 }),
  },
});
window.dispatchEvent(new Event('account-loaded'));
