// Firebase: таблица лидеров и общая очередь шуток Данчика.
// Каждый телефон — один анонимный игрок; в таблице хранится его лучший результат.
import { FIREBASE_CONFIG } from './config.js';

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
    // ?test в адресе — пишем в отдельные тестовые разделы, настоящая таблица не трогается
    const T = /[?&]test\b/.test(location.search) ? '_test' : '';
    const LB = 'leaderboard' + T, RUNS = 'runs' + T, JOKES = 'jokeCursor' + T;

    let authP = null, best = null, bestLoaded = null, profile = null, startP = null;
    const ensureAuth = () => auth.currentUser ? Promise.resolve(auth.currentUser) : (authP || (authP = A.signInAnonymously(auth).then(c => c.user)));
    const loadBest = () => bestLoaded || (bestLoaded = ensureAuth().then(u => D.get(D.ref(db, LB + '/' + u.uid))).then(s => { best = s.val(); return best; }).catch(() => null));

    Object.assign(Net, {
      enabled: true,
      uid: () => auth.currentUser && auth.currentUser.uid,
      // лучший результат этого телефона (для подстановки имени)
      myBest: () => loadBest(),
      // топ игроков, обновляется вживую
      watchLeaderboard(cb, err) {
        const q = D.query(D.ref(db, LB), D.orderByChild('score'), D.limitToLast(50));
        return D.onValue(q, s => {
          const arr = []; s.forEach(ch => { arr.push({ uid: ch.key, ...ch.val() }); });
          arr.sort((a, b) => b.score - a.score);
          cb(arr);
        }, err);
      },
      // начало забега: сервер запоминает время старта (защита от накрутки)
      start(p) {
        profile = { name: String(p.name).slice(0, 12), gender: p.gender, style: p.style };
        startP = (async () => {
          const u = await ensureAuth();
          await D.set(D.ref(db, RUNS + '/' + u.uid), { startedAt: D.serverTimestamp() });
          await loadBest();
        })();
        return startP;
      },
      // дошёл до этажа (16 = прошёл игру); пишем, только если это рекорд
      async progress(floor, timeMs) {
        if (!profile || !startP) return false;
        await startP;
        const u = await ensureAuth(); await loadBest();
        timeMs = Math.max(0, Math.round(timeMs));
        const better = !best || floor > best.floor || (floor === best.floor && timeMs < best.timeMs);
        if (!better) return false;
        const rec = { ...profile, floor, timeMs, score: floor * 100000000 - timeMs, updatedAt: D.serverTimestamp() };
        await D.set(D.ref(db, LB + '/' + u.uid), rec);
        best = { ...rec };
        return true;
      },
      // берём себе следующий кусок общей очереди шуток (у всех игроков он разный)
      async reserveJokes(want) {
        await ensureAuth();
        const starts = {};
        const res = await D.runTransaction(D.ref(db, JOKES), cur => {
          cur = cur || {};
          for (const [c, n] of Object.entries(want)) { const v = cur[c] || 0; starts[c] = v; cur[c] = v + n; }
          return cur;
        });
        if (!res.committed) throw new Error('jokes: not committed');
        return starts;
      },
    });
    ensureAuth().catch(e => console.warn('Анонимный вход не удался', e));
    window.dispatchEvent(new Event('net-ready'));
  } catch (e) {
    console.warn('Firebase не загрузился — игра работает без таблицы лидеров', e);
    window.dispatchEvent(new Event('net-failed'));
  }
} else {
  window.dispatchEvent(new Event('net-failed'));
}
