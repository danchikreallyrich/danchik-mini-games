// «Прятки с Аноном»: тёмный дом, собери кассеты с треком Данчика и выберись. Анон-15 патрулирует и видит конусом,
// в шкафах можно спрятаться, кот Zhibek мяукает и выдаёт тебя. 3 комнаты.
(() => {
  // # стена, . пол, P старт, A Анон, K кассета, W шкаф, C кот, E выход (открывается, когда собраны все кассеты)
  // левый нижний и правый нижний углы — стены: там на телефоне кнопки
  const LEVELS = [
    { map: [
      '####################',
      '#P....#.....W.....##',
      '#.....#.....#.....K#',
      '#..W..#..A..#......#',
      '#.....#.....###.####',
      '#..K...............E',
      '#.....####.##...C..#',
      '####.......#.......#',
      '####..W....#..K..###',
      '####.......#.....###',
      '####################'], route: [[9, 3], [9, 5], [15, 5], [15, 7], [9, 7], [4, 5], [9, 5]], k: 1 },
    { map: [
      '####################',
      '#P..#......#......K#',
      '#...#..W...#...#...#',
      '#...#......#...#...#',
      '#...####.###...#.W.#',
      '#K.......A.....#...E',
      '####.###...#####...#',
      '####.#.....#.....C.#',
      '####.#.K...#..W..###',
      '####...W...#...K.###',
      '####################'], route: [[9, 5], [3, 5], [9, 5], [9, 8], [6, 9], [9, 7], [13, 3], [17, 2], [18, 6], [13, 7], [9, 5]], k: 1.12 },
    { map: [
      '####################',
      '#P.#....K....#.....#',
      '#..#.###.###.#.###.#',
      '#..#.#.....#.#.#K#.#',
      '#....#.W.C.#...#.#.#',
      '##.###..A..###.#.#.E',
      '#K..#.......#..C...#',
      '####..###.###.####.#',
      '####.W..#.K.#..W.###',
      '####....#...#..K.###',
      '####################'], route: [[8, 5], [8, 1], [12, 1], [14, 4], [18, 1], [18, 6], [14, 6], [10, 8], [5, 7], [4, 4], [8, 5]], k: 1.25 },
  ];
  const TS = 32, COLS = 20, ROWS = 11;

  GAMES.register({
    id: 'hide', title: 'ПРЯТКИ С АНОНОМ', host: 'anon15', color: '#ff4a5a', unit: 'оч', pad: true,
    story: 'Анон-15 спрятал кассеты с новым треком Данчика в своём тёмном доме. Найди их все и выберись — но не попадайся ему на глаза!',
    rules: 'WASD / стрелки — ходить. Собери все кассеты, тогда откроется выход. Красный конус — куда смотрит Анон. Пробел или E у шкафа — спрятаться. Кот Zhibek мяукает и выдаёт тебя.',
    rulesTouch: 'Кнопки-стрелки — ходить. Собери все кассеты, тогда откроется выход. Красный конус — куда смотрит Анон. У шкафа нажми «СПРЯТАТЬСЯ». Кот Zhibek мяукает и выдаёт тебя.',
    endLines: { lo: ['Я найду тебя. Всегда нахожу.', 'Кассеты Данчика останутся у меня. Пока что.', 'В шкафу, говоришь, прятал{ся|ась}? Запомню.', 'Мой дом — мои правила, {name}.'], hi: ['Ты… забрал{|а} все кассеты? Невозможно.', 'Ладно, {name}. В этот раз ты победил{|а}. В этот раз.'] },
    coins: (score, g) => Math.floor(score / 50) + (g.win ? 30 : 0),
    make(A) {
      const { clamp, dist, TAU, rnd } = A;
      const G = { score: 0, over: false, win: false, lives: 2, maxLives: 2, stats: { rooms: 0, cassettes: 0 } };
      let lvl = 0, grid, keys = [], cats = [], wards = [], exit = null, total = 0, got = 0, roomT = 0, t = 0, trans = { t: 1.6, text: 'КОМНАТА 1' }, scare = 0;
      const P = { x: 0, y: 0, face: 0, hidden: null, walk: 0, moving: false };
      const N = { x: 0, y: 0, face: 0, state: 'patrol', wp: 0, path: [], pathT: 0, seenT: 0, last: null, searchT: 0, sayT: 0, sp: 1 };
      const kb = {};
      let ox = 0;
      const tc = (cx, cy) => ({ x: cx * TS + TS / 2, y: cy * TS + TS / 2 });
      const cell = (x, y) => [Math.floor(x / TS), Math.floor(y / TS)];
      const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) ? '#' : grid[cy][cx];
      const solidP = (cx, cy) => { const ch = at(cx, cy); return ch === '#' || ch === 'W' || (ch === 'E' && got < total); };
      const solidN = (cx, cy) => { const ch = at(cx, cy); return ch === '#' || ch === 'W' || ch === 'E'; };
      function load(i) {
        const L = LEVELS[i]; grid = L.map.map(r => r.split('')); keys = []; cats = []; wards = []; got = 0; roomT = 0;
        grid.forEach((row, cy) => row.forEach((ch, cx) => {
          if (ch === 'P') { Object.assign(P, tc(cx, cy)); P.sx = P.x; P.sy = P.y; grid[cy][cx] = '.'; }
          if (ch === 'A') { Object.assign(N, tc(cx, cy)); N.sx = N.x; N.sy = N.y; grid[cy][cx] = '.'; }
          if (ch === 'K') { keys.push({ ...tc(cx, cy), got: false }); grid[cy][cx] = '.'; }
          if (ch === 'C') { cats.push({ ...tc(cx, cy), t: 0 }); grid[cy][cx] = '.'; }
          if (ch === 'W') wards.push({ ...tc(cx, cy), cx, cy });
          if (ch === 'E') exit = { ...tc(cx, cy), cx, cy };
        }));
        total = keys.length; N.sp = L.k; resetN(); P.hidden = null;
      }
      function resetN() { N.x = N.sx; N.y = N.sy; N.state = 'patrol'; N.wp = 0; N.path = []; N.seenT = 0; N.last = null; }
      // путь по клеткам (поиск в ширину)
      function bfs(fx, fy, tx, ty) {
        const [sx, sy] = cell(fx, fy), [gx, gy] = cell(tx, ty); if (solidN(gx, gy)) return [];
        const prev = new Map(), key = (x, y) => y * COLS + x, q = [[sx, sy]]; prev.set(key(sx, sy), null);
        while (q.length) { const [x, y] = q.shift(); if (x === gx && y === gy) break; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (!solidN(nx, ny) && !prev.has(key(nx, ny))) { prev.set(key(nx, ny), [x, y]); q.push([nx, ny]); } }); }
        if (!prev.has(key(gx, gy))) return [];
        const path = []; let cur = [gx, gy]; while (cur) { path.unshift(tc(cur[0], cur[1])); cur = prev.get(key(cur[0], cur[1])); }
        path.shift(); if (path.length) { path[path.length - 1] = { x: tx, y: ty }; } return path;
      }
      function los(ax, ay, bx, by) { const d = dist(ax, ay, bx, by), n = Math.ceil(d / 8); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n, [cx, cy] = cell(x, y); const ch = at(cx, cy); if (ch === '#' || ch === 'W') return false; } return true; }
      function movePlayer(dx, dy, dt) {
        const sp = 98, r = 9;
        const tryMove = (nx, ny) => { for (const [ex, ey] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const [cx, cy] = cell(nx + ex, ny + ey); if (solidP(cx, cy)) return false; } return true; };
        const nx = P.x + dx * sp * dt, ny = P.y + dy * sp * dt;
        if (tryMove(nx, P.y)) P.x = nx; if (tryMove(P.x, ny)) P.y = ny;
      }
      function nearWard() { let best = null, bd = 34; for (const w of wards) { const d = dist(P.x, P.y, w.x, w.y); if (d < bd) { bd = d; best = w; } } return best; }
      function toggleHide() {
        if (P.hidden) { P.x = P.hidden.ox; P.y = P.hidden.oy; P.hidden = null; A.sfx('doors'); return; }
        const w = nearWard(); if (!w) return;
        if (N.state === 'chase' && dist(N.x, N.y, P.x, P.y) < 46) { caught(); return; }
        P.hidden = { w, ox: P.x, oy: P.y }; A.sfx('doors'); A.floatText(w.x + ox, w.y - 20, 'тсс…', '#b9aed0', 11);
        if (N.state === 'chase') { N.state = 'alert'; N.last = { x: w.x, y: w.y + TS }; N.path = []; }
      }
      function caught() {
        if (scare) return;
        G.lives--; scare = 1; A.sfx('scare'); A.vib([80, 40, 160]); A.shake(14); A.flash('120,0,20', 0.9);
        if (G.lives <= 0) G.stats.reason = 'caught';
      }
      function sayN(s) { if (N.sayT <= 0) { N.sayT = 6; A.say('anon15', s, 2.2); } }
      G.begin = () => { load(0); trans = { t: 1.6, text: 'КОМНАТА 1' }; A.say('danchik', 'Кассеты с моим треком у Анона! Выручай, {name}.', 3); };
      load(0);
      G.update = dt => {
        t += dt; N.sayT -= dt;
        if (scare) { scare -= dt * 0.9; if (scare <= 0) { scare = 0; if (G.lives <= 0) { G.over = true; return; } P.x = P.sx; P.y = P.sy; P.hidden = null; resetN(); A.say('peri', 'Я вытащила тебя! Ещё одна попытка — осторожнее.', 2.5); } return; }
        if (trans) { trans.t -= dt; if (trans.t <= 0) trans = null; return; }
        roomT += dt;
        // игрок
        const PAD = window.PAD || {};
        let dx = ((kb.r || PAD.r) ? 1 : 0) - ((kb.l || PAD.l) ? 1 : 0), dy = ((kb.d || PAD.d) ? 1 : 0) - ((kb.u || PAD.u) ? 1 : 0);
        const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        P.moving = !P.hidden && l > 0;
        if (P.moving) { movePlayer(dx, dy, dt); P.walk += dt; P.face = Math.atan2(dy, dx); }
        // кассеты
        for (const k of keys) if (!k.got && dist(k.x, k.y, P.x, P.y) < 18) {
          k.got = true; got++; G.score += 100; G.stats.cassettes++; A.sfx('key'); A.floatText(k.x + ox, k.y - 16, `кассета ${got}/${total}`, '#ffd34d', 12);
          A.burst(k.x + ox, k.y, { n: 12, col: ['#ffd34d', '#fff'], shape: 'spark', speed: 120, grav: 0, life: 0.5 });
          if (got === total) { A.sfx('doors'); A.say('danchik', 'Все кассеты! Выход открыт — беги!', 2.5); }
        }
        // выход
        if (got === total && exit && dist(exit.x, exit.y, P.x, P.y) < 22) {
          G.stats.rooms++; G.score += 1000 + Math.max(0, Math.round(300 - roomT * 3)); A.sfx('win');
          if (lvl >= LEVELS.length - 1) { G.win = true; G.over = true; return; }
          lvl++; load(lvl); trans = { t: 1.8, text: `КОМНАТА ${lvl + 1}` };
          A.say('anon15', lvl === 1 ? 'Это была разминка. Дальше будет темнее.' : 'Последняя комната. Отсюда ещё никто не выходил.', 3);
          return;
        }
        // кот Zhibek
        for (const ct of cats) { ct.t -= dt; if (!P.hidden && ct.t <= 0 && dist(ct.x, ct.y, P.x, P.y) < 46) { ct.t = 4; A.sfx('meow'); A.floatText(ct.x + ox, ct.y - 22, 'МЯУ!', '#ffd34d', 12); if (N.state !== 'chase') { N.state = 'alert'; N.last = { x: ct.x, y: ct.y }; N.path = []; } if (rnd() < 0.5) A.say('zhibek', 'Мой котик тебя выдал, {name}!', 2); } }
        // Анон: видит ли игрока
        const d = dist(N.x, N.y, P.x, P.y);
        let sees = false;
        if (!P.hidden) {
          let da = Math.atan2(P.y - N.y, P.x - N.x) - N.face; da = Math.atan2(Math.sin(da), Math.cos(da));
          if ((d < 150 && Math.abs(da) < 0.75 && los(N.x, N.y, P.x, P.y)) || (d < 38 && P.moving)) sees = true;
        }
        if (sees) { if (N.state !== 'chase') { A.sfx('warn'); sayN(A.pick(['Я тебя вижу, {name}.', 'Попал{ся|ась}!', 'Куда собрал{ся|ась}?'])); } N.state = 'chase'; N.seenT = 0; N.last = { x: P.x, y: P.y }; }
        else if (N.state === 'chase') { N.seenT += dt; if (N.seenT > 1.6) { N.state = 'alert'; N.path = []; sayN('Где же ты прячешься…'); } }
        const sp = (N.state === 'chase' ? 104 : N.state === 'alert' ? 76 : 56) * N.sp;
        N.pathT -= dt;
        let goal = null;
        if (N.state === 'chase') goal = { x: P.x, y: P.y };
        else if (N.state === 'alert') goal = N.last;
        else { const w = LEVELS[lvl].route[N.wp % LEVELS[lvl].route.length]; goal = tc(w[0], w[1]); }
        if (N.state === 'search') { N.searchT -= dt; N.face += dt * 2.2; if (N.searchT <= 0) { N.state = 'patrol'; N.path = []; } }
        else if (goal) {
          if (N.pathT <= 0 || !N.path.length) { N.path = bfs(N.x, N.y, goal.x, goal.y); N.pathT = N.state === 'chase' ? 0.25 : 1; }
          const nx = N.path[0];
          if (nx) {
            const ddx = nx.x - N.x, ddy = nx.y - N.y, dd = Math.hypot(ddx, ddy);
            if (dd < 3) N.path.shift(); else { N.x += ddx / dd * sp * dt; N.y += ddy / dd * sp * dt; const fa = Math.atan2(ddy, ddx); let df = fa - N.face; df = Math.atan2(Math.sin(df), Math.cos(df)); N.face += df * Math.min(1, dt * 8); }
          } else if (N.state === 'alert') { N.state = 'search'; N.searchT = 2.4; }
          else if (N.state === 'patrol') { N.wp++; N.path = []; }
        }
        if (N.state === 'patrol' && goal && dist(N.x, N.y, goal.x, goal.y) < 6) { N.wp++; N.path = []; }
        if (!P.hidden && d < 18) caught();
        G.score = Math.max(G.score, 0);
      };
      G.draw = () => {
        const c = A.c, LW = A.LW, LH = A.LH; ox = Math.round((LW - COLS * TS) / 2);
        c.fillStyle = '#05030a'; c.fillRect(0, 0, LW, LH);
        c.save(); c.translate(ox, 4);
        // пол и стены
        for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
          const ch = grid[cy][cx], x = cx * TS, y = cy * TS;
          if (ch === '#') { c.fillStyle = '#2a2233'; c.fillRect(x, y, TS, TS); c.fillStyle = '#1a1422'; c.fillRect(x, y + TS - 6, TS, 6); }
          else { c.fillStyle = (cx + cy) % 2 ? '#3a2e2a' : '#41332e'; c.fillRect(x, y, TS, TS); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + TS / 2); c.lineTo(x + TS, y + TS / 2); c.stroke(); }
          if (ch === 'W') { A.rr(x + 3, y + 1, TS - 6, TS - 3, 3, '#5a3a24', A.OUT, 2); c.fillStyle = '#3a2416'; c.fillRect(x + TS / 2 - 1, y + 3, 2, TS - 7); c.fillStyle = '#ffd34d'; c.fillRect(x + TS / 2 - 5, y + 14, 2, 4); c.fillRect(x + TS / 2 + 3, y + 14, 2, 4); }
          if (ch === 'E') { const open = got >= total; A.rr(x + 4, y + 2, TS - 8, TS - 4, 3, open ? '#2fbf7a' : '#5a2a2a', A.OUT, 2); A.txt(open ? '→' : 'X', x + TS / 2, y + TS / 2, `700 14px ${A.RB}`, open ? '#06311c' : '#ff8a8a'); }
        }
        for (const k of keys) if (!k.got) { const b = Math.sin(t * 4 + k.x) * 2; A.rr(k.x - 9, k.y - 6 + b, 18, 12, 2, '#1a1020', '#ffd34d', 1.5); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(k.x - 4, k.y + b, 2.5, 0, TAU); c.arc(k.x + 4, k.y + b, 2.5, 0, TAU); c.fill(); }
        for (const ct of cats) { c.fillStyle = '#17131c'; c.beginPath(); c.ellipse(ct.x, ct.y + 4, 8, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(ct.x, ct.y - 5, 6, 0, TAU); c.fill(); }
        // Анон (виден только в свете) и игрок
        A.drawNPC('anon15', N.x, N.y + 12, 46, { t: t * 2 });
        if (!P.hidden) A.drawPlayer(P.x, P.y + 12, 34, { t: P.moving ? P.walk * 2.4 : t });
        c.restore();
        // темнота
        const lights = [];
        if (!P.hidden) lights.push({ x: P.x + ox, y: P.y + 4, r: 66 + Math.sin(t * 9) * 2 }); else lights.push({ x: P.hidden.w.x + ox, y: P.hidden.w.y + 4, r: 30, a: 0.6 });
        for (const k of keys) if (!k.got) lights.push({ x: k.x + ox, y: k.y + 4, r: 22, a: 0.7 });
        if (exit && got >= total) lights.push({ x: exit.x + ox, y: exit.y + 4, r: 46, a: 0.9 });
        A.darkness(lights, 0.93);
        c.save(); c.translate(ox, 4);
        // конус взгляда и глаза Анона поверх темноты
        c.save(); const cone = c.createRadialGradient(N.x, N.y, 6, N.x, N.y, 150); cone.addColorStop(0, N.state === 'chase' ? 'rgba(255,40,60,0.35)' : 'rgba(255,40,60,0.18)'); cone.addColorStop(1, 'rgba(255,40,60,0)');
        c.fillStyle = cone; c.beginPath(); c.moveTo(N.x, N.y); c.arc(N.x, N.y, 150, N.face - 0.75, N.face + 0.75); c.closePath(); c.fill(); c.restore();
        c.save(); c.shadowColor = '#ff1030'; c.shadowBlur = 10; c.fillStyle = '#ff2a3a'; const ex = Math.cos(N.face) * 3, ey = Math.sin(N.face) * 2;
        c.beginPath(); c.ellipse(N.x - 4 + ex, N.y - 18 + ey, 2.6, 1.4, 0.3, 0, TAU); c.ellipse(N.x + 4 + ex, N.y - 18 + ey, 2.6, 1.4, -0.3, 0, TAU); c.fill(); c.restore();
        if (N.state === 'chase') A.txt('!', N.x, N.y - 40, `14px ${A.PS}`, '#ff4a5a', 'center', true);
        if (N.state === 'alert' || N.state === 'search') A.txt('?', N.x, N.y - 40, `12px ${A.PS}`, '#ffd34d', 'center', true);
        for (const ct of cats) { c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(ct.x - 2.5, ct.y - 6, 1.6, 2, 0, 0, TAU); c.ellipse(ct.x + 2.5, ct.y - 6, 1.6, 2, 0, 0, TAU); c.fill(); }
        if (P.hidden) { c.fillStyle = '#fff'; c.beginPath(); c.arc(P.hidden.w.x - 3, P.hidden.w.y - 2, 1.5, 0, TAU); c.arc(P.hidden.w.x + 3, P.hidden.w.y - 2, 1.5, 0, TAU); c.fill(); }
        c.restore();
        // кнопка «спрятаться»
        const w = nearWard(), show = P.hidden || w;
        if (show) {
          const bx = LW - 58, by = LH - 58;
          c.save(); c.globalAlpha = 0.92; c.beginPath(); c.arc(bx, by, 34, 0, TAU); c.fillStyle = P.hidden ? '#2fbf7a' : '#ffd34d'; c.fill(); c.lineWidth = 3; c.strokeStyle = A.OUT; c.stroke(); c.restore();
          A.txt(P.hidden ? 'ВЫЙТИ' : 'СПРЯТ.', bx, by - 4, `7px ${A.PS}`, '#1a1020'); A.txt(A.coarse ? '' : 'Пробел', bx, by + 10, `700 8px ${A.RB}`, '#1a1020');
          hideBtn = { x: bx, y: by };
        } else hideBtn = null;
        if (scare > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(0.92, scare)})`; c.fillRect(0, 0, LW, LH); A.drawNPC('anon15', LW / 2, LH + 120 - (1 - scare) * 40, 380, { t: t * 4 }); }
        if (trans) { c.fillStyle = `rgba(5,3,10,${Math.min(0.85, trans.t)})`; c.fillRect(0, 0, LW, LH); A.txt(trans.text, LW / 2, LH / 2 - 10, `18px ${A.PS}`, '#ff6a7a', 'center', true); A.txt(`кассет: ${total}`, LW / 2, LH / 2 + 20, `700 12px ${A.RB}`, '#ffd34d', 'center', true); }
      };
      let hideBtn = null;
      G.hudExtra = () => { A.txt(`Комната ${lvl + 1}/3 · кассеты ${got}/${total}`, 56, 48, `700 10px ${A.RB}`, '#ffd34d', 'left', true); };
      G.pointer = (kind, x, y) => { if (kind === 'down' && hideBtn && dist(x, y, hideBtn.x, hideBtn.y) < 40) toggleHide(); };
      const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
      G.key = (code, down, e) => { if (KM[code]) { kb[KM[code]] = down; return; } if (down && !(e && e.repeat) && (code === 'Space' || code === 'KeyE' || code === 'Enter')) { toggleHide(); return; } return false; };
      G.pause = () => { for (const k in kb) kb[k] = false; };
      G.resultLines = () => [`Комнат пройдено: ${G.stats.rooms}/3 · кассет: ${G.stats.cassettes}`, G.win ? 'Ты выбрал{ся|ась} из дома Анона!' : 'Анон-15 нашёл тебя'];
      return G;
    },
  });
  GAMES.HIDE_LEVELS = LEVELS;
})();
