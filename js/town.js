// Danchik Land — городок, вид сверху (3/4, как в Покемонах). Всё рисуется кодом.
// TOWN.draw(ctx, t, {markers, tags}) рисует мир 1920x1200 в мировых координатах.
// TOWN.B — здания (x,y = точка у двери), TOWN.EGGS — пасхалки, TOWN.NPC — где стоят персонажи.
window.TOWN = (() => {
  const W = 1920, H = 1200, TAU = Math.PI * 2, CX = 960, CY = 600, PR = 225, OUT = '#1a1020';
  const PS = '"Press Start 2P", monospace', RB = 'Rubik, sans-serif';

  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- план городка ----------
  const B = {
    tower: { x: 960, y: 350, w: 220, kind: 'tower', name: '15-Й ЭТАЖ', game: true },
    g2: { x: 520, y: 350, w: 220, kind: 'game', gid: 'run', name: 'ПОБЕГ ОТ АНОНА', game: true },
    g3: { x: 1400, y: 350, w: 220, kind: 'game', gid: 'sky', name: 'НЕБО ПЕРИ', game: true },
    g6: { x: 1730, y: 350, w: 200, kind: 'game', gid: 'rhythm', name: 'РИТМ YARROOWW?', game: true },
    g5: { x: 430, y: 695, w: 220, kind: 'game', gid: 'arrows', name: 'СТРЕЛЫ АЛЬБИНЫ', game: true },
    shop: { x: 1460, y: 695, w: 190, kind: 'shop', name: 'ЛАРЁК' },
    bm: { x: 430, y: 1030, w: 220, kind: 'bm', name: 'ВСЁ ИЛИ НИЧЕГО' },
    med: { x: 1390, y: 1030, w: 190, kind: 'med', name: 'МЕДПУНКТ' },
    g4: { x: 1730, y: 1030, w: 200, kind: 'game', gid: 'hide', name: 'ПРЯТКИ С АНОНОМ', game: true },
  };
  const ROADS = [[220, 395, 1840, 395], [220, 740, 1650, 740], [220, 1075, 1840, 1075], [960, 395, 960, 1210], [230, 395, 230, 1075], [1650, 395, 1650, 1075]];
  const SPOT = {
    leaders: { x: 1105, y: 485 }, wheel: { x: 815, y: 480 }, quests: { x: 1100, y: 770 }, gate: { x: 960, y: 1192 },
  };
  const EGGS = [
    { n: 1, x: 700, y: 395, title: 'Люк «13»', text: 'нажми 13 раз — откроется тайный 13-й этаж' },
    { n: 2, x: 1185, y: 245, title: 'Глаза в кустах', text: 'Анон-15 подглядывает, появляется редко' },
    { n: 3, x: 650, y: 925, title: 'Скамейка Альбины', text: 'разбитое сердце на спинке, иногда сидит она' },
    { n: 4, x: 672, y: 1000, title: 'Граффити «Yarrooww?»', text: 'нажми — заиграет твой трек' },
    { n: 5, x: 790, y: 985, title: 'Чёрный кот Zhibek', text: 'погладь 15 раз — получишь значок' },
    { n: 6, x: 1590, y: 1150, title: 'Тайник с DanCoin', text: 'раз в день под деревом' },
    { n: 7, x: 140, y: 175, title: 'Следы и табличка «?»', text: 'тизер следующей игры' },
  ];
  const NPC = [
    { id: 'danchik', x: 893, y: 992, name: 'Данчик' },
    { id: 'mayz2y', x: 1185, y: 500, name: 'Mayz2y' },
    { id: 'peri', x: 735, y: 500, name: 'Пери' },
    { id: 'zhibek', x: 1162, y: 340, name: 'Zhibek' },
    { id: 'sumash', x: 1300, y: 1058, name: 'Сумаш' },
    { id: 'albina', x: 700, y: 938, name: 'Альбина' },
    { id: 'oreshek', x: 530, y: 1052, name: '#орешек' },
  ];

  let c, T;
  let NY = false; // новогоднее оформление (снег, ёлка, гирлянды)
  const setNY = on => { NY = !!on; };
  // ---------- помощники ----------
  function pathStroke(fill, lw = 3) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); } }
  function box(x, y, w, h, fill, lw = 3, r = 0) { c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); pathStroke(fill, lw); }
  function ell(x, y, rx, ry, fill, lw = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); pathStroke(fill, lw); }
  function shadow(x, y, rx, ry) { c.fillStyle = 'rgba(20,40,20,0.25)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function plate(x, y, txt, o = {}) {
    const fs = o.fs || 12; c.save(); c.font = `${fs}px ${PS}`;
    const w = c.measureText(txt).width + (o.pad || 12) * 2, h = fs + 14;
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 6); c.fillStyle = o.bg || '#2a1d3a'; c.fill();
    c.lineWidth = 3; c.strokeStyle = o.border || OUT; c.stroke();
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 14; }
    c.fillStyle = o.fg || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1);
    c.restore();
  }
  function tag(x, y, txt, col = '#fff') {
    c.save(); c.font = `500 15px ${RB}`; const w = c.measureText(txt).width + 16;
    c.fillStyle = 'rgba(16,10,22,0.72)'; c.beginPath(); c.roundRect(x - w / 2, y - 11, w, 22, 11); c.fill();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1); c.restore();
  }
  function win(x, y, w, h, lit, frame = '#2b2236') {
    box(x, y, w, h, frame, 2.5, 2);
    const g = c.createLinearGradient(0, y, 0, y + h);
    if (lit === 'red') { g.addColorStop(0, '#ff4a5a'); g.addColorStop(1, '#7a0f1c'); }
    else if (lit) { g.addColorStop(0, '#ffe7a0'); g.addColorStop(1, '#f0a83a'); }
    else { g.addColorStop(0, '#5a86c9'); g.addColorStop(1, '#22365e'); }
    c.fillStyle = g; c.fillRect(x + 3, y + 3, w - 6, h - 6);
    c.fillStyle = frame; c.fillRect(x + w / 2 - 1.5, y + 3, 3, h - 6); c.fillRect(x + 3, y + h / 2 - 1.5, w - 6, 3);
    if (!lit) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 5, y + 5, 4, h / 2 - 8); }
  }
  function roof(x, y, w, fh, rh, col, dark) {
    const L = x - w / 2 - 12, R = x + w / 2 + 12, base = y - fh + 6, top = y - fh - rh;
    c.beginPath(); c.moveTo(L, base); c.lineTo(x - w / 2 + 4, top); c.lineTo(x + w / 2 - 4, top); c.lineTo(R, base); c.closePath(); pathStroke(col);
    c.strokeStyle = dark; c.lineWidth = 2;
    for (let k = 1; k < 4; k++) { const f = k / 4, yy = top + (base - top) * f, l = (x - w / 2 + 4) + (L - (x - w / 2 + 4)) * f, r = (x + w / 2 - 4) + (R - (x + w / 2 - 4)) * f; c.beginPath(); c.moveTo(l + 3, yy); c.lineTo(r - 3, yy); c.stroke(); }
  }

  // ---------- земля ----------
  function ground() {
    c.fillStyle = '#6fbf5c'; c.fillRect(0, 0, W, H);
    const r = rng(7);
    for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, rad = 30 + r() * 80; c.fillStyle = r() < 0.55 ? 'rgba(70,140,60,0.28)' : 'rgba(150,215,115,0.22)'; c.beginPath(); c.ellipse(x, y, rad, rad * 0.7, 0, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(55,120,50,0.65)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 1100; i++) { const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 1, y - 6); c.moveTo(x + 1, y); c.lineTo(x + 3, y - 5); c.stroke(); }
    const fc = ['#ffffff', '#ffd34d', '#ff8fb3', '#b9a6ff'];
    for (let i = 0; i < 280; i++) { const x = r() * W, y = r() * H; c.fillStyle = fc[i % 4]; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill(); }
  }
  function roads() {
    const porches = Object.values(B).map(b => [b.x, b.y - 6, b.x, b.y + 45]);
    const all = ROADS.concat(porches);
    c.lineCap = 'round';
    [['#b0905a', 68], ['#dcc28d', 58]].forEach(([col, w]) => {
      c.strokeStyle = col; c.lineWidth = w; all.forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); });
    });
    // камешки
    const r = rng(11);
    ROADS.forEach(([a, b, d, e]) => {
      const len = Math.hypot(d - a, e - b), nx = -(e - b) / len, ny = (d - a) / len;
      for (let s = 0; s < len; s += 14) {
        const k = s / len, off = (r() - 0.5) * 44, x = a + (d - a) * k + nx * off, y = b + (e - b) * k + ny * off;
        c.fillStyle = r() < 0.5 ? 'rgba(150,115,60,0.35)' : 'rgba(255,240,200,0.5)'; c.beginPath(); c.ellipse(x, y, 2 + r() * 2.5, 1.5 + r() * 1.5, 0, 0, TAU); c.fill();
      }
    });
  }
  function plaza() {
    c.beginPath(); c.arc(CX, CY, PR + 8, 0, TAU); c.fillStyle = '#9b8f7f'; c.fill();
    c.beginPath(); c.arc(CX, CY, PR, 0, TAU); c.fillStyle = '#d9d0c2'; c.fill();
    c.strokeStyle = 'rgba(120,105,90,0.3)'; c.lineWidth = 2;
    for (let rr = 110; rr < PR; rr += 28) { c.beginPath(); c.arc(CX, CY, rr, 0, TAU); c.stroke(); }
    for (let i = 0; i < 48; i++) { const a = i * TAU / 48; c.beginPath(); c.moveTo(CX + Math.cos(a) * 110, CY + Math.sin(a) * 110); c.lineTo(CX + Math.cos(a) * PR, CY + Math.sin(a) * PR); c.stroke(); }
    c.strokeStyle = 'rgba(224,170,60,0.55)'; c.lineWidth = 7; c.beginPath(); c.arc(CX, CY, 166, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(224,170,60,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(CX, CY, 152, 0, TAU); c.stroke();
    // клумбы по краю площади
    [[-0.35, 1], [Math.PI + 0.35, 1], [Math.PI / 2 - 0.75, 0], [Math.PI / 2 + 0.75, 0]].forEach(([a]) => {
      const x = CX + Math.cos(a) * (PR - 28), y = CY + Math.sin(a) * (PR - 28);
      ell(x, y, 26, 18, '#7a5638', 2.5); ell(x, y - 3, 22, 13, '#4f9a42', 0);
      ['#ff8fb3', '#ffd34d', '#fff', '#ff6a5a'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x - 12 + i * 8, y - 4 + (i % 2) * 5, 3.4, 0, TAU); c.fill(); });
    });
  }

  // ---------- деревья, кусты, фонари ----------
  function tree(x, y, s, kind) {
    shadow(x + 6 * s, y + 2, 30 * s, 9 * s);
    if (kind === 'pine') {
      box(x - 5 * s, y - 18 * s, 10 * s, 18 * s, '#6b4630', 2.5);
      [[0, 34, 30], [-16, 28, 24], [-30, 20, 17]].forEach(([oy, hw, hh]) => {
        c.beginPath(); c.moveTo(x - hw * s, y - 14 * s + oy * s); c.lineTo(x, y - 14 * s + oy * s - hh * 2 * s); c.lineTo(x + hw * s, y - 14 * s + oy * s); c.closePath(); pathStroke('#2f7a46', 2.5);
        c.beginPath(); c.moveTo(x - hw * s * 0.6, y - 16 * s + oy * s); c.lineTo(x - 2 * s, y - 14 * s + oy * s - hh * 1.7 * s); c.lineTo(x - hw * s * 0.1, y - 16 * s + oy * s); c.closePath(); c.fillStyle = '#3f9a58'; c.fill();
      });
      return;
    }
    box(x - 6 * s, y - 26 * s, 12 * s, 26 * s, '#7a5236', 2.5);
    [[-14, -38, 20], [14, -40, 20], [0, -54, 24], [0, -36, 22]].forEach(([dx, dy, r]) => ell(x + dx * s, y + dy * s, r * s, r * s * 0.92, '#3d8f45', 2.5));
    [[-14, -38, 20], [14, -40, 20], [0, -54, 24], [0, -36, 22]].forEach(([dx, dy, r]) => ell(x + dx * s, y + dy * s, r * s - 1.5, r * s * 0.92 - 1.5, '#3d8f45'));
    ell(x - 6 * s, y - 60 * s, 11 * s, 8 * s, '#62b85a'); ell(x - 20 * s, y - 44 * s, 7 * s, 5 * s, '#62b85a'); ell(x + 12 * s, y - 46 * s, 8 * s, 5 * s, '#57ad52');
  }
  function bush(x, y, s = 1, col = '#3f9447') {
    shadow(x + 4, y + 2, 24 * s, 7 * s);
    [[-12, -10, 13], [12, -10, 13], [0, -18, 15]].forEach(([dx, dy, r]) => ell(x + dx * s, y + dy * s, r * s, r * s * 0.85, col, 2.5));
    [[-12, -10, 13], [12, -10, 13], [0, -18, 15]].forEach(([dx, dy, r]) => ell(x + dx * s, y + dy * s, r * s - 1.5, r * s * 0.85 - 1.5, col));
    ell(x - 4 * s, y - 24 * s, 6 * s, 4 * s, '#66b85e');
  }
  function lamp(x, y, t) {
    shadow(x + 3, y + 1, 10, 4);
    box(x - 3, y - 70, 6, 70, '#2e2a3a', 2); box(x - 8, y - 6, 16, 7, '#2e2a3a', 2);
    box(x - 9, y - 86, 18, 18, '#2e2a3a', 2.5, 3);
    c.fillStyle = '#ffe9a6'; c.fillRect(x - 6, y - 83, 12, 12);
    c.save(); const g = c.createRadialGradient(x, y - 77, 2, x, y - 77, 46); g.addColorStop(0, 'rgba(255,230,150,0.55)'); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 77, 46, 0, TAU); c.fill(); c.restore();
    if (NY) {
      c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(x, y - 87, 11, 3.5, 0, Math.PI, 0); c.fill();
      const cols = ['#ff3a4a', '#ffd34d', '#4ac0ff', '#5fe3a1'];
      for (let i = 0; i < 7; i++) { const yy = y - 64 + i * 9, xx = x + (i % 2 ? 4 : -4), on = (Math.floor(t * 3) + i) % 2; c.save(); if (on) { c.shadowColor = cols[i % 4]; c.shadowBlur = 6; } c.fillStyle = on ? cols[i % 4] : '#3a3048'; c.beginPath(); c.arc(xx, yy, 2.2, 0, TAU); c.fill(); c.restore(); }
    }
  }
  function bench(x, y, heart) {
    shadow(x + 4, y + 2, 42, 7);
    box(x - 38, y - 30, 76, 12, '#a8703f', 2.5, 3);
    box(x - 38, y - 16, 76, 10, '#b97c47', 2.5, 3);
    box(x - 34, y - 8, 6, 9, '#3a2c40', 2); box(x + 28, y - 8, 6, 9, '#3a2c40', 2);
    if (heart) {
      c.save(); c.translate(x, y - 24); c.fillStyle = '#c4243a';
      c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-8, -2, -5, -8, 0, -4); c.bezierCurveTo(5, -8, 8, -2, 0, 4); c.fill();
      c.strokeStyle = '#a8703f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(-1.5, -1); c.lineTo(1.5, 1); c.lineTo(0, 4); c.stroke(); c.restore();
    }
  }

  // ---------- здания ----------
  function tower(b, t) {
    const { x, y, w } = b, fh = 275, L = x - w / 2;
    shadow(x + 14, y + 4, w * 0.6, 14);
    // туман у основания
    for (let i = 0; i < 9; i++) { const ph = t * 0.6 + i; c.fillStyle = `rgba(110,40,140,${0.10 + 0.06 * Math.sin(ph)})`; c.beginPath(); c.ellipse(x - 120 + i * 30 + Math.sin(ph) * 8, y + 4, 34, 12, 0, 0, TAU); c.fill(); }
    box(L, y - fh, w, fh, '#3d3449', 3);
    // кирпичи
    c.strokeStyle = 'rgba(20,10,30,0.35)'; c.lineWidth = 1.5;
    for (let yy = y - fh + 12, row = 0; yy < y; yy += 12, row++) { c.beginPath(); c.moveTo(L + 2, yy); c.lineTo(L + w - 2, yy); c.stroke(); for (let xx = L + (row % 2 ? 12 : 24); xx < L + w; xx += 24) { c.beginPath(); c.moveTo(xx, yy - 12); c.lineTo(xx, yy); c.stroke(); } }
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(L + 3, y - fh + 3, 26, fh - 6);
    // крыша и антенна
    c.beginPath(); c.moveTo(L - 10, y - fh + 4); c.lineTo(L + 2, y - fh - 22); c.lineTo(L + w - 2, y - fh - 22); c.lineTo(L + w + 10, y - fh + 4); c.closePath(); pathStroke('#241d2e');
    box(x + 52, y - fh - 70, 5, 50, '#2e2a3a', 2);
    const blink = Math.sin(t * 4) > 0; ell(x + 54.5, y - fh - 74, 5, 5, blink ? '#ff2a3a' : '#5a1018', 2);
    // 15 окон = 15 этажей
    const rows = 5, cols = 3, ww = 40, wh = 26;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const wx = x - 66 + k * 66 - ww / 2 + 0, wy = y - fh + 14 + r * 38;
      const floor = 15 - (r * 3 + k);
      const anon = r === 0 && k === 1;
      const lit = anon ? 'red' : ([3, 7, 12].includes(floor) ? (floor === 7 && Math.sin(t * 9) > 0.6 ? false : true) : false);
      win(wx, wy, ww, wh, lit);
      if (anon) { c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = 12; c.fillStyle = '#fff4f4'; c.beginPath(); c.ellipse(wx + 13, wy + 13, 4, 2.2, 0.3, 0, TAU); c.ellipse(wx + 27, wy + 13, 4, 2.2, -0.3, 0, TAU); c.fill(); c.restore(); }
    }
    // табличка
    plate(x, y - 76, '15-Й ЭТАЖ', { bg: '#1a0f20', fg: '#ff3a4a', glow: '#ff2a3a', fs: 11 });
    // лифт
    box(x - 36, y - 58, 72, 58, '#6d6a78', 3, 3);
    box(x - 30, y - 52, 29, 52, '#a9adb8', 2); box(x + 1, y - 52, 29, 52, '#a9adb8', 2);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - 27, y - 49, 4, 44); c.fillRect(x + 4, y - 49, 4, 44);
  }
  // здания мини-игр: у каждой свой цвет, вывеска и украшение
  const ARC = {
    run: { wall: '#3b2f52', roof: '#1f1830', neon: '#ff4a5a', sign: 'ПОБЕГ', sub: 'ОТ АНОНА' },
    sky: { wall: '#bfe0ff', roof: '#ffffff', neon: '#ffd34d', sign: 'НЕБО', sub: 'ПЕРИ' },
    rhythm: { wall: '#2a1640', roof: '#140a22', neon: '#ff5fa8', sign: 'РИТМ', sub: 'YARROOWW?' },
    arrows: { wall: '#2b2230', roof: '#151018', neon: '#ff8fa8', sign: 'СТРЕЛЫ', sub: 'АЛЬБИНЫ' },
    hide: { wall: '#2a2a33', roof: '#121218', neon: '#c4243a', sign: 'ПРЯТКИ', sub: 'С АНОНОМ' },
  };
  function arcade(b, t) {
    const { x, y, w } = b, L = x - w / 2, A = ARC[b.gid] || ARC.run, H = 150, top = y - H;
    shadow(x + 8, y + 2, w * 0.55, 10);
    // стены и крыша
    box(L + 6, top, w - 12, H, A.wall, 3, 6);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(L + w - 40, top + 3, 30, H - 6);
    c.beginPath(); c.moveTo(L - 4, top + 4); c.lineTo(x, top - 46); c.lineTo(L + w + 4, top + 4); c.closePath(); c.fillStyle = A.roof; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    // окна
    const winCol = b.gid === 'hide' ? (Math.sin(t * 1.7) > 0.8 ? '#ff2a3a' : '#1a1a22') : b.gid === 'sky' ? '#fff6c8' : '#ffe9a6';
    [[L + 22, top + 46], [L + w - 52, top + 46]].forEach(([wx, wy]) => { box(wx, wy, 30, 26, winCol, 2.5, 3); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(wx + 14, wy + 2, 2, 22); });
    // дверь
    box(x - 20, y - 54, 40, 54, b.gid === 'sky' ? '#7fb8ff' : '#4a2c1c', 3, [12, 12, 0, 0]);
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(x + 11, y - 26, 2.5, 0, TAU); c.fill();
    // неоновая вывеска
    const on = 0.75 + 0.25 * Math.sin(t * 6 + x);
    box(x - 78, top + 6, 156, 34, '#1a1020', 3, 8);
    c.save(); c.shadowColor = A.neon; c.shadowBlur = 12 * on; c.fillStyle = A.neon; c.font = `13px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(A.sign, x, top + 19); c.restore();
    c.fillStyle = '#fff'; c.font = `7px ${PS}`; c.textAlign = 'center'; c.fillText(A.sub, x, top + 33);
    // украшение по теме
    if (b.gid === 'sky') { [[L + 10, top - 10, 1], [L + w - 14, top - 18, 0.8]].forEach(([cx, cy, k]) => { c.fillStyle = '#fff'; [[0, 0, 16], [14, 4, 12], [-14, 5, 11]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(cx + dx * k, cy + dy * k + Math.sin(t * 1.4 + cx) * 2, r * k, 0, TAU); c.fill(); }); }); c.save(); c.translate(x, top - 52 + Math.sin(t * 2) * 2); c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 14, 4, 0, 0, TAU); c.stroke(); c.restore(); }
    if (b.gid === 'run') { c.save(); c.translate(L + w - 22, top - 4); c.fillStyle = '#121018'; c.beginPath(); c.ellipse(0, 0, 10, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#ff3a4a'; c.beginPath(); c.ellipse(-4, -2, 2.4, 1.2, 0.3, 0, TAU); c.ellipse(4, -2, 2.4, 1.2, -0.3, 0, TAU); c.fill(); c.restore(); }
    if (b.gid === 'rhythm') { for (let i = 0; i < 7; i++) { const hgt = 6 + Math.abs(Math.sin(t * 6 + i * 1.3)) * 18; c.fillStyle = ['#ff5fa8', '#ffd34d', '#5fe3a1', '#4ac0ff'][i % 4]; c.fillRect(L + 22 + i * 9, top + 100 - hgt, 6, hgt); } c.fillStyle = '#ff5fa8'; c.font = `700 16px ${RB}`; c.fillText('♪', L + w - 30, top - 6 + Math.sin(t * 3) * 3); }
    if (b.gid === 'arrows') { c.save(); c.translate(L + w - 28, top + 98); c.rotate(-0.4); c.strokeStyle = '#d8cfc2'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, 0); c.lineTo(18, 0); c.stroke(); c.fillStyle = '#c4243a'; c.beginPath(); c.moveTo(18, 0); c.lineTo(10, -5); c.lineTo(10, 5); c.fill(); c.restore(); c.fillStyle = '#c4243a'; c.beginPath(); const hx = L + 34, hy = top + 102; c.moveTo(hx, hy + 8); c.bezierCurveTo(hx - 12, hy, hx - 8, hy - 10, hx, hy - 4); c.bezierCurveTo(hx + 8, hy - 10, hx + 12, hy, hx, hy + 8); c.fill(); c.strokeStyle = '#1a1020'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, hy - 4); c.lineTo(hx - 2, hy + 1); c.lineTo(hx + 2, hy + 4); c.stroke(); }
    if (b.gid === 'hide') { c.strokeStyle = 'rgba(200,200,220,0.5)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(L + 8 + i * 4, top + 6); c.lineTo(L + 30 - i * 3, top + 24 + i * 4); c.stroke(); } c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(L + 6, top, w - 12, 10); }
  }
  function site(b, t) {
    const { x, y, w } = b, L = x - w / 2;
    // площадка
    c.fillStyle = '#b48a5c'; c.beginPath(); c.roundRect(L + 6, y - 150, w - 12, 150, 10); c.fill();
    const r = rng(x + y);
    for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,60,30,0.35)' : 'rgba(240,210,160,0.4)'; c.beginPath(); c.arc(L + 14 + r() * (w - 28), y - 140 + r() * 120, 2 + r() * 3, 0, TAU); c.fill(); }
    // каркас будущего здания
    const posts = [L + 30, x - 30, x + 30, L + w - 30], wood = '#c98a4b';
    [y - 40, y - 95, y - 150].forEach(yy => box(L + 24, yy - 5, w - 48, 9, wood, 2.5));
    posts.forEach(px => box(px - 5, y - 155, 10, 125, wood, 2.5));
    c.strokeStyle = '#e0a868'; c.lineWidth = 3;
    [[L + 30, x - 30], [x + 30, L + w - 30]].forEach(([a, d]) => { c.beginPath(); c.moveTo(a, y - 40); c.lineTo(d, y - 95); c.moveTo(a, y - 95); c.lineTo(d, y - 40); c.stroke(); });
    // кран
    if (b.crane) {
      const mx = L + w - 18;
      box(mx - 6, y - 260, 12, 230, '#f2b632', 2.5);
      c.strokeStyle = '#b07a10'; c.lineWidth = 2; for (let yy = y - 255; yy < y - 35; yy += 16) { c.beginPath(); c.moveTo(mx - 5, yy); c.lineTo(mx + 5, yy + 16); c.stroke(); }
      box(mx - 130, y - 266, 150, 10, '#f2b632', 2.5);
      const sw = Math.sin(t * 1.2) * 4;
      c.strokeStyle = '#2e2a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx - 100, y - 256); c.lineTo(mx - 100 + sw, y - 190); c.stroke();
      box(mx - 112 + sw, y - 190, 24, 16, '#7a5236', 2.5);
    }
    // забор
    const fy = y - 36;
    for (let px = L; px < L + w - 4; px += 16) { if (Math.abs(px + 8 - x) < 30) continue; c.beginPath(); c.moveTo(px + 1, fy + 36); c.lineTo(px + 1, fy + 6); c.lineTo(px + 8, fy); c.lineTo(px + 15, fy + 6); c.lineTo(px + 15, fy + 36); c.closePath(); pathStroke('#d9a066', 2); }
    c.fillStyle = '#9a6a3a'; c.fillRect(L + 2, fy + 14, x - 30 - L - 2, 4); c.fillRect(x + 30, fy + 14, L + w - 2 - x - 30, 4);
    // табличка «скоро»
    box(x - 64, y - 108, 128, 52, '#ffd34d', 3, 5);
    c.save(); c.beginPath(); c.rect(x - 61, y - 105, 122, 46); c.clip();
    c.fillStyle = '#2a2230'; for (let k = -6; k < 12; k++) { c.beginPath(); c.moveTo(x - 64 + k * 16, y - 105); c.lineTo(x - 56 + k * 16, y - 105); c.lineTo(x - 72 + k * 16, y - 59); c.lineTo(x - 80 + k * 16, y - 59); c.fill(); }
    c.restore();
    box(x - 54, y - 100, 108, 36, '#ffd34d', 2, 3);
    c.fillStyle = '#2a2230'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `11px ${PS}`; c.fillText('СКОРО', x, y - 90);
    c.font = `700 15px ${RB}`; c.fillText(b.name.toLowerCase().replace('игра', 'игра'), x, y - 73);
    // конусы
    [x - 46, x + 46].forEach(cx => { c.beginPath(); c.moveTo(cx - 9, y + 2); c.lineTo(cx, y - 22); c.lineTo(cx + 9, y + 2); c.closePath(); pathStroke('#ff7a2a', 2); c.fillStyle = '#fff'; c.fillRect(cx - 4.5, y - 11, 9, 4); });
  }
  function shop(b, t) {
    const { x, y, w } = b, fh = 110, L = x - w / 2;
    shadow(x + 10, y + 3, w * 0.6, 12);
    box(L, y - fh, w, fh, '#2f9e8f', 3);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(L + 3, y - fh + 3, 18, fh - 6);
    // окно-прилавок с продавцом
    box(x - 64, y - 96, 128, 58, '#1d1424', 3, 4);
    if (window.CHARS) { c.save(); c.beginPath(); c.rect(x - 61, y - 93, 122, 52); c.clip(); CHARS.draw(c, 'glori', x, y - 4, 96, { t }); c.restore(); }
    box(x - 72, y - 42, 144, 11, '#a8703f', 3, 2);
    if (window.ITEMS) ITEMS.icon(c, 'tee_yarrooww', x - 44, y - 52, 30, { side: 'front' });
    if (window.CHARS) { CHARS.coin(c, 1, x + 40, y - 50, 7, 0); CHARS.coin(c, 1, x + 52, y - 50, 7, 0); CHARS.coin(c, 1, x + 46, y - 58, 7, 0); }
    box(x - 70, y - 30, 140, 30, '#257f73', 3);
    // полосатый навес
    const top = y - fh - 40, bot = y - fh + 6;
    c.save(); c.beginPath(); c.moveTo(L - 14, bot); c.lineTo(L + 2, top); c.lineTo(L + w - 2, top); c.lineTo(L + w + 14, bot); c.closePath(); c.clip();
    for (let k = 0; k < 12; k++) { c.fillStyle = k % 2 ? '#fff4e8' : '#e3262f'; c.beginPath(); const x0 = L - 14 + k * (w + 28) / 11; c.moveTo(x0, bot); c.lineTo(L + 2 + k * (w - 4) / 11, top); c.lineTo(L + 2 + (k + 1) * (w - 4) / 11, top); c.lineTo(x0 + (w + 28) / 11, bot); c.closePath(); c.fill(); }
    c.restore();
    c.beginPath(); c.moveTo(L - 14, bot); c.lineTo(L + 2, top); c.lineTo(L + w - 2, top); c.lineTo(L + w + 14, bot); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    for (let k = 0; k < 11; k++) { const x0 = L - 14 + k * (w + 28) / 11 + (w + 28) / 22; c.beginPath(); c.arc(x0, bot, (w + 28) / 22, 0, Math.PI); pathStroke(k % 2 ? '#fff4e8' : '#e3262f', 2.5); }
    plate(x, top - 6, 'ЛАРЁК', { bg: '#ffd34d', fg: '#3a1c10', fs: 13 });
  }
  function med(b, t) {
    const { x, y, w } = b, fh = 110, L = x - w / 2;
    shadow(x + 10, y + 3, w * 0.6, 12);
    box(L, y - fh, w, fh, '#eef3f1', 3);
    roof(x, y, w, fh, 34, '#4fbf9a', '#349978');
    // зелёный крест
    box(L + 22, y - 86, 40, 40, '#fff', 2.5, 6); c.fillStyle = '#20a46a'; c.fillRect(L + 37, y - 80, 10, 28); c.fillRect(L + 28, y - 71, 28, 10);
    win(L + w - 62, y - 86, 40, 32, false);
    box(x - 22, y - 62, 44, 62, '#8fd3e8', 3, 3); c.fillStyle = '#fff'; c.fillRect(x - 3, y - 50, 6, 18); c.fillRect(x - 9, y - 44, 18, 6);
    plate(x, y - fh - 18, 'МЕДПУНКТ', { bg: '#fff', fg: '#20a46a', fs: 11 });
  }
  function blackMarket(b, t) {
    const { x, y, w } = b, fh = 95, L = x - w / 2;
    shadow(x + 10, y + 3, w * 0.62, 13);
    // ящики
    box(L - 44, y - 34, 36, 34, '#7a5236', 2.5); box(L - 38, y - 62, 30, 28, '#8b6240', 2.5);
    // тело шатра
    c.save(); c.beginPath(); c.rect(L, y - fh, w, fh); c.clip();
    for (let k = 0; k < 11; k++) { c.fillStyle = k % 2 ? '#4a1a5c' : '#1a1022'; c.fillRect(L + k * w / 11, y - fh, w / 11 + 1, fh); }
    c.restore(); c.lineWidth = 3; c.strokeStyle = OUT; c.strokeRect(L, y - fh, w, fh);
    // купол
    const apx = x, apy = y - fh - 100;
    for (let k = 0; k < 10; k++) { const a = L - 14 + k * (w + 28) / 10, d = a + (w + 28) / 10; c.beginPath(); c.moveTo(a, y - fh); c.lineTo(apx, apy); c.lineTo(d, y - fh); c.closePath(); c.fillStyle = k % 2 ? '#4a1a5c' : '#1a1022'; c.fill(); }
    c.beginPath(); c.moveTo(L - 14, y - fh); c.lineTo(apx, apy); c.lineTo(L + w + 14, y - fh); c.closePath(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    for (let k = 0; k < 10; k++) { const x0 = L - 14 + k * (w + 28) / 10 + (w + 28) / 20; c.beginPath(); c.arc(x0, y - fh, (w + 28) / 20, 0, Math.PI); pathStroke(k % 2 ? '#7a1020' : '#2a1030', 2); }
    c.strokeStyle = '#2e2a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(apx, apy); c.lineTo(apx, apy - 26); c.stroke();
    c.beginPath(); c.moveTo(apx, apy - 26); c.lineTo(apx + 24 + Math.sin(t * 3) * 3, apy - 20); c.lineTo(apx, apy - 13); c.closePath(); pathStroke('#c4243a', 2);
    // вход со шторами
    c.beginPath(); c.moveTo(x - 36, y); c.lineTo(x - 36, y - 56); c.quadraticCurveTo(x, y - 86, x + 36, y - 56); c.lineTo(x + 36, y); c.closePath(); pathStroke('#0a0610');
    c.beginPath(); c.moveTo(x - 36, y - 56); c.quadraticCurveTo(x - 20, y - 74, x - 4, y - 72); c.quadraticCurveTo(x - 22, y - 40, x - 30, y); c.lineTo(x - 36, y); c.closePath(); pathStroke('#7a1020', 2);
    c.beginPath(); c.moveTo(x + 36, y - 56); c.quadraticCurveTo(x + 20, y - 74, x + 4, y - 72); c.quadraticCurveTo(x + 22, y - 40, x + 30, y); c.lineTo(x + 36, y); c.closePath(); pathStroke('#7a1020', 2);
    // хозяин (силуэт, пришлёшь позже)

    // неоновая вывеска
    const flick = Math.sin(t * 11) > -0.9 ? 1 : 0.4;
    c.save(); c.globalAlpha = flick; plate(x, y - fh - 4, 'ВСЁ ИЛИ НИЧЕГО', { bg: '#0d0812', fg: '#ff3a4a', glow: '#ff2a3a', fs: 10, border: '#5a1a6a' }); c.restore();
    plate(x - 78, y - 44, '50/50', { bg: '#0d0812', fg: '#d58bff', glow: '#b04bff', fs: 9, pad: 6, border: '#5a1a6a' });
    // кости
    [[L + w + 26, y - 2, 0.1], [L + w + 50, y - 10, -0.2]].forEach(([dx, dy, rot]) => {
      c.save(); c.translate(dx, dy); c.rotate(rot); box(-12, -24, 24, 24, '#f4f0f8', 2.5, 4); c.fillStyle = '#c4243a';
      [[-5, -17], [5, -7], [0, -12]].forEach(([px, py]) => { c.beginPath(); c.arc(px, py, 2.6, 0, TAU); c.fill(); }); c.restore();
    });
    // фиолетовые фонарики
    [[L - 4, y - 70], [L + w + 4, y - 70]].forEach(([lx, ly]) => {
      const g = c.createRadialGradient(lx, ly, 2, lx, ly, 40); g.addColorStop(0, 'rgba(190,90,255,0.6)'); g.addColorStop(1, 'rgba(190,90,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 40, 0, TAU); c.fill();
      ell(lx, ly, 7, 9, '#d58bff', 2);
    });
  }

  // ---------- объекты площади ----------
  // новогодняя ёлка прямо в замёрзшем фонтане
  function nyTree(t) {
    const x = CX, y = CY;
    ell(x, y + 16, 96, 66, '#9aa8b8', 3);
    ell(x, y, 96, 64, '#dde6f0', 3);
    ell(x, y + 2, 80, 50, '#b9dcf2', 0);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - 30, y - 12, 26, 7, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 34, y + 18, 18, 5, 0.2, 0, TAU); c.fill();
    // ствол и ярусы
    box(x - 8, y - 14, 16, 22, '#6b4630', 2.5, 3);
    const tiers = [[y - 6, 74, 46], [y - 46, 60, 44], [y - 84, 46, 42], [y - 118, 32, 38]];
    tiers.forEach(([by, w, h], i) => {
      c.beginPath(); c.moveTo(x - w, by); c.quadraticCurveTo(x - w * 0.5, by + 8, x, by + 4); c.quadraticCurveTo(x + w * 0.5, by + 8, x + w, by); c.lineTo(x, by - h - 10); c.closePath();
      c.fillStyle = i % 2 ? '#1f7a44' : '#226d3e'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
      c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(x - w + 6, by - 2); c.quadraticCurveTo(x - w * 0.5, by + 4, x - w * 0.2, by - 2); c.quadraticCurveTo(x - w * 0.55, by - 8, x - w + 6, by - 2); c.fill();
      c.beginPath(); c.moveTo(x + w - 6, by - 2); c.quadraticCurveTo(x + w * 0.55, by + 4, x + w * 0.25, by - 1); c.quadraticCurveTo(x + w * 0.6, by - 8, x + w - 6, by - 2); c.fill();
    });
    // гирлянда
    const cols = ['#ff3a4a', '#ffd34d', '#4ac0ff', '#5fe3a1', '#ff8fe0'];
    for (let i = 0; i < 26; i++) {
      const k = i / 25, yy = y - 10 - k * 118, half = 66 * (1 - k * 0.82), xx = x + Math.sin(k * 15) * half * 0.9;
      const on = (Math.floor(t * 4) + i) % 3 !== 0, col = cols[i % cols.length];
      c.save(); if (on) { c.shadowColor = col; c.shadowBlur = 8; } c.fillStyle = on ? col : '#3a3048'; c.beginPath(); c.arc(xx, yy, 3.2, 0, TAU); c.fill(); c.restore();
    }
    // игрушки
    [[-34, -28, '#ffd34d'], [30, -20, '#ff3a4a'], [-18, -64, '#4ac0ff'], [22, -76, '#ff8fe0'], [0, -104, '#ffd34d']].forEach(([dx, dy, col]) => { ell(x + dx, y + dy, 6, 6, col, 1.8); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x + dx - 2, y + dy - 2, 1.8, 0, TAU); c.fill(); });
    // звезда
    c.save(); c.translate(x, y - 140); c.rotate(Math.sin(t * 1.5) * 0.06); c.shadowColor = '#ffd34d'; c.shadowBlur = 16 + 6 * Math.sin(t * 3);
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 15; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd34d'; c.fill(); c.shadowBlur = 0; c.lineWidth = 2.2; c.strokeStyle = OUT; c.stroke(); c.restore();
    // подарки под ёлкой
    [[-52, 34, 26, 20, '#e3262f', '#ffd34d'], [44, 36, 22, 24, '#4a7ae0', '#fff'], [-8, 44, 30, 18, '#2fbf7a', '#ff3a4a']].forEach(([dx, dy, w, h, col, rib]) => {
      box(x + dx - w / 2, y + dy - h, w, h, col, 2.2, 3); c.fillStyle = rib; c.fillRect(x + dx - 2.5, y + dy - h + 1, 5, h - 2); c.fillRect(x + dx - w / 2 + 1, y + dy - h / 2 - 2, w - 2, 4);
      c.beginPath(); c.ellipse(x + dx - 5, y + dy - h - 3, 5, 3, -0.5, 0, TAU); c.ellipse(x + dx + 5, y + dy - h - 3, 5, 3, 0.5, 0, TAU); c.fillStyle = rib; c.fill();
    });
  }
  function fountain(t) {
    if (NY) return nyTree(t);
    const x = CX, y = CY;
    ell(x, y + 16, 96, 66, '#8d8579', 3);
    ell(x, y, 96, 64, '#c4baac', 3);
    ell(x, y + 2, 80, 50, '#3f9fd6', 0);
    c.save(); c.beginPath(); c.ellipse(x, y + 2, 80, 50, 0, 0, TAU); c.clip();
    for (let i = 0; i < 3; i++) { const k = ((t * 0.4 + i / 3) % 1); c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y + 4, 24 + k * 60, 14 + k * 36, 0, 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x - 36, y - 18, 18, 5, -0.2, 0, TAU); c.fill();
    c.restore();
    // постамент и статуя-монета
    ell(x, y + 6, 22, 11, '#a99f92', 2.5);
    box(x - 11, y - 44, 22, 50, '#c4baac', 2.5);
    ell(x, y - 44, 16, 7, '#d8cfc2', 2.5);
    if (window.CHARS) CHARS.coin(c, 1.4, x, y - 74, 26, t * 0.5);
    // струи
    c.fillStyle = 'rgba(200,235,255,0.9)';
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = ((t * 1.3 + i * 0.37) % 1); const px = x + Math.cos(a) * 52 * k, py = y - 50 + 90 * k * k - 40 * k + Math.sin(a) * 22 * k; c.beginPath(); c.arc(px, py, 3, 0, TAU); c.fill(); }
  }
  function leaders(x, y, t) {
    shadow(x + 6, y + 2, 70, 8);
    box(x - 64, y - 60, 8, 60, '#5a3e2c', 2.5); box(x + 56, y - 60, 8, 60, '#5a3e2c', 2.5);
    box(x - 76, y - 128, 152, 92, '#1f2452', 3, 6); box(x - 70, y - 122, 140, 80, '#151a3c', 2, 4);
    c.fillStyle = '#ffd34d'; c.font = `10px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ЛИДЕРЫ', x, y - 110);
    ['#ffd34d', '#d3d7e0', '#d58a4a'].forEach((col, i) => { ell(x - 52, y - 92 + i * 18, 6, 6, col, 1.5); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x - 40, y - 94 + i * 18, 70 - i * 12, 5); c.fillStyle = col; c.fillRect(x + 38, y - 94 + i * 18, 20, 5); });
    // кубок
    c.beginPath(); c.moveTo(x - 16, y - 150); c.lineTo(x + 16, y - 150); c.quadraticCurveTo(x + 14, y - 132, x, y - 130); c.quadraticCurveTo(x - 14, y - 132, x - 16, y - 150); c.closePath(); pathStroke('#ffd34d', 2.5);
    box(x - 3, y - 131, 6, 6, '#e0a830', 2); box(x - 10, y - 128, 20, 5, '#e0a830', 2);
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x - 10, y - 147, 4, 10);
  }
  function wheel(x, y, t) {
    shadow(x + 6, y + 2, 52, 8);
    c.strokeStyle = OUT; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x, y - 74); c.lineTo(x + 34, y); c.stroke();
    c.strokeStyle = '#c9a36a'; c.lineWidth = 5; c.stroke();
    const hy = y - 78, R = 48, cols = ['#ff8fb3', '#ffd34d', '#8fd3e8', '#b9a6ff', '#9be08a', '#ffb36b', '#ff8fb3', '#fff4c2'];
    // крылышки
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x + s * 40, hy - 8); c.quadraticCurveTo(x + s * 86, hy - 44, x + s * 76, hy + 4); c.quadraticCurveTo(x + s * 66, hy - 2, x + s * 60, hy + 14); c.quadraticCurveTo(x + s * 52, hy + 4, x + s * 40, hy + 10); c.closePath(); pathStroke('#ffffff', 2.5); });
    const rot = t * 0.7;
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x, hy); c.arc(x, hy, R, rot + i * TAU / 8, rot + (i + 1) * TAU / 8); c.closePath(); c.fillStyle = cols[i]; c.fill(); }
    c.beginPath(); c.arc(x, hy, R, 0, TAU); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.arc(x, hy, R - 4, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#ffd34d'; c.stroke();
    for (let i = 0; i < 8; i++) { const a = rot + i * TAU / 8; ell(x + Math.cos(a) * (R - 4), hy + Math.sin(a) * (R - 4), 2.5, 2.5, '#fff'); }
    ell(x, hy, 9, 9, '#ffd34d', 2.5);
    c.beginPath(); c.moveTo(x - 9, hy - R - 12); c.lineTo(x + 9, hy - R - 12); c.lineTo(x, hy - R + 6); c.closePath(); pathStroke('#c4243a', 2.5);
    c.save(); c.shadowColor = '#ffe28a'; c.shadowBlur = 12; c.beginPath(); c.ellipse(x, hy - R - 26, 26, 7, 0, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#ffd34d'; c.stroke(); c.restore();
  }
  function quests(x, y, t) {
    shadow(x + 5, y + 2, 56, 7);
    box(x - 48, y - 52, 7, 52, '#5a3e2c', 2.5); box(x + 41, y - 52, 7, 52, '#5a3e2c', 2.5);
    box(x - 58, y - 108, 116, 70, '#c28a52', 3, 4); box(x - 52, y - 102, 104, 58, '#d9a56a', 0);
    [[-42, -98, '#fff', -0.08], [-8, -96, '#ffe98a', 0.06], [22, -98, '#fff', -0.04], [-30, -72, '#ffb3c8', 0.05], [6, -70, '#fff', -0.06]].forEach(([dx, dy, col, r]) => {
      c.save(); c.translate(x + dx + 12, y + dy + 11); c.rotate(r); box(-12, -11, 24, 22, col, 1.5); c.fillStyle = 'rgba(60,40,40,0.5)'; c.fillRect(-8, -5, 16, 2); c.fillRect(-8, 0, 12, 2); c.fillStyle = '#c4243a'; c.beginPath(); c.arc(0, -9, 2.4, 0, TAU); c.fill(); c.restore();
    });
    const by = y - 134 + Math.sin(t * 3) * 3;
    ell(x, by, 15, 15, '#ffd34d', 3); c.fillStyle = '#3a1c10'; c.font = `14px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x + 1, by + 1);
  }
  function gate(t) {
    const x = SPOT.gate.x, y = SPOT.gate.y;
    [x - 104, x + 104].forEach(px => { shadow(px + 4, y + 2, 22, 6); box(px - 16, y - 108, 32, 108, '#bdb3a5', 3, 3); box(px - 20, y - 114, 40, 12, '#9b8f7f', 3, 2); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(px + 4, y - 102, 10, 98); });
    box(x - 128, y - 148, 256, 40, '#6b3fd1', 3, 8);
    c.fillStyle = '#ffd34d'; c.font = `13px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DANCHIK LAND', x, y - 127);
    box(x - 56, y - 194, 112, 48, '#1a1020', 3, 10);
    c.save(); c.shadowColor = '#ffd34d'; c.shadowBlur = 10; c.fillStyle = '#ffd34d'; c.font = `24px ${PS}`; c.fillText('DMG', x + 2, y - 168); c.restore();
    if (NY) {
      c.fillStyle = '#f4f8ff'; c.beginPath(); c.roundRect(x - 60, y - 200, 120, 10, 5); c.fill(); c.beginPath(); c.roundRect(x - 132, y - 152, 264, 9, 5); c.fill();
      const cols = ['#ff3a4a', '#ffd34d', '#4ac0ff', '#5fe3a1', '#ff8fe0'];
      c.strokeStyle = '#2a4a2a'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 24; i++) { const xx = x - 126 + i * 10.5, yy = y - 104 + Math.sin(i / 24 * Math.PI) * 10; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
      for (let i = 0; i <= 24; i += 2) { const xx = x - 126 + i * 10.5, yy = y - 104 + Math.sin(i / 24 * Math.PI) * 10 + 3, on = (Math.floor(t * 4) + i / 2) % 3 !== 0, col = cols[(i / 2) % 5]; c.save(); if (on) { c.shadowColor = col; c.shadowBlur = 8; } c.fillStyle = on ? col : '#3a3048'; c.beginPath(); c.arc(xx, yy, 3.4, 0, TAU); c.fill(); c.restore(); }
    }
  }
  function cat(x, y, t) {
    shadow(x + 3, y + 1, 14, 4);
    const tail = Math.sin(t * 3) * 4;
    c.strokeStyle = OUT; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 8, y - 4); c.quadraticCurveTo(x + 22, y - 6, x + 20 + tail, y - 22); c.stroke();
    c.strokeStyle = '#17131c'; c.lineWidth = 3.5; c.stroke();
    ell(x, y - 9, 11, 10, '#17131c', 2.5); ell(x - 1, y - 22, 9, 8, '#17131c', 2.5);
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x - 1 + s * 3, y - 28); c.lineTo(x - 1 + s * 8, y - 34); c.lineTo(x - 1 + s * 8.5, y - 25); c.closePath(); pathStroke('#17131c', 2); });
    c.fillStyle = '#ffd34d'; [-4, 2].forEach(dx => { c.beginPath(); c.ellipse(x + dx, y - 22, 1.8, 2.2, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#c4243a'; c.fillRect(x - 6, y - 16, 10, 2.5);
  }
  // глаза Анона появляются ненадолго раз в ~30 секунд
  const eyesOn = t => (t % 30) < 8;
  function anonBush(x, y, t) {
    bush(x, y, 1.2, '#2f7a3e');
    const ph = t % 30; if (ph >= 8) return;
    const op = Math.min(1, ph * 2, (8 - ph) * 2) * (0.6 + 0.4 * Math.sin(t * 2)) * (Math.sin(t * 1.7) > -0.92 ? 1 : 0);
    c.save(); c.globalAlpha = op; c.shadowColor = '#ff2a3a'; c.shadowBlur = 10; c.fillStyle = '#ff3a4a';
    c.beginPath(); c.ellipse(x - 7, y - 20, 4, 2, 0.3, 0, TAU); c.ellipse(x + 7, y - 20, 4, 2, -0.3, 0, TAU); c.fill(); c.restore();
  }
  function graffitiWall(x, y) {
    shadow(x + 6, y + 2, 76, 6);
    box(x - 70, y - 74, 140, 74, '#a8573f', 3);
    c.strokeStyle = 'rgba(60,20,15,0.45)'; c.lineWidth = 1.5;
    for (let yy = y - 64, row = 0; yy < y; yy += 10, row++) { c.beginPath(); c.moveTo(x - 68, yy); c.lineTo(x + 68, yy); c.stroke(); for (let xx = x - 70 + (row % 2 ? 10 : 20); xx < x + 70; xx += 20) { c.beginPath(); c.moveTo(xx, yy - 10); c.lineTo(xx, yy); c.stroke(); } }
    box(x - 74, y - 80, 148, 8, '#7d3f2e', 2.5);
    c.save(); c.translate(x, y - 34); c.rotate(-0.08);
    c.font = '20px "Luckiest Guy", Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5; c.strokeStyle = '#1a1020'; c.strokeText('YARROOWW?', 0, 0);
    c.fillStyle = '#ff5fa8'; c.fillText('YARROOWW?', 0, 0);
    c.fillStyle = '#ff5fa8'; [[-38, 10, 10], [-6, 11, 14], [30, 10, 8]].forEach(([dx, dy, l]) => { c.fillRect(dx, dy, 2.5, l); c.beginPath(); c.arc(dx + 1.2, dy + l, 2, 0, TAU); c.fill(); });
    c.restore();
  }
  function manhole(x, y) {
    ell(x, y, 22, 14, '#6d6a78', 2.5); ell(x, y, 17, 10, '#85828f', 0);
    c.strokeStyle = 'rgba(40,36,50,0.6)'; c.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 6, y - 9); c.lineTo(x + k * 6, y + 9); c.stroke(); }
    c.fillStyle = '#2a2632'; c.font = `9px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('13', x + 1, y + 1);
  }
  function footprints() {
    for (let i = 0; i < 9; i++) { const k = i / 8, x = 232 - 88 * k + (i % 2 ? 7 : -7), y = 372 - 175 * k; c.fillStyle = 'rgba(50,70,40,0.45)'; c.beginPath(); c.ellipse(x, y, 4, 6.5, -0.45, 0, TAU); c.fill(); }
    // табличка «?»
    const x = 140, y = 178; shadow(x + 3, y + 1, 12, 4); box(x - 3, y - 44, 6, 44, '#6b4630', 2); box(x - 22, y - 62, 44, 26, '#c98a4b', 2.5, 3);
    c.fillStyle = '#3a1c10'; c.font = `14px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + 1, y - 48);
  }
  function stash(x, y, t) {
    if (window.CHARS) { CHARS.coin(c, 1, x - 8, y - 2, 8, 0.3); CHARS.coin(c, 1, x + 7, y, 8, 0.1); }
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5));
    c.save(); c.globalAlpha = a; c.fillStyle = '#fff6c8'; c.beginPath(); const sx = x + 14, sy = y - 16, r = 7;
    c.moveTo(sx, sy - r); c.quadraticCurveTo(sx, sy, sx + r, sy); c.quadraticCurveTo(sx, sy, sx, sy + r); c.quadraticCurveTo(sx, sy, sx - r, sy); c.quadraticCurveTo(sx, sy, sx, sy - r); c.fill(); c.restore();
  }

  // ---------- деревья по краям (фиксированный «случайный» набор) ----------
  const TREES = (() => {
    const r = rng(23), list = [];
    for (let x = 30; x < W; x += 62) { list.push([x + r() * 20, 60 + r() * 26, 0.9 + r() * 0.35, r() < 0.35 ? 'pine' : 'oak']); if (!(x > 860 && x < 1060)) list.push([x + r() * 20, H - 8 - r() * 16, 0.9 + r() * 0.35, r() < 0.35 ? 'pine' : 'oak']); }
    for (let y = 150; y < H - 60; y += 66) { list.push([28 + r() * 30, y + r() * 20, 0.9 + r() * 0.3, r() < 0.35 ? 'pine' : 'oak']); list.push([W - 28 - r() * 30, y + r() * 20, 0.9 + r() * 0.3, r() < 0.35 ? 'pine' : 'oak']); }
    [[740, 330, 1], [1215, 335, 0.95], [1575, 330, 0.9], [640, 610, 1.05], [1285, 600, 1], [590, 830, 1], [1560, 1000, 0.9], [1600, 1160, 1.1], [300, 560, 0.85], [1820, 640, 1], [1110, 1000, 0.9], [210, 1160, 1]].forEach(([x, y, s]) => list.push([x, y, s, 'oak']));
    return list;
  })();
  const BUSHES = [[700, 320], [1260, 950], [1180, 1010], [560, 700], [1600, 700], [330, 860], [780, 1060]];
  const LAMPS = [[770, 430], [1150, 420], [742, 640], [1178, 640], [790, 815], [1130, 840], [1010, 1075], [910, 395]];

  // ---------- рисование ----------
  function draw(ctx, t = 0, o = {}) {
    c = ctx; T = t;
    ground();
    // тёмный переулок у «Всё или ничего»
    const g = c.createRadialGradient(430, 990, 40, 430, 990, 300); g.addColorStop(0, 'rgba(25,5,40,0.55)'); g.addColorStop(1, 'rgba(25,5,40,0)'); c.fillStyle = g; c.fillRect(100, 690, 660, 510);
    roads(); plaza();
    footprints(); manhole(700, 395);
    const objs = [];
    const put = (y, f) => objs.push([y, f]);
    Object.values(B).forEach(b => put(b.y, () => ({ tower, soon: site, game: arcade, shop, med, bm: blackMarket })[b.kind](b, t)));
    TREES.forEach(([x, y, s, k]) => put(y, () => tree(x, y, s, k)));
    BUSHES.forEach(([x, y]) => put(y, () => bush(x, y)));
    LAMPS.forEach(([x, y]) => put(y, () => lamp(x, y, t)));
    put(CY + 66, () => fountain(t));
    put(SPOT.leaders.y, () => leaders(SPOT.leaders.x, SPOT.leaders.y, t));
    put(SPOT.wheel.y, () => wheel(SPOT.wheel.x, SPOT.wheel.y, t));
    put(SPOT.quests.y, () => quests(SPOT.quests.x, SPOT.quests.y, t));
    put(SPOT.gate.y, () => gate(t));
    put(925, () => bench(650, 925, true));
    put(985, () => cat(790, 985, t));
    put(245, () => anonBush(1185, 245, t));
    put(1035, () => graffitiWall(672, 1035));
    put(1150, () => stash(1590, 1150, t));
    if (window.CHARS) NPC.forEach((n, i) => put(n.y, () => CHARS.draw(c, n.id, n.x, n.y, 64, { t: t + i * 0.8 })));
    if (window.ART) put(994, () => ART.drawHero(c, 1022, 994, 60, { gender: 'm', style: 'chibi' }, { t }));
    objs.sort((a, b) => a[0] - b[0]).forEach(([, f]) => { c.save(); f(); c.restore(); });
    // подписи
    if (o.tags !== false) {
      NPC.forEach(n => tag(n.x, n.y - 86, n.name, n.id === 'albina' ? '#ff8fa8' : n.id === 'zhibek' ? '#ff6a7a' : '#fff'));
      tag(1022, 912, 'ТЫ', '#ffd34d');
      tag(SPOT.wheel.x, SPOT.wheel.y + 18, 'Колесо Пери', '#ffe28a');
      tag(SPOT.leaders.x, SPOT.leaders.y + 18, 'Доска лидеров', '#ffe28a');
      tag(SPOT.quests.x, SPOT.quests.y + 18, 'Задания дня', '#ffe28a');
    }
    // метки пасхалок (только на схеме, в игре их не видно)
    if (o.markers) EGGS.forEach(e => {
      c.save(); c.setLineDash([5, 4]); c.strokeStyle = '#ffd34d'; c.lineWidth = 2.5; c.beginPath(); c.arc(e.x, e.y - 14, 34, 0, TAU); c.stroke(); c.restore();
      ell(e.x + 30, e.y - 44, 15, 15, '#ffd34d', 3);
      c.fillStyle = '#2a0c10'; c.font = `12px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(e.n), e.x + 31, e.y - 43);
    });
  }

  // ================= для игры: слои, препятствия, точки =================
  function drawGround(ctx) {
    c = ctx; T = 0;
    ground();
    const g = c.createRadialGradient(430, 990, 40, 430, 990, 300); g.addColorStop(0, 'rgba(25,5,40,0.55)'); g.addColorStop(1, 'rgba(25,5,40,0)'); c.fillStyle = g; c.fillRect(100, 690, 660, 510);
    roads(); plaza(); footprints(); manhole(700, 395);
  }
  // статичные объекты: d — глубина (y у земли), bb — рамка для отсечения [x0,y0,x1,y1]
  function objects() {
    const L = [], put = (d, bb, f) => L.push({ d, bb, f: (ctx, t) => { c = ctx; T = t; f(t); } });
    const KIND = { tower, soon: site, game: arcade, shop, med, bm: blackMarket };
    Object.values(B).forEach(b => {
      const up = b.kind === 'tower' ? 380 : b.crane ? 290 : 240;
      put(b.y, [b.x - b.w / 2 - 80, b.y - up, b.x + b.w / 2 + 80, b.y + 30], t => KIND[b.kind](b, t));
    });
    TREES.forEach(([x, y, s, k]) => put(y, [x - 50 * s, y - 110 * s, x + 50 * s, y + 12], () => tree(x, y, s, k)));
    BUSHES.forEach(([x, y]) => put(y, [x - 40, y - 50, x + 40, y + 10], () => bush(x, y)));
    LAMPS.forEach(([x, y]) => put(y, [x - 50, y - 130, x + 50, y + 10], t => lamp(x, y, t)));
    put(CY + 66, [CX - 110, CY - 170, CX + 110, CY + 90], t => fountain(t));
    put(SPOT.leaders.y, [SPOT.leaders.x - 90, SPOT.leaders.y - 160, SPOT.leaders.x + 90, SPOT.leaders.y + 12], t => leaders(SPOT.leaders.x, SPOT.leaders.y, t));
    put(SPOT.wheel.y, [SPOT.wheel.x - 100, SPOT.wheel.y - 170, SPOT.wheel.x + 100, SPOT.wheel.y + 12], t => wheel(SPOT.wheel.x, SPOT.wheel.y, t));
    put(SPOT.quests.y, [SPOT.quests.x - 70, SPOT.quests.y - 155, SPOT.quests.x + 70, SPOT.quests.y + 12], t => quests(SPOT.quests.x, SPOT.quests.y, t));
    put(SPOT.gate.y, [SPOT.gate.x - 140, SPOT.gate.y - 210, SPOT.gate.x + 140, SPOT.gate.y + 10], t => gate(t));
    put(925, [600, 880, 700, 935], () => bench(650, 925, true));
    put(985, [760, 940, 820, 995], t => cat(790, 985, t));
    put(245, [1150, 200, 1220, 255], t => anonBush(1185, 245, t));
    put(1035, [592, 950, 752, 1045], () => graffitiWall(672, 1035));
    put(1150, [1570, 1125, 1615, 1160], t => stash(1590, 1150, t));
    return L;
  }
  // препятствия для ходьбы
  const COLLIDE = (() => {
    const L = [], R = (x, y, w, h) => L.push({ r: [x, y, w, h] }), C = (x, y, rad) => L.push({ c: [x, y, rad] });
    Object.values(B).forEach(b => {
      const top = b.kind === 'tower' ? b.y - 300 : b.y - 170;
      if (b.kind === 'bm') R(b.x - b.w / 2 - 60, top, b.w + 140, b.y - 4 - top);
      else R(b.x - b.w / 2 - 6, top, b.w + 12, b.y - 6 - top);
    });
    TREES.forEach(([x, y, s]) => C(x, y - 4, 15 * s));
    BUSHES.forEach(([x, y]) => C(x, y - 6, 18));
    LAMPS.forEach(([x, y]) => C(x, y - 2, 7));
    L.push({ e: [CX, CY + 10, 104, 74] });
    R(SPOT.leaders.x - 70, SPOT.leaders.y - 12, 140, 14);
    R(SPOT.wheel.x - 42, SPOT.wheel.y - 12, 84, 14);
    R(SPOT.quests.x - 54, SPOT.quests.y - 12, 108, 14);
    C(SPOT.gate.x - 104, SPOT.gate.y - 4, 22); C(SPOT.gate.x + 104, SPOT.gate.y - 4, 22);
    R(610, 905, 80, 22); R(600, 1022, 144, 14); C(1185, 238, 20);
    return L;
  })();
  function blocked(x, y, rad = 11) {
    if (x < 70 || x > W - 70 || y < 120 || y > H - 8) return true;
    for (const o of COLLIDE) {
      if (o.r) { const [rx, ry, rw, rh] = o.r; if (x + rad > rx && x - rad < rx + rw && y + rad > ry && y - rad < ry + rh) return true; }
      else if (o.c) { const [cx, cy, cr] = o.c; if (Math.hypot(x - cx, y - cy) < cr + rad) return true; }
      else if (o.e) { const [ex, ey, erx, ery] = o.e; const dx = (x - ex) / (erx + rad), dy = (y - ey) / (ery + rad); if (dx * dx + dy * dy < 1) return true; }
    }
    return false;
  }
  // точки, где можно что-то сделать
  const SPOTS = [
    ...Object.entries(B).map(([id, b]) => ({ id, kind: b.kind, gid: b.gid, x: b.x, y: b.y + 22, r: 46, name: b.name })),
    { id: 'leaders', kind: 'leaders', x: SPOT.leaders.x, y: SPOT.leaders.y + 22, r: 50, name: 'Доска лидеров' },
    { id: 'wheel', kind: 'wheel', x: SPOT.wheel.x, y: SPOT.wheel.y + 22, r: 50, name: 'Колесо Пери' },
    { id: 'quests', kind: 'quests', x: SPOT.quests.x, y: SPOT.quests.y + 22, r: 50, name: 'Задания дня' },
  ];
  const SPAWN = { x: 960, y: 962 };
  return { W, H, B, EGGS, NPC, SPOT, draw, drawGround, objects, blocked, SPOTS, SPAWN, tag, eyesOn, setNY, CX, CY };
})();
