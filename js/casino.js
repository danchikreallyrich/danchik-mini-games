// «Всё или ничего» у #орешек (кости 50 на 50) и колесо удачи Пери (раз в день).
// Обе сцены рисуются в виртуальном холсте 1600×900 по центру рамки, как ларёк.
// CASINO.hooks задаёт платформа: профиль, списать/добавить монеты, звуки, задания, выход в город.
window.CASINO = (() => {
  const TAU = Math.PI * 2, OUT = '#1a1020', PS = '"Press Start 2P", monospace', RB = 'Rubik, sans-serif';
  const hooks = { profile: () => null, spend: async () => null, add: async () => 0, sfx: () => {}, track: () => {}, close: () => {}, event: () => {}, daily: () => null, markWheel: () => {}, msToNextDay: () => 0 };
  let c, R = [], k = 0.4, offX = 0, offY = 0, T = 0, scene = null;
  const parts = [];
  const name = () => { const p = hooks.profile(); return p ? (p.admin ? 'Данчик' : p.nick) : 'друг'; };
  const coins = () => { const p = hooks.profile(); return p ? (p.admin ? Infinity : p.coins || 0) : 0; };
  const rnd = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const fmtN = n => n === Infinity ? '∞' : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fill = s => s.replace(/\{name\}/g, name());

  // ---------- общие рисовалки ----------
  function rrect(x, y, w, h, r, f, s, lw = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.lineWidth = lw; c.strokeStyle = s; c.stroke(); } }
  function text(s, x, y, font, col, align = 'center') { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function wrap(s, maxW) { const out = []; let cur = ''; s.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  const hit = (x, y, w, h, fn) => R.push({ x, y, w, h, fn });
  function button(x, y, w, h, label, kind, fn, size = 18) {
    const cols = { gold: ['#ffd34d', '#ff9f3d', '#3a1c10'], green: ['#5fe3a1', '#2fbf7a', '#06311c'], red: ['#ff6a7a', '#c4243a', '#fff'], plain: ['#4a3d5e', '#33264a', '#fff'], off: ['#3a3048', '#2a2236', '#8a80a0'] }[kind];
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    c.save(); if (kind === 'gold') { c.shadowColor = 'rgba(255,190,80,0.6)'; c.shadowBlur = 18 + 8 * Math.sin(T * 4); }
    c.beginPath(); c.roundRect(x, y, w, h, 18); c.fillStyle = g; c.fill(); c.restore();
    c.beginPath(); c.roundRect(x, y + h - 8, w, 8, [0, 0, 18, 18]); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fill();
    rrect(x, y, w, h, 18, null, OUT, 3.5);
    text(label, x + w / 2, y + h / 2 + 1, `${size}px ${PS}`, cols[2]);
    if (fn) hit(x, y, w, h, fn);
  }
  function backBtn() {
    rrect(36, 30, 236, 64, 16, '#2a1d3a', OUT, 3);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(62, 62); c.lineTo(78, 50); c.lineTo(78, 74); c.closePath(); c.fill();
    text('В ГОРОД', 172, 63, `16px ${PS}`, '#fff');
    hit(36, 30, 236, 64, close);
  }
  function coinPill(shown) {
    rrect(1600 - 384, 30, 264, 64, 32, '#1a1020', '#ffd34d', 3);
    if (window.CHARS) CHARS.coin(c, 1, 1600 - 364 + 14, 62, 14, 0);
    text(fmtN(shown), 1600 - 364 + 40, 64, shown === Infinity ? `700 34px ${RB}` : `22px ${PS}`, '#ffd85a', 'left');
  }
  function bubble(x, y, s, w = 330, tailX = null) {
    c.font = `700 22px ${RB}`; const lines = wrap(s, w), bw = Math.max(...lines.map(l => c.measureText(l).width)) + 34, bh = lines.length * 28 + 22;
    const bx = x - bw / 2, by = y - bh;
    rrect(bx, by, bw, bh, 18, '#fff8e8', OUT, 3);
    const tx = tailX ?? x; c.fillStyle = '#fff8e8'; c.beginPath(); c.moveTo(tx - 12, by + bh - 2); c.lineTo(tx + 4, by + bh + 20); c.lineTo(tx + 14, by + bh - 2); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(tx - 12, by + bh); c.lineTo(tx + 4, by + bh + 20); c.lineTo(tx + 14, by + bh); c.stroke();
    lines.forEach((l, i) => text(l, bx + 17, by + 11 + 14 + i * 28, `700 22px ${RB}`, '#3a1c10', 'left'));
  }
  function player(x, y, size) {
    const p = hooks.profile(); if (!p || !window.CHARS) return;
    const o = p.outfit || {};
    CHARS.draw(c, p.admin ? 'danchik' : p.base, x, y, size, { t: T, hair: p.hair, skin: p.skin, eyes: p.eyes, body: o.body, head: o.head, back: o.back, fx: o.fx });
  }
  function confetti(x, y, n = 70) {
    const cols = ['#ffd34d', '#ff6a8a', '#7fd6ff', '#9be08a', '#b04bff'];
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = 200 + rnd() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, life: 1.6, r: 6 + rnd() * 6, col: cols[i % 5], rot: rnd() * 6 }); }
  }
  function coinRain(x, y, n = 24) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4, v = 260 + rnd() * 320; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4, r: 14, coin: true, rot: rnd() * 6 }); } }
  function drawParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 700 * dt; q.rot += dt * 8;
      if (q.coin && window.CHARS) { c.save(); c.globalAlpha = Math.min(1, q.life * 2); CHARS.coin(c, 1, q.x, q.y, q.r, q.rot); c.restore(); continue; }
      c.save(); c.globalAlpha = Math.min(1, q.life); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); c.restore();
    }
  }
  function die(x, y, s, val, rot = 0, glow = null) {
    c.save(); c.translate(x, y); c.rotate(rot);
    if (glow) { c.shadowColor = glow; c.shadowBlur = 30; }
    c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.2); c.fillStyle = '#f6f3fa'; c.fill(); c.shadowBlur = 0;
    c.beginPath(); c.roundRect(-s / 2, s * 0.3, s, s * 0.2, [0, 0, s * 0.2, s * 0.2]); c.fillStyle = 'rgba(80,60,110,0.18)'; c.fill();
    c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.2); c.lineWidth = s * 0.05; c.strokeStyle = OUT; c.stroke();
    const p = s * 0.26, P = { 1: [[0, 0]], 2: [[-p, -p], [p, p]], 3: [[-p, -p], [0, 0], [p, p]], 4: [[-p, -p], [p, -p], [-p, p], [p, p]], 5: [[-p, -p], [p, -p], [0, 0], [-p, p], [p, p]], 6: [[-p, -p], [p, -p], [-p, 0], [p, 0], [-p, p], [p, p]] }[val] || [];
    c.fillStyle = val === 1 ? '#d8283a' : '#2a1830'; P.forEach(([a, b]) => { c.beginPath(); c.arc(a, b, s * (val === 1 ? 0.13 : 0.09), 0, TAU); c.fill(); });
    c.restore();
  }
  function chip(x, y, r, col, label, on) {
    c.save(); c.translate(x, y - (on ? 10 : 0));
    if (on) { c.shadowColor = '#ffd34d'; c.shadowBlur = 26; }
    c.beginPath(); c.arc(0, 6, r, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fill(); c.shadowBlur = 0;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 4; c.strokeStyle = on ? '#ffd34d' : OUT; c.stroke();
    c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); c.fillRect(-r * 0.09, -r * 0.98, r * 0.18, r * 0.24); c.restore(); }
    c.beginPath(); c.arc(0, 0, r * 0.66, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill(); c.lineWidth = 2.5; c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.stroke(); c.setLineDash([]);
    text(label, 0, 1, `${label.length > 3 ? 13 : 17}px ${PS}`, '#fff');
    c.restore();
  }

  // ================= «Всё или ничего» =================
  const BETS = [10, 50, 100, 500], MAX_BET = 1000, MIN_BET = 10;
  const OR = {
    idle: ['Ставки сделаны? Кости уже греются.', 'Всё или ничего, {name}. Третьего не дано.', 'Пятьдесят на пятьдесят. Честно-честно.', 'У кого кубик больше — тот и забирает.', 'Я сегодня в ударе. Проверим?'],
    win: ['Повезло… в этот раз.', 'Ладно-ладно, забирай. Но я отыграюсь!', 'Ого! Кости тебя любят, {name}.', 'Не привыкай к победам.', 'Тц. Забирай свои монетки.'],
    lose: ['Хи-хи. Монетки мои!', 'Всё или ничего — сегодня ничего.', 'Спасибо за щедрость, {name}!', 'Не повезло. Повезёт в следующий раз. Наверное.', 'Мои кости меня не подводят.'],
    tie: ['Ничья! Кидаем ещё раз.', 'Одинаково?! Перебрасываем!'],
    allin: ['ВА-БАНК?! Вот это я понимаю!', 'Всё на кон? Смело, {name}!'],
    broke: ['Без монет не играю. В башне платят — сходи туда.', 'Пусто в кармане? Загляни к Пери, она добрая.'],
    short: ['На такую ставку не хватает монет.'],
  };
  const bm = { open: false, bet: 50, allin: false, phase: 'idle', t: 0, pd: 6, od: 6, tie: false, res: null, msg: '', busy: false, shown: 0, streak: 0, rollT: 0, faces: [1, 1] };
  function bmSay(kind) { bm.msg = fill(pick(OR[kind])); }
  function betValue() { return bm.allin ? Math.min(coins(), MAX_BET) : bm.bet; }
  async function bmRoll() {
    if (bm.busy || bm.phase === 'roll') return;
    const have = coins(), bet = betValue();
    if (have < MIN_BET) { bmSay('broke'); hooks.sfx('hit'); return; }
    if (bet < MIN_BET || bet > have) { bmSay('short'); hooks.sfx('hit'); return; }
    bm.busy = true; hooks.sfx('click');
    const left = await hooks.spend(bet).catch(() => null);
    if (left === null) { bm.busy = false; bmSay('short'); hooks.sfx('hit'); return; }
    // исход решается сразу и сразу записывается — закрыть вкладку на проигрыше не поможет
    const win = rnd() < 0.5;
    let o = 1 + Math.floor(rnd() * 5), p = o + 1 + Math.floor(rnd() * (6 - o));
    if (!win) { const t = p; p = o; o = t; }
    if (win) await hooks.add(bet * 2).catch(() => {});
    bm.res = { win, bet, allin: bm.allin, p, o };
    bm.tie = rnd() < 1 / 6;
    bm.phase = 'roll'; bm.t = 0; bm.rollT = 0; bm.msg = bm.allin ? fill(pick(OR.allin)) : '';
    hooks.sfx('dice');
  }
  function bmFinish() {
    const r = bm.res; bm.phase = 'result'; bm.t = 0; bm.busy = false;
    bm.pd = r.p; bm.od = r.o;
    if (r.win) { bm.streak++; bmSay('win'); hooks.sfx('win'); confetti(800, 560); coinRain(800, 640, 30); }
    else { bm.streak = 0; bmSay('lose'); hooks.sfx('lose'); }
    hooks.track('bm', { win: r.win, allin: r.allin });
    if (r.bet >= 500) hooks.event('bm', (r.win ? 'выиграл ' + r.bet * 2 : 'проиграл ' + r.bet) + ' у #орешек' + (r.allin ? ' (ва-банк)' : ''));
  }
  function drawBM(dt) {
    // комната
    const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#2a0f3a'); g.addColorStop(1, '#12061c'); c.fillStyle = g; c.fillRect(-offX / k, -50, 1600 + 2 * offX / k, 1000);
    for (let i = 0; i < 14; i++) { const x = 60 + i * 115, a = 0.5 + 0.5 * Math.sin(T * 2 + i); c.save(); c.globalAlpha = 0.25 + 0.35 * a; c.fillStyle = i % 2 ? '#ff5fa8' : '#b04bff'; c.shadowColor = c.fillStyle; c.shadowBlur = 16; c.beginPath(); c.arc(x, 112 + Math.sin(i) * 6, 5, 0, TAU); c.fill(); c.restore(); }
    // вывеска
    c.save(); c.shadowColor = '#ff5fa8'; c.shadowBlur = 24 + 6 * Math.sin(T * 5);
    text('ВСЁ ИЛИ НИЧЕГО', 800, 64, `34px ${PS}`, '#ffb3d6'); c.restore();
    backBtn(); coinPill(bm.shown);
    // #орешек за столом
    if (window.CHARS) CHARS.draw(c, 'oreshek', 1250, 700, 540, { t: T });
    player(330, 700, 480);
    // стол
    c.fillStyle = '#5a2e16'; c.beginPath(); c.roundRect(-offX / k - 20, 540, 1640 + 2 * offX / k, 400, 40); c.fill();
    const fg = c.createLinearGradient(0, 560, 0, 900); fg.addColorStop(0, '#1f8a55'); fg.addColorStop(1, '#0f5a35'); c.fillStyle = fg; c.beginPath(); c.roundRect(-offX / k, 562, 1600 + 2 * offX / k, 400, 34); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 3; c.setLineDash([10, 10]); c.beginPath(); c.roundRect(470, 585, 660, 150, 24); c.stroke(); c.setLineDash([]);
    // кости
    bm.t += dt;
    let pv = bm.pd, ov = bm.od, pr = 0, or = 0, py = 660, oy = 660;
    if (bm.phase === 'roll') {
      bm.rollT += dt; if (bm.rollT > 0.07) { bm.rollT = 0; bm.faces = [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)]; }
      pv = bm.faces[0]; ov = bm.faces[1]; pr = bm.t * 9; or = -bm.t * 8;
      py = 660 - Math.abs(Math.sin(bm.t * 7)) * 70 * Math.max(0, 1 - bm.t / 1.4); oy = 660 - Math.abs(Math.sin(bm.t * 7 + 1)) * 70 * Math.max(0, 1 - bm.t / 1.4);
      const tieAt = 1.25, end = bm.tie ? 2.7 : 1.35;
      if (bm.tie && bm.t > tieAt && bm.t < tieAt + 0.6) { pv = ov = bm.res.o === 6 ? 3 : Math.min(6, bm.res.o + 1); pr = or = 0; py = oy = 660; if (!bm.tieSaid) { bm.tieSaid = true; bm.msg = fill(pick(OR.tie)); hooks.sfx('warn'); } }
      else if (bm.tie && bm.t >= tieAt + 0.6 && !bm.reroll) { bm.reroll = true; hooks.sfx('dice'); }
      if (bm.t > end) { bm.tieSaid = false; bm.reroll = false; bmFinish(); pv = bm.pd; ov = bm.od; pr = or = 0; py = oy = 660; }
    }
    const res = bm.phase === 'result' ? bm.res : null;
    die(680, py, 120, pv, pr, res && res.win ? '#ffd34d' : null);
    die(920, oy, 120, ov, or, res && !res.win ? '#ff5fa8' : null);
    text('ТЫ', 680, 752, `14px ${PS}`, '#e6fff0'); text('#ОРЕШЕК', 920, 752, `14px ${PS}`, '#ffd6ea');
    text('VS', 800, 662, `22px ${PS}`, 'rgba(255,255,255,0.7)');
    if (res && bm.t < 3.5) {
      const a = Math.min(1, bm.t * 4), s = 1 + 0.15 * Math.max(0, 1 - bm.t * 3);
      c.save(); c.globalAlpha = a; c.translate(800, 500); c.scale(s, s);
      rrect(-230, -46, 460, 92, 24, res.win ? 'rgba(20,80,40,0.92)' : 'rgba(80,10,30,0.92)', res.win ? '#5fe3a1' : '#ff6a7a', 4);
      text(res.win ? `ПОБЕДА! +${fmtN(res.bet * 2)}` : `МИМО… −${fmtN(res.bet)}`, 0, 2, `26px ${PS}`, res.win ? '#c8ffd8' : '#ffd0da');
      c.restore();
    }
    if (coins() === Infinity) bm.shown = Infinity;
    else if (res && bm.t > 0.3) { bm.shown += (coins() - bm.shown) * Math.min(1, dt * 6); if (Math.abs(coins() - bm.shown) < 0.5) bm.shown = coins(); }
    else if (!res && bm.phase !== 'roll') bm.shown = coins();
    bubble(1010, 250, bm.msg || fill(OR.idle[0]), 300, 1120);
    // фишки
    const locked = bm.phase === 'roll' || bm.busy, have = coins();
    BETS.forEach((b, i) => {
      const x = 170 + i * 118, on = !bm.allin && bm.bet === b, col = ['#3f7fd0', '#c4243a', '#2f9e6e', '#1a1020'][i];
      chip(x, 830, 46, col, String(b), on);
      if (!locked) hit(x - 50, 780, 100, 100, () => { bm.bet = b; bm.allin = false; hooks.sfx('blip'); if (b > have) bmSay('short'); });
    });
    chip(170 + 4 * 118 + 26, 830, 52, '#b04bff', 'ВА-БАНК', bm.allin);
    if (!locked) hit(170 + 4 * 118 - 30, 776, 112, 108, () => { bm.allin = true; hooks.sfx('blip'); if (have < MIN_BET) bmSay('broke'); else bmSay('allin'); });
    const bet = betValue(), can = have >= MIN_BET && bet >= MIN_BET && bet <= have;
    text(`СТАВКА: ${fmtN(bet)}`, 1010, 800, `17px ${PS}`, '#fff8e8', 'left');
    text(`выигрыш ×2 · от ${MIN_BET} до ${MAX_BET}`, 1010, 840, `700 20px ${RB}`, 'rgba(255,255,255,0.75)', 'left');
    if (bm.streak >= 2) text(`СЕРИЯ ПОБЕД: ${bm.streak}`, 1010, 872, `12px ${PS}`, '#ffd34d', 'left');
    button(1310, 772, 250, 96, bm.phase === 'roll' ? '…' : 'БРОСИТЬ', locked || !can ? 'off' : 'gold', locked ? null : (can ? bmRoll : () => { bmSay(have < MIN_BET ? 'broke' : 'short'); hooks.sfx('hit'); }), 22);
    drawParts(dt);
  }

  // ================= колесо Пери =================
  const SEG = [
    { v: 10, w: 20, col: '#ffe9a8' }, { v: 50, w: 13, col: '#ffc2dc' }, { v: 20, w: 18, col: '#bfe6ff' }, { v: 100, w: 6, col: '#d7c4ff' },
    { v: 15, w: 18, col: '#ffe9a8' }, { v: 75, w: 8, col: '#ffc2dc' }, { v: 30, w: 16, col: '#bfe6ff' }, { v: 500, w: 1, col: '#ffd34d', jackpot: true },
  ];
  const PERI = {
    idle: ['Крути, {name}! Раз в день я дарю удачу.', 'Загадай желание и крути.', 'Колесо знает, что тебе нужно.'],
    small: ['Немножко удачи — тоже удача!', 'Каждая монетка на счету.', 'Завтра повезёт ещё больше. Обещаю.'],
    big: ['Вот это да! Небо тебе улыбается.', 'Ого! Сегодня твой день, {name}.'],
    jackpot: ['ДЖЕКПОТ! Я же говорила — я присмотрю за тобой.'],
    done: ['Ты уже крутил сегодня. Приходи завтра — я буду ждать.', 'На сегодня хватит удачи. До завтра, {name}!'],
  };
  const wh = { open: false, a: 0, from: 0, to: 0, t: 0, dur: 4.6, spinning: false, res: null, msg: '', lastSeg: -1, shown: 0 };
  const segA = TAU / SEG.length;
  const spunToday = () => { const d = hooks.daily(); return !!(d && d.wheel); };
  async function spin() {
    if (wh.spinning || spunToday()) return;
    const tot = SEG.reduce((s, x) => s + x.w, 0); let r = rnd() * tot, idx = 0;
    for (let i = 0; i < SEG.length; i++) { r -= SEG[i].w; if (r <= 0) { idx = i; break; } }
    wh.res = { idx, ...SEG[idx] };
    // отметка «сегодня крутил» и монеты — сразу, до анимации
    hooks.markWheel();
    hooks.add(SEG[idx].v).catch(() => {});
    const target = -Math.PI / 2 - (idx + 0.5) * segA + (rnd() - 0.5) * segA * 0.6;
    const base = wh.a - (wh.a % TAU);
    wh.from = wh.a; wh.to = base + TAU * 6 + ((target % TAU) + TAU) % TAU; wh.t = 0; wh.spinning = true; wh.msg = '';
    hooks.sfx('whoosh');
  }
  function drawWheel(dt) {
    const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#8fb8ff'); g.addColorStop(0.6, '#ffd6ec'); g.addColorStop(1, '#fff0c8'); c.fillStyle = g; c.fillRect(-offX / k, -50, 1600 + 2 * offX / k, 1000);
    // облака и искры
    [[170, 170, 1], [1470, 250, 1], [560, 850, 0.9], [1330, 840, 1.1], [90, 720, 0.9]].forEach(([x, y, s], i) => { const dx = Math.sin(T * 0.3 + i) * 20; c.fillStyle = 'rgba(255,255,255,0.75)'; [[0, 0, 60], [55, 10, 45], [-55, 12, 42], [20, -28, 40]].forEach(([a, b, r]) => { c.beginPath(); c.arc(x + dx + a * s, y + b * s, r * s, 0, TAU); c.fill(); }); });
    for (let i = 0; i < 18; i++) { const x = (i * 97 + T * 12) % 1600, y = 60 + (i * 53) % 760, a = 0.4 + 0.6 * Math.abs(Math.sin(T * 2 + i)); c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 7); c.quadraticCurveTo(x, y, x + 7, y); c.quadraticCurveTo(x, y, x, y + 7); c.quadraticCurveTo(x, y, x - 7, y); c.quadraticCurveTo(x, y, x, y - 7); c.fill(); c.restore(); }
    backBtn(); coinPill(wh.shown);
    c.lineWidth = 8; c.strokeStyle = '#5a2a6a'; c.font = `30px ${PS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('КОЛЕСО ПЕРИ', 800, 64); text('КОЛЕСО ПЕРИ', 800, 64, `30px ${PS}`, '#fff8e8');
    if (window.CHARS) CHARS.draw(c, 'peri', 300, 860, 560, { t: T });
    // вращение
    if (wh.spinning) {
      wh.t += dt; const k2 = Math.min(1, wh.t / wh.dur), e = 1 - Math.pow(1 - k2, 4);
      wh.a = wh.from + (wh.to - wh.from) * e;
      const seg = Math.floor((((-Math.PI / 2 - wh.a) % TAU) + TAU) % TAU / segA);
      if (seg !== wh.lastSeg) { wh.lastSeg = seg; hooks.sfx('tick'); }
      if (k2 >= 1) {
        wh.spinning = false; const r = wh.res;
        wh.msg = fill(pick(r.jackpot ? PERI.jackpot : r.v >= 50 ? PERI.big : PERI.small));
        hooks.sfx(r.jackpot ? 'win' : 'ding'); confetti(1010, 470, r.jackpot ? 140 : 60); coinRain(1010, 470, r.jackpot ? 40 : 16);
        hooks.track('wheel', { jackpot: !!r.jackpot });
        if (r.jackpot) hooks.event('bm', 'выбил джекпот 500 на колесе Пери');
      }
    }
    if (coins() === Infinity) wh.shown = Infinity;
    else if (!wh.spinning) { wh.shown += (coins() - wh.shown) * Math.min(1, dt * 6); if (Math.abs(coins() - wh.shown) < 0.5) wh.shown = coins(); }
    const cx = 1010, cy = 480, RR = 300;
    c.save(); c.shadowColor = 'rgba(120,60,140,0.45)'; c.shadowBlur = 40; c.beginPath(); c.arc(cx, cy, RR + 22, 0, TAU); c.fillStyle = '#fff8e8'; c.fill(); c.restore();
    c.beginPath(); c.arc(cx, cy, RR + 22, 0, TAU); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24, on = (Math.floor(T * 6) + i) % 2; c.beginPath(); c.arc(cx + Math.cos(a) * (RR + 11), cy + Math.sin(a) * (RR + 11), 6, 0, TAU); c.fillStyle = on ? '#ffd34d' : '#ff8fb8'; c.fill(); }
    SEG.forEach((s, i) => {
      const a0 = wh.a + i * segA, a1 = a0 + segA;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, RR, a0, a1); c.closePath();
      if (s.jackpot) { const jg = c.createRadialGradient(cx, cy, 40, cx, cy, RR); jg.addColorStop(0, '#ff9f3d'); jg.addColorStop(1, '#e3262f'); c.fillStyle = jg; } else c.fillStyle = s.col;
      c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      c.save(); c.translate(cx, cy); c.rotate(a0 + segA / 2);
      if (s.jackpot) { text('500', RR * 0.66, -14, `28px ${PS}`, '#fff8e8'); text('ДЖЕКПОТ', RR * 0.66, 20, `12px ${PS}`, '#ffe9a8'); }
      else { text(String(s.v), RR * 0.66, 0, `34px ${PS}`, '#3a1c10'); if (window.CHARS) CHARS.coin(c, 1, RR * 0.36, 0, 13, 0); }
      c.restore();
    });
    c.beginPath(); c.arc(cx, cy, 62, 0, TAU); c.fillStyle = '#fff8e8'; c.fill(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke();
    if (window.CHARS) CHARS.coin(c, 1, cx, cy, 40, T * 0.5);
    // указатель
    c.save(); c.translate(cx, cy - RR - 30); c.shadowColor = 'rgba(0,0,0,0.3)'; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(-28, -18); c.lineTo(28, -18); c.lineTo(0, 34); c.closePath(); c.fillStyle = '#e3262f'; c.fill(); c.shadowBlur = 0; c.lineWidth = 4; c.strokeStyle = OUT; c.stroke(); c.restore();
    // результат
    if (!wh.spinning && wh.res) {
      rrect(cx - 170, cy + RR + 40, 340, 70, 22, wh.res.jackpot ? '#e3262f' : '#2fbf7a', OUT, 4);
      text(`+${wh.res.v} DanCoin`, cx, cy + RR + 76, `22px ${PS}`, '#fff');
    }
    const done = spunToday();
    bubble(340, 300, wh.msg, 300, 330);
    const ms = hooks.msToNextDay(), hh = Math.floor(ms / 3600e3), mm = Math.floor(ms % 3600e3 / 60e3), ss = Math.floor(ms % 60e3 / 1000);
    if (done && !wh.spinning) {
      button(1360, 360, 220, 96, 'ЗАВТРА', 'off', null, 20);
      text(`через ${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 1470, 490, `700 22px ${RB}`, '#5a3a6a');
    } else {
      button(1360, 360, 220, 96, wh.spinning ? '…' : 'КРУТИТЬ', wh.spinning ? 'off' : 'gold', wh.spinning ? null : spin, 20);
      text('1 раз в день', 1470, 490, `700 22px ${RB}`, '#5a3a6a');
    }
    drawParts(dt);
  }

  // ---------- общее ----------
  function open(which) {
    scene = which; parts.length = 0;
    if (which === 'bm') { Object.assign(bm, { open: true, phase: 'idle', res: null, busy: false, msg: fill(pick(OR.idle)), shown: coins(), t: 0 }); if (bm.bet > coins() && coins() >= MIN_BET) bm.bet = BETS.filter(b => b <= coins()).pop() || MIN_BET; }
    if (which === 'wheel') { Object.assign(wh, { open: true, res: null, msg: '', spinning: false, shown: coins(), idleMsg: false }); wh.msg = fill(pick(spunToday() ? PERI.done : PERI.idle)); }
  }
  function close() {
    if (scene === 'bm' && (bm.phase === 'roll' || bm.busy)) return;
    if (scene === 'wheel' && wh.spinning) return;
    hooks.sfx('click'); bm.open = wh.open = false; scene = null; parts.length = 0; hooks.close();
  }
  function draw(ctx, LW, LH, t, dt = 0.016) {
    c = ctx; T = t; R = [];
    k = Math.min(LW / 1600, LH / 900); offX = (LW - 1600 * k) / 2; offY = (LH - 900 * k) / 2;
    c.save(); c.translate(offX, offY); c.scale(k, k);
    if (scene === 'bm') drawBM(dt); else if (scene === 'wheel') drawWheel(dt);
    c.restore();
  }
  function pointer(lx, ly) {
    const vx = (lx - offX) / k, vy = (ly - offY) / k;
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; if (vx >= r.x && vx <= r.x + r.w && vy >= r.y && vy <= r.y + r.h) { r.fn(); return true; } }
    return false;
  }
  const vToL = (vx, vy) => ({ x: offX + vx * k, y: offY + vy * k });
  function key(e) {
    if (e.key === 'Escape') { close(); return; }
    if (scene === 'bm' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (coins() >= MIN_BET) bmRoll(); }
    if (scene === 'wheel' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); spin(); }
  }
  return { hooks, open, close, draw, pointer, vToL, key, get scene() { return scene; }, bm, wh, SEG, _roll: bmRoll, _spin: spin };
})();
