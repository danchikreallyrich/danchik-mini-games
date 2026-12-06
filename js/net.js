// Живая админка через Firebase Realtime Database.
// Ничего не хранится: запись игрока удаляется сама, когда он закрывает игру.
import { FIREBASE_CONFIG, ADMIN_EMAIL } from './config.js';

const Net = { enabled: false };
window.Net = Net;

if (FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey) {
  try {
    const V = '10.12.2';
    const [{ initializeApp }, A, D] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`),
    ]);
    const app = initializeApp(FIREBASE_CONFIG);
    const auth = A.getAuth(app);
    const db = D.getDatabase(app);

    let offset = 0;
    D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });

    let me = null, state = null, pend = {}, kicked = false, authP = null;
    const ensureAuth = () => auth.currentUser ? Promise.resolve({ user: auth.currentUser }) : (authP || (authP = A.signInAnonymously(auth)));

    // если связь пропала и вернулась — восстанавливаем свою запись
    D.onValue(D.ref(db, '.info/connected'), async s => {
      if (s.val() === true && me && state && !kicked) {
        try { await D.onDisconnect(me).remove(); await D.update(me, { ...state, updatedAt: D.serverTimestamp() }); } catch (e) { console.warn(e); }
      }
    });

    Object.assign(Net, {
      enabled: true,
      serverNow: () => Date.now() + offset,
      async join(p) {
        try {
          const cred = await ensureAuth();
          const r = D.ref(db, 'players/' + cred.user.uid);
          state = { name: String(p.name).slice(0, 12), gender: p.gender, style: p.style, floor: 0, floorName: 'Лифт', lives: 3, status: 'Зашёл', startedAt: Date.now() + offset };
          Object.assign(state, pend); pend = {};
          await D.onDisconnect(r).remove();
          await D.set(r, { ...state, updatedAt: D.serverTimestamp() });
          me = r;
          D.onValue(r, s => {
            const v = s.val();
            if (v && v.kicked && !kicked) {
              kicked = true; D.onDisconnect(r).cancel(); D.remove(r).catch(() => {});
              window.dispatchEvent(new Event('net-kicked'));
            }
          });
        } catch (e) { console.warn('Не удалось подключиться к админке', e); }
      },
      // Берём себе следующий кусок общей очереди шуток (у всех игроков он разный)
      async reserveJokes(want) {
        await ensureAuth();
        const starts = {};
        const res = await D.runTransaction(D.ref(db, 'jokeCursor'), cur => {
          cur = cur || {};
          for (const [c, n] of Object.entries(want)) { const v = cur[c] || 0; starts[c] = v; cur[c] = v + n; }
          return cur;
        });
        if (!res.committed) throw new Error('jokes: not committed');
        return starts;
      },
      update(fields) {
        if (kicked) return;
        if (!me) { Object.assign(pend, fields); return; }
        Object.assign(state, fields);
        D.update(me, { ...fields, updatedAt: D.serverTimestamp() }).catch(e => console.warn(e));
      },
      // админ
      adminLogin: code => A.signInWithEmailAndPassword(auth, ADMIN_EMAIL, code),
      adminLogout: () => A.signOut(auth),
      watch(cb, err) { return D.onValue(D.ref(db, 'players'), s => cb(s.val()), err); },
      kick(uid) {
        const r = D.ref(db, 'players/' + uid);
        D.update(r, { kicked: true }).catch(() => {});
        setTimeout(() => D.remove(r).catch(() => {}), 4000);
      },
    });
    window.dispatchEvent(new Event('net-ready'));
  } catch (e) {
    console.warn('Firebase не загрузился — игра работает без админки', e);
  }
}
