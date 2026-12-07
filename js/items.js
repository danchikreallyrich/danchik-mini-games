// Предметы ларька (одежда). Всё рисуется кодом.
// ITEMS.icon(ctx, id, cx, cy, width, {side:'front'|'back', t}) — большая картинка предмета.
// ITEMS.wear(ctx, u, id, {skin, t}) — предмет на чиби-персонаже (система координат CHARS, u = size/48).
window.ITEMS = (() => {
  const TAU = Math.PI * 2;
  const RED = '#e3262f';
  const TEE_FONT = '"Luckiest Guy", "Rubik", sans-serif';
  const RING_FONT = '"Cinzel", "DejaVu Serif", serif';

  // rarity: common | rare | epic | legend | event | locked
  const LIST = [
    { id: 'tee_yarrooww', name: 'Футболка Yarrooww?', short: 'Футболка Yarrooww?', slot: 'body', price: 10000, rarity: 'legend', desc: 'Мерч автора · самый дорогой предмет' },
    { id: 'anon_cloak', name: 'Плащ Анона-15', short: 'Плащ Анона-15', slot: 'back', price: null, rarity: 'locked', lock: 'ЗА КОШМАР', desc: 'Не продаётся · только за победу в «Кошмаре»' },
    { id: 'albina_wings', name: 'Крылья Альбины', short: 'Крылья Альбины', slot: 'back', price: 3000, rarity: 'epic', desc: 'Разбивают сердца' },
    { id: 'coin_trail', name: 'Следы из монет', short: 'Следы из монет', slot: 'fx', price: 4000, rarity: 'epic', desc: 'Когда идёшь, за тобой сыплются DanCoin' },
    { id: 'oreshek_dice', name: 'Кости #орешек', short: 'Кости #орешек', slot: 'fx', price: 777, rarity: 'epic', desc: 'Два кубика кружат вокруг тебя. Удача любит смелых' },
    { id: 'halo', name: 'Нимб Пери', short: 'Нимб Пери', slot: 'head', price: 1200, rarity: 'epic', desc: 'Светится над головой' },
    { id: 'goth_bow', name: 'Готический бант Zhibek', short: 'Бант Zhibek', slot: 'head', price: 800, rarity: 'rare', desc: 'В стиле помощницы босса' },
    { id: 'nurse_cap', name: 'Шапочка медика Сумаш', short: 'Шапочка медика', slot: 'head', price: 600, rarity: 'rare', desc: 'Как у Сумаш' },
    { id: 'glori_glasses', name: 'Очки Глори!', short: 'Очки Глори!', slot: 'head', price: 450, rarity: 'rare', desc: 'Круглые очки, как у продавщицы ларька' },
    { id: 'cat_phones', name: 'Кошачьи наушники Mayz2y', short: 'Кошачьи ушки', slot: 'head', price: 400, rarity: 'rare', desc: 'Как у Mayz2y' },
    { id: 'santa_hat', name: 'Новогодняя шапка', short: 'Новогодняя шапка', slot: 'head', price: 500, rarity: 'event', lock: 'С 25 ДЕКАБРЯ', from: '2026-12-25', to: '2027-01-11', desc: 'Только во время новогоднего события' },
    { id: 'antlers', name: 'Рожки оленя', short: 'Рожки оленя', slot: 'head', price: 400, rarity: 'event', lock: 'С 25 ДЕКАБРЯ', from: '2026-12-25', to: '2027-01-11', desc: 'Новогодний ободок с бубенчиком' },
    { id: 'snow_fx', name: 'Снежинки', short: 'Снежинки', slot: 'fx', price: 600, rarity: 'event', lock: 'С 25 ДЕКАБРЯ', from: '2026-12-25', to: '2027-01-11', desc: 'Вокруг тебя кружится снег' },
    { id: 'backpack_coin', name: 'Рюкзак-монетка', short: 'Рюкзак-монетка', slot: 'back', price: 350, rarity: 'common', desc: 'Для твоих DanCoin' },
    { id: 'pajama_15', name: 'Пижама «15-й этаж»', short: 'Пижама «15»', slot: 'body', price: 300, rarity: 'common', desc: 'Чтобы спать спокойно. Или нет' },
    { id: 'beanie_dmg', name: 'Шапка-бини DMG', short: 'Бини DMG', slot: 'head', price: 250, rarity: 'common', desc: 'Тёплая и с логотипом' },
    { id: 'cap_back', name: 'Кепка задом наперёд', short: 'Кепка', slot: 'head', price: 150, rarity: 'common', desc: 'Классика' },
    { id: 'tee_basic', name: 'Белая футболка', short: 'Белая футболка', slot: 'body', price: 0, rarity: 'common', desc: 'Стартовая одежда' },
  ];
  // можно ли купить сейчас (событийные вещи — только в свои даты, «за Кошмар» — не продаётся)
  let clock = () => Date.now();
  function available(it, now = clock()) {
    if (it.rarity === 'locked') return { ok: false, why: it.lock };
    if (it.from && now < Date.parse(it.from + 'T00:00:00+06:00')) return { ok: false, why: it.lock };
    if (it.to && now >= Date.parse(it.to + 'T00:00:00+06:00')) return { ok: false, why: 'СОБЫТИЕ ПРОШЛО' };
    return { ok: true };
  }
  const DARK = { fill: '#141417', rim: '#4c4c5a', collar: '#2a2a31', inner: '#07070a', fold: 'rgba(255,255,255,0.05)', seam: 'rgba(255,255,255,0.10)', hi: 0.09 };
  const WHITE = { fill: '#f3f3f6', rim: '#1a1020', collar: '#d3d4dc', inner: '#c4c5ce', fold: 'rgba(0,0,0,0.06)', seam: 'rgba(0,0,0,0.14)', hi: 0.25 };
  const OUTL = '#1a1020';
  function fs(c, fill, lw = 2.2, stroke = OUTL) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
  const BY = Object.fromEntries(LIST.map(x => [x.id, x]));

  // ---------- звезда жизни (6 лучей, квадратные концы) ----------
  function starPath(c, x, y, r, w) {
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const th = -Math.PI / 2 + k * Math.PI / 3;
      const dx = Math.cos(th), dy = Math.sin(th), px = -dy, py = dx;
      if (k === 0) c.moveTo(x + r * dx - w / 2 * px, y + r * dy - w / 2 * py);
      else c.lineTo(x + r * dx - w / 2 * px, y + r * dy - w / 2 * py);
      c.lineTo(x + r * dx + w / 2 * px, y + r * dy + w / 2 * py);
      const ti = th + Math.PI / 6;
      c.lineTo(x + w * Math.cos(ti), y + w * Math.sin(ti));
    }
    c.closePath();
  }
  function metal(c, x, y, r, ang = 0.7) {
    const g = c.createLinearGradient(x - Math.cos(ang) * r, y - Math.sin(ang) * r, x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    g.addColorStop(0, '#f4f4f6'); g.addColorStop(0.22, '#a3a3ab'); g.addColorStop(0.45, '#e6e6ea');
    g.addColorStop(0.7, '#6f6f78'); g.addColorStop(0.88, '#c9c9cf'); g.addColorStop(1, '#8a8a92');
    return g;
  }

  // ---------- силуэт футболки (единица = ширина/100) ----------
  function teePath(c, back) {
    c.beginPath();
    c.moveTo(-13, -47);
    c.quadraticCurveTo(0, back ? -43 : -35, 13, -47);
    c.lineTo(31, -43); c.lineTo(51, -24); c.lineTo(41, -8); c.lineTo(32, -16);
    c.quadraticCurveTo(33, 18, 33, 52); c.quadraticCurveTo(0, 55, -33, 52);
    c.quadraticCurveTo(-33, 18, -32, -16);
    c.lineTo(-41, -8); c.lineTo(-51, -24); c.lineTo(-31, -43);
    c.closePath();
  }
  function teeBody(c, back, P = DARK) {
    // ткань
    teePath(c, back);
    c.fillStyle = P.fill; c.fill();
    c.save(); teePath(c, back); c.clip();
    const sh = c.createLinearGradient(-50, -50, 40, 55);
    sh.addColorStop(0, `rgba(255,255,255,${P.hi})`); sh.addColorStop(0.5, 'rgba(255,255,255,0.02)'); sh.addColorStop(1, 'rgba(0,0,0,0.25)');
    c.fillStyle = sh; c.fillRect(-55, -50, 110, 110);
    // складки
    c.strokeStyle = P.fold; c.lineCap = 'round'; c.lineWidth = 1.6;
    [[-30, -14, -24, 10], [29, -12, 24, 14], [-20, 40, -10, 50], [16, 42, 24, 50]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 3, (b + e) / 2, d, e); c.stroke(); });
    c.restore();
    // внутренняя часть ворота (видно спереди)
    if (!back) {
      c.beginPath(); c.moveTo(-13, -47); c.quadraticCurveTo(0, -43.5, 13, -47); c.quadraticCurveTo(0, -35, -13, -47); c.closePath();
      c.fillStyle = P.inner; c.fill();
      c.fillStyle = P === DARK ? '#d8d8dc' : '#8a8b96'; c.fillRect(-2.6, -45.6, 5.2, 2.4);
    }
    // резинка ворота
    c.strokeStyle = P.collar; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-12.6, -46.4); c.quadraticCurveTo(0, back ? -42.2 : -34.4, 12.6, -46.4); c.stroke();
    // швы рукавов и подгибка
    c.strokeStyle = P.seam; c.lineWidth = 0.7; c.setLineDash([1.6, 1.4]);
    c.beginPath(); c.moveTo(31, -43); c.quadraticCurveTo(27, -30, 32, -16); c.moveTo(-31, -43); c.quadraticCurveTo(-27, -30, -32, -16);
    c.moveTo(48.4, -20); c.lineTo(39.2, -10.6); c.moveTo(-48.4, -20); c.lineTo(-39.2, -10.6);
    c.moveTo(-32.6, 48.6); c.quadraticCurveTo(0, 51.6, 32.6, 48.6); c.stroke();
    c.setLineDash([]);
    // контур
    teePath(c, back); c.strokeStyle = P.rim; c.lineWidth = P === DARK ? 1.1 : 2; c.lineJoin = 'round'; c.stroke();
  }

  // ---------- надпись спереди ----------
  const FRONT = ['YARROOWW?', 'MUSIC', 'MAKES ME', 'FEEL LIKE A'];
  function frontText(c, cx, top, width, lh, fs) {
    c.save();
    c.fillStyle = '#f6f6f6'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.font = `${fs}px ${TEE_FONT}`;
    const put = (y, parts) => {
      // parts: строки и {star:true}
      const sw = fs * 0.86;
      const ws = parts.map(p => p.star ? sw : c.measureText(p).width);
      let total = ws.reduce((a, b) => a + b, 0), k = Math.min(1, width / total);
      c.save(); c.translate(cx, y); c.scale(k, 1);
      let x = -total / 2;
      parts.forEach((p, i) => {
        if (p.star) {
          const r = sw * 0.47;
          starPath(c, x + sw / 2, -fs * 0.36, r, r * 0.42); c.fillStyle = RED; c.fill();
          c.fillStyle = '#f6f6f6';
        } else c.fillText(p, x, 0);
        x += ws[i];
      });
      c.restore();
    };
    FRONT.forEach((s, i) => put(top + lh * (i + 1), [s]));
    put(top + lh * 5, ['EVILDE', { star: true }, 'R']);
    c.restore();
  }

  // ---------- медальон сзади ----------
  function medallion(c, x, y, r, detail = true) {
    // кольцо
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = metal(c, x, y, r); c.fill();
    c.lineWidth = r * 0.025; c.strokeStyle = '#3a3a40'; c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.955, 0, TAU); c.strokeStyle = 'rgba(40,40,46,0.6)'; c.lineWidth = r * 0.012; c.stroke();
    // текст по кругу
    if (detail) {
      const R = r * 0.878, base = 'THE CENTER OF POWER · THE PARADISE · ';
      const str = base + base;
      c.save();
      c.font = `700 100px ${RING_FONT}`;
      const full = c.measureText(str).width, circ = TAU * R * 0.985, fs = 100 * circ / full;
      c.font = `700 ${fs}px ${RING_FONT}`;
      c.fillStyle = '#26262b'; c.textAlign = 'center'; c.textBaseline = 'middle';
      let a = -Math.PI / 2;
      for (const ch of str) {
        const w = c.measureText(ch).width, da = w / R;
        const m = a + da / 2;
        c.save(); c.translate(x + Math.cos(m) * R, y + Math.sin(m) * R); c.rotate(m + Math.PI / 2);
        c.fillText(ch, 0, 0); c.restore();
        a += da;
      }
      c.restore();
    }
    // внутренний диск
    c.beginPath(); c.arc(x, y, r * 0.79, 0, TAU); c.fillStyle = '#2c2c32'; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.765, 0, TAU);
    const g = c.createRadialGradient(x, y - r * 0.2, r * 0.05, x, y, r * 0.77);
    g.addColorStop(0, '#26262b'); g.addColorStop(1, '#0b0b0d'); c.fillStyle = g; c.fill();
    // звезда жизни
    const sr = r * 0.6, sw = sr * 0.66;
    starPath(c, x, y, sr, sw); c.fillStyle = metal(c, x, y, sr, 0.9); c.fill();
    c.lineWidth = r * 0.03; c.strokeStyle = '#1b1b20'; c.lineJoin = 'miter'; c.stroke();
    starPath(c, x, y, sr * 0.9, sw * 0.82); c.lineWidth = r * 0.012; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
    // жезл со змеёй
    const top = y - sr * 0.86, bot = y + sr * 0.86, sw2 = r * 0.06;
    c.fillStyle = '#4a4a52'; c.fillRect(x - sw2 / 2 - r * 0.012, top, sw2 + r * 0.024, bot - top);
    c.fillStyle = metal(c, x, y, r * 0.1, 0); c.fillRect(x - sw2 / 2, top, sw2, bot - top);
    c.lineCap = 'round';
    const snake = () => {
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const k = i / 40, yy = bot - r * 0.12 - k * (bot - top - r * 0.32), xx = x + Math.sin(k * Math.PI * 3.2) * r * 0.13 * (1 - k * 0.35);
        if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy);
      }
    };
    snake(); c.strokeStyle = '#1c1c21'; c.lineWidth = r * 0.075; c.stroke();
    snake(); c.strokeStyle = metal(c, x, y, r * 0.4, 1.2); c.lineWidth = r * 0.045; c.stroke();
    const hx = x + Math.sin(Math.PI * 3.2) * r * 0.13 * 0.65, hy = top + r * 0.2;
    c.beginPath(); c.ellipse(hx + r * 0.02, hy - r * 0.01, r * 0.055, r * 0.035, -0.4, 0, TAU);
    c.fillStyle = '#c9c9cf'; c.fill(); c.strokeStyle = '#1c1c21'; c.lineWidth = r * 0.015; c.stroke();
  }

  // ---------- иконки остальных вещей (единица = ширина/104) ----------
  function sparkle(c, x, y, r, col = '#fff3b0') { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
  function hoodie(c) {
    const P = '#6b3fd1', D = '#4a2a96';
    c.beginPath(); c.ellipse(0, -44, 22, 11, 0, 0, TAU); fs(c, D);
    c.beginPath(); c.moveTo(-14, -46); c.quadraticCurveTo(0, -34, 14, -46); c.lineTo(31, -42); c.quadraticCurveTo(47, -28, 51, 26); c.lineTo(39, 31); c.lineTo(33, -8); c.lineTo(33, 48);
    c.lineTo(-33, 48); c.lineTo(-33, -8); c.lineTo(-39, 31); c.lineTo(-51, 26); c.quadraticCurveTo(-47, -28, -31, -42); c.closePath(); fs(c, P);
    c.strokeStyle = D; c.lineWidth = 5; c.lineCap = 'butt'; c.beginPath(); c.moveTo(50, 22); c.lineTo(39.5, 26.5); c.moveTo(-50, 22); c.lineTo(-39.5, 26.5); c.stroke();
    c.fillStyle = D; c.fillRect(-32, 40, 64, 7);
    c.beginPath(); c.roundRect(-19, 14, 38, 17, 5); fs(c, '#5631b0', 1.6);
    c.fillStyle = '#ffd34d'; c.font = '16px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', 1, -8);
    c.strokeStyle = '#f4f4f4'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-5, -40); c.lineTo(-6, -26); c.moveTo(5, -40); c.lineTo(6, -26); c.stroke();
  }
  function cap(c) {
    c.beginPath(); c.moveTo(22, 8); c.lineTo(50, 14); c.quadraticCurveTo(50, 22, 42, 21); c.lineTo(18, 16); c.closePath(); fs(c, '#a81b26');
    c.beginPath(); c.moveTo(-36, 12); c.bezierCurveTo(-36, -36, 32, -36, 32, 12); c.closePath(); fs(c, '#e3262f');
    c.strokeStyle = 'rgba(80,0,10,0.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-2, -24); c.quadraticCurveTo(-14, -6, -14, 11); c.moveTo(-2, -24); c.quadraticCurveTo(12, -6, 12, 11); c.stroke();
    c.beginPath(); c.ellipse(-2, -25, 4, 2.5, 0, 0, TAU); fs(c, '#a81b26', 1.4);
    c.beginPath(); c.roundRect(-36, 8, 68, 7, 3); fs(c, '#a81b26', 1.6);
    c.beginPath(); c.arc(-24, -4, 8, 0, TAU); fs(c, '#ffd34d', 1.4);
    c.fillStyle = '#b07a10'; c.font = '8px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', -23.6, -3.4);
    c.fillStyle = '#2a2230'; c.beginPath(); c.roundRect(14, 2, 12, 6, 2); c.fill();
  }
  function catPhones(c) {
    const P = '#ff8fb3', L = '#ffd1e0';
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 28, -16); c.lineTo(s * 25, -44); c.lineTo(s * 9, -27); c.closePath(); fs(c, P); c.beginPath(); c.moveTo(s * 24, -21); c.lineTo(s * 23, -36); c.lineTo(s * 14, -27); c.closePath(); c.fillStyle = L; c.fill(); });
    c.lineCap = 'round'; c.strokeStyle = OUTL; c.lineWidth = 13; c.beginPath(); c.arc(0, 8, 36, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.strokeStyle = P; c.lineWidth = 8.6; c.stroke();
    [-1, 1].forEach(s => { c.beginPath(); c.roundRect(s * 38 - 10, -4, 20, 32, 8); fs(c, P); c.beginPath(); c.roundRect(s * 38 - 5, 2, 10, 20, 5); c.fillStyle = L; c.fill(); });
    sparkle(c, 0, 18, 5, '#fff');
  }
  function nurseCap(c) {
    c.beginPath(); c.moveTo(-36, 12); c.lineTo(-30, -20); c.quadraticCurveTo(0, -32, 30, -20); c.lineTo(36, 12); c.quadraticCurveTo(0, 18, -36, 12); c.closePath(); fs(c, '#fbfbfd');
    c.strokeStyle = '#d9dde6'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-14, -24); c.lineTo(-16, 12); c.moveTo(14, -24); c.lineTo(16, 12); c.stroke();
    c.beginPath(); c.moveTo(-36, 12); c.quadraticCurveTo(0, 18, 36, 12); c.lineTo(35, 4); c.quadraticCurveTo(0, 10, -35, 4); c.closePath(); fs(c, '#e2e7ef', 1.6);
    c.save(); c.translate(0, -8); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -8, -14, 0, -6); c.bezierCurveTo(8, -14, 14, -2, 0, 8); fs(c, '#ff6a8a', 1.6); c.restore();
  }
  function gothBow(c) {
    [-1, 1].forEach(s => {
      c.beginPath(); c.moveTo(s * 4, 6); c.lineTo(s * 20, 42); c.lineTo(s * 12, 38); c.lineTo(s * 8, 44); c.lineTo(s * 2, 8); c.closePath(); fs(c, '#1c1620');
      c.beginPath(); c.moveTo(s * 6, -2); c.bezierCurveTo(s * 30, -36, s * 54, -18, s * 46, 4); c.bezierCurveTo(s * 40, 22, s * 22, 18, s * 6, 4); c.closePath(); fs(c, '#1c1620');
      c.beginPath(); c.moveTo(s * 10, -1); c.bezierCurveTo(s * 26, -22, s * 40, -14, s * 38, 0); c.bezierCurveTo(s * 32, 8, s * 20, 6, s * 10, 2); c.closePath(); c.fillStyle = '#3a2c40'; c.fill();
      for (let k = 0; k < 6; k++) { const a = -0.9 + k * 0.42; c.fillStyle = '#e8e2ee'; c.beginPath(); c.arc(s * (28 + Math.cos(a) * 20), Math.sin(a) * 18 - 4, 1.6, 0, TAU); c.fill(); }
    });
    c.beginPath(); c.roundRect(-8, -8, 16, 16, 5); fs(c, '#c4243a');
  }
  function santa(c) {
    c.beginPath(); c.moveTo(-32, 14); c.quadraticCurveTo(-24, -34, 10, -38); c.quadraticCurveTo(32, -40, 40, -18); c.lineTo(32, -15); c.quadraticCurveTo(24, -26, 12, -22); c.quadraticCurveTo(22, -4, 32, 14); c.closePath(); fs(c, '#d8283a');
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 4); c.quadraticCurveTo(-14, -24, 6, -30); c.stroke();
    c.beginPath(); c.roundRect(-38, 6, 76, 18, 9); fs(c, '#ffffff');
    c.beginPath(); c.arc(38, -14, 9, 0, TAU); fs(c, '#ffffff');
    [[-22, 14], [-6, 15], [10, 14], [24, 15]].forEach(([x, y]) => { c.fillStyle = '#e4e6ee'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); });
  }
  function diceFace(c, x, y, s, rot, n) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.22); fs(c, '#f6f3fa', s * 0.07);
    const p = s * 0.26, P = n === 5 ? [[-p, -p], [p, -p], [0, 0], [-p, p], [p, p]] : n === 6 ? [[-p, -p], [p, -p], [-p, 0], [p, 0], [-p, p], [p, p]] : n === 1 ? [[0, 0]] : [[-p, -p], [0, 0], [p, p]];
    c.fillStyle = '#d8283a'; P.forEach(([a, b]) => { c.beginPath(); c.arc(a, b, s * (n === 1 ? 0.14 : 0.1), 0, TAU); c.fill(); });
    c.restore();
  }
  function diceIcon(c) {
    c.beginPath(); c.ellipse(26, 24, 22, 7, 0, 0, TAU); fs(c, '#7a2a9a', 2); c.beginPath(); c.ellipse(26, 20, 22, 7, 0, 0, TAU); fs(c, '#b04bff', 2);
    c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.fillRect(26 + Math.cos(a) * 17 - 2, 20 + Math.sin(a) * 5.5 - 1.5, 4, 3); }
    diceFace(c, -16, 6, 44, -0.3, 5); diceFace(c, 18, -22, 34, 0.35, 6);
    sparkle(c, -40, -30, 6); sparkle(c, 42, -40, 5);
  }
  function glassesIcon(c) {
    c.lineWidth = 7; c.strokeStyle = OUTL; c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(0, -10, 8, -4); c.stroke();
    c.lineWidth = 3.4; c.strokeStyle = '#5a3420'; c.stroke();
    [-1, 1].forEach(s => {
      c.beginPath(); c.arc(s * 26, 0, 20, 0, TAU); c.fillStyle = 'rgba(200,230,255,0.35)'; c.fill(); c.lineWidth = 9; c.strokeStyle = OUTL; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#5a3420'; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; c.beginPath(); c.arc(s * 26, 0, 12, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
      c.lineWidth = 7; c.strokeStyle = OUTL; c.beginPath(); c.moveTo(s * 45, -4); c.lineTo(s * 52, -10); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#5a3420'; c.stroke();
    });
  }
  function antlersIcon(c) {
    [-1, 1].forEach(s => {
      c.strokeStyle = OUTL; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
      const path = () => { c.beginPath(); c.moveTo(s * 14, 18); c.quadraticCurveTo(s * 22, -10, s * 40, -34); c.moveTo(s * 26, -6); c.lineTo(s * 44, -8); c.moveTo(s * 33, -20); c.lineTo(s * 26, -38); };
      path(); c.stroke(); c.strokeStyle = '#a8703f'; c.lineWidth = 5; path(); c.stroke();
    });
    c.beginPath(); c.arc(0, 18, 30, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = 8; c.strokeStyle = OUTL; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#c4243a'; c.stroke();
    c.beginPath(); c.arc(0, -10, 7, 0, TAU); fs(c, '#ffd34d', 2); c.fillStyle = OUTL; c.fillRect(-4, -8, 8, 1.6);
  }
  function snowflake(c, x, y, r, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot); c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.8); c.stroke(); }
    c.restore();
  }
  function snowIcon(c) {
    c.strokeStyle = OUTL; c.lineWidth = 7; snowflake(c, -12, 4, 28, 0.2); c.strokeStyle = '#bfe6ff'; c.lineWidth = 3.5; snowflake(c, -12, 4, 28, 0.2);
    c.strokeStyle = OUTL; c.lineWidth = 5; snowflake(c, 28, -28, 14, -0.3); c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; snowflake(c, 28, -28, 14, -0.3);
    c.fillStyle = '#fff'; [[30, 24, 4], [-40, -34, 3], [8, -40, 3.4]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
  }
  function haloIcon(c) {
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 50); g.addColorStop(0, 'rgba(255,226,138,0.5)'); g.addColorStop(1, 'rgba(255,226,138,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0, 0, 38, 13, 0, 0, TAU); c.lineWidth = 13; c.strokeStyle = '#a8740c'; c.stroke(); c.lineWidth = 8; c.strokeStyle = '#ffd34d'; c.stroke();
    c.beginPath(); c.ellipse(0, 0, 38, 13, 0, Math.PI * 1.15, Math.PI * 1.75); c.lineWidth = 3; c.strokeStyle = '#fff6c8'; c.stroke();
    sparkle(c, -34, -22, 7); sparkle(c, 36, 20, 6); sparkle(c, 22, -26, 4);
  }
  function wingsIcon(c) {
    [-1, 1].forEach(s => {
      c.beginPath(); c.moveTo(s * 4, -2); c.bezierCurveTo(s * 18, -36, s * 48, -40, s * 52, -12);
      [[44, -6], [48, 6], [38, 6], [40, 18], [28, 14], [26, 26], [16, 16]].forEach(([x, y]) => c.lineTo(s * x, y));
      c.quadraticCurveTo(s * 8, 12, s * 4, 4); c.closePath(); fs(c, '#2a2230');
      c.strokeStyle = '#5a4d68'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(s * 10, -6); c.quadraticCurveTo(s * 28, -26, s * 46, -14); c.moveTo(s * 10, 0); c.quadraticCurveTo(s * 26, -10, s * 40, 4); c.stroke();
    });
    c.save(); c.translate(0, 4); c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-18, 0, -12, -16, 0, -6); c.bezierCurveTo(12, -16, 18, 0, 0, 12); fs(c, '#c4243a');
    c.strokeStyle = '#2a2230'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -6); c.lineTo(-3, 0); c.lineTo(3, 4); c.lineTo(0, 12); c.stroke(); c.restore();
  }
  function trailIcon(c) {
    c.strokeStyle = 'rgba(255,211,77,0.45)'; c.lineWidth = 3; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(-44, 36); c.quadraticCurveTo(-10, 30, 34, -26); c.stroke(); c.setLineDash([]);
    if (window.CHARS) { CHARS.coin(c, 1, -34, 30, 9, 0.2); CHARS.coin(c, 1, -8, 14, 11, 0); CHARS.coin(c, 1, 20, -10, 14, 0.1); }
    sparkle(c, 38, -32, 7); sparkle(c, -18, -2, 5); sparkle(c, 6, 32, 4);
  }
  function cloakIcon(c, locked) {
    c.save(); c.shadowColor = 'rgba(255,30,60,0.7)'; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(-22, -46, -22, -24); c.quadraticCurveTo(-30, 10, -40, 46);
    [[-30, 40], [-20, 47], [-10, 41], [0, 48], [10, 41], [20, 47], [30, 40]].forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(40, 46); c.quadraticCurveTo(30, 10, 22, -24); c.quadraticCurveTo(22, -46, 0, -48); c.closePath(); fs(c, '#121018', 2.4);
    c.restore();
    c.beginPath(); c.ellipse(0, -27, 12, 14, 0, 0, TAU); c.fillStyle = '#030205'; c.fill();
    c.fillStyle = '#ff3a4a'; c.beginPath(); c.ellipse(-5, -28, 3, 1.5, 0.3, 0, TAU); c.ellipse(5, -28, 3, 1.5, -0.3, 0, TAU); c.fill();
    c.strokeStyle = '#7a1020'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -12); c.quadraticCurveTo(-6, 16, -8, 44); c.moveTo(3, -12); c.quadraticCurveTo(6, 16, 8, 44); c.stroke();
    if (locked) {
      c.lineWidth = 4; c.strokeStyle = OUTL; c.beginPath(); c.arc(30, 22, 8, Math.PI, 0); c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#c9c9cf'; c.stroke();
      c.beginPath(); c.roundRect(19, 22, 22, 18, 4); fs(c, '#ffd34d'); c.fillStyle = OUTL; c.beginPath(); c.arc(30, 30, 2.4, 0, TAU); c.fill(); c.fillRect(29, 30, 2, 6);
    }
  }

  // ---------- новые иконки ----------
  function beanieIcon(c) {
    c.beginPath(); c.moveTo(-36, 14); c.bezierCurveTo(-38, -44, 38, -44, 36, 14); c.closePath(); fs(c, '#3a2a5a');
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2; for (let x = -26; x <= 26; x += 9) { c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x * 0.6, -18, x * 0.3, -30); c.stroke(); }
    c.beginPath(); c.roundRect(-38, 4, 76, 20, 8); fs(c, '#4e3a7c');
    c.fillStyle = '#ffd34d'; c.font = '11px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DMG', 1, 15);
    c.beginPath(); c.arc(0, -34, 8, 0, TAU); fs(c, '#ffd34d');
  }
  function pajamaPath(c) {
    c.beginPath(); c.moveTo(-14, -46); c.quadraticCurveTo(0, -36, 14, -46); c.lineTo(31, -42); c.quadraticCurveTo(46, -28, 50, 26); c.lineTo(38, 30); c.lineTo(33, -8); c.lineTo(33, 48);
    c.lineTo(-33, 48); c.lineTo(-33, -8); c.lineTo(-38, 30); c.lineTo(-50, 26); c.quadraticCurveTo(-46, -28, -31, -42); c.closePath();
  }
  function pajamaIcon(c, back) {
    pajamaPath(c); fs(c, '#5a7fd8');
    c.save(); pajamaPath(c); c.clip();
    c.fillStyle = '#4a6cc4'; for (let x = -60; x < 60; x += 14) c.fillRect(x, -50, 6, 110);
    [[-20, -20], [18, 8], [-12, 30], [22, -28], [-26, 12]].forEach(([x, y]) => sparkle(c, x, y, 3.4, '#fff3b0'));
    c.restore(); pajamaPath(c); c.lineWidth = 2.2; c.strokeStyle = OUTL; c.stroke();
    if (back) { c.fillStyle = '#fff'; c.font = '28px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', 2, 6); return; }
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -45); c.lineTo(0, -28); c.lineTo(14, -45); c.stroke();
    c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 48); c.stroke();
    [-14, 4, 22].forEach(y => { c.beginPath(); c.arc(4, y, 2.6, 0, TAU); c.fillStyle = '#fff'; c.fill(); });
    c.beginPath(); c.roundRect(-26, -12, 18, 16, 3); fs(c, '#ffd34d', 1.6);
    c.fillStyle = '#3a2a5a'; c.font = '7px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', -16.6, -3.6);
  }
  function backpackIcon(c) {
    c.strokeStyle = OUTL; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-18, -30); c.quadraticCurveTo(0, -50, 18, -30); c.stroke();
    c.strokeStyle = '#b07a10'; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.roundRect(-34, -30, 68, 76, 20); fs(c, '#ffc63d');
    c.beginPath(); c.roundRect(-24, 14, 48, 26, 8); fs(c, '#f2a922', 1.8);
    c.beginPath(); c.arc(0, -6, 15, 0, TAU); fs(c, '#ffe27a', 2);
    c.fillStyle = '#9a6410'; c.font = '13px "Press Start 2P", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', 1, -5);
  }
  function nurseCapPlain(c) {
    c.beginPath(); c.moveTo(-36, 12); c.lineTo(-30, -20); c.quadraticCurveTo(0, -32, 30, -20); c.lineTo(36, 12); c.quadraticCurveTo(0, 18, -36, 12); c.closePath(); fs(c, '#fbfbfd');
    c.beginPath(); c.moveTo(-36, 12); c.quadraticCurveTo(0, 18, 36, 12); c.lineTo(35, 4); c.quadraticCurveTo(0, 10, -35, 4); c.closePath(); fs(c, '#e2e7ef', 1.6);
  }

  // ---------- большая иконка ----------
  function icon(ctx, id, cx, cy, width, o = {}) {
    const s = width / 104, back = o.side === 'back';
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const it = BY[id], shadowY = it && (it.slot === 'body' || it.slot === 'back') ? 54 : 50;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, shadowY, 36, 4, 0, 0, TAU); ctx.fill();
    if (back && id !== 'tee_yarrooww' && id !== 'pajama_15' && id !== 'tee_basic') ctx.scale(-1, 1);
    if (id === 'tee_yarrooww') { teeBody(ctx, back); if (back) medallion(ctx, 0, -6, 30.5, width >= 140); else frontText(ctx, 0, -38, 54, 13.4, 14.2); }
    else if (id === 'tee_basic') teeBody(ctx, back, WHITE);
    else if (id === 'pajama_15') pajamaIcon(ctx, back);
    else if (id === 'hoodie_d') hoodie(ctx);
    else if (id === 'cap_back') cap(ctx);
    else if (id === 'beanie_dmg') beanieIcon(ctx);
    else if (id === 'cat_phones') catPhones(ctx);
    else if (id === 'nurse_cap') back ? nurseCapPlain(ctx) : nurseCap(ctx);
    else if (id === 'goth_bow') gothBow(ctx);
    else if (id === 'santa_hat') santa(ctx);
    else if (id === 'halo') haloIcon(ctx);
    else if (id === 'oreshek_dice') diceIcon(ctx);
    else if (id === 'antlers') antlersIcon(ctx);
    else if (id === 'snow_fx') snowIcon(ctx);
    else if (id === 'glori_glasses') glassesIcon(ctx);
    else if (id === 'albina_wings') wingsIcon(ctx);
    else if (id === 'backpack_coin') backpackIcon(ctx);
    else if (id === 'coin_trail') trailIcon(ctx);
    else if (id === 'anon_cloak') cloakIcon(ctx, o.locked !== false);
    ctx.restore();
  }

  // ================= на персонаже (система координат CHARS: u = size/48, ноги в 0, голова hy = -31u) =================
  function arm(c, u, x1, y1, x2, y2, col) {
    c.lineCap = 'round';
    c.strokeStyle = OUTL; c.lineWidth = 2 * 2.4 * u + 2.8 * u; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = col; c.lineWidth = 2 * 2.4 * u; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  const ARMS = (c, u, col) => { arm(c, u, 9 * u, -17 * u, 12.5 * u, -11 * u, col); arm(c, u, -9 * u, -17 * u, -11.5 * u, -11 * u, col); };
  function torso(c, u, fill, r = 5) { c.beginPath(); c.roundRect(-9.5 * u, -21 * u, 19 * u, 14.5 * u, r * u); c.fillStyle = fill; c.fill(); c.lineWidth = 1.4 * u; c.strokeStyle = OUTL; c.stroke(); }
  function wearTee(c, u, o, fill, collar, print) {
    const skin = o.skin || '#f2c9a0', back = o.view === 'back';
    ARMS(c, u, skin);
    [-1, 1].forEach(sd => {
      c.beginPath(); c.moveTo(sd * 6 * u, -21 * u); c.lineTo(sd * 11.6 * u, -19.6 * u); c.lineTo(sd * 13 * u, -15.2 * u); c.lineTo(sd * 8.6 * u, -13.8 * u); c.closePath();
      c.fillStyle = fill; c.fill(); c.lineWidth = 1.3 * u; c.strokeStyle = OUTL; c.lineJoin = 'round'; c.stroke();
    });
    torso(c, u, fill);
    c.save(); c.beginPath(); c.roundRect(-9.5 * u, -21 * u, 19 * u, 14.5 * u, 5 * u); c.clip();
    c.fillStyle = print ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)'; c.fillRect(print ? -9.5 * u : 4 * u, -21 * u, 5.5 * u, 14.5 * u);
    if (back) {
      c.strokeStyle = collar; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-3.6 * u, -20.6 * u); c.quadraticCurveTo(0, -19.8 * u, 3.6 * u, -20.6 * u); c.stroke();
      if (print) medallion(c, 0, o.girl ? -11.8 * u : -14 * u, o.girl ? 4.2 * u : 4.9 * u, false);
    } else {
      c.beginPath(); c.ellipse(0, -21 * u, 3.6 * u, 2 * u, 0, 0, Math.PI); c.fillStyle = skin; c.fill();
      c.strokeStyle = collar; c.lineWidth = 0.9 * u; c.beginPath(); c.ellipse(0, -21 * u, 3.6 * u, 2 * u, 0, 0, Math.PI); c.stroke();
      if (print) frontText(c, 0.3 * u, -17.75 * u, 14.6 * u, 1.86 * u, 1.95 * u);
    }
    c.restore();
  }
  function wearPajama(c, u, o) {
    const back = o.view === 'back';
    ARMS(c, u, '#5a7fd8');
    torso(c, u, '#5a7fd8', 4.5);
    c.save(); c.beginPath(); c.roundRect(-9.5 * u, -21 * u, 19 * u, 14.5 * u, 4.5 * u); c.clip();
    c.fillStyle = '#4a6cc4'; for (let x = -10; x < 10; x += 3.2) c.fillRect(x * u, -21 * u, 1.3 * u, 15 * u);
    if (back) { c.fillStyle = '#fff'; c.font = `${5.6 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', 0.6 * u, -13.6 * u); }
    else {
      c.strokeStyle = '#fff'; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(-3.6 * u, -21 * u); c.lineTo(0, -17.6 * u); c.lineTo(3.6 * u, -21 * u); c.moveTo(0, -17.6 * u); c.lineTo(0, -6.5 * u); c.stroke();
      c.fillStyle = '#fff'; [-15, -12, -9].forEach(y => { c.beginPath(); c.arc(1.2 * u, y * u, 0.55 * u, 0, TAU); c.fill(); });
      c.fillStyle = '#ffd34d'; c.fillRect(-7.4 * u, -15.6 * u, 4.6 * u, 3.6 * u);
      c.fillStyle = '#3a2a5a'; c.font = `${1.6 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', -5 * u, -13.7 * u);
    }
    c.restore();
  }
  function wearHoodie(c, u) {
    ARMS(c, u, '#6b3fd1');
    torso(c, u, '#6b3fd1', 6);
    c.fillStyle = '#4a2a96'; c.fillRect(-8 * u, -9.5 * u, 16 * u, 2 * u);
    c.beginPath(); c.roundRect(-5.5 * u, -12.4 * u, 11 * u, 4 * u, 2 * u); c.fillStyle = '#5631b0'; c.fill(); c.lineWidth = 1 * u; c.strokeStyle = OUTL; c.stroke();
    c.fillStyle = '#ffd34d'; c.font = `bold ${4.4 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', 0, -15.2 * u);
  }
  // тело (футболки, пижама)
  function wear(c, u, id, o = {}) {
    if (id === 'tee_yarrooww') wearTee(c, u, o, '#17171b', '#2e2e36', true);
    else if (id === 'pajama_15') wearPajama(c, u, o);
    else if (id === 'hoodie_d') wearHoodie(c, u);
    else wearTee(c, u, o, '#f4f4f6', '#c9cad2', false);
  }
  // голова: рисуется поверх причёски. o.hy — центр головы, o.view — 'front' | 'back'
  function iconAt(c, fn, x, y, k, rot = 0, flip = false) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(flip ? -k : k, k); fn(c); c.restore(); }
  function wearHead(c, u, id, o = {}) {
    const hy = o.hy ?? -31 * u, back = o.view === 'back', t = o.t || 0;
    if (id === 'cap_back') {
      c.beginPath(); c.moveTo(-15.6 * u, hy - 8 * u); c.bezierCurveTo(-15.6 * u, hy - 25 * u, 15.6 * u, hy - 25 * u, 15.6 * u, hy - 8 * u); c.closePath(); fs(c, '#e3262f', 1.4 * u);
      c.strokeStyle = 'rgba(80,0,10,0.45)'; c.lineWidth = 0.7 * u; c.beginPath(); c.moveTo(0, hy - 20.6 * u); c.quadraticCurveTo(-6 * u, hy - 15 * u, -7 * u, hy - 8.6 * u); c.moveTo(0, hy - 20.6 * u); c.quadraticCurveTo(6 * u, hy - 15 * u, 7 * u, hy - 8.6 * u); c.stroke();
      c.beginPath(); c.roundRect(-15.6 * u, hy - 10 * u, 31.2 * u, 2.6 * u, 1.2 * u); fs(c, '#a81b26', 1 * u);
      c.beginPath(); c.ellipse(0, hy - 20.8 * u, 1.5 * u, 0.9 * u, 0, 0, TAU); fs(c, '#a81b26', 0.8 * u);
      if (back) {
        c.beginPath(); c.arc(-6.4 * u, hy - 14 * u, 3 * u, 0, TAU); fs(c, '#ffd34d', 0.8 * u);
        c.fillStyle = '#9a6410'; c.font = `${2.6 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', -6.2 * u, hy - 13.8 * u);
        c.beginPath(); c.moveTo(-11 * u, hy - 8.6 * u); c.quadraticCurveTo(0, hy - 1.4 * u, 11 * u, hy - 8.6 * u); c.closePath(); fs(c, '#a81b26', 1.2 * u);
      } else {
        c.beginPath(); c.arc(0, hy - 8.6 * u, 3 * u, Math.PI, 0); c.fillStyle = '#2a2230'; c.fill();
        c.fillStyle = '#2a2230'; c.fillRect(-4.6 * u, hy - 9.8 * u, 9.2 * u, 1 * u);
      }
    } else if (id === 'beanie_dmg') {
      c.beginPath(); c.moveTo(-15.6 * u, hy - 6 * u); c.bezierCurveTo(-16.4 * u, hy - 27 * u, 16.4 * u, hy - 27 * u, 15.6 * u, hy - 6 * u); c.closePath(); fs(c, '#3a2a5a', 1.4 * u);
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 0.8 * u; for (let x = -11; x <= 11; x += 3.6) { c.beginPath(); c.moveTo(x * u, hy - 10 * u); c.quadraticCurveTo(x * 0.6 * u, hy - 17 * u, x * 0.3 * u, hy - 21 * u); c.stroke(); }
      c.beginPath(); c.roundRect(-16 * u, hy - 10.4 * u, 32 * u, 5.4 * u, 2.2 * u); fs(c, '#4e3a7c', 1.2 * u);
      c.fillStyle = '#ffd34d'; c.font = `${2.6 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DMG', 0.3 * u, hy - 7.6 * u);
      c.beginPath(); c.arc(0, hy - 22.6 * u, 2.8 * u, 0, TAU); fs(c, '#ffd34d', 1 * u);
    } else if (id === 'cat_phones') iconAt(c, catPhones, 0, hy - 4.4 * u, 0.42 * u);
    else if (id === 'nurse_cap') iconAt(c, back ? nurseCapPlain : nurseCap, 0, hy - 16.6 * u, 0.24 * u);
    else if (id === 'goth_bow') iconAt(c, gothBow, back ? -9.6 * u : 9.6 * u, hy - 14.4 * u, 0.2 * u, back ? -0.32 : 0.32);
    else if (id === 'santa_hat') iconAt(c, santa, 0, hy - 14.9 * u, 0.36 * u, 0, back);
    else if (id === 'halo') iconAt(c, haloIcon, 0, hy - 25 * u + Math.sin(t * 2.4) * 0.8 * u, 0.24 * u);
    else if (id === 'antlers') iconAt(c, antlersIcon, 0, hy - 16 * u, 0.34 * u);
    else if (id === 'glori_glasses' && !back) {
      const ey = hy + 2.8 * u;
      c.lineWidth = 1.5 * u; c.strokeStyle = OUTL; c.beginPath(); c.moveTo(-2 * u, ey - 0.6 * u); c.quadraticCurveTo(0, ey - 1.8 * u, 2 * u, ey - 0.6 * u); c.stroke();
      [-1, 1].forEach(s => { c.beginPath(); c.arc(s * 5.6 * u, ey, 3.9 * u, 0, TAU); c.fillStyle = 'rgba(200,230,255,0.22)'; c.fill(); c.lineWidth = 1.5 * u; c.strokeStyle = '#3a2418'; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.7 * u; c.beginPath(); c.arc(s * 5.6 * u, ey, 2.6 * u, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
        c.lineWidth = 1.2 * u; c.strokeStyle = '#3a2418'; c.beginPath(); c.moveTo(s * 9.4 * u, ey - 0.8 * u); c.lineTo(s * 13.6 * u, ey - 1.8 * u); c.stroke(); });
    } else if (id === 'glori_glasses' && back) {
      c.lineWidth = 1.2 * u; c.strokeStyle = '#3a2418'; c.beginPath(); c.moveTo(-13.6 * u, hy + 1 * u); c.quadraticCurveTo(0, hy + 3.4 * u, 13.6 * u, hy + 1 * u); c.stroke();
    }
  }
  // спина: phase 'behind' (спереди — за телом), 'over' (спереди — поверх тела: лямки, застёжка), view 'back' — вид со спины поверх всего
  function wearBack(c, u, id, o = {}) {
    const back = o.view === 'back', phase = back ? 'back' : (o.phase || 'behind'), t = o.t || 0;
    if (id === 'backpack_coin') {
      if (phase === 'behind') { c.beginPath(); c.roundRect(-10.6 * u, -24 * u, 21.2 * u, 18 * u, 5 * u); fs(c, '#ffc63d', 1.3 * u); }
      if (phase === 'over') { c.strokeStyle = '#b07a10'; c.lineWidth = 1.6 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5.6 * u, -21 * u); c.lineTo(-6.4 * u, -10 * u); c.moveTo(5.6 * u, -21 * u); c.lineTo(6.4 * u, -10 * u); c.stroke(); }
      if (phase === 'back') { iconAt(c, backpackIcon, 0, -16 * u, 0.2 * u); }
    } else if (id === 'albina_wings') {
      const flap = Math.sin(t * 4) * 0.1;
      if (phase === 'over') return;
      [-1, 1].forEach(s => {
        c.save(); c.translate(s * 4.4 * u, -17.6 * u); c.rotate(s * (-0.4 + flap)); c.scale(s, 1);
        for (let row = 0; row < 2; row++) {
          c.beginPath(); const L = (15 - row * 4) * u, top = (-6 + row * 4) * u;
          c.moveTo(0, top + 2 * u); c.quadraticCurveTo(L * 0.6, top - 4 * u, L, top - 1.6 * u);
          for (let f = 0; f < 3; f++) { const fx = L - f * L / 3.2; c.quadraticCurveTo(fx - L / 8, top + 4 * u, fx - L / 3.2, top + 2 * u + f * 0.6 * u); }
          c.closePath(); fs(c, row ? '#4a4558' : '#2e2a3a', 1.1 * u);
        }
        c.restore();
      });
      if (phase === 'back') { c.save(); c.translate(0, -16 * u); c.beginPath(); c.moveTo(0, 2 * u); c.bezierCurveTo(-3 * u, 0, -2 * u, -3 * u, 0, -1.4 * u); c.bezierCurveTo(2 * u, -3 * u, 3 * u, 0, 0, 2 * u); fs(c, '#d4183a', 0.8 * u); c.restore(); }
    } else if (id === 'anon_cloak') {
      const hem = (k) => { [[-10, 0], [-6.6, -1.8], [-3.3, 0.4], [0, -1.6], [3.3, 0.4], [6.6, -1.8], [10, 0]].forEach(([x, y]) => k.lineTo(x * 1.35 * u, (y - 0.6) * u)); };
      if (phase === 'behind' || phase === 'back') {
        c.save(); c.shadowColor = 'rgba(255,30,60,0.55)'; c.shadowBlur = 3 * u;
        c.beginPath(); c.moveTo(-10.4 * u, -22.4 * u); c.quadraticCurveTo(-14 * u, -12 * u, -13.6 * u, -0.6 * u); hem(c); c.lineTo(13.6 * u, -0.6 * u); c.quadraticCurveTo(14 * u, -12 * u, 10.4 * u, -22.4 * u); c.quadraticCurveTo(0, -25 * u, -10.4 * u, -22.4 * u); c.closePath();
        fs(c, '#121018', 1.3 * u); c.restore();
      }
      if (phase === 'back') {
        c.beginPath(); c.ellipse(0, -22.2 * u, 8 * u, 3 * u, 0, 0, TAU); fs(c, '#1d1a26', 1.1 * u);
        c.fillStyle = '#ff3a4a'; c.font = `${3.4 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', 0.4 * u, -12 * u);
      }
      if (phase === 'over') { c.strokeStyle = '#7a1020'; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(-6 * u, -20.4 * u); c.quadraticCurveTo(0, -18.6 * u, 6 * u, -20.4 * u); c.stroke(); [-6, 6].forEach(x => { c.beginPath(); c.arc(x * u, -20.4 * u, 0.9 * u, 0, TAU); c.fillStyle = '#ff3a4a'; c.fill(); }); }
    }
  }
  // эффект вокруг ног
  function wearFx(c, u, id, o = {}) {
    const t = o.t || 0;
    if (id === 'coin_trail' && window.CHARS) {
      for (let i = 0; i < 3; i++) { const a = t * 1.8 + i * 2.09, x = Math.cos(a) * 13 * u, y = -2 * u + Math.sin(a) * 2.6 * u - Math.abs(Math.sin(t * 3 + i)) * 2 * u; CHARS.coin(c, u * 0.6, x, y, 2.2 * u, t * 4 + i); }
      sparkle(c, Math.cos(t * 1.3) * 10 * u, -6 * u + Math.sin(t * 2) * 2 * u, 1.4 * u);
    } else if (id === 'snow_fx') {
      for (let i = 0; i < 5; i++) { const k = ((t * 0.35 + i / 5) % 1), x = Math.sin(t * 1.3 + i * 2.1) * 15 * u, y = -46 * u + k * 46 * u; c.globalAlpha = Math.min(1, (1 - k) * 3, k * 4); c.strokeStyle = '#ffffff'; c.lineWidth = 0.7 * u; snowflake(c, x, y, 2.4 * u, t + i); }
      c.globalAlpha = 1;
    } else if (id === 'oreshek_dice') {
      for (let i = 0; i < 2; i++) { const a = t * 1.6 + i * Math.PI, x = Math.cos(a) * 14 * u, y = -9 * u + Math.sin(a) * 3 * u - Math.abs(Math.sin(t * 2.6 + i)) * 3 * u; diceFace(c, x, y, 4.4 * u, t * 2.2 + i, i ? 6 : 5); }
    }
  }

  return { LIST, BY, icon, wear, wearHead, wearBack, wearFx, available, starPath, medallion, setClock: f => { clock = f; } };
})();
