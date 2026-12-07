// Задания дня и значки-достижения Danchik Land.
// Всё хранится в профиле игрока: daily (сегодняшние задания, колесо, тайник), stats (счётчики), badges (значки).
// PROG.hooks задаёт платформа: профиль, сохранение, монеты, время сервера, тосты, звуки, лента событий.
window.PROG = (() => {
  const TAU = Math.PI * 2;
  const hooks = { profile: () => null, save: () => {}, addCoins: async () => {}, now: () => Date.now(), toast: () => {}, sfx: () => {}, event: () => {}, onChange: () => {} };

  const BADGES = [
    { id: 'newbie', name: 'Новосёл', desc: 'Зайди в Danchik Land', g: 'D', col: '#ffd34d' },
    { id: 'b_zhibek', name: 'Пережил Zhibek', desc: 'Пройди 5-й этаж башни', g: '5', col: '#ff6a7a' },
    { id: 'b_albina', name: 'Разбитое сердце', desc: 'Пройди 10-й этаж башни', g: 'heart', col: '#ff8fa8' },
    { id: 'b_tower', name: 'Покоритель башни', desc: 'Пройди все 15 этажей', g: '15', col: '#9be08a', rare: true },
    { id: 'b_nightmare', name: 'Кошмар наяву', desc: 'Пройди башню на «Кошмаре»', g: 'mask', col: '#ff2a3a', rare: true },
    { id: 'b_13', name: 'Тринадцатый', desc: 'Найди тайный 13-й этаж', g: '13', col: '#c4243a', secret: true, rare: true },
    { id: 'b_bet', name: 'Азарт', desc: 'Сыграй у #орешек', g: 'die', col: '#d58bff' },
    { id: 'b_allin', name: 'Ва-банк', desc: 'Выиграй ва-банк у #орешек', g: 'chip', col: '#b04bff', rare: true },
    { id: 'b_lucky', name: 'Везунчик', desc: 'Выиграй у #орешек 3 раза подряд', g: 'star', col: '#ffd34d' },
    { id: 'b_peri', name: 'Любимчик Пери', desc: 'Выбей джекпот на колесе Пери', g: 'wheel', col: '#ffe28a', rare: true },
    { id: 'b_cat', name: 'Котолюб', desc: 'Погладь кота Zhibek 15 раз', g: 'cat', col: '#b9aed0' },
    { id: 'b_eyes', name: 'Я тебя вижу', desc: 'Заметь, кто смотрит из кустов', g: 'eye', col: '#ff3a4a', secret: true },
    { id: 'b_fan', name: 'Фанат Yarrooww?', desc: 'Послушай трек у граффити', g: 'note', col: '#ff5fa8' },
    { id: 'b_eggs', name: 'Следопыт', desc: 'Найди все 7 пасхалок города', g: 'foot', col: '#7fd6ff', rare: true },
    { id: 'b_merch', name: 'Мерч автора', desc: 'Купи футболку Yarrooww?', g: 'tee', col: '#ffb13d', rare: true },
    { id: 'b_quests', name: 'Трудяга', desc: 'Выполни все задания дня', g: 'check', col: '#5fe3a1' },
    { id: 'b_rich', name: 'Богач', desc: 'Накопи 5000 DanCoin', g: 'coin', col: '#ffd85a' },
    { id: 'b_social', name: 'Душа компании', desc: 'Отправь 30 эмоций', g: 'bubble', col: '#8fd3ff' },
    { id: 'b_ny', name: 'С Новым годом!', desc: 'Открой подарок под ёлкой', g: 'tree', col: '#5fe3a1' },
    { id: 'b_sky', name: 'Выше облаков', desc: 'Поднимись на 1000 м в «Небе Пери»', g: 'cloud', col: '#bfe6ff', rare: true },
    { id: 'b_run', name: 'Неуловимый', desc: 'Убеги от Анона на 2000 м', g: 'foot', col: '#ff6a7a', rare: true },
    { id: 'b_arrows', name: 'Сердцеед', desc: 'Набери 1500 очков в «Стрелах Альбины»', g: 'arrow', col: '#ff8fa8', rare: true },
    { id: 'b_rhythm', name: 'Ритм-машина', desc: 'Получи оценку S в «Ритме Yarrooww?»', g: 'note', col: '#ffd34d', rare: true },
    { id: 'b_hide', name: 'Тише мыши', desc: 'Пройди все 3 комнаты в «Прятках с Аноном»', g: 'cassette', col: '#c4243a', rare: true },
  ];
  const BBY = Object.fromEntries(BADGES.map(b => [b.id, b]));

  // задания: lvl 0 — лёгкие, 1 — средние, 2 — трудные
  const QUESTS = [
    { id: 'wheel', npc: 'peri', text: 'Покрути моё колесо удачи', type: 'wheel', goal: 1, reward: 30, lvl: 0 },
    { id: 'emote', npc: 'danchik', text: 'Отправь 5 эмоций в городе', type: 'emote', goal: 5, reward: 30, lvl: 0 },
    { id: 'talk', npc: 'sumash', text: 'Поговори с 4 жителями города', type: 'talk', goal: 4, reward: 40, lvl: 0 },
    { id: 'cat', npc: 'zhibek', text: 'Погладь моего кота 5 раз', type: 'cat', goal: 5, reward: 30, lvl: 0 },
    { id: 'try', npc: 'glori', text: 'Примерь 3 вещи в ларьке', type: 'try', goal: 3, reward: 30, lvl: 0 },
    { id: 'walk', npc: 'danchik', text: 'Погуляй по городу 2 минуты', type: 'walk', goal: 120, reward: 30, lvl: 0, unit: 'с' },
    { id: 'egg', npc: 'danchik', text: 'Найди любую пасхалку', type: 'egg', goal: 1, reward: 50, lvl: 0 },
    { id: 'bm', npc: 'oreshek', text: 'Сыграй со мной 3 раза', type: 'bm', goal: 3, reward: 40, lvl: 0 },
    { id: 'floors', npc: 'mayz2y', text: 'Пройди 5 этажей в башне', type: 'floor', goal: 5, reward: 60, lvl: 1 },
    { id: 'boss5', npc: 'zhibek', text: 'Пройди мой 5-й этаж. Если сможешь', type: 'boss5', goal: 1, reward: 80, lvl: 1 },
    { id: 'bmwin', npc: 'oreshek', text: 'Выиграй у меня хоть раз', type: 'bmwin', goal: 1, reward: 50, lvl: 1 },
    { id: 'boss10', npc: 'albina', text: 'Дойди до меня и пройди 10-й этаж', type: 'boss10', goal: 1, reward: 100, lvl: 2 },
    { id: 'towerwin', npc: 'anon15', text: 'Пройди мою башню целиком', type: 'towerwin', goal: 1, reward: 150, lvl: 2 },
    { id: 'g_sky', npc: 'peri', text: 'Поднимись на 200 м в «Небе Пери»', type: 'g_sky', goal: 200, reward: 60, lvl: 1, max: true },
    { id: 'g_run', npc: 'anon15', text: 'Убеги от меня на 500 м по крышам', type: 'g_run', goal: 500, reward: 60, lvl: 1, max: true },
    { id: 'g_arrows', npc: 'albina', text: 'Набери 300 очков в моих «Стрелах»', type: 'g_arrows', goal: 300, reward: 60, lvl: 1, max: true },
    { id: 'g_rhythm', npc: 'mayz2y', text: 'Обыграй меня в «Ритме Yarrooww?»', type: 'g_rhythm', goal: 1, reward: 70, lvl: 1 },
    { id: 'g_hide', npc: 'danchik', text: 'Пройди 1 комнату в «Прятках с Аноном»', type: 'g_hide', goal: 1, reward: 70, lvl: 1, max: true },
  ];
  const QBY = Object.fromEntries(QUESTS.map(q => [q.id, q]));
  const BONUS = 50;
  const NPC_NAME = { peri: 'Пери', danchik: 'Данчик', sumash: 'Сумаш', zhibek: 'Zhibek', glori: 'Глори!', oreshek: '#орешек', mayz2y: 'Mayz2y', albina: 'Альбина', anon15: 'Анон-15' };

  // день по времени Бишкека (UTC+6), одинаковый для всех игроков
  const dayKey = () => new Date(hooks.now() + 6 * 3600e3).toISOString().slice(0, 10);
  function msToNextDay() { const n = hooks.now() + 6 * 3600e3; return 86400e3 - (n % 86400e3); }
  function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; }
  const GIFT_Q = { id: 'gift', npc: 'danchik', text: 'Открой подарок под ёлкой на площади', type: 'gift', goal: 1, reward: 40, lvl: 0 };
  QBY.gift = GIFT_Q;
  // Новый год: 25 декабря — 10 января (по Бишкеку)
  const nyDay = day => { const md = day.slice(5); return md >= '12-25' || md <= '01-10'; };
  function questsFor(day) {
    const list = questsForBase(day);
    if (nyDay(day) && !list.some(q => q.id === 'gift')) list[0] = GIFT_Q;
    return list;
  }
  function questsForBase(day) {
    const r = rng(hash('dmg-quests-' + day));
    const easy = QUESTS.filter(q => q.lvl === 0), mid = QUESTS.filter(q => q.lvl === 1), hard = QUESTS.filter(q => q.lvl === 2);
    const pick = arr => arr.splice(Math.floor(r() * arr.length), 1)[0];
    const a = pick(easy); let b = pick(easy); if (b.npc === a.npc && easy.length) b = pick(easy);
    const c = r() < 0.35 ? pick(hard) : pick(mid);
    return [a, b, c];
  }

  // ---------- данные в профиле ----------
  const P = () => hooks.profile();
  function daily() {
    const p = P(); if (!p) return null;
    const day = dayKey();
    if (!p.daily || p.daily.day !== day) p.daily = { day, q: {}, got: {}, talked: {}, wheel: false, stash: false, bonus: false, secret13: false };
    for (const k of ['q', 'got', 'talked']) if (!p.daily[k]) p.daily[k] = {};
    return p.daily;
  }
  const stats = () => { const p = P(); if (!p) return {}; if (!p.stats) p.stats = {}; if (!p.stats.eggs) p.stats.eggs = {}; return p.stats; };
  const badges = () => { const p = P(); if (!p) return {}; if (!p.badges) p.badges = {}; return p.badges; };
  let dirty = {}, saveT = 0;
  function saveSoon(...keys) {
    keys.forEach(k => { dirty[k] = true; });
    clearTimeout(saveT); saveT = setTimeout(flush, 1200);
  }
  function flush() {
    clearTimeout(saveT); const p = P(); if (!p) { dirty = {}; return; }
    const patch = {}; Object.keys(dirty).forEach(k => { if (p[k] !== undefined) patch[k] = p[k]; }); dirty = {};
    if (Object.keys(patch).length) hooks.save(patch);
  }

  // ---------- значки ----------
  function badge(id) {
    const p = P(); if (!p || p.admin) return false;
    const b = badges(); if (b[id] || !BBY[id]) return false;
    b[id] = hooks.now(); saveSoon('badges');
    const B = BBY[id];
    hooks.toast('Новый значок: «' + B.name + '»', 3.5); hooks.sfx('win');
    if (B.rare) hooks.event('badge', 'получил значок «' + B.name + '»');
    hooks.onChange();
    return true;
  }
  const hasBadge = id => !!badges()[id];

  // ---------- задания ----------
  function list() {
    const d = daily(); if (!d) return [];
    return questsFor(d.day).map(q => {
      const prog = Math.min(q.goal, q.type === 'talk' ? Object.keys(d.talked).length : d.q[q.id] || 0);
      return { ...q, who: NPC_NAME[q.npc], prog, done: prog >= q.goal, got: !!d.got[q.id] };
    });
  }
  function addQuest(type, n) {
    const d = daily(); if (!d) return;
    let changed = false;
    questsFor(d.day).forEach(q => {
      if (q.type !== type || d.got[q.id]) return;
      const before = q.type === 'talk' ? Object.keys(d.talked).length : d.q[q.id] || 0;
      if (q.type !== 'talk') d.q[q.id] = Math.min(q.goal, q.max ? Math.max(before, n) : before + n);
      const after = q.type === 'talk' ? Object.keys(d.talked).length : d.q[q.id];
      if (after !== before) changed = true;
      if (before < q.goal && after >= q.goal) { hooks.toast('Задание выполнено: ' + q.text + '. Забери награду на доске заданий', 3.8); hooks.sfx('ding'); }
    });
    if (changed) { saveSoon('daily'); hooks.onChange(); }
  }
  async function claim(id) {
    const d = daily(), q = QBY[id]; if (!d || !q || d.got[id]) return 0;
    const item = list().find(x => x.id === id); if (!item || !item.done) return 0;
    d.got[id] = true; saveSoon('daily'); flush();
    await hooks.addCoins(q.reward);
    let total = q.reward;
    const all = list();
    if (!d.bonus && all.every(x => x.got)) { d.bonus = true; saveSoon('daily'); flush(); await hooks.addCoins(BONUS); total += BONUS; badge('b_quests'); }
    hooks.onChange();
    return total;
  }

  // ---------- главный вход: что-то произошло в игре ----------
  // track('floor', {n}) — вошёл на этаж n; 'towerwin' {diff}; 'secret13'; 'bm' {win, allin}; 'wheel' {jackpot};
  // 'cat'; 'egg' {n}; 'emote'; 'talk' {id}; 'try'; 'buy' {id}; 'walk' {sec}; 'coins' {coins}
  function track(type, o = {}) {
    const p = P(); if (!p || p.admin) return;
    const s = stats();
    if (type === 'floor') {
      if (o.n > 1) addQuest('floor', 1);
      if (o.n >= 6) { addQuest('boss5', 1); badge('b_zhibek'); }
      if (o.n >= 11) { addQuest('boss10', 1); badge('b_albina'); }
    } else if (type === 'towerwin') {
      addQuest('towerwin', 1); badge('b_tower'); if (o.diff === 'nightmare') badge('b_nightmare');
    } else if (type === 'secret13') {
      badge('b_13');
    } else if (type === 'bm') {
      s.bmPlays = (s.bmPlays || 0) + 1; s.bmStreak = o.win ? (s.bmStreak || 0) + 1 : 0; if (o.win) s.bmWins = (s.bmWins || 0) + 1;
      saveSoon('stats'); addQuest('bm', 1); badge('b_bet');
      if (o.win) addQuest('bmwin', 1);
      if (o.win && o.allin) badge('b_allin');
      if (s.bmStreak >= 3) badge('b_lucky');
    } else if (type === 'wheel') {
      s.wheel = (s.wheel || 0) + 1; saveSoon('stats'); addQuest('wheel', 1); if (o.jackpot) badge('b_peri');
    } else if (type === 'cat') {
      s.cat = (s.cat || 0) + 1; saveSoon('stats'); addQuest('cat', 1); if (s.cat >= 15) badge('b_cat');
    } else if (type === 'egg') {
      if (!s.eggs['e' + o.n]) { s.eggs['e' + o.n] = 1; saveSoon('stats'); }
      addQuest('egg', 1);
      if (o.n === 2) badge('b_eyes');
      if (o.n === 4) badge('b_fan');
      if (Object.keys(s.eggs).filter(x => /^e[1-7]$/.test(x) && s.eggs[x]).length >= 7) badge('b_eggs');
    } else if (type === 'emote') {
      s.emotes = (s.emotes || 0) + 1; saveSoon('stats'); addQuest('emote', 1); if (s.emotes >= 30) badge('b_social');
    } else if (type === 'talk') {
      const d = daily(); if (d && !d.talked[o.id]) { d.talked[o.id] = 1; addQuest('talk', 1); saveSoon('daily'); }
    } else if (type === 'try') {
      addQuest('try', 1);
    } else if (type === 'buy') {
      if (o.id === 'tee_yarrooww') badge('b_merch');
    } else if (type === 'gift') {
      s.nyGifts = (s.nyGifts || 0) + 1; saveSoon('stats'); addQuest('gift', 1); badge('b_ny');
    } else if (type === 'game') {
      const st = o.stats || {};
      if (o.id === 'sky') { addQuest('g_sky', st.height || 0); if ((st.height || 0) >= 1000) badge('b_sky'); }
      if (o.id === 'run') { addQuest('g_run', st.dist || 0); if ((st.dist || 0) >= 2000) badge('b_run'); }
      if (o.id === 'arrows') { addQuest('g_arrows', o.score || 0); if ((o.score || 0) >= 1500) badge('b_arrows'); }
      if (o.id === 'rhythm') { if (o.win) addQuest('g_rhythm', 1); if (st.grade === 'S') badge('b_rhythm'); }
      if (o.id === 'hide') { addQuest('g_hide', st.rooms || 0); if (o.win) badge('b_hide'); }
    } else if (type === 'walk') {
      addQuest('walk', o.sec || 1);
    }
    if (type === 'coins' || typeof p.coins === 'number') { if ((p.coins || 0) >= 5000) badge('b_rich'); }
  }

  // ---------- значок-медаль (рисунок) ----------
  function glyph(c, g, r, col) {
    c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    const L = (w) => { c.lineWidth = w * r; };
    if (/^\d+$|^D$/.test(g)) { c.font = `${(g.length > 1 ? 0.62 : 0.8) * r}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g, 0.03 * r, 0.06 * r); return; }
    c.beginPath();
    if (g === 'heart') { c.moveTo(0, 0.5 * r); c.bezierCurveTo(-0.75 * r, 0, -0.45 * r, -0.62 * r, 0, -0.22 * r); c.bezierCurveTo(0.45 * r, -0.62 * r, 0.75 * r, 0, 0, 0.5 * r); c.fill(); c.strokeStyle = '#1a1020'; L(0.08); c.beginPath(); c.moveTo(0, -0.22 * r); c.lineTo(-0.1 * r, 0.05 * r); c.lineTo(0.1 * r, 0.2 * r); c.lineTo(0, 0.48 * r); c.stroke(); }
    else if (g === 'mask') { c.ellipse(0, 0, 0.42 * r, 0.55 * r, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1020'; c.beginPath(); c.ellipse(-0.17 * r, -0.08 * r, 0.1 * r, 0.06 * r, 0.3, 0, TAU); c.ellipse(0.17 * r, -0.08 * r, 0.1 * r, 0.06 * r, -0.3, 0, TAU); c.fill(); }
    else if (g === 'die') { c.roundRect(-0.45 * r, -0.45 * r, 0.9 * r, 0.9 * r, 0.16 * r); c.fill(); c.fillStyle = '#1a1020'; [[-0.22, -0.22], [0, 0], [0.22, 0.22], [0.22, -0.22], [-0.22, 0.22]].forEach(([a, b]) => { c.beginPath(); c.arc(a * r, b * r, 0.08 * r, 0, TAU); c.fill(); }); }
    else if (g === 'chip') { c.arc(0, 0, 0.5 * r, 0, TAU); c.fill(); c.fillStyle = '#1a1020'; c.beginPath(); c.arc(0, 0, 0.3 * r, 0, TAU); c.fill(); c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.fillRect(Math.cos(a) * 0.42 * r - 0.05 * r, Math.sin(a) * 0.42 * r - 0.05 * r, 0.1 * r, 0.1 * r); } c.font = `${0.26 * r}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('50', 0, 0.02 * r); }
    else if (g === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.24 * r : 0.55 * r; i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); }
    else if (g === 'wheel') { L(0.08); c.arc(0, 0, 0.48 * r, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * 0.48 * r, Math.sin(a) * 0.48 * r); c.lineTo(-Math.cos(a) * 0.48 * r, -Math.sin(a) * 0.48 * r); c.stroke(); } c.beginPath(); c.moveTo(-0.12 * r, -0.62 * r); c.lineTo(0.12 * r, -0.62 * r); c.lineTo(0, -0.42 * r); c.fill(); }
    else if (g === 'cat') { c.ellipse(0, 0.08 * r, 0.42 * r, 0.36 * r, 0, 0, TAU); c.fill(); [-1, 1].forEach(sg => { c.beginPath(); c.moveTo(sg * 0.15 * r, -0.2 * r); c.lineTo(sg * 0.4 * r, -0.5 * r); c.lineTo(sg * 0.42 * r, -0.08 * r); c.fill(); }); c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(-0.15 * r, 0.04 * r, 0.06 * r, 0.08 * r, 0, 0, TAU); c.ellipse(0.15 * r, 0.04 * r, 0.06 * r, 0.08 * r, 0, 0, TAU); c.fill(); }
    else if (g === 'eye') { c.moveTo(-0.55 * r, 0); c.quadraticCurveTo(0, -0.5 * r, 0.55 * r, 0); c.quadraticCurveTo(0, 0.5 * r, -0.55 * r, 0); c.fill(); c.fillStyle = '#1a1020'; c.beginPath(); c.arc(0, 0, 0.17 * r, 0, TAU); c.fill(); }
    else if (g === 'note') { L(0.09); c.moveTo(-0.1 * r, 0.32 * r); c.lineTo(-0.1 * r, -0.45 * r); c.lineTo(0.35 * r, -0.3 * r); c.stroke(); c.beginPath(); c.ellipse(-0.24 * r, 0.34 * r, 0.16 * r, 0.12 * r, -0.3, 0, TAU); c.fill(); }
    else if (g === 'foot') { [[-0.18, 0.18, -0.3], [0.18, -0.18, 0.2]].forEach(([x, y, a]) => { c.beginPath(); c.ellipse(x * r, y * r, 0.13 * r, 0.22 * r, a, 0, TAU); c.fill(); }); }
    else if (g === 'tee') { c.moveTo(-0.2 * r, -0.42 * r); c.lineTo(-0.52 * r, -0.22 * r); c.lineTo(-0.38 * r, 0.02 * r); c.lineTo(-0.28 * r, -0.04 * r); c.lineTo(-0.28 * r, 0.46 * r); c.lineTo(0.28 * r, 0.46 * r); c.lineTo(0.28 * r, -0.04 * r); c.lineTo(0.38 * r, 0.02 * r); c.lineTo(0.52 * r, -0.22 * r); c.lineTo(0.2 * r, -0.42 * r); c.quadraticCurveTo(0, -0.28 * r, -0.2 * r, -0.42 * r); c.fill(); }
    else if (g === 'check') { L(0.14); c.moveTo(-0.36 * r, 0.02 * r); c.lineTo(-0.1 * r, 0.28 * r); c.lineTo(0.4 * r, -0.28 * r); c.stroke(); }
    else if (g === 'coin') { if (window.CHARS) CHARS.coin(c, r / 30, 0, 0, 0.5 * r, 0); }
    else if (g === 'tree') { [[0.05, 0.5], [-0.15, 0.36], [-0.32, 0.22]].forEach(([y, w]) => { c.beginPath(); c.moveTo(-w * r, (y + 0.22) * r); c.lineTo(w * r, (y + 0.22) * r); c.lineTo(0, (y - 0.3) * r); c.closePath(); c.fill(); }); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(0, -0.58 * r, 0.1 * r, 0, TAU); c.fill(); c.fillStyle = '#6b4630'; c.fillRect(-0.07 * r, 0.27 * r, 0.14 * r, 0.16 * r); }
    else if (g === 'cloud') { [[-0.25, 0.08, 0.26], [0.05, -0.1, 0.32], [0.3, 0.08, 0.24]].forEach(([x, y, rr]) => { c.beginPath(); c.arc(x * r, y * r, rr * r, 0, TAU); c.fill(); }); c.fillRect(-0.45 * r, 0.05 * r, 0.9 * r, 0.25 * r); }
    else if (g === 'arrow') { L(0.09); c.moveTo(-0.45 * r, 0.45 * r); c.lineTo(0.35 * r, -0.35 * r); c.stroke(); c.beginPath(); c.moveTo(0.48 * r, -0.48 * r); c.lineTo(0.12 * r, -0.36 * r); c.lineTo(0.36 * r, -0.12 * r); c.closePath(); c.fill(); }
    else if (g === 'cassette') { c.roundRect(-0.5 * r, -0.32 * r, r, 0.64 * r, 0.08 * r); c.fill(); c.fillStyle = '#1a1020'; c.beginPath(); c.arc(-0.2 * r, -0.04 * r, 0.11 * r, 0, TAU); c.arc(0.2 * r, -0.04 * r, 0.11 * r, 0, TAU); c.fill(); c.fillRect(-0.28 * r, 0.14 * r, 0.56 * r, 0.1 * r); }
    else if (g === 'bubble') { c.roundRect(-0.5 * r, -0.4 * r, r, 0.64 * r, 0.2 * r); c.fill(); c.beginPath(); c.moveTo(-0.2 * r, 0.2 * r); c.lineTo(-0.3 * r, 0.45 * r); c.lineTo(0.02 * r, 0.22 * r); c.fill(); c.fillStyle = '#1a1020'; [-0.22, 0, 0.22].forEach(x => { c.beginPath(); c.arc(x * r, -0.08 * r, 0.06 * r, 0, TAU); c.fill(); }); }
  }
  function drawBadge(c, id, cx, cy, r, locked) {
    const b = BBY[id]; if (!b) return;
    c.save(); c.translate(cx, cy);
    // ленточка
    c.fillStyle = locked ? '#3a3048' : '#c4243a'; c.beginPath(); c.moveTo(-0.45 * r, 0.5 * r); c.lineTo(-0.62 * r, 1.15 * r); c.lineTo(-0.34 * r, 1.02 * r); c.lineTo(-0.18 * r, 1.22 * r); c.lineTo(0, 0.6 * r); c.fill();
    c.fillStyle = locked ? '#2a2236' : '#8a1a2a'; c.beginPath(); c.moveTo(0.45 * r, 0.5 * r); c.lineTo(0.62 * r, 1.15 * r); c.lineTo(0.34 * r, 1.02 * r); c.lineTo(0.18 * r, 1.22 * r); c.lineTo(0, 0.6 * r); c.fill();
    // медаль
    const g = c.createRadialGradient(-0.3 * r, -0.35 * r, 0.1 * r, 0, 0, r);
    if (locked) { g.addColorStop(0, '#4a4058'); g.addColorStop(1, '#241c30'); } else { g.addColorStop(0, '#3a2c52'); g.addColorStop(1, '#160f22'); }
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = g; c.fill();
    c.lineWidth = 0.12 * r; c.strokeStyle = locked ? '#5a5068' : b.col; c.stroke();
    c.lineWidth = 0.04 * r; c.strokeStyle = '#1a1020'; c.beginPath(); c.arc(0, 0, r * 1.06, 0, TAU); c.stroke();
    if (locked) { c.fillStyle = '#6a6078'; c.font = `${0.7 * r}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0.04 * r, 0.06 * r); }
    else glyph(c, b.g, r, b.col);
    c.restore();
  }

  return { hooks, BADGES, BBY, QUESTS, BONUS, NPC_NAME, nyDay, dayKey, msToNextDay, daily, stats, badges, list, claim, track, badge, hasBadge, flush, drawBadge, questsFor };
})();
