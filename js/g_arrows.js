// «Стрелы Альбины»: тир. Альбина швыряет сердца — сбивай разбитые, целые не трогай. 60 секунд, серии дают множитель.
GAMES.register({
  id: 'arrows', title: 'СТРЕЛЫ АЛЬБИНЫ', host: 'albina', color: '#ff8fa8', unit: 'оч',
  story: 'Альбина — антикупидон. Она швыряет в город разбитые сердца, а целые прячет среди них. Сбей все разбитые, пока она не разбила ещё больше!',
  rules: 'Кликай по разбитым сердцам (с трещиной). Целые розовые не трогай — минус жизнь. Золотое — +50, летучая мышь Zhibek — +20. Серия попаданий даёт множитель до ×5. 60 секунд.',
  rulesTouch: 'Нажимай на разбитые сердца (с трещиной). Целые розовые не трогай — минус жизнь. Золотое — +50, мышь Zhibek — +20. Серия попаданий даёт множитель до ×5. 60 секунд.',
  goodAt: 1200,
  endLines: { lo: ['Данчик тоже думал, что меткий. Ошибался.', 'Мои стрелы ещё вернутся, {name}.', 'Мимо, мимо, мимо… Ты точно не Данчик?', 'Сердца целее, чем твоя меткость.'], hi: ['Неплохо стреляешь. Для того, у кого сердце целое.', 'Ладно, признаю: рука у тебя твёрдая.', 'Хм. Может, возьму тебя в помощники.'] },
  coins: (score, g) => Math.floor(score / 60),
  make(A) {
    const { rand, rnd, clamp, dist, TAU } = A;
    const G = { score: 0, over: false, win: false, lives: 3, maxLives: 3, stats: { hits: 0, misses: 0 } };
    const DUR = 60;
    let t = 0, left = DUR, items = [], spawnT = 0.6, volleyT = 12, combo = 0, best = 0, arrows = [], albThrow = 0, said = {};
    const mult = () => Math.min(5, 1 + Math.floor(combo / 5));
    const AX = () => A.LW - 70, AY = 300;
    function spawn(type) {
      const k = Math.min(1, t / DUR), sx = AX() - 30, sy = rand(150, 210);
      const r = rnd();
      type = type || (r < 0.06 ? 'gold' : r < 0.12 ? 'bat' : r < 0.22 + k * 0.18 ? 'whole' : 'broken');
      if (type === 'bat') { items.push({ type, x: A.LW + 20, y: rand(70, 200), vx: -rand(140, 200 + k * 80), vy: 0, ph: rnd() * 6, r: 16 }); return; }
      items.push({ type, x: sx, y: sy, vx: -rand(130, 230 + k * 90), vy: -rand(120, 280), r: type === 'gold' ? 15 : 17, rot: rnd() * 6, vr: rand(-3, 3) });
      albThrow = 0.25;
    }
    function shoot(x, y) {
      arrows.push({ x0: 70, y0: 290, x, y, t: 0 });
      A.sfx('shoot');
      let hit = null, hd = 1e9;
      for (const it of items) { if (it.dead) continue; const dd = dist(x, y, it.x, it.y); if (dd < it.r + 14 && dd < hd) { hd = dd; hit = it; } }
      if (!hit) { combo = 0; G.stats.misses++; A.floatText(x, y, 'мимо', '#b9aed0', 11); return; }
      hit.dead = 0.01;
      if (hit.type === 'whole') {
        G.lives--; combo = 0; A.flash('255,120,170', 0.5); A.shake(6); A.sfx('hit'); A.vib(70);
        A.burst(hit.x, hit.y, { n: 14, col: ['#ff8fb8', '#fff'], shape: 'heart', speed: 120, size: 3.5, life: 0.8 });
        A.floatText(hit.x, hit.y - 20, 'ЦЕЛОЕ!', '#ff8fb8');
        A.say('albina', A.pick(['Ха! Целое сердце разбил{|а}? Прям как Данчик.', 'Целые не трогать! Это же редкость.', 'Ну вот. Ещё одно разбитое. Спасибо.']), 2.4);
        if (G.lives <= 0) { G.over = true; G.stats.reason = 'lives'; }
        return;
      }
      combo++; best = Math.max(best, combo); G.stats.hits++;
      const pts = (hit.type === 'gold' ? 50 : hit.type === 'bat' ? 20 : 10) * mult();
      G.score += pts;
      A.sfx(hit.type === 'gold' ? 'win' : 'ding');
      A.burst(hit.x, hit.y, { n: hit.type === 'gold' ? 20 : 12, col: hit.type === 'gold' ? ['#ffd34d', '#fff3b0'] : hit.type === 'bat' ? ['#1a1020', '#d58bff'] : ['#c4243a', '#ff6a7a'], shape: 'shard', speed: 150, life: 0.6 });
      A.floatText(hit.x, hit.y - 18, '+' + pts, hit.type === 'gold' ? '#ffd34d' : '#fff');
      if (combo === 10 && !said.c10) { said.c10 = 1; A.say('albina', 'Ты что, тоже разбиваешь сердца? Уважаю.', 2.5); }
      if (combo === 25 && !said.c25) { said.c25 = 1; A.say('danchik', 'Серия 25! Альбина, кажется, нервничает.', 2.5); }
    }
    G.begin = () => A.say('albina', 'Мои сердца — мои правила, {name}. Посмотрим, какой ты стрелок.', 3);
    G.update = dt => {
      t += dt; left = Math.max(0, DUR - t); albThrow = Math.max(0, albThrow - dt);
      const k = Math.min(1, t / DUR);
      spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = rand(0.55, 0.95) - k * 0.3; }
      volleyT -= dt; if (volleyT <= 0) { volleyT = rand(11, 15); const n = 6 + Math.floor(k * 4); for (let i = 0; i < n; i++) setTimeout(() => spawn(i % 4 === 3 ? 'whole' : 'broken'), i * 90); A.say('albina', A.pick(['Лови! Если сможешь.', 'Залп! Для Данчика с любовью.', 'Сердечный дождь, {name}!']), 2); A.sfx('warn'); }
      for (const it of items) {
        if (it.dead) { it.dead += dt; continue; }
        if (it.type === 'bat') { it.x += it.vx * dt; it.ph += dt * 10; it.y += Math.sin(it.ph * 0.5) * 60 * dt; }
        else { it.vy += 170 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt; }
        if ((it.x < -30 || it.y > A.LH + 30) && !it.gone) { it.gone = true; if (it.type === 'broken' || it.type === 'gold') { if (combo >= 5) A.floatText(40, it.y > A.LH ? A.LH - 30 : it.y, 'серия сброшена', '#b9aed0', 10); combo = 0; } }
      }
      items = items.filter(it => !it.gone && (!it.dead || it.dead < 0.3));
      for (const a of arrows) a.t += dt; arrows = arrows.filter(a => a.t < 0.18);
      if (left <= 0) { G.over = true; G.win = G.lives > 0; G.stats.reason = 'time'; }
      G.stats.best = best;
    };
    function drawHeart(it) {
      const c = A.c; c.save(); c.translate(it.x, it.y); c.rotate(Math.sin(it.rot) * 0.3);
      if (it.dead) { c.globalAlpha = Math.max(0, 1 - it.dead * 4); c.scale(1 + it.dead * 3, 1 + it.dead * 3); }
      const col = it.type === 'gold' ? '#ffd34d' : it.type === 'whole' ? '#ff9ec4' : '#c4243a';
      if (it.type === 'whole') { c.shadowColor = '#ffc2dc'; c.shadowBlur = 12; }
      if (it.type === 'gold') { c.shadowColor = '#ffd34d'; c.shadowBlur = 16; }
      A.heart(0, 0, it.r * 0.95, col); c.shadowBlur = 0;
      if (it.type !== 'whole') { c.strokeStyle = '#1a1020'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -it.r * 0.45); c.lineTo(-4, -it.r * 0.1); c.lineTo(3, it.r * 0.2); c.lineTo(-1, it.r * 0.8); c.stroke(); }
      else { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-it.r * 0.4, -it.r * 0.35, it.r * 0.22, it.r * 0.13, -0.6, 0, TAU); c.fill(); }
      c.restore();
    }
    G.draw = () => {
      const c = A.c, LW = A.LW, LH = A.LH;
      const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#2a0f24'); g.addColorStop(1, '#14080f'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
      // луна в форме разбитого сердца и звёзды
      c.save(); c.globalAlpha = 0.25; A.heart(LW / 2, 80, 40, '#ff6a8a', false); c.restore();
      for (let i = 0; i < 30; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + i)); c.fillStyle = '#ffc2dc'; c.fillRect((i * 131) % LW, (i * 53) % 200, 1.6, 1.6); } c.globalAlpha = 1;
      // балкон Альбины
      const ax = AX();
      c.fillStyle = '#1e1420'; c.fillRect(ax - 60, AY - 4, 120, LH - AY + 4);
      A.rr(ax - 70, AY - 10, 140, 12, 3, '#3a2434', A.OUT, 2);
      for (let x = ax - 64; x < ax + 64; x += 12) { c.fillStyle = '#3a2434'; c.fillRect(x, AY - 40, 3, 30); }
      A.rr(ax - 70, AY - 44, 140, 6, 3, '#3a2434', A.OUT, 1.5);
      A.drawNPC('albina', ax, AY - 6 - (albThrow ? 4 : 0), 130);
      // игрок с луком
      A.drawPlayer(60, LH - 8, 80);
      c.strokeStyle = '#6b4630'; c.lineWidth = 3; c.beginPath(); c.arc(92, LH - 70, 26, -1.2, 1.2); c.stroke();
      c.strokeStyle = '#e6def5'; c.lineWidth = 1; c.beginPath(); c.moveTo(92 + Math.cos(-1.2) * 26, LH - 70 + Math.sin(-1.2) * 26); c.lineTo(92 + Math.cos(1.2) * 26, LH - 70 + Math.sin(1.2) * 26); c.stroke();
      for (const it of items) {
        if (it.type === 'bat') { if (it.dead) continue; const f = Math.sin(it.ph) * 8; c.fillStyle = '#1a1020'; c.beginPath(); c.ellipse(it.x, it.y, 9, 7, 0, 0, TAU); c.fill(); [-1, 1].forEach(s2 => { c.beginPath(); c.moveTo(it.x + s2 * 6, it.y - 2); c.quadraticCurveTo(it.x + s2 * 18, it.y - 12 - f, it.x + s2 * 25, it.y + 2 - f * 0.5); c.quadraticCurveTo(it.x + s2 * 16, it.y + 2, it.x + s2 * 6, it.y + 3); c.fill(); }); c.fillStyle = '#d58bff'; c.beginPath(); c.arc(it.x - 3, it.y - 1, 1.8, 0, TAU); c.fill(); continue; }
        drawHeart(it);
      }
      for (const a of arrows) { const k = Math.min(1, a.t / 0.08), x = a.x0 + (a.x - a.x0) * k, y = a.y0 + (a.y - a.y0) * k, ang = Math.atan2(a.y - a.y0, a.x - a.x0); c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = '#e6def5'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-22, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#c4243a'; c.beginPath(); c.moveTo(4, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.fill(); c.restore(); }
    };
    G.hudExtra = () => {
      const c = A.c, w = 160, x = A.LW / 2 - w / 2;
      A.rr(x, 42, w, 7, 3.5, 'rgba(0,0,0,0.5)'); A.rr(x, 42, w * (left / DUR), 7, 3.5, left < 10 ? '#ff4a5a' : '#ff8fa8');
      if (combo >= 5) A.txt(`СЕРИЯ ${combo} · ×${mult()}`, A.LW / 2, 60, `8px ${A.PS}`, '#ffd34d', 'center', true);
      A.txt(`${Math.ceil(left)} с`, x + w + 18, 46, `700 10px ${A.RB}`, '#fff');
      void c;
    };
    G.pointer = (kind, x, y) => { if (kind === 'down') shoot(x, y); };
    G.key = () => false;
    G.resultLines = () => [`Попаданий: ${G.stats.hits} · лучшая серия: ${best}`, G.stats.reason === 'lives' ? 'Разбил{|а} три целых сердца' : 'Время вышло — Альбина ушла злая'];
    return G;
  },
});
