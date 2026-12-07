// «Побег от Анона»: бег по крышам Danchik Land. Прыжок (двойной), подкат. Анон-15 догоняет, если спотыкаешься.
GAMES.register({
  id: 'run', title: 'ПОБЕГ ОТ АНОНА', host: 'anon15', color: '#ff6a7a', unit: 'м', pad: 'ud',
  story: 'Ночь. Анон-15 вышел из башни и гонится за тобой по крышам Danchik Land. Беги, прыгай через трубы и не падай вниз!',
  rules: 'Пробел / ↑ / W — прыжок (в воздухе можно ещё раз). ↓ / S — подкат под провода и мышей. Споткнёшься 3 раза подряд — Анон догонит.',
  rulesTouch: 'Касание экрана или ▲ — прыжок (в воздухе можно ещё раз). Свайп вниз или ▼ — подкат под провода и мышей. Споткнёшься 3 раза — Анон догонит.',
  goodAt: 500,
  endLines: { lo: ['Далеко не убежишь, {name}. Я ещё вернусь.', 'Крыши — моя территория. Попробуй ещё.', 'Попал{ся|ась}! Даже вспотеть не успел.'], hi: ['Неплохо бегаешь. Для жертвы.', 'В следующий раз я буду быстрее.', 'Ты быстр{ый|ая}. Слишком быстр{ый|ая}. Мне это не нравится.'] },
  coins: (score, g) => Math.floor(score / 40) + g.picked,
  make(A) {
    const { rand, rnd, clamp, TAU } = A;
    const G = { score: 0, over: false, win: false, lives: 3, maxLives: 3, picked: 0, stats: {} };
    const PX = 160, GRAV = 1500, JUMP = -560;
    const P = { y: 270, vy: 0, ground: true, jumps: 0, slide: 0, inv: 0, run: 0 };
    let d = 0, v = 250, slow = 0, t = 0, regen = 0, roofs = [], obs = [], coins = [], endX = 0, said = {}, caught = null;
    const keys = {};
    // крыши: x в мировых координатах
    roofs.push({ x0: -200, x1: 700, y: 270 }); endX = 700;
    function genUpTo(lim) {
      while (endX < lim) {
        const last = roofs[roofs.length - 1], diff = Math.min(1, d / 30000);
        const gap = rand(60, 95 + diff * 60) * (v / 300), w = rand(300, 560 - diff * 120), y = clamp(last.y + rand(-40, 40), 230, 300);
        const x0 = endX + gap, x1 = x0 + w; roofs.push({ x0, x1, y }); endX = x1;
        // монеты дугой над пролётом
        for (let i = 0; i < 4; i++) coins.push({ x: x0 - gap + gap * (i + 0.5) / 4, y: Math.min(y, last.y) - 60 - Math.sin((i + 0.5) / 4 * Math.PI) * 30, got: false });
        // препятствия на крыше
        let x = x0 + rand(120, 180);
        while (x < x1 - 80) {
          const r = rnd(), kind = r < 0.45 ? 'chim' : r < 0.72 + diff * 0.1 ? 'wire' : 'bat';
          if (kind === 'chim') obs.push({ kind, x, y, w: 26, h: rand(30, 40) });
          else if (kind === 'wire') obs.push({ kind, x, y, w: 46, top: y - 64, bot: y - 40 });
          else obs.push({ kind, x: x + 200, y: y - 40, w: 22, vx: -rand(60, 120), ph: rnd() * 6 });
          if (rnd() < 0.5) for (let i = 0; i < 3; i++) coins.push({ x: x + 50 + i * 22, y: y - 26, got: false });
          x += rand(210, 330) - diff * 60;
        }
      }
    }
    genUpTo(1400);
    const roofAt = wx => roofs.find(r => wx >= r.x0 && wx <= r.x1);
    function jump() { if (P.jumps < 2) { P.vy = P.jumps ? JUMP * 0.9 : JUMP; P.jumps++; P.ground = false; P.slide = 0; A.sfx(P.jumps === 2 ? 'whoosh' : 'blip'); A.burst(PX, P.y, { n: 6, col: ['rgba(200,190,220,0.8)'], speed: 60, life: 0.4, size: 3, grav: -20 }); } }
    function slide() { if (P.ground) { P.slide = 0.65; A.sfx('whoosh'); } else { P.vy = Math.max(P.vy, 600); P.slide = 0.5; } }
    function stumble(why) {
      if (P.inv > 0) return;
      G.lives--; P.inv = 1.1; slow = 1.2; A.shake(8); A.flash(); A.sfx('hit'); A.vib(80); regen = 0;
      A.floatText(PX, P.y - 60, why === 'bat' ? 'МЫШЬ!' : 'БАМ!', '#ff6a7a');
      if (G.lives === 2 && !said.st) { said.st = 1; A.say('zhibek', 'Ой, споткнул{ся|ась}? Мои мышки старались.', 2.5); }
      if (G.lives === 1) A.say('anon15', 'Я уже за спиной, {name}…', 2.5);
      if (G.lives <= 0) { caught = { t: 0 }; G.stats.reason = 'caught'; A.sfx('scare'); }
    }
    G.begin = () => A.say('anon15', 'Беги, {name}. Я всё равно догоню.', 3);
    G.update = dt => {
      if (caught) { caught.t += dt; if (caught.t > 0.9) G.over = true; return; }
      t += dt; P.inv = Math.max(0, P.inv - dt); slow = Math.max(0, slow - dt); P.slide = Math.max(0, P.slide - dt);
      const PAD = window.PAD || {};
      if (PAD.u && !keys.pu) jump(); keys.pu = PAD.u;
      if (PAD.d && !keys.pd) slide(); keys.pd = PAD.d;
      v = Math.min(560, 250 + t * 5.5); const sp = v * (slow ? 0.6 : 1);
      d += sp * dt; P.run += dt * sp / 60;
      // восстановление «запаса» от Анона
      regen += dt; if (regen > 14 && G.lives < 3) { regen = 0; G.lives++; A.floatText(PX, P.y - 70, A.fmt('ОТОРВАЛ{СЯ|АСЬ}!'), '#9be08a'); A.sfx('ding'); }
      genUpTo(d + A.LW + 600);
      roofs = roofs.filter(r => r.x1 > d - 300); obs = obs.filter(o => o.x > d - 200); coins = coins.filter(k => !k.got && k.x > d - 200);
      // физика
      const wx = d + PX, roof = roofAt(wx), prevY = P.y;
      P.vy += GRAV * dt; P.y += P.vy * dt;
      if (roof && P.vy >= 0 && prevY <= roof.y + 2 && P.y >= roof.y) { if (!P.ground) A.burst(PX, roof.y, { n: 5, col: ['rgba(200,190,220,0.8)'], speed: 50, life: 0.3, size: 2.5, grav: -10 }); P.y = roof.y; P.vy = 0; P.ground = true; P.jumps = 0; }
      else if (!roof || P.y < roof.y - 1) P.ground = false;
      // упал в пролёт
      if (P.y > A.LH + 40) { G.lives = 0; G.over = true; G.stats.reason = 'fall'; A.sfx('lose'); return; }
      // препятствия
      const ph = P.slide > 0 ? 22 : 46, top = P.y - ph;
      for (const o of obs) {
        if (o.kind === 'bat') { o.x += o.vx * dt; o.ph += dt * 12; }
        const sx = o.x - d; if (sx < PX - 30 || sx > PX + 30) continue;
        if (Math.abs(sx - PX) > (o.w / 2 + 8)) continue;
        if (o.kind === 'chim' && P.y > o.y - o.h + 4) stumble('chim');
        if (o.kind === 'wire' && P.y > o.top && top < o.bot) stumble('wire');
        if (o.kind === 'bat' && P.y > o.y - 10 && top < o.y + 8) stumble('bat');
      }
      for (const k of coins) if (!k.got && Math.abs(k.x - d - PX) < 16 && Math.abs(k.y - (P.y - 24)) < 26) { k.got = true; G.picked++; A.sfx('ding'); A.burst(k.x - d, k.y, { n: 5, col: ['#ffd34d'], shape: 'coin', speed: 70, size: 3.5, up: 30 }); }
      G.score = Math.floor(d / 10) + G.picked * 5; G.stats.dist = Math.floor(d / 10);
      [[500, 'danchik', 'Полкилометра! Анон уже запыхался. Или это мантия шуршит.'], [1200, 'mayz2y', 'Неплохо бегаешь. Но я бегала дальше.'], [2000, 'peri', 'Ты летишь как ангел, {name}! Не останавливайся.'], [3000, 'albina', 'Даже Данчик от меня так не бегал.']].forEach(([m, who, s]) => { if (d / 10 >= m && !said[m]) { said[m] = 1; A.say(who, s, 3); } });
    };
    // ---------- рисование ----------
    G.draw = () => {
      const c = A.c, LW = A.LW, LH = A.LH;
      const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#0d0820'); g.addColorStop(1, '#2a1640'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
      for (let i = 0; i < 50; i++) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t + i)); c.fillStyle = '#fff'; c.fillRect((i * 151) % LW, (i * 67) % 150, 1.6, 1.6); } c.globalAlpha = 1;
      c.save(); c.shadowColor = '#fff6c8'; c.shadowBlur = 30; c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(LW - 110, 70, 26, 0, TAU); c.fill(); c.restore();
      // дальние дома
      [[0.15, '#1c1330', 110], [0.35, '#241a3c', 70]].forEach(([k, col, base]) => {
        c.fillStyle = col; const off = (d * k) % 90;
        for (let x = -off - 90; x < LW + 90; x += 90) { const hh = base + ((Math.floor((x + d * k) / 90) * 37) % 60 + 60) % 60; c.fillRect(x, LH - 40 - hh, 70, hh + 40); c.fillStyle = 'rgba(255,220,140,0.5)'; for (let wy = LH - 30 - hh; wy < LH - 50; wy += 18) for (let wx2 = x + 10; wx2 < x + 60; wx2 += 18) if (((wx2 * 7 + wy * 3 + Math.floor((x + d * k) / 90)) % 5) === 0) c.fillRect(wx2, wy, 6, 8); c.fillStyle = col; }
      });
      // Анон и тьма слева
      const near = 3 - G.lives, ax = PX - 210 + near * 55 + Math.sin(t * 8) * 4 + (caught ? caught.t * 120 : 0);
      const dg = c.createLinearGradient(0, 0, ax + 80, 0); dg.addColorStop(0, 'rgba(5,0,10,0.95)'); dg.addColorStop(1, 'rgba(5,0,10,0)'); c.fillStyle = dg; c.fillRect(0, 0, ax + 80, LH);
      // крыши
      for (const r of roofs) {
        const x0 = r.x0 - d, x1 = r.x1 - d; if (x1 < -20 || x0 > LW + 20) continue;
        c.fillStyle = '#5a3a4a'; c.fillRect(x0, r.y, x1 - x0, LH - r.y);
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; for (let yy = r.y + 14; yy < LH; yy += 12) { c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke(); }
        c.fillStyle = 'rgba(255,220,140,0.55)'; for (let wx2 = x0 + 30; wx2 < x1 - 30; wx2 += 60) c.fillRect(wx2, r.y + 30, 14, 18);
        A.rr(x0 - 4, r.y - 6, x1 - x0 + 8, 10, 3, '#3a2434', A.OUT, 2);
      }
      for (const o of obs) {
        const sx = o.x - d; if (sx < -60 || sx > LW + 60) continue;
        if (o.kind === 'chim') { A.rr(sx - o.w / 2, o.y - o.h, o.w, o.h, 2, '#8a4a3a', A.OUT, 2); A.rr(sx - o.w / 2 - 3, o.y - o.h - 6, o.w + 6, 8, 2, '#6a3a2e', A.OUT, 2); c.fillStyle = 'rgba(200,200,210,0.35)'; c.beginPath(); c.arc(sx + Math.sin(t * 2 + sx) * 3, o.y - o.h - 14 - (t * 20 + sx) % 20, 5, 0, TAU); c.fill(); }
        else if (o.kind === 'wire') { c.fillStyle = '#3a3a48'; c.fillRect(sx - o.w / 2 - 3, o.top - 6, 4, o.y - o.top + 6); c.fillRect(sx + o.w / 2 - 1, o.top - 6, 4, o.y - o.top + 6); c.strokeStyle = '#1a1020'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx - o.w / 2, o.top); c.quadraticCurveTo(sx, o.top + 10, sx + o.w / 2, o.top); c.stroke(); c.strokeStyle = '#ffd34d'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - o.w / 2, o.bot); c.quadraticCurveTo(sx, o.bot + 6, sx + o.w / 2, o.bot); c.stroke(); if (rnd() < 0.2) A.burst(sx + rand(-10, 10), o.bot + 3, { n: 1, col: ['#fff3b0'], shape: 'spark', speed: 60, life: 0.25, size: 2, grav: 100 }); }
        else { const f = Math.sin(o.ph) * 7; c.fillStyle = '#1a1020'; c.beginPath(); c.ellipse(sx, o.y, 8, 6, 0, 0, TAU); c.fill(); [-1, 1].forEach(s2 => { c.beginPath(); c.moveTo(sx + s2 * 5, o.y - 2); c.quadraticCurveTo(sx + s2 * 16, o.y - 10 - f, sx + s2 * 22, o.y + 2 - f * 0.5); c.quadraticCurveTo(sx + s2 * 14, o.y + 2, sx + s2 * 5, o.y + 3); c.fill(); }); c.fillStyle = '#d58bff'; c.beginPath(); c.arc(sx - 3, o.y - 1, 1.6, 0, TAU); c.fill(); }
      }
      for (const k of coins) if (!k.got && window.CHARS) CHARS.coin(c, 0.6, k.x - d, k.y, 7, t * 5 + k.x);
      // Анон
      if (window.CHARS) { c.save(); c.globalAlpha = 0.95; CHARS.draw(c, 'anon15', ax, (roofAt(d + Math.max(0, ax)) || { y: 270 }).y + 4, 92, { t: t * 3 }); c.restore(); }
      // игрок
      const sl = P.slide > 0;
      c.save();
      if (sl) { c.translate(PX, P.y); c.rotate(-0.9); A.drawPlayer(0, 4, 40, { blink: P.inv, t: P.run }); }
      else A.drawPlayer(PX, P.y + (P.ground ? Math.abs(Math.sin(P.run * 3)) * -3 : 0), 44, { blink: P.inv, t: P.run });
      c.restore();
      if (caught) { c.fillStyle = `rgba(10,0,10,${Math.min(0.9, caught.t)})`; c.fillRect(0, 0, LW, LH); c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 30; c.fillStyle = '#ff2a3a'; const k = 1 + caught.t * 2; c.beginPath(); c.ellipse(LW / 2 - 40 * k, LH / 2, 16 * k, 7 * k, 0.3, 0, TAU); c.ellipse(LW / 2 + 40 * k, LH / 2, 16 * k, 7 * k, -0.3, 0, TAU); c.fill(); c.restore(); }
    };
    let sw = null;
    G.pointer = (kind, x, y, type, id) => {
      if (kind === 'down') sw = { id, y, x, done: false };
      else if (kind === 'move' && sw && sw.id === id && !sw.done && y - sw.y > 26) { sw.done = true; slide(); }
      else if (kind === 'up' && sw && sw.id === id) { if (!sw.done) jump(); sw = null; }
    };
    G.key = (code, down) => {
      if (!down) return /Arrow|Space|KeyW|KeyS/.test(code) ? undefined : false;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') jump();
      else if (code === 'ArrowDown' || code === 'KeyS') slide();
      else return false;
    };
    G.resultLines = () => [`Дистанция: ${Math.floor(d / 10)} м · монет: ${G.picked}`, G.stats.reason === 'fall' ? 'Сорвал{ся|ась} с крыши' : 'Анон-15 догнал'];
    return G;
  },
});
