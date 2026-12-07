// Общая основа для мини-игр Danchik Land (здания «ИГРА 2–6»).
// Каждая игра регистрируется через GAMES.register({ id, title, host, story, rules, unit, coins(score, g), make(api, opt) }).
// make() возвращает объект игры: { begin(), update(dt), draw(), pointer(kind,x,y,type,id), key(code,down), score, over, win, lives, maxLives, stats, resultLines() }.
// Рамка, интро с историей, отсчёт, пауза, результаты, рекорды и монеты — здесь, одинаково для всех игр.
window.GAMES = (() => {
  const TAU = Math.PI * 2, OUT = '#1a1020', PS = '"Press Start 2P", monospace', RB = 'Rubik, sans-serif', LH = 360;
  const hooks = { profile: () => null, sfx: () => {}, vibrate: () => {}, finish: async () => ({}), exit: () => {}, start: () => {}, track: () => {} };
  const REG = {};
  const rnd = Math.random, rand = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  let c, LW = 640, T = 0;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const S = { on: false, def: null, g: null, opt: null, mode: 'intro', modeT: 0, paused: false, res: null, say: null };
  const FX = { shake: 0, flash: 0, flashCol: '255,40,60', stop: 0, parts: [], texts: [] };
  const UI = [];
  const sfx = n => hooks.sfx(n);
  function fmt(s) {
    const p = hooks.profile(), nm = (p && (p.admin ? 'Данчик' : p.nick)) || 'друг', f = p && p.base === 'girl';
    return String(s).replace(/\{name\}/g, nm).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => f ? b : a);
  }

  // ---------- рисовалки ----------
  function txt(s, x, y, font, col, align = 'center', outline = false) {
    c.font = font; c.textAlign = align; c.textBaseline = 'middle';
    if (outline) { c.lineWidth = 3; c.strokeStyle = 'rgba(10,5,15,0.85)'; c.lineJoin = 'round'; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function wrap(s, maxW) { const out = []; let cur = ''; String(s).split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function rr(x, y, w, h, r, fill, stroke, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
  function heart(x, y, r, col = '#ff4a6a', stroke = true) {
    c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.9, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
    c.fillStyle = col; c.fill(); if (stroke) { c.lineWidth = Math.max(1, r * 0.22); c.strokeStyle = OUT; c.stroke(); }
  }
  function button(x, y, w, h, label, fn, style = 'plain') {
    const cols = { plain: ['#3a2b52', '#fff'], gold: ['#ffd34d', '#3a1c10'], red: ['#e3263a', '#fff'], green: ['#2fbf7a', '#06311c'] }[style];
    rr(x, y + 3, w, h, 10, OUT); rr(x, y, w, h, 10, cols[0], OUT, 2);
    txt(label, x + w / 2, y + h / 2 + 1, `${Math.min(10, h * 0.32)}px ${PS}`, cols[1]);
    UI.push({ x, y, w, h, fn });
  }
  function overlay(a) { c.fillStyle = `rgba(8,4,14,${a})`; c.fillRect(0, 0, LW, LH); }
  let darkCv = null;
  function darkness(lights, alpha = 0.94, col = '6,3,10', ox = 0, oy = 0) {
    const w = Math.ceil(LW / 2), h = LH / 2;
    if (!darkCv || darkCv.width !== w) { darkCv = document.createElement('canvas'); darkCv.width = w; darkCv.height = h; }
    const d = darkCv.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(${col},${alpha})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out'; d.scale(0.5, 0.5); d.translate(ox, oy);
    for (const L of lights) {
      if (L.cone) { d.save(); d.beginPath(); d.moveTo(L.x, L.y); d.arc(L.x, L.y, L.r, L.a0, L.a1); d.closePath(); const g = d.createRadialGradient(L.x, L.y, 4, L.x, L.y, L.r); g.addColorStop(0, `rgba(0,0,0,${L.k ?? 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fill(); d.restore(); continue; }
      const g = d.createRadialGradient(L.x, L.y, L.r * 0.35, L.x, L.y, L.r); g.addColorStop(0, `rgba(0,0,0,${L.a ?? 1})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(L.x, L.y, L.r, 0, TAU); d.fill();
    }
    c.drawImage(darkCv, 0, 0, LW, LH);
  }
  function drawPlayer(x, y, size = 46, o = {}) {
    const p = hooks.profile(); if (!p || !window.CHARS) return;
    if (o.blink && Math.floor(o.blink * 12) % 2 === 0) return;
    const of = p.outfit || {};
    CHARS.draw(c, p.admin ? 'danchik' : p.base, x, y, size, { t: o.t ?? T, hair: p.hair, skin: p.skin, eyes: p.eyes, body: of.body, head: of.head, back: of.back, fx: of.fx, view: o.view });
  }
  function drawNPC(id, x, y, size, o = {}) { if (window.CHARS) CHARS.draw(c, id, x, y, size, { t: T, ...o }); }

  // ---------- эффекты ----------
  function burst(x, y, o = {}) {
    const n = o.n || 10, cols = o.col || ['#fff'];
    for (let i = 0; i < n; i++) {
      const a = o.dir != null ? o.dir + (rnd() - 0.5) * (o.spread || 1) : rnd() * TAU, v = (o.speed || 120) * (0.4 + rnd() * 0.8);
      FX.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: (o.life || 0.6) * (0.6 + rnd() * 0.6), max: o.life || 0.6, r: (o.size || 3) * (0.6 + rnd() * 0.8), col: pick(cols), shape: o.shape || 'dot', g: o.grav ?? 200, rot: rnd() * 6, vr: rand(-6, 6) });
    }
  }
  function floatText(x, y, s, col = '#fff', size = 14) { FX.texts.push({ x, y, s, col, size, life: 1.1 }); }
  function shake(n) { FX.shake = Math.max(FX.shake, n); }
  function flash(col = '255,40,60', a = 0.6) { FX.flashCol = col; FX.flash = Math.max(FX.flash, a); }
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
      else if (q.shape === 'heart') heart(q.x, q.y, q.r, q.col);
      else if (q.shape === 'note') { txt('♪', q.x, q.y, `700 ${Math.round(q.r * 4)}px ${RB}`, q.col); }
      else { c.fillStyle = q.col; c.beginPath(); c.arc(q.x, q.y, q.r * (0.5 + a * 0.5), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    for (const q of FX.texts) { c.globalAlpha = clamp(q.life * 2, 0, 1); txt(q.s, q.x, q.y, `900 ${q.size}px ${RB}`, q.col, 'center', true); }
    c.globalAlpha = 1;
  }
  function say(who, text, sec = 3) { S.say = { who, text: fmt(text), t: sec }; }
  function drawSay(dt) {
    const s = S.say; if (!s) return; s.t -= dt; if (s.t <= 0) { S.say = null; return; }
    c.save(); c.globalAlpha = Math.min(1, s.t * 3);
    c.font = `700 11px ${RB}`; const lines = wrap(s.text, 260), w = Math.max(...lines.map(l => c.measureText(l).width)) + 58, h = Math.max(40, lines.length * 14 + 14);
    const x = LW / 2 - w / 2, y = 48;
    rr(x, y, w, h, 12, 'rgba(16,8,24,0.92)', '#ffd34d', 1.5);
    if (window.CHARS) { c.save(); c.beginPath(); c.arc(x + 22, y + h / 2, 15, 0, TAU); c.clip(); CHARS.avatar(c, s.who, x + 22, y + h / 2, 15, { t: T }); c.restore(); }
    lines.forEach((l, i) => txt(l, x + 44, y + h / 2 - (lines.length - 1) * 7 + i * 14, `700 11px ${RB}`, '#fff', 'left'));
    c.restore();
  }

  // ---------- ход игры ----------
  const api = {
    get c() { return c; }, get LW() { return LW; }, LH, get T() { return T; }, coarse,
    txt, wrap, rr, heart, button, overlay, darkness, drawPlayer, drawNPC, burst, floatText, shake, flash, say, fmt,
    rnd, rand, pick, clamp, dist, TAU, OUT, PS, RB,
    sfx, vib: ms => hooks.vibrate(ms), profile: () => hooks.profile(),
    stop(s) { FX.stop = Math.max(FX.stop, s); },
  };
  function register(def) { REG[def.id] = def; }
  function start(id, opt) {
    const def = REG[id]; if (!def) return;
    S.def = def; S.opt = opt || null; S.g = def.make(api, S.opt); S.mode = 'intro'; S.modeT = 0; S.paused = false; S.res = null; S.say = null;
    FX.parts.length = 0; FX.texts.length = 0; FX.shake = 0; FX.flash = 0; S.on = true;
    hooks.start(id, S.opt);
  }
  function begin() { S.mode = 'count'; S.modeT = 0; sfx('click'); }
  function finish() {
    if (S.mode === 'over') return;
    const g = S.g, def = S.def; S.mode = 'over'; S.modeT = 0; S.paused = false;
    if (g.stop) g.stop();
    const score = Math.max(0, Math.floor(g.score || 0)), coins = Math.max(0, Math.min(150, Math.floor(def.coins ? def.coins(score, g) : score / 50)));
    S.res = { score, coins, win: !!g.win, place: null, best: null, newBest: false, lines: (g.resultLines ? g.resultLines() : []).map(fmt), line: fmt(pick(endPool(def, g, score))) };
    sfx(g.win ? 'win' : 'lose');
    hooks.finish({ id: def.id, score, coins, win: !!g.win, stats: g.stats || {}, opt: S.opt }).then(r => { if (S.res && r) Object.assign(S.res, { place: r.place || null, best: r.best ?? null, newBest: !!r.newBest }); }).catch(() => {});
  }
  function exit() { const coins = S.res ? S.res.coins : 0, id = S.def && S.def.id; stopAll(); hooks.exit({ id, coins }); }
  // реплика ведущего в конце: хорошая игра — уважение, плохая — подкол
  function endPool(def, g, score) {
    const L = def.endLines; if (!L) return ['Ещё разок?'];
    if (Array.isArray(L)) return L;
    const good = g.win || (def.goodAt != null && score >= def.goodAt);
    return (good ? L.hi : L.lo) || L.lo || L.hi;
  }
  function stopAll() { if (S.g && S.g.stop) S.g.stop(); S.on = false; S.say = null; }

  function hud() {
    const g = S.g, def = S.def;
    rr(8, 8, 34, 30, 8, 'rgba(16,8,20,0.75)', '#4a3a66', 1.5);
    c.fillStyle = '#fff'; c.fillRect(19, 16, 4, 14); c.fillRect(27, 16, 4, 14);
    UI.push({ x: 4, y: 4, w: 44, h: 38, fn: () => { if (S.mode === 'play') { S.paused = true; sfx('click'); if (g.pause) g.pause(true); } } });
    rr(LW / 2 - 110, 8, 220, 30, 10, 'rgba(16,8,20,0.75)', '#4a3a66', 1.5);
    txt(def.title, LW / 2, 18, `7px ${PS}`, def.color || '#ffd34d');
    txt(`${Math.floor(g.score || 0)}${def.unit ? ' ' + def.unit : ''}`, LW / 2, 31, `900 11px ${RB}`, '#fff');
    if (g.maxLives) for (let i = 0; i < g.maxLives; i++) heart(LW - 62 - (g.maxLives - 1 - i) * 19, 22, 7, i < g.lives ? '#ff4a6a' : '#3a2a3a');
    if (g.hudExtra) g.hudExtra();
  }
  function introCard() {
    const def = S.def, k = Math.min(1, S.modeT * 4);
    overlay(0.78 * k);
    if (window.CHARS) drawNPC(def.host, 92, 330, 170);
    txt(def.title, LW / 2 + 40, 62, `18px ${PS}`, def.color || '#ffd34d', 'center', true);
    c.font = `700 12px ${RB}`; const story = wrap(fmt(def.story), Math.min(380, LW - 260));
    story.forEach((l, i) => txt(l, LW / 2 + 40, 100 + i * 16, `700 12px ${RB}`, '#f2ecff', 'center', true));
    const ry = 112 + story.length * 16;
    c.font = `700 11px ${RB}`; const rules = wrap(coarse ? def.rulesTouch || def.rules : def.rules, Math.min(380, LW - 260));
    rr(LW / 2 + 40 - Math.min(200, (LW - 240) / 2), ry - 6, Math.min(400, LW - 240), rules.length * 15 + 14, 10, 'rgba(255,255,255,0.06)', 'rgba(255,211,77,0.4)', 1.2);
    rules.forEach((l, i) => txt(l, LW / 2 + 40, ry + 7 + i * 15, `700 11px ${RB}`, '#ffe9a8'));
    if (S.modeT > 0.5) txt(coarse ? 'НАЖМИ, ЧТОБЫ НАЧАТЬ' : 'НАЖМИ ИЛИ ПРОБЕЛ', LW / 2 + 40, 330, `9px ${PS}`, `rgba(255,255,255,${0.5 + 0.5 * Math.sin(T * 5)})`);
    if (S.modeT > 0.5) UI.push({ x: 0, y: 44, w: LW, h: LH - 44, fn: begin });
  }
  function countdown() {
    const n = 3 - Math.floor(S.modeT / 0.5);
    if (n <= 0) { S.mode = 'play'; S.modeT = 0; if (S.g.begin) S.g.begin(); sfx('ding'); return; }
    const f = (S.modeT % 0.5) / 0.5;
    c.save(); c.globalAlpha = 1 - f * 0.6; txt(String(n), LW / 2, LH / 2, `${48 + f * 30}px ${PS}`, '#ffd34d', 'center', true); c.restore();
    if (!S.cnt || S.cnt !== n) { S.cnt = n; sfx('tick'); }
  }
  function overScreen() {
    overlay(Math.min(0.85, S.modeT * 1.4));
    if (S.modeT < 0.4) return;
    const r = S.res, def = S.def;
    txt(r.win ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', LW / 2, 46, `18px ${PS}`, r.win ? '#9be08a' : '#ff6a7a', 'center', true);
    drawPlayer(LW / 2 - 175, 262, 100);
    txt(`${r.score}${def.unit ? ' ' + def.unit : ''}`, LW / 2 + 40, 94, `22px ${PS}`, '#fff', 'center', true);
    if (r.newBest) txt('НОВЫЙ РЕКОРД!', LW / 2 + 40, 122, `9px ${PS}`, '#ffd34d', 'center', true);
    else if (r.best != null) txt(`рекорд: ${r.best}${def.unit ? ' ' + def.unit : ''}`, LW / 2 + 40, 122, `700 11px ${RB}`, '#b9aed0');
    r.lines.slice(0, 3).forEach((l, i) => txt(l, LW / 2 + 40, 144 + i * 15, `700 11px ${RB}`, '#e6def5'));
    if (window.CHARS) CHARS.coin(c, 0.7, LW / 2 + 4, 200, 9, T * 3);
    txt(r.coins ? `+${r.coins} DanCoin` : 'без монет', LW / 2 + 18, 201, `11px ${PS}`, '#ffd85a', 'left');
    if (r.place) txt(`Место в рекордах: #${r.place}`, LW / 2 + 40, 222, `700 11px ${RB}`, '#ffd34d');
    if (window.CHARS) { c.save(); c.beginPath(); c.arc(LW / 2 - 70, 252, 14, 0, TAU); c.clip(); CHARS.avatar(c, def.host, LW / 2 - 70, 252, 14, { t: T }); c.restore(); }
    c.font = `700 10px ${RB}`; wrap(r.line, 250).slice(0, 2).forEach((l, i) => txt(l, LW / 2 - 50, 246 + i * 13, `700 10px ${RB}`, '#ffe9a8', 'left'));
    button(LW / 2 - 100, 290, 140, 38, 'ЕЩЁ РАЗ', () => { sfx('click'); start(def.id, S.opt); }, 'gold');
    button(LW / 2 + 52, 290, 130, 38, 'В ГОРОД', () => { sfx('click'); exit(); });
  }
  function pauseScreen() {
    overlay(0.7);
    txt('ПАУЗА', LW / 2, 110, `20px ${PS}`, '#fff', 'center', true);
    button(LW / 2 - 150, 170, 150, 42, 'ПРОДОЛЖИТЬ', () => { S.paused = false; sfx('click'); if (S.g.pause) S.g.pause(false); }, 'green');
    button(LW / 2 + 10, 170, 140, 42, 'ЗАКОНЧИТЬ', () => { S.paused = false; sfx('click'); S.g.over = true; finish(); });
    txt('Закончишь — очки засчитаются', LW / 2, 240, `700 11px ${RB}`, '#b9aed0');
  }

  function frame(ctx, lw, lh, dt, t) {
    c = ctx; LW = lw; T = t; UI.length = 0;
    if (!S.on) return;
    if (FX.stop > 0) { FX.stop -= dt; dt = 0; }
    if (S.paused) dt = 0;
    S.modeT += dt; updFX(dt);
    const g = S.g;
    if (S.mode === 'play') { g.update(dt); if (g.over) finish(); }
    else if (S.mode === 'over' && g.idle) g.idle(dt);
    const sx = FX.shake ? (rnd() - 0.5) * FX.shake : 0, sy = FX.shake ? (rnd() - 0.5) * FX.shake : 0;
    c.save(); c.translate(sx, sy); g.draw(); drawFX(); c.restore();
    if (FX.flash > 0) { c.fillStyle = `rgba(${FX.flashCol},${FX.flash * 0.45})`; c.fillRect(0, 0, LW, LH); }
    if (S.mode === 'play' || S.mode === 'count') { hud(); drawSay(dt); }
    if (S.mode === 'intro') introCard();
    if (S.mode === 'count') countdown();
    if (S.mode === 'over') overScreen();
    if (S.paused) pauseScreen();
  }
  function pointer(kind, x, y, type, id) {
    if (!S.on) return;
    if (kind === 'down') for (let i = UI.length - 1; i >= 0; i--) { const b = UI[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
    if (S.mode === 'play' && !S.paused && S.g.pointer) S.g.pointer(kind, x, y, type, id);
  }
  function key(e, down) {
    if (!S.on) return;
    if (down && (e.code === 'Escape' || e.code === 'KeyP')) { if (S.mode === 'play') { S.paused = !S.paused; sfx('click'); if (S.g.pause) S.g.pause(S.paused); } e.preventDefault(); return; }
    const act = e.code === 'Space' || e.code === 'Enter';
    if (down && S.paused) { if (act) { S.paused = false; if (S.g.pause) S.g.pause(false); } return; }
    if (down && S.mode === 'intro' && S.modeT > 0.5 && act) { e.preventDefault(); begin(); return; }
    if (down && S.mode === 'over' && S.modeT > 1 && e.code === 'Enter') { start(S.def.id, S.opt); return; }
    if (S.mode === 'play' && S.g.key) { if (S.g.key(e.code, down, e) !== false && /Arrow|Space/.test(e.code)) e.preventDefault(); }
  }
  return { hooks, REG, register, start, frame, pointer, key, stop: stopAll, get on() { return S.on; }, S, api,
    _test: { finish() { if (S.g) { S.g.over = true; finish(); } }, play() { S.mode = 'play'; S.modeT = 0; if (S.g.begin) S.g.begin(); } } };
})();
