// «Ритм Yarrooww?»: три дорожки, ноты летят к кругам слева — жми в такт. Mayz2y — соперница по очкам.
// Треки: «знаю» (настоящий трек, разметка по ударам) и два синтезированных бита.
(() => {
  const SONGS = {
    znayu: { name: '«знаю» — Yarrooww?', file: 'audio/znayu.mp3', len: 23.3, bpm: 101, travel: 1.5, rival: 0.72,
      notes: [[0.929,2],[1.324,2],[1.916,0],[2.31,0],[2.902,2],[3.297,1],[3.68,2],[4.087,0],[4.481,0],[4.795,0],[5.468,1],[6.06,1],[6.653,0],[7.117,0],[7.593,2],[7.906,2],[8.197,2],[8.626,0],[9.218,1],[9.764,1],[10.403,0],[10.797,2],[11.146,0],[11.459,0],[11.784,1],[12.074,1],[12.376,2],[12.678,1],[12.968,1],[13.491,0],[13.955,1],[14.35,2],[14.919,1],[15.534,1],[15.929,1],[16.393,0],[16.718,0],[17.113,1],[17.508,2],[17.81,0],[18.297,2],[18.692,2],[19.087,0],[19.435,1],[19.818,2],[20.271,1],[20.666,2],[20.968,2],[21.258,1],[21.85,0],[22.245,0]] },
    beat: { name: 'Danchik Beat', bpm: 92, bars: 16, travel: 1.7, rival: 0.7 },
    anon: { name: 'Анон-15 Remix', bpm: 128, bars: 20, travel: 1.25, rival: 0.78 },
  };
  // разметка синтезированных треков: та же сетка, по которой играет звук
  function synthChart(id) {
    const S = SONGS[id], st = 60 / S.bpm / 4, out = [];
    for (let bar = 0; bar < S.bars; bar++) for (let s = 0; s < 16; s++) {
      const t = 1 + (bar * 16 + s) * st;
      if (id === 'beat') {
        if (bar < 2) { if (s === 0) out.push([t, 2]); if (s === 8) out.push([t, 1]); continue; }
        if (s === 0 || s === 10) out.push([t, 2]); else if (s === 4 || s === 12) out.push([t, 1]); else if (bar % 2 && (s === 7 || s === 14)) out.push([t, 0]);
      } else {
        if (bar < 2) { if (s % 4 === 0) out.push([t, s % 8 ? 1 : 2]); continue; }
        if (s === 0 || s === 8) out.push([t, 2]); else if (s === 4 || s === 12) out.push([t, 1]);
        else if (s % 4 === 2 && (bar % 4 !== 3 || s !== 14)) out.push([t, 0]);
        else if (bar % 4 === 3 && (s === 14 || s === 15)) out.push([t, s === 14 ? 0 : 1]);
      }
    }
    return out;
  }
  SONGS.beat.notes = synthChart('beat'); SONGS.beat.len = 1 + SONGS.beat.bars * 16 * (60 / 92 / 4);
  SONGS.anon.notes = synthChart('anon'); SONGS.anon.len = 1 + SONGS.anon.bars * 16 * (60 / 128 / 4);
  let fileBuf = null, fileLoading = null;

  GAMES.register({
    id: 'rhythm', title: 'РИТМ YARROOWW?', host: 'mayz2y', color: '#ff5fa8', unit: 'оч',
    options: [{ id: 'znayu', label: '«ЗНАЮ»', sub: 'Yarrooww? · средне' }, { id: 'beat', label: 'DANCHIK BEAT', sub: 'легко' }, { id: 'anon', label: 'АНОН-15 REMIX', sub: 'сложно' }],
    story: 'Mayz2y вызывает тебя на ритм-баттл под треки Yarrooww?. Попадай в такт и набери больше очков, чем она!',
    rules: 'Ноты летят к кругам слева. Верхняя дорожка — W / ↑ / J, средняя — D / → / K / Пробел, нижняя — S / ↓ / L. Точное попадание — больше очков, серия умножает счёт.',
    rulesTouch: 'Ноты летят к кругам слева. Нажимай на свою дорожку (верх, середина, низ), когда нота в круге. Точное попадание — больше очков, серия умножает счёт. Включи звук!',
    endLines: { lo: ['Реванш? Я всегда готова.', 'Под этот трек я танцую лучше всех. Пока что.', 'Ритм — это не твоё. Пока что.', 'Слушай трек, а не свои мысли, {name}.'], hi: ['Ладно, ритм у тебя есть. Немножко.', 'Это… честно было круто. Но я всё равно круче, {name}.', 'Ты меня обошл{|а}?! Требую реванш!'] },
    coins: (score, g) => Math.min(120, Math.floor(score / 400) + (g.win ? 20 : 0)),
    make(A, opt) {
      const song = SONGS[opt] || SONGS.znayu, songId = SONGS[opt] ? opt : 'znayu';
      const { TAU } = A;
      const G = { score: 0, over: false, win: false, stats: { perfect: 0, great: 0, good: 0, miss: 0, maxCombo: 0, song: songId } };
      const LANES = [130, 200, 270], COLS = ['#ff5fa8', '#ffd34d', '#4ac0ff'], HX = 116;
      const notes = song.notes.map(([t, l]) => ({ t, l, hit: 0, miss: false }));
      let ac = null, master = null, an = null, freq = null, t0 = 0, started = false, waiting = false, combo = 0, judge = null, press = [0, 0, 0], src = null, ended = false;
      const mult = () => Math.min(3, 1 + Math.floor(combo / 10) * 0.5);
      // максимум очков и цель соперницы
      let maxScore = 0; { let cb = 0; notes.forEach(() => { cb++; maxScore += 300 * Math.min(3, 1 + Math.floor(cb / 10) * 0.5); }); }
      const target = Math.round(maxScore * song.rival);
      try {
        const AC = window.AudioContext || window.webkitAudioContext; ac = new AC();
        master = ac.createGain(); master.gain.value = (window.SFX && SFX.isMuted()) ? 0 : 0.9;
        an = ac.createAnalyser(); an.fftSize = 64; freq = new Uint8Array(an.frequencyBinCount);
        master.connect(an); an.connect(ac.destination);
        if (ac.state === 'suspended') ac.resume();
      } catch (e) { ac = null; }
      if (song.file && ac && !fileBuf) fileLoading = fileLoading || fetch(song.file).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej))).then(b => { fileBuf = b; return b; }).catch(() => null);
      const now = () => ac ? ac.currentTime - t0 : (performance.now() / 1000 - t0);
      // ---------- синтез бита ----------
      function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
      let noiseBuf = null;
      function noise(t, d, peak, type, f) {
        if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
        const s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const g = ac.createGain(); env(g, t, 0.003, peak, d); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.05);
      }
      function tone(type, f, t, d, peak, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, 0.004, peak, d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05); }
      function scheduleSynth(start) {
        const st = 60 / song.bpm / 4, dark = songId === 'anon';
        const mel = dark ? [57, 0, 60, 57, 63, 0, 62, 0, 57, 0, 60, 0, 55, 0, 58, 0] : [64, 0, 67, 0, 69, 0, 67, 64, 62, 0, 64, 0, 60, 0, 0, 0];
        const bass = dark ? [33, 33, 36, 31] : [40, 40, 43, 38];
        for (let bar = 0; bar < song.bars; bar++) for (let s = 0; s < 16; s++) {
          const t = start + 1 + (bar * 16 + s) * st;
          const kick = dark ? s % 4 === 0 : (s === 0 || s === 6 || s === 10), snare = s === 4 || s === 12;
          if (kick) tone('sine', 140, t, 0.25, 0.9, 40);
          if (snare && bar >= (dark ? 0 : 0)) noise(t, 0.16, 0.4, 'highpass', 1600);
          if (s % 2 === 0 || dark) noise(t, 0.03, dark ? 0.08 : 0.1, 'highpass', 7000);
          if (s === 0) { const f = 440 * Math.pow(2, (bass[bar % 4] - 69) / 12); tone('sawtooth', f, t, st * 14, 0.12); tone('sine', f / 2, t, st * 14, 0.18); }
          const m = mel[s]; if (m && bar >= 2 && (dark || bar % 2)) { const f = 440 * Math.pow(2, (m - 69) / 12); tone(dark ? 'square' : 'triangle', f, t, st * 1.6, dark ? 0.06 : 0.1); }
        }
      }
      function startAudio() {
        if (!ac) { t0 = performance.now() / 1000 + 1.2; started = true; return; }
        t0 = ac.currentTime + 1.2;
        if (song.file) { if (!fileBuf) { waiting = true; return; } src = ac.createBufferSource(); src.buffer = fileBuf; src.connect(master); src.start(t0); }
        else scheduleSynth(t0);
        started = true; waiting = false;
      }
      G.begin = () => {
        startAudio();
        if (waiting && fileLoading) fileLoading.then(() => { if (!G.over) startAudio(); });
        A.say('mayz2y', `Моя цель — ${target} очков. Попробуй обойти, {name}!`, 3);
        if (window.SFX && SFX.isMuted()) A.floatText(A.LW / 2, 100, 'Звук выключен — включи в профиле!', '#ffd34d');
      };
      function hitLane(l) {
        press[l] = 0.12; if (!started) return;
        const st = now(); let best = null, bd = 1;
        for (const n of notes) { if (n.hit || n.miss || n.l !== l) continue; const d = Math.abs(n.t - st); if (d < bd) { bd = d; best = n; } }
        if (!best || bd > 0.16) { judge = { s: 'МИМО', col: '#8a80a0', t: 0.5, l }; return; }
        const kind = bd < 0.055 ? 'perfect' : bd < 0.1 ? 'great' : 'good';
        best.hit = 0.01; combo++; G.stats[kind]++; G.stats.maxCombo = Math.max(G.stats.maxCombo, combo);
        G.score += Math.round((kind === 'perfect' ? 300 : kind === 'great' ? 200 : 100) * mult());
        judge = { s: kind === 'perfect' ? 'ИДЕАЛЬНО' : kind === 'great' ? 'ОТЛИЧНО' : 'НОРМ', col: kind === 'perfect' ? '#ffd34d' : kind === 'great' ? '#5fe3a1' : '#8fd3ff', t: 0.5, l };
        A.burst(HX, LANES[l], { n: kind === 'perfect' ? 14 : 8, col: [COLS[l], '#fff'], shape: 'spark', speed: 150, grav: 0, life: 0.35 });
        if (combo === 30) A.say('mayz2y', 'Серия 30?! Ладно, ты неплох{|а}.', 2.2);
        if (combo === 60) A.say('danchik', 'Шестьдесят подряд! Вот это мой фанат.', 2.2);
      }
      G.update = dt => {
        for (let i = 0; i < 3; i++) press[i] = Math.max(0, press[i] - dt);
        if (judge) { judge.t -= dt; if (judge.t <= 0) judge = null; }
        if (!started) return;
        const st = now();
        for (const n of notes) {
          if (n.hit) n.hit += dt;
          if (!n.hit && !n.miss && st - n.t > 0.16) { n.miss = true; G.stats.miss++; if (combo >= 10) A.floatText(HX + 40, LANES[n.l], 'серия сброшена', '#b9aed0', 10); combo = 0; judge = { s: 'ПРОМАХ', col: '#ff6a7a', t: 0.5, l: n.l }; }
        }
        if (st > song.len + 0.6 && !ended) { ended = true; G.win = G.score >= target; G.over = true; }
      };
      G.draw = () => {
        const c = A.c, LW = A.LW, LH = A.LH, st = started ? now() : -1;
        const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#1a0a2a'); g.addColorStop(1, '#0a0412'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
        // прожекторы
        const beat = started ? Math.max(0, Math.cos(st * Math.PI * 2 * song.bpm / 60)) : 0;
        [[LW * 0.3, '#ff5fa8'], [LW * 0.7, '#4ac0ff']].forEach(([x, col], i) => { c.save(); c.globalAlpha = 0.08 + beat * 0.08; c.fillStyle = col; c.beginPath(); const a = Math.sin(A.T * 0.6 + i * 2) * 0.5; c.moveTo(x, -10); c.lineTo(x + Math.sin(a) * 300 - 80, LH); c.lineTo(x + Math.sin(a) * 300 + 80, LH); c.closePath(); c.fill(); c.restore(); });
        // эквалайзер
        if (an) { an.getByteFrequencyData(freq); const n = 24, bw = LW / n; for (let i = 0; i < n; i++) { const v = freq[Math.floor(i * freq.length / n)] / 255; c.fillStyle = COLS[i % 3]; c.globalAlpha = 0.18; c.fillRect(i * bw + 2, LH - v * 120, bw - 4, v * 120); } c.globalAlpha = 1; }
        c.save(); c.globalAlpha = 0.12; A.txt('YARROOWW?', LW / 2 + 40, 62, `34px "Luckiest Guy", ${A.RB}`, '#ff5fa8'); c.restore();
        // дорожки
        LANES.forEach((y, l) => {
          c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(HX, y - 24, LW - HX, 48);
          c.strokeStyle = COLS[l]; c.globalAlpha = 0.35; c.lineWidth = 2; c.beginPath(); c.moveTo(HX, y); c.lineTo(LW, y); c.stroke(); c.globalAlpha = 1;
          const p = press[l] > 0;
          c.save(); if (p) { c.shadowColor = COLS[l]; c.shadowBlur = 20; }
          c.beginPath(); c.arc(HX, y, 22, 0, TAU); c.fillStyle = p ? COLS[l] : 'rgba(20,10,30,0.9)'; c.fill(); c.lineWidth = 3; c.strokeStyle = COLS[l]; c.stroke(); c.restore();
          A.txt(A.coarse ? ['ВЕРХ', 'СЕР.', 'НИЗ'][l] : ['W', 'D', 'S'][l], HX, y + 1, `7px ${A.PS}`, p ? '#1a1020' : COLS[l]);
        });
        // ноты
        const speed = (LW - HX) / song.travel;
        for (const n of notes) {
          if (n.miss && st - n.t > 0.5) continue;
          const x = HX + (n.t - st) * speed; if (x > LW + 30) continue;
          const y = LANES[n.l];
          if (n.hit) { c.save(); c.globalAlpha = Math.max(0, 1 - n.hit * 4); c.strokeStyle = COLS[n.l]; c.lineWidth = 3; c.beginPath(); c.arc(HX, y, 22 + n.hit * 80, 0, TAU); c.stroke(); c.restore(); continue; }
          c.save(); c.globalAlpha = n.miss ? 0.35 : 1; c.shadowColor = COLS[n.l]; c.shadowBlur = 12;
          c.beginPath(); c.arc(x, y, 17, 0, TAU); c.fillStyle = COLS[n.l]; c.fill(); c.shadowBlur = 0; c.lineWidth = 2.5; c.strokeStyle = A.OUT; c.stroke();
          A.txt('♪', x, y + 1, `900 16px ${A.RB}`, '#1a1020'); c.restore();
        }
        // танцующий игрок и Mayz2y
        A.drawPlayer(52, LH - 6 - beat * 6, 66, { t: st * 2 });
        A.drawNPC('mayz2y', LW - 44, LH - 4 - (1 - beat) * 5, 70);
        if (judge) { c.save(); c.globalAlpha = Math.min(1, judge.t * 3); A.txt(judge.s, HX + 70, LANES[judge.l] - 30, `9px ${A.PS}`, judge.col, 'center', true); c.restore(); }
        if (combo >= 5) A.txt(`СЕРИЯ ${combo}  ×${mult()}`, LW / 2 + 40, 92, `10px ${A.PS}`, '#fff', 'center', true);
        if (waiting) A.txt('Загрузка трека…', LW / 2, LH / 2, `10px ${A.PS}`, '#ffd34d', 'center', true);
      };
      G.hudExtra = () => {
        const c = A.c, x = A.LW - 168, st = started ? Math.max(0, now()) : 0, k = Math.min(1, st / song.len);
        A.rr(x, 8, 156, 30, 10, 'rgba(16,8,20,0.75)', '#4a3a66', 1.5);
        if (window.CHARS) { c.save(); c.beginPath(); c.arc(x + 15, 23, 11, 0, TAU); c.clip(); CHARS.avatar(c, 'mayz2y', x + 15, 23, 11, { t: A.T }); c.restore(); }
        A.txt(`Mayz2y: ${Math.round(target * k)}`, x + 30, 18, `700 10px ${A.RB}`, '#ffc2dc', 'left');
        A.rr(x + 30, 27, 116, 5, 2.5, 'rgba(255,255,255,0.15)'); A.rr(x + 30, 27, 116 * Math.min(1, G.score / target), 5, 2.5, G.score >= target ? '#5fe3a1' : '#ff5fa8');
        A.rr(50, 40, A.LW - 100, 3, 1.5, 'rgba(255,255,255,0.12)'); A.rr(50, 40, (A.LW - 100) * k, 3, 1.5, '#ff5fa8');
      };
      const laneAt = y => y < 165 ? 0 : y < 235 ? 1 : 2;
      G.pointer = (kind, x, y) => { if (kind === 'down') hitLane(laneAt(y)); };
      const KM = { KeyW: 0, ArrowUp: 0, KeyJ: 0, KeyD: 1, ArrowRight: 1, KeyK: 1, Space: 1, KeyS: 2, ArrowDown: 2, KeyL: 2 };
      G.key = (code, down, e) => { if (!(code in KM)) return false; if (down && !(e && e.repeat)) hitLane(KM[code]); };
      G.pause = p => { if (!ac) return; try { p ? ac.suspend() : ac.resume(); } catch (e) {} };
      G.stop = () => { try { if (src) src.stop(); } catch (e) {} try { if (ac) ac.close(); } catch (e) {} ac = null; };
      G.resultLines = () => {
        const tot = notes.length, acc = Math.round(((G.stats.perfect + G.stats.great * 0.75 + G.stats.good * 0.4) / tot) * 100);
        const grade = acc >= 95 ? 'S' : acc >= 85 ? 'A' : acc >= 70 ? 'B' : acc >= 50 ? 'C' : 'D';
        G.stats.grade = grade; G.stats.acc = acc;
        return [`${song.name} · точность ${acc}% · оценка ${grade}`, `Лучшая серия: ${G.stats.maxCombo} · идеально: ${G.stats.perfect}`, G.win ? 'Mayz2y повержена!' : `Mayz2y набрала ${target}. Реванш?`];
      };
      return G;
    },
  });
})();
