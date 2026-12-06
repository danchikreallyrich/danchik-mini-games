// Danchik Mini Games — «15-й этаж»
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const app = $('#app'), canvas = $('#game'), ctx = canvas.getContext('2d');
  const FONT = '"Press Start 2P", monospace';
  const FONT2 = '"Rubik", system-ui, -apple-system, "Segoe UI", sans-serif';
  let W = 360, H = 640, SC = 1, DPR = 1;

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  function rnd() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
  const rand = (a, b) => a + rnd() * (b - a);
  const pick = arr => arr[Math.floor(rnd() * arr.length)];

  // ---------- Игрок ----------
  const P = { name: '', gender: 'm', style: 'chibi', lives: 3, hits: 0, deaths: 0, start: 0 };
  const fmt = s => s.replace(/\{name\}/g, P.name || 'друг');

  // ---------- Шутки ----------
  // Все игроки делят одну общую очередь шуток (порядок одинаковый у всех).
  // Каждый игрок берёт себе следующий кусок очереди через Firebase — поэтому
  // у разных игроков шутки разные, пока очередь не пройдена по кругу.
  // Без связи — случайные шутки без повторов внутри одной игры.
  const Jokes = (() => {
    const seeded = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const ORDER = {}; Object.keys(window.JOKES).forEach((k, i) => { ORDER[k] = shuffle(window.JOKES[k], seeded(1515 + i * 97)); });
    const BLOCK = { boss: 6, elevator: 2, general: 3, floor1: 2, floor2: 2, floor3: 2, death: 4, win: 1 };
    const blocks = {}, busy = {}, decks = {}, seen = new Set();
    function reserve(cats) {
      const want = {}; cats.forEach(c => { if (!busy[c] && !blocks[c]) { want[c] = BLOCK[c] || 2; busy[c] = true; } });
      const keys = Object.keys(want); if (!keys.length) return;
      const pr = net('reserveJokes', want);
      if (pr && pr.then) pr.then(st => { keys.forEach(c => { if (st && st[c] != null) blocks[c] = { s: st[c], n: want[c], used: 0 }; busy[c] = false; }); }).catch(() => keys.forEach(c => { busy[c] = false; }));
      else keys.forEach(c => { busy[c] = false; });
    }
    function next(cat) {
      const list = ORDER[cat], b = blocks[cat];
      while (b && b.used < b.n) {
        const j = list[(b.s + b.used++) % list.length];
        if (b.used >= b.n) { delete blocks[cat]; reserve([cat]); }
        if (!seen.has(j)) { seen.add(j); return fmt(j); }
      }
      if (!blocks[cat]) reserve([cat]);
      if (!decks[cat] || !decks[cat].length) { decks[cat] = shuffle(list.filter(j => !seen.has(j)), rnd); if (!decks[cat].length) decks[cat] = shuffle(list, rnd); }
      const j = decks[cat].pop(); seen.add(j); return fmt(j);
    }
    return { next, reserveAll: () => reserve(Object.keys(BLOCK)) };
  })();

  // ---------- Сеть (живая админка), если подключена ----------
  const net = (fn, ...a) => { try { const N = window.Net; if (N && N.enabled && N[fn]) return N[fn](...a); } catch (e) { console.warn(e); } };

  // ---------- Таймеры сцены (останавливаются на паузе) ----------
  let timers = [];
  const wait = s => new Promise(r => timers.push({ t: s, r }));

  // ---------- Данчик-подсказка поверх экрана ----------
  const Dan = (() => {
    const el = $('#dan'), txt = el.querySelector('.dan-text'), cv = $('#dan-cv'), c = cv.getContext('2d');
    let queue = [], cur = null, t = 0, gen = 0;
    function say(text, opts = {}) {
      return new Promise(res => { queue.push({ text, res, pos: opts.pos || 'top', gen }); if (!cur) next(); });
    }
    function next() {
      cur = queue.shift();
      if (!cur) { el.classList.remove('show'); return; }
      cur.i = 0; cur.acc = 0; cur.hold = 0; txt.textContent = '';
      el.classList.toggle('bottom', cur.pos === 'bottom');
      el.classList.add('show'); SFX.radio();
    }
    function finish() {
      const r = cur.res, g = cur.gen; cur = null; el.classList.remove('show');
      timers.push({ t: 0.25, r: () => { if (g === gen) r(); if (!cur) next(); } });
    }
    function skip() {
      if (!cur) return false;
      if (cur.i < cur.text.length) { cur.i = cur.text.length; txt.textContent = cur.text; } else finish();
      return true;
    }
    function clear() { gen++; queue = []; cur = null; el.classList.remove('show'); }
    function update(dt) {
      t += dt;
      if (cur) {
        if (cur.i < cur.text.length) {
          cur.acc += dt;
          while (cur.acc > 1 / 34 && cur.i < cur.text.length) { cur.acc -= 1 / 34; cur.i++; if (cur.i % 3 === 0) SFX.blip(); }
          txt.textContent = cur.text.slice(0, cur.i);
        } else {
          cur.hold += dt;
          if (cur.hold > 1.5 + cur.text.length * 0.032) finish();
        }
      }
      if (el.classList.contains('show')) {
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
        ART.drawDanchik(c, cv.width / 2, cv.height - 6, cv.height * 0.86, t, !!(cur && cur.i < cur.text.length));
      }
    }
    return { say, skip, clear, update, busy: () => !!cur || queue.length > 0 };
  })();

  // ---------- Эффекты ----------
  const FX = { shake: 0, mag: 0, flash: 0, flashCol: '#fff', scare: 0, scare0: 1, fade: 0, trans: null, parts: [] };
  const shake = (m, d) => { FX.mag = Math.max(FX.shake > 0 ? FX.mag : 0, m); FX.shake = Math.max(FX.shake, d); };
  const flash = (col, a) => { FX.flashCol = col; FX.flash = a; };
  function bigScare() { FX.scare = 0.8; FX.scare0 = 0.8; SFX.scare(); vibrate([250, 80, 350]); shake(10, 0.7); }
  function smallScare() { flash('#ff1030', 0.5); SFX.hit(); vibrate(170); shake(7, 0.35); }
  function burst(x, y, n, col, sp = 160, size = 3, g = 300) {
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = sp * (0.3 + rnd()); FX.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: 0.5 + rnd() * 0.6, max: 1.1, col, size, g }); }
  }
  function go(make) { if (FX.trans) return; FX.trans = { phase: 'out', t: 0, make }; }

  // ---------- Экраны (DOM) ----------
  function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }

  // ---------- Размеры ----------
  function resize() {
    const r = app.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    SC = r.width / 360; W = 360; H = Math.max(520, Math.round(r.height / SC));
    canvas.width = Math.round(r.width * DPR); canvas.height = Math.round(r.height * DPR);
    app.style.setProperty('--sc', SC);
    if (scene && scene.resize) scene.resize();
    const land = window.innerWidth > window.innerHeight && ('ontouchstart' in window) && window.innerHeight < 520;
    $('#rotate').classList.toggle('show', land);
  }

  // ---------- Текст ----------
  function txt(c, s, x, y, size, col, align = 'center', font = FONT, weight = '') {
    c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y);
  }
  function txtO(c, s, x, y, size, col, align = 'center', font = FONT, weight = '') {
    c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 3); c.strokeStyle = '#05030a'; c.strokeText(s, x, y);
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function wrap(c, text, maxW) {
    const words = text.split(' '), lines = []; let line = '';
    for (const w of words) { const test = line ? line + ' ' + w : w; if (c.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
    if (line) lines.push(line); return lines;
  }

  // ---------- Общие рисовалки ----------
  function drawHUD(c, label, lives, extra) {
    c.fillStyle = 'rgba(3,2,8,0.7)'; c.fillRect(0, 0, W, 40);
    c.fillStyle = '#ff2a3a'; c.fillRect(0, 39, W, 1);
    txtO(c, label, 10, 21, 10, '#fff', 'left');
    for (let i = 0; i < 3; i++) ART.drawHeart(c, W - 82 + i * 25, 12, 3, i < lives);
    if (extra) txtO(c, extra, W / 2 + 34, 21, 9, '#ffd34d', 'center');
  }
  // Значок касания: круг-«палец» с волнами
  function drawFinger(c, x, y, s, pressed) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const t = performance.now() / 1000;
    if (pressed) for (let i = 0; i < 2; i++) { const k = (t * 1.4 + i * 0.5) % 1; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 16 + k * 22, 0, 7); c.stroke(); }
    c.fillStyle = pressed ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)';
    c.beginPath(); c.arc(0, 0, pressed ? 14 : 16, 0, 7); c.fill();
    c.strokeStyle = '#120a18'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  function drawCard(c, t, title, sub, lines, icon) {
    c.fillStyle = 'rgba(4,2,10,0.86)'; c.fillRect(0, 0, W, H);
    const cy = H * 0.4;
    txtO(c, title, W / 2, cy - 130, 12, '#ff3b4e');
    txtO(c, sub, W / 2, cy - 100, 20, '#fff');
    icon && icon(c, W / 2, cy - 22, t);
    c.font = `500 16px ${FONT2}`;
    let y = cy + 54;
    lines.forEach(l => { wrap(c, l, W - 50).forEach(s => { txt(c, s, W / 2, y, 16, '#e8e4f0', 'center', FONT2, '500'); y += 22; }); y += 6; });
    if (Math.floor(t * 2.5) % 2 === 0) txtO(c, 'ТАПНИ, ЧТОБЫ НАЧАТЬ', W / 2, Math.min(H - 50, y + 40), 11, '#ffd34d');
  }

  // ---------- Сцены ----------
  let scene = null;
  function setScene(s) {
    timers = []; Dan.clear();
    if (scene && scene.exit) scene.exit();
    scene = s; if (s.enter) s.enter();
  }

  // Фон для меню
  class MenuBG {
    constructor() { this.t = 0; this.eyes = Array.from({ length: 14 }, () => ({ x: rand(20, 340), y: rand(80, 600), s: rand(0.6, 1.4), ph: rand(0, 10), sp: rand(0.15, 0.4) })); }
    update(dt) { this.t += dt; }
    draw(c) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c0712'); g.addColorStop(1, '#170a12'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.06 + Math.sin(this.t * 0.7) * 0.03; txt(c, '15', W / 2, H * 0.5, 200, '#ff2040'); c.globalAlpha = 1;
      this.eyes.forEach(e => {
        const v = Math.sin(this.t * e.sp + e.ph); if (v < 0.55) return;
        const a = (v - 0.55) / 0.45, y = e.y * H / 640;
        c.fillStyle = `rgba(255,30,50,${a * 0.85})`;
        c.fillRect(e.x - 7 * e.s, y, 4 * e.s, 3 * e.s); c.fillRect(e.x + 3 * e.s, y, 4 * e.s, 3 * e.s);
      });
      for (let i = 0; i < 3; i++) { if (rnd() < 0.02) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, rnd() * H, W, rand(2, 10)); } }
    }
  }

  // ---------- Лифт ----------
  class Elevator {
    constructor(o) { Object.assign(this, { from: 1, to: 1, glitch: false, story: null, jokes: ['elevator'], next: null }, o); this.t = 0; this.disp = this.from; this.doors = 0; this.light = 1; this.done = false; this.dark = 0; }
    enter() { SFX.ambientStart(this.glitch ? 1.4 : 1); net('update', { status: 'В лифте' }); this.run(); }
    async run() {
      SFX.doors();
      const ride = (async () => {
        await wait(0.8);
        const steps = this.to - this.from;
        for (let i = 1; i <= steps; i++) {
          const d = this.glitch ? Math.max(0.09, 0.5 - i * 0.045) : Math.max(0.6, 2.2 / steps);
          await wait(d); this.disp = this.from + i; SFX.tick();
          if (this.glitch && this.disp === 14) { this.dark = 1; SFX.ambientStop(); await wait(0.7); bigScare(); this.disp = 15; await wait(0.5); this.dark = 0; SFX.ambientStart(1.5); }
        }
      })();
      const talk = (async () => {
        await wait(0.5);
        if (this.story) for (const s of this.story) await Dan.say(fmt(s));
        for (const j of this.jokes) await Dan.say(Jokes.next(j));
      })();
      await Promise.all([ride, talk]);
      await wait(0.3);
      SFX.ding(); await wait(0.5); SFX.doors();
      this.opening = true; await wait(1.0);
      go(this.next);
    }
    update(dt) {
      this.t += dt;
      if (this.opening) this.doors = Math.min(1, this.doors + dt * 1.1);
      const flick = this.glitch ? 0.25 : 0.04;
      this.light = rnd() < flick ? rand(0.3, 0.7) : lerp(this.light, 1, dt * 6);
      if (this.glitch && this.disp >= 10) this.light *= 0.85;
    }
    down() { Dan.skip(); }
    draw(c) {
      const sh = this.opening ? 0 : Math.sin(this.t * 30) * 0.6;
      c.save(); c.translate(0, sh);
      // стены
      c.fillStyle = '#23232c'; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 40) { c.fillStyle = '#2b2b36'; c.fillRect(x + 2, 44, 36, H * 0.84 - 44); c.fillStyle = '#1a1a22'; c.fillRect(x + 38, 44, 2, H * 0.84 - 44); }
      // пол
      c.fillStyle = '#16141b'; c.fillRect(0, H * 0.84, W, H);
      for (let x = 0; x < W; x += 24) { c.fillStyle = '#1d1a23'; c.fillRect(x, H * 0.84, 12, H); }
      // дверной проём
      const dx = W * 0.17, dw = W * 0.66, dy = H * 0.3, dh = H * 0.54;
      c.fillStyle = '#05040a'; c.fillRect(dx, dy, dw, dh);
      if (this.doors > 0) {
        const g = c.createLinearGradient(0, dy, 0, dy + dh);
        g.addColorStop(0, this.glitch ? '#1a0306' : '#0a0c10'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(dx, dy, dw, dh);
        if (this.glitch) { c.fillStyle = 'rgba(255,20,40,0.8)'; c.fillRect(W / 2 - 40, dy + dh * 0.35, 8, 5); c.fillRect(W / 2 + 32, dy + dh * 0.35, 8, 5); }
      }
      const open = this.doors * dw / 2;
      c.fillStyle = '#4a4b57'; c.fillRect(dx - open, dy, dw / 2, dh); c.fillRect(dx + dw / 2 + open, dy, dw / 2, dh);
      c.fillStyle = '#5a5b68'; c.fillRect(dx - open + 6, dy + 6, dw / 2 - 12, dh - 12); c.fillRect(dx + dw / 2 + open + 6, dy + 6, dw / 2 - 12, dh - 12);
      c.fillStyle = '#2e2f38'; c.fillRect(dx + dw / 2 - 1 - open, dy, 2, dh); c.fillRect(dx + dw / 2 - 1 + open, dy, 2, dh);
      // рамка
      c.fillStyle = '#6a6b78'; c.fillRect(dx - 8, dy - 8, dw + 16, 8); c.fillRect(dx - 8, dy, 8, dh); c.fillRect(dx + dw, dy, 8, dh);
      // табло
      const iy = dy - 66;
      c.fillStyle = '#0a0a0e'; c.fillRect(W / 2 - 46, iy, 92, 46); c.fillStyle = '#3a3b46'; c.fillRect(W / 2 - 46, iy, 92, 3);
      const num = this.dark ? '' : (this.glitch && this.disp >= 12 && rnd() < 0.2 ? pick(['??', '1S', '51', '!!']) : String(this.disp));
      c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 12; txt(c, num, W / 2, iy + 25, 22, this.disp >= 15 ? '#ff1030' : '#ff5a3a'); c.restore();
      txt(c, '▲', W / 2 - 34, iy + 12, 8, '#ff5a3a');
      // кнопки
      c.fillStyle = '#3a3b46'; c.fillRect(W - 42, H * 0.46, 24, 110);
      for (let i = 0; i < 6; i++) { c.fillStyle = (i === 0 && this.glitch) ? '#ff2040' : '#c9c9d2'; c.beginPath(); c.arc(W - 30, H * 0.46 + 12 + i * 17, 5, 0, 7); c.fill(); }
      // герой (спиной)
      ART.drawHero(c, W / 2, H * 0.95, 70, P, { back: true, t: this.t });
      // свет
      c.fillStyle = `rgba(0,0,0,${clamp(1 - this.light, 0, 0.85)})`; c.fillRect(0, 0, W, H);
      if (this.glitch) { c.fillStyle = `rgba(255,0,30,${0.1 + 0.08 * Math.sin(this.t * 8)})`; c.fillRect(0, 0, W, H); }
      c.fillStyle = `rgba(255,250,220,${0.3 * this.light})`; c.fillRect(W / 2 - 80, 44, 160, 5);
      if (this.dark) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
      c.restore();
      drawHUD(c, this.glitch ? 'ЛИФТ ???' : 'ЛИФТ', P.lives);
    }
  }

  // ---------- Базовый этаж ----------
  class Floor {
    constructor(n, title, cat) { this.n = n; this.title = title; this.cat = cat; this.state = 'intro'; this.t = 0; this.st = 0; this.inv = 0; P.lives = 3; this.hitJokes = true; }
    enter() { SFX.ambientStart(1); net('update', { floor: this.n, floorName: this.title, lives: 3, status: 'Играет' }); }
    tryStart() {
      if (this.state === 'intro' && this.t > 0.5) { this.state = 'play'; this.st = 0; SFX.click(); this.onStart && this.onStart(); return true; }
      return false;
    }
    hurt(big) {
      if (this.inv > 0 || this.state !== 'play') return false;
      P.lives--; P.hits++; this.inv = 1.4;
      big ? bigScare() : smallScare();
      net('update', { lives: P.lives });
      if (P.lives <= 0) { this.state = 'dead'; gameOver(this); }
      else if (this.hitJokes && rnd() < 0.55) Dan.say(Jokes.next('death'));
      return true;
    }
    win(next) {
      if (this.state !== 'play') return; this.state = 'win'; this.wt = 0; SFX.win(); this.next = next;
      wait(1.6).then(() => go(next));
    }
    base(dt) { this.t += dt; if (this.state === 'play') this.st += dt; if (this.inv > 0) this.inv -= dt; }
    drawWin(c) { if (this.state === 'win') { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, H); txtO(c, 'ПРОЙДЕНО!', W / 2, H * 0.45, 22, '#7dff8a'); } }
  }

  // ---------- Этаж 1: Фонарик ----------
  class FlashFloor extends Floor {
    constructor() {
      super(1, 'Фонарик', 'floor1');
      this.room = this.buildRoom(); this.dark = document.createElement('canvas');
      this.light = { x: W / 2, y: H * 0.45 }; this.tgt = { x: W / 2, y: H * 0.45 };
      this.hero = { x: W / 2, y: H - 48 }; this.battery = 1; this.found = 0; this.hissT = 0; this.glint = 0; this.glintK = null;
      this.keys = []; let tries = 0;
      while (this.keys.length < 3 && tries++ < 500) {
        const k = { x: rand(36, W - 36), y: rand(90, H - 170), got: false, prog: 0 };
        if (this.keys.every(o => dist(o.x, o.y, k.x, k.y) > 110) && dist(k.x, k.y, this.hero.x, this.hero.y) > 160) this.keys.push(k);
      }
      while (this.keys.length < 3) this.keys.push({ x: rand(40, W - 40), y: rand(90, H * 0.5), got: false, prog: 0 });
      this.shadows = [this.newShadow(), this.newShadow()];
    }
    newShadow() { return { x: rand(30, W - 30), y: rand(60, 120), vx: 0, vy: 0, ret: 0, ph: rand(0, 6) }; }
    buildRoom() {
      const S = 2, c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
      const x = c.getContext('2d'); x.scale(S, S);
      const B = 4, hs = ART.hash;
      // пол из досок
      for (let j = 0; j < H; j += B) for (let i = 0; i < W; i += B) {
        const plank = Math.floor(j / 24), n = hs(i >> 2, j >> 2, 11);
        let col = plank % 2 ? '#3a2618' : '#432c1c'; if (n > 0.9) col = '#2d1d12'; if (j % 24 === 0) col = '#1a100a';
        if ((i + plank * 37) % 96 === 0) col = '#1a100a';
        x.fillStyle = col; x.fillRect(i, j, B, B);
      }
      // стена
      for (let j = 0; j < 64; j += B) for (let i = 0; i < W; i += B) { const n = hs(i >> 2, j >> 2, 12); x.fillStyle = ((i >> 2) + (j >> 2)) % 6 === 0 ? '#22302a' : n > 0.92 ? '#141c18' : '#2a3a33'; x.fillRect(i, j, B, B); }
      x.fillStyle = '#120c08'; x.fillRect(0, 60, W, 8);
      // надпись 15 и отпечатки
      x.fillStyle = '#6a0a14'; x.font = `22px ${FONT}`; x.textAlign = 'center'; x.fillText('15', W * 0.72, 44);
      [[60, 26], [76, 40], [290, 30]].forEach(([px, py]) => { x.fillStyle = '#4a0a12'; x.fillRect(px, py, 8, 10); [0, 3, 6].forEach(o => x.fillRect(px + o, py - 5, 2, 5)); });
      // мебель
      const rect = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
      rect(14, H * 0.3, 96, 150, '#3b3550'); rect(14, H * 0.3, 96, 34, '#e9e4dc'); rect(18, H * 0.3 + 40, 88, 106, '#5a4f78'); rect(14, H * 0.3 + 140, 96, 10, '#2a2238');
      rect(W - 96, 70, 82, 120, '#2a1c12'); rect(W - 92, 76, 36, 108, '#3a281a'); rect(W - 52, 76, 34, 108, '#3a281a'); rect(W - 58, 120, 4, 14, '#c9a24a'); rect(W - 52, 120, 4, 14, '#c9a24a');
      rect(W * 0.42, H * 0.46, 90, 50, '#4a3020'); rect(W * 0.42 + 4, H * 0.46 + 50, 8, 26, '#2a1a10'); rect(W * 0.42 + 78, H * 0.46 + 50, 8, 26, '#2a1a10');
      rect(W * 0.3, H * 0.7, 140, 70, '#5a1420'); rect(W * 0.3 + 8, H * 0.7 + 8, 124, 54, '#7a2030');
      // мишка
      rect(W * 0.78, H * 0.62, 22, 22, '#7a5230'); rect(W * 0.78 - 4, H * 0.62 - 4, 8, 8, '#7a5230'); rect(W * 0.78 + 18, H * 0.62 - 4, 8, 8, '#7a5230'); rect(W * 0.78 + 6, H * 0.62 + 8, 3, 3, '#000'); rect(W * 0.78 + 13, H * 0.62 + 8, 3, 3, '#000');
      return c;
    }
    onStart() { wait(1.0).then(() => Dan.say(Jokes.next('floor1'))); }
    move(p) { if (this.state === 'play') { this.tgt.x = clamp(p.x, 10, W - 10); this.tgt.y = clamp(p.y - 80, 44, H - 20); } }
    down(p) { if (this.tryStart()) return; this.move(p); }
    update(dt) {
      this.base(dt);
      if (this.state !== 'play') return;
      const L = this.light; L.x = lerp(L.x, this.tgt.x, Math.min(1, dt * 16)); L.y = lerp(L.y, this.tgt.y, Math.min(1, dt * 16));
      this.battery -= dt / 55;
      const R = this.radius();
      if (this.battery <= 0) { this.battery = 1; Dan.say('Батарейка села! Я вставил новую. Последнюю. Наверное.'); this.hurt(false); this.shadows.forEach(s => { s.y = rand(60, 110); }); }
      // ключи
      this.keys.forEach(k => {
        if (k.got) return;
        if (dist(L.x, L.y, k.x, k.y) < R * 0.45) { k.prog += dt / 0.4; if (k.prog >= 1) { k.got = true; this.found++; SFX.key(); vibrate(40); burst(k.x, k.y, 18, '#ffd34d', 120, 3, 100); if (this.found === 1) { this.shadows.push(this.newShadow()); wait(0.6).then(() => Dan.say(Jokes.next('general'))); } if (this.found === 3) this.win(() => new Elevator({ from: 1, to: 2, jokes: ['elevator'], next: () => new FreezeFloor() })); } }
        else k.prog = Math.max(0, k.prog - dt * 2);
      });
      // подсказка-блик
      this.glint -= dt;
      if (this.glint <= 0) { this.glint = 2.4; const left = this.keys.filter(k => !k.got); this.glintK = left.length ? pick(left) : null; this.glintT = 0.5; }
      if (this.glintT > 0) this.glintT -= dt;
      // тени
      this.hissT -= dt;
      const sp = 20 + this.found * 7 + this.st * 0.15;
      this.shadows.forEach(s => {
        s.ph += dt * 3;
        const lit = dist(L.x, L.y, s.x, s.y) < R * 0.9;
        if (lit && s.ret <= 0) { s.ret = 1.0; if (this.hissT <= 0) { SFX.hiss(); this.hissT = 1.2; } }
        if (s.ret > 0) {
          s.ret -= dt; const a = Math.atan2(s.y - L.y, s.x - L.x); s.vx = Math.cos(a) * 140; s.vy = Math.sin(a) * 140;
        } else {
          const a = Math.atan2(this.hero.y - 20 - s.y, this.hero.x - s.x); s.vx = Math.cos(a) * sp + Math.sin(s.ph) * 12; s.vy = Math.sin(a) * sp;
        }
        s.x = clamp(s.x + s.vx * dt, 10, W - 10); s.y = clamp(s.y + s.vy * dt, 50, H - 20);
        if (dist(s.x, s.y, this.hero.x, this.hero.y - 20) < 26) {
          if (this.hurt(this.n === 1 && P.hits === 0)) { this.shadows.forEach(o => { o.y = rand(55, 110); o.x = rand(30, W - 30); o.ret = 0; }); }
        }
      });
    }
    radius() { const base = 64; return this.battery < 0.2 ? base * (0.75 + rnd() * 0.3) : base; }
    draw(c) {
      c.imageSmoothingEnabled = false;
      c.drawImage(this.room, 0, 0, W, H);
      // ключи
      this.keys.forEach(k => { if (!k.got) this.drawKey(c, k.x, k.y); });
      // тени (видны только в свете)
      this.shadows.forEach(s => this.drawShadow(c, s, true));
      // герой
      ART.drawHero(c, this.hero.x, this.hero.y, 44, P, { back: true, t: this.t });
      // темнота
      const S = 2, d = this.dark; if (d.width !== W * S || d.height !== H * S) { d.width = W * S; d.height = H * S; }
      const x = d.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(2,1,5,0.975)'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'destination-out';
      if (this.state !== 'intro') {
        const L = this.light, R = this.radius();
        x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath();
        const hx = this.hero.x, hy = this.hero.y - 30, a = Math.atan2(L.y - hy, L.x - hx), pa = a + Math.PI / 2;
        x.moveTo(hx + Math.cos(pa) * 4, hy + Math.sin(pa) * 4); x.lineTo(L.x + Math.cos(pa) * R * 0.8, L.y + Math.sin(pa) * R * 0.8);
        x.lineTo(L.x - Math.cos(pa) * R * 0.8, L.y - Math.sin(pa) * R * 0.8); x.lineTo(hx - Math.cos(pa) * 4, hy - Math.sin(pa) * 4); x.fill();
        const g = x.createRadialGradient(L.x, L.y, R * 0.2, L.x, L.y, R);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.beginPath(); x.arc(L.x, L.y, R, 0, 7); x.fill();
      }
      const g2 = x.createRadialGradient(this.hero.x, this.hero.y - 20, 4, this.hero.x, this.hero.y - 20, 46);
      g2.addColorStop(0, 'rgba(0,0,0,0.75)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.beginPath(); x.arc(this.hero.x, this.hero.y - 20, 46, 0, 7); x.fill();
      c.imageSmoothingEnabled = true; c.drawImage(d, 0, 0, W, H);
      // тёплый оттенок света
      if (this.state !== 'intro') { const L = this.light; c.fillStyle = 'rgba(255,220,140,0.07)'; c.beginPath(); c.arc(L.x, L.y, this.radius() * 0.9, 0, 7); c.fill(); }
      // глаза теней в темноте
      this.shadows.forEach(s => { const a = 0.45 + Math.sin(this.t * 5 + s.ph) * 0.2; c.fillStyle = `rgba(255,30,50,${a})`; c.fillRect(s.x - 6, s.y - 16, 4, 3); c.fillRect(s.x + 2, s.y - 16, 4, 3); });
      // блик ключа
      if (this.glintK && this.glintT > 0 && !this.glintK.got) { const k = this.glintK, a = Math.sin(this.glintT / 0.5 * Math.PI); c.fillStyle = `rgba(255,230,120,${a * 0.9})`; c.fillRect(k.x - 1, k.y - 8, 2, 16); c.fillRect(k.x - 8, k.y - 1, 16, 2); }
      // прогресс подбора
      this.keys.forEach(k => { if (!k.got && k.prog > 0) { c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(k.x, k.y, 18, -Math.PI / 2, -Math.PI / 2 + k.prog * 6.283); c.stroke(); } });
      // HUD
      drawHUD(c, 'ЭТАЖ 1', P.lives, `🔑${this.found}/3`);
      c.fillStyle = '#222'; c.fillRect(10, 46, 80, 8); c.fillStyle = this.battery < 0.25 ? '#ff3b4e' : '#7dff8a'; c.fillRect(11, 47, 78 * clamp(this.battery, 0, 1), 6);
      txt(c, 'батарея', 96, 51, 9, '#aaa', 'left', FONT2, '500');
      if (this.inv > 0 && Math.floor(this.inv * 10) % 2) { c.fillStyle = 'rgba(255,0,30,0.12)'; c.fillRect(0, 0, W, H); }
      if (this.state === 'intro') drawCard(c, this.t, 'ЭТАЖ 1', 'ФОНАРИК', ['Води пальцем по экрану — фонарик светит чуть ВЫШЕ пальца.', 'Найди 3 ключа: подержи свет на ключе.', 'Свети на тени — они боятся света.'], (cc, x, y, t) => {
        const fx = x + Math.cos(t * 2) * 40, fy = y + 10 + Math.sin(t * 2) * 12;
        cc.fillStyle = 'rgba(255,230,150,0.35)'; cc.beginPath(); cc.arc(fx, fy - 46, 26, 0, 7); cc.fill(); drawFinger(cc, fx, fy - 10, 1, true);
      });
      this.drawWin(c);
    }
    drawKey(c, x, y) {
      c.fillStyle = '#f2c14e'; c.fillRect(x - 9, y - 6, 8, 8); c.fillStyle = '#3a2618'; c.fillRect(x - 7, y - 4, 4, 4);
      c.fillStyle = '#f2c14e'; c.fillRect(x - 1, y - 3, 12, 3); c.fillRect(x + 6, y, 3, 4); c.fillRect(x + 2, y, 2, 3);
    }
    drawShadow(c, s) {
      c.fillStyle = '#050208';
      const wob = Math.sin(s.ph) * 2;
      c.beginPath(); c.ellipse(s.x, s.y - 8, 13, 22, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(s.x, s.y - 30, 10, 0, 7); c.fill();
      c.fillRect(s.x - 20 + wob, s.y - 20, 6, 26); c.fillRect(s.x + 14 - wob, s.y - 20, 6, 26);
      c.fillStyle = '#fff'; c.fillRect(s.x - 6, s.y - 33, 4, 3); c.fillRect(s.x + 2, s.y - 33, 4, 3);
    }
  }

  // ---------- Этаж 2: Не двигайся ----------
  class FreezeFloor extends Floor {
    constructor() { super(2, 'Не двигайся', 'floor2'); this.prog = 0; this.walk = 0; this.w = { state: 'away', t: 2.5, lookT: 0 }; this.stepT = 0; this.caughtN = 0; this.mid = false; this.holding = false; this.keyHold = false; }
    onStart() { wait(0.8).then(() => Dan.say(Jokes.next('floor2'))); }
    down() { if (this.tryStart()) return; }
    key(k, d) { if (k === ' ' || k === 'ArrowUp') this.keyHold = d; }
    update(dt) {
      this.base(dt);
      if (this.state !== 'play') return;
      const held = touches.size > 0 || this.keyHold; this.holding = held;
      const w = this.w;
      if (w.state === 'away') {
        w.t -= dt; if (w.t <= 0) { w.state = 'warn'; w.t = Math.max(0.45, 0.8 - this.prog * 0.35); SFX.warn(); }
      } else if (w.state === 'warn') {
        w.t -= dt; if (w.t <= 0) {
          if (this.prog > 0.35 && rnd() < 0.25) { w.state = 'away'; w.t = rand(0.8, 2.0); w.fake = 1.2; }
          else { w.state = 'look'; w.t = rand(1.3, 2.3); w.lookT = 0; SFX.turn(); }
        }
      } else if (w.state === 'look') {
        w.lookT += dt; w.t -= dt;
        if (held && w.lookT > 0.22) this.caught();
        else if (w.t <= 0) { w.state = 'away'; w.t = rand(1.5, 3.6) * (1 - this.prog * 0.35); }
      } else if (w.state === 'gotcha') { w.t -= dt; if (w.t <= 0) { w.state = 'away'; w.t = rand(1.6, 2.6); } }
      if (w.fake > 0) w.fake -= dt;
      if (held && (w.state === 'away' || w.state === 'warn')) {
        this.prog = Math.min(1, this.prog + dt * 0.075); this.walk += dt;
        this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.34; SFX.step(); }
      }
      if (!this.mid && this.prog > 0.5) { this.mid = true; Dan.say(Jokes.next('floor2')); }
      if (this.prog >= 1) this.win(() => new Elevator({ from: 2, to: 3, jokes: ['general'], next: () => new RunnerFloor() }));
    }
    caught() {
      this.caughtN++;
      if (this.hurt(this.caughtN === 1)) { this.prog = Math.max(0, this.prog - 0.22); this.w.state = 'gotcha'; this.w.t = 1.2; }
    }
    draw(c) {
      const f = 1 + this.prog * 1.9, look = this.w.state === 'look' || this.w.state === 'gotcha';
      const cx = W / 2, cy = H * 0.33, fw = 64 * f, fh = 104 * f;
      const L = cx - fw / 2, R = cx + fw / 2, T = cy - fh * 0.6, Bm = cy + fh * 0.4;
      c.fillStyle = '#0d1414'; c.fillRect(0, 0, W, H);
      const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
      poly([0, 0, W, 0, R, T, L, T], '#101a1a');
      poly([0, 0, L, T, L, Bm, 0, H], '#1b2a28');
      poly([W, 0, R, T, R, Bm, W, H], '#182624');
      poly([0, H, L, Bm, R, Bm, W, H], '#202224');
      // полосы пола и стен
      const N = 9, ph = (this.walk * 1.6) % 1;
      for (let i = 0; i < N; i++) {
        const d = (i + ph) / N, e = d * d;
        const y = lerp(Bm, H, e), xl = lerp(L, 0, e), xr = lerp(R, W, e);
        c.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.25)'; c.fillRect(xl, y, xr - xl, Math.max(1, 6 * e));
        const yt = lerp(T, 0, e);
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(xl, yt, Math.max(1, 3 * e), y - yt); c.fillRect(xr - Math.max(1, 3 * e), yt, Math.max(1, 3 * e), y - yt);
        if (i % 3 === 0) { const lw = (xr - xl) * 0.2; c.fillStyle = `rgba(220,255,240,${0.12 + (rnd() < 0.03 ? 0.2 : 0)})`; c.fillRect(cx - lw / 2, yt + 2, lw, Math.max(1, 4 * e)); }
      }
      // конец коридора
      c.fillStyle = '#020303'; c.fillRect(L, T, fw, fh);
      c.fillStyle = '#3a1010'; c.fillRect(L + fw * 0.3, T + fh * 0.08, fw * 0.4, fh * 0.06);
      txt(c, 'EXIT', cx, T + fh * 0.11, Math.max(5, 5 * f), '#ff4050');
      // смотритель
      this.drawWatcher(c, cx, Bm - 2, fh * 0.82, look);
      // красный оттенок
      if (look) { c.fillStyle = `rgba(255,0,30,${0.14 + Math.sin(this.t * 10) * 0.05})`; c.fillRect(0, 0, W, H); }
      // герой
      const walking = this.holding && !look;
      ART.drawHero(c, W / 2, H - 70, 74, P, { back: true, t: this.walk, walking });
      // индикатор
      let label = 'ДЕРЖИ ПАЛЕЦ — ИДИ', col = '#2fae5a';
      if (this.w.state === 'warn') { label = 'ОСТОРОЖНО…'; col = '#c9a21a'; }
      if (look) { label = 'СТОЙ! НЕ ДВИГАЙСЯ!'; col = '#d41a32'; }
      if (this.state === 'play') {
        c.fillStyle = col; c.beginPath(); c.roundRect(30, H - 46, W - 60, 34, 17); c.fill();
        txtO(c, label, W / 2, H - 29, 10, '#fff');
      }
      if (this.w.fake > 0) txtO(c, 'ХА, ОБМАНУЛ', cx, T - 14, 9, '#ffd34d');
      // прогресс
      drawHUD(c, 'ЭТАЖ 2', P.lives);
      c.fillStyle = '#222'; c.fillRect(10, 46, W - 20, 8); c.fillStyle = '#7dff8a'; c.fillRect(11, 47, (W - 22) * this.prog, 6);
      txt(c, 'до двери ' + Math.floor(this.prog * 100) + '%', W - 12, 64, 10, '#aaa', 'right', FONT2, '500');
      if (this.state === 'intro') drawCard(c, this.t, 'ЭТАЖ 2', 'НЕ ДВИГАЙСЯ', ['Держи палец на экране — идёшь. Отпусти — стоишь.', 'Когда тень оборачивается — СРАЗУ отпусти!', 'Перед поворотом она дёргается и появляется «!».'], (cc, x, y, t) => {
        const pr = Math.floor(t * 1.2) % 2 === 0; drawFinger(cc, x, y + 4, 1.1, pr);
        txtO(cc, pr ? 'ИДЁШЬ' : 'СТОИШЬ', x, y - 40, 10, pr ? '#7dff8a' : '#ff5a6a');
      });
      this.drawWin(c);
    }
    drawWatcher(c, x, by, h, look) {
      const w = this.w, tw = w.state === 'warn' ? (rnd() - 0.5) * h * 0.06 : 0;
      c.save(); c.translate(x + tw, by);
      const u = h / 100;
      c.fillStyle = '#000';
      c.fillRect(-9 * u, -78 * u, 18 * u, 60 * u);
      c.fillRect(-8 * u, -18 * u, 6 * u, 18 * u); c.fillRect(2 * u, -18 * u, 6 * u, 18 * u);
      c.fillRect(-15 * u, -74 * u, 6 * u, 46 * u); c.fillRect(9 * u, -74 * u, 6 * u, 46 * u);
      c.beginPath(); c.arc(0, -88 * u, 11 * u, 0, 7); c.fill();
      if (look) {
        c.fillStyle = '#ff1030'; c.shadowColor = '#ff1030'; c.shadowBlur = 10;
        c.fillRect(-7 * u, -92 * u, 4 * u, 3 * u); c.fillRect(3 * u, -92 * u, 4 * u, 3 * u); c.shadowBlur = 0;
        c.fillStyle = '#eee'; c.fillRect(-6 * u, -83 * u, 12 * u, 2 * u);
        for (let i = -5; i < 6; i += 2) c.fillRect(i * u, -84 * u, 1 * u, 3 * u);
      } else if (w.state === 'warn') {
        c.fillStyle = '#ff1030'; c.fillRect(5 * u, -92 * u, 3 * u, 3 * u);
        txtO(c, '!', 0, -110 * u, Math.max(10, 14 * u), '#ffd34d');
      }
      c.restore();
    }
  }

  // ---------- Этаж 3: Коридор (раннер) ----------
  class RunnerFloor extends Floor {
    constructor() {
      super(3, 'Коридор', 'floor3'); this.hitJokes = false;
      this.lanes = [W * 0.25, W * 0.5, W * 0.75]; this.lane = 1; this.hx = this.lanes[1];
      this.d = 0; this.goal = 7000; this.obs = []; this.nextSpawn = 520; this.scroll = 0; this.lastFree = 1; this.mid = false; this.tapFx = [];
    }
    onStart() { Dan.say(Jokes.next('floor3')); }
    down(p) {
      if (this.tryStart()) return;
      if (this.state !== 'play') return;
      this.shift(p.x < W / 2 ? -1 : 1); this.tapFx.push({ x: p.x < W / 2 ? 0 : 1, t: 0.25 });
    }
    key(k, d) { if (!d) return; if (k === 'ArrowLeft') this.shift(-1); if (k === 'ArrowRight') this.shift(1); }
    shift(s) { const n = clamp(this.lane + s, 0, 2); if (n !== this.lane) { this.lane = n; SFX.lane(); } }
    update(dt) {
      this.base(dt);
      this.tapFx.forEach(f => f.t -= dt); this.tapFx = this.tapFx.filter(f => f.t > 0);
      if (this.state !== 'play') return;
      const pr = this.d / this.goal, sp = this.st < 2.2 ? 150 : 230 + pr * 120;
      this.d += sp * dt; this.scroll += sp * dt;
      this.hx = lerp(this.hx, this.lanes[this.lane], Math.min(1, dt * 22));
      // появление препятствий
      if (Dan.busy()) this.nextSpawn = Math.max(this.nextSpawn, this.d + 120);
      if (this.st > 2.2 && this.d < this.goal - 500 && this.d >= this.nextSpawn) {
        const two = pr > 0.25 && rnd() < 0.55;
        let free = Math.floor(rnd() * 3);
        if (Math.abs(free - this.lastFree) > 1 && rnd() < 0.6) free = 1;
        this.lastFree = free;
        const lanes = [0, 1, 2].filter(l => l !== free);
        const blocked = two ? lanes : [pick(lanes)];
        blocked.forEach(l => this.obs.push({ lane: l, y: -40, type: pick(['hand', 'pit', 'bar']), ph: rand(0, 6), hit: false }));
        this.nextSpawn = this.d + Math.max(190, 300 - pr * 120);
      }
      const hy = H - 120;
      this.obs.forEach(o => {
        o.y += sp * dt; o.ph += dt * 6;
        if (!o.hit && Math.abs(o.y - (hy - 10)) < 26 && Math.abs(this.lanes[o.lane] - this.hx) < 34) { if (this.hurt(false)) o.hit = true; }
      });
      this.obs = this.obs.filter(o => o.y < H + 60);
      if (!this.mid && pr > 0.5) { this.mid = true; Dan.say('Передышка! ' + Jokes.next('floor3')); }
      if (this.d >= this.goal) this.win(() => new Elevator({ from: 3, to: 15, glitch: true, story: STORY.toBoss, jokes: ['boss'], next: () => new BossScene(15) }));
    }
    draw(c) {
      c.fillStyle = '#121016'; c.fillRect(0, 0, W, H);
      const off = this.scroll % 48;
      for (let y = -48; y < H + 48; y += 48) for (let x = 30; x < W - 30; x += 50) {
        const k = (Math.floor((y - off + this.scroll) / 48) + Math.floor(x / 50)) % 2;
        c.fillStyle = k ? '#1d1a22' : '#17151c'; c.fillRect(x, y + off, 50, 48);
      }
      // стены
      c.fillStyle = '#2a1f26'; c.fillRect(0, 0, 30, H); c.fillRect(W - 30, 0, 30, H);
      const off2 = this.scroll % 180;
      for (let y = -180; y < H + 180; y += 180) {
        c.fillStyle = '#3a141c'; c.fillRect(4, y + off2 + 40, 22, 70); c.fillRect(W - 26, y + off2 + 130, 22, 70);
        c.fillStyle = 'rgba(255,240,200,0.3)'; c.fillRect(0, y + off2 + 10, 30, 4); c.fillRect(W - 30, y + off2 + 100, 30, 4);
      }
      // линии полос
      c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(W * 0.375 - 1, 0, 2, H); c.fillRect(W * 0.625 - 1, 0, 2, H);
      // препятствия
      this.obs.forEach(o => this.drawObs(c, this.lanes[o.lane], o.y, o));
      // герой
      if (!(this.inv > 0 && Math.floor(this.inv * 12) % 2)) ART.drawHero(c, this.hx, H - 110, 58, P, { back: true, t: this.t * 1.4, walking: this.state === 'play' });
      // зоны тапа
      if (this.state === 'play') {
        [0, 1].forEach(i => {
          const a = this.tapFx.find(f => f.x === i) ? 0.35 : 0.12;
          c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.roundRect(i ? W - 84 : 14, H - 66, 70, 50, 14); c.fill();
          txtO(c, i ? '▶' : '◀', i ? W - 49 : 49, H - 40, 18, '#fff');
        });
      }
      drawHUD(c, 'ЭТАЖ 3', P.lives);
      const pr = clamp(this.d / this.goal, 0, 1);
      c.fillStyle = '#222'; c.fillRect(10, 46, W - 20, 8); c.fillStyle = '#7dff8a'; c.fillRect(11, 47, (W - 22) * pr, 6);
      if (this.inv > 0 && Math.floor(this.inv * 10) % 2) { c.fillStyle = 'rgba(255,0,30,0.12)'; c.fillRect(0, 0, W, H); }
      if (this.state === 'intro') drawCard(c, this.t, 'ЭТАЖ 3', 'КОРИДОР', ['Тапай по ЛЕВОЙ или ПРАВОЙ половине экрана — герой перебегает в соседнюю полосу.', 'Не врезайся в руки, ямы и завалы!'], (cc, x, y, t) => {
        const side = Math.floor(t * 1.5) % 2; drawFinger(cc, side ? x + 70 : x - 70, y + 8, 0.9, true);
        txtO(cc, '◀', x - 70, y - 40, 16, side ? '#555' : '#fff'); txtO(cc, '▶', x + 70, y - 40, 16, side ? '#fff' : '#555');
        cc.fillStyle = 'rgba(255,255,255,0.25)'; cc.fillRect(x - 1, y - 60, 2, 100);
      });
      this.drawWin(c);
    }
    drawObs(c, x, y, o) {
      if (o.type === 'pit') {
        c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, 34, 18, 0, 0, 7); c.fill();
        c.fillStyle = '#ff2a3a'; c.fillRect(x - 9, y - 3, 5, 3); c.fillRect(x + 4, y - 3, 5, 3);
      } else if (o.type === 'bar') {
        c.fillStyle = '#5a3a22'; c.fillRect(x - 36, y - 14, 72, 10); c.fillRect(x - 36, y + 2, 72, 10);
        c.fillStyle = '#3a2414'; c.fillRect(x - 30, y - 20, 8, 36); c.fillRect(x + 22, y - 20, 8, 36);
        c.fillStyle = '#c9c9c9'; c.fillRect(x - 6, y - 12, 3, 3); c.fillRect(x + 10, y + 4, 3, 3);
      } else {
        c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y + 12, 24, 8, 0, 0, 7); c.fill();
        const r = Math.sin(o.ph) * 4;
        c.fillStyle = '#0b0710'; c.fillRect(x - 7, y - 16 + r, 14, 30);
        for (let i = 0; i < 4; i++) c.fillRect(x - 8 + i * 5, y - 28 + r + (i === 0 || i === 3 ? 4 : 0), 3, 14);
        c.fillRect(x + 8, y - 12 + r, 6, 4);
      }
    }
  }

  // ---------- Босс: Анон-15 ----------
  const EYES = [[0.40, 0.21, 9], [0.60, 0.21, 9], [0.50, 0.09, 7], [0.28, 0.42, 7], [0.72, 0.42, 7], [0.18, 0.56, 6], [0.82, 0.56, 6], [0.36, 0.55, 7], [0.64, 0.55, 7], [0.26, 0.70, 6], [0.74, 0.70, 6], [0.42, 0.80, 6], [0.58, 0.80, 6], [0.09, 0.74, 6], [0.91, 0.74, 6]];
  class BossScene {
    constructor(startHP = 15) {
      this.hp = startHP; this.startHP = startHP; this.phase = startHP > 10 ? 1 : startHP > 5 ? 2 : 3;
      this.t = 0; this.state = 'intro'; this.inv = 0; P.lives = 3;
      this.bw = 340; this.bh = Math.round(Math.min(H * 0.55, 360)); this.body = ART.makeBoss(this.bw, this.bh);
      this.by0 = 46; this.by = -this.bh; this.hero = { x: W / 2, tx: W / 2, y: H - 58 };
      this.eyes = EYES.map(([fx, fy, r], i) => ({ fx, fy, r: r * 1.15, alive: true, open: 0, opening: false, hp: 0, flash: 0, i }));
      const dead = 15 - startHP; const order = this.eyes.slice().sort(() => rnd() - 0.5); for (let i = 0; i < dead; i++) order[i].alive = false;
      this.deco = this.makeDeco();
      this.bullets = []; this.orbs = []; this.claws = []; this.lasers = [];
      this.fireT = 0.3; this.orbT = 1.5; this.clawT = 3; this.laserT = 3; this.openT = 0.5; this.mouth = 0; this.roar = 0; this.keyDir = 0; this.shotN = 0;
    }
    makeDeco() {
      const c = this.body.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = []; let tries = 0;
      while (out.length < 34 && tries++ < 4000) {
        const x = Math.floor(rnd() * c.width), y = Math.floor(rnd() * c.height);
        if (d[(y * c.width + x) * 4 + 3] > 0 && this.eyes.every(e => dist(e.fx * c.width, e.fy * c.height, x, y) > 22) && out.every(o => dist(o.x, o.y, x, y) > 14)) out.push({ x, y, r: rand(2, 3.6), ph: rand(0, 20), sp: rand(0.5, 1.5) });
      }
      return out;
    }
    enter() { SFX.ambientStop(); SFX.roar(); shake(8, 1.4); net('update', { floor: 15, floorName: 'Анон-15', lives: 3, status: 'Бой с боссом' }); }
    exit() { SFX.bossStop(); SFX.heartStop(); }
    bx() { return W / 2 - this.bw / 2; }
    eyePos(e) { return { x: this.bx() + e.fx * this.bw, y: this.by + e.fy * this.bh }; }
    down(p) {
      if (this.state === 'intro' && this.t > 1.6) { this.state = 'roar'; this.roar = 0.4; this.openT = 0.8; SFX.click(); SFX.bossStart(); this.setTempo(); Dan.say(Jokes.next('boss')); return; }
      if (this.state === 'roar') Dan.skip();
    }
    move(p, id, dx) { if (this.state === 'fight' || this.state === 'roar') this.hero.tx = clamp(this.hero.tx + dx * 1.5, 18, W - 18); }
    key(k, d) { if (k === 'ArrowLeft') this.keyDir = d ? -1 : (this.keyDir === -1 ? 0 : this.keyDir); if (k === 'ArrowRight') this.keyDir = d ? 1 : (this.keyDir === 1 ? 0 : this.keyDir); }
    setTempo() { SFX.bossTempo([0, 100, 118, 140][this.phase]); if (this.phase === 3) SFX.heartStart(96); }
    update(dt) {
      this.t += dt; if (this.inv > 0) this.inv -= dt; this.mouth = Math.max(0, this.mouth - dt * 2.5);
      if (this.state !== 'dying') this.by = lerp(this.by, this.by0, Math.min(1, dt * 2.8));
      const h = this.hero; if (this.keyDir) h.tx = clamp(h.tx + this.keyDir * 260 * dt, 18, W - 18);
      h.x = lerp(h.x, h.tx, Math.min(1, dt * 20));
      this.eyes.forEach(e => { if (e.opening) e.open = Math.min(1, e.open + dt * 3.5); if (e.flash > 0) e.flash -= dt; });
      if (this.state === 'dying') return this.updDying(dt);
      if (this.state === 'roar') { this.roar -= dt; if (this.roar <= 0 && !Dan.busy()) { this.state = 'fight'; } this.updBullets(dt); return; }
      if (this.state !== 'fight') return;
      // глаза-мишени
      const want = this.phase === 1 ? 1 : this.phase === 2 ? 2 : (this.hp <= 2 ? this.hp : 3);
      const openN = this.eyes.filter(e => e.alive && e.opening).length;
      this.openT -= dt;
      if (openN < want && this.openT <= 0) {
        const c = this.eyes.filter(e => e.alive && !e.opening);
        if (c.length) {
          const a = pick(c), b = pick(c), ex = e => this.eyePos(e).x;
          const e = Math.abs(ex(a) - h.x) > Math.abs(ex(b) - h.x) ? a : b;
          e.opening = true; e.open = 0; e.hp = [0, 5, 6, 6][this.phase]; this.openT = 0.6; SFX.tick();
        }
      }
      // стрельба светом
      this.fireT -= dt;
      if (this.fireT <= 0) { this.fireT = 0.16; this.bullets.push({ x: h.x, y: h.y - 40 }); if (this.shotN++ % 2 === 0) SFX.shoot(); }
      this.updBullets(dt);
      // атаки
      const P1 = this.phase;
      this.orbT -= dt;
      if (this.orbT <= 0) {
        this.orbT = [0, 1.15, 0.9, 0.75][P1];
        const src = pick(this.eyes.filter(e => e.alive && e.opening).map(e => this.eyePos(e)).concat([{ x: W / 2, y: this.by + this.bh * 0.34 }]));
        const tx = h.x + rand(-50, 50), ty = h.y, a = Math.atan2(ty - src.y, tx - src.x), v = [0, 150, 185, 215][P1];
        this.orbs.push({ x: src.x, y: src.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ph: rand(0, 6) }); this.mouth = 1;
        if (P1 === 3 && rnd() < 0.4) { const a2 = a + rand(0.25, 0.4) * (rnd() < 0.5 ? -1 : 1); this.orbs.push({ x: src.x, y: src.y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v, ph: 0 }); }
      }
      if (P1 >= 2) {
        this.clawT -= dt;
        if (this.clawT <= 0) { this.clawT = P1 === 2 ? 3.0 : 2.5; this.claws.push({ x: clamp(h.x + rand(-20, 20), 40, W - 40), t: 0, tele: P1 === 2 ? 0.9 : 0.75, done: false }); SFX.warn(); }
      }
      if (P1 === 3) {
        this.laserT -= dt;
        const src = this.eyes.filter(e => e.alive && e.opening);
        if (this.laserT <= 0 && src.length) { this.laserT = 2.8; const e = pick(src); this.lasers.push({ e, tx: h.x, t: 0 }); SFX.charge(); }
      }
      this.orbs.forEach(o => { o.x += o.vx * dt; o.y += o.vy * dt; o.ph += dt * 8; if (dist(o.x, o.y, h.x, h.y - 16) < 19) { o.dead = true; this.hurt(); } });
      this.orbs = this.orbs.filter(o => !o.dead && o.y < H + 20 && o.x > -20 && o.x < W + 20);
      this.claws.forEach(cl => {
        cl.t += dt;
        if (cl.t > cl.tele && !cl.done) { cl.done = true; SFX.slam(); shake(6, 0.25); burst(cl.x, H - 30, 14, '#3a1a4a', 160, 4, 400); }
        if (cl.t > cl.tele && cl.t < cl.tele + 0.18 && Math.abs(h.x - cl.x) < 44) this.hurt();
      });
      this.claws = this.claws.filter(cl => cl.t < cl.tele + 0.6);
      this.lasers.forEach(l => {
        l.t += dt; if (l.t < 0.45) l.tx = lerp(l.tx, h.x, Math.min(1, dt * 6));
        if (l.t > 0.8 && !l.fired) { l.fired = true; SFX.laser(); }
        if (l.t > 0.8 && l.t < 1.15) { const s = this.eyePos(l.e); if (segDist(h.x, h.y - 16, s.x, s.y, l.tx, H) < 13) this.hurt(); }
      });
      this.lasers = this.lasers.filter(l => l.t < 1.2 && l.e.alive);
    }
    updBullets(dt) {
      this.bullets.forEach(b => {
        b.y -= 600 * dt;
        for (const e of this.eyes) {
          if (!e.alive || !e.opening || e.open < 0.6) continue;
          const p = this.eyePos(e);
          if (dist(b.x, b.y, p.x, p.y) < e.r + 7) { b.dead = true; e.hp--; e.flash = 0.08; burst(p.x, p.y, 4, '#fff7c0', 80, 2, 0); SFX.tick(); if (e.hp <= 0) this.killEye(e); break; }
        }
      });
      this.bullets = this.bullets.filter(b => !b.dead && b.y > 30);
    }
    killEye(e) {
      e.alive = false; e.opening = false; this.hp--; const p = this.eyePos(e);
      burst(p.x, p.y, 26, '#ff2a4a', 220, 3, 300); burst(p.x, p.y, 10, '#fff', 140, 2, 200); SFX.eyePop(); shake(5, 0.3); vibrate(60);
      if (this.hp === 10 || this.hp === 5) this.phaseUp();
      else if (this.hp <= 0) this.die();
    }
    phaseUp() {
      this.phase++; this.state = 'roar'; this.roar = 2.4; this.orbs = []; this.claws = []; this.lasers = []; this.openT = 2.5;
      SFX.roar(); shake(9, 1.4); this.setTempo();
      if (this.phase === 3) bigScare();
      Dan.say(this.phase === 2 ? STORY.phase2 : STORY.phase3); Dan.say(Jokes.next('boss'));
      net('update', { status: 'Босс: фаза ' + this.phase });
    }
    hurt() {
      if (this.inv > 0 || this.state !== 'fight') return;
      P.lives--; P.hits++; this.inv = 1.6; smallScare(); net('update', { lives: P.lives });
      if (P.lives <= 0) { this.state = 'lost'; SFX.bossStop(); SFX.heartStop(); bigScare(); gameOver(this); }
    }
    die() {
      this.state = 'dying'; this.dt0 = 0; this.orbs = []; this.claws = []; this.lasers = []; this.bullets = [];
      SFX.bossStop(); SFX.heartStop(); SFX.roar(); shake(12, 3); net('update', { status: 'Победил босса!' });
    }
    updDying(dt) {
      this.dt0 += dt;
      if (rnd() < 0.3) { const d = pick(this.deco); burst(this.bx() + d.x, this.by + d.y, 6, '#ff2a4a', 120, 2, 200); }
      if (this.dt0 > 1.8 && !this.crumbled) {
        this.crumbled = true; flash('#ffffff', 1); SFX.eyePop(); SFX.scare(); vibrate([100, 50, 300]);
        const c = this.body.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (let y = 0; y < c.height; y += 8) for (let x = 0; x < c.width; x += 8) {
          if (d[(y * c.width + x) * 4 + 3] > 0) FX.parts.push({ x: this.bx() + x, y: this.by + y, vx: rand(-90, 90), vy: rand(-140, 20), life: rand(0.8, 2.2), max: 2.2, col: rnd() < 0.15 ? '#ff2a4a' : '#1d1029', size: 6, g: 260 });
        }
      }
      if (this.dt0 > 4.2 && !this.left) { this.left = true; go(() => new ResultScene()); }
    }
    resize() { }
    draw(c) {
      const t = this.t;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12040a'); g.addColorStop(1, '#050207'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      // пол
      for (let y = H * 0.7; y < H; y += 20) { c.fillStyle = (Math.floor(y / 20) % 2) ? '#140a10' : '#1a0c14'; c.fillRect(0, y, W, 20); }
      for (let x = 0; x < W; x += 40) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x, H * 0.7, 2, H); }
      if (this.phase === 3 && this.state !== 'dying') { c.fillStyle = `rgba(255,0,30,${0.06 + 0.05 * Math.sin(t * 6)})`; c.fillRect(0, 0, W, H); }
      // атаки (телеграфы)
      this.claws.forEach(cl => {
        if (cl.t < cl.tele) { const a = 0.15 + 0.25 * Math.abs(Math.sin(cl.t * 18)); c.fillStyle = `rgba(255,20,40,${a})`; c.fillRect(cl.x - 44, this.by + this.bh * 0.6, 88, H); txtO(c, '!', cl.x, H - 120, 20, '#ff3b4e'); }
        else { const k = clamp((cl.t - cl.tele) / 0.12, 0, 1); this.drawClaw(c, cl.x, lerp(this.by + this.bh * 0.6, H - 20, k)); }
      });
      // тело
      if (!this.crumbled) this.drawBody(c, t);
      this.lasers.forEach(l => {
        const s = this.eyePos(l.e);
        if (l.t < 0.8) { c.strokeStyle = `rgba(255,30,50,${0.3 + 0.4 * Math.abs(Math.sin(l.t * 20))})`; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(l.tx, H); c.stroke(); c.setLineDash([]); }
        else { c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 18; c.strokeStyle = '#ff5a6a'; c.lineWidth = 16; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(l.tx, H); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.restore(); }
      });
      // пули света
      this.bullets.forEach(b => { c.fillStyle = 'rgba(255,240,170,0.35)'; c.fillRect(b.x - 4, b.y, 8, 18); c.fillStyle = '#fff6c8'; c.fillRect(b.x - 2, b.y - 4, 4, 10); });
      // сферы тьмы
      this.orbs.forEach(o => { c.fillStyle = '#1a0526'; c.beginPath(); c.arc(o.x, o.y, 11, 0, 7); c.fill(); c.fillStyle = '#ff2a4a'; c.beginPath(); c.arc(o.x, o.y, 4 + Math.sin(o.ph) * 1.5, 0, 7); c.fill(); c.strokeStyle = 'rgba(160,60,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, 12, 0, 7); c.stroke(); });
      // герой
      const h = this.hero;
      const hg = c.createRadialGradient(h.x, h.y - 22, 2, h.x, h.y - 22, 40); hg.addColorStop(0, 'rgba(255,240,170,0.22)'); hg.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = hg; c.beginPath(); c.arc(h.x, h.y - 22, 40, 0, 7); c.fill();
      if (!(this.inv > 0 && Math.floor(this.inv * 12) % 2) && this.state !== 'lost') ART.drawHero(c, h.x, h.y, 46, P, { back: true, t, walking: Math.abs(h.tx - h.x) > 2 });
      // HP-полоса
      if (this.state !== 'dying') {
        c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillRect(0, 0, W, 40);
        txtO(c, 'АНОН-15', 10, 14, 10, '#ff3b4e', 'left');
        for (let i = 0; i < 15; i++) { c.fillStyle = i < this.hp ? (this.phase === 3 ? '#ff1a3a' : '#c8102e') : '#2a1018'; c.fillRect(10 + i * 20.6, 25, 18, 8); }
        for (let i = 0; i < 3; i++) ART.drawHeart(c, W - 82 + i * 25, 6, 2.4, i < P.lives);
      }
      if (this.state === 'intro' && this.t > 1.6) drawCard(c, this.t, 'ЭТАЖ 15', 'АНОН-15', ['Води пальцем влево-вправо в любом месте экрана — герой двигается.', 'Свет стреляет САМ. Встань под ОТКРЫТЫЙ глаз.', 'Уворачивайся от тьмы, когтей и лазеров.'], (cc, x, y, tt) => {
        const fx = x + Math.sin(tt * 2.4) * 60; drawFinger(cc, fx, y + 6, 0.95, true); txtO(cc, '◀  ▶', x, y - 40, 14, '#fff');
      });
      if (this.state === 'dying' && this.dt0 > 2.4) { const a = clamp((this.dt0 - 2.4) / 1, 0, 1); txtO(c, 'АНОН-15 ПОВЕРЖЕН', W / 2, H * 0.4, 15, `rgba(255,255,255,${a})`); }
    }
    drawBody(c, t) {
      const B = this.body, bx = this.bx(), dying = this.state === 'dying';
      const jit = this.phase === 3 || dying ? (rnd() - 0.5) * (dying ? 10 : 3) : 0;
      const breathe = 1 + Math.sin(t * 1.6) * 0.012;
      const by = this.by;
      c.save(); c.translate(bx + this.bw / 2 + jit, by + this.bh); c.scale(1, breathe); c.translate(-this.bw / 2, -this.bh);
      c.imageSmoothingEnabled = false; c.drawImage(B.canvas, 0, 0);
      // глитч
      const gch = dying ? 0.5 : [0, 0.03, 0.06, 0.12][this.phase];
      if (rnd() < gch) for (let i = 0; i < 3 + Math.floor(rnd() * 3); i++) {
        const sy = Math.floor(rnd() * B.h), sh = 4 + Math.floor(rnd() * 14), ox = (rnd() - 0.5) * 30;
        c.drawImage(rnd() < 0.5 ? B.red : B.cyan, 0, sy, B.w, sh, ox, sy, B.w, sh);
      }
      // мелкие глаза
      const hx = this.hero.x - bx, hy = this.hero.y - by;
      this.deco.forEach(d => {
        const v = Math.sin(t * d.sp + d.ph); if (v < -0.3) { c.fillStyle = '#3a0b16'; c.fillRect(d.x - d.r, d.y, d.r * 2, 1.5); return; }
        c.fillStyle = '#d8d0c0'; c.beginPath(); c.ellipse(d.x, d.y, d.r * 1.3, d.r * clamp(v + 0.3, 0.2, 1), 0, 0, 7); c.fill();
        const a = Math.atan2(hy - d.y, hx - d.x); c.fillStyle = '#b0001a'; c.fillRect(d.x + Math.cos(a) * d.r * 0.5 - 1, d.y + Math.sin(a) * d.r * 0.3 - 1, 2, 2);
      });
      // рот
      const mx = this.bw / 2, my = this.bh * 0.33, mo = 4 + this.mouth * 10 + (this.state === 'roar' ? 12 : 0) + (dying ? 14 : 0);
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(mx, my, 40, mo + 2, 0, 0, 7); c.fill(); c.fillStyle = '#3a0010'; c.beginPath(); c.ellipse(mx, my + mo * 0.25, 30, mo * 0.6, 0, 0, 7); c.fill();
      c.fillStyle = '#e0d6c4';
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(mx + i * 8 - 3, my - mo + 1); c.lineTo(mx + i * 8 + 3, my - mo + 1); c.lineTo(mx + i * 8, my - mo + 8); c.fill(); c.beginPath(); c.moveTo(mx + i * 8 - 3, my + mo - 1); c.lineTo(mx + i * 8 + 3, my + mo - 1); c.lineTo(mx + i * 8, my + mo - 8); c.fill(); }
      // «15» на груди
      c.save(); c.shadowColor = '#ff0020'; c.shadowBlur = 10 + Math.sin(t * 4) * 6; txt(c, '15', this.bw / 2, this.bh * 0.63, 26, dying ? '#fff' : '#ff1a3a'); c.restore();
      // главные глаза
      this.eyes.forEach(e => {
        const x = e.fx * this.bw, y = e.fy * this.bh, r = e.r;
        if (!e.alive) { c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, 7); c.fill(); c.fillStyle = '#5a0a18'; c.fillRect(x - 1, y + r * 0.6, 2, r * 1.4); return; }
        if (!e.opening) { c.fillStyle = '#5a0a18'; c.fillRect(x - r, y - 1, r * 2, 3); c.fillStyle = '#ff2a4a'; c.fillRect(x - r * 0.6, y, r * 1.2, 1); return; }
        const o = e.open;
        c.save(); c.shadowColor = '#ffd34d'; c.shadowBlur = 8 + Math.sin(t * 8) * 5;
        c.fillStyle = e.flash > 0 ? '#ffffff' : '#f3e9c8'; c.beginPath(); c.ellipse(x, y, r * 1.35, r * o, 0, 0, 7); c.fill(); c.restore();
        const a = Math.atan2(hy - y, hx - x);
        c.fillStyle = '#d0001e'; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.25 * o, r * 0.55 * o, 0, 7); c.fill();
        c.fillStyle = '#000'; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.3 * o, r * 0.22 * o, 0, 7); c.fill();
        c.strokeStyle = `rgba(255,211,77,${0.5 + 0.4 * Math.sin(t * 9)})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 1.7 + Math.sin(t * 9) * 2, 0, 7); c.stroke();
      });
      c.restore();
    }
    drawClaw(c, x, y) {
      c.fillStyle = '#0b0710';
      c.fillRect(x - 10, this.by + this.bh * 0.6, 20, y - (this.by + this.bh * 0.6));
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 10 - 4, y - 20); c.lineTo(x + i * 10 + 4, y - 20); c.lineTo(x + i * 12, y + 14); c.fill(); }
      c.fillStyle = '#ff2a4a'; c.fillRect(x - 3, y - 30, 6, 4);
    }
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = clamp(t, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  // ---------- Проигрыш ----------
  let overFrom = null;
  function gameOver(from) {
    overFrom = from; SFX.lose(); P.deaths++;
    net('update', { status: 'Поймали…', lives: 0 });
    wait(1.1).then(() => {
      $('#over-sub').textContent = from instanceof BossScene ? 'Анон-15 оказался сильнее… пока что.' : 'Тебя поймали на этаже ' + from.n + '.';
      $('#over-joke').textContent = Jokes.next('death');
      showScreen('s-over');
    });
  }
  function retry() {
    SFX.click(); showScreen(null);
    const f = overFrom;
    if (f instanceof BossScene) { const cp = f.phase === 3 ? 5 : f.phase === 2 ? 10 : 15; go(() => new BossScene(cp)); }
    else if (f instanceof FlashFloor) go(() => new FlashFloor());
    else if (f instanceof FreezeFloor) go(() => new FreezeFloor());
    else go(() => new RunnerFloor());
  }

  // ---------- Результат ----------
  class ResultScene extends MenuBG {
    enter() {
      SFX.ambientStop(); SFX.win();
      const sec = Math.round((performance.now() - P.start) / 1000);
      const time = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
      const rank = P.deaths === 0 && P.hits === 0 ? 'Бог 15-го этажа' : P.deaths === 0 ? 'Бесстрашный' : P.deaths <= 2 ? 'Выживший' : P.deaths <= 5 ? 'Упорный' : 'Любимчик Анона-15';
      $('#res-name').textContent = P.name; $('#res-time').textContent = time; $('#res-hits').textContent = P.hits; $('#res-deaths').textContent = P.deaths; $('#res-rank').textContent = rank;
      $('#res-joke').textContent = Jokes.next('win');
      const av = $('#res-av'), x = av.getContext('2d'); x.clearRect(0, 0, av.width, av.height); ART.drawAvatar(x, av.width / 2, av.height / 2, av.width / 2 - 4, P);
      const dc = $('#res-dan'), dx = dc.getContext('2d'); this.dc = dx; this.dcv = dc;
      showScreen('s-result');
      net('update', { floor: 16, floorName: 'Выход', status: 'Выбрался 🎉 за ' + time });
    }
    update(dt) { super.update(dt); if (this.dc) { this.dc.clearRect(0, 0, this.dcv.width, this.dcv.height); ART.drawDanchik(this.dc, this.dcv.width / 2, this.dcv.height - 4, this.dcv.height * 0.86, this.t, false); } }
  }

  // ---------- Ввод ----------
  const touches = new Map();
  const local = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / SC, y: (e.clientY - r.top) / SC }; };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    const p = local(e); touches.set(e.pointerId, p);
    if (!FX.trans && FX.scare <= 0 && scene && scene.down) scene.down(p, e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    const p = local(e), o = touches.get(e.pointerId); touches.set(e.pointerId, p);
    if (!FX.trans && scene && scene.move) scene.move(p, e.pointerId, p.x - o.x, p.y - o.y);
  });
  const up = e => { touches.delete(e.pointerId); if (scene && scene.up) scene.up(local(e), e.pointerId); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  window.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (scene && scene.key) scene.key(e.key, true); if (e.key === ' ' && scene && scene.down) scene.down({ x: W / 2, y: H / 2 }); });
  window.addEventListener('keyup', e => { if (scene && scene.key) scene.key(e.key, false); });

  // ---------- Цикл ----------
  let last = performance.now(), paused = false;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (!paused) {
      timers.forEach(tm => tm.t -= dt);
      const due = timers.filter(tm => tm.t <= 0); timers = timers.filter(tm => tm.t > 0); due.forEach(tm => tm.r());
      if (scene && scene.update) scene.update(dt);
      Dan.update(dt);
      if (FX.shake > 0) FX.shake -= dt;
      if (FX.flash > 0) FX.flash = Math.max(0, FX.flash - dt * 2.2);
      if (FX.scare > 0) FX.scare -= dt;
      FX.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; });
      FX.parts = FX.parts.filter(p => p.life > 0);
      if (FX.trans) {
        const tr = FX.trans; tr.t += dt;
        if (tr.phase === 'out') { FX.fade = clamp(tr.t / 0.35, 0, 1); if (tr.t >= 0.35) { setScene(tr.make()); tr.phase = 'in'; tr.t = 0; } }
        else { FX.fade = 1 - clamp(tr.t / 0.35, 0, 1); if (tr.t >= 0.35) { FX.trans = null; FX.fade = 0; } }
      }
      if (previewOn) drawPreview();
    }
    render();
    requestAnimationFrame(frame);
  }
  function render() {
    ctx.setTransform(SC * DPR, 0, 0, SC * DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (FX.shake > 0) ctx.translate((rnd() - 0.5) * 2 * FX.mag, (rnd() - 0.5) * 2 * FX.mag);
    if (scene && scene.draw) scene.draw(ctx); else { ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, H); }
    FX.parts.forEach(p => { ctx.globalAlpha = clamp(p.life / 0.4, 0, 1); ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); });
    ctx.globalAlpha = 1;
    ctx.restore();
    if (FX.flash > 0) { ctx.globalAlpha = Math.min(1, FX.flash); ctx.fillStyle = FX.flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (FX.scare > 0) { const k = 1 - FX.scare / FX.scare0; ctx.globalAlpha = FX.scare < 0.2 ? FX.scare / 0.2 : 1; ART.drawScareFace(ctx, W, H, performance.now() / 1000, k); ctx.globalAlpha = 1; }
    if (FX.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${FX.fade})`; ctx.fillRect(0, 0, W, H); }
  }
  document.addEventListener('visibilitychange', () => { paused = document.hidden; if (paused) SFX.suspend(); else { SFX.resume(); last = performance.now(); } });

  // ---------- Меню ----------
  const BAD = ['хуй', 'хуе', 'хуё', 'пизд', 'ебан', 'ебат', 'ёбан', 'ебл', 'бля', 'сука', 'суки', 'мудак', 'мудил', 'пидор', 'пидар', 'пидр', 'гандон', 'шлюх', 'залуп', 'дроч', 'еблан', 'уеб', 'уёб', 'fuck', 'shit', 'bitch', 'dick', 'cunt', 'nigg', 'pussy', 'whore', 'porn', 'sex', 'секс'];
  const LAT = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н', '3': 'з', '0': 'о', '6': 'б', '@': 'а' };
  function badName(n) {
    const s = n.toLowerCase().replace(/[\s_.\-]/g, '');
    const cyr = [...s].map(ch => LAT[ch] || ch).join('');
    return BAD.some(b => s.includes(b) || cyr.includes(b));
  }
  $('#btn-play').addEventListener('click', () => {
    SFX.init(); SFX.click(); SFX.ambientStart(0.7);
    try { if (document.documentElement.requestFullscreen && matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) {}
    showScreen('s-select'); previewOn = true; updSelect(); checkName();
  });
  // Имя: пока его нет — кнопка «В лифт» не работает. Имя можно менять сколько угодно до старта.
  function cleanName() { return $('#inp-name').value.trim().replace(/\s+/g, ' '); }
  function checkName() {
    const ok = cleanName().length >= 2, b = $('#btn-go');
    b.disabled = !ok; b.textContent = ok ? 'В ЛИФТ ▶' : 'ВВЕДИ ИМЯ';
    if (ok) $('#name-err').textContent = '';
    return ok;
  }
  function validName() {
    const v = cleanName(), err = $('#name-err');
    if (v.length < 2) { err.textContent = 'Введи имя — минимум 2 буквы 🙂'; return null; }
    if (!/^[\p{L}\p{N} _.\-]+$/u.test(v)) { err.textContent = 'Только буквы и цифры'; return null; }
    if (badName(v)) { err.textContent = 'Данчик говорит: давай без такого 😅'; SFX.warn(); return null; }
    err.textContent = ''; return v;
  }
  $('#inp-name').addEventListener('input', checkName);
  $('#inp-name').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#inp-name').blur(); validName(); } });
  document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { P.gender = b.dataset.g; SFX.click(); updSelect(); }));
  document.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { P.style = b.dataset.s; SFX.click(); updSelect(); }));
  function updSelect() {
    document.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === P.gender));
    document.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === P.style));
  }
  let previewOn = false, pt = 0;
  function drawPreview() {
    const cv = $('#preview'), x = cv.getContext('2d'); pt += 1 / 60;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    const g = x.createRadialGradient(cv.width / 2, cv.height * 0.7, 10, cv.width / 2, cv.height * 0.7, cv.width * 0.5);
    g.addColorStop(0, P.gender === 'f' ? 'rgba(212,87,143,0.35)' : 'rgba(61,123,217,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
    ART.drawHero(x, cv.width / 2, cv.height * 0.92, cv.height * 0.78, P, { t: pt });
  }
  $('#btn-go').addEventListener('click', () => {
    const v = validName(); if (!v) { $('#inp-name').focus(); return; }
    P.name = v; $('#inp-name').blur();
    SFX.click(); previewOn = false; showScreen(null);
    P.start = performance.now(); P.hits = 0; P.deaths = 0;
    const j = net('join', { name: P.name, gender: P.gender, style: P.style });
    if (j && j.then) j.then(() => Jokes.reserveAll()); else Jokes.reserveAll();
    go(() => new Elevator({ from: 1, to: 1, story: STORY.intro, jokes: ['general'], next: () => new FlashFloor() }));
  });
  $('#btn-retry').addEventListener('click', retry);
  $('#btn-again').addEventListener('click', () => { SFX.click(); location.reload(); });

  // ---------- Админка ----------
  let pressT = null; const logo = $('#logo');
  const cancelPress = () => { clearTimeout(pressT); pressT = null; logo.classList.remove('hold'); };
  logo.addEventListener('pointerdown', e => { e.preventDefault(); logo.classList.add('hold'); pressT = setTimeout(() => { cancelPress(); openAdminLogin(); }, 3000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => logo.addEventListener(ev, cancelPress));
  let fails = 0, lockUntil = 0;
  function openAdminLogin() { SFX.init(); vibrate(30); $('#inp-code').value = ''; $('#code-err').textContent = ''; showScreen('s-admin-login'); setTimeout(() => $('#inp-code').focus(), 150); }
  $('#btn-code-cancel').addEventListener('click', () => showScreen('s-title'));
  async function submitCode() {
    const err = $('#code-err'), code = $('#inp-code').value.trim();
    if (Date.now() < lockUntil) { err.textContent = 'Подожди ' + Math.ceil((lockUntil - Date.now()) / 1000) + ' сек'; return; }
    if (!window.Net || !window.Net.enabled) { err.textContent = 'Админка ещё не подключена (нет Firebase)'; return; }
    if (code.length < 6) { err.textContent = 'Введи код'; return; }
    err.textContent = 'Проверяю…';
    try { await window.Net.adminLogin(code); fails = 0; $('#inp-code').blur(); openAdmin(); }
    catch (e) {
      const c = (e && e.code) || '';
      if (c.includes('too-many')) err.textContent = 'Слишком много попыток. Подожди пару минут';
      else if (c.includes('network')) err.textContent = 'Нет связи с сервером';
      else { fails++; err.textContent = 'Неверный код'; if (fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; } }
    }
  }
  $('#btn-code').addEventListener('click', submitCode);
  $('#inp-code').addEventListener('keydown', e => { if (e.key === 'Enter') submitCode(); });

  let players = {}, unwatch = null, adminTick = null, kickArm = null;
  function openAdmin() {
    showScreen('s-admin');
    unwatch = window.Net.watch(v => { players = v || {}; renderAdmin(); }, e => { $('#adm-list').textContent = 'Ошибка доступа: ' + (e.message || e); });
    adminTick = setInterval(renderAdmin, 1000);
  }
  $('#btn-adm-out').addEventListener('click', async () => { if (unwatch) unwatch(); clearInterval(adminTick); await window.Net.adminLogout(); showScreen('s-title'); });
  const FLOOR_NAMES = { 0: 'Лифт', 1: 'Этаж 1 · Фонарик', 2: 'Этаж 2 · Не двигайся', 3: 'Этаж 3 · Коридор', 15: 'Этаж 15 · Анон-15', 16: 'Выбрался' };
  function renderAdmin() {
    const list = $('#adm-list'), arr = Object.entries(players).map(([uid, p]) => ({ uid, ...p }));
    arr.sort((a, b) => (b.floor || 0) - (a.floor || 0) || (a.startedAt || 0) - (b.startedAt || 0));
    $('#adm-count').textContent = arr.length;
    list.innerHTML = '';
    if (!arr.length) { const e = document.createElement('div'); e.className = 'adm-empty'; e.textContent = 'Пока никто не играет 👻'; list.appendChild(e); return; }
    const nowS = window.Net.serverNow();
    arr.forEach(p => {
      const row = document.createElement('div'); row.className = 'adm-row';
      const av = document.createElement('canvas'); av.width = 96; av.height = 96; av.className = 'adm-av';
      ART.drawAvatar(av.getContext('2d'), 48, 48, 44, { gender: p.gender === 'f' ? 'f' : 'm', style: p.style === 'pixel' ? 'pixel' : 'chibi' });
      const info = document.createElement('div'); info.className = 'adm-info';
      const nm = document.createElement('div'); nm.className = 'adm-name'; nm.textContent = (p.name || '???') + ' ';
      const sx = document.createElement('span'); sx.className = 'adm-g ' + (p.gender === 'f' ? 'f' : 'm'); sx.textContent = p.gender === 'f' ? 'Ж' : 'М'; nm.appendChild(sx);
      const fl = document.createElement('div'); fl.className = 'adm-floor'; fl.textContent = FLOOR_NAMES[p.floor] || ('Этаж ' + p.floor);
      const st = document.createElement('div'); st.className = 'adm-st';
      const sec = p.startedAt ? Math.max(0, Math.floor((nowS - p.startedAt) / 1000)) : 0;
      st.textContent = '❤'.repeat(clamp(p.lives | 0, 0, 3)) + '🖤'.repeat(3 - clamp(p.lives | 0, 0, 3)) + ' · ' + (p.status || '') + ' · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
      info.append(nm, fl, st);
      const k = document.createElement('button'); k.className = 'adm-kick'; k.textContent = kickArm === p.uid ? 'Точно?' : 'Выгнать';
      k.addEventListener('click', () => { if (kickArm === p.uid) { window.Net.kick(p.uid); kickArm = null; } else { kickArm = p.uid; setTimeout(() => { if (kickArm === p.uid) { kickArm = null; renderAdmin(); } }, 3000); renderAdmin(); } });
      row.append(av, info, k); list.appendChild(row);
    });
  }
  window.addEventListener('net-kicked', () => { setScene(new MenuBG()); SFX.bossStop(); SFX.heartStop(); SFX.ambientStop(); showScreen('s-kicked'); });
  $('#btn-kicked').addEventListener('click', () => location.reload());

  // ---------- Старт ----------
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();
  setScene(new MenuBG());
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('12px "Press Start 2P"'), document.fonts.load('500 16px "Rubik"')]).catch(() => {}) : Promise.resolve());
  requestAnimationFrame(frame);

  // Для тестов (только с ?test в адресе): быстрый переход к нужной сцене
  if (/[?&]test\b/.test(location.search)) window.__dmg = {
    P, go, scenes: { FlashFloor, FreezeFloor, RunnerFloor, BossScene, Elevator, ResultScene, MenuBG },
    jump(name, arg) {
      SFX.init(); P.name = P.name || 'Тест'; P.start = performance.now(); showScreen(null); previewOn = false;
      const m = { f1: () => new FlashFloor(), f2: () => new FreezeFloor(), f3: () => new RunnerFloor(), boss: () => new BossScene(arg || 15), toBoss: () => new Elevator({ from: 3, to: 15, glitch: true, story: STORY.toBoss, jokes: ['boss'], next: () => new BossScene(15) }), intro: () => new Elevator({ from: 1, to: 1, story: STORY.intro, jokes: ['general'], next: () => new FlashFloor() }), result: () => new ResultScene() };
      setScene(m[name]());
    },
    get scene() { return scene; }, FX, Dan, Jokes,
  };
})();
