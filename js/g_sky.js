// «Небо Пери»: прыжки вверх по облакам, снизу поднимается тьма Анона-15. Пери один раз спасает от падения.
GAMES.register({
  id: 'sky', title: 'НЕБО ПЕРИ', host: 'peri', color: '#ffe28a', unit: 'м', pad: 'lr',
  story: 'Анон-15 накрыл Danchik Land тьмой. Пери зовёт тебя наверх, к свету. Прыгай по облакам и не дай тьме себя догнать!',
  rules: '← → или A D — влево и вправо, прыгаешь сам. Серые облака ломаются, звёзды подбрасывают высоко, мышей Zhibek облетай. Монета — +10 м.',
  rulesTouch: 'Кнопки ◀ ▶ — влево и вправо, прыгаешь сам. Серые облака ломаются, звёзды подбрасывают высоко, мышей Zhibek облетай. Монета — +10 м.',
  goodAt: 600,
  endLines: { lo: ['Небо любит смелых, {name}. Ещё разок?', 'Я поймаю тебя снова, если что.', 'Тьма Анона не страшна, пока я рядом.'], hi: ['Выше облаков — только звёзды. И я.', 'Ты почти долетел{|а} до звёзд! Я горжусь.', 'Mayz2y будет нервничать, увидев это.'] },
  coins: (score, g) => Math.floor(score / 30) + g.picked,
  make(A) {
    const { rand, rnd, clamp, dist, TAU } = A;
    const G = { score: 0, over: false, win: false, lives: 2, maxLives: 2, picked: 0, stats: {} };
    const GRAV = 1150, JUMP = -575, SPRING = -940, SPEED = 285;
    const P = { x: A.LW / 2, y: 300, vx: 0, vy: JUMP, inv: 0, shield: 0, land: 0 };
    let clouds = [], coins = [], bats = [], camY = 0, startY = 300, topY = 320, darkY = 520, maxH = 0, periUsed = false, peri = null, t = 0, hold = {}, said = {};
    const keys = {};
    const heightAt = y => (startY - y) / 10;
    function addCloud(y) {
      const h = heightAt(y), w = rand(66, 98) - Math.min(22, h * 0.012);
      const r = rnd(), pBreak = Math.min(0.24, 0.05 + h * 0.00025), pMove = Math.min(0.3, 0.06 + h * 0.0003), pSpring = 0.07;
      const type = h < 15 ? 'norm' : r < pBreak ? 'break' : r < pBreak + pMove ? 'move' : r < pBreak + pMove + pSpring ? 'spring' : 'norm';
      const x = rand(w / 2 + 8, A.LW - w / 2 - 8);
      clouds.push({ x, y, w, type, vx: type === 'move' ? rand(40, 80 + Math.min(60, h * 0.05)) * (rnd() < 0.5 ? -1 : 1) : 0, broken: 0 });
      if (rnd() < 0.22) coins.push({ x: x + rand(-20, 20), y: y - 34, got: false });
      if (h > 60 && rnd() < Math.min(0.16, 0.05 + h * 0.0001)) { const left = rnd() < 0.5; bats.push({ x: left ? -30 : A.LW + 30, y: y - rand(30, 60), vx: (left ? 1 : -1) * rand(70, 110 + Math.min(80, h * 0.06)), ph: rnd() * 6 }); }
    }
    function genUpTo(lim) { while (topY > lim) { const h = heightAt(topY); topY -= rand(50, 64) + Math.min(34, h * 0.018); addCloud(topY); } }
    // стартовая площадка
    clouds.push({ x: A.LW / 2, y: 320, w: 140, type: 'norm', vx: 0, broken: 0 });
    genUpTo(-400);
    camY = 0;

    G.begin = () => { A.say('peri', 'Прыгай, {name}! Я наверху, у света.', 3); };
    G.update = dt => {
      t += dt; P.inv = Math.max(0, P.inv - dt); P.shield = Math.max(0, P.shield - dt);
      const PAD = window.PAD || {};
      const dir = ((keys.r || PAD.r || hold.r) ? 1 : 0) - ((keys.l || PAD.l || hold.l) ? 1 : 0);
      P.vx += (dir * SPEED - P.vx) * Math.min(1, dt * 14);
      const py = P.y;
      P.vy += GRAV * dt; P.x += P.vx * dt; P.y += P.vy * dt;
      if (P.x < -14) P.x = A.LW + 14; if (P.x > A.LW + 14) P.x = -14;
      // облака
      for (const cl of clouds) {
        if (cl.type === 'move') { cl.x += cl.vx * dt; if (cl.x < cl.w / 2 || cl.x > A.LW - cl.w / 2) cl.vx *= -1; }
        if (cl.broken) cl.broken += dt;
        if (P.vy > 0 && !cl.broken && Math.abs(P.x - cl.x) < cl.w / 2 + 6 && py <= cl.y + 2 && P.y >= cl.y) {
          if (cl.type === 'break') { cl.broken = 0.01; A.sfx('hit'); A.burst(cl.x, cl.y - camY, { n: 12, col: ['#c9c9d6', '#8a8a9a'], shape: 'shard', speed: 120, life: 0.6 }); continue; }
          P.y = cl.y; P.vy = cl.type === 'spring' ? SPRING : JUMP; P.land = 0.15;
          if (cl.type === 'spring') { A.sfx('ding'); A.burst(cl.x, cl.y - camY - 10, { n: 16, col: ['#ffd34d', '#fff6c8'], shape: 'spark', speed: 160, grav: 0, life: 0.5 }); A.floatText(cl.x, cl.y - camY - 30, 'ВЗЛЁТ!', '#ffd34d'); }
          else A.sfx('blip');
        }
      }
      P.land = Math.max(0, P.land - dt);
      // камера только вверх
      const target = P.y - A.LH * 0.45; if (target < camY) camY = target;
      maxH = Math.max(maxH, heightAt(P.y));
      genUpTo(camY - 80);
      clouds = clouds.filter(cl => cl.y < camY + A.LH + 140 && cl.broken < 1);
      coins = coins.filter(k => !k.got && k.y < camY + A.LH + 140);
      bats = bats.filter(b => b.x > -60 && b.x < A.LW + 60 && b.y < camY + A.LH + 140);
      // монеты
      for (const k of coins) if (!k.got && dist(k.x, k.y, P.x, P.y - 20) < 24) { k.got = true; G.picked++; A.sfx('ding'); A.floatText(k.x, k.y - camY, '+10 м', '#ffd34d'); A.burst(k.x, k.y - camY, { n: 8, col: ['#ffd34d'], shape: 'coin', speed: 90, size: 4, up: 40 }); }
      // мыши Zhibek
      for (const b of bats) {
        b.x += b.vx * dt; b.ph += dt * 12; b.y += Math.sin(b.ph * 0.4) * 30 * dt;
        if (P.inv <= 0 && P.shield <= 0 && dist(b.x, b.y, P.x, P.y - 20) < 22) {
          G.lives--; P.inv = 1.3; P.vy = Math.max(P.vy, 220); A.shake(8); A.flash(); A.sfx('hit'); A.vib(80);
          A.burst(P.x, P.y - 20 - camY, { n: 14, col: ['#ff4a5a', '#fff'], shape: 'spark', speed: 160, grav: 0, life: 0.4 });
          if (!said.bat) { said.bat = 1; A.say('zhibek', 'Мои мышки тоже любят небо, {name}.', 2.5); }
          if (G.lives <= 0) { G.over = true; G.stats.reason = 'bat'; }
        }
      }
      // тьма поднимается
      const darkSpeed = 24 + Math.min(80, maxH * 0.05);
      darkY = Math.min(darkY - darkSpeed * dt, camY + A.LH + 40);
      if (P.y > darkY - 6 || P.y > camY + A.LH + 30) {
        if (!periUsed) {
          periUsed = true; P.vy = -1150; P.y = Math.min(P.y, camY + A.LH - 10); P.shield = 2.2; peri = { t: 0 }; darkY += 160;
          A.sfx('win'); A.say('peri', 'Попался! Держу тебя, {name}. Второй раз не поймаю — осторожнее!', 3.5);
          A.burst(P.x, P.y - camY - 20, { n: 30, col: ['#fff3b0', '#ffd34d', '#fff'], speed: 180, grav: -30, life: 1 });
        } else if (!G.over) { G.over = true; G.lives = 0; G.stats.reason = 'dark'; A.flash('20,0,30', 0.9); A.sfx('scare'); }
      }
      if (peri) { peri.t += dt; if (peri.t > 2) peri = null; }
      G.score = Math.floor(maxH) + G.picked * 10; G.stats.height = Math.floor(maxH);
      // реплики по высоте
      [[100, 'danchik', 'Сто метров! Анон-15 высоты боится. Наверное.'], [250, 'anon15', 'Я поднимаюсь за тобой, {name}…'], [450, 'mayz2y', 'Мой рекорд выше. Догоняй!'], [700, 'peri', 'Ты почти у звёзд! Я горжусь тобой.'], [1000, 'danchik', 'Километр! Даже я так высоко не забирался.']].forEach(([h, who, s]) => { if (maxH >= h && !said[h]) { said[h] = 1; A.say(who, s, 3); } });
    };
    // ---------- рисование ----------
    function cloud(x, y, w, col, k = 1) {
      const c = A.c, r = w / 4;
      c.fillStyle = 'rgba(80,90,140,0.18)'; c.beginPath(); c.ellipse(x, y + 4, w / 2, 7, 0, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath();
      c.arc(x - r * 1.2, y - r * 0.25, r * 0.85 * k, 0, TAU); c.arc(x, y - r * 0.7, r * 1.05 * k, 0, TAU); c.arc(x + r * 1.15, y - r * 0.3, r * 0.9 * k, 0, TAU);
      c.roundRect(x - w / 2, y - r * 0.6, w, r * 0.75, r * 0.37); c.fill();
      c.lineWidth = 2; c.strokeStyle = 'rgba(26,16,32,0.55)'; c.stroke();
    }
    G.draw = () => {
      const c = A.c, LW = A.LW, LH = A.LH, h = maxH;
      // небо: день → закат → ночь
      const k1 = clamp(h / 500, 0, 1), k2 = clamp((h - 500) / 600, 0, 1);
      const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
      const topC = mix(mix([120, 180, 255], [255, 140, 170], k1), [20, 16, 50], k2), botC = mix(mix([210, 235, 255], [255, 210, 160], k1), [60, 40, 110], k2);
      const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, `rgb(${topC})`); g.addColorStop(1, `rgb(${botC})`); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
      if (k2 > 0) for (let i = 0; i < 40; i++) { const sx = (i * 137) % LW, sy = ((i * 83 - camY * 0.05) % LH + LH) % LH; c.globalAlpha = k2 * (0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))); c.fillStyle = '#fff'; c.fillRect(sx, sy, 2, 2); }
      c.globalAlpha = 1;
      // дальние облака
      c.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { const bx = (i * 173 + t * 6) % (LW + 200) - 100, by = ((i * 97 - camY * 0.25) % (LH + 120) + LH + 120) % (LH + 120) - 60; cloud(bx, by, 140, '#ffffff'); } c.globalAlpha = 1;
      // отметки высоты
      c.setLineDash([6, 8]); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
      for (let m = Math.ceil(heightAt(camY + LH) / 100) * 100; m <= heightAt(camY); m += 100) { if (m <= 0) continue; const sy = startY - m * 10 - camY; c.beginPath(); c.moveTo(0, sy); c.lineTo(LW, sy); c.stroke(); A.txt(m + ' м', 8, sy - 8, `7px ${A.PS}`, 'rgba(255,255,255,0.7)', 'left'); }
      c.setLineDash([]);
      // облака
      for (const cl of clouds) {
        const sy = cl.y - camY; if (sy < -40 || sy > LH + 40) continue;
        if (cl.broken) { c.globalAlpha = Math.max(0, 1 - cl.broken * 2); }
        cloud(cl.x, sy + cl.broken * 60, cl.w, cl.type === 'break' ? '#c4c6d4' : cl.type === 'move' ? '#d6ecff' : '#ffffff');
        if (cl.type === 'break') { c.strokeStyle = '#6a6a7a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cl.x - 8, sy - 10); c.lineTo(cl.x, sy - 2); c.lineTo(cl.x - 4, sy + 4); c.stroke(); }
        if (cl.type === 'spring') { c.save(); c.translate(cl.x, sy - 22 + Math.sin(t * 5) * 2); c.shadowColor = '#ffd34d'; c.shadowBlur = 10; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd34d'; c.fill(); c.restore(); }
        c.globalAlpha = 1;
      }
      for (const k of coins) { const sy = k.y - camY; if (sy > -20 && sy < LH + 20 && window.CHARS) CHARS.coin(c, 0.6, k.x, sy + Math.sin(t * 4 + k.x) * 2, 8, t * 4 + k.x); }
      for (const b of bats) {
        const sy = b.y - camY, f = Math.sin(b.ph) * 8, s = b.vx > 0 ? 1 : -1;
        c.fillStyle = '#1a1020'; c.beginPath(); c.ellipse(b.x, sy, 7, 6, 0, 0, TAU); c.fill();
        [-1, 1].forEach(sd => { c.beginPath(); c.moveTo(b.x + sd * 5, sy - 2); c.quadraticCurveTo(b.x + sd * 16, sy - 10 - f, b.x + sd * 22, sy + 2 - f * 0.5); c.quadraticCurveTo(b.x + sd * 14, sy + 2, b.x + sd * 5, sy + 3); c.fill(); });
        c.fillStyle = '#d58bff'; c.beginPath(); c.arc(b.x + s * 2, sy - 1, 1.6, 0, TAU); c.fill();
      }
      // игрок
      const sy = P.y - camY;
      A.drawPlayer(P.x, sy + (P.land ? 3 : 0), 40, { blink: P.inv, t: t * 2 });
      if (P.shield > 0) { c.save(); c.globalAlpha = 0.35 + 0.2 * Math.sin(t * 12); c.strokeStyle = '#ffe28a'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, sy - 22, 28, 0, TAU); c.stroke(); c.restore(); }
      if (peri) A.drawNPC('peri', P.x + 30, sy - 40 - peri.t * 30, 60);
      // тьма Анона
      const dy = darkY - camY;
      if (dy < LH + 60) {
        const dg = c.createLinearGradient(0, dy - 70, 0, dy + 20); dg.addColorStop(0, 'rgba(10,2,16,0)'); dg.addColorStop(1, 'rgba(10,2,16,0.97)');
        c.fillStyle = dg; c.fillRect(0, dy - 70, LW, 90);
        c.fillStyle = 'rgba(10,2,16,0.97)'; c.beginPath(); c.moveTo(0, LH + 10);
        for (let x = 0; x <= LW; x += 16) c.lineTo(x, dy + Math.sin(x * 0.05 + t * 3) * 8 + Math.sin(x * 0.13 - t * 2) * 4);
        c.lineTo(LW, LH + 10); c.closePath(); c.fill();
        const ex = (Math.sin(t * 0.4) * 0.4 + 0.5) * LW; c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 12; c.fillStyle = '#ff2a3a'; c.beginPath(); c.ellipse(ex - 10, dy + 30, 5, 2.4, 0.3, 0, TAU); c.ellipse(ex + 10, dy + 30, 5, 2.4, -0.3, 0, TAU); c.fill(); c.restore();
      }
      if (A.coarse) { c.globalAlpha = 0.06; c.fillStyle = '#fff'; if (hold.l) c.fillRect(0, 0, LW / 2, LH); if (hold.r) c.fillRect(LW / 2, 0, LW / 2, LH); c.globalAlpha = 1; }
    };
    const ptrs = {};
    G.pointer = (kind, x, y, type, id) => {
      if (kind === 'down') { const side = x < A.LW / 2 ? 'l' : 'r'; ptrs[id] = side; hold[side] = true; }
      else if (kind === 'up') { const side = ptrs[id]; delete ptrs[id]; if (side && !Object.values(ptrs).includes(side)) hold[side] = false; }
    };
    G.key = (code, down) => { if (code === 'ArrowLeft' || code === 'KeyA') keys.l = down; else if (code === 'ArrowRight' || code === 'KeyD') keys.r = down; else return false; };
    G.pause = () => { hold = {}; for (const k in keys) keys[k] = false; };
    G.resultLines = () => [`Высота: ${Math.floor(maxH)} м · монет: ${G.picked}`, G.stats.reason === 'bat' ? 'Сбили летучие мыши Zhibek' : 'Тьма Анона догнала'];
    return G;
  },
});
