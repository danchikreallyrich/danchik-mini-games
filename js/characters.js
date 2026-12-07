// Персонажи площадки Danchik Mini Games в чиби-стиле. Всё рисуется кодом.
// CHARS.draw(ctx, id, x, y, size, {t}) — x,y = точка у ног, size ≈ высота персонажа.
// CHARS.avatar(ctx, id, cx, cy, r, {t}) — круглая аватарка.
window.CHARS = (() => {
  const TAU = Math.PI * 2, OUT = '#1a1020';

  // ---------- помощники ----------
  function shape(c, u, fill, build, lw = 1.4) {
    c.beginPath(); build(c); c.fillStyle = fill; c.fill();
    if (lw) { c.lineWidth = lw * u; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function ell(c, u, x, y, rx, ry, fill, lw = 1.4, rot = 0) { shape(c, u, fill, k => k.ellipse(x, y, rx, ry, rot, 0, TAU), lw); }
  function limb(c, u, x1, y1, x2, y2, r, fill) {
    c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = 2 * r + 2.8 * u; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = fill; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function rr(c, x, y, w, h, r) { c.roundRect(x, y, w, h, r); }
  function line(c, u, pts, col, lw) { c.strokeStyle = col; c.lineWidth = lw * u; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }

  // Глаз в аниме-стиле
  function eye(c, u, x, y, s, o) {
    const type = (o.wink && s === 1) ? 'wink' : (o.eye || 'normal');
    if (type === 'happy' || type === 'wink') {
      c.strokeStyle = OUT; c.lineWidth = 1.7 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 3 * u, y + 0.8 * u); c.quadraticCurveTo(x, y - 2.8 * u, x + 3 * u, y + 0.8 * u); c.stroke(); return;
    }
    const rx = 3.5 * u, ry = 4.6 * u;
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, y - ry, 0, y + ry);
    g.addColorStop(0, o.irisDark || '#1a1020'); g.addColorStop(1, o.iris);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 0.5 * u, 2.95 * u, 4 * u, 0, 0, TAU); c.fill();
    c.fillStyle = '#0c0810'; c.beginPath(); c.ellipse(x, y + 0.8 * u, 1.35 * u, 2.1 * u, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1.2 * u, y - 1.6 * u, 1.25 * u, 0, TAU); c.fill();
    c.beginPath(); c.arc(x + 1.1 * u, y + 2.3 * u, 0.6 * u, 0, TAU); c.fill();
    // верхнее веко
    c.strokeStyle = OUT; c.lineWidth = 1.9 * u; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x, y + 0.2 * u, rx + 0.3 * u, ry + 0.2 * u, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    if (o.lashes) { c.lineWidth = 1.3 * u; c.beginPath(); c.moveTo(x + s * 3.3 * u, y - 2.6 * u); c.lineTo(x + s * 4.9 * u, y - 3.9 * u); c.stroke(); }
    if (o.liner) { c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(x + s * 3.4 * u, y - 1.4 * u); c.lineTo(x + s * 5.8 * u, y - 3.1 * u); c.stroke(); }
    if (o.eye === 'smug') {
      c.fillStyle = o.skin; c.fillRect(x - 4.2 * u, y - 5.6 * u, 8.4 * u, 3.9 * u);
      c.strokeStyle = OUT; c.lineWidth = 1.8 * u; c.beginPath(); c.moveTo(x - 3.6 * u, y - 1.7 * u); c.quadraticCurveTo(x, y - 2.3 * u, x + 3.6 * u, y - 1.7 * u); c.stroke();
      if (o.liner) { c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(x + s * 3.4 * u, y - 1.7 * u); c.lineTo(x + s * 5.8 * u, y - 3.2 * u); c.stroke(); }
    }
  }
  function face(c, u, hy, o) {
    const ey = hy + 2.8 * u;
    [-1, 1].forEach(s => eye(c, u, s * 5.6 * u, ey, s, o));
    if (o.blush !== false) { c.fillStyle = o.blushCol || 'rgba(240,120,140,0.45)'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(s * 9 * u, hy + 7.6 * u, 2.6 * u, 1.4 * u, 0, 0, TAU); c.fill(); }); }
    const my = hy + 8.6 * u, m = o.mouth || 'smile';
    c.lineCap = 'round';
    if (m === 'grin') {
      shape(c, u, '#7a2030', k => { k.moveTo(-2.5 * u, my - 0.6 * u); k.quadraticCurveTo(0, my + 4 * u, 2.5 * u, my - 0.6 * u); k.closePath(); }, 1.2);
      c.fillStyle = '#ff8a9a'; c.beginPath(); c.ellipse(0, my + 1.6 * u, 1.3 * u, 0.8 * u, 0, 0, TAU); c.fill();
    } else if (m === 'smirk') {
      c.strokeStyle = o.lip || OUT; c.lineWidth = (o.lip ? 1.6 : 1.3) * u; c.beginPath(); c.moveTo(-2 * u, my); c.quadraticCurveTo(0.5 * u, my + 1 * u, 2.4 * u, my - 1.2 * u); c.stroke();
    } else {
      c.strokeStyle = OUT; c.lineWidth = 1.3 * u; c.beginPath(); c.arc(0, my - 1.6 * u, 2 * u, 0.25, Math.PI - 0.25); c.stroke();
    }
  }
  function head(c, u, hy, skin) { ell(c, u, 0, hy, 13.6 * u, 13 * u, skin); }
  // ступни/обувь
  function shoe(c, u, x, y, col, sole) { shape(c, u, col, k => rr(k, x - 3.3 * u, y - 3 * u, 6.6 * u, 3.4 * u, 1.6 * u), 1.2); if (sole) { c.fillStyle = sole; c.fillRect(x - 3 * u, y - 0.9 * u, 6 * u, 0.8 * u); } }

  // ---------- Данчик: брюнет с растрёпанными волосами, создатель игры ----------
  function danchik(c, u, t, o = {}) {
    const hy = -31 * u, skin = '#f2c9a0', H = '#3b2418', HS = '#24150e', HL = '#6b4530';
    const bob = Math.sin(t * 2.2) * 0.5 * u;
    c.translate(0, -bob);
    if (o.back) wBack(c, u, o, t, 'front', 'behind');
    // волосы сзади
    ell(c, u, 0, hy - 1 * u, 14.9 * u, 14.4 * u, HS);
    // ноги и обувь
    limb(c, u, -4.4 * u, -9 * u, -4.4 * u, -3 * u, 2.5 * u, '#2a2f45'); limb(c, u, 4.4 * u, -9 * u, 4.4 * u, -3 * u, 2.5 * u, '#2a2f45');
    shoe(c, u, -4.6 * u, 0, '#f4f4f4', '#d9283a'); shoe(c, u, 4.6 * u, 0, '#f4f4f4', '#d9283a');
    if (o.body && window.ITEMS && ITEMS.BY[o.body]) {
      ITEMS.wear(c, u, o.body, { skin, t });
    } else {
      // рука с монетой
      limb(c, u, 9 * u, -17 * u, 12.5 * u, -11 * u, 2.6 * u, '#6b3fd1');
      limb(c, u, -9 * u, -17 * u, -11.5 * u, -11 * u, 2.6 * u, '#6b3fd1');
      // худи
      shape(c, u, '#6b3fd1', k => rr(k, -9.5 * u, -21 * u, 19 * u, 14.5 * u, 6 * u));
      c.fillStyle = '#4a2a96'; c.fillRect(-8 * u, -9.5 * u, 16 * u, 2 * u);
      shape(c, u, '#5631b0', k => rr(k, -5.5 * u, -12.4 * u, 11 * u, 4 * u, 2 * u), 1);
      c.fillStyle = '#ffd34d'; c.font = `bold ${4.4 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', 0, -15.2 * u);
    }
    // кисти
    ell(c, u, -11.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2);
    ell(c, u, 12.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2);
    // монета DanCoin
    coin(c, u, 14.5 * u, -13.6 * u, 3.4 * u, t);
    // наушники на шее (с футболкой не рисуем — закрывают надпись)
    if (!o.body) {
      c.strokeStyle = OUT; c.lineWidth = 3.2 * u; c.beginPath(); c.arc(0, -24 * u, 7 * u, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
      c.strokeStyle = '#2b2733'; c.lineWidth = 1.8 * u; c.stroke();
      ell(c, u, -7.4 * u, -21.6 * u, 2.5 * u, 2.9 * u, '#2b2733', 1.2); ell(c, u, 7.4 * u, -21.6 * u, 2.5 * u, 2.9 * u, '#2b2733', 1.2);
      c.fillStyle = '#9b6bff'; c.beginPath(); c.arc(-7.4 * u, -21.6 * u, 1.1 * u, 0, TAU); c.arc(7.4 * u, -21.6 * u, 1.1 * u, 0, TAU); c.fill();
    }
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#8a5426', irisDark: '#3a2010', skin, mouth: 'grin' });
    // растрёпанная чёлка и макушка
    shape(c, u, H, k => {
      k.moveTo(-14.6 * u, hy + 4 * u);
      const tips = [[-16.5, -4], [-17.8, -11], [-13, -12.5], [-14.5, -18], [-8.5, -16], [-7, -22], [-2, -17.5], [1.5, -23.5], [4, -17], [9.5, -21], [9, -15.5], [15.5, -16], [13, -10.5], [18.5, -8], [14.8, -2]];
      tips.forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
      k.lineTo(14.6 * u, hy + 4 * u);
      const bangs = [[12.5, -1], [10.8, 2.5], [8.6, -2.4], [6, 1.6], [3.6, -3], [1, 2.4], [-1.6, -2.6], [-4.4, 1.2], [-6.8, -3], [-9.4, 1.8], [-11.2, -1.6], [-13.2, 2.6]];
      bangs.forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
      k.closePath();
    });
    // пряди-блики
    line(c, u, [-9 * u, hy - 11 * u, -5 * u, hy - 13.5 * u, -1 * u, hy - 12.5 * u], HL, 1.4);
    line(c, u, [3 * u, hy - 12.5 * u, 7 * u, hy - 13 * u], HL, 1.4);
    // хохолок
    shape(c, u, H, k => { k.moveTo(-0.5 * u, hy - 20 * u); k.quadraticCurveTo(1.5 * u, hy - 26 * u, 6.5 * u, hy - 25 * u); k.quadraticCurveTo(3 * u, hy - 23.5 * u, 2.5 * u, hy - 19.5 * u); k.closePath(); }, 1.2);
      if (o.head) wHead(c, u, o, t, 'front', hy);
    if (o.fx) wFx(c, u, o, t);
  }

  function anon(c, u, t) {
    const hy = -31 * u, float = Math.sin(t * 1.8) * 1.2 * u;
    // дым под ногами
    for (let i = 0; i < 7; i++) {
      const ph = t * 0.8 + i * 0.9, x = Math.sin(ph * 1.3 + i) * 12 * u, y = -1 * u - ((ph * 3) % 6) * u, a = 0.25 + 0.15 * Math.sin(ph);
      c.fillStyle = `rgba(30,10,40,${a})`; c.beginPath(); c.arc(x, y, (4 + (i % 3)) * u, 0, TAU); c.fill();
    }
    c.translate(0, -2 * u - float);
    // плащ (с красноватым свечением по контуру)
    const sway = Math.sin(t * 2) * 1.2 * u;
    c.save(); c.shadowColor = 'rgba(255,30,60,0.55)'; c.shadowBlur = 7 * u;
    shape(c, u, '#121018', k => {
      k.moveTo(-11 * u, hy + 10 * u);
      k.quadraticCurveTo(-17 * u, -14 * u, -19 * u + sway, 0);
      const hem = [[-16, -3], [-13.5, 1.5], [-10.5, -2.5], [-7.5, 2], [-4, -2.2], [-0.5, 2.2], [3, -2], [6.5, 1.8], [9.5, -2.4], [12.8, 1.4], [15.6, -2.6]];
      hem.forEach(([x, y]) => k.lineTo(x * u + sway * (1 - Math.abs(x) / 20), y * u));
      k.lineTo(19 * u + sway, 0);
      k.quadraticCurveTo(17 * u, -14 * u, 11 * u, hy + 10 * u); k.closePath();
    }, 1.6);
    c.restore();
    c.strokeStyle = '#3a2a4e'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-11 * u, hy + 11 * u); c.quadraticCurveTo(-16.4 * u, -14 * u, -18 * u + sway, -1 * u); c.moveTo(11 * u, hy + 11 * u); c.quadraticCurveTo(16.4 * u, -14 * u, 18 * u + sway, -1 * u); c.stroke();
    // красная подкладка в разрезе
    shape(c, u, '#3a0b16', k => { k.moveTo(-2 * u, hy + 13 * u); k.quadraticCurveTo(-4 * u, -10 * u, -5.5 * u, -1 * u); k.lineTo(5.5 * u, -1.5 * u); k.quadraticCurveTo(4 * u, -10 * u, 2 * u, hy + 13 * u); k.closePath(); }, 1);
    shape(c, u, '#121018', k => { k.moveTo(-1.6 * u, hy + 13 * u); k.quadraticCurveTo(-2.6 * u, -10 * u, -3.4 * u, -1.8 * u); k.lineTo(3.4 * u, -2 * u); k.quadraticCurveTo(2.6 * u, -10 * u, 1.6 * u, hy + 13 * u); k.closePath(); }, 0);
    // складки
    line(c, u, [-9 * u, -16 * u, -12 * u, -4 * u], '#2a2234', 1); line(c, u, [9 * u, -16 * u, 12 * u, -4 * u], '#2a2234', 1);
    // рукава и когтистые руки
    const lift = Math.sin(t * 2.6) * 1.5 * u;
    shape(c, u, '#16131e', k => { k.moveTo(-10 * u, -24 * u); k.quadraticCurveTo(-17 * u, -20 * u, -18 * u, -12 * u); k.lineTo(-12.5 * u, -11 * u); k.quadraticCurveTo(-12 * u, -17 * u, -8 * u, -19 * u); k.closePath(); });
    shape(c, u, '#16131e', k => { k.moveTo(10 * u, -24 * u); k.quadraticCurveTo(17 * u, -24 * u - lift, 19 * u, -18 * u - lift); k.lineTo(14 * u, -15 * u - lift); k.quadraticCurveTo(12 * u, -19 * u, 8 * u, -19 * u); k.closePath(); });
    claws(c, u, -15.5 * u, -11.5 * u, 1, 0);
    claws(c, u, 17 * u, -16.5 * u - lift, -1, -0.6);
    // капюшон
    c.save(); c.shadowColor = 'rgba(255,30,60,0.5)'; c.shadowBlur = 7 * u;
    shape(c, u, '#121018', k => {
      k.moveTo(-15.5 * u, hy + 9 * u);
      k.quadraticCurveTo(-17.5 * u, hy - 8 * u, -6 * u, hy - 15 * u);
      k.quadraticCurveTo(-1 * u, hy - 19 * u, 1 * u, hy - 22 * u);
      k.quadraticCurveTo(4 * u, hy - 16 * u, 9 * u, hy - 13 * u);
      k.quadraticCurveTo(17.5 * u, hy - 6 * u, 15.5 * u, hy + 9 * u);
      k.quadraticCurveTo(0, hy + 14 * u, -15.5 * u, hy + 9 * u); k.closePath();
    }, 1.6);
    c.restore();
    c.strokeStyle = '#3a2a4e'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-14 * u, hy + 6 * u); c.quadraticCurveTo(-15.6 * u, hy - 7 * u, -6 * u, hy - 13.6 * u); c.quadraticCurveTo(-1.5 * u, hy - 17 * u, 0.6 * u, hy - 20 * u); c.stroke();
    // темнота внутри капюшона
    ell(c, u, 0, hy + 1.5 * u, 10.6 * u, 11.4 * u, '#030205', 0);
    line(c, u, [-8 * u, hy - 9 * u, -11 * u, hy - 1 * u], '#2a2234', 1);
    // маска
    const mg = c.createLinearGradient(-8 * u, hy - 8 * u, 8 * u, hy + 12 * u);
    mg.addColorStop(0, '#f6f1e6'); mg.addColorStop(1, '#bdb4a6');
    shape(c, u, mg, k => {
      k.moveTo(0, hy - 8.6 * u);
      k.bezierCurveTo(7.6 * u, hy - 8.6 * u, 8.6 * u, hy + 1 * u, 7 * u, hy + 6 * u);
      k.bezierCurveTo(5.4 * u, hy + 10.5 * u, 2.6 * u, hy + 12.4 * u, 0, hy + 12.6 * u);
      k.bezierCurveTo(-2.6 * u, hy + 12.4 * u, -5.4 * u, hy + 10.5 * u, -7 * u, hy + 6 * u);
      k.bezierCurveTo(-8.6 * u, hy + 1 * u, -7.6 * u, hy - 8.6 * u, 0, hy - 8.6 * u); k.closePath();
    }, 1.3);
    // прорези глаз со светящимися зрачками
    [-1, 1].forEach(s => {
      shape(c, u, '#050305', k => { k.moveTo(s * 1.6 * u, hy + 2.6 * u); k.quadraticCurveTo(s * 3.8 * u, hy - 0.4 * u, s * 6.2 * u, hy + 0.2 * u); k.quadraticCurveTo(s * 4.6 * u, hy + 3.6 * u, s * 1.6 * u, hy + 2.6 * u); k.closePath(); }, 0.6);
      const gl = 0.75 + 0.25 * Math.sin(t * 5 + s);
      c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 6 * u; c.fillStyle = `rgba(255,30,60,${gl})`;
      c.beginPath(); c.arc(s * 4 * u, hy + 1.5 * u, 1 * u, 0, TAU); c.fill(); c.restore();
    });
    // трещина
    line(c, u, [3 * u, hy - 8.4 * u, 2 * u, hy - 5 * u, 3.4 * u, hy - 3 * u, 2.4 * u, hy - 0.6 * u], '#5a5048', 0.7);
    // зашитый рот
    line(c, u, [-2.4 * u, hy + 8.2 * u, 2.4 * u, hy + 8.2 * u], '#5a5048', 0.7);
    for (let i = -2; i <= 2; i += 1) line(c, u, [i * 1.1 * u, hy + 7.4 * u, i * 1.1 * u, hy + 9 * u], '#5a5048', 0.5);
    // «15» на лбу
    c.save(); c.fillStyle = '#c8102e'; c.shadowColor = '#ff1030'; c.shadowBlur = 3 * u; c.font = `${3.4 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('15', -0.4 * u, hy - 4.6 * u); c.restore();
  }
  function claws(c, u, x, y, dir, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    ell(c, u, 0, 0, 2.6 * u, 2.2 * u, '#0b0910', 1);
    for (let i = -1; i <= 1; i++) { c.fillStyle = '#0b0910'; c.strokeStyle = OUT; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(i * 1.6 * u - 0.7 * u, 1 * u); c.lineTo(i * 1.6 * u + 0.7 * u, 1 * u); c.lineTo(i * 2.1 * u, 5 * u); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }

  // ---------- Mayz2y: светлая кожа, блондинка ----------
  function mayz(c, u, t) {
    const hy = -31 * u, skin = '#fbe0cc', H = '#f5d061', HS = '#d6a93a', HL = '#fff3b0';
    const bob = Math.sin(t * 2.4) * 0.5 * u, swing = Math.sin(t * 2.4) * 0.08;
    c.translate(0, -bob);
    // длинные волосы сзади
    shape(c, u, HS, k => { k.moveTo(-14 * u, hy - 2 * u); k.quadraticCurveTo(-16.5 * u, -18 * u, -12 * u, -13 * u); k.lineTo(12 * u, -13 * u); k.quadraticCurveTo(16.5 * u, -18 * u, 14 * u, hy - 2 * u); k.closePath(); });
    // хвостик
    c.save(); c.translate(10 * u, hy - 10 * u); c.rotate(swing);
    shape(c, u, H, k => { k.moveTo(-1 * u, 0); k.bezierCurveTo(12 * u, -2 * u, 13 * u, 12 * u, 7 * u, 22 * u); k.bezierCurveTo(8 * u, 13 * u, 4 * u, 6 * u, -1 * u, 4 * u); k.closePath(); });
    line(c, u, [3 * u, 1 * u, 8 * u, 5 * u, 9 * u, 12 * u], HL, 1.2);
    ell(c, u, 0, 2 * u, 2.4 * u, 2.4 * u, '#ff6fae', 1.1);
    c.restore();
    // ноги
    limb(c, u, -4.2 * u, -9 * u, -4.2 * u, -3 * u, 2.2 * u, skin); limb(c, u, 4.2 * u, -9 * u, 4.2 * u, -3 * u, 2.2 * u, skin);
    c.fillStyle = '#fff'; c.fillRect(-6.4 * u, -5.4 * u, 4.4 * u, 2.4 * u); c.fillRect(2 * u, -5.4 * u, 4.4 * u, 2.4 * u);
    shoe(c, u, -4.4 * u, 0, '#ff8fc0', '#fff'); shoe(c, u, 4.4 * u, 0, '#ff8fc0', '#fff');
    // руки
    limb(c, u, -9 * u, -17.5 * u, -12 * u, -11.5 * u, 2.6 * u, '#ff8fc0');
    limb(c, u, 9 * u, -17.5 * u, 11.5 * u, -23 * u, 2.6 * u, '#ff8fc0');
    // юбка
    shape(c, u, '#7fb3e6', k => { k.moveTo(-8.5 * u, -12 * u); k.lineTo(8.5 * u, -12 * u); k.lineTo(10.5 * u, -7 * u); k.lineTo(-10.5 * u, -7 * u); k.closePath(); });
    // худи
    shape(c, u, '#ff8fc0', k => rr(k, -9.5 * u, -21.5 * u, 19 * u, 11.5 * u, 6 * u));
    c.fillStyle = '#fff'; c.fillRect(-9 * u, -12.2 * u, 18 * u, 1.2 * u);
    c.fillStyle = '#fff'; c.font = `${5 * u}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('2', 0, -16.4 * u);
    // кисти: одна машет
    ell(c, u, -12.3 * u, -10.6 * u, 2.3 * u, 2.3 * u, skin, 1.2);
    c.save(); c.translate(11.8 * u, -25 * u); c.rotate(Math.sin(t * 6) * 0.25); ell(c, u, 0, 0, 2.3 * u, 2.6 * u, skin, 1.2); c.restore();
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#3d9be9', irisDark: '#123a70', skin, lashes: true, wink: true, mouth: 'grin' });
    // чёлка набок
    shape(c, u, H, k => {
      k.moveTo(-14.6 * u, hy + 6 * u);
      k.quadraticCurveTo(-16 * u, hy - 15 * u, 0, hy - 15 * u);
      k.quadraticCurveTo(16 * u, hy - 15 * u, 14.6 * u, hy + 6 * u);
      k.lineTo(12.6 * u, hy - 1 * u); k.quadraticCurveTo(9 * u, hy - 4 * u, 6 * u, hy - 1 * u);
      k.quadraticCurveTo(3 * u, hy - 5 * u, -1 * u, hy - 2.5 * u);
      k.quadraticCurveTo(-5 * u, hy - 6 * u, -9.5 * u, hy - 2 * u);
      k.quadraticCurveTo(-12 * u, hy + 0 * u, -12.6 * u, hy + 3 * u); k.closePath();
    });
    line(c, u, [-8 * u, hy - 11 * u, -2 * u, hy - 13 * u, 4 * u, hy - 12.4 * u], HL, 1.5);
    // заколка-звезда
    star(c, u, -8.5 * u, hy - 5.5 * u, 2.4 * u, '#ffd34d');
    // наушники с кошачьими ушками
    c.strokeStyle = OUT; c.lineWidth = 3.6 * u; c.beginPath(); c.arc(0, hy - 1 * u, 15 * u, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.strokeStyle = '#ff6fae'; c.lineWidth = 2.2 * u; c.stroke();
    [-1, 1].forEach(s => {
      shape(c, u, '#ff6fae', k => { k.moveTo(s * 7 * u, hy - 13.4 * u); k.lineTo(s * 10.5 * u, hy - 20.5 * u); k.lineTo(s * 12.4 * u, hy - 11.2 * u); k.closePath(); }, 1.2);
      c.fillStyle = '#ffd1e6'; c.beginPath(); c.moveTo(s * 8.6 * u, hy - 13.2 * u); c.lineTo(s * 10.4 * u, hy - 17.6 * u); c.lineTo(s * 11.4 * u, hy - 12.2 * u); c.closePath(); c.fill();
      ell(c, u, s * 14.2 * u, hy + 1.5 * u, 3 * u, 4 * u, '#ff6fae', 1.3);
      ell(c, u, s * 14.6 * u, hy + 1.5 * u, 1.4 * u, 2.2 * u, '#ffd1e6', 0);
    });
  }
  function star(c, u, x, y, r, col) {
    shape(c, u, col, k => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; k.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } k.closePath(); }, 1);
  }

  // ---------- Пери: ангелочек, белые волосы ----------
  function peri(c, u, t) {
    const hy = -31 * u, skin = '#fde9dc', H = '#f7f6ff', HS = '#d3d0ee', HL = '#ffffff';
    const fl = Math.sin(t * 1.8) * 1.6 * u, flap = Math.sin(t * 5) * 0.12;
    // свечение под ногами
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 14 * u); g.addColorStop(0, 'rgba(255,230,140,0.45)'); g.addColorStop(1, 'rgba(255,230,140,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 14 * u, 4 * u, 0, 0, TAU); c.fill();
    c.translate(0, -3 * u - fl);
    // крылья
    [-1, 1].forEach(s => {
      c.save(); c.translate(s * 6 * u, -16 * u); c.rotate(s * (-0.42 + flap)); c.scale(s, 1);
      for (let row = 0; row < 3; row++) {
        shape(c, u, row === 0 ? '#ffffff' : row === 1 ? '#f4f2ff' : '#e9e6fb', k => {
          const L = (22 - row * 5) * u, top = (-8 + row * 4.4) * u;
          k.moveTo(0, top + 2 * u); k.quadraticCurveTo(L * 0.6, top - 5 * u, L, top - 2 * u);
          for (let f = 0; f < 4; f++) { const fx = L - f * L / 4.2; k.quadraticCurveTo(fx - L / 9, top + 5 * u + f * 0.6 * u, fx - L / 4.2, top + 2.6 * u + f * 0.8 * u); }
          k.closePath();
        }, 1.1);
      }
      c.restore();
    });
    // волосы сзади — пушистое облако
    shape(c, u, HS, k => {
      k.moveTo(-14.5 * u, hy - 2 * u);
      const pts = [[-16, -26], [-15, -20], [-11, -18.5], [-6, -19], [0, -18.6], [6, -19], [11, -18.5], [15, -20], [16, -26]];
      k.quadraticCurveTo(-17 * u, -30 * u, pts[0][0] * u, pts[0][1] * u);
      for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1]; k.quadraticCurveTo((px + x) / 2 * u, (Math.max(py, y) + 2.6) * u, x * u, y * u); }
      k.quadraticCurveTo(17 * u, -30 * u, 14.5 * u, hy - 2 * u); k.closePath();
    });
    // ножки и сандалии
    limb(c, u, -3.6 * u, -9 * u, -3.6 * u, -2.6 * u, 2 * u, skin); limb(c, u, 3.6 * u, -9 * u, 3.6 * u, -2.6 * u, 2 * u, skin);
    shoe(c, u, -3.8 * u, 0, '#ffffff', '#f2c94c'); shoe(c, u, 3.8 * u, 0, '#ffffff', '#f2c94c');
    // руки сложены у груди
    limb(c, u, -8.5 * u, -18 * u, -4.4 * u, -12.4 * u, 2.2 * u, '#ffffff'); limb(c, u, 8.5 * u, -18 * u, 4.4 * u, -12.4 * u, 2.2 * u, '#ffffff');
    // платье
    shape(c, u, '#ffffff', k => { k.moveTo(-6.5 * u, -21.5 * u); k.lineTo(6.5 * u, -21.5 * u); k.quadraticCurveTo(9 * u, -14 * u, 12 * u, -7.5 * u); k.quadraticCurveTo(0, -5 * u, -12 * u, -7.5 * u); k.quadraticCurveTo(-9 * u, -14 * u, -6.5 * u, -21.5 * u); k.closePath(); });
    c.strokeStyle = '#f2c94c'; c.lineWidth = 1.3 * u; c.beginPath(); c.moveTo(-11.4 * u, -8.6 * u); c.quadraticCurveTo(0, -6.2 * u, 11.4 * u, -8.6 * u); c.stroke();
    c.fillStyle = '#e6e4f5'; c.beginPath(); c.moveTo(-3 * u, -18 * u); c.lineTo(-5 * u, -8 * u); c.lineTo(-3.5 * u, -8 * u); c.closePath(); c.fill();
    // пышные рукава
    ell(c, u, -8.8 * u, -19 * u, 3.2 * u, 2.8 * u, '#ffffff', 1.2); ell(c, u, 8.8 * u, -19 * u, 3.2 * u, 2.8 * u, '#ffffff', 1.2);
    // ладошки и золотое сердечко
    ell(c, u, -3.6 * u, -11.8 * u, 1.8 * u, 1.8 * u, skin, 1.1); ell(c, u, 3.6 * u, -11.8 * u, 1.8 * u, 1.8 * u, skin, 1.1);
    shape(c, u, '#f2c94c', k => { const y = -13.2 * u; k.moveTo(0, y + 2.4 * u); k.bezierCurveTo(-4 * u, y - 0.4 * u, -2.6 * u, y - 4.2 * u, 0, y - 2 * u); k.bezierCurveTo(2.6 * u, y - 4.2 * u, 4 * u, y - 0.4 * u, 0, y + 2.4 * u); k.closePath(); }, 0.9);
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#f0b33a', irisDark: '#8a5a10', skin, lashes: true, mouth: 'smile', blushCol: 'rgba(255,150,170,0.55)' });
    // пушистая чёлка
    shape(c, u, H, k => {
      k.moveTo(-14.8 * u, hy + 7 * u);
      k.quadraticCurveTo(-17 * u, hy - 15.5 * u, 0, hy - 15.5 * u);
      k.quadraticCurveTo(17 * u, hy - 15.5 * u, 14.8 * u, hy + 7 * u);
      const sc = [[12.8, 0], [9.8, -2.6], [6.6, -0.4], [3.4, -3], [0, -0.6], [-3.4, -3], [-6.6, -0.4], [-9.8, -2.6], [-12.8, 0]];
      let px = 14.8, py = 7;
      sc.forEach(([x, y]) => { k.quadraticCurveTo((px + x) / 2 * u, hy + (Math.max(py, y) + 2.4) * u, x * u, hy + y * u); px = x; py = y; });
      k.quadraticCurveTo(-14 * u, hy + 3 * u, -14.8 * u, hy + 7 * u); k.closePath();
    });
    line(c, u, [-7 * u, hy - 11.5 * u, -1 * u, hy - 13.2 * u, 5 * u, hy - 12.4 * u], '#d9d6f3', 1.3);
    // нимб
    c.save(); c.shadowColor = '#ffe27a'; c.shadowBlur = 8 * u;
    c.strokeStyle = '#ffd95a'; c.lineWidth = 1.9 * u; c.beginPath(); c.ellipse(0, hy - 18.5 * u + Math.sin(t * 3) * 0.6 * u, 8 * u, 2.4 * u, 0, 0, TAU); c.stroke();
    c.restore();
    // блёстки
    for (let i = 0; i < 5; i++) {
      const a = t * 1.2 + i * 1.26, x = Math.cos(a) * 21 * u, y = -24 * u + Math.sin(a * 1.3) * 14 * u, s = (0.8 + 0.8 * Math.abs(Math.sin(a * 2))) * u;
      if (Math.abs(x) < 15 * u && y < -18 * u) continue;
      c.fillStyle = '#fff6c8'; c.beginPath(); c.moveTo(x, y - 2.6 * s); c.lineTo(x + 0.7 * s, y); c.lineTo(x, y + 2.6 * s); c.lineTo(x - 0.7 * s, y); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x - 2.6 * s, y); c.lineTo(x, y + 0.7 * s); c.lineTo(x + 2.6 * s, y); c.lineTo(x, y - 0.7 * s); c.closePath(); c.fill();
    }
  }

  // ---------- Zhibek: готка, чёрные волосы, бледная кожа ----------
  function zhibek(c, u, t) {
    const hy = -31 * u, skin = '#f3e7ea', H = '#16131c', HS = '#0b0a10', HL = '#3a3a58';
    const bob = Math.sin(t * 1.6) * 0.4 * u;
    c.translate(0, -bob);
    // длинные прямые волосы сзади
    shape(c, u, HS, k => { k.moveTo(-14.4 * u, hy - 3 * u); k.lineTo(-15 * u, -9 * u); k.lineTo(15 * u, -9 * u); k.lineTo(14.4 * u, hy - 3 * u); k.closePath(); });
    // ноги в полосатых чулках
    [-1, 1].forEach(s => {
      limb(c, u, s * 4.2 * u, -9 * u, s * 4.2 * u, -3.5 * u, 2.1 * u, '#2a1f33');
      c.fillStyle = '#6a3f8f'; for (let k = 0; k < 3; k++) c.fillRect(s * 4.2 * u - 2.1 * u, -8.4 * u + k * 1.8 * u, 4.2 * u, 0.8 * u);
    });
    // ботинки на платформе
    [-1, 1].forEach(s => {
      shape(c, u, '#121016', k => rr(k, s * 4.4 * u - 3.6 * u, -4.4 * u, 7.2 * u, 4.4 * u, 1.6 * u), 1.2);
      c.fillStyle = '#c9cbd6'; c.fillRect(s * 4.4 * u - 1.4 * u, -3.4 * u, 2.8 * u, 0.9 * u);
    });
    // руки
    limb(c, u, -8.8 * u, -17.5 * u, -11 * u, -11.5 * u, 2.5 * u, '#1b1820'); limb(c, u, 8.8 * u, -17.5 * u, 11 * u, -11.5 * u, 2.5 * u, '#1b1820');
    // платье с кружевом
    shape(c, u, '#1b1820', k => { k.moveTo(-7 * u, -21.5 * u); k.lineTo(7 * u, -21.5 * u); k.quadraticCurveTo(9 * u, -14 * u, 11.5 * u, -8 * u); k.lineTo(-11.5 * u, -8 * u); k.quadraticCurveTo(-9 * u, -14 * u, -7 * u, -21.5 * u); k.closePath(); });
    c.fillStyle = '#3a3440';
    for (let i = -5; i <= 5; i++) { c.beginPath(); c.arc(i * 2.1 * u, -7.8 * u, 1.1 * u, 0, Math.PI); c.fill(); }
    c.strokeStyle = OUT; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-11.8 * u, -8 * u); c.lineTo(11.8 * u, -8 * u); c.stroke();
    c.strokeStyle = '#5a3a7a'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(-6.6 * u, -20 * u); c.quadraticCurveTo(-8.8 * u, -13.6 * u, -11 * u, -8.6 * u); c.moveTo(6.6 * u, -20 * u); c.quadraticCurveTo(8.8 * u, -13.6 * u, 11 * u, -8.6 * u); c.stroke();
    // белый кружевной воротник
    [-1, 1].forEach(s => shape(c, u, '#f1edf2', k => { k.moveTo(0, -18.4 * u); k.quadraticCurveTo(s * 6.4 * u, -19.4 * u, s * 6 * u, -15.6 * u); k.quadraticCurveTo(s * 3 * u, -14.4 * u, 0, -16.2 * u); k.closePath(); }, 1));
    // красный бант
    shape(c, u, '#b0182e', k => { k.moveTo(0, -15.4 * u); k.lineTo(-3.4 * u, -17.2 * u); k.lineTo(-3.4 * u, -13.6 * u); k.closePath(); }, 0.9);
    shape(c, u, '#b0182e', k => { k.moveTo(0, -15.4 * u); k.lineTo(3.4 * u, -17.2 * u); k.lineTo(3.4 * u, -13.6 * u); k.closePath(); }, 0.9);
    ell(c, u, 0, -15.4 * u, 1.1 * u, 1.1 * u, '#8a1024', 0.8);
    // кулон-полумесяц на ленте
    line(c, u, [0, -14.4 * u, 0, -12.4 * u], '#0b0a10', 0.6);
    c.fillStyle = '#c9cbd6'; c.beginPath(); c.arc(0, -11.4 * u, 1.3 * u, 0, TAU); c.fill(); c.fillStyle = '#1b1820'; c.beginPath(); c.arc(0.6 * u, -11.7 * u, 1.1 * u, 0, TAU); c.fill();
    // кружевные манжеты и кисти
    ell(c, u, -11.3 * u, -11.2 * u, 2.3 * u, 1.2 * u, '#3a3440', 1); ell(c, u, 11.3 * u, -11.2 * u, 2.3 * u, 1.2 * u, '#3a3440', 1);
    ell(c, u, -11.6 * u, -9.4 * u, 2.2 * u, 2.2 * u, skin, 1.1); ell(c, u, 11.6 * u, -9.4 * u, 2.2 * u, 2.2 * u, skin, 1.1);
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#c0213a', irisDark: '#3a0610', skin, lashes: true, liner: true, eye: 'smug', mouth: 'smirk', lip: '#5a1838', blushCol: 'rgba(200,140,170,0.35)' });
    // ровная чёлка «химэ» и боковые пряди
    shape(c, u, H, k => {
      k.moveTo(-14.6 * u, hy + 13 * u);
      k.lineTo(-14.8 * u, hy - 2 * u);
      k.quadraticCurveTo(-15.5 * u, hy - 15.5 * u, 0, hy - 15.5 * u);
      k.quadraticCurveTo(15.5 * u, hy - 15.5 * u, 14.8 * u, hy - 2 * u);
      k.lineTo(14.6 * u, hy + 13 * u); k.lineTo(10.4 * u, hy + 13 * u); k.lineTo(10.6 * u, hy - 1.2 * u);
      k.lineTo(-10.6 * u, hy - 1.2 * u); k.lineTo(-10.4 * u, hy + 13 * u); k.closePath();
    });
    line(c, u, [-8 * u, hy - 11.6 * u, -2 * u, hy - 13.2 * u, 4 * u, hy - 12.6 * u], HL, 1.4);
    line(c, u, [-12.6 * u, hy + 2 * u, -12.6 * u, hy + 10 * u], HL, 1); line(c, u, [12.6 * u, hy + 2 * u, 12.6 * u, hy + 10 * u], HL, 1);
    // заколка — крылья летучей мыши
    c.save(); c.translate(9 * u, hy - 9 * u); c.rotate(0.4);
    shape(c, u, '#2a1f33', k => { k.moveTo(0, 0); k.lineTo(-5 * u, -2.6 * u); k.quadraticCurveTo(-4 * u, -0.6 * u, -5 * u, 1 * u); k.quadraticCurveTo(-3 * u, 0.4 * u, -2.6 * u, 2 * u); k.closePath(); k.moveTo(0, 0); k.lineTo(5 * u, -2.6 * u); k.quadraticCurveTo(4 * u, -0.6 * u, 5 * u, 1 * u); k.quadraticCurveTo(3 * u, 0.4 * u, 2.6 * u, 2 * u); k.closePath(); }, 0.9);
    ell(c, u, 0, 0.2 * u, 1.3 * u, 1.3 * u, '#b0182e', 0.8);
    c.restore();
  }

  // ---------- Сумаш: красивая блондинка, медик ----------
  function sumash(c, u, t) {
    const hy = -31 * u, skin = '#fbe3d2', H = '#eec15a', HS = '#c99631', HL = '#fff0b8';
    const bob = Math.sin(t * 2) * 0.5 * u, sway = Math.sin(t * 1.6) * 0.6 * u;
    c.translate(0, -bob);
    // длинные волнистые волосы сзади
    shape(c, u, HS, k => {
      k.moveTo(-14.6 * u, hy - 1 * u);
      k.bezierCurveTo(-18 * u, -22 * u, -15 * u + sway, -16 * u, -17 * u + sway, -9 * u);
      k.quadraticCurveTo(-14 * u + sway, -6.5 * u, -12 * u + sway, -10 * u);
      k.quadraticCurveTo(-9 * u, -8 * u, -8 * u, -12 * u);
      k.lineTo(8 * u, -12 * u);
      k.quadraticCurveTo(9 * u, -8 * u, 12 * u + sway, -10 * u);
      k.quadraticCurveTo(14 * u + sway, -6.5 * u, 17 * u + sway, -9 * u);
      k.bezierCurveTo(15 * u + sway, -16 * u, 18 * u, -22 * u, 14.6 * u, hy - 1 * u);
      k.closePath();
    });
    // ноги и туфли
    limb(c, u, -4 * u, -9 * u, -4 * u, -3 * u, 2.1 * u, '#6fcab5'); limb(c, u, 4 * u, -9 * u, 4 * u, -3 * u, 2.1 * u, '#6fcab5');
    shoe(c, u, -4.2 * u, 0, '#ffffff', '#6fcab5'); shoe(c, u, 4.2 * u, 0, '#ffffff', '#6fcab5');
    // руки: в правой аптечка
    limb(c, u, -9 * u, -18 * u, -11.6 * u, -12 * u, 2.5 * u, '#ffffff');
    limb(c, u, 9 * u, -18 * u, 12 * u, -12.5 * u, 2.5 * u, '#ffffff');
    // медицинская форма (мятная) и белый халат
    shape(c, u, '#7fd6c2', k => rr(k, -7 * u, -21.5 * u, 14 * u, 13 * u, 4 * u));
    shape(c, u, '#ffffff', k => {
      k.moveTo(-6.5 * u, -21.5 * u); k.lineTo(-9.6 * u, -19 * u); k.quadraticCurveTo(-11 * u, -12 * u, -10.4 * u, -7.4 * u);
      k.lineTo(-3 * u, -7.4 * u); k.lineTo(-2.2 * u, -17.5 * u); k.closePath();
      k.moveTo(6.5 * u, -21.5 * u); k.lineTo(9.6 * u, -19 * u); k.quadraticCurveTo(11 * u, -12 * u, 10.4 * u, -7.4 * u);
      k.lineTo(3 * u, -7.4 * u); k.lineTo(2.2 * u, -17.5 * u); k.closePath();
    });
    c.fillStyle = '#e6eef0'; c.fillRect(-8.6 * u, -12 * u, 4.4 * u, 2.6 * u); c.fillRect(4.2 * u, -12 * u, 4.4 * u, 2.6 * u);
    // бейдж с сердечком и плюсом
    shape(c, u, '#ff7a9a', k => { const x = -6.4 * u, y = -16.2 * u; k.moveTo(x, y + 1.6 * u); k.bezierCurveTo(x - 2.4 * u, y - 0.2 * u, x - 1.6 * u, y - 2.6 * u, x, y - 1.2 * u); k.bezierCurveTo(x + 1.6 * u, y - 2.6 * u, x + 2.4 * u, y - 0.2 * u, x, y + 1.6 * u); k.closePath(); }, 0.8);
    c.fillStyle = '#fff'; c.fillRect(-6.8 * u, -16.6 * u, 0.8 * u, 2 * u); c.fillRect(-7.4 * u, -16 * u, 2 * u, 0.8 * u);
    // стетоскоп
    c.strokeStyle = OUT; c.lineWidth = 1.7 * u; c.beginPath(); c.moveTo(-3.4 * u, -18.6 * u); c.quadraticCurveTo(-2.6 * u, -11.6 * u, 1 * u, -12 * u); c.quadraticCurveTo(3.6 * u, -12.6 * u, 3.4 * u, -18.6 * u); c.stroke();
    c.strokeStyle = '#5a6f88'; c.lineWidth = 0.9 * u; c.stroke();
    ell(c, u, 1 * u, -11.4 * u, 1.4 * u, 1.4 * u, '#c9d4e0', 0.9);
    // кисти
    ell(c, u, -11.8 * u, -10.8 * u, 2.2 * u, 2.2 * u, skin, 1.1);
    // аптечка (зелёный крест — знак первой помощи)
    shape(c, u, '#ffffff', k => rr(k, 9.6 * u, -13.4 * u, 8.4 * u, 6.6 * u, 1.4 * u), 1.2);
    c.fillStyle = '#2fbf71'; c.fillRect(13 * u, -12.4 * u, 1.6 * u, 4.6 * u); c.fillRect(11.5 * u, -10.9 * u, 4.6 * u, 1.6 * u);
    shape(c, u, '#ffffff', k => { k.moveTo(12 * u, -13.4 * u); k.quadraticCurveTo(13.8 * u, -15.6 * u, 15.6 * u, -13.4 * u); }, 1);
    ell(c, u, 12.2 * u, -13.6 * u, 2.2 * u, 2.2 * u, skin, 1.1);
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#2ea98a', irisDark: '#0d4a3a', skin, lashes: true, mouth: 'smile', blushCol: 'rgba(255,140,160,0.5)' });
    // родинка
    c.fillStyle = '#7a4a3a'; c.beginPath(); c.arc(7.6 * u, hy + 9.6 * u, 0.45 * u, 0, TAU); c.fill();
    // чёлка с пробором набок и волнистые пряди у лица
    shape(c, u, H, k => {
      k.moveTo(-14.8 * u, hy + 9 * u);
      k.quadraticCurveTo(-17 * u, hy - 15 * u, -2 * u, hy - 15.4 * u);
      k.quadraticCurveTo(16.5 * u, hy - 15 * u, 14.8 * u, hy + 9 * u);
      k.quadraticCurveTo(13.6 * u, hy + 4 * u, 12.6 * u, hy + 0 * u);
      k.quadraticCurveTo(10 * u, hy - 5.5 * u, 4 * u, hy - 3.2 * u);
      k.quadraticCurveTo(-1 * u, hy - 1.4 * u, -4 * u, hy - 7.4 * u);
      k.quadraticCurveTo(-8.4 * u, hy - 3.4 * u, -11.6 * u, hy - 1 * u);
      k.quadraticCurveTo(-13 * u, hy + 4 * u, -14.8 * u, hy + 9 * u); k.closePath();
    });
    // пряди-волны по бокам лица
    [-1, 1].forEach(s => shape(c, u, H, k => { k.moveTo(s * 12.8 * u, hy + 2 * u); k.bezierCurveTo(s * 15.4 * u, hy + 7 * u, s * 12 * u, hy + 10 * u, s * 14.8 * u, hy + 15 * u); k.quadraticCurveTo(s * 16.6 * u, hy + 9 * u, s * 15 * u, hy + 3 * u); k.closePath(); }, 1.2));
    line(c, u, [-9 * u, hy - 10.6 * u, -4 * u, hy - 13 * u, 2 * u, hy - 13.2 * u], HL, 1.5);
    line(c, u, [6 * u, hy - 9 * u, 9.6 * u, hy - 7 * u], HL, 1.2);
    // шапочка медика с сердечком
    shape(c, u, '#ffffff', k => { k.moveTo(-7.4 * u, hy - 12.6 * u); k.lineTo(-6 * u, hy - 18.4 * u); k.quadraticCurveTo(0, hy - 20 * u, 6 * u, hy - 18.4 * u); k.lineTo(7.4 * u, hy - 12.6 * u); k.quadraticCurveTo(0, hy - 14.6 * u, -7.4 * u, hy - 12.6 * u); k.closePath(); }, 1.2);
    shape(c, u, '#ff7a9a', k => { const y = hy - 15.6 * u; k.moveTo(0, y + 1.8 * u); k.bezierCurveTo(-2.6 * u, y - 0.2 * u, -1.8 * u, y - 2.8 * u, 0, y - 1.3 * u); k.bezierCurveTo(1.8 * u, y - 2.8 * u, 2.6 * u, y - 0.2 * u, 0, y + 1.8 * u); k.closePath(); }, 0.8);
  }

  // ---------- Альбина: антикупидон, минималистичная готка ----------
  function albina(c, u, t) {
    const hy = -31 * u, skin = '#f4ecee', H = '#111015', HS = '#08070b', HL = '#34343f';
    const bob = Math.sin(t * 1.5) * 0.5 * u, flap = Math.sin(t * 4) * 0.1;
    c.translate(0, -bob);
    // маленькие чёрные крылья
    [-1, 1].forEach(s => {
      c.save(); c.translate(s * 5 * u, -17 * u); c.rotate(s * (-0.45 + flap)); c.scale(s, 1);
      for (let row = 0; row < 2; row++) {
        shape(c, u, row ? '#3a3646' : '#2a2734', k => {
          const L = (15 - row * 4) * u, top = (-6 + row * 4) * u;
          k.moveTo(0, top + 2 * u); k.quadraticCurveTo(L * 0.6, top - 4 * u, L, top - 1.6 * u);
          for (let f = 0; f < 3; f++) { const fx = L - f * L / 3.2; k.quadraticCurveTo(fx - L / 8, top + 4 * u, fx - L / 3.2, top + 2 * u + f * 0.6 * u); }
          k.closePath();
        }, 1.1);
      }
      c.restore();
    });
    // гладкое каре сзади
    shape(c, u, HS, k => { k.moveTo(-14.8 * u, hy - 1 * u); k.quadraticCurveTo(-16 * u, hy + 10 * u, -13 * u, hy + 13.6 * u); k.lineTo(13 * u, hy + 13.6 * u); k.quadraticCurveTo(16 * u, hy + 10 * u, 14.8 * u, hy - 1 * u); k.closePath(); });
    // ноги и ботинки
    limb(c, u, -4 * u, -9 * u, -4 * u, -3 * u, 2.1 * u, '#1b1a21'); limb(c, u, 4 * u, -9 * u, 4 * u, -3 * u, 2.1 * u, '#1b1a21');
    shoe(c, u, -4.2 * u, 0, '#0d0c11'); shoe(c, u, 4.2 * u, 0, '#0d0c11');
    // лук в левой руке
    c.strokeStyle = OUT; c.lineWidth = 2.6 * u; c.beginPath(); c.moveTo(-14 * u, -26 * u); c.quadraticCurveTo(-20 * u, -16 * u, -14 * u, -5 * u); c.stroke();
    c.strokeStyle = '#2b2933'; c.lineWidth = 1.4 * u; c.stroke();
    line(c, u, [-14 * u, -26 * u, -14 * u, -5 * u], '#9a98a6', 0.5);
    // руки
    limb(c, u, -8.8 * u, -18 * u, -13.4 * u, -15 * u, 2.4 * u, '#1b1a21');
    limb(c, u, 8.8 * u, -18 * u, 11.6 * u, -12 * u, 2.4 * u, '#1b1a21');
    // простое чёрное платье-водолазка с тонким серебряным поясом
    shape(c, u, '#26242e', k => { k.moveTo(-6.6 * u, -21.5 * u); k.lineTo(6.6 * u, -21.5 * u); k.quadraticCurveTo(8.6 * u, -14 * u, 10.4 * u, -8 * u); k.lineTo(-10.4 * u, -8 * u); k.quadraticCurveTo(-8.6 * u, -14 * u, -6.6 * u, -21.5 * u); k.closePath(); });
    c.fillStyle = '#b9bccb'; c.fillRect(-8.4 * u, -12.2 * u, 16.8 * u, 0.9 * u);
    // брошь — разбитое сердце
    shape(c, u, '#d4183a', k => { const x = 3.4 * u, y = -15.4 * u; k.moveTo(x, y + 1.8 * u); k.bezierCurveTo(x - 2.6 * u, y - 0.2 * u, x - 1.8 * u, y - 2.8 * u, x, y - 1.3 * u); k.bezierCurveTo(x + 1.8 * u, y - 2.8 * u, x + 2.6 * u, y - 0.2 * u, x, y + 1.8 * u); k.closePath(); }, 0.8);
    line(c, u, [3.4 * u, -16.7 * u, 2.9 * u, -15.6 * u, 3.7 * u, -14.9 * u, 3.3 * u, -14 * u], '#26242e', 0.6);
    // кисти
    ell(c, u, -13.8 * u, -15 * u, 2.1 * u, 2.1 * u, skin, 1.1);
    ell(c, u, 11.8 * u, -11.2 * u, 2.1 * u, 2.1 * u, skin, 1.1);
    // стрела с разбитым сердцем
    c.save(); c.translate(11.8 * u, -11.2 * u); c.rotate(-0.75);
    line(c, u, [-5 * u, 0, 9 * u, 0], OUT, 1.6); line(c, u, [-5 * u, 0, 9 * u, 0], '#cfcdd8', 0.7);
    shape(c, u, '#1b1a21', k => { k.moveTo(-5 * u, 0); k.lineTo(-7.6 * u, -1.8 * u); k.lineTo(-6.4 * u, 0); k.lineTo(-7.6 * u, 1.8 * u); k.closePath(); }, 0.8);
    c.translate(11 * u, 0); c.rotate(Math.PI / 2);
    const crack = Math.sin(t * 3) > 0.6 ? 0.5 * u : 0;
    shape(c, u, '#d4183a', k => { k.moveTo(0, 2.6 * u); k.bezierCurveTo(-3.8 * u, 0, -3 * u, -3.6 * u, 0, -2 * u); k.lineTo(-0.6 * u - crack, -0.6 * u); k.lineTo(0.6 * u, 0.4 * u); k.lineTo(-0.4 * u, 1.4 * u); k.closePath(); }, 0.8);
    shape(c, u, '#d4183a', k => { k.moveTo(0.4 * u + crack, 2.6 * u); k.lineTo(0.6 * u + crack, 1.4 * u); k.lineTo(1.6 * u + crack, 0.4 * u); k.lineTo(0.4 * u + crack, -0.6 * u); k.lineTo(0.4 * u + crack, -2 * u); k.bezierCurveTo(3.4 * u + crack, -3.6 * u, 4.2 * u + crack, 0, 0.4 * u + crack, 2.6 * u); k.closePath(); }, 0.8);
    c.restore();
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#8f9ab0', irisDark: '#2a3040', skin, lashes: true, liner: true, eye: 'smug', mouth: 'smirk', lip: '#3a1220', blush: false });
    // серебряные серёжки-колечки
    [-1, 1].forEach(s => { c.strokeStyle = '#c9cbd6'; c.lineWidth = 0.8 * u; c.beginPath(); c.arc(s * 13.2 * u, hy + 6.6 * u, 1.3 * u, 0, TAU); c.stroke(); });
    // каре с прямым пробором, без чёлки
    shape(c, u, H, k => {
      k.moveTo(0, hy - 14.6 * u);
      k.quadraticCurveTo(-9 * u, hy - 15 * u, -12.6 * u, hy - 6 * u);
      k.quadraticCurveTo(-14.6 * u, hy + 2 * u, -14.2 * u, hy + 9 * u);
      k.quadraticCurveTo(-14 * u, hy + 13.4 * u, -10.6 * u, hy + 13.2 * u);
      k.quadraticCurveTo(-11.8 * u, hy + 4 * u, -10.6 * u, hy - 1 * u);
      k.quadraticCurveTo(-7 * u, hy - 4.5 * u, 0, hy - 7.5 * u);
      k.quadraticCurveTo(7 * u, hy - 4.5 * u, 10.6 * u, hy - 1 * u);
      k.quadraticCurveTo(11.8 * u, hy + 4 * u, 10.6 * u, hy + 13.2 * u);
      k.quadraticCurveTo(14 * u, hy + 13.4 * u, 14.2 * u, hy + 9 * u);
      k.quadraticCurveTo(14.6 * u, hy + 2 * u, 12.6 * u, hy - 6 * u);
      k.quadraticCurveTo(9 * u, hy - 15 * u, 0, hy - 14.6 * u); k.closePath();
    });
    line(c, u, [0, hy - 14.4 * u, 0, hy - 7.8 * u], HS, 0.9);
    line(c, u, [-9 * u, hy - 11 * u, -5 * u, hy - 13 * u], HL, 1.3); line(c, u, [5 * u, hy - 13 * u, 9 * u, hy - 11 * u], HL, 1.3);
  }

  // ---------- #орешек: хозяйка «Всё или ничего» — чёрное каре, заметные брови, кости и фишки ----------
  function chip(c, u, x, y, r, col) {
    ell(c, u, x, y, r, r * 0.42, col, 0.9);
    c.strokeStyle = '#fff'; c.lineWidth = 0.7 * u; c.setLineDash([0.9 * u, 1.1 * u]);
    c.beginPath(); c.ellipse(x, y, r * 0.78, r * 0.3, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  function die(c, u, x, y, s, rot, pip = '#d8283a', n = 3) {
    c.save(); c.translate(x, y); c.rotate(rot);
    shape(c, u, '#f6f3fa', k => rr(k, -s / 2, -s / 2, s, s, s * 0.22), 1);
    c.fillStyle = pip; const p = s * 0.26;
    const pts = n === 1 ? [[0, 0]] : n === 2 ? [[-p, -p], [p, p]] : n === 5 ? [[-p, -p], [p, -p], [0, 0], [-p, p], [p, p]] : [[-p, -p], [0, 0], [p, p]];
    pts.forEach(([a, b]) => { c.beginPath(); c.arc(a, b, s * 0.1, 0, TAU); c.fill(); });
    c.restore();
  }
  function oreshek(c, u, t) {
    const hy = -31 * u, skin = '#f3d8c6', H = '#141118', HS = '#0a080d', HL = '#3c3746';
    const bob = Math.sin(t * 2) * 0.5 * u, toss = Math.abs(Math.sin(t * 3)) * 2.2 * u;
    c.translate(0, -bob);
    // каре сзади
    shape(c, u, HS, k => { k.moveTo(-15.6 * u, hy - 2 * u); k.quadraticCurveTo(-16.8 * u, hy + 8 * u, -14.2 * u, hy + 11.8 * u); k.lineTo(14.2 * u, hy + 11.8 * u); k.quadraticCurveTo(16.8 * u, hy + 8 * u, 15.6 * u, hy - 2 * u); k.closePath(); });
    // ноги, кеды
    limb(c, u, -4 * u, -9 * u, -4 * u, -3 * u, 2.1 * u, '#2a2230'); limb(c, u, 4 * u, -9 * u, 4 * u, -3 * u, 2.1 * u, '#2a2230');
    shoe(c, u, -4.3 * u, 0, '#1c1622', '#d8283a'); shoe(c, u, 4.3 * u, 0, '#1c1622', '#d8283a');
    // руки в белой рубашке
    limb(c, u, -8.8 * u, -18 * u, -12.6 * u, -12.4 * u, 2.4 * u, '#f4f2f8');
    limb(c, u, 8.8 * u, -18 * u, 12.8 * u, -12.4 * u, 2.4 * u, '#f4f2f8');
    // рубашка + жилетка крупье
    shape(c, u, '#f4f2f8', k => rr(k, -9.5 * u, -21 * u, 19 * u, 14.5 * u, 5 * u));
    shape(c, u, '#3a1846', k => { k.moveTo(-9.5 * u, -19 * u); k.quadraticCurveTo(-9.6 * u, -21 * u, -6.4 * u, -21 * u); k.lineTo(-1.2 * u, -11.6 * u); k.lineTo(1.2 * u, -11.6 * u); k.lineTo(6.4 * u, -21 * u); k.quadraticCurveTo(9.6 * u, -21 * u, 9.5 * u, -19 * u); k.lineTo(9.5 * u, -9 * u); k.quadraticCurveTo(9.5 * u, -6.5 * u, 6.5 * u, -6.5 * u); k.lineTo(-6.5 * u, -6.5 * u); k.quadraticCurveTo(-9.5 * u, -6.5 * u, -9.5 * u, -9 * u); k.closePath(); });
    line(c, u, [-6.4 * u, -21 * u, -1.2 * u, -11.6 * u, 1.2 * u, -11.6 * u, 6.4 * u, -21 * u], '#ffd34d', 0.7);
    [-10, -8.2].forEach(y => ell(c, u, -2.6 * u, y * u, 0.7 * u, 0.7 * u, '#ffd34d', 0.6));
    // бабочка
    shape(c, u, '#d8283a', k => { k.moveTo(0, -20 * u); k.lineTo(-3.4 * u, -21.6 * u); k.lineTo(-3.4 * u, -18.4 * u); k.closePath(); k.moveTo(0, -20 * u); k.lineTo(3.4 * u, -21.6 * u); k.lineTo(3.4 * u, -18.4 * u); k.closePath(); }, 0.9);
    ell(c, u, 0, -20 * u, 1 * u, 1 * u, '#a81b2e', 0.8);
    // значок 50/50
    shape(c, u, '#ffd34d', k => k.arc(5.6 * u, -15.6 * u, 1.9 * u, 0, TAU), 0.8);
    c.fillStyle = '#3a1846'; c.font = `bold ${1.5 * u}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('50', 5.6 * u, -15.5 * u);
    // стопка фишек в левой руке
    ['#1c1622', '#3a1846', '#d8283a'].forEach((col, i) => chip(c, u, -13.4 * u, (-13.6 - i * 1.3) * u, 3.2 * u, col));
    ell(c, u, -12.8 * u, -11.6 * u, 2.1 * u, 2.1 * u, skin, 1.1);
    // кости в правой руке (подбрасывает)
    ell(c, u, 13 * u, -11.6 * u, 2.1 * u, 2.1 * u, skin, 1.1);
    die(c, u, 11.8 * u, -16.4 * u - toss, 3.4 * u, 0.3 + t * 2, '#d8283a', 5);
    die(c, u, 15.2 * u, -15.2 * u - toss * 0.7, 3 * u, -0.4 - t * 1.6, '#d8283a', 3);
    // голова
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#b0732f', irisDark: '#3a2010', skin, lashes: true, mouth: 'grin' });
    // серёжки-кости
    [-1, 1].forEach(s => { line(c, u, [s * 13.1 * u, hy + 5.4 * u, s * 13.1 * u, hy + 7 * u], '#c9cbd6', 0.5); die(c, u, s * 13.1 * u, hy + 8.4 * u, 2.2 * u, s * 0.2, '#d8283a', 1); });
    // каре с прямой чёлкой
    shape(c, u, H, k => {
      k.moveTo(-14.2 * u, hy + 11.4 * u);
      k.quadraticCurveTo(-16.6 * u, hy + 2 * u, -14.8 * u, hy - 6 * u);
      k.quadraticCurveTo(-11.2 * u, hy - 16.4 * u, 0, hy - 16.6 * u);
      k.quadraticCurveTo(11.2 * u, hy - 16.4 * u, 14.8 * u, hy - 6 * u);
      k.quadraticCurveTo(16.6 * u, hy + 2 * u, 14.2 * u, hy + 11.4 * u);
      k.quadraticCurveTo(12.6 * u, hy + 12 * u, 11.6 * u, hy + 10 * u);
      k.quadraticCurveTo(11.4 * u, hy + 2 * u, 10.8 * u, hy - 4.8 * u);
      [[7.2, -5.4], [6.2, -4.6], [3.2, -5.6], [0, -4.8], [-3.2, -5.6], [-6.2, -4.6], [-7.2, -5.4]].forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
      k.lineTo(-10.8 * u, hy - 4.8 * u);
      k.quadraticCurveTo(-11.4 * u, hy + 2 * u, -11.6 * u, hy + 10 * u);
      k.quadraticCurveTo(-12.6 * u, hy + 12 * u, -14.2 * u, hy + 11.4 * u); k.closePath();
    });
    line(c, u, [-9 * u, hy - 12 * u, -4.4 * u, hy - 14.2 * u, 1 * u, hy - 14.4 * u], HL, 1.3);
    // заметные чёрные брови (поверх волос)
    [-1, 1].forEach(s => shape(c, u, '#100d14', k => {
      k.moveTo(s * 2.4 * u, hy - 2.6 * u); k.quadraticCurveTo(s * 5.6 * u, hy - 4.6 * u, s * 8.8 * u, hy - 3.4 * u);
      k.lineTo(s * 8.6 * u, hy - 2.4 * u); k.quadraticCurveTo(s * 5.6 * u, hy - 3.4 * u, s * 2.6 * u, hy - 1.7 * u); k.closePath();
    }, 0));
    // заколка-фишка
    chip(c, u, -11.4 * u, hy - 8.2 * u, 2.6 * u, '#d8283a');
  }

  // ---------- Глори!: продавец в ларьке — очки, кудри, белая футболка, смуглый ----------
  function glori(c, u, t) {
    const hy = -31 * u, skin = '#d6a079', H = '#2a1c14', HS = '#170f0a', HL = '#5a4030';
    const bob = Math.sin(t * 2.2 + 1) * 0.5 * u;
    c.translate(0, -bob);
    const curls = (list, fill, out = true) => {
      if (out) { c.fillStyle = OUT; list.forEach(([x, y, r]) => { c.beginPath(); c.arc(x * u, hy + y * u, (r + 0.7) * u, 0, TAU); c.fill(); }); }
      c.fillStyle = fill; list.forEach(([x, y, r]) => { c.beginPath(); c.arc(x * u, hy + y * u, r * u, 0, TAU); c.fill(); });
    };
    // кудри сзади
    const back = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.02 + i * 0.096); back.push([Math.cos(a) * 14.4, -1 + Math.sin(a) * 14.6, 4.6]); }
    [[-15, 3, 4.2], [-14.6, 7.6, 4], [-12.8, 11.2, 3.6], [15, 3, 4.2], [14.6, 7.6, 4], [12.8, 11.2, 3.6]].forEach(p => back.push(p));
    curls(back, HS);
    // ноги, джинсы, кеды
    limb(c, u, -4.3 * u, -9 * u, -4.3 * u, -3 * u, 2.5 * u, '#5b7fb8'); limb(c, u, 4.3 * u, -9 * u, 4.3 * u, -3 * u, 2.5 * u, '#5b7fb8');
    shoe(c, u, -4.5 * u, 0, '#f6f6f6', '#9a9aa6'); shoe(c, u, 4.5 * u, 0, '#f6f6f6', '#9a9aa6');
    shape(c, u, '#5b7fb8', k => rr(k, -8.6 * u, -10.5 * u, 17.2 * u, 4.4 * u, 2 * u), 1.2);
    // пакет с покупками в левой руке
    shape(c, u, '#c99a5b', k => rr(k, -18.4 * u, -12.6 * u, 8.6 * u, 9.6 * u, 1 * u), 1.1);
    c.strokeStyle = OUT; c.lineWidth = 0.9 * u; c.beginPath(); c.arc(-14.1 * u, -12.6 * u, 2.4 * u, Math.PI, 0); c.stroke();
    coin(c, u, -14.1 * u, -7.6 * u, 2.2 * u, 0);
    // белая футболка
    if (window.ITEMS) ITEMS.wear(c, u, 'tee_basic', { skin, t });
    else { limb(c, u, -9 * u, -17 * u, -11.5 * u, -11 * u, 2.4 * u, skin); limb(c, u, 9 * u, -17 * u, 12.5 * u, -11 * u, 2.4 * u, skin); shape(c, u, '#f4f4f6', k => rr(k, -9.5 * u, -21 * u, 19 * u, 14.5 * u, 5 * u)); }
    c.save(); c.fillStyle = '#1a1020'; c.font = `600 ${2.3 * u}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = `${0.5 * u}px`;
    c.fillText('GLORI!', 0.3 * u, -15.6 * u); c.restore();
    ell(c, u, -12.2 * u, -10.6 * u, 2.3 * u, 2.3 * u, skin, 1.1);
    ell(c, u, 12.8 * u, -10.4 * u, 2.3 * u, 2.3 * u, skin, 1.1);
    // голова и лицо
    head(c, u, hy, skin);
    face(c, u, hy, { iris: '#6a3e1e', irisDark: '#1e1008', skin, mouth: 'grin', blushCol: 'rgba(200,90,80,0.35)' });
    // очки
    [-1, 1].forEach(s => {
      c.fillStyle = 'rgba(190,225,255,0.16)'; c.beginPath(); c.roundRect(s * 5.8 * u - 4.9 * u, hy + 2.8 * u - 4.4 * u, 9.8 * u, 8.8 * u, 2.8 * u); c.fill();
      c.strokeStyle = '#1d1410'; c.lineWidth = 1.15 * u; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.7 * u; c.beginPath(); c.moveTo(s * 5.8 * u + 1.2 * u, hy - 0.4 * u); c.lineTo(s * 5.8 * u + 3 * u, hy + 1.2 * u); c.stroke();
      line(c, u, [s * 10.7 * u, hy + 1.4 * u, s * 13 * u, hy + 0.8 * u], '#1d1410', 1);
    });
    line(c, u, [-0.9 * u, hy + 1.8 * u, 0, hy + 1.2 * u, 0.9 * u, hy + 1.8 * u], '#1d1410', 1);
    // кудри спереди
    curls([[-10.5, -12.4, 4.8], [-5.4, -14.6, 5], [0, -15.2, 5], [5.4, -14.6, 5], [10.5, -12.4, 4.8], [-13.8, -7.4, 4.2], [13.8, -7.4, 4.2],
      [-8.8, -7.6, 3.6], [-4.4, -8.4, 3.6], [0, -8.6, 3.6], [4.4, -8.4, 3.6], [8.8, -7.6, 3.6],
      [-15, -1.6, 3.8], [15, -1.6, 3.8], [-14.8, 3.6, 3.4], [14.8, 3.6, 3.4]], H);
    c.strokeStyle = HL; c.lineWidth = 0.9 * u; c.lineCap = 'round';
    [[-10.5, -12.4], [-5.4, -14.6], [0, -15.2], [5.4, -14.6], [10.5, -12.4], [-4.4, -8.4], [4.4, -8.4], [-13.8, -7.4], [13.8, -7.4]].forEach(([x, y]) => { c.beginPath(); c.arc(x * u, hy + y * u, 2.2 * u, Math.PI * 1.1, Math.PI * 1.75); c.stroke(); });
  }

  // ---------- базовые персонажи игроков (их одевают в ларьке) ----------
  function tint(hex, k) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const to = k > 0 ? 255 : 0, a = Math.abs(k);
    r = Math.round(r + (to - r) * a); g = Math.round(g + (to - g) * a); b = Math.round(b + (to - b) * a); return `rgb(${r},${g},${b})`;
  }
  function body(c, u, o, skin, t, back, isGirl) {
    if (window.ITEMS) ITEMS.wear(c, u, o.body || 'tee_basic', { skin, t, view: back ? 'back' : 'front', girl: isGirl });
    ell(c, u, -11.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2);
    ell(c, u, 12.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2);
  }
  // слои одежды: спина (за телом / поверх), голова, эффект
  const IT = () => window.ITEMS;
  const wBack = (c, u, o, t, view, phase) => { if (o.back && IT()) IT().wearBack(c, u, o.back, { t, view, phase }); };
  const wHead = (c, u, o, t, view, hy) => { if (o.head && IT()) IT().wearHead(c, u, o.head, { t, view, hy }); };
  const wFx = (c, u, o, t) => { if (o.fx && IT()) IT().wearFx(c, u, o.fx, { t }); };
  function boy(c, u, t, o = {}) {
    const hy = -31 * u, skin = o.skin || '#f2c9a0', H = o.hair || '#3a2a22', HS = tint(H, -0.35), HL = tint(H, 0.3), back = o.view === 'back';
    c.translate(0, -Math.sin(t * 2.2) * 0.5 * u);
    if (!back) { wBack(c, u, o, t, 'front', 'behind'); ell(c, u, 0, hy - 1 * u, 14.6 * u, 14.2 * u, HS); }
    limb(c, u, -4.4 * u, -9 * u, -4.4 * u, -3 * u, 2.6 * u, '#3d5f96'); limb(c, u, 4.4 * u, -9 * u, 4.4 * u, -3 * u, 2.6 * u, '#3d5f96');
    shoe(c, u, -4.6 * u, 0, '#f4f4f4', '#2a2230'); shoe(c, u, 4.6 * u, 0, '#f4f4f4', '#2a2230');
    shape(c, u, '#3d5f96', k => rr(k, -8.6 * u, -10.5 * u, 17.2 * u, 4.4 * u, 2 * u), 1.2);
    body(c, u, o, skin, t, back, false);
    if (!back) wBack(c, u, o, t, 'front', 'over');
    head(c, u, hy, skin);
    if (back) {
      // затылок
      shape(c, u, H, k => {
        k.moveTo(-14.9 * u, hy + 4 * u); k.quadraticCurveTo(-16.6 * u, hy - 10 * u, -8 * u, hy - 17.4 * u); k.quadraticCurveTo(0, hy - 20.6 * u, 8 * u, hy - 17.4 * u); k.quadraticCurveTo(16.6 * u, hy - 10 * u, 14.9 * u, hy + 4 * u);
        [[12, 8.4], [9, 6.2], [6, 9.6], [3, 7.2], [0, 10.2], [-3, 7.2], [-6, 9.6], [-9, 6.2], [-12, 8.4]].forEach(([x, y]) => k.lineTo(x * u, hy + y * u)); k.closePath();
      });
      line(c, u, [-7 * u, hy - 13 * u, -2 * u, hy - 15.8 * u, 4 * u, hy - 15 * u], HL, 1.4);
      line(c, u, [-4 * u, hy + 2 * u, -1 * u, hy - 4 * u], HS, 1); line(c, u, [5 * u, hy + 3 * u, 3 * u, hy - 3 * u], HS, 1);
      wBack(c, u, o, t, 'back');
    } else {
      face(c, u, hy, { iris: o.eyes || '#3f7fd0', irisDark: '#14223e', skin, mouth: 'smile' });
      shape(c, u, H, k => {
        k.moveTo(-14.4 * u, hy + 3 * u);
        [[-15.8, -5], [-15.2, -11], [-11, -15.8], [-5, -17.8], [1, -18.2], [7, -17], [12, -13.6], [15.2, -8], [15.4, -2]].forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
        k.lineTo(14.6 * u, hy + 3 * u);
        [[13, 0.6], [11.4, -2.8], [9.2, 0.4], [6.8, -3.8], [3.8, -0.8], [0.6, -5], [-3, -2.4], [-6.4, -6], [-9.6, -4], [-12, -6.2], [-13.4, -0.4]].forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
        k.closePath();
      });
      line(c, u, [-9 * u, hy - 12 * u, -4 * u, hy - 14.6 * u, 1 * u, hy - 14.4 * u], HL, 1.4);
      line(c, u, [6 * u, hy - 13 * u, 9.5 * u, hy - 11 * u], HL, 1.3);
    }
    wHead(c, u, o, t, back ? 'back' : 'front', hy);
    wFx(c, u, o, t);
  }
  function star5(c, u, x, y, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    shape(c, u, '#ffd34d', k => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 1.2 : 2.8) * u; i ? k.lineTo(Math.cos(a) * r, Math.sin(a) * r) : k.moveTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); }, 1);
    c.restore();
  }
  function girl(c, u, t, o = {}) {
    const hy = -31 * u, skin = o.skin || '#f6d2b0', H = o.hair || '#5a3424', HS = tint(H, -0.35), HL = tint(H, 0.3), back = o.view === 'back';
    c.translate(0, -Math.sin(t * 2.2) * 0.5 * u);
    if (!back) {
      wBack(c, u, o, t, 'front', 'behind');
      shape(c, u, HS, k => { k.moveTo(-14 * u, hy - 6 * u); k.quadraticCurveTo(-19.5 * u, hy + 14 * u, -16.5 * u, -9.5 * u); k.quadraticCurveTo(-8 * u, -6.5 * u, 0, -8.5 * u); k.quadraticCurveTo(8 * u, -6.5 * u, 16.5 * u, -9.5 * u); k.quadraticCurveTo(19.5 * u, hy + 14 * u, 14 * u, hy - 6 * u); k.closePath(); });
      ell(c, u, 0, hy - 1 * u, 14.8 * u, 14.4 * u, HS);
    }
    limb(c, u, -4 * u, -7 * u, -4 * u, -3 * u, 2.2 * u, skin); limb(c, u, 4 * u, -7 * u, 4 * u, -3 * u, 2.2 * u, skin);
    shoe(c, u, -4.4 * u, 0, '#f4f4f4', '#ff6a8a'); shoe(c, u, 4.4 * u, 0, '#f4f4f4', '#ff6a8a');
    body(c, u, o, skin, t, back, true);
    shape(c, u, '#2f3a5c', k => { k.moveTo(-9.2 * u, -7.6 * u); k.lineTo(9.2 * u, -7.6 * u); k.lineTo(11.6 * u, -3.8 * u); k.lineTo(-11.6 * u, -3.8 * u); k.closePath(); }, 1.3);
    c.strokeStyle = '#1e2640'; c.lineWidth = 0.9 * u; [-5, 0, 5].forEach(x => { c.beginPath(); c.moveTo(x * u, -7.2 * u); c.lineTo(x * 1.25 * u, -4.2 * u); c.stroke(); });
    ell(c, u, -11.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2); ell(c, u, 12.8 * u, -10.4 * u, 2.4 * u, 2.4 * u, skin, 1.2);
    if (!back) wBack(c, u, o, t, 'front', 'over');
    head(c, u, hy, skin);
    if (back) {
      // длинные волосы со спины: до лопаток, принт на футболке остаётся видно ниже
      shape(c, u, H, k => {
        k.moveTo(0, hy - 18.6 * u); k.quadraticCurveTo(-13.6 * u, hy - 19 * u, -15.8 * u, hy - 4 * u);
        k.quadraticCurveTo(-18.6 * u, hy + 10 * u, -15.6 * u, -13.6 * u);
        k.quadraticCurveTo(-8 * u, -15.4 * u, 0, -16.4 * u); k.quadraticCurveTo(8 * u, -15.4 * u, 15.6 * u, -13.6 * u);
        k.quadraticCurveTo(18.6 * u, hy + 10 * u, 15.8 * u, hy - 4 * u); k.quadraticCurveTo(13.6 * u, hy - 19 * u, 0, hy - 18.6 * u); k.closePath();
      });
      [-8, -3, 3, 8].forEach(x => line(c, u, [x * u, hy - 8 * u, x * 1.15 * u, -17 * u], HS, 0.9));
      line(c, u, [-7 * u, hy - 14 * u, -1 * u, hy - 16.6 * u, 5 * u, hy - 15.4 * u], HL, 1.4);
      star5(c, u, -10.6 * u, hy - 8.6 * u, -0.3);
      wBack(c, u, o, t, 'back');
    } else {
      face(c, u, hy, { iris: o.eyes || '#8a5cd8', irisDark: '#2a1650', skin, mouth: 'smile', lashes: true });
      shape(c, u, H, k => {
        k.moveTo(-14.8 * u, hy + 12 * u);
        k.quadraticCurveTo(-17.4 * u, hy - 4 * u, -12 * u, hy - 13.4 * u);
        k.quadraticCurveTo(-6 * u, hy - 18.6 * u, 0, hy - 18 * u);
        k.quadraticCurveTo(6 * u, hy - 18.6 * u, 12 * u, hy - 13.4 * u);
        k.quadraticCurveTo(17.4 * u, hy - 4 * u, 14.8 * u, hy + 12 * u);
        k.quadraticCurveTo(12.4 * u, hy + 6 * u, 11.6 * u, hy - 1 * u);
        [[9, -4.6], [6.6, 0.2], [3.8, -4.8], [1, 0.6], [-2, -5], [-4.8, 0.2], [-7.6, -4.6], [-10, -0.4]].forEach(([x, y]) => k.lineTo(x * u, hy + y * u));
        k.lineTo(-11.6 * u, hy - 1 * u);
        k.quadraticCurveTo(-12.4 * u, hy + 6 * u, -14.8 * u, hy + 12 * u); k.closePath();
      });
      line(c, u, [-8 * u, hy - 13 * u, -3 * u, hy - 15.4 * u, 2 * u, hy - 15 * u], HL, 1.4);
      star5(c, u, 10.6 * u, hy - 8.6 * u, 0.3);
    }
    wHead(c, u, o, t, back ? 'back' : 'front', hy);
    wFx(c, u, o, t);
  }

  // DanCoin — золотая монета
  function coin(c, u, x, y, r, t) {
    const sq = Math.abs(Math.cos((t || 0) * 2.4)) * 0.75 + 0.25;
    c.save(); c.translate(x, y); c.scale(sq, 1);
    ell(c, u, 0, 0, r, r, '#f2b632', 1.1);
    ell(c, u, 0, 0, r * 0.72, r * 0.72, '#ffd85a', 0.8);
    c.fillStyle = '#b07a10'; c.font = `bold ${r * 1.05}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', r * 0.05, r * 0.08);
    c.restore();
  }

  const LIST = [
    { id: 'anon15', name: 'Анон-15', draw: anon, bg: ['#2a0a14', '#0b0610'] },
    { id: 'danchik', name: 'Данчик', draw: danchik, bg: ['#2a1a55', '#120a24'] },
    { id: 'mayz2y', name: 'Mayz2y', draw: mayz, bg: ['#5a1d42', '#24101e'] },
    { id: 'peri', name: 'Пери', draw: peri, bg: ['#3a3466', '#171430'] },
    { id: 'zhibek', name: 'Zhibek', draw: zhibek, bg: ['#24182e', '#0b0910'] },
    { id: 'sumash', name: 'Сумаш', draw: sumash, bg: ['#1d4a44', '#0b1c1a'] },
    { id: 'albina', name: 'Альбина', draw: albina, bg: ['#3a1622', '#120a10'] },
    { id: 'oreshek', name: '#орешек', draw: oreshek, bg: ['#3a1446', '#140818'] },
    { id: 'glori', name: 'Глори!', draw: glori, bg: ['#4a3420', '#1c120a'] },
  ];
  // базовые персонажи игроков — не NPC, в общий список не входят
  const BASES = [
    { id: 'boy', name: 'Парень', draw: boy, bg: ['#1e3358', '#0d1628'] },
    { id: 'girl', name: 'Девушка', draw: girl, bg: ['#4a1d42', '#1e0c1c'] },
  ];
  const BY = Object.fromEntries(LIST.concat(BASES).map(x => [x.id, x]));

  function draw(ctx, id, x, y, size, o = {}) {
    const ch = BY[id]; if (!ch) return;
    const u = size / 48;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 12 * u, 2.6 * u, 0, 0, TAU); ctx.fill();
    ch.draw(ctx, u, o.t || 0, o);
    ctx.restore();
  }
  function avatar(ctx, id, cx, cy, r, o = {}) {
    const ch = BY[id]; if (!ch) return;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
    const g = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, ch.bg[0]); g.addColorStop(1, ch.bg[1]); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    const size = r * 3.3;
    draw(ctx, id, cx, cy + r * 2.25, size, o);
    ctx.restore();
  }
  return { LIST, BASES, draw, avatar, coin };
})();
