// Ларёк Глори!: слева примерочная (персонаж в полный рост, разворот), справа одежда.
// Рисуется в виртуальном холсте 1600×900 по центру рамки. SHOP.hooks задаёт платформа.
window.SHOP = (() => {
  const TAU = Math.PI * 2, OUT = '#1a1020', PS = '"Press Start 2P", monospace', RB = 'Rubik, sans-serif';
  const RAR = {
    common: { col: '#9aa3b5', name: 'ОБЫЧНАЯ' },
    rare: { col: '#4aa3ff', name: 'РЕДКАЯ' },
    epic: { col: '#b04bff', name: 'ЭПИЧЕСКАЯ' },
    legend: { col: '#ffb13d', name: 'ЛЕГЕНДАРНАЯ', grad: ['#ffd34d', '#e3262f'] },
    event: { col: '#2fbf7a', name: 'СОБЫТИЕ' },
    locked: { col: '#c4243a', name: 'ОСОБАЯ' },
  };
  const SLOTS = [['head', 'голова'], ['body', 'тело'], ['back', 'спина'], ['fx', 'эффект']];
  const TABS = [['all', 'ВСЁ'], ['head', 'ГОЛОВА'], ['body', 'ТЕЛО'], ['back', 'СПИНА'], ['fx', 'ЭФФЕКТЫ']];
  const hooks = { profile: () => null, buy: async () => false, equip: async () => {}, close: () => {}, sfx: () => {} };
  const st = { open: false, tab: 'all', selected: null, view: 'front', preview: {}, confirm: 0, confirmId: null, msg: '', busy: false };
  let c, R = [], k = 0.4, offX = 0, offY = 0, T = 0;
  const parts = [];

  const name = () => { const p = hooks.profile(); return p ? p.nick : 'друг'; };
  const owned = id => { const p = hooks.profile(); return !!(p && p.owned && p.owned[id]); };
  const outfit = () => { const p = hooks.profile(); return (p && p.outfit) || {}; };
  const worn = id => Object.values(outfit()).includes(id);
  function say(text) { st.msg = text; }

  // ---------- рисование ----------
  function rrect(x, y, w, h, r, fill, stroke, lw = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
  function text(s, x, y, font, col, align = 'center') { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function fitFont(s, maxW, size, weight, min) { let f = size; c.font = `${weight} ${f}px ${RB}`; while (c.measureText(s).width > maxW && f > min) { f--; c.font = `${weight} ${f}px ${RB}`; } return c.font; }
  function rarFill(r, x0, y0, x1, y1) { if (!r.grad) return r.col; const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, r.grad[0]); g.addColorStop(1, r.grad[1]); return g; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function coinNum(x, y, n, size, align = 'left') {
    const str = fmt(n); c.font = `${size}px ${PS}`; const w = c.measureText(str).width, r = size * 0.62;
    const left = align === 'center' ? x - (w + r * 2 + 8) / 2 : align === 'right' ? x - (w + r * 2 + 8) : x;
    if (window.CHARS) CHARS.coin(c, 1, left + r, y, r, 0);
    text(str, left + r * 2 + 8, y + 1, `${size}px ${PS}`, '#ffd85a', 'left');
  }
  const hit = (x, y, w, h, fn) => R.push({ x, y, w, h, fn });
  function wrap(s, maxW) { const out = []; let cur = ''; s.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }

  function bg(vx, vw) {
    const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#2a1d1a'); g.addColorStop(1, '#170f10'); c.fillStyle = g; c.fillRect(vx, -50, vw, 1000);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3; for (let x = Math.floor(vx / 64) * 64; x < vx + vw; x += 64) { c.beginPath(); c.moveTo(x, -50); c.lineTo(x, 950); c.stroke(); }
    const cols = ['#ffd34d', '#ff6a8a', '#7fd6ff', '#9be08a'];
    c.strokeStyle = '#3a2a24'; c.lineWidth = 2.5; c.beginPath(); for (let x = vx; x <= vx + vw; x += 10) { const y = 14 + Math.sin(x / 140) * 6; x === vx ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    for (let x = Math.floor(vx / 70) * 70 + 30, i = 0; x < vx + vw; x += 70, i++) { const y = 22 + Math.sin(x / 140) * 6, on = 0.55 + 0.45 * Math.sin(T * 3 + i); c.save(); c.globalAlpha = on; c.shadowColor = cols[i % 4]; c.shadowBlur = 12; c.fillStyle = cols[i % 4]; c.beginPath(); c.ellipse(x, y, 5, 7, 0, 0, TAU); c.fill(); c.restore(); }
  }
  function header() {
    rrect(36, 30, 236, 64, 16, '#2a1d3a', OUT, 3);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(62, 62); c.lineTo(78, 50); c.lineTo(78, 74); c.closePath(); c.fill();
    text('В ГОРОД', 172, 63, `16px ${PS}`, '#fff');
    hit(36, 30, 236, 64, close);
    if (window.CHARS) CHARS.coin(c, 1, 800 - 118, 62, 22, 0);
    text('ЛАРЁК', 800 + 18, 64, `34px ${PS}`, '#ffd34d');
    const p = hooks.profile();
    rrect(1600 - 384, 30, 264, 64, 32, '#1a1020', '#ffd34d', 3);
    if (p && p.admin) { if (window.CHARS) CHARS.coin(c, 1, 1600 - 364 + 14, 62, 14, 0); text('∞', 1600 - 364 + 48, 64, `700 34px ${RB}`, '#ffd85a', 'left'); }
    else coinNum(1600 - 364, 62, p ? p.coins || 0 : 0, 22, 'left');
  }
  function effOutfit() { const o = { ...outfit() }; for (const s in st.preview) o[s] = st.preview[s]; return o; }
  function fitting() {
    const L = 36, Tp = 108, w = 540, h = 762, p = hooks.profile();
    rrect(L, Tp, w, h, 26, '#231833', OUT, 4);
    c.save(); c.beginPath(); c.roundRect(L, Tp, w, h, 26); c.clip();
    const sp = c.createRadialGradient(L + w / 2, Tp + 120, 20, L + w / 2, Tp + 380, 420); sp.addColorStop(0, 'rgba(255,226,160,0.28)'); sp.addColorStop(1, 'rgba(255,226,160,0)');
    c.fillStyle = sp; c.fillRect(L, Tp, w, h);
    [[L, 1], [L + w, -1]].forEach(([x0, s]) => { for (let q = 0; q < 4; q++) { const x = x0 + s * (q * 14); c.fillStyle = q % 2 ? '#8a1424' : '#a81b2e'; c.beginPath(); c.moveTo(x, Tp); c.quadraticCurveTo(x + s * 22, Tp + h * 0.5, x + s * (6 + q * 4), Tp + h); c.lineTo(x + s * 16, Tp + h); c.quadraticCurveTo(x + s * 36, Tp + h * 0.5, x + s * 14, Tp); c.closePath(); c.fill(); } });
    c.fillStyle = '#c9a36a'; c.fillRect(L, Tp + 6, w, 8);
    const px = L + w / 2, py = Tp + 600;
    c.fillStyle = '#5a3e2c'; c.beginPath(); c.ellipse(px, py + 14, 170, 34, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(px, py, 170, 34, 0, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#3a2a4a'; c.beginPath(); c.ellipse(px, py - 2, 156, 27, 0, 0, TAU); c.fill();
    c.restore();
    if (p && window.CHARS) { const o = effOutfit(); CHARS.draw(c, p.base, px, py + 2, 440, { t: T, hair: p.hair, skin: p.skin, eyes: p.eyes, view: st.view, body: o.body, head: o.head, back: o.back, fx: o.fx }); }
    c.font = `700 24px ${RB}`; const nw = c.measureText(name()).width + 36;
    rrect(px - nw / 2, Tp + 28, nw, 42, 21, 'rgba(16,10,22,0.8)', '#ffd34d', 2.5); text(name(), px, Tp + 50, `700 24px ${RB}`, '#fff');
    const rx = L + w - 92, ry = Tp + 22;
    rrect(rx, ry, 66, 66, 33, '#2a1d3a', OUT, 3);
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(rx + 33, ry + 33, 15, -0.4, Math.PI * 1.45); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(rx + 50, ry + 18); c.lineTo(rx + 53, ry + 35); c.lineTo(rx + 38, ry + 28); c.closePath(); c.fill();
    hit(rx - 6, ry - 6, 78, 78, () => { st.view = st.view === 'front' ? 'back' : 'front'; hooks.sfx('whoosh'); });
    text(st.view === 'back' ? 'СПИНА' : 'ПЕРЕД', rx + 33, ry + 86, `10px ${PS}`, '#d8cfe8');
    if (Object.keys(st.preview).length) { rrect(L + 24, Tp + 24, 168, 40, 20, '#2fbf7a', OUT, 2.5); text('ПРИМЕРКА', L + 108, Tp + 45, `13px ${PS}`, '#06311c'); }
    const sy = Tp + h - 120, o = effOutfit();
    SLOTS.forEach(([slot, label], i) => {
      const sx = L + 34 + i * 122, id = o[slot], pv = !!st.preview[slot];
      rrect(sx, sy, 104, 84, 14, id ? '#33264a' : 'rgba(255,255,255,0.04)', pv ? '#2fbf7a' : 'rgba(255,255,255,0.25)', pv ? 4 : 2);
      if (!id) { c.setLineDash([5, 5]); rrect(sx + 9, sy + 9, 86, 66, 10, null, 'rgba(255,255,255,0.18)', 2); c.setLineDash([]); text('+', sx + 52, sy + 44, `22px ${PS}`, 'rgba(255,255,255,0.3)'); }
      else if (window.ITEMS) ITEMS.icon(c, id, sx + 52, sy + 40, 60, {});
      text(label, sx + 52, sy + 102, `500 18px ${RB}`, '#b9aed0');
      hit(sx, sy, 104, 84, () => slotTap(slot));
    });
  }
  function tabs() {
    let x = 616;
    TABS.forEach(([id, label]) => {
      c.font = `14px ${PS}`; const w = c.measureText(label).width + 40, on = st.tab === id;
      rrect(x, 108, w, 56, 28, on ? '#ffd34d' : '#2a1d3a', OUT, 3);
      text(label, x + w / 2, 137, `14px ${PS}`, on ? '#3a1c10' : '#d8cfe8');
      hit(x, 108, w, 56, () => { st.tab = id; hooks.sfx('click'); });
      x += w + 10;
    });
    const gx = 1522, gy = 136;
    c.save(); c.beginPath(); c.arc(gx, gy, 38, 0, TAU); c.fillStyle = '#4a3420'; c.fill(); c.clip();
    if (window.CHARS) CHARS.draw(c, 'glori', gx, gy + 78, 118, { t: T });
    c.restore(); c.beginPath(); c.arc(gx, gy, 38, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#ffd34d'; c.stroke();
    const msg = st.msg || `Привет, ${name()}! Примерка бесплатная.`;
    c.font = `700 17px ${RB}`;
    const lines = wrap(msg, 250), bw = Math.max(...lines.map(l => c.measureText(l).width)) + 26, bh = lines.length * 21 + 14;
    const bx = gx - 48 - bw, by = gy - bh / 2;
    rrect(bx, by, bw, bh, 14, '#fff8e8', OUT, 3);
    c.fillStyle = '#fff8e8'; c.beginPath(); c.moveTo(bx + bw - 2, gy - 8); c.lineTo(bx + bw + 12, gy); c.lineTo(bx + bw - 2, gy + 8); c.fill();
    lines.forEach((l, i) => text(l, bx + 13, by + 7 + 10.5 + i * 21, `700 17px ${RB}`, '#3a1c10', 'left'));
  }
  function lock(x, y) { c.lineWidth = 3; c.strokeStyle = '#c9c9cf'; c.beginPath(); c.arc(x, y - 4, 5, Math.PI, 0); c.stroke(); rrect(x - 7.5, y - 4, 15, 12, 3, '#ffd34d', OUT, 1.5); }
  function card(x, y, w, h, it) {
    const Rr = RAR[it.rarity], sel = st.selected === it.id, av = ITEMS.available(it), have = owned(it.id), on = worn(it.id);
    if (sel) { c.save(); c.shadowColor = '#ffd34d'; c.shadowBlur = 22; rrect(x, y, w, h, 18, '#2c2140'); c.restore(); }
    rrect(x, y, w, h, 18, '#211830');
    const tg = c.createLinearGradient(0, y, 0, y + h * 0.7); tg.addColorStop(0, Rr.col + '44'); tg.addColorStop(1, Rr.col + '00');
    c.fillStyle = tg; c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill();
    c.beginPath(); c.roundRect(x, y, w, h, 18); c.lineWidth = sel ? 5 : 3; c.strokeStyle = rarFill(Rr, x, y, x + w, y + h); c.stroke();
    ITEMS.icon(c, it.id, x + w / 2, y + 66, it.slot === 'body' || it.slot === 'back' ? 88 : 96, {});
    text(it.short || it.name, x + w / 2, y + 128, fitFont(it.short || it.name, w - 16, 21, 700, 15), '#fff');
    const by = y + 154;
    if (on) { rrect(x + w / 2 - 58, by - 15, 116, 30, 15, '#2fbf7a'); text('НАДЕТО', x + w / 2, by + 1, `12px ${PS}`, '#06311c'); }
    else if (have) { rrect(x + w / 2 - 64, by - 15, 128, 30, 15, '#4a3d5e'); text('КУПЛЕНО', x + w / 2, by + 1, `12px ${PS}`, '#e6def5'); }
    else if (!av.ok) { lock(x + 22, by); text(av.why, x + w / 2 + 10, by + 1, fitFont(av.why, w - 50, 15, 700, 11), '#ff8a9a'); }
    else if (!it.price) text('БЕСПЛАТНО', x + w / 2, by + 1, `12px ${PS}`, '#9be08a');
    else coinNum(x + w / 2, by, it.price, 15, 'center');
    if (it.rarity === 'legend') { rrect(x + 10, y + 10, 66, 26, 13, '#e3262f'); text('ТОП', x + 43, y + 24, `11px ${PS}`, '#fff'); }
    if (it.rarity === 'event') { rrect(x + 10, y + 10, 98, 26, 13, '#2fbf7a'); text('СОБЫТИЕ', x + 59, y + 24, `9px ${PS}`, '#06311c'); }
    hit(x, y, w, h, () => select(it));
  }
  function detail() {
    const it = st.selected && ITEMS.BY[st.selected], L = 616, Tp = 748, w = 944, h = 122;
    if (!it) { rrect(L, Tp, w, h, 20, '#1c1428', 'rgba(255,255,255,0.15)', 2); text('Выбери вещь — она сразу появится на тебе', L + w / 2, Tp + h / 2, `700 22px ${RB}`, '#b9aed0'); return; }
    const Rr = RAR[it.rarity], p = hooks.profile(), coins = p ? (p.admin ? 1e12 : p.coins || 0) : 0, av = ITEMS.available(it), have = owned(it.id), on = worn(it.id);
    rrect(L, Tp, w, h, 20, '#1c1428');
    c.beginPath(); c.roundRect(L, Tp, w, h, 20); c.lineWidth = 3.5; c.strokeStyle = rarFill(Rr, L, Tp, L + w, Tp + h); c.stroke();
    [['front', 'перед'], ['back', 'спина']].forEach(([side, lab], i) => {
      const bx = L + 18 + i * 96, sel = st.view === side;
      rrect(bx, Tp + 14, 86, 76, 12, sel ? '#33264a' : 'rgba(255,255,255,0.04)', sel ? '#ffd34d' : 'rgba(255,255,255,0.2)', sel ? 3 : 2);
      ITEMS.icon(c, it.id, bx + 43, Tp + 50, 58, { side });
      text(lab, bx + 43, Tp + 106, `500 16px ${RB}`, sel ? '#ffd34d' : '#b9aed0');
      hit(bx, Tp + 10, 86, 104, () => { st.view = side; hooks.sfx('whoosh'); });
    });
    const tx = L + 222;
    c.font = `11px ${PS}`; const rw = c.measureText(Rr.name).width + 26;
    c.beginPath(); c.roundRect(tx, Tp + 16, rw, 28, 14); c.fillStyle = rarFill(Rr, tx, 0, tx + rw, 0); c.fill();
    text(Rr.name, tx + rw / 2, Tp + 31, `11px ${PS}`, '#2a0c10');
    text(it.name, tx, Tp + 70, fitFont(it.name, 420, 30, 900, 20), '#fff', 'left');
    const short = !have && av.ok && it.price > coins;
    const need = short ? `Не хватает ${fmt(it.price - coins)} DanCoin` : it.desc;
    text(need, tx, Tp + 102, fitFont(need, 420, 18, 500, 13), short ? '#ff8a9a' : '#b9aed0', 'left');
    if (!have && av.ok && it.price) coinNum(L + w - 24, Tp + 32, it.price, 20, 'right');
    let label = '', kind = 'off', fn = null;
    if (have) {
      if (on && it.slot === 'body') label = 'НАДЕТО';
      else if (on) { label = 'СНЯТЬ'; kind = 'plain'; fn = () => doEquip(it.slot, null); }
      else { label = 'НАДЕТЬ'; kind = 'green'; fn = () => doEquip(it.slot, it.id); }
    } else if (!av.ok) label = 'НЕДОСТУПНО';
    else if (!it.price) { label = 'ВЗЯТЬ'; kind = 'green'; fn = () => doBuy(it); }
    else if (coins < it.price) label = 'МАЛО МОНЕТ';
    else if (st.confirm && T - st.confirm < 3 && st.confirmId === it.id) { label = 'ТОЧНО?'; kind = 'red'; fn = () => doBuy(it); }
    else { label = 'КУПИТЬ'; kind = 'gold'; fn = () => { if (it.price >= 1000) { st.confirm = T; st.confirmId = it.id; say('Точно берёшь? Это дорогая вещь.'); hooks.sfx('warn'); } else doBuy(it); }; }
    const bx = L + w - 254, by = Tp + 52, bw = 230, bh = 58;
    const cols = { gold: ['#ffd34d', '#ff9f3d', '#3a1c10'], green: ['#5fe3a1', '#2fbf7a', '#06311c'], red: ['#ff6a7a', '#c4243a', '#fff'], plain: ['#4a3d5e', '#33264a', '#fff'], off: ['#3a3048', '#2a2236', '#8a80a0'] }[kind];
    const g = c.createLinearGradient(bx, by, bx, by + bh); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    c.save(); if (kind === 'gold') { c.shadowColor = 'rgba(255,190,80,0.6)'; c.shadowBlur = 16 + 6 * Math.sin(T * 4); }
    c.beginPath(); c.roundRect(bx, by, bw, bh, 16); c.fillStyle = g; c.fill(); c.restore();
    c.beginPath(); c.roundRect(bx, by, bw, bh, 16); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
    text(label, bx + bw / 2, by + bh / 2 + 1, `16px ${PS}`, cols[2]);
    if (fn && !st.busy) hit(bx, by, bw, bh, fn);
  }
  function confetti() {
    const cols = ['#ffd34d', '#ff6a8a', '#7fd6ff', '#9be08a', '#b04bff'];
    for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, v = 200 + Math.random() * 380; parts.push({ x: 306, y: 420, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, life: 1.6, r: 6 + Math.random() * 6, col: cols[i % 5], rot: Math.random() * 6 }); }
  }

  // ---------- действия ----------
  function select(it) {
    hooks.sfx('blip'); st.selected = it.id; st.confirm = 0;
    if (worn(it.id)) delete st.preview[it.slot]; else { st.preview[it.slot] = it.id; if (!owned(it.id) && hooks.tried) hooks.tried(it.id); }
    const av = ITEMS.available(it);
    if (!av.ok) say(it.rarity === 'locked' ? 'Это не продаётся. Только для самых смелых!' : 'Появится к празднику. Примерь пока!');
    else if (owned(it.id)) say(worn(it.id) ? 'Уже на тебе. Хорошо сидит!' : 'Твоя вещь. Надеть?');
    else if (!it.price) say('Это бесплатно. Бери!');
    else say(`${it.short || it.name} — ${fmt(it.price)} DanCoin. Примерь!`);
  }
  function slotTap(slot) {
    hooks.sfx('click');
    if (st.preview[slot]) { delete st.preview[slot]; return; }
    const id = outfit()[slot]; if (!id) return;
    if (slot === 'body') { say('Без футболки нельзя, это же ларёк!'); return; }
    doEquip(slot, null);
  }
  async function doBuy(it) {
    if (st.busy) return; st.busy = true; st.confirm = 0;
    let ok = false; try { ok = await hooks.buy(it); } catch (e) { ok = false; }
    st.busy = false;
    if (ok === true) { delete st.preview[it.slot]; hooks.sfx('win'); confetti(); say(it.rarity === 'legend' ? `Легенда! Теперь ты в мерче автора, ${name()}!` : 'Отличный выбор! Носи на здоровье.'); }
    else if (ok === 'coins') { hooks.sfx('hit'); say('Не хватает монет. Сходи в башню, там платят!'); }
    else { hooks.sfx('hit'); say('Что-то пошло не так. Попробуй ещё раз.'); }
  }
  async function doEquip(slot, id) {
    if (st.busy) return; st.busy = true;
    try { await hooks.equip(slot, id); } catch (e) {}
    st.busy = false; delete st.preview[slot]; hooks.sfx('click');
    say(id ? 'Тебе идёт!' : 'Снято.');
  }
  function close() { hooks.sfx('click'); st.open = false; st.preview = {}; st.selected = null; st.view = 'front'; st.msg = ''; parts.length = 0; hooks.close(); }

  // ---------- публичное ----------
  function open() { st.open = true; st.tab = 'all'; st.selected = null; st.preview = {}; st.view = 'front'; st.msg = ''; }
  function draw(ctx, LW, LH, t, dt = 0.016) {
    c = ctx; T = t; R = [];
    k = Math.min(LW / 1600, LH / 900); offX = (LW - 1600 * k) / 2; offY = (LH - 900 * k) / 2;
    c.save(); c.translate(offX, offY); c.scale(k, k);
    bg(-offX / k, LW / k);
    header(); fitting(); tabs();
    const items = ITEMS.LIST.filter(it => st.tab === 'all' || it.slot === st.tab);
    const cols = items.length > 15 ? 6 : 5, gap = cols === 6 ? 10 : 12, gx = 616, gy = 182, cw = (944 - (cols - 1) * gap) / cols, ch = 176;
    items.slice(0, cols * 3).forEach((it, i) => card(gx + (i % cols) * (cw + gap), gy + Math.floor(i / cols) * (ch + gap), cw, ch, it));
    detail();
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 600 * dt; q.rot += dt * 8; c.save(); c.globalAlpha = Math.min(1, q.life); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); c.restore(); }
    c.restore();
  }
  function pointer(lx, ly) {
    const vx = (lx - offX) / k, vy = (ly - offY) / k;
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; if (vx >= r.x && vx <= r.x + r.w && vy >= r.y && vy <= r.y + r.h) { r.fn(); return true; } }
    return false;
  }
  const vToL = (vx, vy) => ({ x: offX + vx * k, y: offY + vy * k });
  return { hooks, open, close, draw, pointer, vToL, get isOpen() { return st.open; }, st, RAR };
})();
