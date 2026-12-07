// Все звуки и музыка синтезируются кодом (Web Audio API), файлов нет.
window.SFX = (() => {
  let ctx = null, master = null, comp = null, noiseBuf = null;
  let ambient = null, boss = null, heart = null;
  let muted = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 20; comp.ratio.value = 6;
    master = ctx.createGain(); master.gain.value = 0.85;
    master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  const now = () => ctx.currentTime;
  const ok = () => ctx && !muted;

  function env(g, t, a, peak, dcy, end = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(end, t + a + dcy);
  }
  function osc(type, freq, t, dur, peak, dest = master, a = 0.005) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }
  function noise(t, dur, peak, filterType, freq, q = 1, dest = master, a = 0.005) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    const g = ctx.createGain(); env(g, t, a, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
    return { s, f, g };
  }
  function distCurve(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * Math.PI / 180 / (Math.PI + k * Math.abs(x)); }
    return c;
  }

  const api = {
    init,
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.85; },
    isMuted() { return muted; },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },

    click() { if (!ok()) return; const t = now(); osc('square', 880, t, 0.05, 0.08); osc('square', 1320, t + 0.03, 0.04, 0.05); },
    blip() { if (!ok()) return; const t = now(); osc('square', 600 + Math.random() * 300, t, 0.025, 0.025); },
    radio() { if (!ok()) return; const t = now(); noise(t, 0.25, 0.12, 'bandpass', 2200, 3); osc('sine', 1400, t, 0.06, 0.04); },
    step() { if (!ok()) return; const t = now(); noise(t, 0.06, 0.12, 'lowpass', 500, 1); osc('sine', 70, t, 0.06, 0.12); },
    key() { if (!ok()) return; const t = now(); [988, 1319, 1976].forEach((f, i) => osc('triangle', f, t + i * 0.07, 0.35, 0.16)); },
    hiss() { if (!ok()) return; const t = now(); const n = noise(t, 0.4, 0.15, 'highpass', 3000, 0.7, master, 0.02); n.f.frequency.exponentialRampToValueAtTime(6000, t + 0.4); },
    whoosh() { if (!ok()) return; const t = now(); const n = noise(t, 0.35, 0.18, 'bandpass', 400, 1.2, master, 0.05); n.f.frequency.exponentialRampToValueAtTime(2500, t + 0.35); },
    lane() { if (!ok()) return; const t = now(); const n = noise(t, 0.12, 0.1, 'bandpass', 900, 2, master, 0.01); n.f.frequency.exponentialRampToValueAtTime(1800, t + 0.12); },
    hit() {
      if (!ok()) return; const t = now();
      const o = osc('sawtooth', 160, t, 0.35, 0.3); o.frequency.exponentialRampToValueAtTime(40, t + 0.35);
      noise(t, 0.25, 0.3, 'lowpass', 900, 1);
    },
    ding() { if (!ok()) return; const t = now(); osc('sine', 1046, t, 1.2, 0.18); osc('sine', 1568, t, 0.9, 0.08); osc('sine', 784, t + 0.25, 1.4, 0.16); },
    doors() { if (!ok()) return; const t = now(); noise(t, 0.7, 0.08, 'bandpass', 300, 2, master, 0.1); osc('sine', 90, t, 0.7, 0.06, master, 0.1); },
    clunk() { if (!ok()) return; const t = now(); osc('square', 70, t, 0.2, 0.15); noise(t, 0.15, 0.2, 'lowpass', 700, 1); },
    warn() { if (!ok()) return; const t = now(); noise(t, 0.3, 0.14, 'bandpass', 1800, 4); const o = osc('square', 220, t, 0.25, 0.05); o.frequency.linearRampToValueAtTime(330, t + 0.25); },
    turn() { if (!ok()) return; const t = now(); const o = osc('sawtooth', 90, t, 0.6, 0.18, master, 0.02); o.frequency.exponentialRampToValueAtTime(55, t + 0.6); noise(t, 0.4, 0.1, 'bandpass', 600, 3); },
    shoot() { if (!ok()) return; const t = now(); const o = osc('triangle', 1400, t, 0.07, 0.045); o.frequency.exponentialRampToValueAtTime(700, t + 0.07); },
    tick() { if (!ok()) return; const t = now(); osc('square', 1900, t, 0.03, 0.05); },
    eyePop() {
      if (!ok()) return; const t = now();
      const o = osc('sawtooth', 500, t, 0.5, 0.25); o.frequency.exponentialRampToValueAtTime(60, t + 0.5);
      noise(t, 0.4, 0.3, 'bandpass', 1200, 1.5);
      osc('sine', 60, t, 0.5, 0.35);
    },
    slam() { if (!ok()) return; const t = now(); osc('sine', 55, t, 0.6, 0.5); noise(t, 0.45, 0.35, 'lowpass', 1200, 1); },
    charge() { if (!ok()) return; const t = now(); const o = osc('sawtooth', 200, t, 0.7, 0.08, master, 0.3); o.frequency.exponentialRampToValueAtTime(1200, t + 0.7); },
    laser() { if (!ok()) return; const t = now(); const o = osc('sawtooth', 1200, t, 0.35, 0.14); o.frequency.exponentialRampToValueAtTime(300, t + 0.35); noise(t, 0.3, 0.12, 'highpass', 2500, 1); },
    roar() {
      if (!ok()) return; const t = now();
      const ws = ctx.createWaveShaper(); ws.curve = distCurve(60); const g = ctx.createGain(); g.gain.value = 0.35;
      ws.connect(g); g.connect(master);
      [55, 58, 82, 87].forEach(f => { const o = osc('sawtooth', f, t, 1.6, 0.4, ws, 0.15); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 1.6); });
      const n = noise(t, 1.4, 0.3, 'bandpass', 300, 1, master, 0.1); n.f.frequency.exponentialRampToValueAtTime(120, t + 1.4);
    },
    scare() {
      if (!ok()) return; const t = now();
      const ws = ctx.createWaveShaper(); ws.curve = distCurve(120); const g = ctx.createGain(); g.gain.value = 0.55;
      ws.connect(g); g.connect(master);
      [220, 233, 311, 466, 622].forEach(f => { const o = osc('sawtooth', f, t, 0.9, 0.5, ws, 0.005); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.9); });
      const n = noise(t, 0.9, 0.6, 'bandpass', 2500, 0.8, master, 0.005); n.f.frequency.exponentialRampToValueAtTime(500, t + 0.9);
      osc('sine', 45, t, 1.0, 0.7);
    },
    win() {
      if (!ok()) return; const t = now();
      [523, 659, 784, 1046].forEach((f, i) => osc('triangle', f, t + i * 0.12, 1.4, 0.15));
      [262, 330, 392].forEach(f => osc('sine', f, t + 0.5, 2.2, 0.1, master, 0.3));
    },
    lose() { if (!ok()) return; const t = now(); [392, 349, 311, 262].forEach((f, i) => osc('square', f, t + i * 0.18, 0.3, 0.07)); },

    // Фоновый гул (эмбиент)
    ambientStart(level = 1) {
      if (!ctx) return; if (ambient) { ambient.g.gain.setTargetAtTime(0.18 * level, now(), 0.5); return; }
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 4; f.connect(g);
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 55;
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 55.8;
      const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 82.4;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 120;
      lfo.connect(lg); lg.connect(f.frequency);
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
      const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = 0.6;
      const ng = ctx.createGain(); ng.gain.value = 0.25; n.connect(nf); nf.connect(ng); ng.connect(f);
      [o1, o2, o3].forEach(o => o.connect(f));
      [o1, o2, o3, lfo, n].forEach(o => o.start());
      g.gain.setTargetAtTime(0.18 * level, now(), 1.0);
      ambient = { g, nodes: [o1, o2, o3, lfo, n] };
    },
    ambientStop() {
      if (!ambient) return; const a = ambient; ambient = null;
      a.g.gain.setTargetAtTime(0.0001, now(), 0.3);
      setTimeout(() => a.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 1500);
    },

    // Сердцебиение
    heartStart(bpm = 70) {
      if (!ctx) return; api.heartStop();
      const beat = () => { if (!ok()) return; const t = now(); osc('sine', 58, t, 0.16, 0.45); osc('sine', 52, t + 0.2, 0.18, 0.35); };
      beat(); heart = setInterval(beat, 60000 / bpm);
    },
    heartStop() { if (heart) { clearInterval(heart); heart = null; } },

    // Музыка босса: бочка, бас и диссонанс, темп растёт с фазой
    bossStart() {
      if (!ctx || boss) return;
      const out = ctx.createGain(); out.gain.value = 0.6; out.connect(master);
      boss = { out, bpm: 96, next: now() + 0.1, step: 0, timer: null };
      const bassNotes = [55, 55, 58.27, 55, 51.91, 55, 61.74, 58.27];
      const sched = () => {
        if (!boss) return;
        while (boss.next < now() + 0.15) {
          const t = boss.next, s = boss.step;
          if (ok()) {
            if (s % 2 === 0) { const o = osc('sine', 120, t, 0.25, 0.7, out, 0.002); o.frequency.exponentialRampToValueAtTime(40, t + 0.2); }
            if (s % 4 === 2) noise(t, 0.12, 0.25, 'highpass', 2000, 1, out);
            if (s % 2 === 1) noise(t, 0.03, 0.08, 'highpass', 7000, 1, out);
            const bn = bassNotes[Math.floor(s / 2) % bassNotes.length];
            const b = osc('sawtooth', bn, t, 0.22, 0.18, out, 0.01);
            if (s % 16 === 0) { [233.08, 246.94].forEach(f => osc('square', f, t, 0.9, 0.04, out, 0.05)); }
          }
          boss.step++; boss.next += 60 / boss.bpm / 2;
        }
      };
      boss.timer = setInterval(sched, 25); sched();
    },
    bossTempo(bpm) { if (boss) boss.bpm = bpm; },
    // салют: свист, хлопок и треск
    firework() { if (!ok()) return; const t = now(); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(2200, t + 0.5); env(g, t, 0.02, 0.03, 0.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
      noise(t + 0.55, 0.5, 0.35, 'lowpass', 900, 0.7); for (let i = 0; i < 10; i++) noise(t + 0.7 + Math.random() * 0.6, 0.02, 0.12, 'highpass', 4000, 0.7); },
    // бубенчики для подарка
    bells() { if (!ok()) return; const t = now(); [1568, 1976, 2349, 3136].forEach((f, i) => { osc('sine', f, t + i * 0.08, 0.5, 0.07); osc('triangle', f * 2, t + i * 0.08, 0.2, 0.02); }); },
    // кости катятся по столу
    dice() { if (!ok()) return; const t = now(); for (let i = 0; i < 9; i++) { const tt = t + i * 0.06 + Math.random() * 0.03; noise(tt, 0.03, 0.22 - i * 0.015, 'bandpass', 2400 + Math.random() * 1800, 3); osc('square', 1800 + Math.random() * 900, tt, 0.015, 0.03); } },
    // кот мурчит
    purr() { if (!ok()) return; const t = now(); for (let i = 0; i < 10; i++) noise(t + i * 0.075, 0.06, 0.16, 'lowpass', 220, 2); osc('sine', 70, t, 0.75, 0.08); },
    meow() { if (!ok()) return; const t = now(); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + 0.12); o.frequency.linearRampToValueAtTime(430, t + 0.45); env(g, t, 0.03, 0.14, 0.45); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.55); },
    // короткий бит у граффити (пока нет записи трека): возвращает функцию «стоп»
    beat(sec = 12) {
      if (!ok()) return () => {};
      const t0 = now() + 0.05, bpm = 86, st = 60 / bpm / 4, steps = Math.floor(sec / st), out = ctx.createGain(); out.gain.value = 0.9; out.connect(master);
      const kick = [0, 6, 10], snare = [4, 12], mel = [57, 0, 60, 0, 64, 0, 62, 60, 57, 0, 55, 0, 57, 0, 0, 0];
      for (let i = 0; i < steps; i++) {
        const t = t0 + i * st, s16 = i % 16;
        if (kick.includes(s16)) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25); env(g, t, 0.004, 0.6, 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4); }
        if (snare.includes(s16)) noise(t, 0.16, 0.25, 'highpass', 1800, 0.7, out);
        if (i % 2 === 0) noise(t, 0.03, 0.07, 'highpass', 7000, 0.7, out);
        const m = mel[s16]; if (m && Math.floor(i / 16) % 2 === 1) { const f = 440 * Math.pow(2, (m - 69) / 12); osc('triangle', f, t, st * 1.6, 0.06, out); osc('sine', f * 2, t, st, 0.02, out); }
        if (s16 === 0) osc('sawtooth', 55 * (Math.floor(i / 16) % 4 === 3 ? 0.89 : 1), t, st * 14, 0.05, out, 0.02);
      }
      return () => { try { out.gain.setTargetAtTime(0.0001, now(), 0.08); setTimeout(() => out.disconnect(), 400); } catch (e) {} };
    },
    bossStop() {
      if (!boss) return; clearInterval(boss.timer);
      const b = boss; boss = null; b.out.gain.setTargetAtTime(0.0001, now(), 0.2);
    },
  };
  return api;
})();

// Вибрация (на iPhone в браузере её нет — просто ничего не произойдёт)
window.vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
