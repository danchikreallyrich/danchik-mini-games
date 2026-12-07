// Danchik Land — оболочка платформы: рамка и полный экран, заставка DMG, вход, создание персонажа, городок.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const frame = $('#frame'), cv = $('#cv'), ctx = cv.getContext('2d');
  const TAU = Math.PI * 2, LH = 360, Q = location.search;
  const PASS = ['test', 'local', 'emu'].filter(k => new RegExp('[?&]' + k + '\\b').test(Q));
  const passQ = PASS.length ? '?' + PASS.join('&') : '';
  let LW = 640, S = 1;
  const sfx = (n) => { try { window.SFX && SFX[n] && SFX[n](); } catch (e) {} };
  // ---------- Новый год: 25 декабря — 10 января по Бишкеку (?ny — включить для проверки, ?fw — салют) ----------
  const DEV = /[?&](test|local|emu)\b/.test(Q), NYQ = DEV && /[?&]ny\b/.test(Q), FWQ = DEV && /[?&]fw\b/.test(Q);
  let nyCache = { t: -1e9, on: false, fw: false, pre: 0, md: '' };
  function nyState() {
    const n = performance.now(); if (n - nyCache.t < 1000) return nyCache;
    const d = new Date((window.Account && Account.now ? Account.now() : Date.now()) + 6 * 3600e3), md = d.toISOString().slice(5, 10), hh = d.getUTCHours();
    const on = NYQ || md >= '12-25' || md <= '01-10';
    nyCache = { t: n, on, md, fw: FWQ || (md === '12-31' && hh >= 18) || md === '01-01', pre: md >= '12-01' && md < '12-25' ? 25 - +md.slice(3) : 0, midnight: md === '01-01' && hh === 0 };
    TOWN.setNY(on);
    return nyCache;
  }
  ITEMS.setClock(() => NYQ ? Date.parse('2026-12-28T12:00:00+06:00') : (window.Account && Account.now ? Account.now() : Date.now()));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  // ================= рамка и полный экран =================
  const fsApi = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let big = false;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const isFull = () => standalone || big || !!fsEl();
  const vv = window.visualViewport, stage = $('#stage');
  const isIOS = /iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !fsApi);
  document.body.classList.toggle('touch', coarse);
  function layout() {
    // видимая часть экрана (на телефоне без адресной строки и панели вкладок)
    const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight, full = isFull(), portrait = vh > vw;
    stage.style.width = vw + 'px'; stage.style.height = vh + 'px'; stage.style.top = (vv ? vv.offsetTop : 0) + 'px'; stage.style.left = (vv ? vv.offsetLeft : 0) + 'px'; stage.style.right = 'auto'; stage.style.bottom = 'auto';
    document.body.classList.toggle('full', full);
    document.body.classList.toggle('portrait', portrait);
    document.body.classList.toggle('standalone', standalone);
    const cs = getComputedStyle(stage), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const m = full ? 0 : (Math.min(vw, vh) < 500 ? 4 : 22);
    const aw = vw - padX - 2 * m, ah = vh - padY - 2 * m - (portrait && !full ? 110 : 0);
    let w = aw, h = ah;
    if (w / h > 21 / 9) w = h * 21 / 9;
    if (w / h < 16 / 9) h = w * 9 / 16;
    w = Math.floor(w); h = Math.floor(h);
    frame.style.width = w + 'px'; frame.style.height = h + 'px';
    frame.style.setProperty('--u', (h / LH).toFixed(4) + 'px');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    S = cv.height / LH; LW = cv.width / S;
    $('#rotate').classList.toggle('on', full && portrait && coarse);
    ensureGround(); drawAvatars();
  }
  async function toggleFull() {
    sfx('click');
    if (fsApi) {
      if (fsEl()) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} return; }
      const el = document.documentElement;
      try { await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()); } catch (e) {}
      try { await screen.orientation.lock('landscape'); } catch (e) {}
    } else {
      big = !big; layout();
      // на iPhone сайт не может спрятать панели браузера — объясняем, как открыть игру как приложение
      if (big && isIOS && !standalone) modal('#m-install');
    }
  }
  $('#fs').addEventListener('click', e => { e.stopPropagation(); toggleFull(); });
  // экран стоит на месте: никаких прокруток, оттягиваний и приближений пальцами
  document.addEventListener('touchmove', e => { if (!e.target.closest('.modal .box')) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
  if (vv) { vv.addEventListener('resize', () => layout()); vv.addEventListener('scroll', () => { scrollTo(0, 0); layout(); }); }
  addEventListener('orientationchange', () => setTimeout(layout, 500));

  // ================= крестовина: 4 кнопки движения =================
  const PAD = window.PAD = { l: false, r: false, u: false, d: false };
  $$('#dpad button').forEach(b => {
    const k = b.dataset.k, set = on => { PAD[k] = on; b.classList.toggle('on', on); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {} set(true); if (window.SFX) { try { SFX.init(); } catch (er) {} } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => set(false)));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  function padRelease() { for (const k in PAD) PAD[k] = false; $$('#dpad button').forEach(b => b.classList.remove('on')); }
  let padShown = false, padKeys = 'udlr';
  function updatePad() {
    const want = !!(coarse && !$$('.modal').some(m => m.classList.contains('on')) && ((scene === 'town') || (scene === 'tower' && TOWER.wantsPad && TOWER.wantsPad()) || (scene === 'game' && window.GAMES && GAMES.wantsPad && GAMES.wantsPad())));
    // в некоторых играх нужны не все стрелки: «Побег» — только прыжок и подкат
    const keys = want && scene === 'game' && GAMES.S.def && typeof GAMES.S.def.pad === 'string' ? GAMES.S.def.pad : 'udlr';
    if (want !== padShown || keys !== padKeys) { padShown = want; padKeys = keys; const d = $('#dpad'); d.classList.toggle('on', want); d.dataset.keys = keys; $$('#dpad button').forEach(b => { b.hidden = !keys.includes(b.dataset.k); }); if (!want) padRelease(); }
  }
  ['fullscreenchange', 'webkitfullscreenchange', 'resize', 'orientationchange'].forEach(ev => (ev.includes('fullscreen') ? document : window).addEventListener(ev, () => setTimeout(layout, ev === 'orientationchange' ? 200 : 0)));

  // ================= мир (земля заранее в картинке) =================
  let ground = null, gs = 1;
  const OBJS = TOWN.objects();
  function ensureGround() {
    const want = Math.min(1.5, Math.max(0.75, Math.round(S * 4) / 4));
    if (ground && want === gs) return;
    gs = want; ground = document.createElement('canvas');
    ground.width = Math.round(TOWN.W * gs); ground.height = Math.round(TOWN.H * gs);
    const g = ground.getContext('2d'); g.scale(gs, gs); TOWN.drawGround(g);
  }
  function drawWorld(cx, cy, t, ents, top) {
    ctx.drawImage(ground, cx * gs, cy * gs, LW * gs, LH * gs, 0, 0, LW, LH);
    if (nyState().on) { ctx.fillStyle = 'rgba(232,242,255,0.34)'; ctx.fillRect(0, 0, LW, LH); }
    ctx.save(); ctx.translate(-cx, -cy);
    const x0 = cx - 40, x1 = cx + LW + 40, y0 = cy - 30, y1 = cy + LH + 40;
    const list = [];
    for (const o of OBJS) if (o.bb[2] > x0 && o.bb[0] < x1 && o.bb[3] > y0 && o.bb[1] < y1) list.push(o);
    const all = list.map(o => ({ d: o.d, f: () => o.f(ctx, t) })).concat(ents);
    all.sort((a, b) => a.d - b.d).forEach(o => { ctx.save(); o.f(); ctx.restore(); });
    if (top) top();
    ctx.restore();
  }

  // ================= всплывашка =================
  let toastT = 0;
  const toastQ = []; let toastBusy = false;
  function toast(text, sec = 2.6, now = false) {
    if (toastBusy && now) { toastQ.length = 0; toastBusy = false; clearTimeout(toastT); }
    if (toastBusy) { if (toastQ.length < 4 && !toastQ.some(q => q[0] === text)) toastQ.push([text, sec]); return; }
    const el = $('#toast'); el.textContent = text; el.classList.add('on'); toastBusy = true; clearTimeout(toastT);
    toastT = setTimeout(() => { el.classList.remove('on'); setTimeout(() => { toastBusy = false; const n = toastQ.shift(); if (n) toast(n[0], n[1]); }, 250); }, sec * 1000);
  }

  // ================= экраны =================
  let scene = 'splash';
  function show(id) { scene = id; $$('.scr').forEach(s => s.classList.toggle('on', s.id === id)); $('#hud').classList.toggle('on', id === 'town'); }
  // ---------- ларёк ----------
  SHOP.hooks.profile = () => window.Account && Account.profile;
  SHOP.hooks.buy = async item => { const r = await window.Account.buy(item); if (r === true) PROG.track('buy', { id: item.id }); return r; };
  SHOP.hooks.tried = () => PROG.track('try');
  SHOP.hooks.equip = (slot, id) => window.Account.equip(slot, id);
  SHOP.hooks.close = () => { show('town'); drawAvatars(); sendFull('town'); };
  SHOP.hooks.sfx = n => sfx(n);
  function openShop() { sfx('ding'); for (const k in K) K[k] = false; target = null; joy = null; SHOP.open(); show('shop'); sendFull('shop'); }
  function modal(id, on = true) { $(id).classList.toggle('on', on); }
  $$('[data-close]').forEach(b => b.addEventListener('click', () => { sfx('click'); b.closest('.modal').classList.remove('on'); onModalClose(); }));
  const anyModal = () => $$('.modal').some(m => m.classList.contains('on'));
  let lbOff = null;
  function onModalClose() { if (gOff && !$('#m-game').classList.contains('on')) { gOff(); gOff = null; } if (lbOff && !$('#m-leaders').classList.contains('on')) { lbOff(); lbOff = null; } if (aOff && !$('#m-admin').classList.contains('on')) { aOff(); aOff = null; } }

  // ---------- заставка ----------
  let started = false;
  $('#splash').addEventListener('click', async () => {
    if (started) return; started = true;
    try { SFX.init(); SFX.resume && SFX.resume(); } catch (e) {}
    sfx('ding');
    $('#splash .tap').textContent = 'загрузка…';
    const A = await accountReady();
    const r = await A.restore().catch(e => e);
    if (r instanceof Error) { openLogin(); if (r.code === 'ban') showBan(r.until); return; }
    if (r && r.profile) enterTown();
    else if (r && !r.profile) openCreate();
    else openLogin();
  });
  function accountReady() {
    return new Promise(res => { const go = () => window.Account.ready.then(() => res(window.Account)); if (window.Account) go(); else window.addEventListener('account-loaded', go, { once: true }); });
  }

  // ---------- вход ----------
  function openLogin() {
    show('login'); $('#l-err').textContent = '';
    const s = LS.get('dmg_session' + (PASS.includes('test') ? '_test' : ''), null);
    if (s && s.nick) $('#l-nick').value = s.nick;
  }
  $('#l-pin').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
  $('#l-nick').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#l-pin').focus(); } });
  $('#l-pin').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } });
  $('#l-go').addEventListener('click', doLogin);
  let busy = false;
  async function doLogin() {
    if (busy) return; sfx('click');
    const nick = $('#l-nick').value.trim(), pin = $('#l-pin').value, A = window.Account;
    const bad = A.checkNick(nick); if (bad) { $('#l-err').textContent = bad; return; }
    if (!/^\d{4}$/.test(pin)) { $('#l-err').textContent = 'PIN — ровно 4 цифры'; return; }
    busy = true; $('#l-go').disabled = true; $('#l-err').textContent = '';
    try {
      const r = await A.login(nick, pin);
      document.activeElement && document.activeElement.blur();
      if (r.created) openCreate(); else enterTown();
    } catch (e) {
      if (e.code === 'ban') { showBan(e.until); $('#l-err').textContent = ''; }
      else $('#l-err').textContent = e.code === 'pin' ? 'Неверный PIN или ник уже занят' : (e.message && e.code ? e.message : 'Нет связи с сервером. Попробуй ещё раз');
      sfx('hit');
    }
    busy = false; $('#l-go').disabled = false;
  }
  // скрытый вход админа: 5 быстрых нажатий на слово «ВХОД»
  let adminTaps = 0, adminTapT = 0;
  $('#l-title').addEventListener('click', () => {
    const n = performance.now(); if (n - adminTapT > 1200) adminTaps = 0; adminTapT = n;
    if (++adminTaps >= 5 && $('#l-admin').hidden) { $('#l-admin').hidden = false; sfx('ding'); }
  });
  $('#l-admin').addEventListener('click', async () => {
    if (busy) return; busy = true; sfx('click'); $('#l-err').textContent = '';
    try { await window.Account.adminLogin(); document.activeElement && document.activeElement.blur(); enterTown(); }
    catch (e) { $('#l-err').textContent = e.code === 'notadmin' ? 'Этот Google-аккаунт не админ' + (e.email ? ' (' + e.email + ')' : '') + (e.uid ? '. UID: ' + e.uid : '') : (e.message || 'Не получилось войти'); sfx('hit'); }
    busy = false;
  });
  function fmtDate(ms) { return new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function showBan(until) { $('#ban-text').textContent = until ? 'Бан до ' + fmtDate(until) + '.' : 'Бан навсегда.'; modal('#m-ban'); }
  $('#ban-ok').addEventListener('click', () => { sfx('click'); modal('#m-ban', false); });

  // ---------- создание персонажа ----------
  const HAIR = ['#3a2a22', '#15110f', '#e2bd62', '#c65a36', '#ff8fb3', '#5a7ae0', '#e8e8ee'];
  const SKIN = ['#fde3d0', '#f2c9a0', '#dfae86', '#b97d55', '#8a5636'];
  const EYES = ['#3f7fd0', '#8a5cd8', '#2f9e6e', '#8a5426', '#d23a4a', '#606878'];
  const look = { base: 'boy', hair: HAIR[0], skin: SKIN[1], eyes: EYES[0] };
  function swatches(id, arr, key) {
    const box = $(id); box.innerHTML = '';
    arr.forEach(col => {
      const b = document.createElement('button'); b.style.background = col; b.setAttribute('aria-label', col);
      b.classList.toggle('on', look[key] === col);
      b.addEventListener('click', () => { look[key] = col; sfx('blip'); [...box.children].forEach(x => x.classList.toggle('on', x === b)); });
      box.appendChild(b);
    });
  }
  function openCreate() {
    show('create');
    swatches('#c-hair', HAIR, 'hair'); swatches('#c-skin', SKIN, 'skin'); swatches('#c-eyes', EYES, 'eyes');
  }
  $$('#c-base .opt').forEach(b => b.addEventListener('click', () => {
    look.base = b.dataset.base; sfx('click');
    $$('#c-base .opt').forEach(x => x.classList.toggle('on', x === b));
    if (look.base === 'girl' && look.hair === HAIR[0]) { look.hair = '#5a3424'; }
  }));
  $('#c-go').addEventListener('click', async () => {
    if (busy) return; busy = true; sfx('click');
    try { await window.Account.createProfile({ ...look }); firstVisit = true; newPlayer = true; enterTown(); }
    catch (e) { toast('Не получилось сохранить. Проверь интернет'); }
    busy = false;
  });

  // ================= городок =================
  const P = { x: TOWN.SPAWN.x, y: TOWN.SPAWN.y, walk: 0, moving: false };
  const cam = { x: 0, y: 0 };
  let firstVisit = false, coinsShown = 0, target = null, near = null;
  const NPCS = TOWN.NPC.map(n => ({ ...n })).concat([{ id: 'glori', x: 1460, y: 717, name: 'Глори!', hidden: true }]);
  const lineIdx = {};
  const NY_LINES = ['С наступающим, {name}! Под ёлкой на площади тебя ждёт подарок.', 'Снег в Danchik Land! Анон-15 мёрзнет в своей башне.', 'В ларьке новогодние вещи: шапка, рожки и снежинки.', 'Подарок под ёлкой — каждый день новый. Не пропускай!', 'Альбина сказала, что Новый год — не повод мириться. Ну и ладно.'];
  let speech = null; // {who:{x,y}, text, t}
  const name = () => (window.Account && Account.profile && Account.profile.nick) || 'друг';
  const DB = window.LINES_DB || {};
  const fmtLine = s => { const p = window.Account && Account.profile, f = p && p.base === 'girl'; return String(s).replace(/\{name\}/g, name()).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => f ? b : a); };
  const lineKey = () => 'dmg_lines_' + ((window.Account && Account.key) || 'x');
  function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // следующая реплика жителя: свой порядок для каждого игрока, без повторов, пока не скажет всё
  function nextLine(id) {
    const d = DB[id]; if (!d) return null;
    const st = LS.get(lineKey(), {}), me = st[id] || { met: false, n: 0 };
    if (!me.met) { me.met = true; st[id] = me; LS.set(lineKey(), st); return d.intro; }
    const n = d.lines.length, round = Math.floor(me.n / n), seed = hashStr(id + ((window.Account && Account.key) || '') + round);
    const order = d.lines.map((_, k) => k).sort((a, b) => ((hashStr(seed + ':' + a) % 997) - (hashStr(seed + ':' + b) % 997)));
    const line = d.lines[order[me.n % n]]; me.n++; st[id] = me; LS.set(lineKey(), st);
    return line;
  }
  function say(id, who) {
    const ny = nyState();
    let text;
    if (id === 'danchik' && ny.on && Math.random() < 0.4) text = NY_LINES[(lineIdx.ny = ((lineIdx.ny ?? -1) + 1) % NY_LINES.length)];
    else if (id === 'danchik' && ny.pre && !lineIdx.pre) { lineIdx.pre = 1; text = 'До Нового года в Danchik Land ' + ny.pre + ' ' + (ny.pre === 1 ? 'день' : ny.pre < 5 ? 'дня' : 'дней') + '. Будет снег, ёлка и подарки!'; }
    else text = nextLine(id);
    if (!text) return;
    speech = { who, text: fmtLine(text), t: Math.min(7, 3 + text.length / 28) };
    PROG.track('talk', { id });
    sfx('blip');
  }
  // жители сами здороваются, когда проходишь мимо
  const greetT = {}; let greetAll = 0;
  function greetings(dt) {
    greetAll -= dt; if (speech || greetAll > 0) return;
    for (const n of NPCS) {
      if (n.hidden) continue; const d = Math.hypot(n.x - P.x, n.y - P.y);
      if (d < 95 && d > 40 && (greetT[n.id] || 0) < T && DB[n.id] && DB[n.id].hi.length) {
        greetT[n.id] = T + 40 + Math.random() * 30; greetAll = 9;
        const st = LS.get(lineKey(), {});
        const text = st[n.id] && st[n.id].met ? DB[n.id].hi[Math.floor(Math.random() * DB[n.id].hi.length)] : 'Эй, {name}! Подойди, познакомимся.';
        speech = { who: n, text: fmtLine(text), t: 3 }; return;
      }
    }
  }
  // знакомство новичка со всеми жителями
  const TOUR = (window.LINES_TOUR || []).filter(id => DB[id]);
  let tourI = -1, tourDone = null;
  function openTour(done) { tourI = 0; tourDone = done; renderTour(); modal('#m-tour'); }
  function renderTour() {
    const id = TOUR[tourI], d = DB[id]; if (!d) return;
    $('#t-name').textContent = d.name; $('#t-role').textContent = d.role;
    $('#t-text').textContent = fmtLine(tourI === TOUR.length - 1 ? d.intro : d.intro);
    const cv2 = $('#t-av'), x = cv2.getContext('2d'); x.clearRect(0, 0, 120, 120); CHARS.avatar(x, id, 60, 60, 58, { t: 0.5 });
    $('#t-next').textContent = tourI >= TOUR.length - 1 ? 'В ГОРОД ▶' : 'ДАЛЬШЕ ▶';
    $('#t-dots').innerHTML = TOUR.map((_, k) => `<i class="${k === tourI ? 'on' : ''}"></i>`).join('');
    const st = LS.get(lineKey(), {}); st[id] = st[id] || { met: true, n: 0 }; st[id].met = true; LS.set(lineKey(), st);
  }
  function endTour() { modal('#m-tour', false); tourI = -1; const f = tourDone; tourDone = null; if (f) f(); }
  $('#t-next').addEventListener('click', () => { sfx('blip'); if (tourI >= TOUR.length - 1) endTour(); else { tourI++; renderTour(); } });
  $('#t-skip').addEventListener('click', () => { sfx('click'); TOUR.forEach(id => { const st = LS.get(lineKey(), {}); st[id] = st[id] || { met: true, n: 0 }; st[id].met = true; LS.set(lineKey(), st); }); endTour(); });

  function enterTown() {
    const A = window.Account, prof = A.profile;
    show('town');
    $('#h-nick').textContent = A.isAdmin ? 'Данчик · АВТОР' : prof.nick;
    $('#h-admin').hidden = !A.isAdmin;
    coinsShown = prof.coins || 0; $('#h-coin-n').textContent = A.isAdmin ? '∞' : coinsShown;
    drawAvatars(); buildEmotes();
    const from = LS.get('dmg_from', null); LS.set('dmg_from', null);
    if (from === 'tower') { P.x = TOWN.B.tower.x; P.y = TOWN.B.tower.y + 50; } else { P.x = TOWN.SPAWN.x + Math.round((Math.random() - 0.5) * 120); P.y = TOWN.SPAWN.y + Math.round((Math.random() - 0.5) * 30); if (solid(P.x, P.y)) { P.x = TOWN.SPAWN.x; P.y = TOWN.SPAWN.y; } }
    cam.x = clamp(P.x - LW / 2, 0, TOWN.W - LW); cam.y = clamp(P.y - LH * 0.55, 0, TOWN.H - LH);
    startOnline();
    if (!A.isAdmin) { PROG.daily(); setTimeout(() => PROG.badge('newbie'), firstVisit ? 2600 : 400); }
    const pend = A.isAdmin ? 0 : A.takePending();
    if (pend) A.addCoins(pend).then(() => { coinBurst(); toast('+' + pend + ' DanCoin за «15-й этаж»!', 3); sfx('ding'); }).catch(() => {});
    if (firstVisit && !A.isAdmin) {
      firstVisit = false;
      setTimeout(() => openTour(() => { toast('Подарок от Данчика: +100 DanCoin', 3.5); coinBurst(); sfx('win'); }), 700);
    }
  }
  function drawAvatars() {
    const A = window.Account; if (!A || !A.profile) return;
    const p = A.profile, of = p.outfit || {}, o = { t: 0.6, hair: p.hair, skin: p.skin, eyes: p.eyes, body: of.body, head: of.head, back: of.back };
    $('#h-prof').classList.toggle('is-admin', !!A.isAdmin);
    [['#h-av', 64], ['#p-av', 160]].forEach(([id, n]) => { const c = $(id), x = c.getContext('2d'); x.clearRect(0, 0, n, n); CHARS.avatar(x, p.base, n / 2, n / 2, n / 2 - 2, o); });
  }

  // ---------- управление ----------
  const K = {};
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (scene === 'splash' && (e.key === 'Enter' || e.key === ' ')) { $('#splash').click(); return; }
    if (scene === 'tower') { TOWER.key(e, true); return; }
    if (scene === 'game') { GAMES.key(e, true); return; }
    if (scene === 'shop') { if (e.key === 'Escape') SHOP.close(); return; }
    if (scene === 'bm' || scene === 'wheel') { CASINO.key(e); return; }
    if (scene !== 'town') return;
    if (e.key === 'Escape') { $$('.modal.on').forEach(m => m.classList.remove('on')); onModalClose(); return; }
    if (anyModal()) return;
    if (KEYMAP[e.code]) { K[KEYMAP[e.code]] = true; target = null; e.preventDefault(); }
    const dg = /^Digit([1-6])$/.exec(e.code); if (dg) { doEmote(+dg[1] - 1); return; }
    if (e.code === 'KeyE' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); }
  });
  addEventListener('keyup', e => { if (scene === 'tower') TOWER.key(e, false); if (scene === 'game') GAMES.key(e, false); if (KEYMAP[e.code]) K[KEYMAP[e.code]] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
  let joy = null;
  const toLogical = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * LW, y: (e.clientY - r.top) / r.height * LH }; };
  cv.addEventListener('pointerdown', e => {
    if (scene === 'tower') { const q = toLogical(e); TOWER.pointer('down', q.x, q.y, e.pointerType, e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (er) {} return; }
    if (scene === 'shop') { const q = toLogical(e); SHOP.pointer(q.x, q.y); return; }
    if (scene === 'bm' || scene === 'wheel') { const q = toLogical(e); CASINO.pointer(q.x, q.y); return; }
    if (scene === 'game') { const q = toLogical(e); GAMES.pointer('down', q.x, q.y, e.pointerType, e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (er) {} return; }
    if (scene !== 'town' || anyModal()) return;
    $('#emotes').classList.remove('on');
    const p = toLogical(e);
    if (e.pointerType === 'mouse') { target = { x: p.x + cam.x, y: p.y + cam.y }; joy = { mouse: true, id: e.pointerId }; }
    else joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y, t0: performance.now(), moved: 0 };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', e => {
    if (scene === 'tower') { const q = toLogical(e); TOWER.pointer('move', q.x, q.y, e.pointerType, e.pointerId); return; }
    if (scene === 'game') { const q = toLogical(e); GAMES.pointer('move', q.x, q.y, e.pointerType, e.pointerId); return; }
    if (!joy || joy.id !== e.pointerId) return;
    const p = toLogical(e);
    if (joy.mouse) { target = { x: p.x + cam.x, y: p.y + cam.y }; return; }
    joy.moved = Math.max(joy.moved, Math.hypot(p.x - joy.ox, p.y - joy.oy)); joy.x = p.x; joy.y = p.y;
  });
  const endJoy = e => {
    if (scene === 'tower') { const q = toLogical(e); TOWER.pointer('up', q.x, q.y, e.pointerType, e.pointerId); return; }
    if (scene === 'game') { const q = toLogical(e); GAMES.pointer('up', q.x, q.y, e.pointerType, e.pointerId); return; }
    if (!joy || joy.id !== e.pointerId) return;
    if (!joy.mouse && joy.moved < 8 && performance.now() - joy.t0 < 300) target = { x: joy.ox + cam.x, y: joy.oy + cam.y };
    joy = null;
  };
  cv.addEventListener('pointerup', endJoy); cv.addEventListener('pointercancel', endJoy);

  // ---------- действие рядом ----------
  const KIND_LABEL = { tower: 'ВОЙТИ', game: 'ИГРАТЬ', soon: 'СКОРО', shop: 'ЛАРЁК', bm: 'ИГРАТЬ', med: 'МЕДПУНКТ', leaders: 'ЛИДЕРЫ', wheel: 'КОЛЕСО', quests: 'ЗАДАНИЯ' };
  const EGG_SPOTS = [
    { n: 1, kind: 'egg', x: 700, y: 400, r: 34, label: 'ЛЮК' },
    { n: 2, kind: 'egg', x: 1205, y: 292, r: 50, label: 'КУСТЫ', vis: () => TOWN.eyesOn(T) },
    { n: 3, kind: 'egg', x: 628, y: 950, r: 34, label: 'СЕСТЬ' },
    { n: 4, kind: 'egg', x: 672, y: 1056, r: 46, label: 'СЛУШАТЬ' },
    { n: 5, kind: 'egg', x: 790, y: 1004, r: 36, label: 'ПОГЛАДИТЬ' },
    { n: 6, kind: 'egg', x: 1588, y: 1166, r: 46, label: 'ПОИСКАТЬ' },
    { n: 7, kind: 'egg', x: 152, y: 200, r: 48, label: 'ЧИТАТЬ' },
    { kind: 'gift', x: 960, y: 706, r: 52, label: 'ПОДАРОК', vis: () => nyState().on },
  ];
  function findNear() {
    let best = null, bd = 1e9;
    NPCS.forEach(n => { if (n.hidden) return; const d = Math.hypot(n.x - P.x, n.y - P.y); if (d < 50 && d < bd) { bd = d; best = { npc: n }; } });
    TOWN.SPOTS.forEach(s => { const d = Math.hypot(s.x - P.x, s.y - P.y); if (d < s.r && d < bd) { bd = d; best = { spot: s }; } });
    EGG_SPOTS.forEach(s => { if (s.vis && !s.vis()) return; const d = Math.hypot(s.x - P.x, s.y - P.y); if (d < s.r && d < bd) { bd = d; best = { spot: s }; } });
    return best;
  }
  const actBtn = $('#h-act');
  actBtn.addEventListener('click', e => { e.stopPropagation(); act(); });
  function act() {
    if (!near || anyModal()) return;
    if (near.npc) { say(near.npc.id, near.npc); return; }
    const s = near.spot;
    if (s.kind === 'tower') { sfx('doors'); towerModal(); }
    else if (s.kind === 'soon') { sfx('click'); toast('Тут строится новая игра. Скоро открытие!'); }
    else if (s.kind === 'game') { sfx('doors'); openGame(s.gid); }
    else if (s.kind === 'shop') openShop();
    else if (s.kind === 'bm') openCasino('bm');
    else if (s.kind === 'med') { sfx('click'); toast('Медпункт откроется позже. Сумаш пока лечит на улице'); }
    else if (s.kind === 'wheel') openCasino('wheel');
    else if (s.kind === 'quests') openQuests();
    else if (s.kind === 'egg') egg(s);
    else if (s.kind === 'gift') openGift();
    else if (s.kind === 'leaders') openLeaders();
  }
  // ---------- башня «15-й этаж» ----------
  let tDiff = LS.get('dmg_diff', 'normal'), lastProg = Promise.resolve(null);
  const cpKey = () => 'dmg_cp_' + (window.Account && Account.key);
  function towerModal() {
    $$('#m-tower .diff').forEach(b => b.classList.toggle('on', b.dataset.diff === tDiff));
    const cp = LS.get(cpKey(), null), btn = $('#t-cont');
    if (cp && cp.diff === tDiff && cp.floor > 1) { btn.hidden = false; btn.textContent = 'С ЭТАЖА ' + cp.floor + ' ▶'; } else btn.hidden = true;
    modal('#m-tower');
  }
  $$('#m-tower .diff').forEach(b => b.addEventListener('click', () => { tDiff = b.dataset.diff; LS.set('dmg_diff', tDiff); sfx('click'); towerModal(); }));
  function startTower(from) {
    modal('#m-tower', false); for (const k in K) K[k] = false; target = null; joy = null;
    show('tower'); sfx('doors'); TOWER.start({ diff: tDiff, from }); sendFull('tower', { floor: from });
  }
  $('#t-go').addEventListener('click', () => { sfx('click'); startTower(1); });
  $('#t-cont').addEventListener('click', () => { sfx('click'); const cp = LS.get(cpKey(), null); startTower(cp ? cp.floor : 1); });
  TOWER.hooks.profile = () => window.Account && Account.profile;
  TOWER.hooks.sfx = n => sfx(n);
  TOWER.hooks.vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  TOWER.hooks.reserveJokes = want => window.Account.reserveJokes(want);
  TOWER.hooks.saveCheckpoint = (diff, floor) => LS.set(cpKey(), floor ? { diff, floor } : null);
  TOWER.hooks.progress = (floor, time, d, start) => {
    const A = window.Account;
    if (!start) {
      curFloor = Math.min(floor, 15); A.presence({ zone: 'tower', floor: curFloor });
      if (floor < 16) PROG.track('floor', { n: floor });
      if (floor === 5 || floor === 10) A.event('tower', 'дошёл до этажа ' + floor + ' · ' + DNAME[d]);
      if (floor === 16) A.event('win', 'прошёл башню · ' + DNAME[d] + ' · ' + fmtTime(time));
    }
    lastProg = A.towerProgress(floor, time, d, start).catch(() => null); return lastProg;
  };
  TOWER.hooks.finish = async ({ coins, won, diff, secret }) => {
    if (secret) { const d = PROG.daily(); if (d && !d.secret13) { d.secret13 = true; window.Account.save({ daily: d }).catch(() => {}); } if (coins) await window.Account.addCoins(coins).catch(() => {}); PROG.track('secret13'); return {}; }
    if (won) PROG.track('towerwin', { diff });
    const place = await lastProg;
    if (coins) await window.Account.addCoins(coins).catch(() => {});
    let cloak = false; if (won && diff === 'nightmare') cloak = await window.Account.unlock('anon_cloak').catch(() => false);
    return { place, cloak };
  };
  TOWER.hooks.exit = ({ coins }) => {
    TOWER.stop(); show('town'); drawAvatars(); sendFull('town');
    P.x = TOWN.B.tower.x; P.y = TOWN.B.tower.y + 50; cam.x = clamp(P.x - LW / 2, 0, TOWN.W - LW); cam.y = clamp(P.y - LH * 0.58, 0, TOWN.H - LH);
    if (coins) { setTimeout(() => { coinBurst(); toast('+' + coins + ' DanCoin за «15-й этаж»!', 3); sfx('ding'); }, 200); }
  };
  function fmtTime(ms) { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  let lbTab = 'new';
  $$('[data-lb]').forEach(b => b.addEventListener('click', () => { lbTab = b.dataset.lb; sfx('click'); openLeaders(true); }));
  const DNAME = ['ЛЁГКИЙ', 'НОРМ', 'КОШМАР'];
  function openLeaders(keep) {
    if (!keep) { sfx('click'); lbTab = 'new'; }
    modal('#m-leaders'); $$('[data-lb]').forEach(b => b.classList.toggle('on', b.dataset.lb === lbTab));
    const box = $('#lb'); box.textContent = 'Загрузка…'; box.classList.toggle('new', lbTab === 'new');
    if (lbOff) lbOff();
    const me = name().toLowerCase();
    const row = (cells, cls) => { const r = document.createElement('div'); r.className = 'r ' + cls; cells.forEach(([c, v]) => { const d = document.createElement('div'); d.className = c; d.textContent = v; r.appendChild(d); }); box.appendChild(r); };
    const empty = arr => { if (arr === null) { box.textContent = 'Не удалось загрузить'; return true; } if (!arr.length) { box.textContent = 'Пока никого. Будь первым!'; return true; } box.innerHTML = ''; return false; };
    if (lbTab === 'new') lbOff = window.Account.watchTower(arr => {
      if (empty(arr)) return;
      arr.slice(0, 30).forEach((p, i) => row([['n', '#' + (i + 1)], ['nm', p.name], ['d d' + p.d, DNAME[p.d] || ''], ['f', p.floor >= 16 ? 'прошёл' : 'этаж ' + p.floor], ['t', fmtTime(p.timeMs)]], (i < 3 ? 'top' + (i + 1) : '') + (String(p.name).toLowerCase() === me ? ' me' : '')));
    });
    else lbOff = window.Account.watchLeaders(arr => {
      if (empty(arr)) return;
      arr.slice(0, 20).forEach((p, i) => row([['n', '#' + (i + 1)], ['nm', p.name], ['f', p.floor >= 16 ? 'прошёл' : 'этаж ' + p.floor], ['t', fmtTime(p.timeMs)]], (i < 3 ? 'top' + (i + 1) : '') + (String(p.name).toLowerCase() === me ? ' me' : '')));
    });
  }
  // профиль
  $('#h-prof').addEventListener('click', e => {
    e.stopPropagation(); sfx('click'); const p = window.Account.profile;
    $('#p-nick').textContent = p.nick; $('#p-coins').textContent = (window.Account.isAdmin ? '∞' : (p.coins || 0)) + ' DanCoin';
    $('#p-snd').textContent = 'ЗВУК: ' + (window.SFX && SFX.isMuted() ? 'ВЫКЛ' : 'ВКЛ');
    $('#m-prof .soft').textContent = nyState().on ? 'Новый год в Danchik Land! Загляни под ёлку на площади — там подарок.' : 'Скоро: новогоднее событие и новые игры в городе.';
    drawAvatars(); $('#p-badges').textContent = 'ЗНАЧКИ · ' + Object.keys((p && p.badges) || {}).length + '/' + PROG.BADGES.length; $('#p-badges').hidden = !!window.Account.isAdmin; modal('#m-prof');
  });
  $('#p-snd').addEventListener('click', () => { if (!window.SFX) return; SFX.setMuted(!SFX.isMuted()); LS.set('dmg_muted', SFX.isMuted()); $('#p-snd').textContent = 'ЗВУК: ' + (SFX.isMuted() ? 'ВЫКЛ' : 'ВКЛ'); sfx('click'); });
  $('#p-out').addEventListener('click', async () => { sfx('click'); stopOnline(); modal('#m-prof', false); await window.Account.logout(); $('#l-pin').value = ''; $('#l-admin').hidden = true; openLogin(); });
  if (window.SFX && LS.get('dmg_muted', false)) SFX.setMuted(true);

  // ---------- частицы ----------
  const parts = [];
  function dust(x, y) { for (let i = 0; i < 2; i++) parts.push({ x: x + (Math.random() - 0.5) * 10, y: y - 2, vx: (Math.random() - 0.5) * 20, vy: -8 - Math.random() * 10, life: 0.5, max: 0.5, r: 2 + Math.random() * 2, col: 'rgba(200,180,140,' }); }
  function coinBurst() {
    $('#h-coins').classList.remove('pop'); void $('#h-coins').offsetWidth; $('#h-coins').classList.add('pop');
    for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 60 + Math.random() * 90; parts.push({ x: P.x, y: P.y - 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.1, max: 1.1, coin: true, r: 4 }); }
  }

  // ================= игроки онлайн, эмоции, объявления, бан =================
  const others = new Map();
  let onlineList = [], onlineOff = null, annOff = null, banOff = null, meOff = null, newPlayer = false;
  let curG = null, curZone = 'town', curFloor = null, presT = 0, moveDirty = false, myEmote = null, emoCd = 0;
  const lastSent = { x: 0, y: 0 };
  const inGame = () => scene === 'town' || scene === 'shop' || scene === 'tower' || scene === 'bm' || scene === 'wheel' || scene === 'game';
  const alive = d => d && window.Account && window.Account.now() - (d.at || 0) < 20000;
  function sendFull(zone, extra = {}) {
    const A = window.Account; if (!A || !A.profile) return;
    curZone = zone; if (zone !== 'tower') curFloor = null; else if (extra.floor) curFloor = extra.floor;
    if (zone === 'game') { if (extra.g) curG = extra.g; } else curG = null;
    lastSent.x = P.x; lastSent.y = P.y;
    A.presence({ zone, x: Math.round(P.x), y: Math.round(P.y), floor: zone === 'tower' ? curFloor : null, g: curG, ...extra });
  }
  function startOnline() {
    const A = window.Account;
    if (!onlineOff) onlineOff = A.watchOnline(list => { onlineList = list || []; syncOthers(); });
    if (!annOff) annOff = A.watchAnnounce(showAnnounce);
    if (banOff) banOff(); banOff = A.watchBan(b => { if (A.banActive(b)) kicked(b); });
    if (meOff) meOff(); meOff = A.watchMe(ch => {
      if (ch.coins > 0) { coinBurst(); toast('Данчик подарил тебе +' + ch.coins + ' DanCoin!', 3.5); sfx('win'); }
      if (ch.nick) { $('#h-nick').textContent = ch.nick; toast('Данчик сменил тебе ник на ' + ch.nick, 3.5); }
    });
    sendFull('town');
    A.event(newPlayer ? 'new' : 'join', newPlayer ? 'новый игрок — создал персонажа' : 'зашёл в город'); newPlayer = false;
  }
  function stopOnline() {
    [onlineOff, annOff, banOff, meOff].forEach(f => { try { f && f(); } catch (e) {} });
    onlineOff = annOff = banOff = meOff = null; others.clear(); onlineList = []; myEmote = null;
    $('#banner').classList.remove('on'); $('#emotes').classList.remove('on');
  }
  setInterval(() => { if (inGame() && !document.hidden && window.Account && Account.profile) sendFull(curZone); }, 5000);
  document.addEventListener('visibilitychange', () => {
    const A = window.Account; if (!A || !A.profile || !inGame()) return;
    if (document.hidden) A.leave(); else sendFull(curZone);
  });
  function syncOthers() {
    const me = window.Account.key, seen = new Set();
    onlineList.forEach(d => {
      if (!d || d.key === me || !d.nick || typeof d.x !== 'number') return;
      seen.add(d.key);
      let o = others.get(d.key);
      if (!o) { o = { x: d.x, y: d.y, walk: 0, moving: false, emoteT: 0, emoteAt: d.emoteAt || 0, seed: Math.random() * 9 }; others.set(d.key, o); }
      o.d = d; o.tx = d.x; o.ty = d.y;
      if (d.zone !== 'town') { o.x = d.x; o.y = d.y; }
      if (d.emoteAt && d.emoteAt !== o.emoteAt) { o.emoteAt = d.emoteAt; if (EMO[d.emote]) o.emoteT = 3; }
    });
    for (const k of others.keys()) if (!seen.has(k)) others.delete(k);
    updateOnline();
  }
  function updateOnline() {
    let n = 1; others.forEach(o => { if (alive(o.d)) n++; });
    $('#h-online span').textContent = n;
  }
  $('#h-online').addEventListener('click', e => {
    e.stopPropagation(); sfx('click');
    const names = [...others.values()].filter(o => alive(o.d)).map(o => o.d.admin ? 'Данчик' : o.d.nick);
    toast(names.length ? 'Онлайн: ' + names.slice(0, 12).join(', ') + (names.length > 12 ? ' и ещё ' + (names.length - 12) : '') : 'Сейчас в городе только ты', 3.5);
  });
  function moveOthers(dt) {
    let admHere = false;
    others.forEach(o => {
      const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), sp = Math.max(160, d * 5) * dt;
      if (d > 400 || d <= sp) { o.x = o.tx; o.y = o.ty; } else { o.x += dx / d * sp; o.y += dy / d * sp; }
      o.moving = d > 0.6; if (o.moving) o.walk += dt;
      if (o.emoteT > 0) o.emoteT -= dt;
      if (o.d.admin && o.d.zone === 'town' && alive(o.d)) admHere = true;
    });
    // пока Данчик (админ) гуляет по городу сам, его NPC-копия прячется
    const dn = NPCS.find(n => n.id === 'danchik'); if (dn) dn.hidden = !!(window.Account.isAdmin || admHere);
    if (emoCd > 0) emoCd -= dt;
    if (myEmote) { myEmote.t -= dt; if (myEmote.t <= 0) myEmote = null; }
  }
  // эмоции: только готовые фразы, без свободного чата
  let EMO = [];
  function buildEmotes() {
    EMO = window.Account.EMOTES || [];
    const box = $('#emotes'); if (box.children.length) return;
    EMO.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; if (t === '♥') b.classList.add('heart'); b.addEventListener('click', e => { e.stopPropagation(); doEmote(i); }); box.appendChild(b); });
  }
  $('#h-emote').addEventListener('click', e => { e.stopPropagation(); sfx('click'); $('#emotes').classList.toggle('on'); });
  function doEmote(i) {
    if (!EMO[i] || scene !== 'town') return;
    $('#emotes').classList.remove('on');
    if (emoCd > 0) return;
    emoCd = 2; myEmote = { text: EMO[i], t: 3 }; sfx('blip'); PROG.track('emote');
    window.Account.emote(i);
  }
  // объявление Данчика на весь город
  let annTimer = 0;
  function showAnnounce(a) {
    const el = $('#banner'); clearTimeout(annTimer);
    const left = a && a.text ? (a.at || 0) + (a.sec || 20) * 1000 - window.Account.now() : 0;
    if (left <= 0) { el.classList.remove('on'); return; }
    el.textContent = ''; const b = document.createElement('b'); b.textContent = 'ДАНЧИК ОБЪЯВЛЯЕТ'; el.append(b, document.createTextNode(a.text));
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sfx('ding');
    annTimer = setTimeout(() => el.classList.remove('on'), Math.min(left, 600000));
  }
  // бан прилетел во время игры
  async function kicked(b) {
    if (!inGame()) return;
    if (scene === 'tower') TOWER.stop();
    if (scene === 'game') GAMES.stop();
    if (SHOP.isOpen) SHOP.st.open = false;
    $$('.modal.on').forEach(m => m.classList.remove('on')); onModalClose();
    stopOnline(); await window.Account.logout(); $('#l-pin').value = '';
    openLogin(); showBan(b.until); sfx('lose');
  }

  // ================= админка =================
  let aTab = 'online', aOff = null, feed = [], aProfiles = null, aSel = null, aQuery = '';
  const GNAME = { sky: 'Небо Пери', run: 'Побег от Анона', arrows: 'Стрелы Альбины', rhythm: 'Ритм Yarrooww?', hide: 'Прятки с Аноном' };
  const ZONE = { town: 'в городе', shop: 'в ларьке', tower: 'в башне', bm: 'у #орешек', game: 'в мини-игре' };
  const EVN = { join: ['ВХОД', '#8fd3ff'], new: ['НОВЫЙ', '#5fe3a1'], buy: ['ПОКУПКА', '#ffd34d'], tower: ['БАШНЯ', '#d58bff'], win: ['ПОБЕДА', '#ff8a3d'], bm: ['КОСТИ', '#ff5fa8'], badge: ['ЗНАЧОК', '#ffe28a'], game: ['РЕКОРД', '#4ac0ff'] };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ago = at => { const s = Math.max(0, Math.round((window.Account.now() - at) / 1000)); return s < 60 ? s + ' с' : s < 3600 ? Math.round(s / 60) + ' мин' : Math.round(s / 3600) + ' ч'; };
  const hhmm = at => new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  function abtn(label, cls, fn, sure) {
    const b = el('button', cls, label); let armed = 0;
    b.addEventListener('click', async e => {
      e.stopPropagation(); sfx('click');
      if (sure && performance.now() - armed > 3000) { armed = performance.now(); b.textContent = 'ТОЧНО?'; setTimeout(() => { if (b.isConnected) b.textContent = label; }, 3000); return; }
      b.disabled = true; try { await fn(); } catch (er) { toast('Ошибка: ' + (er.message || 'нет прав')); } b.disabled = false;
    });
    return b;
  }
  $('#h-admin').addEventListener('click', e => { e.stopPropagation(); sfx('click'); openAdmin('online'); });
  $$('#a-tabs [data-at]').forEach(b => b.addEventListener('click', () => { sfx('click'); openAdmin(b.dataset.at); }));
  function openAdmin(tab) {
    if (!window.Account.isAdmin) return;
    aTab = tab; aSel = null; modal('#m-admin');
    $$('#a-tabs [data-at]').forEach(b => b.classList.toggle('on', b.dataset.at === tab));
    if (aOff) { aOff(); aOff = null; }
    if (tab === 'feed') aOff = window.Account.admin.watchEvents(list => { feed = list || []; if (aTab === 'feed' && !aSel) renderAdmin(); });
    if (tab === 'players') { aProfiles = null; window.Account.admin.listProfiles().then(l => { aProfiles = l || []; if (aTab === 'players' && !aSel) renderAdmin(); }).catch(() => { aProfiles = []; renderAdmin(); }); }
    renderAdmin();
  }
  function renderAdmin() {
    const box = $('#a-body'); box.textContent = '';
    if (aSel) return renderCard(box);
    if (aTab === 'online') {
      const me = window.Account.profile;
      const r0 = el('div', 'a-row'); r0.append(el('span', 'who', 'Данчик (ты)'), el('span', 'where', ZONE[curZone] || ''), el('span', 'tm', 'сейчас')); box.appendChild(r0);
      const list = [...others.values()].filter(o => alive(o.d));
      if (!list.length) box.appendChild(el('p', 'soft', 'Кроме тебя сейчас никого нет.'));
      list.forEach(o => {
        const d = o.d, r = el('div', 'a-row');
        r.append(el('span', 'who', d.nick), el('span', 'where', (d.zone === 'game' && d.g && GNAME[d.g.split('-')[0]] ? '«' + GNAME[d.g.split('-')[0]] + '»' : ZONE[d.zone] || '') + (d.zone === 'tower' && d.floor ? ' · этаж ' + d.floor : '')), abtn('КАРТОЧКА', '', () => openCard(d.key)));
        box.appendChild(r);
      });
      void me;
    } else if (aTab === 'feed') {
      const top = el('div', 'acts-top'); top.appendChild(abtn('ОЧИСТИТЬ ЛЕНТУ', 'red', async () => { await window.Account.admin.clearEvents(); feed = []; renderAdmin(); }, true)); box.appendChild(top);
      if (!feed.length) box.appendChild(el('p', 'soft', 'Пока пусто. Тут видно, кто зашёл, что купил и как прошёл башню.'));
      feed.forEach(ev => {
        const r = el('div', 'a-row feed'), t = EVN[ev.type] || [ev.type, '#fff'];
        const tg = el('span', 'tg', t[0]); tg.style.color = t[1];
        const w = el('span', 'who'); w.append(el('span', 'feed-t', ev.at ? hhmm(ev.at) : ''), document.createTextNode(ev.nick + ' — ' + (ev.text || '')));
        r.append(w, tg, ev.key ? abtn('ИГРОК', '', () => openCard(ev.key)) : el('span'));
        box.appendChild(r);
      });
    } else if (aTab === 'players') {
      const inp = el('input', 'a-in'); inp.placeholder = 'Поиск по нику'; inp.value = aQuery;
      inp.addEventListener('input', () => { aQuery = inp.value; drawList(); }); box.appendChild(inp);
      const listBox = el('div'); box.appendChild(listBox);
      function drawList() {
        listBox.textContent = '';
        if (!aProfiles) { listBox.appendChild(el('p', 'soft', 'Загрузка…')); return; }
        const q = aQuery.trim().toLowerCase();
        const arr = aProfiles.filter(p => p.key !== 'danchik' && (!q || String(p.nick || p.key).toLowerCase().includes(q) || p.key.includes(q))).sort((a, b) => (b.created || 0) - (a.created || 0));
        listBox.appendChild(el('p', 'soft', 'Всего игроков: ' + aProfiles.filter(p => p.key !== 'danchik').length + (q ? ' · найдено: ' + arr.length : '')));
        arr.slice(0, 80).forEach(p => { const r = el('div', 'a-row'); r.append(el('span', 'who', p.nick || p.key), el('span', 'where', (p.coins || 0) + ' DC'), abtn('КАРТОЧКА', '', () => openCard(p.key))); listBox.appendChild(r); });
      }
      drawList();
    } else if (aTab === 'ann') {
      const ta = el('textarea', 'a-in'); ta.maxLength = 120; ta.placeholder = 'Текст объявления (до 120 символов). Увидят все в городе.'; box.appendChild(ta);
      let sec = 30; const row = el('div', 'acts'); row.style.display = 'flex'; row.style.gap = 'calc(var(--u) * 6)';
      const durs = [[30, '30 СЕК'], [120, '2 МИН'], [600, '10 МИН']].map(([v, l]) => { const b = abtn(l, v === sec ? 'gold' : '', () => { sec = v; durs.forEach(x => x.classList.toggle('gold', x === b)); }); return b; });
      durs.forEach(b => row.appendChild(b));
      row.appendChild(abtn('ОТПРАВИТЬ', 'green', async () => { const t = ta.value.trim(); if (!t) { toast('Сначала напиши текст'); return; } await window.Account.admin.announce(t, sec); toast('Объявление отправлено'); ta.value = ''; }));
      row.appendChild(abtn('УБРАТЬ', 'red', async () => { await window.Account.admin.announce('', 0); toast('Объявление убрано'); }));
      const card = el('div', 'a-card'); card.appendChild(row); box.appendChild(card);
    }
  }
  async function openCard(key) {
    aSel = { key, loading: true }; renderAdmin();
    const A = window.Account.admin;
    const [p, rec, ban] = await Promise.all([A.getProfile(key), A.getRecord(key), A.getBan(key)].map(x => x.catch(() => null)));
    if (!aSel || aSel.key !== key) return;
    aSel = { key, p, rec, ban }; renderAdmin();
  }
  function renderCard(box) {
    const s = aSel, A = window.Account.admin;
    box.appendChild(abtn('◀ НАЗАД', '', () => { aSel = null; renderAdmin(); }));
    if (s.loading) { box.appendChild(el('p', 'soft', 'Загрузка…')); return; }
    if (!s.p) { box.appendChild(el('p', 'soft', 'Профиль не найден.')); return; }
    const card = el('div', 'a-card'), kv = el('div', 'kv'), on = others.get(s.key);
    const banOn = window.Account.banActive(s.ban);
    [['Ник', s.p.nick], ['Логин', s.key], ['DanCoin', s.p.coins || 0], ['Вещей', Object.keys(s.p.owned || {}).length],
     ['Башня', s.rec ? (s.rec.floor >= 16 ? 'прошёл' : 'этаж ' + s.rec.floor) + ' · ' + DNAME[s.rec.d] + ' · ' + fmtTime(s.rec.timeMs) : 'нет рекорда'],
     ['Создан', s.p.created ? fmtDate(s.p.created) : '—'], ['Сейчас', on && alive(on.d) ? ZONE[on.d.zone] : 'не в сети'],
     ['Бан', banOn ? (s.ban.until ? 'до ' + fmtDate(s.ban.until) : 'навсегда') : 'нет']].forEach(([k, v]) => kv.append(el('span', '', k), el('span', '', String(v))));
    card.appendChild(kv);
    const acts = el('div', 'acts'), re = () => openCard(s.key);
    acts.append(
      abtn('+100', 'gold', async () => { await A.giveCoins(s.key, 100); toast('+100 DanCoin для ' + s.p.nick); re(); }),
      abtn('+1000', 'gold', async () => { await A.giveCoins(s.key, 1000); toast('+1000 DanCoin для ' + s.p.nick); re(); }),
      abtn('−100', '', async () => { await A.giveCoins(s.key, -100); toast('−100 DanCoin у ' + s.p.nick); re(); }));
    if (banOn) acts.append(abtn('РАЗБАН', 'green', async () => { await A.unban(s.key); toast(s.p.nick + ' разбанен'); re(); }));
    else acts.append(
      abtn('БАН 1 ДЕНЬ', 'red', async () => { await A.ban(s.key, 864e5); toast(s.p.nick + ' в бане на день'); re(); }, true),
      abtn('БАН 7 ДНЕЙ', 'red', async () => { await A.ban(s.key, 7 * 864e5); toast(s.p.nick + ' в бане на неделю'); re(); }, true),
      abtn('БАН НАВСЕГДА', 'red', async () => { await A.ban(s.key, 0); toast(s.p.nick + ' забанен навсегда'); re(); }, true));
    acts.append(
      abtn('СБРОСИТЬ РЕКОРД', '', async () => { await A.resetRecord(s.key); toast('Рекорд ' + s.p.nick + ' удалён'); re(); }, true),
      abtn('СМЕНИТЬ НИК', '', async () => { const n = await A.rename(s.key); toast('Ник заменён на ' + n); re(); }, true));
    card.appendChild(acts); box.appendChild(card);
  }


  // ================= этап 5: «Всё или ничего», колесо Пери, задания, значки, пасхалки =================
  // отрывок трека для граффити (15 секунд). Пока файла нет — играет короткий бит.
  const TRACK_URL = 'audio/yarrooww.mp3';
  const floats = []; let notes = null, walkAcc = 0, stopBeat = null, trackAudio = null;
  const manhole = { n: 0, at: 0 };
  const floatAt = (x, y, text, col = '#fff') => floats.push({ x, y, text, col, t: 1.3 });
  function sayAt(x, y, text, sec = 4.2) { speech = { who: { x, y }, text: text.replace(/\{name\}/g, name()), t: sec }; }
  // задания и значки
  PROG.hooks.profile = () => window.Account && Account.profile;
  PROG.hooks.save = patch => window.Account.save(patch).catch(() => {});
  PROG.hooks.addCoins = n => window.Account.addCoins(n).then(() => { if (scene === 'town') coinBurst(); }).catch(() => {});
  PROG.hooks.now = () => window.Account ? Account.now() : Date.now();
  PROG.hooks.toast = (t, s) => toast(t, s);
  PROG.hooks.sfx = n => sfx(n);
  PROG.hooks.event = (type, text) => window.Account.event(type, text);
  PROG.hooks.onChange = () => { if ($('#m-quests').classList.contains('on')) renderQuests(); if ($('#m-badges').classList.contains('on')) renderBadges(); };
  // казино и колесо
  CASINO.hooks.profile = () => window.Account && Account.profile;
  CASINO.hooks.spend = n => window.Account.spend(n);
  CASINO.hooks.add = n => window.Account.addCoins(n);
  CASINO.hooks.sfx = n => sfx(n);
  CASINO.hooks.track = (t, o) => PROG.track(t, o);
  CASINO.hooks.event = (t, x) => window.Account.event(t, x);
  CASINO.hooks.daily = () => PROG.daily();
  CASINO.hooks.markWheel = () => { const d = PROG.daily(); if (d) { d.wheel = true; window.Account.save({ daily: d }).catch(() => {}); } };
  CASINO.hooks.msToNextDay = () => PROG.msToNextDay();
  CASINO.hooks.close = () => { show('town'); drawAvatars(); sendFull('town'); };
  function openCasino(which) {
    for (const k in K) K[k] = false; target = null; joy = null;
    sfx(which === 'bm' ? 'doors' : 'whoosh'); CASINO.open(which); show(which);
    if (which === 'bm') sendFull('bm');
  }
  // подсказки «!» над колесом (если сегодня не крутил) и доской заданий (если есть награда)
  function hints() {
    const d = PROG.daily(); if (!d) return;
    const mark = (x, y, col) => { const b = Math.sin(T * 4) * 3; ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y + b, 9, 0, TAU); ctx.fill(); ctx.restore(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a1020'; ctx.beginPath(); ctx.arc(x, y + b, 9, 0, TAU); ctx.stroke(); ctx.fillStyle = '#3a1c10'; ctx.font = '9px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x + 0.5, y + b + 1); };
    if (!d.wheel) mark(TOWN.SPOT.wheel.x, TOWN.SPOT.wheel.y - 182, '#ffe28a');
    if (nyState().on && !d.nyGift) mark(TOWN.CX + 28, TOWN.CY - 150, '#5fe3a1');
    const qs = PROG.list();
    if (qs.some(q => q.done && !q.got)) mark(TOWN.SPOT.quests.x, TOWN.SPOT.quests.y - 166, '#ffd34d');
  }
  // доска заданий
  function openQuests() { sfx('click'); renderQuests(); modal('#m-quests'); }
  function renderQuests() {
    const box = $('#q-list'), foot = $('#q-foot'); box.textContent = ''; foot.textContent = '';
    if (window.Account.isAdmin) { box.appendChild(el('p', 'soft', 'У Данчика заданий нет — ты тут главный. Игроки видят 3 задания в день.')); }
    PROG.list().forEach(q => {
      const r = el('div', 'q-row' + (q.got ? ' got' : q.done ? ' done' : ''));
      const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 92; CHARS.avatar(cv2.getContext('2d'), q.npc, 46, 46, 44, { t: 0.5 });
      const mid = el('div'), who = el('div', 'q-who', q.who); who.style.color = NAME_COL[q.npc] || '#ffd34d';
      const bar = el('div', 'q-bar'), fillEl = el('i'); fillEl.style.width = Math.round(q.prog / q.goal * 100) + '%'; bar.appendChild(fillEl);
      mid.append(who, el('div', 'q-txt', q.text), bar, el('div', 'q-num', q.unit ? Math.floor(q.prog / 60) + ':' + String(q.prog % 60).padStart(2, '0') + ' из 2:00' : q.prog + ' / ' + q.goal));
      const side = el('div', 'q-side'), rew = el('div', 'q-rew'); rew.append(el('i', 'coin'), document.createTextNode('+' + q.reward));
      side.appendChild(rew);
      if (q.got) side.appendChild(el('span', 'ok', 'ГОТОВО'));
      else if (q.done && !window.Account.isAdmin) { const b = el('button', '', 'ЗАБРАТЬ'); b.addEventListener('click', async () => { b.disabled = true; const n = await PROG.claim(q.id); if (n) { toast('+' + n + ' DanCoin за задание!', 2.6); sfx('win'); } renderQuests(); }); side.appendChild(b); }
      r.append(cv2, mid, side); box.appendChild(r);
    });
    const d = PROG.daily(), ms = PROG.msToNextDay(), hh = Math.floor(ms / 3600e3), mm = Math.floor(ms % 3600e3 / 60e3);
    foot.textContent = (d && d.bonus ? 'Бонус за все три получен! ' : 'Выполни все три — бонус +' + PROG.BONUS + ' DanCoin. ') + 'Новые задания через ' + hh + ' ч ' + mm + ' мин.';
  }
  // значки
  $('#p-badges').addEventListener('click', () => { sfx('click'); modal('#m-prof', false); renderBadges(); modal('#m-badges'); });
  function renderBadges() {
    const p = window.Account.profile, got = (p && p.badges) || {}, grid = $('#b-grid'); grid.textContent = '';
    $('#b-count').textContent = 'Собрано ' + Object.keys(got).length + ' из ' + PROG.BADGES.length;
    PROG.BADGES.forEach(b => {
      const on = !!got[b.id], cell = el('div', 'b-cell' + (on ? '' : ' off')), cv2 = document.createElement('canvas'); cv2.width = 92; cv2.height = 104;
      PROG.drawBadge(cv2.getContext('2d'), b.id, 46, 40, 34, !on);
      cell.append(cv2, el('b', '', on || !b.secret ? b.name : '???'), el('span', '', on || !b.secret ? b.desc : 'Секретный значок'));
      grid.appendChild(cell);
    });
  }
  // пасхалки
  const BENCH = ['Это моя скамейка. Здесь Данчик когда-то… неважно.', 'Садись. Только не говори Данчику, что я тут грущу.', 'Сердце на спинке нацарапал не он. Ну… может, и он.', 'Скамейка помнит всё. Даже то, что Данчик хотел бы забыть.'];
  const ANON_EYES = ['Я всегда смотрю, {name}.', 'Ты меня не видел. Понял?', '13-й этаж существует. Ищи люк.'];
  let benchI = 0, eyesI = 0;
  function egg(s) {
    const A = window.Account, d = PROG.daily();
    if (s.n === 1) {
      const now = performance.now(); if (now - manhole.at > 4000) manhole.n = 0;
      manhole.n++; manhole.at = now; sfx(manhole.n >= 13 ? 'scare' : 'clunk'); floatAt(700, 380, String(manhole.n), manhole.n >= 10 ? '#ff4a5a' : '#fff');
      if (manhole.n === 7) sayAt(700, 430, 'Из люка что-то стучит в ответ…', 2.5);
      if (manhole.n >= 13) {
        manhole.n = 0; PROG.track('egg', { n: 1 }); toast('Люк открылся… тебя затянуло на 13-й этаж!', 2.4, true); TOWER.hooks.vibrate([60, 40, 120]);
        const reward = A.isAdmin ? 0 : d && d.secret13 ? 13 : 113;
        setTimeout(() => { modal('#m-tower', false); for (const k in K) K[k] = false; target = null; joy = null; show('tower'); sfx('doors'); TOWER.start({ secret: true, reward }); sendFull('tower', { floor: 13 }); }, 900);
      }
    } else if (s.n === 2) {
      sfx('scare'); sayAt(1185, 268, ANON_EYES[eyesI++ % ANON_EYES.length], 3.5); PROG.track('egg', { n: 2 });
    } else if (s.n === 3) {
      sfx('blip'); const al = NPCS.find(n => n.id === 'albina'); sayAt(al.x, al.y, BENCH[benchI++ % BENCH.length]); PROG.track('egg', { n: 3 });
    } else if (s.n === 4) {
      if (notes) { toast('Трек уже играет ♪'); return; }
      PROG.track('egg', { n: 4 }); notes = { t: 14 };
      const fallback = () => { stopBeat = window.SFX && SFX.beat ? SFX.beat(14) : null; };
      try {
        if (window.SFX && SFX.isMuted()) { toast('Звук выключен — включи его в профиле, чтобы послушать трек', 3.5); return; }
        if (!TRACK_URL) { fallback(); toast('♪ Yarrooww? — играет у граффити', 3); return; }
        trackAudio = new Audio(TRACK_URL); trackAudio.volume = 0.8;
        trackAudio.addEventListener('error', () => { trackAudio = null; fallback(); }, { once: true });
        trackAudio.play().then(() => setTimeout(() => { if (trackAudio) { trackAudio.pause(); trackAudio = null; } }, 15000)).catch(() => { trackAudio = null; fallback(); });
      } catch (e) { fallback(); }
      toast('♪ Yarrooww? — «знаю»', 3.5);
    } else if (s.n === 5) {
      const st = PROG.stats(), n = (st.cat || 0) + 1;
      sfx(n % 5 === 0 ? 'meow' : 'purr'); floatAt(790 + (Math.random() - 0.5) * 16, 962, '♥', '#ff6a8a'); PROG.track('cat'); if (!st.eggs.e5) PROG.track('egg', { n: 5 });
      if (n < 15) floatAt(806, 975, n + '/15', '#fff');
    } else if (s.n === 6) {
      if (!d) return;
      if (A.isAdmin || d.stash) { sfx('click'); sayAt(1590, 1150, d.stash ? 'Пусто. Кто-то уже забрал… Загляни завтра.' : 'Тайник для игроков. Тебе, Данчик, и так хватает.', 3); }
      else { d.stash = true; A.save({ daily: d }).catch(() => {}); A.addCoins(25).then(() => coinBurst()).catch(() => {}); sfx('ding'); toast('Тайник под деревом: +25 DanCoin!', 3); }
      PROG.track('egg', { n: 6 });
    } else if (s.n === 7) {
      sfx('click'); sayAt(150, 200, 'Табличка: «СКОРО». Следы ведут за город… Новая игра уже в пути!', 4.5); PROG.track('egg', { n: 7 });
    }
  }

  // ================= мини-игры в зданиях =================
  let gameId = null, gameOpt = null, gOff = null;
  const lbId = (id, opt) => opt ? id + '-' + opt : id;
  function openGame(id) {
    const def = GAMES.REG[id]; if (!def) return;
    gameId = id; const opts = def.options || [];
    gameOpt = opts.length ? (LS.get('dmg_gopt_' + id, opts[0].id)) : null;
    if (opts.length && !opts.some(o => o.id === gameOpt)) gameOpt = opts[0].id;
    $('#g-title').textContent = def.title; $('#g-title').style.color = def.color || '#ffd34d';
    $('#g-story').textContent = fmtLine(def.story);
    const cv2 = $('#g-av'), x = cv2.getContext('2d'); x.clearRect(0, 0, 120, 120); CHARS.avatar(x, def.host, 60, 60, 58, { t: 0.5 });
    const box = $('#g-opts'); box.textContent = '';
    opts.forEach(o => { const b = el('button', 'diff' + (o.id === gameOpt ? ' on' : '')); b.append(el('b', '', o.label), el('span', '', o.sub)); b.addEventListener('click', () => { gameOpt = o.id; LS.set('dmg_gopt_' + id, o.id); sfx('click'); [...box.children].forEach(c2 => c2.classList.toggle('on', c2 === b)); renderGameTop(); }); box.appendChild(b); });
    renderGameTop(); modal('#m-game');
  }
  function renderGameTop() {
    const def = GAMES.REG[gameId], lb = lbId(gameId, gameOpt), A = window.Account, unit = def.unit ? ' ' + def.unit : '';
    const best = A.gameBest(lb); $('#g-best').textContent = A.isAdmin ? 'Админ в рекорды не попадает' : best != null ? `Твой рекорд: ${best}${unit}` : 'Ты ещё не играл' + (A.profile && A.profile.base === 'girl' ? 'а' : '') + ' — самое время!';
    if (gOff) { gOff(); gOff = null; }
    const top = $('#g-top'); top.textContent = 'Загрузка…';
    const me = (A.key || '');
    gOff = A.watchGame(lb, arr => {
      if (!arr) { top.textContent = 'Не удалось загрузить'; return; }
      if (!arr.length) { top.textContent = 'Пока пусто. Стань первым!'; return; }
      top.textContent = '';
      arr.slice(0, 10).forEach((r, i) => { const row = el('div', 'r' + (r.key === me ? ' me' : '')); row.append(el('span', '', '#' + (i + 1)), el('span', '', r.name), el('span', 's', r.score + unit)); top.appendChild(row); });
    });
  }
  $('#g-go').addEventListener('click', () => {
    if (!gameId) return; sfx('click'); modal('#m-game', false); onModalClose();
    for (const k in K) K[k] = false; target = null; joy = null;
    show('game'); GAMES.start(gameId, gameOpt);
  });
  GAMES.hooks.profile = () => window.Account && Account.profile;
  GAMES.hooks.sfx = n => sfx(n);
  GAMES.hooks.vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  GAMES.hooks.start = (id, opt) => { window.Account.gameStart(lbId(id, opt)).catch(() => {}); sendFull('game', { g: lbId(id, opt) }); };
  GAMES.hooks.finish = async ({ id, score, coins, win, stats, opt }) => {
    const A = window.Account;
    if (coins) await A.addCoins(coins).catch(() => {});
    PROG.track('game', { id, score, win, stats }); PROG.track('coins');
    const r = await A.gameSave(lbId(id, opt), score).catch(() => ({}));
    if (r && r.newBest && r.place && r.place <= 3) A.event('game', `${r.place}-е место в «${GNAME[id] || id}»: ${score}`);
    return r;
  };
  GAMES.hooks.exit = ({ id, coins }) => {
    GAMES.stop(); show('town'); drawAvatars(); sendFull('town');
    const b = Object.values(TOWN.B).find(x => x.gid === id); if (b) { P.x = b.x; P.y = b.y + 46; cam.x = clamp(P.x - LW / 2, 0, TOWN.W - LW); cam.y = clamp(P.y - LH * 0.58, 0, TOWN.H - LH); }
    if (coins) setTimeout(() => { coinBurst(); toast('+' + coins + ' DanCoin!', 2.6); sfx('ding'); }, 200);
  };
  GAMES.wantsPad = () => !!(GAMES.on && GAMES.S.def && GAMES.S.def.pad && !GAMES.S.paused && (GAMES.S.mode === 'play' || GAMES.S.mode === 'count'));

  // ================= Новый год: снег, салют, подарок под ёлкой =================
  const flakes = [], rockets = [], sparks = []; let fwT = 0, nySaid = false;
  function drawSnow(dt) {
    if (!nyState().on) return;
    while (flakes.length < 90) flakes.push({ x: Math.random() * 900, y: Math.random() * LH, r: 0.8 + Math.random() * 2, vy: 14 + Math.random() * 26, ph: Math.random() * 6 });
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    flakes.forEach(f => { f.y += f.vy * dt; f.ph += dt; const x = (f.x + Math.sin(f.ph) * 10) % (LW + 20); if (f.y > LH + 4) { f.y = -4; f.x = Math.random() * LW; } ctx.globalAlpha = 0.5 + f.r * 0.2; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
  }
  function drawFireworks(dt) {
    const ny = nyState(); if (!ny.fw) return;
    if (ny.midnight && !nySaid) { nySaid = true; toast('С Новым годом, ' + name() + '! Салют в честь тебя!', 4, true); sfx('win'); }
    fwT -= dt;
    if (fwT <= 0) { fwT = 0.9 + Math.random() * 1.4; rockets.push({ x: 60 + Math.random() * (LW - 120), y: LH + 5, vy: -(260 + Math.random() * 90), top: 40 + Math.random() * 110, col: ['#ff3a4a', '#ffd34d', '#4ac0ff', '#5fe3a1', '#ff8fe0', '#b04bff'][Math.floor(Math.random() * 6)] }); sfx('firework'); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.y += r.vy * dt;
      ctx.fillStyle = '#fff3c8'; ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, TAU); ctx.fill();
      if (r.y <= r.top) { rockets.splice(i, 1); for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, v = 60 + Math.random() * 70; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.3 + Math.random() * 0.5, col: k % 5 ? r.col : '#ffffff' }); } }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const q = sparks[i]; q.life -= dt; if (q.life <= 0) { sparks.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 40 * dt; q.vx *= 1 - dt; q.vy *= 1 - dt * 0.6;
      ctx.globalAlpha = Math.min(1, q.life); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function openGift() {
    const A = window.Account, d = PROG.daily(); if (!d) return;
    if (A.isAdmin) { sayAt(960, 640, 'Подарки — для игроков. Ты же тут Дед Мороз, Данчик!', 3.5); sfx('bells'); return; }
    if (d.nyGift) { sfx('click'); sayAt(960, 640, 'Сегодня подарок уже твой. Завтра под ёлкой будет новый!', 3.5); return; }
    const st = PROG.stats(), ny = nyState();
    const amount = !st.nyGifts ? 150 : ny.md === '01-01' ? 300 : 30 + Math.floor(Math.random() * 71);
    d.nyGift = true; A.save({ daily: d }).catch(() => {});
    A.addCoins(amount).then(() => coinBurst()).catch(() => {});
    sfx('bells'); setTimeout(() => sfx('win'), 300);
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 70 + Math.random() * 110; parts.push({ x: 960, y: 640, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1.2, max: 1.2, coin: true, r: 4 }); }
    floatAt(960, 600, '+' + amount, '#ffd34d');
    toast((ny.md === '01-01' ? 'С Новым годом! ' : '') + 'Подарок под ёлкой: +' + amount + ' DanCoin!', 3.2, true);
    PROG.track('gift');
  }
  // ---------- шаг ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const solid = (x, y) => TOWN.blocked(x, y) || NPCS.some(n => !n.hidden && Math.hypot(n.x - x, n.y - y) < 20);
  let dustT = 0, trailT = 0;
  function step(dt) {
    let mx = (K.r || PAD.r ? 1 : 0) - (K.l || PAD.l ? 1 : 0), my = (K.d || PAD.d ? 1 : 0) - (K.u || PAD.u ? 1 : 0);
    if (mx || my) target = null;
    if (joy && !joy.mouse && !coarse) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 40); mx = dx / d * k; my = dy / d * k; target = null; } }
    if (!mx && !my && target) { const dx = target.x - P.x, dy = target.y - P.y, d = Math.hypot(dx, dy); if (d < 4) target = null; else { mx = dx / d; my = dy / d; } }
    const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
    P.moving = len > 0.05;
    if (P.moving) {
      const sp = 150 * dt; let ok = false;
      const nx = P.x + mx * sp; if (!solid(nx, P.y)) { P.x = nx; ok = true; }
      const ny = P.y + my * sp; if (!solid(P.x, ny)) { P.y = ny; ok = true; }
      if (!ok) target = null;
      P.walk += dt * Math.min(1, len);
      if (ok) { walkAcc += dt; if (walkAcc >= 5) { walkAcc -= 5; PROG.track('walk', { sec: 5 }); } }
      dustT -= dt; if (dustT <= 0 && ok) { dustT = 0.16; dust(P.x, P.y); }
      const pf = window.Account && Account.profile && Account.profile.outfit;
      if (ok && pf && pf.fx === 'coin_trail') { trailT -= dt; if (trailT <= 0) { trailT = 0.14; parts.push({ x: P.x + (Math.random() - 0.5) * 12, y: P.y - 6, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 40, life: 0.7, max: 0.7, coin: true, r: 2.6 }); } }
    }
    cam.x += (clamp(P.x - LW / 2, 0, TOWN.W - LW) - cam.x) * (1 - Math.exp(-dt * 8));
    cam.y += (clamp(P.y - LH * 0.58, 0, TOWN.H - LH) - cam.y) * (1 - Math.exp(-dt * 8));
    const nn = findNear(), was = near; near = nn;
    const lbl = near ? (near.npc ? 'ГОВОРИТЬ' : near.spot.label || KIND_LABEL[near.spot.kind]) : '';
    if (!near || !near.spot || near.spot.n !== 1) manhole.n = Math.max(0, manhole.n - (performance.now() - manhole.at > 4000 ? 13 : 0));
    if (lbl !== actBtn.textContent || !!was !== !!near) { actBtn.textContent = lbl; actBtn.classList.toggle('on', !!near); }
    if (speech) { speech.t -= dt; if (speech.t <= 0 || Math.hypot(speech.who.x - P.x, speech.who.y - P.y) > 160) speech = null; }
    greetings(dt);
    if (P.moving || moveDirty) { presT -= dt; if (presT <= 0 && Math.abs(P.x - lastSent.x) + Math.abs(P.y - lastSent.y) > 1.5) { presT = 0.25; lastSent.x = P.x; lastSent.y = P.y; moveDirty = false; window.Account.move(P.x, P.y); } else if (!P.moving) moveDirty = Math.abs(P.x - lastSent.x) + Math.abs(P.y - lastSent.y) > 1.5; }
    if (P.moving) moveDirty = true;
    const want = window.Account && Account.profile ? Account.profile.coins || 0 : 0;
    if (Account.isAdmin) { /* у админа ∞ */ } else if (coinsShown !== want) { coinsShown += Math.sign(want - coinsShown) * Math.max(1, Math.round(Math.abs(want - coinsShown) * dt * 4)); if (Math.abs(want - coinsShown) < 1) coinsShown = want; $('#h-coin-n').textContent = Math.round(coinsShown); }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; if (q.coin) q.vy += 260 * dt; }
  }

  // ---------- рисование подписей и реплик ----------
  function tag(x, y, txt, col) {
    ctx.font = '500 9px Rubik, sans-serif'; const w = ctx.measureText(txt).width + 10;
    ctx.fillStyle = 'rgba(16,10,22,0.72)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 7, w, 14, 7); ctx.fill();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5);
  }
  function wrap(text, maxW) { const out = []; let cur = ''; text.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function bubble(x, y, text) {
    const heart = text === '♥';
    ctx.font = heart ? '700 16px Rubik, sans-serif' : '500 10px Rubik, sans-serif';
    const lines = wrap(text, 150), lh = 13, w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16, h = lines.length * lh + 10;
    const bx = clamp(x - w / 2, cam.x + 6, cam.x + LW - w - 6), by = y - h - 10;
    ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5, by + h - 1); ctx.lineTo(x, by + h + 7); ctx.lineTo(x + 5, by + h - 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 5, by + h); ctx.lineTo(x, by + h + 7); ctx.lineTo(x + 5, by + h); ctx.stroke();
    ctx.fillStyle = heart ? '#ff3a5c' : '#2a1830'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, bx + 8, by + 5 + lh / 2 + i * lh));
  }
  const NAME_COL = { albina: '#ff8fa8', zhibek: '#ff6a7a', oreshek: '#d58bff', danchik: '#ffd34d' };

  // ================= кадр =================
  let last = performance.now(), T = 0, introCam = { a: 0 };
  function frameLoop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    if (!ground) ensureGround();
    updatePad();
    if (scene === 'tower') {
      TOWER.frame(ctx, LW, LH, dt, T);
    } else if (scene === 'shop') {
      SHOP.draw(ctx, LW, LH, T, dt);
    } else if (scene === 'bm' || scene === 'wheel') {
      CASINO.draw(ctx, LW, LH, T, dt);
    } else if (scene === 'game') {
      GAMES.frame(ctx, LW, LH, dt, T);
    } else if (scene === 'town') {
      if (!anyModal()) step(dt);
      moveOthers(dt);
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t -= dt; f.y -= dt * 18; if (f.t <= 0) floats.splice(i, 1); }
      if (notes) { notes.t -= dt; if (Math.random() < dt * 4) floats.push({ x: 672 + (Math.random() - 0.5) * 120, y: 960, text: Math.random() < 0.5 ? '♪' : '♫', col: '#ff5fa8', t: 1.4 }); if (notes.t <= 0) notes = null; }
      const prof = window.Account.profile, iAmAdmin = window.Account.isAdmin;
      const nyOn = nyState().on;
      const ents = NPCS.filter(n => !n.hidden).map((n, i) => ({ d: n.y, f: () => CHARS.draw(ctx, n.id, n.x, n.y, 64, { t: T + i * 0.8, head: nyOn && n.id === 'danchik' ? 'santa_hat' : undefined }) }));
      const hop = P.moving ? Math.abs(Math.sin(P.walk * 12)) * 2.4 : 0;
      const of = prof.outfit || {};
      const vis = [...others.values()].filter(o => o.d.zone === 'town' && alive(o.d) && Math.abs(o.x - cam.x - LW / 2) < LW && Math.abs(o.y - cam.y - LH / 2) < LH);
      vis.forEach(o => { const d = o.d, of2 = d.outfit || {}, h2 = o.moving ? Math.abs(Math.sin(o.walk * 12)) * 2.4 : 0; ents.push({ d: o.y, f: () => CHARS.draw(ctx, d.admin ? 'danchik' : (d.base === 'girl' ? 'girl' : 'boy'), o.x, o.y - h2, 60, { t: o.moving ? T * 2.2 : T + o.seed, hair: d.hair, skin: d.skin, eyes: d.eyes, body: of2.body, head: of2.head, back: of2.back, fx: of2.fx }) }); });
      ents.push({ d: P.y, f: () => CHARS.draw(ctx, prof.base, P.x, P.y - hop, 60, { t: P.moving ? T * 2.2 : T, hair: prof.hair, skin: prof.skin, eyes: prof.eyes, body: of.body, head: of.head, back: of.back, fx: of.fx }) });
      parts.filter(q => !q.coin).forEach(q => ents.push({ d: q.y, f: () => { ctx.fillStyle = q.col + (q.life / q.max * 0.6) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); } }));
      drawWorld(cam.x, cam.y, T, ents, () => {
        NPCS.forEach(n => { if (!n.hidden && Math.abs(n.x - P.x) < LW) tag(n.x, n.y - 74, n.name, NAME_COL[n.id] || '#fff'); });
        vis.forEach(o => tag(o.x, o.y - 72, o.d.admin ? 'Данчик · АВТОР' : o.d.nick, o.d.admin ? '#ffd34d' : '#ffffff'));
        tag(P.x, P.y - 72, iAmAdmin ? 'Данчик · АВТОР' : prof.nick, '#ffd34d');
        if (near) { const tx = near.npc ? near.npc.x : near.spot.x, ty = near.npc ? near.npc.y - 92 : near.spot.y - 70 - (near.spot.kind === 'tower' ? 30 : 0); const b = Math.sin(T * 5) * 2; ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx - 6, ty - 8 + b); ctx.lineTo(tx + 6, ty - 8 + b); ctx.lineTo(tx, ty + b); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        parts.filter(q => q.coin).forEach(q => CHARS.coin(ctx, 0.5, q.x, q.y, q.r, T * 6));
        if (target && !joy) { ctx.strokeStyle = 'rgba(255,211,77,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(target.x, target.y, 8, 4, 0, 0, TAU); ctx.stroke(); }
        if (!iAmAdmin) hints();
        floats.forEach(f => { ctx.save(); ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = '700 11px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#1a1020'; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); ctx.restore(); });
        if (speech) bubble(speech.who.x, speech.who.y - (speech.who.hidden ? 96 : 84), speech.text);
        vis.forEach(o => { if (o.emoteT > 0 && EMO[o.d.emote]) bubble(o.x, o.y - 80, EMO[o.d.emote]); });
        if (myEmote) bubble(P.x, P.y - 80, myEmote.text);
      });
      drawSnow(dt); drawFireworks(dt);
      // джойстик
      if (joy && !joy.mouse && joy.moved > 4 && !coarse) {
        const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), k = d > 40 ? 40 / d : 1;
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,211,77,0.85)'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 16, 0, TAU); ctx.fill();
      }
    } else {
      // фон для заставки, входа и создания: медленный облёт городка
      introCam.a += dt * 0.06;
      const cx = clamp(960 + Math.cos(introCam.a) * 420 - LW / 2, 0, TOWN.W - LW), cy = clamp(620 + Math.sin(introCam.a * 1.3) * 220 - LH / 2, 0, TOWN.H - LH);
      drawWorld(cx, cy, T, []);
      ctx.fillStyle = scene === 'splash' ? 'rgba(10,6,18,0.72)' : 'rgba(10,6,18,0.55)'; ctx.fillRect(0, 0, LW, LH);
      drawSnow(dt);
      if (scene === 'login') {
        const x = Math.min(LW * 0.26, LW - 330), y = 322;
        const g = ctx.createRadialGradient(x, y - 90, 10, x, y - 90, 150); g.addColorStop(0, 'rgba(255,211,77,0.25)'); g.addColorStop(1, 'rgba(255,211,77,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
        CHARS.draw(ctx, 'danchik', x, y, 230, { t: T, head: nyState().on ? 'santa_hat' : undefined });
        bubbleScreen(x + 40, 70, 'Привет! Я Данчик. Придумай ник и PIN — и заходи в мой город!');
      }
      if (scene === 'create') {
        const x = Math.min(LW * 0.28, LW - 360), y = 318;
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 90, 18, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.ellipse(x, y, 90, 18, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2c2140'; ctx.beginPath(); ctx.ellipse(x, y - 1, 82, 14, 0, 0, TAU); ctx.fill();
        CHARS.draw(ctx, look.base, x, y, 250, { t: T, hair: look.hair, skin: look.skin, eyes: look.eyes });
      }
    }
    requestAnimationFrame(frameLoop);
  }
  function bubbleScreen(x, y, text) {
    ctx.font = '500 12px Rubik, sans-serif';
    const lines = wrap(text, 170), lh = 15, w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, h = lines.length * lh + 12;
    ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - 20, y, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1830'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, x - 10, y + 6 + lh / 2 + i * lh));
  }

  layout();
  requestAnimationFrame(frameLoop);
  // для тестов
  if (/[?&]test\b/.test(Q)) window.__land = { P, cam, get scene() { return scene; }, enterTown, openCreate, openLogin, act, openShop, startTower, get near() { return near; }, look,
    others, get online() { return onlineList; }, doEmote, openAdmin, openCard, NPCS, egg, EGG_SPOTS, openQuests, openCasino, manhole, openGame, openTour, get speech() { return speech; }, say,
    vClient(vx, vy) { const l = SHOP.vToL(vx, vy), r = cv.getBoundingClientRect(); return { x: r.left + l.x / LW * r.width, y: r.top + l.y / LH * r.height }; } };
})();
