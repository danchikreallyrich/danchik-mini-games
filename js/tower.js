// «15-й этаж» — горизонтальная версия прямо в рамке Danchik Land.
// 15 этажей (13-го нет — он тайный), мини-боссы Zhibek (5) и Альбина (10), Анон-15 (15).
// TOWER.start({diff, from}) · TOWER.frame(ctx, LW, LH, dt, t) · TOWER.pointer(kind, x, y, type, id) · TOWER.key(e, down)
window.TOWER = (() => {
  const TAU = Math.PI * 2, OUT = '#1a1020', PS = '"Press Start 2P", monospace', RB = 'Rubik, sans-serif', LH = 360;
  const hooks = { profile: () => null, sfx: () => {}, vibrate: () => {}, exit: () => {}, finish: async () => ({}), progress: () => {}, reserveJokes: null, saveCheckpoint: () => {} };
  const rnd = Math.random, rand = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sfx = n => hooks.sfx(n);
  const DIFF = {
    easy: { id: 'easy', name: 'ЛЁГКИЙ', hearts: 5, k: 0.8, mult: 1, d: 0, cp: true },
    normal: { id: 'normal', name: 'НОРМАЛЬНЫЙ', hearts: 3, k: 1, mult: 2, d: 1, cp: true },
    nightmare: { id: 'nightmare', name: 'КОШМАР', hearts: 2, k: 1.25, mult: 3, d: 2, cp: false },
  };
  const TYPES = ['flash', 'freeze', 'runner', 'memory', 'doors', 'dodge', 'shadows'];
  const NAMES = { flash: 'ФОНАРИК', freeze: 'НЕ ДВИГАЙСЯ', runner: 'КОРИДОР', memory: 'ЛИФТ-ПАМЯТЬ', doors: 'ДВЕРИ', dodge: 'ОБВАЛ', shadows: 'ТЕНИ', zhibek: 'ZHIBEK', albina: 'АЛЬБИНА', anon: 'АНОН-15' };
  const BASE = { zhibek: 15, albina: 15, anon: 40 };
  // реплики самих персонажей (шутки Данчика про них — в лифте)
  const SAY = {
    peri: ['Я рядом, {name}! Держи ещё одну жизнь.', 'Не сдавайся! Я тебя прикрою.', 'Ангел-хранитель на месте!', 'Тише-тише, я с тобой.'],
    sumash: ['Подлечила перед боссом. Не благодари!', 'Сердечки на месте. Иди и победи!', 'Выездной медпункт: всё зажило!', 'Ещё царапина — и сразу ко мне.'],
    zhibek: ['Свет? Какой ещё свет?', 'Анон-15 будет доволен.', 'Мои летучие мыши проголодались, {name}.', 'Попробуй найди лампы в темноте!', 'Я уже выключила половину этажа.'],
    anon: ['Пятнадцатый этаж — мой.', 'Ты правда думал{|а}, что выберешься?', 'Я вижу тебя. Всеми пятнадцатью глазами.', 'Данчик тебе не поможет.', 'Ещё никто не уходил отсюда.'],
  };
  const say = who => fmt(pick(SAY[who]));
  let c, LW = 640, T = 0, DT = 0.016, coarse = matchMedia('(pointer: coarse)').matches;

  // ================= шутки Данчика (общая очередь как раньше, иначе — без повторов) =================
  const Jokes = (() => {
    const seeded = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const sh = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const J = window.JOKES || {}, ORDER = {};
    Object.keys(J).forEach((k, i) => { ORDER[k] = sh(J[k], seeded(1515 + i * 97)); });
    const blocks = {}, decks = {}, seen = new Set();
    async function reserve(cats) {
      if (!hooks.reserveJokes) return;
      const want = {}; cats.forEach(k => { if (ORDER[k] && !blocks[k]) want[k] = k === 'boss' ? 6 : 3; });
      try { const st = await hooks.reserveJokes(want); for (const k in want) if (st && st[k] != null) blocks[k] = { s: st[k], n: want[k], used: 0 }; } catch (e) {}
    }
    function next(cat) {
      const list = ORDER[cat] || ORDER.general || ['…'], b = blocks[cat];
      while (b && b.used < b.n) { const j = list[(b.s + b.used++) % list.length]; if (b.used >= b.n) delete blocks[cat]; if (!seen.has(j)) { seen.add(j); return fmt(j); } }
      if (!decks[cat] || !decks[cat].length) { decks[cat] = sh(list.filter(j => !seen.has(j)), rnd); if (!decks[cat].length) decks[cat] = sh(list, rnd); }
      const j = decks[cat].pop(); seen.add(j); return fmt(j);
    }
    return { next, reserve };
  })();
  function fmt(s) {
    const p = hooks.profile(), nm = (p && p.nick) || 'друг', f = p && p.base === 'girl';
    return String(s).replace(/\{name\}/g, nm).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => f ? b : a);
  }

  // ================= состояние забега =================
  const R = { on: false, D: DIFF.normal, plan: [], idx: 0, hearts: 3, hits: 0, deaths: 0, start: 0, coins: 0, pickups: 0, periUsed: false, mode: 'lift', modeT: 0, cp: 0, floor: null, noDmg: true, lift: null, paused: false, result: null, peri: null, sumash: null, dan: null };
  const PL = { x: 100, y: 250, r: 9, inv: 0, shield: 0, walk: 0, moving: false, hop: 0 };
  const IN = { keys: {}, joy: null, mouse: null, hold: false, ptrs: new Set() };
  const FX = { shake: 0, flash: 0, flashCol: '255,40,60', stop: 0, parts: [], texts: [] };

  function makePlan() {
    const tier = n => shuffle(TYPES).slice(0, n);
    const t1 = tier(4), t2 = tier(4), t3 = tier(3);
    const plan = [];
    [1, 2, 3, 4].forEach((n, i) => plan.push({ n, type: t1[i], lvl: 1 + i * 0.12 }));
    plan.push({ n: 5, type: 'zhibek', lvl: 1 });
    [6, 7, 8, 9].forEach((n, i) => plan.push({ n, type: t2[i], lvl: 2 + i * 0.12 }));
    plan.push({ n: 10, type: 'albina', lvl: 2 });
    [11, 12, 14].forEach((n, i) => plan.push({ n, type: t3[i], lvl: 3 + i * 0.15 }));
    plan.push({ n: 15, type: 'anon', lvl: 3 });
    return plan;
  }

  // ================= эффекты =================
  function burst(x, y, o = {}) {
    const n = o.n || 10, cols = o.col || ['#fff'];
    for (let i = 0; i < n; i++) {
      const a = o.dir != null ? o.dir + (rnd() - 0.5) * (o.spread || 1) : rnd() * TAU, v = (o.speed || 120) * (0.4 + rnd() * 0.8);
      FX.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: (o.life || 0.6) * (0.6 + rnd() * 0.6), max: o.life || 0.6, r: (o.size || 3) * (0.6 + rnd() * 0.8), col: pick(cols), shape: o.shape || 'dot', g: o.grav ?? 200, rot: rnd() * 6, vr: (rnd() - 0.5) * 12 });
    }
  }
  function floatText(x, y, txt, col = '#fff') { FX.texts.push({ x, y, txt, col, life: 1.1 }); }
  function updFX(dt) {
    FX.shake = Math.max(0, FX.shake - dt * 30); FX.flash = Math.max(0, FX.flash - dt * 1.8);
    for (let i = FX.parts.length - 1; i >= 0; i--) { const q = FX.parts[i]; q.life -= dt; if (q.life <= 0) { FX.parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.vx *= 0.98; q.rot += q.vr * dt; }
    for (let i = FX.texts.length - 1; i >= 0; i--) { const q = FX.texts[i]; q.life -= dt; q.y -= 30 * dt; if (q.life <= 0) FX.texts.splice(i, 1); }
  }
  function drawFX() {
    for (const q of FX.parts) {
      const a = clamp(q.life / q.max, 0, 1); c.globalAlpha = a;
      if (q.shape === 'spark') { c.strokeStyle = q.col; c.lineWidth = q.r * 0.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.04, q.y - q.vy * 0.04); c.stroke(); }
      else if (q.shape === 'shard' || q.shape === 'confetti') { c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.fillRect(-q.r, -q.r * 0.5, q.r * 2, q.r); c.restore(); }
      else if (q.shape === 'coin') { c.globalAlpha = Math.min(1, a * 2); if (window.CHARS) CHARS.coin(c, 0.5, q.x, q.y, q.r, q.rot); }
      else if (q.shape === 'heart') { heart(q.x, q.y, q.r, q.col); }
      else if (q.shape === 'ink') { c.fillStyle = q.col; c.beginPath(); c.ellipse(q.x, q.y, q.r * 1.3, q.r, q.rot, 0, TAU); c.fill(); }
      else { c.fillStyle = q.col; c.beginPath(); c.arc(q.x, q.y, q.r * (0.5 + a * 0.5), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    for (const q of FX.texts) { c.globalAlpha = clamp(q.life * 2, 0, 1); txt(q.txt, q.x, q.y, `900 14px ${RB}`, q.col, 'center', true); }
    c.globalAlpha = 1;
  }
  function heart(x, y, r, col = '#ff4a6a', stroke = true) {
    c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.9, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
    c.fillStyle = col; c.fill(); if (stroke) { c.lineWidth = Math.max(1, r * 0.22); c.strokeStyle = OUT; c.stroke(); }
  }
  function txt(s, x, y, font, col, align = 'center', outline = false) {
    c.font = font; c.textAlign = align; c.textBaseline = 'middle';
    if (outline) { c.lineWidth = 3; c.strokeStyle = 'rgba(10,5,15,0.85)'; c.lineJoin = 'round'; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function wrap(s, maxW) { const out = []; let cur = ''; String(s).split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function rr(x, y, w, h, r, fill, stroke, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
  // темнота со светлыми кругами (низкое разрешение — мягкие края)
  let darkCv = null;
  function darkness(lights, alpha = 0.94, col = '6,3,10') {
    const w = Math.ceil(LW / 2), h = LH / 2;
    if (!darkCv || darkCv.width !== w) { darkCv = document.createElement('canvas'); darkCv.width = w; darkCv.height = h; }
    const d = darkCv.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(${col},${alpha})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out'; d.scale(0.5, 0.5);
    for (const L of lights) { const g = d.createRadialGradient(L.x, L.y, L.r * 0.35, L.x, L.y, L.r); g.addColorStop(0, `rgba(0,0,0,${L.a ?? 1})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(L.x, L.y, L.r, 0, TAU); d.fill(); }
    c.drawImage(darkCv, 0, 0, LW, LH);
  }

  // ================= игрок, урон, Пери =================
  function drawPlayer(x, y, size = 46, o = {}) {
    const p = hooks.profile(); if (!p || !window.CHARS) return;
    if (PL.inv > 0 && Math.floor(PL.inv * 12) % 2 === 0 && !o.noBlink) return;
    const of = p.outfit || {};
    CHARS.draw(c, p.base, x, y - PL.hop, size, { t: PL.moving ? T * 2.4 : T, hair: p.hair, skin: p.skin, eyes: p.eyes, body: of.body, head: of.head, back: of.back, fx: of.fx, view: o.view });
    if (PL.shield > 0) { c.save(); c.globalAlpha = 0.35 + 0.2 * Math.sin(T * 12); c.strokeStyle = '#ffe28a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - size * 0.55, size * 0.65, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,230,140,0.15)'; c.fill(); c.restore(); }
  }
  function hurt() {
    if (PL.inv > 0 || PL.shield > 0 || R.mode !== 'play') return false;
    R.hearts--; R.hits++; R.noDmg = false; PL.inv = 1.3;
    FX.shake = 9; FX.flash = 0.6; FX.flashCol = '255,40,60'; FX.stop = 0.09; hooks.vibrate(90); sfx('hit');
    burst(PL.x, PL.y - 22, { n: 16, col: ['#ff4a5a', '#ffd0d6', '#fff'], shape: 'spark', speed: 180, life: 0.45, size: 3, grav: 0 });
    burst(PL.x, PL.y - 22, { n: 6, col: ['#ff4a6a'], shape: 'heart', speed: 90, life: 0.8, size: 4, up: 60 });
    floatText(PL.x, PL.y - 60, '−1', '#ff6a7a');
    if (R.hearts <= 0) {
      if (!R.periUsed) { R.periUsed = true; R.hearts = 1; PL.shield = 2.6; R.peri = { t: 0, text: say('peri') }; sfx('ding'); burst(PL.x, PL.y - 30, { n: 30, col: ['#fff3b0', '#ffd34d', '#fff'], shape: 'dot', speed: 160, grav: -40, life: 1 }); }
      else die();
    }
    return true;
  }
  function heal(n = 99) { R.hearts = Math.min(R.D.hearts, R.hearts + n); }

  // ================= ввод =================
  function axis() {
    const P = window.PAD || {};
    let x = (IN.keys.r || P.r ? 1 : 0) - (IN.keys.l || P.l ? 1 : 0), y = (IN.keys.d || P.d ? 1 : 0) - (IN.keys.u || P.u ? 1 : 0);
    const j = IN.joy;
    if (j) { const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy); if (d > 5) { const k = Math.min(1, d / 34); x = dx / d * k; y = dy / d * k; } }
    if (!x && !y && IN.mouse) { const dx = IN.mouse.x - PL.x, dy = IN.mouse.y - (PL.y - 18), d = Math.hypot(dx, dy); if (d > 8) { x = dx / d; y = dy / d; } }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  function moveFree(dt, sp, x0, y0, x1, y1) {
    if (R.floor) R.floor.pad = true;
    const a = axis(); PL.moving = Math.hypot(a.x, a.y) > 0.05;
    PL.x = clamp(PL.x + a.x * sp * dt, x0, x1); PL.y = clamp(PL.y + a.y * sp * dt, y0, y1);
    if (PL.moving) { PL.walk += dt; PL.hop = Math.abs(Math.sin(PL.walk * 13)) * 2; if (rnd() < dt * 8) burst(PL.x, PL.y, { n: 1, col: ['rgba(200,180,150,0.6)'], speed: 20, life: 0.4, size: 2.5, grav: -10 }); } else PL.hop = 0;
  }
  const UI = []; // кнопки на экране (пауза, меню)
  function button(x, y, w, h, label, fn, style = 'plain') {
    const cols = { plain: ['#3a2b52', '#fff'], gold: ['#ffd34d', '#3a1c10'], red: ['#e3263a', '#fff'], green: ['#2fbf7a', '#06311c'] }[style];
    rr(x, y + 3, w, h, 10, OUT); rr(x, y, w, h, 10, cols[0], OUT, 2);
    txt(label, x + w / 2, y + h / 2 + 1, `${Math.min(10, h * 0.32)}px ${PS}`, cols[1]);
    UI.push({ x, y, w, h, fn });
  }

  // ================= этажи =================
  class Floor {
    constructor(lvl, k) { this.lvl = lvl; this.k = k; this.t = 0; this.done = false; this.goal = ''; }
    start() {} update() {} draw() {} tap() { return false; } swipe() {}
    room(col1 = '#2b2236', col2 = '#1c1626', wall = '#3a2f4a') {
      c.fillStyle = col2; c.fillRect(0, 0, LW, LH);
      c.fillStyle = wall; c.fillRect(0, 0, LW, 70);
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < LW; x += 46) c.fillRect(x, 0, 2, 70);
      c.fillStyle = '#1a1424'; c.fillRect(0, 66, LW, 6);
      for (let y = 72, r = 0; y < LH; y += 32, r++) for (let x = (r % 2) * 32 - 32; x < LW; x += 64) { c.fillStyle = col1; c.fillRect(x, y, 32, 32); }
      const g = c.createRadialGradient(LW / 2, LH / 2, 80, LW / 2, LH / 2, LW * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
    }
  }

  // ---------- 1. Фонарик: собери ключи в темноте, не попадись теням ----------
  class Flash extends Floor {
    start() {
      const k = this.k, L = this.lvl;
      this.need = 3 + (L >= 2 ? 1 : 0) + (L >= 3 ? 1 : 0); this.got = 0; this.battery = 1;
      PL.x = 70; PL.y = 300;
      const spot = (minD) => { for (let i = 0; i < 60; i++) { const p = { x: rand(50, LW - 50), y: rand(95, 330) }; if (dist(p.x, p.y, PL.x, PL.y) > minD) return p; } return { x: LW / 2, y: 200 }; };
      this.keys = Array.from({ length: this.need }, () => ({ ...spot(140), ok: false, ph: rnd() * 6 }));
      this.bats = [spot(100), spot(100)].map(p => ({ ...p, ok: false }));
      this.shadows = Array.from({ length: 1 + Math.round(L) }, () => { const p = spot(220); return { ...p, tx: p.x, ty: p.y, sp: (34 + 14 * L) * k, stun: 0 }; });
      this.furn = Array.from({ length: 5 }, () => ({ x: rand(60, LW - 60), y: rand(110, 320), w: rand(30, 60), h: rand(16, 30) }));
    }
    get radius() { return 42 + 62 * this.battery + Math.sin(T * 13) * 2 * (this.battery < 0.3 ? 3 : 1); }
    update(dt) {
      moveFree(dt, 120, 26, 92, LW - 26, 342);
      this.battery = Math.max(0.05, this.battery - dt * 0.028 * (1 + 0.15 * this.lvl) * this.k);
      for (const key of this.keys) if (!key.ok && dist(key.x, key.y, PL.x, PL.y - 10) < 22) { key.ok = true; this.got++; sfx('key'); burst(key.x, key.y, { n: 18, col: ['#ffd34d', '#fff3b0'], shape: 'spark', speed: 150, grav: 0 }); floatText(key.x, key.y - 20, 'КЛЮЧ', '#ffd34d'); }
      for (const b of this.bats) if (!b.ok && dist(b.x, b.y, PL.x, PL.y - 10) < 22) { b.ok = true; this.battery = Math.min(1, this.battery + 0.55); sfx('ding'); burst(b.x, b.y, { n: 14, col: ['#8fe0ff', '#fff'], speed: 120, grav: 0 }); }
      const R0 = this.radius;
      for (const s of this.shadows) {
        s.stun = Math.max(0, s.stun - dt);
        const d = dist(s.x, s.y, PL.x, PL.y - 14);
        if (d < R0 + 60 && !s.stun) { s.tx = PL.x; s.ty = PL.y - 14; } else if (dist(s.x, s.y, s.tx, s.ty) < 10) { s.tx = rand(40, LW - 40); s.ty = rand(100, 330); }
        const sp = s.stun ? 0 : s.sp * (d < R0 + 60 ? 1.25 : 0.6), a = Math.atan2(s.ty - s.y, s.tx - s.x);
        s.x += Math.cos(a) * sp * dt; s.y += Math.sin(a) * sp * dt;
        if (d < 20 && hurt()) { s.stun = 1.2; s.x -= Math.cos(a) * 60; s.y -= Math.sin(a) * 60; burst(s.x, s.y, { n: 10, col: ['#1a0f24', '#3a2050'], shape: 'ink', speed: 90 }); }
      }
      this.goal = `КЛЮЧИ ${this.got}/${this.need}`;
      if (this.got >= this.need) this.done = true;
    }
    draw() {
      this.room('#2a2030', '#211a29', '#33283f');
      for (const f of this.furn) { rr(f.x - f.w / 2, f.y - f.h, f.w, f.h, 4, '#3a2c2a', OUT, 1.5); }
      for (const key of this.keys) if (!key.ok) { c.save(); c.translate(key.x, key.y + Math.sin(T * 3 + key.ph) * 2); c.fillStyle = '#ffd34d'; c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.arc(-5, 0, 5, 0, TAU); c.fill(); c.stroke(); c.fillRect(-1, -1.5, 12, 3); c.strokeRect(-1, -1.5, 12, 3); c.fillRect(7, 1, 2, 4); c.restore(); }
      for (const b of this.bats) if (!b.ok) { rr(b.x - 6, b.y - 10, 12, 18, 3, '#4ac0ff', OUT, 1.5); c.fillStyle = '#fff'; c.fillRect(b.x - 2, b.y - 13, 4, 3); }
      for (const s of this.shadows) { c.fillStyle = 'rgba(20,8,30,0.9)'; c.beginPath(); c.ellipse(s.x, s.y, 16, 20, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s.x, s.y + 16, 20, 6, 0, 0, TAU); c.fill(); }
      drawPlayer(PL.x, PL.y);
      const R0 = this.radius;
      darkness([{ x: PL.x, y: PL.y - 16, r: R0 }], 0.9);
      for (const s of this.shadows) { c.fillStyle = s.stun ? '#8a6aa0' : '#fff'; c.beginPath(); c.ellipse(s.x - 5, s.y - 4, 2.6, 3.4, 0, 0, TAU); c.ellipse(s.x + 5, s.y - 4, 2.6, 3.4, 0, 0, TAU); c.fill(); }
      for (const key of this.keys) if (!key.ok) { c.globalAlpha = 0.25 + 0.2 * Math.sin(T * 4 + key.ph); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(key.x, key.y, 2.5, 0, TAU); c.fill(); c.globalAlpha = 1; }
      // батарейка
      rr(LW - 90, 44, 50, 14, 3, 'rgba(0,0,0,0.5)', '#fff', 1.5); rr(LW - 88, 46, 46 * this.battery, 10, 2, this.battery < 0.3 ? '#ff4a5a' : '#8fe0ff');
    }
  }

  // ---------- 2. Не двигайся: иди, пока Анон-15 не смотрит ----------
  class Freeze extends Floor {
    start() { PL.x = 60; PL.y = 260; this.door = LW - 74; this.state = 'away'; this.st = rand(1.2, 2.4) / this.k; this.grace = 0; }
    next() {
      const L = this.lvl, k = this.k;
      if (this.state === 'away') { this.state = 'twitch'; this.st = Math.max(0.28, (0.75 - 0.13 * L) / k); this.fake = L >= 2 && rnd() < 0.22 + 0.06 * L; sfx('warn'); }
      else if (this.state === 'twitch') { if (this.fake) { this.state = 'away'; this.st = rand(0.6, 1.6) / k; } else { this.state = 'look'; this.st = rand(1.1, 2.0) + 0.2 * L; this.grace = 0.14; sfx('turn'); } }
      else { this.state = 'away'; this.st = rand(1.0, 2.6) / k; }
    }
    update(dt) {
      this.st -= dt; if (this.st <= 0) this.next();
      this.grace = Math.max(0, this.grace - dt);
      const go = IN.hold || IN.keys.r || IN.keys.act;
      PL.moving = go;
      if (go) { PL.x += 96 * dt; PL.walk += dt; PL.hop = Math.abs(Math.sin(PL.walk * 13)) * 2; } else PL.hop = 0;
      if (go && this.state === 'look' && !this.grace) { if (hurt()) { PL.x = Math.max(60, PL.x - 90); burst(PL.x + 30, PL.y - 30, { n: 10, col: ['#ff2a3a'], shape: 'spark', speed: 140, grav: 0 }); } }
      this.goal = `ДО ДВЕРИ ${Math.max(0, Math.round((this.door - PL.x) / (this.door - 60) * 100))}%`;
      if (PL.x >= this.door) this.done = true;
    }
    draw() {
      this.room('#2e2432', '#241c2a', '#3b2e44');
      for (let x = 120; x < LW - 120; x += 150) { rr(x, 22, 40, 48, 3, '#2a2030', OUT, 1.5); c.fillStyle = '#ffd34d'; c.fillRect(x + 32, 46, 3, 3); }
      rr(this.door - 6, 150, 52, 120, 4, '#5a3e2c', OUT, 2); c.fillStyle = '#ffd34d'; c.fillRect(this.door + 36, 214, 4, 4);
      txt('ВЫХОД', this.door + 20, 140, `8px ${PS}`, '#9be08a');
      // смотрящий
      const ax = LW - 150, ay = 250, s = this.state;
      if (s === 'look') { c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = 20; CHARS.draw(c, 'anon15', ax, ay, 120, { t: T }); c.restore(); txt('НЕ ДВИГАЙСЯ!', LW / 2, 100, `12px ${PS}`, '#ff4a5a', 'center', true); }
      else {
        const jit = s === 'twitch' ? Math.sin(T * 60) * 2 : 0;
        c.save(); c.translate(ax + jit, ay);
        c.fillStyle = '#121018'; c.strokeStyle = OUT; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-30, -60, -18, -86); c.quadraticCurveTo(0, -102, 18, -86); c.quadraticCurveTo(30, -60, 26, 0); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(0, -84, 17, 16, 0, 0, TAU); c.fill(); c.stroke();
        c.restore();
        if (s === 'twitch') txt('!', ax, ay - 118, `18px ${PS}`, '#ffd34d', 'center', true);
      }
      drawPlayer(PL.x, PL.y);
      if (this.t < 4) txt(coarse ? 'ДЕРЖИ ПАЛЕЦ — ИДЁШЬ · ОТПУСТИ — СТОИШЬ' : 'ДЕРЖИ ПРОБЕЛ / → — ИДЁШЬ', LW / 2, 330, `8px ${PS}`, '#fff', 'center', true);
    }
  }

  // ---------- 3. Коридор: беги и уворачивайся ----------
  class Runner extends Floor {
    start() { this.lanes = [175, 240, 305]; this.lane = 1; PL.x = 110; PL.y = this.lanes[1]; this.len = 17 + 2.5 * this.lvl; this.obs = []; this.coins = []; this.sp = (230 + 45 * this.lvl) * this.k; this.spawn = 0.8; this.scroll = 0; }
    swipe(dir) { const n = clamp(this.lane + dir, 0, 2); if (n !== this.lane) { this.lane = n; sfx('lane'); } }
    tap(x, y) { if (y < PL.y - 25) this.swipe(-1); else if (y > PL.y + 5) this.swipe(1); return true; }
    update(dt) {
      this.scroll += this.sp * dt; PL.moving = true; PL.walk += dt; PL.hop = Math.abs(Math.sin(PL.walk * 16)) * 3;
      PL.y += (this.lanes[this.lane] - PL.y) * Math.min(1, dt * 16);
      this.spawn -= dt;
      if (this.spawn <= 0 && this.t < this.len - 1.2) {
        this.spawn = rand(0.5, 0.85) / (this.k * (1 + 0.12 * this.lvl));
        const kind = pick(['chair', 'bucket', 'hand', 'hand', this.lvl >= 2 ? 'double' : 'chair']);
        if (kind === 'double') { const free = Math.floor(rnd() * 3); [0, 1, 2].filter(l => l !== free).forEach(l => this.obs.push({ x: LW + 30, lane: l, kind: 'chair' })); }
        else this.obs.push({ x: LW + 30, lane: Math.floor(rnd() * 3), kind });
        if (rnd() < 0.5) this.coins.push({ x: LW + 120, lane: Math.floor(rnd() * 3), ok: false });
      }
      for (const o of this.obs) { o.x -= this.sp * dt; if (!o.hit && o.lane === this.lane && Math.abs(o.x - PL.x) < 20) { o.hit = true; if (hurt()) burst(o.x, this.lanes[o.lane] - 15, { n: 12, col: ['#a87a4a', '#ffd34d'], shape: 'shard', speed: 160 }); } }
      for (const q of this.coins) { q.x -= this.sp * dt; if (!q.ok && q.lane === this.lane && Math.abs(q.x - PL.x) < 18) { q.ok = true; R.pickups++; sfx('blip'); burst(q.x, this.lanes[q.lane] - 18, { n: 6, col: ['#ffd34d'], shape: 'coin', speed: 80, size: 3, up: 60 }); } }
      this.obs = this.obs.filter(o => o.x > -40); this.coins = this.coins.filter(q => q.x > -40 && !q.ok);
      this.goal = `БЕГИ ${Math.max(0, Math.ceil(this.len - this.t))}с`;
      if (this.t >= this.len) this.done = true;
    }
    draw() {
      c.fillStyle = '#231a2a'; c.fillRect(0, 0, LW, LH);
      c.fillStyle = '#3a2d46'; c.fillRect(0, 0, LW, 130);
      const off = this.scroll % 160; for (let x = -off; x < LW + 160; x += 160) { rr(x + 40, 50, 44, 80, 3, '#2a1f36', OUT, 1.5); c.fillStyle = '#ffd34d'; c.fillRect(x + 76, 92, 3, 3); c.fillStyle = 'rgba(255,230,150,0.3)'; c.fillRect(x + 120, 20, 14, 8); }
      c.fillStyle = '#1a1424'; c.fillRect(0, 128, LW, 6);
      this.lanes.forEach((y, i) => { c.fillStyle = i % 2 ? '#2d2238' : '#281f32'; c.fillRect(0, y - 32, LW, 65); });
      c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 2; const off2 = this.scroll % 60; for (let x = -off2; x < LW; x += 60) { c.beginPath(); c.moveTo(x, 140); c.lineTo(x - 30, LH); c.stroke(); }
      const items = [];
      for (const q of this.coins) items.push({ y: this.lanes[q.lane], f: () => CHARS.coin(c, 0.6, q.x, this.lanes[q.lane] - 18 + Math.sin(T * 6 + q.x) * 2, 7, T * 4) });
      for (const o of this.obs) items.push({ y: this.lanes[o.lane] + 1, f: () => obstacle(o.kind, o.x, this.lanes[o.lane]) });
      items.push({ y: PL.y, f: () => drawPlayer(PL.x, PL.y) });
      items.sort((a, b) => a.y - b.y).forEach(i => i.f());
      if (this.t < 3) txt(coarse ? 'СВАЙП ИЛИ ТАП ВЫШЕ/НИЖЕ — СМЕНИТЬ ДОРОЖКУ' : 'W / S — СМЕНИТЬ ДОРОЖКУ', LW / 2, 348, `8px ${PS}`, '#fff', 'center', true);
    }
  }
  function obstacle(kind, x, y) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y, 18, 5, 0, 0, TAU); c.fill();
    if (kind === 'chair') { rr(x - 14, y - 22, 28, 8, 2, '#7a5236', OUT, 1.5); rr(x - 14, y - 42, 6, 22, 2, '#7a5236', OUT, 1.5); c.fillStyle = '#5a3a26'; c.fillRect(x - 12, y - 14, 3, 14); c.fillRect(x + 9, y - 14, 3, 14); }
    else if (kind === 'bucket') { c.beginPath(); c.moveTo(x - 12, y - 26); c.lineTo(x + 12, y - 26); c.lineTo(x + 9, y); c.lineTo(x - 9, y); c.closePath(); c.fillStyle = '#8a9aa8'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = OUT; c.stroke(); c.fillStyle = '#4a90c0'; c.fillRect(x - 10, y - 25, 20, 4); }
    else { const w = Math.sin(T * 10 + x) * 3; c.fillStyle = '#140a1c'; c.beginPath(); c.moveTo(x - 10, y); c.quadraticCurveTo(x - 14 + w, y - 26, x - 6, y - 40); c.lineTo(x - 2, y - 46); c.lineTo(x + 2, y - 38); c.lineTo(x + 7, y - 44); c.lineTo(x + 8, y - 34); c.quadraticCurveTo(x + 14 + w, y - 18, x + 10, y); c.closePath(); c.fill(); c.fillStyle = '#ff2a3a'; c.beginPath(); c.arc(x - 2, y - 24, 1.6, 0, TAU); c.arc(x + 4, y - 24, 1.6, 0, TAU); c.fill(); }
  }

  // ---------- 4. Лифт-память: повтори порядок кнопок ----------
  class Memory extends Floor {
    start() { this.round = 0; this.rounds = 3; this.len = 2 + Math.round(this.lvl); this.newSeq(); this.lit = -1; PL.x = 120; PL.y = 300; }
    newSeq() { this.seq = Array.from({ length: this.len + this.round }, () => Math.floor(rnd() * 9)); this.show(); }
    show() { this.state = 'show'; this.si = -1; this.sT = 0.6; this.inp = 0; }
    btn(i) { const s = 44, cx = LW / 2 + 60, x = cx + ((i % 3) - 1) * (s + 12) - s / 2, y = 110 + Math.floor(i / 3) * (s + 12); return { x, y, s }; }
    tap(x, y) {
      if (this.state !== 'input') return true;
      for (let i = 0; i < 9; i++) { const b = this.btn(i); if (x >= b.x && x <= b.x + b.s && y >= b.y && y <= b.y + b.s) { this.press(i); break; } }
      return true;
    }
    press(i) {
      if (this.state !== 'input') return;
      this.lit = i; this.litT = 0.25; sfx('tick');
      if (this.seq[this.inp] === i) { this.inp++; if (this.inp >= this.seq.length) { this.round++; sfx('ding'); burst(LW / 2 + 60, 170, { n: 20, col: ['#9be08a', '#fff'], speed: 150, grav: 0 }); if (this.round >= this.rounds) this.done = true; else { this.state = 'wait'; this.wT = 0.8; } } }
      else { hurt(); this.state = 'wait'; this.wT = 1.0; this.replay = true; }
    }
    update(dt) {
      this.litT = Math.max(0, (this.litT || 0) - dt); if (!this.litT && this.state === 'input') this.lit = -1;
      if (this.state === 'wait') { this.wT -= dt; if (this.wT <= 0) { if (this.replay) { this.replay = false; this.show(); } else this.newSeq(); } }
      if (this.state === 'show') {
        this.sT -= dt;
        if (this.sT <= 0) { this.si++; if (this.si >= this.seq.length) { this.state = 'input'; this.lit = -1; } else { this.lit = this.seq[this.si]; this.litT = 0; this.sT = Math.max(0.32, (0.62 - 0.07 * this.lvl) / this.k); sfx('tick'); } }
        else if (this.sT < 0.12) this.lit = -1;
      }
      this.goal = `РАУНД ${Math.min(this.round + 1, this.rounds)}/${this.rounds}`;
    }
    draw() {
      c.fillStyle = '#4a4a56'; c.fillRect(0, 0, LW, LH);
      for (let x = 0; x < LW; x += 8) { c.fillStyle = x % 16 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'; c.fillRect(x, 0, 4, LH); }
      const cx = LW / 2 + 60; rr(cx - 100, 70, 200, 260, 16, '#7d7e8a', OUT, 3);
      rr(cx - 60, 80, 120, 22, 4, '#120408', OUT, 2); txt(this.state === 'show' ? 'СМОТРИ' : this.state === 'input' ? 'ПОВТОРИ' : '…', cx, 92, `9px ${PS}`, '#ff4a5a');
      for (let i = 0; i < 9; i++) { const b = this.btn(i), on = this.lit === i; c.save(); if (on) { c.shadowColor = '#ffd34d'; c.shadowBlur = 18; } c.beginPath(); c.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, TAU); c.fillStyle = on ? '#ffd34d' : '#c9cad2'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke(); c.restore(); txt(String(i + 1), b.x + b.s / 2 + 1, b.y + b.s / 2 + 1, `12px ${PS}`, on ? '#3a1c10' : '#2a2230'); }
      txt('Нажимай в том же порядке', cx, 318, `700 11px ${RB}`, '#fff');
      drawPlayer(PL.x, PL.y, 70);
      if (this.t < 3) txt(coarse ? 'ТАПАЙ ПО КНОПКАМ' : 'КЛАВИШИ 1–9 ИЛИ МЫШЬ', LW / 2, 348, `8px ${PS}`, '#fff', 'center', true);
    }
  }

  // ---------- 5. Двери: лови тени, не трогай маску ----------
  class Doors extends Floor {
    start() { this.need = 7 + Math.round(2 * this.lvl); this.got = 0; this.time = 30; this.pop = 0.6; this.d = Array.from({ length: 5 }, () => ({ who: null, t: 0, open: 0 })); PL.x = LW / 2; PL.y = 345; }
    dx(i) { return LW / 2 + (i - 2) * Math.min(118, (LW - 60) / 5); }
    tap(x, y) { for (let i = 0; i < 5; i++) { if (Math.abs(x - this.dx(i)) < 44 && y > 120 && y < 290) { this.hit(i); break; } } return true; }
    hit(i) {
      const d = this.d[i]; if (!d.who) { sfx('click'); return; }
      if (d.who === 'ghost') { this.got++; sfx('eyePop'); burst(this.dx(i), 210, { n: 16, col: ['#b98aff', '#3a2050', '#fff'], shape: 'ink', speed: 140 }); floatText(this.dx(i), 170, '+1', '#d58bff'); }
      else { hurt(); burst(this.dx(i), 200, { n: 14, col: ['#ff2a3a', '#fff'], shape: 'spark', speed: 160, grav: 0 }); }
      d.who = null; d.t = 0;
    }
    update(dt) {
      this.time -= dt; this.pop -= dt;
      if (this.pop <= 0) {
        this.pop = rand(0.35, 0.75) / (this.k * (1 + 0.15 * this.lvl));
        const free = this.d.map((d, i) => i).filter(i => !this.d[i].who); if (free.length) { const i = pick(free); this.d[i].who = rnd() < 0.16 + 0.05 * this.lvl ? 'mask' : 'ghost'; this.d[i].t = (this.d[i].who === 'mask' ? 1.1 : Math.max(0.55, 1.15 - 0.15 * this.lvl)) / this.k; }
      }
      for (const d of this.d) { d.open += ((d.who ? 1 : 0) - d.open) * Math.min(1, dt * 14); if (d.who) { d.t -= dt; if (d.t <= 0) d.who = null; } }
      if (this.time <= 0) { hurt(); this.time = 12; }
      this.goal = `ПОЙМАНО ${this.got}/${this.need} · ${Math.max(0, Math.ceil(this.time))}с`;
      if (this.got >= this.need) this.done = true;
    }
    draw() {
      this.room('#2b2232', '#221a2a', '#41304a');
      for (let i = 0; i < 5; i++) {
        const x = this.dx(i), d = this.d[i];
        rr(x - 40, 120, 80, 170, 6, '#1a1020', OUT, 3);
        c.fillStyle = '#0a0610'; c.fillRect(x - 34, 128, 68, 160);
        c.save(); c.beginPath(); c.rect(x - 34, 128, 68, 160); c.clip();
        if (d.who && d.open > 0.3) { if (d.who === 'ghost') { c.fillStyle = '#2a1840'; c.beginPath(); c.ellipse(x, 215, 22, 30, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - 7, 208, 4, 6, 0, 0, TAU); c.ellipse(x + 7, 208, 4, 6, 0, 0, TAU); c.fill(); } else { c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = 14; CHARS.draw(c, 'anon15', x, 300, 100, { t: T }); c.restore(); } }
        c.restore();
        const w = 68 * (1 - d.open);
        c.fillStyle = '#6a4630'; c.fillRect(x - 34, 128, w, 160); c.strokeStyle = OUT; c.lineWidth = 2; c.strokeRect(x - 34, 128, w, 160);
        if (w > 12) { c.fillStyle = '#ffd34d'; c.fillRect(x - 34 + w - 9, 205, 4, 4); }
        txt(String(i + 1), x, 108, `9px ${PS}`, '#b9aed0');
      }
      if (this.t < 3) txt(coarse ? 'ТАПАЙ ПО ТЕНЯМ · МАСКУ НЕ ТРОГАЙ' : 'КЛИК ИЛИ 1–5 · МАСКУ НЕ ТРОГАЙ', LW / 2, 330, `8px ${PS}`, '#fff', 'center', true);
    }
  }

  // ---------- 6. Обвал: уворачивайся от падающих обломков ----------
  class Dodge extends Floor {
    start() { PL.x = LW / 2; PL.y = 300; this.len = 16 + 3 * this.lvl; this.rocks = []; this.sp = 0.5; }
    update(dt) {
      moveFree(dt, 135, 26, 150, LW - 26, 342);
      this.sp -= dt;
      if (this.sp <= 0 && this.t < this.len - 1) {
        this.sp = rand(0.35, 0.65) / (this.k * (1 + 0.2 * this.lvl));
        const near = rnd() < 0.45, x = near ? PL.x + rand(-40, 40) : rand(40, LW - 40), y = near ? PL.y + rand(-25, 25) : rand(170, 340);
        this.rocks.push({ x: clamp(x, 30, LW - 30), y: clamp(y, 160, 340), r: rand(20, 30) + 4 * this.lvl, warn: Math.max(0.55, 0.95 - 0.12 * this.lvl) / this.k, fall: 0 });
        if (this.lvl >= 2 && rnd() < 0.12) { const y2 = rand(170, 330); this.rocks.push({ beam: true, y: y2, warn: 1.0 / this.k, fall: 0, r: 16 }); }
      }
      for (const q of this.rocks) {
        if (q.warn > 0) { q.warn -= dt; if (q.warn <= 0) { q.fall = 0.35; FX.shake = Math.max(FX.shake, 4); sfx('slam'); const hitP = q.beam ? Math.abs(PL.y - q.y) < q.r + 6 : dist(q.x, q.y, PL.x, PL.y) < q.r + 6; if (hitP) hurt(); if (q.beam) burst(PL.x, q.y, { n: 20, col: ['#8a7a6a', '#c9b49a'], shape: 'shard', speed: 160 }); else { burst(q.x, q.y, { n: 14, col: ['#8a7a6a', '#c9b49a', '#5a4a3a'], shape: 'shard', speed: 170 }); burst(q.x, q.y, { n: 8, col: ['rgba(200,180,150,0.6)'], speed: 70, size: 6, grav: -20, life: 0.8 }); } } }
        else q.fall -= dt;
      }
      this.rocks = this.rocks.filter(q => q.warn > 0 || q.fall > 0);
      this.goal = `ПРОДЕРЖИСЬ ${Math.max(0, Math.ceil(this.len - this.t))}с`;
      if (this.t >= this.len) this.done = true;
    }
    draw() {
      this.room('#3a3036', '#2e262c', '#4a3c40');
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const x = (i * 137) % LW; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 20, 30); c.lineTo(x + 8, 60); c.stroke(); }
      for (const q of this.rocks) {
        if (q.warn > 0) { const a = 0.35 + 0.4 * Math.sin(T * 20); c.fillStyle = `rgba(255,40,60,${a * 0.4})`; c.strokeStyle = `rgba(255,60,80,${a})`; c.lineWidth = 2; if (q.beam) { c.fillRect(0, q.y - q.r, LW, q.r * 2); } else { c.beginPath(); c.ellipse(q.x, q.y, q.r, q.r * 0.5, 0, 0, TAU); c.fill(); c.stroke(); } }
        if (q.warn > 0 && q.warn < 0.4 && !q.beam) { const k = q.warn / 0.4; rr(q.x - q.r * 0.7, q.y - 30 - k * 300 - q.r, q.r * 1.4, q.r * 1.2, 6, '#6a5a50', OUT, 2); }
        if (q.fall > 0 && !q.beam) { rr(q.x - q.r * 0.7, q.y - q.r * 0.9, q.r * 1.4, q.r * 0.9, 6, '#6a5a50', OUT, 2); }
        if (q.fall > 0 && q.beam) { rr(0, q.y - 10, LW, 14, 3, '#7a5236', OUT, 2); }
      }
      drawPlayer(PL.x, PL.y);
    }
  }

  // ---------- 7. Тени: продержись, свет отгоняет теней ----------
  class Shadows extends Floor {
    start() { PL.x = LW / 2; PL.y = 250; this.len = 16 + 3 * this.lvl; this.sh = []; this.orbs = []; this.sp = 1.2; this.ob = 2.5; }
    update(dt) {
      moveFree(dt, 125, 26, 95, LW - 26, 342);
      this.sp -= dt; this.ob -= dt;
      if (this.sp <= 0 && this.t < this.len - 1) { this.sp = rand(0.9, 1.5) / (this.k * (1 + 0.2 * this.lvl)); const side = Math.floor(rnd() * 4); const p = side === 0 ? { x: -20, y: rand(100, 340) } : side === 1 ? { x: LW + 20, y: rand(100, 340) } : side === 2 ? { x: rand(20, LW - 20), y: 80 } : { x: rand(20, LW - 20), y: LH + 20 }; this.sh.push({ ...p, sp: (48 + 12 * this.lvl) * this.k * rand(0.85, 1.15), stun: 0 }); }
      if (this.ob <= 0 && this.orbs.length < 2) { this.ob = 4; this.orbs.push({ x: rand(60, LW - 60), y: rand(120, 320) }); }
      for (const o of this.orbs) if (!o.ok && dist(o.x, o.y, PL.x, PL.y - 12) < 22) { o.ok = true; sfx('ding'); FX.flash = 0.4; FX.flashCol = '255,240,180'; burst(PL.x, PL.y - 15, { n: 30, col: ['#fff3b0', '#fff'], speed: 220, grav: 0, life: 0.6 }); for (const s of this.sh) if (dist(s.x, s.y, PL.x, PL.y) < 150) { s.dead = true; burst(s.x, s.y, { n: 12, col: ['#1a0f24', '#3a2050'], shape: 'ink', speed: 110 }); } }
      this.orbs = this.orbs.filter(o => !o.ok);
      for (const s of this.sh) { s.stun = Math.max(0, s.stun - dt); if (s.stun) continue; const a = Math.atan2(PL.y - 14 - s.y, PL.x - s.x); s.x += Math.cos(a) * s.sp * dt; s.y += Math.sin(a) * s.sp * dt; if (dist(s.x, s.y, PL.x, PL.y - 14) < 18) { s.dead = true; hurt(); burst(s.x, s.y, { n: 12, col: ['#1a0f24', '#3a2050'], shape: 'ink', speed: 110 }); } }
      for (let i = 0; i < this.sh.length; i++) for (let j = i + 1; j < this.sh.length; j++) { const a = this.sh[i], b = this.sh[j], d = dist(a.x, a.y, b.x, b.y); if (d < 26 && d > 0) { const p = (26 - d) / 2, nx = (a.x - b.x) / d, ny = (a.y - b.y) / d; a.x += nx * p; a.y += ny * p; b.x -= nx * p; b.y -= ny * p; } }
      this.sh = this.sh.filter(s => !s.dead);
      this.goal = `ПРОДЕРЖИСЬ ${Math.max(0, Math.ceil(this.len - this.t))}с`;
      if (this.t >= this.len) { this.done = true; this.sh.forEach(s => burst(s.x, s.y, { n: 8, col: ['#1a0f24'], shape: 'ink', speed: 90 })); }
    }
    draw() {
      this.room('#262030', '#1e1828', '#30283c');
      for (const o of this.orbs) { c.save(); c.shadowColor = '#fff3b0'; c.shadowBlur = 20; c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(o.x, o.y + Math.sin(T * 4) * 3, 8, 0, TAU); c.fill(); c.restore(); }
      for (const s of this.sh) { c.fillStyle = 'rgba(16,6,24,0.92)'; c.beginPath(); c.ellipse(s.x, s.y, 15, 19, 0, 0, TAU); c.fill(); }
      drawPlayer(PL.x, PL.y);
      darkness([{ x: PL.x, y: PL.y - 16, r: 120 }, ...this.orbs.map(o => ({ x: o.x, y: o.y, r: 50, a: 0.8 }))], 0.8);
      for (const s of this.sh) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s.x - 5, s.y - 4, 2.5, 3.2, 0, 0, TAU); c.ellipse(s.x + 5, s.y - 4, 2.5, 3.2, 0, 0, TAU); c.fill(); }
    }
  }

  // ---------- 5 этаж: Zhibek — зажги 4 лампы одновременно ----------
  class Zhibek extends Floor {
    start() {
      PL.x = LW / 2; PL.y = 300; this.hp = 4; this.atk = 1.6; this.off = 6;
      this.lamps = [[0.14, 150], [0.86, 150], [0.14, 315], [0.86, 315]].map(([fx, y]) => ({ x: LW * fx, y, lit: false, p: 0 }));
      this.bats = []; this.traps = []; this.zx = LW / 2; this.say = say('zhibek'); this.sayT = 3.5; this.dead = 0;
    }
    update(dt) {
      if (this.dead) { this.dead += dt; if (this.dead > 1.6) this.done = true; return; }
      moveFree(dt, 130, 26, 110, LW - 26, 342);
      this.zx = LW / 2 + Math.sin(this.t * 0.7) * (LW / 2 - 120);
      const zy = 96 + Math.sin(this.t * 1.7) * 6;
      for (const L of this.lamps) {
        if (L.lit) continue;
        if (dist(L.x, L.y, PL.x, PL.y) < 30) { L.p += dt / 0.9; if (L.p >= 1) { L.lit = true; L.p = 0; sfx('ding'); burst(L.x, L.y - 40, { n: 18, col: ['#fff3b0', '#ffd34d'], speed: 140, grav: 0 }); } } else L.p = Math.max(0, L.p - dt);
      }
      const lit = this.lamps.filter(l => l.lit).length;
      this.atk -= dt; this.off -= dt; this.sayT -= dt;
      if (this.atk <= 0) {
        this.atk = rand(1.5, 2.2) / this.k;
        if (rnd() < 0.5) { const n = 3 + Math.round(this.k); for (let i = 0; i < n; i++) this.bats.push({ x: this.zx, y: zy + 20, a: Math.atan2(PL.y - 20 - zy, PL.x - this.zx) + (i - (n - 1) / 2) * 0.28, sp: 120 * this.k, life: 4 }); sfx('whoosh'); }
        else { const n = 3 + Math.round(this.k * 1.5); for (let i = 0; i < n; i++) this.traps.push({ x: i === 0 ? PL.x : rand(40, LW - 40), y: i === 0 ? PL.y : rand(130, 340), t: 1.0 / this.k, spike: 0 }); sfx('warn'); }
      }
      if (this.sayT < -4) { this.say = say('zhibek'); this.sayT = 2.6; }
      if (this.off <= 0 && lit > 0) { this.off = rand(6, 8) / this.k; const on = this.lamps.filter(l => l.lit); const L = pick(on); L.lit = false; burst(L.x, L.y - 40, { n: 10, col: ['#3a3646', '#6a6080'], speed: 60, grav: -40, size: 5, life: 1 }); this.say = 'Ой, а кто выключил свет? Я, конечно.'; this.sayT = 2.5; sfx('hiss'); }
      for (const b of this.bats) { const ta = Math.atan2(PL.y - 20 - b.y, PL.x - b.x); b.a += clamp(((ta - b.a + 3 * Math.PI) % TAU) - Math.PI, -1, 1) * dt * 0.8; b.x += Math.cos(b.a) * b.sp * dt; b.y += Math.sin(b.a) * b.sp * dt; b.life -= dt; if (dist(b.x, b.y, PL.x, PL.y - 18) < 14) { b.life = 0; hurt(); } }
      this.bats = this.bats.filter(b => b.life > 0);
      for (const q of this.traps) { if (q.t > 0) { q.t -= dt; if (q.t <= 0) { q.spike = 0.55; sfx('clunk'); if (dist(q.x, q.y, PL.x, PL.y) < 26) hurt(); } } else q.spike -= dt; }
      this.traps = this.traps.filter(q => q.t > 0 || q.spike > 0);
      this.goal = `ЛАМПЫ ${lit}/4`;
      if (lit === 4) { this.dead = 0.01; sfx('roar'); FX.flash = 0.8; FX.flashCol = '255,245,200'; this.say = 'А-а-а! Свет! Мои глаза!'; this.sayT = 2; this.bats = []; this.traps = []; burst(this.zx, 100, { n: 40, col: ['#1a1022', '#ff2a3a', '#fff'], shape: 'ink', speed: 200 }); }
    }
    draw() {
      this.room('#251c2c', '#1d1624', '#2e2238');
      for (const q of this.traps) { if (q.t > 0) { c.strokeStyle = `rgba(255,60,90,${0.5 + 0.4 * Math.sin(T * 20)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 24, 11, 0, 0, TAU); c.stroke(); } else { c.fillStyle = '#c9cad2'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(q.x + i * 9 - 4, q.y + 4); c.lineTo(q.x + i * 9, q.y - 16); c.lineTo(q.x + i * 9 + 4, q.y + 4); c.fill(); } } }
      for (const L of this.lamps) { rr(L.x - 4, L.y - 46, 8, 46, 2, '#2e2a3a', OUT, 1.5); rr(L.x - 12, L.y - 62, 24, 18, 5, L.lit ? '#fff3b0' : '#4a4458', OUT, 2); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 2; c.beginPath(); c.ellipse(L.x, L.y, 28, 12, 0, 0, TAU); c.stroke(); if (L.p > 0) { c.strokeStyle = '#ffd34d'; c.lineWidth = 4; c.beginPath(); c.arc(L.x, L.y - 52, 18, -Math.PI / 2, -Math.PI / 2 + TAU * L.p); c.stroke(); } }
      const zy = 96 + Math.sin(this.t * 1.7) * 6;
      if (this.dead) { c.save(); c.globalAlpha = Math.max(0, 1 - this.dead / 1.4); CHARS.draw(c, 'zhibek', this.zx + Math.sin(T * 50) * 3, zy + 60 + this.dead * 40, 90, { t: T }); c.restore(); }
      else CHARS.draw(c, 'zhibek', this.zx, zy + 60, 90, { t: T });
      for (const b of this.bats) { c.save(); c.translate(b.x, b.y); const f = Math.sin(T * 30) * 4; c.fillStyle = '#1a1022'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -6 - f, -14, -2); c.quadraticCurveTo(-8, 0, -4, 4); c.lineTo(4, 4); c.quadraticCurveTo(8, 0, 14, -2); c.quadraticCurveTo(8, -6 - f, 0, 0); c.fill(); c.fillStyle = '#ff2a3a'; c.fillRect(-2.5, 0, 1.6, 1.6); c.fillRect(1, 0, 1.6, 1.6); c.restore(); }
      drawPlayer(PL.x, PL.y);
      const lit = this.lamps.filter(l => l.lit).length;
      darkness([{ x: PL.x, y: PL.y - 16, r: 110 }, ...this.lamps.filter(l => l.lit).map(l => ({ x: l.x, y: l.y - 40, r: 160 })), { x: this.zx, y: zy, r: 80, a: 0.6 }], 0.74 - lit * 0.12);
      for (const L of this.lamps) {
        c.save(); c.globalAlpha = L.lit ? 1 : 0.55 + 0.35 * Math.sin(T * 4 + L.x);
        c.strokeStyle = L.lit ? '#ffd34d' : '#d8cfe8'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(L.x, L.y, 28, 12, 0, 0, TAU); c.stroke(); c.setLineDash([]);
        if (!L.lit) { rr(L.x - 12, L.y - 62, 24, 18, 5, '#4a4458', '#d8cfe8', 1.5); txt('!', L.x, L.y - 53, `8px ${PS}`, '#ffd34d'); }
        if (L.p > 0) { c.strokeStyle = '#ffd34d'; c.lineWidth = 4; c.beginPath(); c.arc(L.x, L.y - 52, 18, -Math.PI / 2, -Math.PI / 2 + TAU * L.p); c.stroke(); }
        c.restore();
      }
      for (const b of this.bats) { c.fillStyle = '#ff2a3a'; c.beginPath(); c.arc(b.x - 2, b.y + 1, 1.6, 0, TAU); c.arc(b.x + 2, b.y + 1, 1.6, 0, TAU); c.fill(); }
      for (const q of this.traps) if (q.t > 0) { c.strokeStyle = `rgba(255,60,90,${0.6 + 0.4 * Math.sin(T * 20)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 24, 11, 0, 0, TAU); c.stroke(); }
      if (this.sayT > 0) speech(this.zx, zy - 10, this.say, '#ff6a7a');
    }
  }

  // ---------- 10 этаж: Альбина — уворачивайся от стрел, собирай целые сердца ----------
  class Albina extends Floor {
    start() { PL.x = 120; PL.y = 240; this.max = { easy: 5, normal: 6, nightmare: 7 }[R.D.id]; this.hp = this.max; this.arrows = []; this.hearts = []; this.flying = []; this.atk = 1.4; this.hs = 2; this.ay = 200; this.say = fmt(Jokes.next('albina_says')); this.sayT = 3.5; this.dead = 0; this.pat = 0; this.blink = 0; }
    update(dt) {
      if (this.dead) { this.dead += dt; if (this.dead > 1.6) this.done = true; return; }
      moveFree(dt, 130, 26, 100, LW * 0.66, 342);
      this.ay = 210 + Math.sin(this.t * 0.9) * 70; const ax = LW - 100;
      this.atk -= dt; this.hs -= dt; this.sayT -= dt; this.blink = Math.max(0, this.blink - dt);
      const ph = this.hp <= this.max / 2;
      if (this.atk <= 0) {
        this.atk = (ph ? 0.95 : 1.25) / this.k; this.pat++;
        const base = Math.atan2(PL.y - 20 - this.ay, PL.x - ax), shoot = (a, sp = 250) => this.arrows.push({ x: ax - 20, y: this.ay - 30, a, sp: sp * this.k });
        if (this.pat % 3 === 0) [-0.22, 0, 0.22].forEach(d => shoot(base + d));
        else if (ph && this.pat % 4 === 1) for (let i = 0; i < 9; i++) shoot(Math.PI * 0.6 + i * (Math.PI * 0.8 / 8), 180);
        else shoot(base, 290);
        sfx('shoot');
      }
      if (this.hs <= 0 && this.hearts.length < 2) { this.hs = rand(2.6, 3.6); this.hearts.push({ x: rand(50, LW * 0.6), y: rand(120, 330), t: 0 }); }
      for (const h of this.hearts) { h.t += dt; if (dist(h.x, h.y, PL.x, PL.y - 14) < 22) { h.ok = true; sfx('ding'); this.flying.push({ x: h.x, y: h.y, t: 0 }); } }
      this.hearts = this.hearts.filter(h => !h.ok);
      for (const f of this.flying) { f.t += dt; const a = Math.atan2(this.ay - 30 - f.y, ax - f.x); f.x += Math.cos(a) * 420 * dt; f.y += Math.sin(a) * 420 * dt; if (dist(f.x, f.y, ax, this.ay - 30) < 24) { f.hit = true; this.hp--; this.blink = 0.3; sfx('eyePop'); FX.shake = 5; burst(ax, this.ay - 30, { n: 18, col: ['#ff6a8a', '#fff'], shape: 'heart', speed: 150, size: 4 }); this.say = this.hp > 0 ? pick(['Это… было больно.', 'Сердце? Серьёзно?', 'Данчик тебя научил?']) : 'Ладно… Проходи.'; this.sayT = 1.8; } }
      this.flying = this.flying.filter(f => !f.hit);
      for (const q of this.arrows) { q.x += Math.cos(q.a) * q.sp * dt; q.y += Math.sin(q.a) * q.sp * dt; if (!q.hit && dist(q.x, q.y, PL.x, PL.y - 18) < 13) { q.hit = true; hurt(); burst(q.x, q.y, { n: 8, col: ['#d4183a'], shape: 'heart', speed: 80, size: 3 }); } }
      this.arrows = this.arrows.filter(q => !q.hit && q.x > -30 && q.x < LW + 30 && q.y > -30 && q.y < LH + 30);
      this.goal = `СЕРДЦА ${this.max - this.hp}/${this.max}`;
      if (this.hp <= 0) { this.dead = 0.01; this.arrows = []; sfx('win'); burst(ax, this.ay - 30, { n: 40, col: ['#ff6a8a', '#d4183a', '#fff'], shape: 'heart', speed: 220, size: 4 }); }
    }
    draw() {
      this.room('#2c1c26', '#22161e', '#3a2230');
      for (const h of this.hearts) { c.save(); c.shadowColor = '#ff8fb3'; c.shadowBlur = 14; heart(h.x, h.y + Math.sin(T * 4 + h.x) * 3, 9, '#ff6a8a'); c.restore(); }
      const ax = LW - 100;
      c.save(); if (this.blink) c.globalAlpha = 0.5 + 0.5 * Math.sin(T * 60); if (this.dead) c.globalAlpha = Math.max(0, 1 - this.dead / 1.4);
      CHARS.draw(c, 'albina', ax, this.ay + 20, 100, { t: T }); c.restore();
      for (const q of this.arrows) { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(-16, 0); c.lineTo(6, 0); c.stroke(); c.strokeStyle = '#cfcdd8'; c.lineWidth = 1.4; c.stroke(); heart(9, 0, 5, '#d4183a'); c.restore(); }
      for (const f of this.flying) heart(f.x, f.y, 8, '#ff6a8a');
      drawPlayer(PL.x, PL.y);
      // полоса жизни
      rr(LW - 180, 80, 150, 10, 5, 'rgba(0,0,0,0.5)', '#fff', 1.5); rr(LW - 179, 81, 148 * this.hp / this.max, 8, 4, '#ff6a8a');
      if (this.sayT > 0) speech(ax, this.ay - 60, this.say, '#ff8fa8');
    }
  }

  // ---------- 15 этаж: Анон-15 — три фазы, на третьей маска трескается ----------
  class Anon extends Floor {
    start() {
      PL.x = 110; PL.y = 230; this.max = { easy: 12, normal: 15, nightmare: 18 }[R.D.id]; this.hp = this.max; this.phase = 1;
      this.shots = []; this.orbs = []; this.lanes = []; this.lasers = []; this.fire = 0; this.atk = 2; this.by = 200; this.hitT = 0; this.dead = 0; this.crack = 0; this.intro = 1.4;
      sfx('roar'); FX.shake = 10; this.say = say('anon'); this.sayT = 3.5;
    }
    update(dt) {
      if (this.dead) { this.dead += dt; if (this.dead < 2) { FX.shake = 6; if (rnd() < 0.5) burst(LW - 130 + rand(-50, 50), this.by - 60 + rand(-60, 60), { n: 4, col: ['#120a1a', '#3a0b16', '#ff2a3a'], shape: 'ink', speed: 140 }); } if (this.dead > 2.4) this.done = true; return; }
      moveFree(dt, 140, 26, 90, LW * 0.6, 342);
      this.intro = Math.max(0, this.intro - dt); this.sayT -= dt; this.hitT = Math.max(0, this.hitT - dt);
      const bx = LW - 130; this.by = 205 + Math.sin(this.t * (0.8 + 0.25 * this.phase)) * 60;
      // автоматический огонь вправо
      this.fire -= dt; if (this.fire <= 0 && !this.intro) { this.fire = 0.26; this.shots.push({ x: PL.x + 16, y: PL.y - 26 }); sfx('shoot'); }
      for (const s of this.shots) { s.x += 430 * dt; if (!s.hit && Math.abs(s.x - bx) < 46 && Math.abs(s.y - (this.by - 70)) < 70) { s.hit = true; this.hp--; this.hitT = 0.12; burst(s.x, s.y, { n: 6, col: ['#fff3b0', '#ff2a3a'], shape: 'spark', speed: 140, grav: 0 }); sfx('tick'); this.check(); } }
      this.shots = this.shots.filter(s => !s.hit && s.x < LW + 20);
      // атаки
      this.atk -= dt;
      if (this.atk <= 0 && !this.intro) {
        const k = this.k * (1 + 0.18 * (this.phase - 1)); this.atk = rand(1.3, 1.9) / k;
        const opts = ['orbs', 'claws', ...(this.phase >= 2 ? ['laser', 'orbs'] : []), ...(this.phase >= 3 ? ['homing', 'claws'] : [])], a = pick(opts);
        if (a === 'orbs') { const n = 5 + 2 * this.phase; for (let i = 0; i < n; i++) { const ang = Math.PI + (i - (n - 1) / 2) * 0.16; this.orbs.push({ x: bx - 40, y: this.by - 70, vx: Math.cos(ang) * 170 * k, vy: Math.sin(ang) * 170 * k, r: 7, life: 5 }); } sfx('charge'); }
        if (a === 'claws') { const rows = [120, 190, 260, 325], skip = Math.floor(rnd() * 4); rows.forEach((y, i) => { if (i !== skip && (i + 1) % 2 === (Math.floor(rnd() * 2))) this.lanes.push({ y, warn: 0.85 / k, x: LW + 40 }); }); if (!this.lanes.length) this.lanes.push({ y: rows[(skip + 2) % 4], warn: 0.85 / k, x: LW + 40 }); sfx('warn'); }
        if (a === 'laser') { this.lasers.push({ y: PL.y - 20, warn: 0.75 / k, on: 0 }); sfx('charge'); }
        if (a === 'homing') { for (let i = 0; i < 3; i++) this.orbs.push({ x: bx - 30, y: this.by - 70 + (i - 1) * 40, vx: -60, vy: 0, r: 9, life: 4, homing: true }); }
      }
      for (const o of this.orbs) { if (o.homing) { const a = Math.atan2(PL.y - 20 - o.y, PL.x - o.x); o.vx += Math.cos(a) * 160 * dt; o.vy += Math.sin(a) * 160 * dt; const sp = Math.hypot(o.vx, o.vy), mx = 150 * this.k; if (sp > mx) { o.vx *= mx / sp; o.vy *= mx / sp; } } o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt; if (dist(o.x, o.y, PL.x, PL.y - 18) < o.r + 8) { o.life = 0; hurt(); } }
      this.orbs = this.orbs.filter(o => o.life > 0 && o.x > -20 && o.y > 40 && o.y < LH + 20);
      for (const L of this.lanes) { if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) sfx('whoosh'); } else { L.x -= 900 * dt; if (!L.hit && Math.abs(PL.y - L.y) < 30 && L.x < PL.x + 20 && L.x > PL.x - 60) { L.hit = true; hurt(); } } }
      this.lanes = this.lanes.filter(L => L.x > -120);
      for (const L of this.lasers) { if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { L.on = 0.5; sfx('laser'); FX.shake = 6; } } else { L.on -= dt; if (L.on > 0 && Math.abs(PL.y - 20 - L.y) < 16) hurt(); } }
      this.lasers = this.lasers.filter(L => L.warn > 0 || L.on > 0);
      this.goal = `АНОН-15 · ${Math.max(0, this.hp)}`;
    }
    check() {
      const f = this.hp / this.max;
      if (this.phase === 1 && f <= 2 / 3) { this.phase = 2; sfx('roar'); FX.shake = 12; this.say = say('anon'); this.sayT = 2.5; }
      if (this.phase === 2 && f <= 1 / 3) { this.phase = 3; this.crack = 1; sfx('scare'); FX.shake = 16; FX.flash = 0.8; FX.flashCol = '255,20,40'; this.say = 'Маска треснула. Теперь ты увидишь меня настоящего.'; this.sayT = 3; burst(LW - 130, this.by - 90, { n: 30, col: ['#efe6d6', '#c9c0b0'], shape: 'shard', speed: 200 }); }
      if (this.hp <= 0) { this.dead = 0.01; this.orbs = []; this.lanes = []; this.lasers = []; sfx('roar'); FX.flash = 1; FX.flashCol = '255,255,255'; }
    }
    draw() {
      c.fillStyle = '#12060c'; c.fillRect(0, 0, LW, LH);
      const g = c.createRadialGradient(LW - 130, 160, 20, LW - 130, 160, 360); g.addColorStop(0, this.phase === 3 ? 'rgba(200,10,40,0.45)' : 'rgba(120,10,40,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
      c.fillStyle = '#1c0a14'; for (let y = 80; y < LH; y += 36) c.fillRect(0, y, LW, 1);
      for (const L of this.lanes) { if (L.warn > 0) { c.fillStyle = `rgba(255,30,60,${0.15 + 0.15 * Math.sin(T * 25)})`; c.fillRect(0, L.y - 30, LW, 60); } else { c.save(); c.translate(L.x, L.y); c.fillStyle = '#0c0712'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, -24 + i * 14); c.quadraticCurveTo(-60, -30 + i * 14, -110, -20 + i * 16); c.lineTo(-40, -16 + i * 14); c.closePath(); c.fill(); } c.restore(); } }
      for (const L of this.lasers) { if (L.warn > 0) { c.strokeStyle = `rgba(255,40,60,${0.4 + 0.4 * Math.sin(T * 30)})`; c.lineWidth = 1.5; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, L.y); c.lineTo(LW - 160, L.y); c.stroke(); c.setLineDash([]); } else { c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = 20; c.fillStyle = '#ff2a3a'; c.fillRect(0, L.y - 10, LW - 150, 20); c.fillStyle = '#fff'; c.fillRect(0, L.y - 3, LW - 150, 6); c.restore(); } }
      const bx = LW - 130, size = this.phase === 3 ? 240 : 220;
      c.save();
      if (this.dead) { c.globalAlpha = Math.max(0, 1 - this.dead / 2.2); c.translate(Math.sin(T * 70) * 4, this.dead * 30); }
      if (this.hitT) c.filter = 'brightness(1.8)';
      if (this.phase === 3) { c.shadowColor = '#ff1030'; c.shadowBlur = 40; }
      CHARS.draw(c, 'anon15', bx, this.by + 60, size, { t: T });
      c.restore();
      if (this.phase === 3 && !this.dead) {
        const hx = bx, hy = this.by + 60 - size / 48 * 33, u = size / 48;
        c.strokeStyle = '#1a0508'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(hx - 2 * u, hy - 9 * u); c.lineTo(hx + 1 * u, hy - 3 * u); c.lineTo(hx - 2 * u, hy + 2 * u); c.lineTo(hx + 2 * u, hy + 8 * u); c.moveTo(hx + 1 * u, hy - 3 * u); c.lineTo(hx + 6 * u, hy - 5 * u); c.stroke();
        c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 16; c.fillStyle = '#ff2a3a'; c.beginPath(); c.arc(hx - 4.6 * u, hy + 1 * u, 2.2 * u, 0, TAU); c.arc(hx + 4.6 * u, hy + 1 * u, 2.2 * u, 0, TAU); c.fill(); c.restore();
      }
      for (const o of this.orbs) { c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = 12; c.fillStyle = o.homing ? '#ff6a2a' : '#ff2a3a'; c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fill(); c.fillStyle = '#ffd0d6'; c.beginPath(); c.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.35, 0, TAU); c.fill(); c.restore(); }
      for (const s of this.shots) { c.save(); c.shadowColor = '#fff3b0'; c.shadowBlur = 10; c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(s.x, s.y, 8, 3, 0, 0, TAU); c.fill(); c.restore(); }
      drawPlayer(PL.x, PL.y);
      rr(LW / 2 - 140, 80, 280, 12, 6, 'rgba(0,0,0,0.6)', '#ff2a3a', 1.5); rr(LW / 2 - 139, 81, 278 * Math.max(0, this.hp) / this.max, 10, 5, this.phase === 3 ? '#ff1030' : '#c4243a');
      txt('АНОН-15', LW / 2, 100, `7px ${PS}`, '#ff8a9a');
      if (this.sayT > 0) speech(bx - 10, this.by - 150, this.say, '#ff6a7a');
      if (this.intro) txt('УВОРАЧИВАЙСЯ · СТРЕЛЬБА САМА', LW / 2, 348, `8px ${PS}`, '#fff', 'center', true);
    }
  }

  function speech(x, y, text, col = '#fff') {
    c.font = `700 10px ${RB}`; const lines = wrap(text, 170), w = Math.max(...lines.map(l => c.measureText(l).width)) + 16, h = lines.length * 12 + 10;
    const bx = clamp(x - w / 2, 6, LW - w - 6), by = clamp(y - h, 44, LH - h - 6);
    rr(bx, by, w, h, 7, 'rgba(16,8,20,0.88)', col, 1.5);
    lines.forEach((l, i) => txt(l, bx + 8, by + 5 + 6 + i * 12, `700 10px ${RB}`, '#fff', 'left'));
  }

  const MAKE = { flash: Flash, freeze: Freeze, runner: Runner, memory: Memory, doors: Doors, dodge: Dodge, shadows: Shadows, zhibek: Zhibek, albina: Albina, anon: Anon };
  const JOKECAT = { flash: 'floor1', freeze: 'floor2', runner: 'floor3', zhibek: 'zhibek', albina: 'albina', anon: 'boss' };

  // ================= ход забега =================
  function begin(opts = {}) {
    R.secret = opts.secret ? { reward: opts.reward || 13 } : null;
    R.D = R.secret ? DIFF.normal : DIFF[opts.diff] || DIFF.normal;
    R.plan = R.secret ? [{ n: 13, type: 'doors', lvl: 3.4, secret: true }] : makePlan(); R.idx = Math.max(0, R.plan.findIndex(p => p.n === (opts.from || 1)));
    R.hearts = R.D.hearts; R.hits = 0; R.deaths = 0; R.start = performance.now(); R.coins = 0; R.pickups = 0; R.periUsed = false; R.cp = R.idx; R.on = true; R.result = null; R.paused = false; R.peri = null;
    FX.parts.length = 0; FX.texts.length = 0; FX.shake = 0; FX.flash = 0;
    Jokes.reserve(['boss', 'elevator', 'general', 'death', 'win', 'zhibek', 'albina', 'albina_says', 'peri', 'sumash']);
    if (R.secret) { enterLift(12); return; }
    hooks.progress(R.plan[R.idx].n, 0, R.D.d, true);
    enterLift(R.idx === 0 ? 0 : R.plan[R.idx - 1].n);
  }
  function enterLift(fromN) {
    const p = R.plan[R.idx], nextType = p.type;
    let cat = JOKECAT[nextType] || pick(['elevator', 'general']);
    R.sumash = null;
    if ((p.n === 5 || p.n === 10 || p.n === 15) && R.idx > 0) { R.sumash = { text: say('sumash') }; }
    R.lift = { from: fromN, to: p.n, t: 0, dur: R.sumash ? 3.6 : 2.6, joke: R.secret ? 'Стоп. Этажа 13 нет. Его никто не строил… Почему мы едем?' : fmt(Jokes.next(cat)), healed: false };
    if (R.secret) R.lift.dur = 3.4;
    R.mode = 'lift'; sfx('doors');
  }
  function enterFloor() {
    const p = R.plan[R.idx];
    R.floor = new MAKE[p.type](p.lvl, R.D.k); R.floor.start(); R.noDmg = true; PL.inv = 0; PL.shield = 0; PL.hop = 0;
    R.mode = 'intro'; R.modeT = 0;
    if (R.secret) return;
    if (p.n === 5 || p.n === 10) { if (R.D.cp) { R.cp = R.idx; hooks.saveCheckpoint(R.D.id, p.n); } }
    hooks.progress(p.n, performance.now() - R.start, R.D.d);
  }
  function floorDone() {
    const p = R.plan[R.idx];
    R.coins += (BASE[p.type] || 3) + (R.noDmg ? 1 : 0);
    sfx('ding'); burst(PL.x, PL.y - 30, { n: 14, col: ['#ffd34d'], shape: 'coin', speed: 140, size: 4, up: 120, life: 1 });
    floatText(PL.x, PL.y - 70, R.noDmg ? 'ЧИСТО! +1' : 'ЭТАЖ ПРОЙДЕН', '#9be08a');
    if (p.type === 'anon' || R.secret) { if (R.secret) { R.coins = 0; R.pickups = 0; } return win(); }
    R.mode = 'clear'; R.modeT = 0;
  }
  function die() {
    R.mode = 'dead'; R.modeT = 0; R.deaths++; sfx('lose'); hooks.vibrate(200);
    R.deathJoke = fmt(Jokes.next('death'));
  }
  function retry() {
    if (R.secret) { R.idx = 0; R.hearts = R.D.hearts; R.periUsed = false; enterLift(12); return; }
    R.idx = R.D.cp ? R.cp : 0; R.hearts = R.D.hearts; R.periUsed = false;
    if (!R.D.cp) { R.plan = makePlan(); R.start = performance.now(); R.coins = Math.floor(R.coins / 2); }
    enterLift(R.idx === 0 ? 0 : R.plan[R.idx - 1].n);
  }
  async function win() {
    R.mode = 'win'; R.modeT = 0; sfx('win');
    const time = performance.now() - R.start;
    if (R.secret) {
      R.result = { secret: true, time, rank: 'ТАЙНЫЙ 13-Й ЭТАЖ', joke: 'Этажа 13 не существует. Ты ничего не видел. — Анон-15', coins: R.secret.reward, place: null };
      for (let i = 0; i < 50; i++) FX.parts.push({ x: rand(0, LW), y: rand(-60, -10), vx: rand(-40, 40), vy: rand(40, 140), life: rand(2, 3.5), max: 3.5, r: rand(3, 5), col: pick(['#ff1030', '#ff6a8a', '#1a0508', '#ffd34d']), shape: 'confetti', g: 30, rot: rnd() * 6, vr: rand(-8, 8) });
      await hooks.finish({ coins: R.result.coins, won: false, secret: true, diff: R.D.id, time, floor: 13 }).catch(() => ({}));
      R.coins = 0; R.pickups = 0; R.result.paid = true; return;
    }
    const rank = fmt(R.deaths === 0 && R.hits === 0 ? '{Бог|Богиня} 15-го этажа' : R.deaths === 0 ? '{Бесстрашный|Бесстрашная}' : R.deaths <= 2 ? '{Выживший|Выжившая}' : R.deaths <= 5 ? '{Упорный|Упорная}' : '{Любимчик|Любимица} Анона-15');
    R.result = { time, rank, joke: fmt(Jokes.next('win')), coins: (R.coins + R.pickups) * R.D.mult, cloak: R.D.id === 'nightmare', place: null };
    for (let i = 0; i < 80; i++) FX.parts.push({ x: rand(0, LW), y: rand(-60, -10), vx: rand(-40, 40), vy: rand(40, 140), life: rand(2, 3.5), max: 3.5, r: rand(3, 5), col: pick(['#ffd34d', '#ff6a8a', '#7fd6ff', '#9be08a', '#b04bff']), shape: 'confetti', g: 30, rot: rnd() * 6, vr: rand(-8, 8) });
    hooks.progress(16, time, R.D.d);
    hooks.saveCheckpoint(R.D.id, 0);
    const r = await hooks.finish({ coins: R.result.coins, won: true, diff: R.D.id, time, floor: 16 }).catch(() => ({}));
    if (r && r.place) R.result.place = r.place;
    R.coins = 0; R.pickups = 0; R.result.paid = true;
  }
  async function quit() {
    const coins = (R.coins + R.pickups) * R.D.mult, reached = R.plan[R.idx] ? R.plan[R.idx].n : 1;
    R.on = false;
    if (!(R.result && R.result.paid) && coins > 0) await hooks.finish({ coins, won: false, diff: R.D.id, floor: reached }).catch(() => {});
    hooks.exit({ coins: R.result && R.result.paid ? R.result.coins : coins, won: !!(R.result && R.result.paid) });
  }

  // ================= кадр =================
  function frame(ctx, lw, lh, dt, t) {
    c = ctx; LW = lw; T = t; DT = dt; UI.length = 0;
    if (!R.on) return;
    if (FX.stop > 0) { FX.stop -= dt; dt = 0; }
    if (R.paused) dt = 0;
    updFX(dt);
    PL.inv = Math.max(0, PL.inv - dt); PL.shield = Math.max(0, PL.shield - dt);
    if (R.peri) { R.peri.t += dt; if (R.peri.t > 2.6) R.peri = null; }
    R.modeT += dt;
    const sx = FX.shake ? (rnd() - 0.5) * FX.shake : 0, sy = FX.shake ? (rnd() - 0.5) * FX.shake : 0;
    c.save(); c.translate(sx, sy);
    if (R.mode === 'lift') drawLift(dt);
    else if (R.floor) {
      if (R.mode === 'play') { R.floor.t += dt; R.floor.update(dt); if (R.floor.done && R.mode === 'play') floorDone(); }
      else if ((R.mode === 'clear' || R.mode === 'win') && R.floor.dead) R.floor.update(dt);
      R.floor.draw();
      if (R.mode === 'clear' && R.modeT > 1.1) { R.idx++; enterLift(R.plan[R.idx - 1].n); }
    }
    drawFX();
    c.restore();
    if (FX.flash > 0) { c.fillStyle = `rgba(${FX.flashCol},${FX.flash * 0.5})`; c.fillRect(0, 0, LW, LH); }
    if (R.peri) drawPeri();
    if (R.mode !== 'lift') hud();
    if (R.mode === 'intro') intro();
    if (R.mode === 'dead') deadScreen();
    if (R.mode === 'win') winScreen();
    if (R.paused) pauseScreen();
  }
  function hud() {
    const p = R.plan[R.idx];
    rr(8, 8, 34, 30, 8, 'rgba(16,8,20,0.75)', '#4a3a66', 1.5);
    c.fillStyle = '#fff'; c.fillRect(19, 16, 4, 14); c.fillRect(27, 16, 4, 14);
    UI.push({ x: 4, y: 4, w: 44, h: 38, fn: () => { if (R.mode === 'play' || R.mode === 'intro') { R.paused = true; sfx('click'); } } });
    rr(LW / 2 - 110, 8, 220, 30, 10, 'rgba(16,8,20,0.75)', '#4a3a66', 1.5);
    txt(`ЭТАЖ ${p ? p.n : ''} · ${p ? (p.secret ? '???' : NAMES[p.type]) : ''}`, LW / 2, 19, `7.5px ${PS}`, p && p.secret ? '#ff4a5a' : '#ffd34d');
    txt(R.floor ? R.floor.goal : '', LW / 2, 31, `700 9px ${RB}`, '#fff');
    const n = R.D.hearts; for (let i = 0; i < n; i++) heart(LW - 62 - (n - 1 - i) * 19, 22, 7, i < R.hearts ? '#ff4a6a' : '#3a2a3a');
    txt(R.D.name, LW - 54, 40, `6px ${PS}`, R.D.id === 'nightmare' ? '#ff4a5a' : '#b9aed0', 'right');
    if (R.floor && R.floor.dan) speech(LW / 2, 80, R.floor.dan);
  }
  function intro() {
    const p = R.plan[R.idx], k = Math.min(1, R.modeT * 4);
    c.fillStyle = `rgba(8,4,12,${0.72 * k})`; c.fillRect(0, 0, LW, LH);
    const boss = ['zhibek', 'albina', 'anon'].includes(p.type) || p.secret;
    txt(`ЭТАЖ ${p.n}`, LW / 2 + (p.secret ? (rnd() - 0.5) * 3 : 0), 120, `22px ${PS}`, boss ? '#ff4a5a' : '#ffd34d', 'center', true);
    txt(p.secret ? 'ЕГО НЕ СУЩЕСТВУЕТ' : NAMES[p.type], LW / 2, 158, `12px ${PS}`, '#fff', 'center', true);
    const rules = { flash: 'Найди ключи в темноте. Тени боятся света — но не очень.', freeze: 'Иди к выходу, пока Анон-15 стоит спиной. Повернулся — замри.', runner: 'Беги по коридору и меняй дорожку. Собирай монеты.', memory: 'Лифт показывает кнопки. Повтори в том же порядке.', doors: 'Лови тени в дверях. Маску Анона не трогай!', dodge: 'Потолок рушится. Уходи с красных отметок.', shadows: 'Продержись. Светлые шары отгоняют теней.', zhibek: 'Zhibek выключила свет. Зажги все 4 лампы — постой у каждой.', albina: 'Альбина стреляет разбитыми сердцами. Собирай целые и кидай в неё.', anon: 'Финал. Уворачивайся — свет стреляет сам.' }[p.type];
    c.font = `700 12px ${RB}`; wrap(p.secret ? 'Тайный этаж. Лови тени в дверях — и не трогай маску Анона. Выберешься — получишь награду.' : rules, 360).forEach((l, i) => txt(l, LW / 2, 196 + i * 16, `700 12px ${RB}`, '#e6def5', 'center', true));
    if (R.modeT > 0.5) txt(coarse ? 'НАЖМИ, ЧТОБЫ НАЧАТЬ' : 'НАЖМИ ИЛИ ПРОБЕЛ', LW / 2, 262, `9px ${PS}`, `rgba(255,255,255,${0.5 + 0.5 * Math.sin(T * 5)})`);
    if (R.modeT > 0.5) UI.push({ x: 0, y: 44, w: LW, h: LH - 44, fn: () => { R.mode = 'play'; sfx('click'); } });
  }
  function drawLift(dt) {
    const L = R.lift; L.t += dt;
    if (R.sumash && !L.healed && L.t > 1.2) { L.healed = true; heal(); sfx('ding'); burst(LW * 0.3, 200, { n: 20, col: ['#ff6a8a', '#fff'], shape: 'heart', speed: 120, size: 4, up: 80 }); }
    c.fillStyle = '#2a2a32'; c.fillRect(0, 0, LW, LH);
    for (let x = 0; x < LW; x += 10) { c.fillStyle = x % 20 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)'; c.fillRect(x, 0, 5, LH); }
    const op = L.t < 0.5 ? 1 - L.t / 0.5 : L.t > L.dur - 0.5 ? (L.t - (L.dur - 0.5)) / 0.5 : 0, dw = 120;
    const cx = LW / 2;
    rr(cx - dw - 10, 60, dw * 2 + 20, 290, 6, '#121216', OUT, 3);
    c.fillStyle = '#05040a'; c.fillRect(cx - dw, 70, dw * 2, 280);
    const gap = op * dw;
    c.fillStyle = '#8a8c96'; c.fillRect(cx - dw, 70, dw - gap, 280); c.fillRect(cx + gap, 70, dw - gap, 280);
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(cx - dw + 8, 74, 6, 270); c.fillRect(cx + gap + 8, 74, 6, 270);
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - gap, 70); c.lineTo(cx - gap, 350); c.moveTo(cx + gap, 70); c.lineTo(cx + gap, 350); c.stroke();
    // табло
    const k = clamp((L.t - 0.5) / Math.max(0.6, L.dur - 1.4), 0, 1);
    let shown = Math.round(L.from + (L.to - L.from) * k), glitch = false;
    if (L.from === 12 && L.to === 14 && k > 0.3 && k < 0.85) { shown = 13; glitch = true; }
    if (R.secret && k > 0.3) { shown = 13; glitch = true; }
    rr(cx - 46, 18, 92, 36, 6, '#120408', OUT, 2);
    txt(String(Math.max(1, shown)), cx + (glitch ? (rnd() - 0.5) * 6 : 0), 37, `18px ${PS}`, glitch ? '#ff1030' : '#ff4a5a', 'center');
    if (glitch && rnd() < 0.2) { c.fillStyle = 'rgba(255,0,40,0.25)'; c.fillRect(0, rand(0, LH), LW, rand(4, 14)); }
    if (glitch && !L.whisper) { L.whisper = true; sfx('hiss'); }
    // Данчик или Сумаш
    const who = R.sumash && L.t > 0.9 ? 'sumash' : 'danchik', text = who === 'sumash' ? R.sumash.text + ' +♥' : L.joke;
    CHARS.draw(c, who, 70, 350, 120, { t: T });
    c.font = `700 11px ${RB}`; const lines = wrap(text, LW - 230), h = lines.length * 14 + 26;
    rr(140, LH - h - 14, LW - 160, h, 10, 'rgba(16,8,20,0.92)', who === 'sumash' ? '#2fbf7a' : '#ffd34d', 2);
    txt(who === 'sumash' ? 'СУМАШ · медик' : 'ДАНЧИК · автор игры', 152, LH - h - 2, `7px ${PS}`, who === 'sumash' ? '#5fe3a1' : '#ffd34d', 'left');
    lines.forEach((l, i) => txt(l, 152, LH - h + 14 + i * 14, `700 11px ${RB}`, '#fff', 'left'));
    if (L.t >= L.dur) enterFloor();
    else if (L.t > 1.0) UI.push({ x: 0, y: 0, w: LW, h: LH, fn: () => { L.t = Math.max(L.t, L.dur - 0.5); } });
  }
  function drawPeri() {
    const k = R.peri.t, y = clamp(-40 + k * 300, -40, PL.y - 70);
    c.save(); c.globalAlpha = k > 2.2 ? Math.max(0, (2.6 - k) / 0.4) : 1;
    CHARS.draw(c, 'peri', PL.x + 46, y + 40, 70, { t: T });
    speech(PL.x + 46, y - 30, R.peri.text, '#ffe28a');
    c.restore();
  }
  function overlay(a = 0.78) { c.fillStyle = `rgba(6,2,10,${a})`; c.fillRect(0, 0, LW, LH); }
  function deadScreen() {
    overlay(Math.min(0.85, R.modeT * 2));
    if (R.modeT < 0.3) return;
    txt('ТЕБЯ ПОЙМАЛИ', LW / 2, 70, `20px ${PS}`, '#ff4a5a', 'center', true);
    CHARS.draw(c, 'danchik', LW / 2 - 150, 250, 110, { t: T });
    c.font = `700 12px ${RB}`; const lines = wrap(R.deathJoke || '', 300);
    rr(LW / 2 - 90, 108, 320, lines.length * 16 + 30, 10, 'rgba(22,12,30,0.95)', '#ffd34d', 2);
    txt('ДАНЧИК · автор игры', LW / 2 - 78, 122, `7px ${PS}`, '#ffd34d', 'left');
    lines.forEach((l, i) => txt(l, LW / 2 - 78, 140 + i * 16, `700 12px ${RB}`, '#fff', 'left'));
    const n = R.plan[R.D.cp ? R.cp : 0].n, earned = (R.coins + R.pickups) * R.D.mult;
    if (earned) txt(`Заработано: ${earned} DanCoin`, LW / 2, 240, `8px ${PS}`, '#ffd85a');
    button(LW / 2 - 150, 268, 150, 40, n > 1 ? `С ЭТАЖА ${n} ▶` : 'ЗАНОВО ▶', () => { sfx('click'); retry(); }, 'red');
    button(LW / 2 + 10, 268, 140, 40, 'В ГОРОД', () => { sfx('click'); quit(); });
    if (!R.D.cp) txt('Кошмар: без сохранений, монеты делятся пополам', LW / 2, 326, `700 10px ${RB}`, '#ff8a9a');
  }
  function winScreen() {
    overlay(Math.min(0.82, R.modeT));
    if (R.modeT < 0.6) return;
    const r = R.result, f = hooks.profile() && hooks.profile().base === 'girl';
    txt(r.secret ? (f ? 'ВЫБРАЛАСЬ С 13-ГО!' : 'ВЫБРАЛСЯ С 13-ГО!') : f ? 'ТЫ ВЫБРАЛАСЬ!' : 'ТЫ ВЫБРАЛСЯ!', LW / 2, 56, `20px ${PS}`, r.secret ? '#ff4a5a' : '#9be08a', 'center', true);
    txt(r.rank, LW / 2, 84, `900 15px ${RB}`, '#ffd34d', 'center', true);
    drawPlayer(LW / 2 - 170, 250, 110, { noBlink: true });
    const s = Math.round(r.time / 1000);
    [['ВРЕМЯ', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')], ['ПОПАДАНИЙ', R.hits], ['ПОЙМАЛИ', R.deaths], ['СЛОЖНОСТЬ', R.D.name]].forEach(([a, b], i) => { txt(a, LW / 2 - 40 + (i % 2) * 150, 112 + Math.floor(i / 2) * 36, `6.5px ${PS}`, '#b9aed0', 'left'); txt(String(b), LW / 2 - 40 + (i % 2) * 150, 126 + Math.floor(i / 2) * 36, `900 14px ${RB}`, '#fff', 'left'); });
    if (window.CHARS) CHARS.coin(c, 0.7, LW / 2 - 30, 194, 9, T * 3);
    txt(`+${r.coins} DanCoin`, LW / 2 - 16, 195, `11px ${PS}`, '#ffd85a', 'left');
    if (r.cloak) txt('Плащ Анона-15 теперь твой! Надень в ларьке', LW / 2 + 55, 218, `900 11px ${RB}`, '#ff6a7a');
    if (r.place) txt(`Твоё место в лидерах: #${r.place}`, LW / 2 + 55, 234, `700 11px ${RB}`, '#ffd34d');
    c.font = `700 10px ${RB}`; wrap(r.joke, 290).slice(0, 2).forEach((l, i) => txt(l, LW / 2 + 55, 254 + i * 13, `700 10px ${RB}`, '#e6def5'));
    if (r.secret) { button(LW / 2 - 10, 290, 150, 38, 'В ГОРОД', () => { sfx('click'); quit(); }, 'gold'); return; }
    button(LW / 2 - 100, 290, 140, 38, 'ЕЩЁ РАЗ', () => { sfx('click'); begin({ diff: R.D.id }); }, 'gold');
    button(LW / 2 + 52, 290, 130, 38, 'В ГОРОД', () => { sfx('click'); quit(); });
  }
  function pauseScreen() {
    overlay(0.7);
    txt('ПАУЗА', LW / 2, 110, `20px ${PS}`, '#fff', 'center', true);
    const earned = (R.coins + R.pickups) * R.D.mult;
    txt(earned ? `Заработано: ${earned} DanCoin` : 'Монет пока нет', LW / 2, 150, `8px ${PS}`, '#ffd85a');
    button(LW / 2 - 150, 190, 150, 42, 'ПРОДОЛЖИТЬ', () => { R.paused = false; sfx('click'); }, 'green');
    button(LW / 2 + 10, 190, 140, 42, 'В ГОРОД', () => { R.paused = false; sfx('click'); quit(); });
    txt('Выйдешь — монеты за пройденные этажи останутся', LW / 2, 262, `700 11px ${RB}`, '#b9aed0');
  }

  // ================= ввод =================
  function pointer(kind, x, y, type, id) {
    if (!R.on) return;
    if (kind === 'down') {
      for (let i = UI.length - 1; i >= 0; i--) { const b = UI[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
      if (R.mode !== 'play' || R.paused) return;
      IN.ptrs.add(id); IN.hold = true;
      const runner = R.floor instanceof Runner;
      if (!runner && R.floor && R.floor.tap(x, y)) return;
      if (type === 'mouse' && !runner) IN.mouse = { x, y };
      else IN.joy = { id, ox: x, oy: y, x, y, sw: 0, t0: performance.now(), sx: x, sy: y };
    } else if (kind === 'move') {
      if (IN.mouse && type === 'mouse') { IN.mouse.x = x; IN.mouse.y = y; }
      if (IN.joy && IN.joy.id === id) {
        IN.joy.x = x; IN.joy.y = y;
        if (R.floor instanceof Runner) { const dy = y - IN.joy.oy; if (Math.abs(dy) > 22) { R.floor.swipe(Math.sign(dy)); IN.joy.oy = y; IN.joy.sw++; } }
      }
    } else {
      IN.ptrs.delete(id); if (!IN.ptrs.size) IN.hold = false;
      if (IN.joy && IN.joy.id === id) {
        const j = IN.joy; IN.joy = null;
        if (R.mode === 'play' && R.floor instanceof Runner && !j.sw && Math.hypot(x - j.sx, y - j.sy) < 12) R.floor.tap(j.sx, j.sy);
      }
      if (type === 'mouse') IN.mouse = null;
    }
  }
  const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'act', Enter: 'act' };
  function key(e, down) {
    if (!R.on) return;
    const k = KM[e.code];
    if (k) { IN.keys[k] = down; e.preventDefault(); }
    if (!down) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (R.mode === 'play' || R.mode === 'intro') { R.paused = !R.paused; sfx('click'); } return; }
    if (R.paused) { if (k === 'act') R.paused = false; return; }
    if (R.mode === 'intro' && R.modeT > 0.5 && k === 'act') { R.mode = 'play'; sfx('click'); return; }
    if (R.mode === 'lift' && k === 'act' && R.lift.t > 1) { R.lift.t = Math.max(R.lift.t, R.lift.dur - 0.5); return; }
    if (R.mode === 'dead' && R.modeT > 0.5 && k === 'act') { retry(); return; }
    if (R.mode !== 'play' || !R.floor) return;
    if (R.floor instanceof Runner) { if (k === 'u') R.floor.swipe(-1); if (k === 'd') R.floor.swipe(1); }
    if (R.floor instanceof Memory && /^Digit[1-9]$/.test(e.code)) R.floor.press(+e.code.slice(5) - 1);
    if (R.floor instanceof Doors && /^Digit[1-5]$/.test(e.code)) R.floor.hit(+e.code.slice(5) - 1);
  }
  function stop() { R.on = false; IN.joy = null; IN.mouse = null; IN.hold = false; IN.ptrs.clear(); for (const k in IN.keys) IN.keys[k] = false; }

  // показывать ли крестовину: только на этажах, где надо ходить
  const wantsPad = () => R.on && !R.paused && (R.mode === 'play' || R.mode === 'intro') && !!(R.floor && R.floor.pad);
  return { hooks, DIFF, start: begin, frame, pointer, key, stop, wantsPad, get on() { return R.on; }, R, PL,
    _test: { win, die, skip() { if (R.floor) R.floor.done = true; }, play() { R.mode = 'play'; }, jump(i) { R.idx = i; enterFloor(); }, MAKE } };
})();
