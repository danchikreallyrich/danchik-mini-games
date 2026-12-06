// Вся графика рисуется кодом: пиксельные спрайты, чиби-персонажи, босс.
// Старые iPhone (iOS < 16) не умеют roundRect — добавляем сами
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
  };
}

window.ART = (() => {
  const PAL = {
    m: { h: '#3b2a1e', H: '#22170f', s: '#f2c9a0', E: '#1a1020', r: '#f08a8a', m: '#8a3030', c: '#3d7bd9', C: '#2a559a', p: '#2b2b3a', b: '#141418', iris: '#5a3a1e' },
    f: { h: '#d4578f', H: '#9c3466', s: '#f6d0ae', E: '#1a1020', r: '#f58fa0', m: '#8a3030', c: '#f0e6f0', C: '#b88ad6', p: '#2b2b3a', b: '#5a2340', iris: '#3b5fd6' },
    dan: { h: '#16131c', H: '#0a080e', s: '#f0c49c', E: '#1a1020', r: '#f08a8a', m: '#7a2a2a', c: '#6b3fd1', C: '#4a2a96', p: '#25222e', b: '#111', iris: '#4a2e1a' },
  };

  // Пиксельные спрайты 12x16
  const SPR = {
    m: [
      '...hhhhhh...',
      '..hhhhhhhh..',
      '.hhhhhhhhhh.',
      '.hhshhhhshh.',
      '.hssssssssh.',
      '.hswEsswEsh.',
      '.hsIIssIIsh.',
      '.hsrssssrsh.',
      '..sssmmsss..',
      '...ssssss...',
      '...cccccc...',
      '..cccCCccc..',
      '.scccCCcccs.',
      '..cccccccc..',
      '...pp..pp...',
      '...bb..bb...',
    ],
    f: [
      '...hhhhhh...',
      '..hhhhhhhh..',
      '.hhhhhhhhhh.',
      '.hhshhhhshh.',
      'hhsssssssshh',
      'hhswEsswEshh',
      'hhsIIssIIshh',
      'hhsrssssrshh',
      'hhsssmmssshh',
      'hh.ssssss.hh',
      'hh.cccccc.hh',
      'h.cccCCccc.h',
      '.sCCCCCCCCs.',
      '.CCCCCCCCCC.',
      '...ss..ss...',
      '...bb..bb...',
    ],
  };
  const LEGS = {
    m: [['...pp..pp...', '...bb..bb...'], ['..pp....pp..', '..bb....bb..'], ['....pppp....', '....bbbb....']],
    f: [['...ss..ss...', '...bb..bb...'], ['..ss....ss..', '..bb....bb..'], ['....ssss....', '....bbbb....']],
  };
  function spriteRows(g, back, frame) {
    let rows = SPR[g].slice();
    const legs = LEGS[g][frame % 3];
    rows[14] = legs[0]; rows[15] = legs[1];
    if (back) {
      rows = rows.map((r, i) => (i >= 3 && i <= 8) ? r.replace(/[sErmwI]/g, 'h') : r);
      rows[9] = rows[9].replace(/s/g, g === 'f' ? 'h' : 's');
    }
    return rows;
  }
  const cache = new Map();
  function pixelHeroCanvas(g, back, frame) {
    const k = g + back + frame;
    if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas'); c.width = 12; c.height = 16;
    const x = c.getContext('2d'); const rows = spriteRows(g, back, frame), pal = PAL[g];
    rows.forEach((r, y) => [...r].forEach((ch, xx) => { if (ch !== '.') { x.fillStyle = ch === 'w' ? '#ffffff' : ch === 'I' ? pal.iris : pal[ch]; x.fillRect(xx, y, 1, 1); } }));
    // тёмный контур
    const o = document.createElement('canvas'); o.width = 14; o.height = 18;
    const ox = o.getContext('2d');
    ox.globalAlpha = 0.85;
    [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(([dx, dy]) => ox.drawImage(c, dx, dy));
    ox.globalCompositeOperation = 'source-in'; ox.fillStyle = '#05030a'; ox.fillRect(0, 0, 14, 18);
    ox.globalCompositeOperation = 'source-over'; ox.globalAlpha = 1; ox.drawImage(c, 1, 1);
    cache.set(k, o); return o;
  }
  function drawPixelHero(ctx, x, y, size, g, back, frame) {
    const b = size / 16, img = pixelHeroCanvas(g, back, frame);
    const prev = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - 7 * b), Math.round(y - 17 * b), 14 * b, 18 * b);
    ctx.imageSmoothingEnabled = prev;
  }

  // Чиби: большая голова, огромные глаза
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function drawChibi(ctx, x, y, size, o) {
    const u = size / 48, pal = o.pal, t = o.t || 0;
    const walk = o.walking ? Math.sin(t * 14) : 0;
    const bob = o.walking ? Math.abs(Math.sin(t * 14)) * 1.6 * u : Math.sin(t * 2.2) * 0.6 * u;
    ctx.save(); ctx.translate(x, y - bob);
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.6 * u; ctx.strokeStyle = '#120a18';
    // тень под ногами
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, bob, 11 * u, 2.5 * u, 0, 0, 7); ctx.fill();
    // длинные волосы сзади (девушка)
    if (o.hair === 'f') {
      ctx.fillStyle = pal.H; ctx.beginPath(); ctx.ellipse(0, -26 * u, 15 * u, 17 * u, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.h;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 16 * u, -24 * u + Math.sin(t * 3 + s) * u, 5 * u, 9 * u, s * 0.3, 0, 7); ctx.fill(); ctx.stroke(); });
    }
    // ноги
    ctx.fillStyle = pal.p;
    [-1, 1].forEach(s => { rr(ctx, s * 4.5 * u - 2.5 * u, -8 * u + (s * walk > 0 ? -1.5 * u : 0), 5 * u, 8 * u, 2 * u); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = pal.b;
    [-1, 1].forEach(s => { rr(ctx, s * 4.5 * u - 3 * u, -2.5 * u + (s * walk > 0 ? -1.5 * u : 0), 6 * u, 3 * u, 1.5 * u); ctx.fill(); });
    // тело
    ctx.fillStyle = pal.c; rr(ctx, -9 * u, -20 * u, 18 * u, 14 * u, 6 * u); ctx.fill(); ctx.stroke();
    if (o.hair === 'f') { ctx.fillStyle = pal.C; ctx.beginPath(); ctx.moveTo(-10 * u, -10 * u); ctx.lineTo(10 * u, -10 * u); ctx.lineTo(12 * u, -4 * u); ctx.lineTo(-12 * u, -4 * u); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { ctx.fillStyle = pal.C; rr(ctx, -2 * u, -19 * u, 4 * u, 12 * u, 1 * u); ctx.fill(); }
    // руки
    ctx.fillStyle = pal.c;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 10 * u, -14 * u - s * walk * u, 3.2 * u, 5 * u, s * 0.4, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = pal.s;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * 11.5 * u, -10 * u - s * walk * u, 2.4 * u, 0, 7); ctx.fill(); });
    // рация у Данчика
    if (o.radio) {
      ctx.fillStyle = '#2a2a2a'; rr(ctx, 9 * u, -22 * u, 6 * u, 10 * u, 1.5 * u); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.moveTo(13 * u, -22 * u); ctx.lineTo(13 * u, -28 * u); ctx.stroke();
      ctx.fillStyle = (Math.floor(t * 3) % 2) ? '#ff3344' : '#661018'; ctx.beginPath(); ctx.arc(11 * u, -20 * u, 1 * u, 0, 7); ctx.fill();
      ctx.strokeStyle = '#120a18'; ctx.lineWidth = 1.6 * u;
    }
    // голова
    const hy = -32 * u;
    ctx.fillStyle = pal.s; ctx.beginPath(); ctx.arc(0, hy, 13.5 * u, 0, 7); ctx.fill(); ctx.stroke();
    if (o.back) {
      ctx.fillStyle = pal.h; ctx.beginPath(); ctx.arc(0, hy, 14 * u, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.H; ctx.beginPath(); ctx.arc(-4 * u, hy - 4 * u, 4 * u, 0, 7); ctx.fill();
    } else {
      const blink = (o.blink != null ? o.blink : ((t % 3.3) < 0.12));
      const ey = hy + 2.5 * u;
      [-1, 1].forEach(s => {
        const ex = s * 5.4 * u;
        if (blink) { ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(ex - 3 * u, ey); ctx.quadraticCurveTo(ex, ey + 1.5 * u, ex + 3 * u, ey); ctx.stroke(); ctx.strokeStyle = '#120a18'; return; }
        ctx.fillStyle = '#1a1020'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.4 * u, 4.6 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = pal.iris; ctx.beginPath(); ctx.ellipse(ex, ey + 1 * u, 2.6 * u, 3.4 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#0c0810'; ctx.beginPath(); ctx.ellipse(ex, ey + 1.2 * u, 1.3 * u, 2 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 1.2 * u, ey - 1.6 * u, 1.3 * u, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + 1.2 * u, ey + 2.2 * u, 0.6 * u, 0, 7); ctx.fill();
      });
      ctx.fillStyle = 'rgba(240,120,140,0.45)';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 9 * u, hy + 7 * u, 2.6 * u, 1.5 * u, 0, 0, 7); ctx.fill(); });
      ctx.strokeStyle = pal.m; ctx.lineWidth = 1.3 * u; ctx.beginPath();
      if (o.talking && Math.sin(t * 22) > 0) { ctx.fillStyle = pal.m; ctx.ellipse(0, hy + 8 * u, 1.8 * u, 1.6 * u, 0, 0, 7); ctx.fill(); }
      else if (o.scared) { ctx.ellipse(0, hy + 8.5 * u, 1.5 * u, 2 * u, 0, 0, 7); ctx.stroke(); }
      else { ctx.arc(0, hy + 6.5 * u, 2 * u, 0.2, Math.PI - 0.2); ctx.stroke(); }
      ctx.strokeStyle = '#120a18'; ctx.lineWidth = 1.6 * u;
      // чёлка
      ctx.fillStyle = pal.h; ctx.beginPath(); ctx.arc(0, hy, 14 * u, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      const spikes = o.hair === 'dan' ? [[-12, -4], [-7, -1], [-2, -3], [3, 0], [8, -3], [12, -5]] : o.hair === 'f' ? [[-12, -2], [-6, 2], [0, -1], [6, 2], [12, -2]] : [[-12, -3], [-6, 0], [0, -2], [6, 0], [12, -3]];
      ctx.moveTo(-14 * u, hy);
      spikes.forEach(([sx, sy]) => ctx.lineTo(sx * u, hy + sy * u));
      ctx.lineTo(14 * u, hy); ctx.lineTo(13 * u, hy - 6 * u); ctx.lineTo(-13 * u, hy - 6 * u); ctx.closePath(); ctx.fill();
      if (o.hair === 'f') { [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 13 * u, hy + 4 * u, 3 * u, 8 * u, 0, 0, 7); ctx.fill(); }); }
    }
    // вихры сверху
    ctx.fillStyle = pal.h;
    if (o.hair === 'dan') {
      ctx.beginPath(); ctx.moveTo(-10 * u, hy - 10 * u); ctx.lineTo(-6 * u, hy - 19 * u); ctx.lineTo(-2 * u, hy - 12 * u); ctx.lineTo(2 * u, hy - 20 * u); ctx.lineTo(5 * u, hy - 12 * u); ctx.lineTo(10 * u, hy - 17 * u); ctx.lineTo(11 * u, hy - 8 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (o.hair === 'm') {
      ctx.beginPath(); ctx.moveTo(-3 * u, hy - 13 * u); ctx.quadraticCurveTo(0, hy - 20 * u, 4 * u, hy - 17 * u); ctx.quadraticCurveTo(2 * u, hy - 14 * u, 3 * u, hy - 12 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(9 * u, hy - 10 * u, 2.4 * u, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawHero(ctx, x, y, size, p, opt = {}) {
    if (p.style === 'pixel') {
      const frame = opt.walking ? (Math.floor((opt.t || 0) * 8) % 2 ? 1 : 2) : 0;
      drawPixelHero(ctx, x, y, size, p.gender, !!opt.back, frame);
    } else {
      drawChibi(ctx, x, y, size, { pal: PAL[p.gender], hair: p.gender, back: opt.back, t: opt.t, walking: opt.walking, scared: opt.scared });
    }
  }
  function drawDanchik(ctx, x, y, size, t, talking) {
    drawChibi(ctx, x, y, size, { pal: PAL.dan, hair: 'dan', t, talking, radio: true });
  }
  function drawAvatar(ctx, cx, cy, r, p) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    ctx.fillStyle = p.gender === 'f' ? '#3a1730' : '#16233f'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (p.style === 'pixel') drawPixelHero(ctx, cx, cy + r * 2.3, r * 3.6, p.gender, false, 0);
    else drawChibi(ctx, cx, cy + r * 2.35, r * 3.4, { pal: PAL[p.gender], hair: p.gender, t: 0.5, blink: false });
    ctx.restore();
  }

  // Сердечко 7x6
  const HEART = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
  function drawHeart(ctx, x, y, b, full) {
    HEART.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch === 'R') { ctx.fillStyle = full ? (yy < 2 && xx % 3 === 1 ? '#ff8a9a' : '#ff2a4a') : '#3a2030'; ctx.fillRect(x + xx * b, y + yy * b, b, b); } }));
  }

  // Детерминированный «шум» для пиксельных текстур
  function hash(x, y, s = 0) { let h = x * 374761393 + y * 668265263 + s * 982451653; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }

  // Тело Анона-15: огромная пиксельная масса
  function makeBoss(w, h) {
    const B = 4, gw = Math.floor(w / B), gh = Math.floor(h / B);
    const c = document.createElement('canvas'); c.width = gw * B; c.height = gh * B;
    const x = c.getContext('2d');
    const cx = gw / 2;
    const inside = (i, j) => {
      const nx = (i - cx) / (gw * 0.5), ny = j / gh;
      // голова
      const hx = (i - cx) / (gw * 0.26), hy = (j - gh * 0.24) / (gh * 0.22);
      let v = hx * hx + hy * hy < 1 ? 1 : 0;
      // плечи и тело
      const by = (j - gh * 0.62) / (gh * 0.42), bx = (i - cx) / (gw * 0.47);
      if (bx * bx + by * by < 1 && j > gh * 0.3) v = 1;
      // рога / шипы
      for (const s of [-1, 1]) {
        const tx = cx + s * gw * 0.17, top = gh * 0.02;
        if (j > top && j < gh * 0.2) { const half = (j - top) / (gh * 0.18) * gw * 0.045; if (Math.abs(i - tx - s * (gh * 0.2 - j) * 0.4) < half) v = 1; }
      }
      // руки
      for (const s of [-1, 1]) {
        const ax = cx + s * gw * 0.42, ay = gh * 0.5;
        const dx = (i - ax) / (gw * 0.1), dy = (j - ay - Math.abs(i - ax) * 0.2) / (gh * 0.45);
        if (dx * dx + dy * dy < 1) v = 1;
      }
      // щупальца снизу
      if (j > gh * 0.8) { for (let k = 0; k < 7; k++) { const tx = gw * (0.14 + k * 0.12) + Math.sin(j * 0.25 + k) * 2.2; const half = 2.6 * (1 - (j - gh * 0.8) / (gh * 0.2)); if (Math.abs(i - tx) < half) v = 1; } }
      // рваные края
      if (v) { const edge = hash(i, j, 3); if (edge < 0.015) v = 0; }
      return v;
    };
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      if (!inside(i, j)) continue;
      const n = hash(i, j, 1);
      // мягкий объём: светлее к верху и к центру, без «шума»
      const shade = 1 - Math.min(1, Math.abs(i - cx) / (gw * 0.5)) * 0.5 - (j / gh) * 0.35;
      let col = shade > 0.62 ? '#170d20' : shade > 0.45 ? '#120a19' : '#0c0711';
      if (n > 0.985) col = '#2a0b18';
      const top = !inside(i, j - 1), side = !inside(i - 1, j) || !inside(i + 1, j);
      if (top) col = '#3a2350'; else if (side) col = '#22132e';
      x.fillStyle = col; x.fillRect(i * B, j * B, B, B);
    }
    // красные «вены»
    x.globalAlpha = 0.35; x.fillStyle = '#5a0c22';
    for (let k = 0; k < 9; k++) { let i = cx + (hash(k, 9) - 0.5) * gw * 0.6, j = gh * 0.35; for (let s = 0; s < 40; s++) { i += (hash(k, s, 7) - 0.5) * 2.2; j += 0.9; if (inside(Math.round(i), Math.round(j))) x.fillRect(Math.round(i) * B, Math.round(j) * B, B, B); } }
    x.globalAlpha = 1;
    // окрашенные копии для глитча
    const tint = (col) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const tx = t.getContext('2d'); tx.drawImage(c, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = col; tx.fillRect(0, 0, t.width, t.height); return t; };
    // нижняя граница тела для каждой колонки
    return { canvas: c, red: tint('rgba(255,30,60,0.75)'), cyan: tint('rgba(40,220,255,0.6)'), w: c.width, h: c.height };
  }

  // Лицо для скримера
  function drawScareFace(ctx, W, H, t, k) {
    ctx.save();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const s = 1 + k * 0.35, jx = (Math.random() - 0.5) * 14, jy = (Math.random() - 0.5) * 14;
    ctx.translate(W / 2 + jx, H * 0.48 + jy); ctx.scale(s, s);
    const B = 6;
    // голова
    for (let j = -32; j < 34; j++) for (let i = -26; i < 27; i++) {
      const d = (i * i) / (26 * 26) + (j * j) / (33 * 33);
      if (d > 1 - hash(i, j, 5) * 0.08) continue;
      const n = hash(i, j, 2);
      ctx.fillStyle = n < 0.7 ? '#0e0912' : n < 0.95 ? '#1a1022' : '#3a0b16';
      ctx.fillRect(i * B, j * B, B, B);
    }
    // глаза
    const eye = (ex, ey, r) => {
      ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.ellipse(ex, ey, r * 1.25, r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c3001a'; ctx.beginPath(); ctx.arc(ex + (Math.random() - 0.5) * 3, ey, r * 0.32, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.13, 0, 7); ctx.fill();
    };
    eye(-58, -40, 30); eye(58, -40, 30); eye(0, -100, 16);
    [[-110, -10, 9], [110, -10, 9], [-95, 60, 7], [95, 60, 7], [-40, -120, 7], [40, -120, 7]].forEach(e => eye(...e));
    // рот
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 70, 95, 48 + Math.sin(t * 40) * 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * 14 - 7, 30 + Math.abs(i) * 2); ctx.lineTo(i * 14 + 7, 30 + Math.abs(i) * 2); ctx.lineTo(i * 14, 58); ctx.fill(); }
    for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 15 - 7, 112 - Math.abs(i) * 2); ctx.lineTo(i * 15 + 7, 112 - Math.abs(i) * 2); ctx.lineTo(i * 15, 86); ctx.fill(); }
    ctx.restore();
    // «15» и глитч-полосы
    ctx.save();
    ctx.font = 'bold 54px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff1030';
    ctx.shadowColor = '#ff0020'; ctx.shadowBlur = 30; ctx.fillText('15', W / 2 + (Math.random() - 0.5) * 10, H * 0.86);
    ctx.restore();
    for (let i = 0; i < 7; i++) { const y = Math.random() * H, hh = 4 + Math.random() * 18; ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,0,40,0.35)' : 'rgba(255,255,255,0.18)'; ctx.fillRect(0, y, W, hh); }
  }

  return { PAL, drawHero, drawDanchik, drawAvatar, drawHeart, drawChibi, drawPixelHero, makeBoss, drawScareFace, hash };
})();
