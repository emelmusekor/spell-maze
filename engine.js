/* 스펠링 미로 — 저장·소리·판 진행·그리기·조작 */
(function () {
  'use strict';
  var SM = window.SM, M = SM.maze, A = SM.art, $ = function (s) { return document.querySelector(s); };
  var Q = new URLSearchParams(location.search);
  var AUTO = Q.has('auto') ? (Q.get('auto') || 'good') : null;
  var PERSIST = AUTO === null;
  var NR = 18;

  // ---------------------------------------------------------------- 저장
  var KEY = 'spell-maze:save', S;
  function load() {
    var o = null;
    if (PERSIST) { try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { o = null; } }
    S = Object.assign({ sel: { g: 4, u: 1 }, snd: 1, prog: {}, learned: { 4: [], 6: [] }, coins: 0, upg: { spd: 0, hp: 0, item: 0 }, skin: { 4: { c: 0, h: 0, t: 0 }, 6: { c: 0, h: 0, t: 0 } }, endless: {}, dpL: 0, seen: 0 }, o || {});
    S.learned = S.learned || { 4: [], 6: [] };
    L = { 4: new Set(S.learned[4] || []), 6: new Set(S.learned[6] || []) };
  }
  var L;
  function save() {
    if (!PERSIST) return;
    S.learned = { 4: Array.from(L[4]), 6: Array.from(L[6]) };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  function stars(g, u) { var k = g + '-' + u; if (!S.prog[k]) S.prog[k] = []; var a = S.prog[k]; while (a.length < NR) a.push(0); return a; }
  function cleared(g, u) { return stars(g, u).filter(function (x) { return x > 0; }).length; }
  function starSum(g, u) { return stars(g, u).reduce(function (a, b) { return a + b; }, 0); }
  function totalStars(g) { var t = 0; for (var u = 1; u <= 12; u++) t += starSum(g, u); return t; }
  function learnedCount(g, u) { var n = 0; SM.unitKeys(g, u).forEach(function (k) { if (L[g].has(k)) n++; }); return n; }

  // ---------------------------------------------------------------- 소리
  var ac = null, MUTE = Q.has('mute') || AUTO !== null;
  function ctxA() { if (ac) return ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } return ac; }
  function tone(f, d, type, v, f2, delay) {
    if (!S.snd || MUTE) return; var a = ctxA(); if (!a) return;
    try {
      var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v || 0.12, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02);
    } catch (e) {}
  }
  var SFX = {
    tap: function () { tone(520, 0.06, 'triangle', 0.08); },
    pick: function (k) { var f = 520 * Math.pow(1.122, Math.min(k, 10)); tone(f, 0.12, 'triangle', 0.14, f * 1.5); },
    done: function () { tone(660, 0.1, 'triangle', 0.14); tone(880, 0.1, 'triangle', 0.14, null, 0.09); tone(1175, 0.2, 'triangle', 0.14, null, 0.18); },
    bad: function () { tone(220, 0.25, 'sawtooth', 0.12, 110); },
    hit: function () { tone(160, 0.3, 'square', 0.12, 70); },
    item: function () { tone(700, 0.1, 'sine', 0.14, 1400); tone(1400, 0.1, 'sine', 0.1, null, 0.08); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, null, i * 0.12); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.28, 'sine', 0.13, null, i * 0.16); }); },
    port: function () { tone(300, 0.25, 'sine', 0.1, 1200); },
    pow: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.1, 'square', 0.07, f * 1.2, i * 0.05); }); },
    bump: function (k) { tone(140, 0.16, 'square', 0.14, 60); var f = 587 * Math.pow(1.122, Math.min(k, 6)); tone(f, 0.1, 'triangle', 0.15, f * 2, 0.05); tone(f * 1.5, 0.16, 'triangle', 0.13, f * 3, 0.13); },
    tick: function () { tone(880, 0.05, 'square', 0.05); }
  };
  var musicTimer = 0, mi = 0;
  var SCALES = { 4: [[392, 440, 523, 587, 659, 784], [330, 392, 440, 523, 587, 659], [262, 311, 349, 392, 466, 523]], 6: [[220, 262, 294, 330, 392, 440], [262, 330, 392, 440, 523, 587], [196, 233, 262, 294, 349, 392]] };
  function musicStart(g, z) {
    musicStop(); if (MUTE) return;
    var sc = SCALES[g][z] || SCALES[g][0];
    musicTimer = setInterval(function () {
      if (!S.snd || G.paused || G.state === 'over') return;
      mi++; var n = sc[(mi * 5 + (mi >> 2)) % sc.length];
      tone(n * (g === 4 ? 1 : 0.5), 0.36, g === 4 ? 'sine' : 'triangle', 0.025);
      if (mi % 4 === 0) tone(sc[0] / 2, 0.5, 'sine', 0.035);
    }, 420);
  }
  function musicStop() { if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; } }
  var voice = null, sayFail = 0, sayN = 0, noSnd = false;
  try { noSnd = sessionStorage.getItem('sm:nosnd') === '1'; } catch (e) {}
  function say(text) {
    if (!S.snd || MUTE || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text), started = false, my = ++sayN; u.lang = 'en-US'; u.rate = G.g === 4 ? 0.8 : 0.9;
      if (!voice) { var vs = speechSynthesis.getVoices(); voice = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); })[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null; }
      if (voice) u.voice = voice;
      u.onstart = function () { started = true; sayFail = 0; };
      speechSynthesis.speak(u);
      // 말이 시작되지 않는 기기: 두 번 연달아 안 되면 글자로 바꿔 보여 준다
      setTimeout(function () { if (!started && my === sayN && !G.paused && !document.hidden) { sayFail++; if (sayFail >= 2 && !noSnd) { setNoSnd(true); } } }, 2500);
    } catch (e) {}
  }
  function setNoSnd(v) {
    noSnd = v; try { sessionStorage.setItem('sm:nosnd', v ? '1' : '0'); } catch (e) {}
    if (G.step && G.state !== 'none' && G.state !== 'over') renderPrompt();
  }
  function noVoice() {
    if (noSnd || !S.snd) return true;
    try { if (!window.speechSynthesis) return true; var v = speechSynthesis.getVoices(); if (v.length === 0) return performance.now() > 4000; return !v.some(function (x) { return /^en/i.test(x.lang); }); } catch (e) { return true; }
  }

  // 같은 판에서 거듭 지면 도움(이번 접속 동안만, 저장 안 함)
  var FAILS = {};
  try { FAILS = JSON.parse(sessionStorage.getItem('sm:fails') || '{}') || {}; } catch (e) { FAILS = {}; }
  function failKey(g, u, ri) { return g + '-' + u + '-' + ri; }
  function saveFails() { try { sessionStorage.setItem('sm:fails', JSON.stringify(FAILS)); } catch (e) {} }

  // ---------------------------------------------------------------- 판 상태
  var cv = $('#cv'), ctx = cv.getContext('2d'), W = 800, H = 500, dpr = 1;
  var G = { state: 'none', paused: false, t: 0, simT: 0, tokens: [], items: [], chasers: [], fx: [], g: 4, u: 1, ri: 0 };
  var P = null, rngG = Math.random;
  var DX = M.DX, DY = M.DY;
  var T0 = 0;

  function idx(x, y) { return y * G.cols + x; }
  function isOpen(x, y, d) { return !!(G.m.open[y * G.cols + x] & (1 << d)); }
  function nbr(x, y, d) { return [x + DX[d], y + DY[d]]; }

  function sizeCanvas() {
    var st = $('#stage'); W = st.clientWidth || 800; H = st.clientHeight || 500; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (G.m) computeCell();
  }
  function computeCell() { G.cell = Math.floor(Math.min(W / (G.cols + 0.36), H / (G.rows + 0.36), 96)); G.ox = Math.floor((W - G.cols * G.cell) / 2); G.oy = Math.floor((H - G.rows * G.cell) / 2); }
  function pickDims(def, maxTok, wordy) {
    var cells = 26 + (def.sz || 0) * 96, minCell = (wordy ? 60 : 52) * (W < 700 ? 0.9 : 1), maxCell = wordy ? 92 : 88, c, r;
    for (var k = 0; k < 16; k++) {
      var cell = Math.max(minCell * 0.7, Math.min(maxCell, Math.sqrt(W * H / cells)));
      c = Math.max(5, Math.floor(W / cell)); r = Math.max(4, Math.floor(H / cell));
      if (c * r >= maxTok * 3.2 + 8) break;
      cells *= 1.18;
    }
    return [c, r];
  }

  function hasMod(m) { return (G.def.mods || []).indexOf(m) >= 0 || G.mods.indexOf(m) >= 0; }
  function zoneOf() { return G.zone; }
  function theme() { return SM.THEME[G.g][G.zone] || SM.THEME[G.g][0]; }

  function startRound(g, u, ri, opts) {
    opts = opts || {};
    G = { state: 'intro', paused: false, t: 0, simT: 0, tokens: [], items: [], chasers: [], fx: [], g: g, u: u, ri: ri, endless: !!opts.endless, wave: 0, lost: 0, coins: 0, solved: 0, newLearn: 0, redo: 0, retryN: 0, mods: [], respawn: [], hurt: 0, shake: 0, mapT: 0, readyT: 0, stepDelay: 0, over: false, auto: AUTO, res: null, learnedNow: [], missed: [], log: [], chg: 0, pow: 0, rage: 0, bumps: 0, powN: 0 };
    document.body.className = (document.body.className.replace(/\bg[46]\b/g, '') + ' g' + g).trim();
    var def;
    if (G.endless) def = { kind: 'endless', name: g === 4 ? '끝없는 숲길' : '끝없는 복도', desc: '하트가 다 없어질 때까지 몇 개나 풀까요?', ch: [1, 1.9], sz: 0.9, zone: 0, pool: 'mix', n: 0 };
    else def = SM.LIST[g][ri];
    G.def = def; G.zone = def.zone || 0; G.pool = def.pool || 'unit';
    var seed = AUTO !== null ? (g * 7919 + u * 104729 + ri * 31) : (Date.now() ^ (Math.random() * 1e9));
    rngG = M.rngFrom(seed); G.rng = rngG;
    if (G.endless) { G.ctx = { g: g, u: 12, rng: rngG, pool: 'mix', learned: L[g], used: {}, lv: 0.8 }; G.steps = []; G.kinds = SM.kindsOf[g].filter(function (k) { return k !== 'pic' || g === 4; }); }
    else { var b = SM.buildRound(g, u, def, rngG, L[g]); G.steps = b.steps; G.ctx = b.ctx; }
    G.help = (!G.endless && (AUTO === null || Q.has('help'))) ? (AUTO !== null ? (+Q.get('help') || 0) : (FAILS[failKey(g, u, ri)] || 0)) : 0;
    G.slowK = (G.endless || AUTO !== null) ? 1 : 1 + (PACE[g] - 1) * 0.7; if (AUTO === null && !G.endless) PACE[g] = G.slowK;
    G.maxH = (g === 6 ? 6 : 5) + S.upg.hp + (G.help >= 3 ? 3 : G.help >= 2 ? 2 : G.help >= 1 ? 1 : 0); G.hearts = G.maxH;
    G.rushN = 0; G.rushT = (def.rush || 0) + (def.rush && G.help >= 2 ? 10 : 0); G.si = -1;
    G.spd = (g === 4 ? 4.3 : 4.8) * (1 + 0.07 * S.upg.spd);
    $('#bPause').style.display = '';
    showScreen('game'); $('#pbar').style.minHeight = ''; if (G.steps.length) holdBar(G.steps); sizeCanvas();
    setupMaze(true);
    renderHearts(); renderName();
    clearBar();
    try { CL.begin(); } catch (e) {}
    if (AUTO !== null) { G.state = 'ready'; G.readyT = 0.3; beginStep(0); }
    else showIntro();
  }

  var ICON = { pic: '🖼️', hear: '👂', hearpic: '👂', blank: '✏️', firstL: '🔑', room: '🚪', order: '🧩', qa: '💬', long: '🔠', dialog: '🗨️', pick: '🔍', rush: '⚡', boss: '👹', endless: '♾️' };
  function showIntro() {
    var d = G.def, mods = [];
    if (hasMod('dark')) mods.push('🌑 깜깜해요'); if (hasMod('ice')) mods.push('🧊 미끄러워요'); if (hasMod('tele')) mods.push('🌀 순간이동 문'); if (hasMod('shift')) mods.push('🚧 움직이는 벽'); if (G.help >= 1) mods.push('💪 힘내요! 쉬워졌어요'); if (d.ch[0] > 0 && !Q.has('nopow') && (TIP.intro || 0) < 2) { mods.push('⚡ 연속으로 맞히면 힘이 나요'); tipOnce('intro', 2); }
    var ic = d.boss ? (G.g === 4 ? ['🐗', '🦊', '🌙'][d.boss - 1] : '🤖') : (ICON[d.kind] || '🎯');
    var zn = SM.ZONES[G.g][G.zone];
    $('#introCard').innerHTML = '<div class="ic">' + ic + '</div><h2></h2><p></p>' + (mods.length ? '<div class="row">' + mods.map(function (m) { return '<span class="chipn">' + m + '</span>'; }).join('') + '</div>' : '') + (S.seen < 2 && G.ri === 0 ? '<p class="new">화살표·쓸기·칸 누르기로 움직여요</p>' : '') + '<button class="big" id="goBtn">출발!</button>';
    $('#introCard h2').textContent = d.name; $('#introCard p').textContent = d.desc;
    $('#intro').classList.add('show'); void zn;
    $('#goBtn').onclick = function () { SFX.tap(); $('#intro').classList.remove('show'); G.state = 'ready'; G.readyT = 1.1; toast('준비!'); ctxA(); beginStep(0); musicStart(G.g, G.zone); if (S.seen < 2 && G.ri === 0) { S.seen++; save(); } };
  }

  function mazeNeeds() {
    var mx = 6;
    if (G.endless) mx = 14; else if (G.def.rush) mx = 6;
    G.steps.forEach(function (s) { mx = Math.max(mx, s.expect.length + s.decoys.length); });
    return mx;
  }
  function setupMaze(first) {
    var d = G.def, g = G.g;
    G.mods = [];
    if (G.endless) { var w = G.wave % 4; G.mods = w === 1 ? ['tele'] : w === 2 ? ['dark'] : w === 3 ? ['shift'] : []; }
    var wordy = G.steps.some(function (s) { return s.style !== 'letter'; }) || G.endless || (d.rk && true);
    var dims = pickDims(d.rush ? { sz: Math.min(d.sz || 0, 0.3) } : d, mazeNeeds(), wordy);
    G.cols = dims[0]; G.rows = dims[1]; computeCell();
    G.m = M.gen(G.cols, G.rows, G.rng, g === 4 ? 0.2 : 0.14, hasMod('shift') ? Math.round(G.cols * G.rows / 14) : 0);
    G.m.gates.forEach(function (gt) { M.setGate(G.m, gt, gt.grp === 0); });
    G.gateT = 3.5; G.gatePh = 0;
    // 출발 칸·방해꾼·문
    var n = G.m.n, ps = Math.floor(G.rng() * n), D = M.dist(G.m, ps, true), mxd = 0, i;
    for (i = 0; i < n; i++) if (D[i] > mxd) mxd = D[i];
    P = { cx: ps % G.cols, cy: (ps / G.cols) | 0, nx: ps % G.cols, ny: (ps / G.cols) | 0, t: 0, dir: 1, face: 1, hold: [], want: -1, wantT: 0, run: -1, path: [], slide: -1, boost: 0, inv: 0, teleCd: 0, trailT: 0, blink: 0, idle: 0 };
    G.chasers = [];
    var nc = G.endless ? Math.min(2, 1 + (G.solved >= 8 ? 1 : 0)) : d.ch[0], far = [];
    for (i = 0; i < n; i++) if (D[i] >= mxd * 0.5) far.push(i);
    if (!far.length) far.push(n - 1 === ps ? 0 : n - 1);
    for (var k = 0; k < nc; k++) {
      var ci = far[Math.floor(G.rng() * far.length)], types = ['fox', 'fox'];
      G.chasers.push({ cx: ci % G.cols, cy: (ci / G.cols) | 0, nx: ci % G.cols, ny: (ci / G.cols) | 0, t: 0, dir: 0, face: 1, spd: chSpd(k), pc: k === 0 ? (d.boss ? 0.62 : 0.58) : 0.45, sleep: (d.boss ? 3.5 : 5) + k, modeT: 7 + k * 2, wander: false, frozen: 0, boss: !!d.boss && k === 0, type: types[k] });
    }
    G.pd = M.dist(G.m, ps, false);
    G.tele = null;
    if (hasMod('tele')) {
      var a = Math.floor(G.rng() * n), Da = M.dist(G.m, a, true), cand = [];
      for (i = 0; i < n; i++) if (Da[i] >= mxd * 0.5 && i !== ps) cand.push(i);
      var b = cand.length ? cand[Math.floor(G.rng() * cand.length)] : (a + 1) % n;
      if (a === ps) a = (a + 3) % n;
      G.tele = [a, b];
    }
    G.items = []; G.itemT = 6 + G.rng() * 4; G.tokens = [];
  }
  function chSpd(k) { var s = G.def.ch[1] * (G.def.boss ? (G.g === 6 ? 0.7 : 0.82) : 1) * (G.help >= 3 ? 0.6 : G.help >= 2 ? 0.8 : G.help >= 1 ? 0.92 : 1); if (G.endless) s = Math.min(3.2, 1.8 + G.solved * 0.05); return s * (k ? 0.8 : 1) * (G.g === 4 ? 0.8 : 0.66); }

  // ---------------------------------------------------------------- 단계
  function nextStepData(i) {
    if (G.steps[i]) return G.steps[i];
    var kind;
    if (G.endless) { // 처음에는 짧은 낱말, 갈수록 긴 문장
      var ks = G.solved < 4 ? G.kinds.filter(function (k) { return !/^(order|dialog|qa|pick|long)$/.test(k); }) : G.kinds, s0;
      kind = ks[Math.floor(G.rng() * ks.length)];
      for (var t = 0; t < 8; t++) { try { s0 = SM.makeStep(kind, G.ctx); } catch (e) { s0 = SM.makeStep('room', G.ctx); } if (s0.expect.length <= 5 + G.solved * 0.5) break; }
      return G.steps[i] = s0;
    }
    if (G.def.rush) kind = G.def.rk[i % G.def.rk.length];
    else return null;
    try { var st = SM.makeStep(kind, G.ctx); G.steps[i] = st; return st; } catch (e) { return SM.makeStep('room', G.ctx); }
  }
  // 문장을 다 읽는 데 필요한 만큼 시간을 더 준다. 읽느라 서 있는 동안 방해꾼은 자고, 움직이기 시작하면 깬다
  // 읽다가 하트를 잃으면 읽는 시간을 늘린다. 켜 둔 동안 학년마다 다음 판으로 이어진다
  var PACE = { 4: 1, 6: 1 };
  function moreTime() {
    if (G.endless || G.def.rush) return;
    G.slowK = Math.min(2.2, G.slowK + 0.35); if (AUTO === null) PACE[G.g] = G.slowK;
    if (!G.look || G.extra) return;
    var x = Math.max(4, G.look * 0.3); G.extra = 1; G.stepT += x; G.stepMax += x; if (G.need) G.need += x; // 이 문제는 한 번만 더 기다린다
    G.chasers.forEach(function (c) { c.sleep = Math.max(c.sleep, x); c.hard = 0; c.nap = 1; });
  }
  function readTime(st) {
    var L = st.expect.concat(st.decoys).map(function (e) { return e.label; }), k = G.endless ? 1 - 0.5 * Math.min(1, G.solved / 40) : G.slowK;
    var n = !G.def.rush && (st.prompt.en || st.style === 'wide') ? ENGR.need(G.g, [st.prompt.en || ''].concat(L), '', 30) * k : 0;
    G.extra = 0; G.need = n > 9 ? n : 0; if (G.need) G.stepT += G.need - 8;
    G.look = G.need || (!G.def.rush && st.style === 'word' ? Math.min(9, 1 + ENGR.letters(L) / 5.5) * k : 0); // 낱말 칩을 읽는 시간
  }
  function beginStep(i) {
    G.si = i; var st = nextStepData(i); G.step = st; G.k = 0; G.miss = false; G.stepT = st.time * (G.g === 4 ? 1.05 : 1.2) * (G.def.boss ? 1.4 : 1) * (G.help >= 3 ? 1.5 : G.help >= 2 ? 1.25 : 1); readTime(st); G.stepMax = G.stepT; G.stepDelay = 0; G.respawn = [];
    holdBar([st]);
    if (G.endless && i > 0 && i % 3 === 0) { G.wave++; var keep = G.hearts; setupMaze(); G.hearts = keep; }
    else if (G.def.rush && i > 0 && i % 4 === 0) { var kh = G.hearts, rt = G.rushT, rn = G.rushN; setupMaze(); G.hearts = kh; G.rushT = rt; G.rushN = rn; }
    if (G.look) G.chasers.forEach(function (c) { c.hard = c.sleep; c.sleep = Math.max(c.sleep, G.look); c.nap = 1; });
    if (isForkStep(i)) spawnFork();
    placeTokens(st);
    renderPrompt(); renderSlots(); renderName();
    if (st.prompt.auto && AUTO === null) setTimeout(function () { if (G.step === st && !G.over) say(st.prompt.en || st.speak); }, 350);
  }
  // 칩이 길을 막지 않게: 칩 칸을 빼도 나머지 길이 이어져 있어야 하고(문 제외), 칩 칸은 이웃 길이 하나 이상 있어야 한다
  function gateEdge(i, d) { for (var k = 0; k < G.m.gates.length; k++) { var g = G.m.gates[k]; if ((g.a === i && g.d === d) || (g.b === i && ((g.d + 2) & 3) === d)) return true; } return false; }
  function keepsOpen(blocked, start) {
    var m = G.m, seen = {}, q = [start], h = 0, cnt = 0, nb = 0, k;
    for (k in blocked) nb++;
    seen[start] = 1;
    while (h < q.length) {
      var c = q[h++]; cnt++; var x = c % G.cols, y = (c / G.cols) | 0;
      for (var d = 0; d < 4; d++) {
        if (!(m.open[c] & (1 << d)) || (m.gates.length && gateEdge(c, d))) continue;
        var j = (y + DY[d]) * G.cols + x + DX[d];
        if (!seen[j] && !blocked[j]) { seen[j] = 1; q.push(j); }
      }
    }
    return cnt === m.n - nb;
  }
  function placeTokens(st) {
    var list = [], style = st.style;
    st.expect.forEach(function (e) { list.push({ id: e.id, label: e.label, need: true }); });
    st.decoys.forEach(function (e) { list.push({ id: e.id, label: e.label, need: false }); });
    var cells = []; for (var i = 0; i < G.m.n; i++) cells.push(i);
    cells = SM.shuffle(cells, G.rng);
    var md = style === 'letter' ? 2 : style === 'wide' ? 4 : 3;
    G.tokens = [];
    var taken = {}; taken[idx(P.cx, P.cy)] = 1; if (G.tele) { taken[G.tele[0]] = 1; taken[G.tele[1]] = 1; }
    G.items.forEach(function (it) { taken[idx(it.cx, it.cy)] = 1; });
    SM.shuffle(list, G.rng).forEach(function (t) {
      var placed = false, dm = md;
      while (!placed && dm >= 0) {
        for (var j = 0; j < cells.length; j++) {
          var c = cells[j]; if (taken[c]) continue;
          var x = c % G.cols, y = (c / G.cols) | 0;
          if (Math.abs(x - P.cx) + Math.abs(y - P.cy) < 2) continue;
          var ok = true;
          for (var q = 0; q < G.tokens.length; q++) if (Math.abs(G.tokens[q].cx - x) + Math.abs(G.tokens[q].cy - y) < dm) { ok = false; break; }
          if (!ok) continue;
          if (dm > 0) { var bl = {}; G.tokens.forEach(function (q2) { bl[idx(q2.cx, q2.cy)] = 1; }); bl[c] = 1; if (!keepsOpen(bl, idx(P.cx, P.cy))) continue; }
          t.cx = x; t.cy = y; t.style = style; t.alive = true; t.ph = G.rng() * 6; t.flash = 0; taken[c] = 1; G.tokens.push(t); placed = true; break;
        }
        dm--;
      }
      if (!placed) { var fc = cells.filter(function (c) { return !taken[c]; })[0]; t.cx = fc % G.cols; t.cy = (fc / G.cols) | 0; t.style = style; t.alive = true; t.ph = 0; t.flash = 0; taken[fc] = 1; G.tokens.push(t); }
    });
  }

  // 문제 칸은 답을 다 채웠을 때의 높이로 미리 잡는다. 놀이 중에 미로가 눌리거나 누른 칸이 어긋나지 않게
  function barHeight(st) {
    var bar = $('#pbar'), s0 = G.step, k0 = G.k, m0 = bar.style.minHeight, h;
    G.step = st; G.k = 99; bar.style.minHeight = ''; renderPrompt(); renderSlots(); h = bar.offsetHeight;
    G.step = s0; G.k = k0; bar.style.minHeight = m0; return h;
  }
  function holdBar(list) {
    var bar = $('#pbar'), h = Math.max.apply(null, list.map(barHeight));
    if (h > (parseInt(bar.style.minHeight, 10) || 0)) bar.style.minHeight = h + 'px';
    fitStage();
  }
  function clearBar() { $('#slots').innerHTML = ''; $('#ptxt').innerHTML = ''; $('#pimg').textContent = ''; $('#pbar').classList.remove('hasHear'); }
  function fitStage() { var st = $('#stage'); if (st.clientWidth !== W || st.clientHeight !== H) sizeCanvas(); }
  function renderHearts() {
    var s = ''; for (var i = 0; i < G.maxH; i++) s += i < G.hearts ? '❤️' : '🤍';
    $('#hearts').textContent = s;
  }
  function renderName() {
    var d = G.def, t = G.endless ? ('끝없는 미로 · ' + G.solved + '개') : d.name;
    var extra = G.endless ? '' : (d.rush ? '<small>' + G.rushN + '개</small>' : '<small>' + Math.min(G.si + 1, G.steps.length) + '/' + G.steps.length + '</small>');
    $('#gname').innerHTML = ''; $('#gname').textContent = t; $('#gname').insertAdjacentHTML('beforeend', extra);
  }
  function renderPrompt() {
    var st = G.step, p = st.prompt, nv = noVoice();
    $('#pimg').textContent = p.emoji || '';
    var h = '';
    if (p.en) h += p.en;
    if (p.ko) h += (h ? '<small></small>' : '');
    $('#ptxt').textContent = p.en || p.ko || '';
    if (p.en && p.ko) { var sm = document.createElement('small'); sm.textContent = p.ko; $('#ptxt').appendChild(sm); }
    if (p.hear && nv) { $('#ptxt').textContent = st.kind === 'hear' ? st.src.w.ko : st.speak; }
    $('#pbar').classList.toggle('hasHear', !!(p.hear || p.auto || (st.kind === 'qa')));
    $('#pbar').classList.toggle('canNo', !!(p.hear && !nv));
    void h;
  }
  function renderSlots(pop) {
    var st = G.step, el = $('#slots'); el.innerHTML = ''; el.classList.toggle('many', st.slots.length > 6 && st.style !== 'letter');
    var fillOrder = {}; st.fill.forEach(function (si, j) { fillOrder[si] = j; });
    st.slots.forEach(function (s, i) {
      var d = document.createElement('span'), j = fillOrder[i];
      d.className = 'sl' + (st.style === 'word' && st.mode === 'seq' ? ' sw' : '') + (s.wide ? (st.mode === 'one' ? ' wd' : ' sw') : '');
      if (j === undefined) { d.className += ' pre'; d.textContent = s.t; }
      else if (j < G.k) { d.className += ' ok' + (pop && j === G.k - 1 ? ' pop2' : ''); d.textContent = st.expect[j].label === undefined ? '' : (st.style === 'emoji' ? (st.answerEmoji || st.expect[j].label) : (st.expect[j].show || st.expect[j].label)); }
      else { d.textContent = j === G.k ? '?' : ''; if (j === G.k) d.className += ' on'; }
      el.appendChild(d);
    });
  }
  var toastT = 0;
  function toast(t, ms) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, ms || 900); }

  // ---------------------------------------------------------------- 줍기
  function fxAdd(o) { G.fx.push(o); }
  function burst(cx, cy, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, sp = 1 + Math.random() * 2.5; fxAdd({ x: cx + 0.5, y: cy + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.3, max: 0.9, col: col, type: 'dot' }); } }
  function floatTxt(cx, cy, txt, col) { fxAdd({ x: cx + 0.5, y: cy + 0.2, vx: 0, vy: -1.2, life: 1, max: 1, txt: txt, col: col, type: 'txt' }); }

  function pickToken(t) {
    var st = G.step, exp = st.expect[G.k];
    if (!exp || G.stepDelay > 0) return;
    t.alive = false; G.tokens.splice(G.tokens.indexOf(t), 1);
    if (t.id === exp.id) {
      G.k++; G.combo = (G.combo || 0) + 1; G.comboT = 1; G.pulse = 0.28; SFX.pick(G.combo); burst(t.cx, t.cy, '#ffd23f', 10 + Math.min(10, G.combo * 2));
      if (G.combo >= 3) { floatTxt(t.cx, t.cy, '연속 ' + G.combo + '!', G.combo >= 5 ? '#ff9f43' : '#ffe27a'); if (G.combo === 5 || G.combo === 10) SFX.done(); }
      charge(st.expect.length === 1 ? 2 : 1);
      renderSlots(true);
      if (G.k >= st.expect.length) stepDone();
    } else {
      // 방이나 글자를 하나만 고르는 문제는 두 번째 실수부터 하트가 줄고, 같은 문제에서 두 번 틀렸을 때만 정답 방이 빛난다(아무 방이나 들어가 보고 빛나는 방을 따라가면 끝나던 것 막기)
      var one = st.mode === 'one' || st.expect.length === 1, glow = !one || (st.bad = (st.bad || 0) + 1) > 1;
      G.combo = 0; G.chg = 0; (function () { var e = $('#slots'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); })(); G.log.push('wrong@' + G.simT.toFixed(1) + ':' + t.id + '/' + exp.id + ' at ' + t.cx + ',' + t.cy + ' dbg=' + (P.dbg || '')); var again2 = G.miss || (one && (G.missQ = (G.missQ || 0) + 1) > 1); G.miss = true; G.hurt = 0.45; G.shake = 0.3; var ans = exp.label; ans = ans && ans.length > 20 ? (glow ? '빛나는 칸이 정답이에요' : '다시 읽고 골라요') : '정답은 ' + ans; if (glow) G.tokens.forEach(function (q) { if (q.alive && q.id === exp.id) q.hint = 2.2; });
      if (again2 || G.endless) { G.lost++; G.hearts--; toast(ans + ' · 하트 -1', 1500); } else { G.lost += 0.5; G.stepT = Math.max(3, G.stepT - 5); toast(ans + ' · 시간이 줄어요', 1500); } SFX.bad(); burst(t.cx, t.cy, '#ff5a5a', 8); floatTxt(t.cx, t.cy, '아쉬워요', '#ff7a7a');
      try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
      if (t.need) G.respawn.push({ t: 1.6, tok: t });
      if (one && G.look) G.chasers.forEach(function (c) { c.hard = 0; c.sleep = Math.max(c.sleep, G.look * 0.4); c.nap = 1; }); // 다시 읽을 시간
      renderHearts();
      if (G.hearts <= 0) endRound(false);
    }
  }
  // ---------------------------------------------------------------- 힘 (연속으로 맞히면 방해꾼을 들이받을 수 있다)
  var POW_T = 2.8, TIP = {};
  try { TIP = JSON.parse(sessionStorage.getItem('sm:tip') || '{}') || {}; } catch (e) { TIP = {}; }
  function tipOnce(k, n) { TIP[k] = (TIP[k] || 0) + 1; try { sessionStorage.setItem('sm:tip', JSON.stringify(TIP)); } catch (e) {} return TIP[k] <= n; }
  function awakeCh() { return G.chasers.filter(function (c) { return c.sleep <= 0; }); }
  function charge(n) {
    if (!G.chasers.length || G.pow > 0 || Q.has('nopow')) return;
    G.chg = Math.min(3, (G.chg || 0) + n); G.chgT = 0.35;
    if (G.chg >= 3 && awakeCh().length) powerOn();
  }
  function powerOn() {
    G.pow = POW_T; G.powN++; G.chg = 0; G.powTick = 0; SFX.pow();
    fxAdd({ x: P.cx + 0.5, y: P.cy + 0.5, vx: 0, vy: 0, life: 0.5, max: 0.5, type: 'ring', col: '#ffe27a', r: 2.2 });
    G.chasers.forEach(function (c) {
      if (c.sleep > 0 || c.frozen > 0) return;
      if (c.nx !== c.cx || c.ny !== c.cy) { var tx = c.cx, ty = c.cy; c.cx = c.nx; c.cy = c.ny; c.nx = tx; c.ny = ty; c.t = 1 - c.t; c.dir = (c.dir + 2) & 3; if (DX[c.dir]) c.face = DX[c.dir]; }
    });
    if (AUTO === null && tipOnce('pow', 2)) toast('힘이 났어요! 방해꾼을 잡아요', 2000);
  }
  function bump(c) {
    G.bumps++; G.rage = Math.min(5, G.rage + 1); var gain = (c.boss ? 2 : 1) + G.rage; G.coins += gain;
    G.log.push('bump@' + G.simT.toFixed(1));
    var cp = pos(c); SFX.bump(G.bumps);
    burst(cp[0] - 0.5, cp[1] - 0.5, '#9fd0ff', 16); burst(cp[0] - 0.5, cp[1] - 0.5, '#fff6a8', 12);
    fxAdd({ x: cp[0], y: cp[1], vx: 0, vy: 0, life: 0.45, max: 0.45, type: 'ring', col: '#fff', r: 1.6 });
    fxAdd({ x: cp[0], y: cp[1], vx: (cp[0] - (P.cx + 0.5)) * 2.2 + (Math.random() - 0.5), vy: -3.2, life: 0.7, max: 0.7, type: 'fly', boss: c.boss, face: c.face });
    floatTxt(Math.max(1, Math.min(G.cols - 2, c.cx)), Math.max(0.6, c.cy), '잡았다! +' + gain, '#fff');
    if (G.bumps % 3 === 0 && G.lost > 0) floatTxt(Math.max(1, Math.min(G.cols - 2, P.cx)), Math.max(1.2, P.cy) - 0.5, '⭐ 실수 하나 지웠어요', '#ffe27a');
    try { navigator.vibrate && navigator.vibrate(40); } catch (e) {}
    var D = M.dist(G.m, idx(P.cx, P.cy), false), mxd = 0, i, far = [];
    for (i = 0; i < G.m.n; i++) if (D[i] > mxd) mxd = D[i];
    for (i = 0; i < G.m.n; i++) if (D[i] >= mxd * 0.6) far.push(i);
    var ci = far[Math.floor(Math.random() * far.length)] || 0;
    c.cx = c.nx = ci % G.cols; c.cy = c.ny = (ci / G.cols) | 0; c.t = 0; c.sleep = 3; c.frozen = 0;
    if (P.hunt === c) P.hunt = null;
    if (AUTO === null && tipOnce('bump', 2)) toast('잡았다! 화나서 더 빨리 와요', 2000);
  }
  function chSpeedNow(c) { return G.rage > 0 ? Math.min(c.spd + G.rage * 0.1 * G.spd, Math.max(c.spd, 0.8 * G.spd)) : c.spd; }

  function stepDone() {
    var st = G.step, first = !G.miss; if (!first) missAdd(st);
    G.solved++; G.rushN++; G.coins += first ? 2 : 1;
    if (first || st.retry) {
      if (first || st.retry) { var k = st.key; if (!L[G.g].has(k)) { L[G.g].add(k); G.newLearn++; G.learnedNow.push(k); floatTxt(P.cx, P.cy, st.retry ? '다시 맞혔어요! 🌟' : '🌟', '#ffe27a'); } else if (st.retry) floatTxt(P.cx, P.cy, '다시 맞혔어요!', '#ffe27a'); }
      if (st.retry) G.redo++;
    } else if (!st.retry && !G.endless && !G.def.rush && G.retryN < 2) {
      G.retryN++; var again = SM.makeStep(st.kind, G.ctx, st.src); again.retry = true; again.key = st.key; G.steps.push(again); renderName();
    }
    SFX.done(); if (AUTO === null) say(st.say2 || st.speak);
    G.pulse = 0.4; burst(P.cx, P.cy, '#fff6a8', 14); burst(P.cx, P.cy, '#7be0ff', 8); floatTxt(P.cx, P.cy - 0.6, '완성!', '#fff');
    (function () { var e = $('#slots'); e.classList.remove('done'); void e.offsetWidth; e.classList.add('done'); })();
    var total = G.steps.length;
    G.stepDelay = G.def.rush ? 0.5 : 0.9; G.tokens = []; renderName();
    if (G.solved % (G.endless ? 5 : 2) === 0 && G.hearts < G.maxH && (first || G.endless)) { G.hearts++; renderHearts(); toast('하트 +1'); }
    if (!G.endless && !G.def.rush && G.si + 1 >= total) { G.stepDelay = 0.8; G.finishing = true; }
    renderSlots();
    $('#slots').classList.remove('shake');
  }
  // 틀린 말은 결과 화면에서 다시 본다
  function missAdd(st) { if (st && !G.missed.some(function (x) { return x.key === st.key; })) G.missed.push(st); }
  function missView(st) {
    var s = st.src; if (s.t === 'w') return [(s.w.emoji ? s.w.emoji + ' ' : '') + s.w.en, s.w.ko, s.w.en]; if (s.t === 's') return [s.s.en, s.s.ko, s.s.en];
    return [s.q.q + ' ' + s.q.a, s.q.ko.join(' → '), s.q.q + ' ' + s.q.a];
  }
  function afterDelay() {
    if (G.finishing) { endRound(true); return; }
    beginStep(G.si + 1);
  }

  // ---------------------------------------------------------------- 방해꾼·아이템
  function caught() {
    if (P.inv > 0) return;
    G.combo = 0; G.chg = 0; G.rage = 0; G.log.push('caught@' + G.simT.toFixed(1)); G.lost++; G.hearts--; G.hurt = 0.6; G.shake = 0.4; P.inv = 1.8; SFX.hit(); toast('잡혔어요!');
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
    renderHearts();
    var ps = idx(P.cx, P.cy), D = M.dist(G.m, ps, false), mxd = 0, i;
    for (i = 0; i < G.m.n; i++) if (D[i] > mxd) mxd = D[i];
    G.chasers.forEach(function (c) {
      var far = []; for (i = 0; i < G.m.n; i++) if (D[i] >= mxd * 0.6) far.push(i);
      var ci = far[Math.floor(G.rng() * far.length)] || 0;
      c.cx = c.nx = ci % G.cols; c.cy = c.ny = (ci / G.cols) | 0; c.t = 0; c.sleep = 2.5;
    });
    if (P.idle > 1.5) moreTime();
    if (G.hearts <= 0) endRound(false);
  }
  function spawnItem() {
    var kinds = G.chasers.length ? ['spd', 'frz', 'map', 'spd', 'frz'] : ['spd', 'map'];
    var taken = {}; G.tokens.forEach(function (t) { taken[idx(t.cx, t.cy)] = 1; }); taken[idx(P.cx, P.cy)] = 1;
    for (var k = 0; k < 30; k++) {
      var c = Math.floor(G.rng() * G.m.n); if (taken[c]) continue;
      var x = c % G.cols, y = (c / G.cols) | 0; if (Math.abs(x - P.cx) + Math.abs(y - P.cy) < 3) continue;
      G.items.push({ cx: x, cy: y, k: kinds[Math.floor(G.rng() * kinds.length)], life: 14, ph: G.rng() * 6 }); return;
    }
  }
  // 판 중간 갈림길: 길 위에 도움 셋이 나란히 놓이고 하나만 고를 수 있다(나머지는 사라짐)
  function isForkStep(i) {
    var d = G.def; if (G.endless || d.rush || !d.n || d.n < 5) return false;
    var n = G.steps.length; return d.n >= 8 ? (i === 3 || i === 6) : d.n >= 6 ? i === 3 : i === 2;
  }
  var FORKNAME = { spd: '빨리', frz: '얼음', shd: '방패', hp: '하트', map: '길 안내' };
  function spawnFork() {
    var kinds = ['spd', 'frz', 'shd', 'hp', 'map'].filter(function (k) { return k !== 'hp' || G.hearts < G.maxH; });
    kinds = SM.shuffle(kinds, Math.random).slice(0, 3);
    var ps = idx(P.cx, P.cy), D = M.dist(G.m, ps, false), cand = [], i;
    for (i = 0; i < G.m.n; i++) if (D[i] >= 2 && D[i] <= 6) cand.push(i);
    if (cand.length < 3) for (i = 0; i < G.m.n; i++) if (D[i] >= 2 && cand.indexOf(i) < 0) cand.push(i);
    cand = SM.shuffle(cand, Math.random); G.items = [];
    var grp = {}, put = [];
    for (i = 0; i < cand.length && put.length < 3; i++) {
      var x = cand[i] % G.cols, y = (cand[i] / G.cols) | 0;
      if (put.some(function (q) { return Math.abs(q.cx - x) + Math.abs(q.cy - y) < 3; })) continue;
      put.push({ cx: x, cy: y });
    }
    put.forEach(function (q, k) { G.items.push({ cx: q.cx, cy: q.cy, k: kinds[k], life: 40, ph: k, fork: grp }); });
    if (put.length >= 2) toast('길에서 하나 골라요!', 2200);
  }
  function takeItem(it) {
    G.items.splice(G.items.indexOf(it), 1); SFX.item(); burst(it.cx, it.cy, '#fff', 8);
    if (it.fork) {
      for (var q = G.items.length - 1; q >= 0; q--) if (G.items[q].fork === it.fork) { burst(G.items[q].cx, G.items[q].cy, '#bbb', 5); G.items.splice(q, 1); }
      floatTxt(it.cx, it.cy, FORKNAME[it.k] + '!', '#fff');
    }
    var up = S.upg.item;
    if (it.k === 'shd') { P.inv = 9 + up; toast('🛡️ 방패! 잡혀도 안 아파요'); }
    if (it.k === 'hp') { if (G.hearts < G.maxH) { G.hearts++; renderHearts(); } toast('❤️ 하트 +1'); }
    if (it.k === 'spd') { P.boost = 4 + up * 1.2; toast('⚡ 빨라져요!'); }
    if (it.k === 'frz') { G.chasers.forEach(function (c) { c.frozen = 4 + up; }); toast('❄️ 얼려요!'); }
    if (it.k === 'map') { G.mapT = 6 + up; toast('🗺️ 길이 보여요!'); }
  }

  // ---------------------------------------------------------------- 이동
  function onArrive() {
    var ci = idx(P.cx, P.cy);
    G.pd = M.dist(G.m, ci, false);
    // 발자국
    G.fx.push({ x: P.cx + 0.5, y: P.cy + 0.5, vx: 0, vy: 0, life: 0.9, max: 0.9, type: 'trail', face: P.face });
    for (var i = 0; i < G.items.length; i++) if (G.items[i].cx === P.cx && G.items[i].cy === P.cy) { takeItem(G.items[i]); break; }
    if (G.tele && P.teleCd <= 0) {
      var ti = G.tele.indexOf(ci);
      if (ti >= 0) { var to = G.tele[1 - ti]; P.cx = P.nx = to % G.cols; P.cy = P.ny = (to / G.cols) | 0; P.t = 0; P.teleCd = 1.5; SFX.port(); burst(P.cx, P.cy, '#b58cff', 12); G.pd = M.dist(G.m, to, false); P.path = []; P.slide = -1; ci = to; }
    }
    if (G.state === 'play' || G.state === 'between') {
      for (var j = 0; j < G.tokens.length; j++) { var t = G.tokens[j]; if (t.alive && t.cx === P.cx && t.cy === P.cy) { pickToken(t); break; } }
    }
    // 쓸기 달리기: 갈림길에서 멈춤
    if (P.run >= 0) {
      var back = (P.run + 2) & 3, ex = [];
      for (var d = 0; d < 4; d++) if (d !== back && isOpen(P.cx, P.cy, d)) ex.push(d);
      if (ex.length === 0 || ex.length >= 2) P.run = -1; else P.run = ex[0];
    }
  }
  function decideDir() {
    if (P.slide >= 0) {
      var sb = (P.slide + 2) & 3, sx = [];
      for (var sd = 0; sd < 4; sd++) if (sd !== sb && isOpen(P.cx, P.cy, sd)) sx.push(sd);
      if (sx.length === 1) { P.slide = sx[0]; return sx[0]; }
    }
    P.slide = -1;
    if (P.hunt) { if (G.pow > 0 && P.hunt.sleep <= 0) P.path = huntPath(); else P.hunt = null; }
    if (P.hold.length) { var h = P.hold[P.hold.length - 1]; if (isOpen(P.cx, P.cy, h)) return h; }
    if (P.want >= 0 && P.wantT > 0 && isOpen(P.cx, P.cy, P.want)) { var w = P.want; P.want = -1; return w; }
    if (P.path.length) { var d = P.path[0]; if (isOpen(P.cx, P.cy, d)) { P.path.shift(); return d; } P.path = []; }
    if (P.run >= 0) { if (isOpen(P.cx, P.cy, P.run)) return P.run; P.run = -1; }
    return -1;
  }
  function movePlayer(dt) {
    var moving = P.nx !== P.cx || P.ny !== P.cy;
    var sp = G.spd * (P.boost > 0 ? 1.45 : 1);
    if (!moving) {
      if (G.auto) autoThink();
      var d = decideDir();
      if (d >= 0) {
        P.dir = d; P.nx = P.cx + DX[d]; P.ny = P.cy + DY[d]; P.t = 0; moving = true; if (DX[d]) P.face = DX[d];
        if (hasMod('ice')) P.slide = d;
      }
    }
    if (moving) {
      P.t += sp * dt;
      while (P.t >= 1 && moving) {
        P.cx = P.nx; P.cy = P.ny; P.t -= 1; onArrive();
        if (G.over) return;
        var d2 = decideDir();
        if (d2 >= 0) { P.dir = d2; P.nx = P.cx + DX[d2]; P.ny = P.cy + DY[d2]; if (DX[d2]) P.face = DX[d2]; if (hasMod('ice')) P.slide = d2; }
        else { P.t = 0; moving = false; P.nx = P.cx; P.ny = P.cy; }
      }
    }
    P.moving = moving; if (moving) P.idle = 0; else P.idle += dt;
  }
  function pos(o) { var t = o.t || 0; return [o.cx + (o.nx - o.cx) * t + 0.5, o.cy + (o.ny - o.cy) * t + 0.5]; }

  function moveChasers(dt) {
    G.chasers.forEach(function (c) {
      if (c.nap && P.moving) { c.nap = 0; c.sleep = Math.max(0.6, c.hard); }
      if (c.sleep > 0) { c.sleep -= dt; if (c.sleep <= 0 && G.pd[idx(c.cx, c.cy)] >= 0 && G.pd[idx(c.cx, c.cy)] < 5) c.sleep = 0.25; return; }
      if (c.frozen > 0) { c.frozen -= dt; return; }
      c.modeT -= dt; if (P.idle > 3) c.wander = false; else if (c.modeT <= 0) { c.wander = !c.wander; c.modeT = c.wander ? (c.boss ? 2 : 3.5) : 8; }
      var moving = c.nx !== c.cx || c.ny !== c.cy;
      var sp = G.pow > 0 ? chSpeedNow(c) * 0.6 : chSpeedNow(c) * (c.wander ? 0.8 : 1) * (1 + Math.min(0.9, Math.max(0, P.idle - 2) * 0.25));
      if (!moving) chooseCh(c);
      c.t += sp * dt;
      while (c.t >= 1) {
        c.cx = c.nx; c.cy = c.ny; c.t -= 1;
        chooseCh(c);
        if (c.nx === c.cx && c.ny === c.cy) { c.t = 0; break; }
      }
    });
  }
  function chooseCh(c) {
    var opts = [], d;
    for (d = 0; d < 4; d++) if (isOpen(c.cx, c.cy, d)) opts.push(d);
    if (!opts.length) { c.nx = c.cx; c.ny = c.cy; return; }
    var back = (c.dir + 2) & 3, cand = opts.filter(function (x) { return x !== back; });
    if (!cand.length) cand = opts;
    var pick;
    if (G.pow > 0) { // 겁먹고 달아난다: 주인공에게서 가장 멀어지는 쪽
      var far = -1; SM.shuffle(opts, Math.random).forEach(function (dd) { var v = G.pd[idx(c.cx + DX[dd], c.cy + DY[dd])] - (dd === back ? 0.5 : 0); if (v > far) { far = v; pick = dd; } });
      if (pick === undefined || Math.random() < 0.08) pick = cand[Math.floor(Math.random() * cand.length)];
      c.dir = pick; c.nx = c.cx + DX[pick]; c.ny = c.cy + DY[pick]; if (DX[pick]) c.face = DX[pick]; return;
    }
    if (G.rng() < (c.wander ? 0.12 : c.pc)) {
      var best = 1e9;
      cand.forEach(function (dd) { var v = G.pd[idx(c.cx + DX[dd], c.cy + DY[dd])]; if (v >= 0 && v < best) { best = v; pick = dd; } });
      // 뒤로 가는 길이 훨씬 가까우면 돌아서기
      var bv = isOpen(c.cx, c.cy, back) ? G.pd[idx(c.cx + DX[back], c.cy + DY[back])] : 1e9;
      if (bv >= 0 && bv + 2 < best && G.rng() < 0.5) pick = back;
    }
    if (pick === undefined) pick = cand[Math.floor(G.rng() * cand.length)];
    c.dir = pick; c.nx = c.cx + DX[pick]; c.ny = c.cy + DY[pick]; if (DX[pick]) c.face = DX[pick];
  }

  function updateGates(dt) {
    if (!G.m.gates.length) return;
    G.gateT -= dt;
    if (G.gateT <= 0) {
      G.gatePh ^= 1;
      G.m.gates.forEach(function (g) {
        var want = g.grp === G.gatePh, busy = false;
        if (g.on && !want) {
          var chk = function (o) { return (o.cx === g.a && o.nx === g.b) || (o.cx === g.b && o.nx === g.a); };
          if (chk(P) || G.chasers.some(chk)) busy = true;
        }
        if (!busy) M.setGate(G.m, g, want);
      });
      G.gateT = 4;
    }
  }

  function update(dt) {
    G.t += dt;
    if (G.state === 'none' || G.state === 'intro' || G.paused) return;
    updateFx(dt);
    if (G.state === 'ready') { G.readyT -= dt; if (G.readyT <= 0) { G.state = 'play'; toast('출발!'); } return; }
    if (G.state === 'over') return;
    G.simT += dt;
    if (P.boost > 0) P.boost -= dt; if (P.inv > 0) P.inv -= dt; if (P.teleCd > 0) P.teleCd -= dt; if (P.wantT > 0) P.wantT -= dt;
    if (G.chgT > 0) G.chgT -= dt;
    if (G.pow > 0) { G.pow -= dt; if (G.pow < 0.9 && G.powTick < 1) { G.powTick = 1; SFX.tick(); } if (G.pow < 0.45 && G.powTick < 2) { G.powTick = 2; SFX.tick(); } if (G.pow <= 0) { G.pow = 0; P.hunt = null; } }
    else if (G.chg >= 3 && awakeCh().length && G.stepDelay <= 0 && G.state === 'play') powerOn();
    if (G.mapT > 0) G.mapT -= dt; if (G.hurt > 0) G.hurt -= dt; if (G.pulse > 0) G.pulse -= dt; if (G.comboT > 0) G.comboT -= dt; if (G.shake > 0) G.shake -= dt;
    G.tokens.forEach(function (t) { if (t.flash > 0) t.flash -= dt; if (t.hint > 0) t.hint -= dt; });
    updateGates(dt);
    movePlayer(dt); if (G.over) return;
    // 한참 손을 떼고 있으면 하트가 줄어요
    if (P.idle > Math.max(8, G.need ? G.need + 2 : G.slowK > 1 ? G.look + 2 : 0) && G.stepDelay <= 0) {
      G.idleT = (G.idleT || 0) + dt;
      if (G.idleT > (G.need && G.idleN ? (G.idleN > 1 ? 0.9 : 1.8) : 3.5)) { G.idleT = 0; if (!G.idleN) moreTime(); G.idleN = (G.idleN || 0) + 1; G.log.push('idle@' + G.simT.toFixed(1)); G.lost++; G.hearts--; G.hurt = 0.4; SFX.bad(); toast('움직여요!'); renderHearts(); if (G.hearts <= 0) { endRound(false); return; } }
    } else { G.idleT = 0; if (P.idle < 1) G.idleN = 0; }
    moveChasers(dt);
    // 닿았나
    var pp = pos(P);
    for (var i = 0; i < G.chasers.length; i++) {
      var cp = pos(G.chasers[i]), r = G.chasers[i].boss ? 0.55 : 0.46;
      var hd = Math.hypot(cp[0] - pp[0], cp[1] - pp[1]);
      if (G.pow > 0) { if (G.chasers[i].sleep <= 0 && hd < r + 0.14) bump(G.chasers[i]); }
      else if (G.chasers[i].sleep <= 0 && G.chasers[i].frozen <= 0 && hd < r) { caught(); break; }
    }
    if (G.over) return;
    // 아이템
    G.itemT -= dt;
    for (var k = G.items.length - 1; k >= 0; k--) { G.items[k].life -= dt; if (G.items[k].life <= 0) G.items.splice(k, 1); }
    if (G.itemT <= 0) { if (G.items.length < 2 && G.step && G.stepDelay <= 0 && !G.items.some(function (q) { return q.fork; })) spawnItem(); G.itemT = (11 + G.rng() * 5) * (1 - 0.07 * S.upg.item); }
    // 다시 나타나는 칩
    for (var r2 = G.respawn.length - 1; r2 >= 0; r2--) {
      var rs = G.respawn[r2]; rs.t -= dt;
      if (rs.t <= 0) {
        G.respawn.splice(r2, 1);
        var taken = {}; G.tokens.forEach(function (t) { taken[idx(t.cx, t.cy)] = 1; }); taken[idx(P.cx, P.cy)] = 1;
        for (var q = 0; q < 60; q++) { var c = Math.floor(G.rng() * G.m.n); if (taken[c]) continue; var x = c % G.cols, y = (c / G.cols) | 0; if (Math.abs(x - P.cx) + Math.abs(y - P.cy) < 3) continue; var bl2 = {}; G.tokens.forEach(function (q2) { bl2[idx(q2.cx, q2.cy)] = 1; }); bl2[c] = 1; if (!keepsOpen(bl2, idx(P.cx, P.cy))) continue; rs.tok.cx = x; rs.tok.cy = y; rs.tok.alive = true; G.tokens.push(rs.tok); break; }
      }
    }
    // 시간
    if (G.stepDelay > 0) { G.stepDelay -= dt; if (G.stepDelay <= 0) afterDelay(); }
    else if (G.def.rush) {
      G.rushT -= dt; if (G.rushT <= 0) { endRound(true); return; }
    } else if (G.step) {
      G.stepT -= dt;
      if (G.stepT <= 0) { G.log.push('time@' + G.simT.toFixed(1)); G.lost++; G.hearts--; G.hurt = 0.4; SFX.bad(); toast('시간이 다 됐어요!'); renderHearts(); G.stepT = G.stepMax * 0.6; G.stepMax = G.stepT; moreTime(); if (G.hearts <= 0) { endRound(false); return; } }
    }
    var frac = G.def.rush ? G.rushT / G.def.rush : (G.stepDelay > 0 ? 1 : G.stepT / (G.stepMax || 1));
    var tf = $('#tfill'); tf.style.width = Math.max(0, Math.min(1, frac)) * 100 + '%'; tf.classList.toggle('low', frac < 0.25);
  }
  function updateFx(dt) {
    for (var i = G.fx.length - 1; i >= 0; i--) {
      var f = G.fx[i]; f.life -= dt; if (f.life <= 0) { G.fx.splice(i, 1); continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.type === 'dot') f.vy += 3 * dt;
    }
  }

  // ---------------------------------------------------------------- 길 찾기 (누르기·자동 시험)
  function pathTo(tx, ty, opt) {
    var m = G.m, n = m.n, cost = new Float32Array(n).fill(1e9), prev = new Int16Array(n).fill(-1), pd = new Int8Array(n).fill(-1), done = new Uint8Array(n);
    var pen = {}, i;
    if (opt && opt.avoid) G.tokens.forEach(function (t) { if (t.alive && !(t.cx === tx && t.cy === ty) && opt.avoid(t)) pen[idx(t.cx, t.cy)] = 2000; });
    if (opt && opt.danger) {
      var Dme = M.dist(m, idx(P.cx, P.cy), false), psp = G.spd * (P.boost > 0 ? 1.45 : 1);
      G.chasers.forEach(function (c) {
        var D = M.dist(m, idx(c.cx, c.cy), false), delay = Math.max(c.sleep, 0) + Math.max(c.frozen, 0);
        for (var j = 0; j < n; j++) if (D[j] >= 0) { var tc = delay + D[j] / c.spd, tm = Dme[j] / psp; if (tc < tm + 0.8) pen[j] = (pen[j] || 0) + 50; else if (D[j] <= 2) pen[j] = (pen[j] || 0) + 10; }
      });
    }
    var s = idx(P.cx, P.cy); cost[s] = 0;
    for (;;) {
      var u = -1, bu = 1e9; for (i = 0; i < n; i++) if (!done[i] && cost[i] < bu) { bu = cost[i]; u = i; }
      if (u < 0) break; done[u] = 1; if (u === idx(tx, ty)) break;
      var x = u % G.cols, y = (u / G.cols) | 0;
      for (var d = 0; d < 4; d++) {
        if (!(m.open[u] & (1 << d))) continue;
        var v = idx(x + DX[d], y + DY[d]), nc = cost[u] + 1 + (pen[v] || 0);
        if (nc < cost[v]) { cost[v] = nc; prev[v] = u; pd[v] = d; }
      }
    }
    var t = idx(tx, ty); if (cost[t] >= 1e9) return [];
    var out = []; while (t !== s && t >= 0) { out.push(pd[t]); t = prev[t]; }
    return out.reverse();
  }

  function autoThink() {
    if (G.auto === 'idle' || !G.step || G.stepDelay > 0) return;
    var exp = G.step.expect[G.k]; if (!exp) return;
    if (G.pow > 0.3 && Q.has('hunt') && (G.auto === 'good' || G.auto === 'mid')) { // 시험: 힘이 있으면 닿을 만한 방해꾼을 쫓는다
      var hc = null, hl = 1e9; awakeCh().forEach(function (c) { var p = pathTo(c.nx, c.ny, { avoid: function (x) { return x.id !== exp.id; } }); if (p.length && p.length < hl) { hl = p.length; hc = p; } });
      if (hc && hl <= G.pow * (G.spd - chSpeedNow(G.chasers[0]) * 0.6) + 1) { P.path = [hc[0]]; return; }
    }
    if (G.auto === 'good' && !(G.pow > 0)) {
      var near = G.chasers.filter(function (c) { return c.sleep <= 0 && c.frozen <= 0 && Math.abs(c.cx - P.cx) + Math.abs(c.cy - P.cy) <= 2; })[0];
      if (near) {
        var Dc = M.dist(G.m, idx(near.cx, near.cy), false), bd = -1, bv = Dc[idx(P.cx, P.cy)];
        for (var d = 0; d < 4; d++) if (isOpen(P.cx, P.cy, d)) {
          var j = idx(P.cx + DX[d], P.cy + DY[d]), tk = G.tokens.some(function (t) { return t.alive && t.cx === P.cx + DX[d] && t.cy === P.cy + DY[d] && t.id !== exp.id; });
          var v = Dc[j] - (tk ? 3 : 0); if (v > bv) { bv = v; bd = d; }
        }
        if (bd >= 0 && bv >= 0 && Dc[idx(P.cx, P.cy)] <= 2) { P.path = [bd]; return; }
      }
    }
    var midWrong = false;
    if (G.auto === 'mid') {
      // 평범한 학생: 읽고 생각하느라 멈추고, 넷 중 하나쯤 틀리고, 방해꾼은 가까워져야 피한다
      var md = G.mid = G.mid || { key: '', until: 0, wrong: false, rng: M.rngFrom(G.ri * 977 + G.u * 31 + G.g) }, mk = G.si + ':' + G.k + ':' + G.log.length;
      if (md.key !== mk) { md.key = mk; md.until = G.simT + 0.3 + md.rng() * 0.8 + (G.k === 0 ? 0.9 : 0); md.wrong = md.rng() < 1 - Math.pow(0.75, 1 / Math.max(1, G.step.expect.length)); }
      if (G.simT < md.until) return;
      var nr = G.chasers.filter(function (c) { return c.sleep <= 0 && c.frozen <= 0 && Math.abs(c.cx - P.cx) + Math.abs(c.cy - P.cy) <= 3; })[0];
      if (nr && !(G.pow > 0) && md.rng() < 0.75) {
        var Dn = M.dist(G.m, idx(nr.cx, nr.cy), false), bd2 = -1, bv2 = -1;
        for (var d2 = 0; d2 < 4; d2++) if (isOpen(P.cx, P.cy, d2)) { var v2 = Dn[idx(P.cx + DX[d2], P.cy + DY[d2])], tk2 = G.tokens.some(function (t) { return t.alive && t.cx === P.cx + DX[d2] && t.cy === P.cy + DY[d2] && t.id !== exp.id; }); if (tk2) v2 -= 4; if (v2 > bv2) { bv2 = v2; bd2 = d2; } }
        if (bd2 >= 0) { P.path = [bd2]; return; }
      }
      midWrong = md.wrong; md.watch = md.rng() < 0.8;
    }
    var cand = G.tokens.filter(function (t) { return t.alive && (G.auto === 'bad' || midWrong ? t.id !== exp.id : t.id === exp.id); });
    if (midWrong && !cand.length) cand = G.tokens.filter(function (t) { return t.alive && t.id === exp.id; });
    if (!cand.length) return;
    // 가까운 아이템도 줍기(얼음·번개)
    var best = null, bl = 1e9, bp = null;
    cand.forEach(function (t) { var p = pathTo(t.cx, t.cy, { avoid: (G.auto === 'bad' || midWrong) ? null : function (x) { return x.id !== exp.id; }, danger: !(G.pow > 0) && (G.auto === 'good' || (G.auto === 'mid' && G.mid.watch)) }); if (p.length && p.length < bl) { bl = p.length; best = t; bp = p; } });
    if (bp) { P.path = [bp[0]]; P.dbg = best.id + '@' + best.cx + ',' + best.cy + ' len' + bl + ' from ' + P.cx + ',' + P.cy; }
  }

  // ---------------------------------------------------------------- 끝
  function endRound(win) {
    if (G.over) return; G.over = true; G.state = 'over'; musicStop();
    var g = G.g, u = G.u, ri = G.ri, stars = 0, d = G.def;
    var unlockBefore = unlockCount(g);
    if (G.endless) {
      var k = g + '-' + u, b = S.endless[g] || 0; if (G.solved > b) S.endless[g] = G.solved; G.newBest = G.solved > b && b > 0; win = true;
    } else if (win) {
      if (d.rush) { var th = d.bonus ? [3, 6, 9] : (d.rush > 50 ? [3, 6, 9] : [4, 6, 9]); stars = G.rushN >= th[2] ? 3 : G.rushN >= th[1] ? 2 : G.rushN >= th[0] ? 1 : 0; if (d.bonus && stars < 1 && G.rushN >= 1) stars = 1; if (stars === 0) win = false; }
      else { var lc0 = Math.ceil(G.lost), lc = Math.ceil(Math.max(0, G.lost - Math.floor(G.bumps / 3))), sOf = function (x) { return x === 0 ? 3 : x === 1 ? 2 : 1; }; stars = sOf(lc); G.saved = stars > sOf(lc0); }
    }
    var gain = G.coins + (win ? stars * 2 : 0);
    S.coins += gain; G.gain = gain; G.stars = stars;
    var prev = stars === 0 ? 0 : stars;
    if (win && !G.endless) {
      var arr = (function () { return stars_(g, u); })();
      if (prev > arr[ri]) arr[ri] = prev;
      try { CL.round({ grade: g, unit: u, round: ri + 1, stars: stars, done: cleared(g, u), starSum: starSum(g, u), learned: learnedCount(g, u), total: SM.unitTotal(g, u), redo: G.redo }); } catch (e) {}
    }
    G.unlocked = unlockCount(g) - unlockBefore;
    if (G.bumps > 0) { var hb = {}; try { hb = JSON.parse(sessionStorage.getItem('sm:hunt') || '{}') || {}; } catch (e) { hb = {}; } G.huntBest = hb[g] || 0; if (G.bumps > G.huntBest) { hb[g] = G.bumps; try { if (AUTO === null) sessionStorage.setItem('sm:hunt', JSON.stringify(hb)); } catch (e) {} } }
    save();
    G.win = win; if (!win && !G.def.rush) missAdd(G.step);
    if (!G.endless) { var fk = failKey(g, u, ri); if (win) delete FAILS[fk]; else FAILS[fk] = Math.min(3, (FAILS[fk] || 0) + 1); saveFails(); }
    if (AUTO !== null) document.title = 'END ' + (win ? 'win' : 'lose') + ' r=' + (ri + 1) + ' stars=' + stars + ' hearts=' + G.hearts + ' sim=' + G.simT.toFixed(1) + ' solved=' + G.solved + ' learned=' + G.newLearn;
    if (G.auto !== null) { G.res = { g: g, u: u, ri: ri, win: win, stars: stars, hearts: G.hearts, sim: G.simT, solved: G.solved, newLearn: G.newLearn, kind: d.kind, bumps: G.bumps, powN: G.powN, coins: G.coins, log: G.log.join(' ') }; if (SMG.onEnd) SMG.onEnd(G.res); return; }
    win ? SFX.win() : SFX.lose(); try { speechSynthesis.cancel(); } catch (e) {}
    setTimeout(showResult, 650);
  }
  var stars_ = stars;
  function unlockCount(g) { var ts = totalStars(g), k = SM.SKIN[g], n = 0; [k.colU, k.hatU, k.trU].forEach(function (a) { a.forEach(function (x) { if (ts >= x) n++; }); }); return n; }

  function showResult() {
    var win = G.win, g = G.g, d = G.def, h = '';
    if (G.endless) {
      h = '<div class="ic">' + (g === 4 ? '🌲' : '🛰️') + '</div><h2>' + G.solved + '개 풀었어요!</h2>' + (G.newBest ? '<p class="new">새 기록!</p>' : '<p>최고 ' + (S.endless[g] || 0) + '개</p>');
    } else if (win) {
      h = '<div class="stars">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= G.stars ? 'on' : '') + '" style="animation-delay:' + (i * 0.18) + 's">⭐</i>'; }).join('') + '</div><h2>' + (G.stars === 3 ? '완벽해요!' : '해냈어요!') + '</h2>';
    } else {
      h = '<div class="ic">' + (g === 4 ? '🌰' : '🔧') + '</div><h2>아쉬워요! 다시 해 봐요</h2>';
    }
    h += '<div class="row"><span class="chipn">' + (g === 4 ? '🌰' : '🔩') + ' +' + G.gain + '</span>' + (G.newLearn ? '<span class="chipn">새로 익힌 🌟 ' + G.newLearn + '</span>' : '') + (G.bumps ? '<span class="chipn">' + (g === 4 ? '🦊' : '🛸') + ' 잡기 ×' + G.bumps + '</span>' : '') + '</div>';
    if (G.bumps && win && !G.endless && G.saved) h += '<p class="new">방해꾼을 잡아서 별을 지켰어요!</p>';
    else if (G.bumps >= 2 && G.bumps > (G.huntBest || 0)) h += '<p class="new">오늘 잡기 최고 기록!</p>';
    if (G.unlocked > 0) h += '<p class="new">새 꾸미기가 열렸어요!</p>';
    var ml = G.missed.slice(-4).map(missView);
    if (ml.length) h += '<div class="mst">다시 볼 말</div><div class="msl">' + ml.map(function () { return '<button><i>🔊</i><span><b></b><small></small></span></button>'; }).join('') + '</div>';
    h += '<div class="row">';
    var last = G.ri >= NR - 1;
    if (win && !G.endless && !last) h += '<button class="big" id="rNext">다음 판</button>';
    h += '<button class="' + ((win && !G.endless && !last) ? 'pill' : 'big') + '" id="rAgain">' + (G.endless ? '또 하기' : '다시') + '</button><button class="pill" id="rBack">판 고르기</button></div>';
    $('#resCard').innerHTML = h; $('#resCard').scrollTop = 0; $('#result').classList.add('show');
    document.querySelectorAll('#resCard .msl button').forEach(function (b, i) { b.querySelector('b').textContent = ml[i][0]; b.querySelector('small').textContent = ml[i][1]; b.onclick = function () { say(ml[i][2]); }; });
    var nb = $('#rNext'); if (nb) nb.onclick = function () { $('#result').classList.remove('show'); startRound(G.g, G.u, G.ri + 1); };
    $('#rAgain').onclick = function () { $('#result').classList.remove('show'); startRound(G.g, G.u, G.ri, { endless: G.endless }); };
    $('#rBack').onclick = function () { $('#result').classList.remove('show'); leaveGame(); };
  }
  function leaveGame() { musicStop(); G.state = 'none'; try { speechSynthesis.cancel(); } catch (e) {} SMG.afterLeave(); }

  // ---------------------------------------------------------------- 그리기
  function trailDraw(c, f, cell, g, skin) {
    var a = Math.max(0, f.life / f.max), x = G.ox + f.x * cell, y = G.oy + f.y * cell, t = skin.t;
    c.save(); c.globalAlpha = a * 0.75; c.translate(x, y);
    if (g === 4) {
      if (t === 0) { c.fillStyle = 'rgba(90,60,30,.55)'; A.circ(c, 0, 0, cell * 0.09); A.circ(c, -cell * 0.1, -cell * 0.12, cell * 0.04); A.circ(c, cell * 0.1, -cell * 0.12, cell * 0.04); }
      else if (t === 1) { c.fillStyle = '#5aa83a'; c.rotate(f.x * 2); c.beginPath(); c.ellipse(0, 0, cell * 0.14, cell * 0.07, 0, 0, 6.3); c.fill(); }
      else if (t === 2) { c.fillStyle = '#ffd23f'; star(c, cell * 0.14); }
      else { c.fillStyle = '#ff6f91'; c.font = Math.round(cell * 0.3) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('♥', 0, cell * 0.1); }
    } else {
      if (t === 0) { c.fillStyle = 'rgba(255,170,60,.9)'; A.circ(c, 0, 0, cell * 0.09 * a + 1); }
      else if (t === 1) { c.fillStyle = 'rgba(120,255,255,.9)'; c.fillRect(-cell * 0.06, -cell * 0.06, cell * 0.12, cell * 0.12); }
      else if (t === 2) { c.strokeStyle = 'rgba(190,140,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, cell * 0.2 * (1.2 - a * 0.4), 0, 6.3); c.stroke(); }
      else { c.fillStyle = '#fff6a8'; star(c, cell * 0.14); }
    }
    c.restore();
  }
  function star(c, r) { c.beginPath(); for (var i = 0; i < 10; i++) { var rr = i & 1 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); }

  // 상태 표시(연속·남은 힘)
  function status() {
    var c = ctx, g = G.g, bx = 8, by = 8;
    function badge(txt, frac) { c.fillStyle = 'rgba(0,0,0,.55)'; A.rr(c, bx, by, 74, 28, 14); c.fill(); c.fillStyle = '#ffe27a'; c.fillRect(bx + 8, by + 22, 58 * Math.max(0, Math.min(1, frac)), 3); c.fillStyle = '#fff'; c.font = '800 15px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, bx + 37, by + 12); by += 34; }
    if ((G.combo || 0) >= 2) {
      var cs = 1 + Math.max(0, G.comboT - 0.8) * 1.5, cw = 96 * cs; c.save(); c.translate(W - 8 - cw / 2, 8 + 15 * cs); c.scale(cs, cs);
      c.fillStyle = G.combo >= 5 ? 'rgba(255,120,30,.92)' : 'rgba(0,0,0,.55)'; A.rr(c, -48, -15, 96, 30, 15); c.fill();
      c.fillStyle = '#fff'; c.font = '800 16px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((G.combo >= 5 ? '🔥 ' : '') + '연속 ' + G.combo, 0, 1); c.restore();
    }
    if (G.bumps > 0) { badge((g === 4 ? '🦊' : '🛸') + ' ×' + G.bumps, G.rage / 5); }
    if (P && P.inv > 2.5) badge('🛡️ ' + Math.ceil(P.inv) + '초', P.inv / 10);
    if (P && P.boost > 0) badge('⚡ ' + Math.ceil(P.boost) + '초', P.boost / 6);
    if (G.mapT > 0) badge('🗺️ ' + Math.ceil(G.mapT) + '초', G.mapT / 7);
    if (G.chasers.length && G.chasers[0].frozen > 0) badge('❄️ ' + Math.ceil(G.chasers[0].frozen) + '초', G.chasers[0].frozen / 6);
  }
  var dk = document.createElement('canvas'), dkc = dk.getContext('2d');
  function draw() {
    var c = ctx, g = G.g;
    if (!G.m || G.state === 'none') { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); return; }
    var th = theme(), cell = G.cell, t = G.t;
    c.save();
    A.drawBackdrop(c, th, W, H, t, g);
    if (G.shake > 0) c.translate((Math.random() - 0.5) * 8 * G.shake, (Math.random() - 0.5) * 8 * G.shake);
    A.drawFloor(c, th, G.ox, G.oy, cell, G.cols, G.rows, t, g, hasMod('ice'));
    if (G.tele) G.tele.forEach(function (ci, k) { A.drawPortal(c, g, G.ox + ((ci % G.cols) + 0.5) * cell, G.oy + (((ci / G.cols) | 0) + 0.5) * cell, cell, t, k ? '#ffb347' : '#b58cff'); });
    // 지도 길
    if (G.mapT > 0 && G.step && P) {
      var exp = G.step.expect[G.k], tk = G.tokens.filter(function (x) { return x.alive && exp && x.id === exp.id; }), bp = null;
      tk.forEach(function (x) { var p = pathTo(x.cx, x.cy); if (p.length && (!bp || p.length < bp.length)) bp = p; });
      if (bp) { var px = P.cx, py = P.cy; c.save(); c.strokeStyle = '#ffe27a'; c.lineWidth = Math.max(3, cell * 0.1); c.setLineDash([cell * 0.14, cell * 0.14]); c.lineDashOffset = -t * 20; c.beginPath(); c.moveTo(G.ox + (px + 0.5) * cell, G.oy + (py + 0.5) * cell); bp.forEach(function (d) { px += DX[d]; py += DY[d]; c.lineTo(G.ox + (px + 0.5) * cell, G.oy + (py + 0.5) * cell); }); c.stroke(); c.restore(); }
    }
    G.fx.forEach(function (f) { if (f.type === 'trail') trailDraw(c, f, cell, g, S.skin[g]); });
    A.drawWalls(c, th, G.m, G.ox, G.oy, cell, t);
    A.drawGates(c, th, G.m, G.ox, G.oy, cell, t);
    G.items.forEach(function (it) { if (it.life < 3 && Math.floor(t * 6) & 1) return; A.drawItem(c, g, G.ox + (it.cx + 0.5) * cell, G.oy + (it.cy + 0.5) * cell, cell, it, t); if (it.fork) { c.save(); c.font = '900 ' + Math.max(11, Math.round(cell * 0.26)) + 'px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 4; c.fillStyle = '#fff'; var lx = G.ox + (it.cx + 0.5) * cell, ly = G.oy + (it.cy + 0.5) * cell + (it.cy >= G.rows - 1 ? -cell * 0.46 : cell * 0.46); c.strokeText(FORKNAME[it.k], lx, ly); c.fillText(FORKNAME[it.k], lx, ly); c.restore(); } });
    var powOn = G.pow > 0, scaredNow = powOn && (G.pow > 0.9 || Math.floor(t * 9) & 1);
    // 잠든 방해꾼과 상태 표시는 글자 칩 뒤에 그린다(답을 가리지 않게)
    function foes(nap) { G.chasers.forEach(function (ch) {
      if ((ch.sleep > 0) !== nap) return;
      var p = pos(ch); A.drawChaser(c, g, G.ox + p[0] * cell + (powOn && ch.sleep <= 0 ? Math.sin(t * 40 + p[1]) * cell * 0.03 : 0), G.oy + p[1] * cell, cell * 0.5, ch.face, t, { boss: ch.boss, zone: G.zone, frozen: ch.frozen, sleep: ch.sleep, scared: scaredNow && ch.sleep <= 0, rage: powOn ? 0 : G.rage });
    }); }
    if (!hasMod('dark')) status();
    foes(true);
    G.tokens.forEach(function (tk) { if (tk.alive) A.drawToken(c, g, th, G.ox + (tk.cx + 0.5) * cell, G.oy + (tk.cy + 0.5) * cell, cell, tk, t, { x0: G.ox + 2, x1: G.ox + G.cols * cell - 2 }); });
    foes(false);
    if (P) {
      var pp = pos(P);
      if (!(P.inv > 0 && Math.floor(t * 10) & 1)) A.drawPlayer(c, g, G.ox + pp[0] * cell, G.oy + pp[1] * cell, cell * 0.46 * (1 + Math.max(0, G.pulse || 0) * 0.7), P.face, t, S.skin[g], P.moving, (t % 3.2) < 0.12);
      var hx = G.ox + pp[0] * cell, hy = G.oy + pp[1] * cell;
      if (powOn) { // 힘: 줄어드는 금빛 고리
        var pf = G.pow / POW_T, blink = G.pow < 0.9 && (Math.floor(t * 9) & 1);
        c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = cell * 0.05; c.beginPath(); c.arc(hx, hy, cell * 0.56, 0, 6.3); c.stroke();
        c.strokeStyle = blink ? '#fff' : '#ffd23f'; c.shadowColor = '#ffb300'; c.shadowBlur = 12; c.lineWidth = cell * 0.09; c.beginPath(); c.arc(hx, hy, cell * 0.56, -Math.PI / 2, -Math.PI / 2 + 6.283 * pf); c.stroke();
        c.shadowBlur = 0; c.fillStyle = '#fff6a8'; for (var sk = 0; sk < 4; sk++) { var sa = t * 5 + sk * 1.571; c.save(); c.translate(hx + Math.cos(sa) * cell * 0.56, hy + Math.sin(sa) * cell * 0.56); star(c, cell * 0.07); c.restore(); }
        c.restore();
      } else if (G.chasers.length && !Q.has('nopow') && (G.state === 'play' || G.state === 'ready')) { // 힘 모으기 세 칸
        var ready = G.chg >= 2, pr = cell * 0.058 * (1 + (G.chgT > 0 ? G.chgT * 1.6 : 0)), py0 = hy - cell * 0.6 < G.oy + pr + 3 ? hy + cell * 0.6 : hy - cell * 0.6;
        for (var pi = 0; pi < 3; pi++) {
          var on = pi < G.chg, pxx = hx + (pi - 1) * cell * 0.19, pyy = py0 + (ready && on ? Math.sin(t * 9 + pi) * cell * 0.025 : 0);
          c.fillStyle = on ? (ready ? '#ffb300' : '#ffd23f') : 'rgba(255,255,255,.55)'; c.strokeStyle = on ? '#b36b00' : 'rgba(0,0,0,.35)'; c.lineWidth = 1.5;
          c.beginPath(); c.arc(pxx, pyy, on ? pr : pr * 0.8, 0, 6.3); c.fill(); c.stroke();
        }
      }
      if (P.boost > 0) { c.strokeStyle = 'rgba(255,224,102,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(G.ox + pp[0] * cell, G.oy + pp[1] * cell, cell * 0.45, 0, 6.3); c.stroke(); }
    }
    // 반짝·글자
    G.fx.forEach(function (f) {
      var a = Math.max(0, Math.min(1, f.life / f.max * 1.5));
      if (f.type === 'ring') { var rk = 1 - f.life / f.max; c.globalAlpha = (1 - rk) * 0.9; c.strokeStyle = f.col; c.lineWidth = cell * 0.09 * (1 - rk) + 1; c.beginPath(); c.arc(G.ox + f.x * cell, G.oy + f.y * cell, cell * (0.3 + f.r * rk), 0, 6.3); c.stroke(); c.globalAlpha = 1; }
      if (f.type === 'fly') { var fk = 1 - f.life / f.max; c.save(); c.globalAlpha = 1 - fk * fk; c.translate(G.ox + f.x * cell, G.oy + f.y * cell); c.rotate(fk * 9 * (f.vx < 0 ? -1 : 1)); A.drawChaser(c, g, 0, 0, cell * 0.5 * (1 - fk * 0.5), f.face, t, { boss: f.boss, zone: G.zone, frozen: 0, sleep: 0, scared: true, rage: 0 }); c.restore(); c.globalAlpha = 1; }
      if (f.type === 'dot') { c.globalAlpha = a; c.fillStyle = f.col; A.circ(c, G.ox + f.x * cell, G.oy + f.y * cell, cell * 0.06); c.globalAlpha = 1; }
      if (f.type === 'txt') { c.globalAlpha = a; c.fillStyle = f.col; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 4; c.font = '900 ' + Math.round(cell * 0.4) + 'px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; var tw = c.measureText(f.txt).width / 2 + 4, tx2 = Math.max(tw, Math.min(W - tw, G.ox + f.x * cell)), ty2 = Math.max(cell * 0.42, G.oy + f.y * cell); c.strokeText(f.txt, tx2, ty2); c.fillText(f.txt, tx2, ty2); c.globalAlpha = 1; }
    });
    // 어둠
    if (hasMod('dark') && P) {
      if (dk.width !== W || dk.height !== H) { dk.width = W; dk.height = H; }
      var pp2 = pos(P), rad = cell * (G.mapT > 0 ? 9 : (g === 4 ? 3.3 : 2.7)), cxp = G.ox + pp2[0] * cell, cyp = G.oy + pp2[1] * cell;
      dkc.globalCompositeOperation = 'source-over'; dkc.clearRect(0, 0, W, H); dkc.fillStyle = g === 4 ? 'rgba(6,10,32,.93)' : 'rgba(2,4,14,.95)'; dkc.fillRect(0, 0, W, H);
      dkc.globalCompositeOperation = 'destination-out';
      var gr = dkc.createRadialGradient(cxp, cyp, rad * 0.35, cxp, cyp, rad); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dkc.fillStyle = gr; dkc.beginPath(); dkc.arc(cxp, cyp, rad, 0, 6.3); dkc.fill();
      c.drawImage(dk, 0, 0, W, H);
      // 어둠 속 힌트: 칩 반짝, 방해꾼 눈
      G.tokens.forEach(function (tk) { if (!tk.alive) return; var x = G.ox + (tk.cx + 0.5) * cell, y = G.oy + (tk.cy + 0.5) * cell; if (Math.hypot(x - cxp, y - cyp) > rad * 0.9) { c.fillStyle = 'rgba(255,240,160,' + (0.35 + 0.25 * Math.sin(t * 4 + tk.ph)) + ')'; A.circ(c, x, y, cell * 0.08); } });
      G.chasers.forEach(function (ch) { var p = pos(ch), x = G.ox + p[0] * cell, y = G.oy + p[1] * cell; if (Math.hypot(x - cxp, y - cyp) > rad * 0.85) { c.fillStyle = scaredNow && ch.sleep <= 0 ? 'rgba(120,190,255,.95)' : 'rgba(255,60,60,.9)'; A.circ(c, x - cell * 0.1, y - cell * 0.05, cell * 0.05); A.circ(c, x + cell * 0.1, y - cell * 0.05, cell * 0.05); } });
    }
    if (G.hurt > 0) { c.fillStyle = 'rgba(255,40,40,' + Math.min(0.35, G.hurt * 0.6) + ')'; c.fillRect(0, 0, W, H); }
    if (hasMod('dark')) status();
    c.restore();
  }

  // ---------------------------------------------------------------- 조작
  function pressDir(d) {
    if (G.state !== 'play' && G.state !== 'between' && G.state !== 'ready') return;
    if (G.auto) return;
    var i = P.hold.indexOf(d); if (i >= 0) P.hold.splice(i, 1); P.hold.push(d);
    P.want = d; P.wantT = 0.16; P.path = []; P.run = -1; P.hunt = null;
    var moving = P.nx !== P.cx || P.ny !== P.cy;
    if (moving && d === ((P.dir + 2) & 3) && !hasMod('ice')) { var tx = P.cx, ty = P.cy; P.cx = P.nx; P.cy = P.ny; P.nx = tx; P.ny = ty; P.t = 1 - P.t; P.dir = d; if (DX[d]) P.face = DX[d]; }
  }
  function releaseDir(d) { var i = P.hold.indexOf(d); if (i >= 0) P.hold.splice(i, 1); }
  function swipe(d) {
    if (G.state !== 'play' && G.state !== 'between') return;
    P.path = []; P.hold = []; P.run = d; P.want = d; P.wantT = 0.16; P.hunt = null;
    var moving = P.nx !== P.cx || P.ny !== P.cy;
    if (moving && d === ((P.dir + 2) & 3) && !hasMod('ice')) { var tx = P.cx, ty = P.cy; P.cx = P.nx; P.cy = P.ny; P.nx = tx; P.ny = ty; P.t = 1 - P.t; P.dir = d; if (DX[d]) P.face = DX[d]; }
  }
  function huntPath() { var c = P.hunt; if (!c) return []; return pathTo(c.nx, c.ny, { avoid: function (t) { return !(G.step && G.step.expect[G.k] && t.id === G.step.expect[G.k].id); } }); }
  function tapCell(px, py) {
    if (G.state !== 'play' && G.state !== 'between') return;
    var x = Math.floor((px - G.ox) / G.cell), y = Math.floor((py - G.oy) / G.cell);
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return;
    P.hunt = null;
    if (G.pow > 0) { // 힘이 있을 때 방해꾼(둘레 한 칸)을 누르면 따라가며 쫓는다
      var fx = (px - G.ox) / G.cell, fy = (py - G.oy) / G.cell, bestC = null, bd = 1.5;
      G.chasers.forEach(function (c) { if (c.sleep > 0) return; var cp = pos(c), dd = Math.hypot(cp[0] - fx, cp[1] - fy); if (dd < bd) { bd = dd; bestC = c; } });
      if (bestC) { P.hunt = bestC; P.hold = []; P.run = -1; P.want = -1; P.path = huntPath(); return; }
    }
    // 눌린 칸이 가까운 길 위의 칩이면 정확히 그쪽으로
    var p = pathTo(x, y, { avoid: function (t) { return !(G.step && G.step.expect[G.k] && t.id === G.step.expect[G.k].id); } });
    if (!p.length) return;
    P.hold = []; P.run = -1; P.want = -1; P.path = p;
  }
  var ptr = null;
  cv.addEventListener('pointerdown', function (e) { if (G.auto) return; ptr = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, done: false }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} ctxA(); });
  cv.addEventListener('pointermove', function (e) {
    if (!ptr || ptr.done) return; var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    if (Math.hypot(dx, dy) > 28) { ptr.done = true; swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); }
  });
  cv.addEventListener('pointerup', function (e) {
    if (!ptr) return; var p = ptr; ptr = null;
    if (!p.done) { var r = cv.getBoundingClientRect(); tapCell(e.clientX - r.left, e.clientY - r.top); }
  });
  cv.addEventListener('pointercancel', function () { ptr = null; });
  // 화면을 휙 끈 바로 뒤에 누른 단추가 안 눌리던 것 막기
  cv.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
  var KD = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
  window.addEventListener('keydown', function (e) {
    if (G.state === 'none' || document.getElementById('game').className.indexOf('show') < 0) return;
    if (e.key in KD) { e.preventDefault(); if (!e.repeat) pressDir(KD[e.key]); }
    else if (e.key === ' ' || e.key === 'r' || e.key === 'R') { e.preventDefault(); replay(); }
    else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { setPause(!G.paused); }
  });
  window.addEventListener('keyup', function (e) { if (e.key in KD && P) releaseDir(KD[e.key]); });
  document.querySelectorAll('#dpad button').forEach(function (b) {
    var d = +b.dataset.d;
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {} b.classList.add('hold'); ctxA(); pressDir(d); });
    var up = function () { b.classList.remove('hold'); if (P) releaseDir(d); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  });
  window.addEventListener('touchstart', function () { document.body.classList.add('touch'); }, { passive: true, once: true });
  if (window.matchMedia && matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
  if (Q.has('dpad')) document.body.classList.add('dp');
  function replay() { if (G.step && (G.step.prompt.hear || G.step.prompt.auto)) say(G.step.prompt.en || G.step.speak); }
  $('#bHear').onclick = function () { replay(); };
  $('#bNoSnd').onclick = function () { setNoSnd(true); };
  function setPause(v) {
    if (G.state === 'none' || G.state === 'over' || G.state === 'intro') return;
    G.paused = v; $('#pauseBox').classList.toggle('show', v); refreshSnd();
    if (v) { sayN++; try { speechSynthesis.cancel(); } catch (e) {} } else if (G.step && G.step.prompt.hear && !noVoice()) replay();
  }
  $('#bPause').onclick = function () { SFX.tap(); setPause(true); };
  $('#pResume').onclick = function () { SFX.tap(); setPause(false); };
  $('#pQuit').onclick = function () { G.paused = false; $('#pauseBox').classList.remove('show'); G.over = true; leaveGame(); };
  $('#pDpad').onclick = function () { S.dpL = S.dpL ? 0 : 1; document.body.classList.toggle('dpL', !!S.dpL); save(); document.body.classList.add('dp'); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && G.state === 'play') setPause(true); });
  function refreshSnd() { var t = S.snd ? '🔊' : '🔇'; $('#bSound').textContent = t; $('#pSound').textContent = S.snd ? '소리 끄기' : '소리 켜기'; }
  function toggleSnd() { S.snd = S.snd ? 0 : 1; save(); refreshSnd(); if (S.snd) setNoSnd(false); else if (G.step && G.state !== 'none' && G.state !== 'over') renderPrompt(); if (!S.snd) { try { speechSynthesis.cancel(); } catch (e) {} } else SFX.tap(); }
  $('#bSound').onclick = toggleSnd; $('#pSound').onclick = toggleSnd;

  // ---------------------------------------------------------------- 반복
  var last = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    if (!G.auto) update(dt);
    draw(); requestAnimationFrame(frame);
  }
  function showScreen(id) { document.querySelectorAll('.screen').forEach(function (s) { s.classList.toggle('show', s.id === id); }); G.screen = id; if (id === 'game') setTimeout(sizeCanvas, 0); }
  // 브라우저·태블릿의 '뒤로': 판에서는 멈춤, 멈춤·결과·시작 안내에서는 판 고르기로, 거기서는 첫 화면으로
  function goBack() {
    var id = G.screen; if (id === 'stages') { $('#stBack').click(); return true; } if (id === 'shop') { $('#shBack').click(); return true; } if (id !== 'game') return false;
    if ($('#result').classList.contains('show')) $('#rBack').click(); else if (G.state === 'intro') { $('#intro').classList.remove('show'); G.over = true; leaveGame(); } else if (G.paused) $('#pQuit').click(); else setPause(true);
    return true;
  }
  try { CL.back(goBack); } catch (e) {}
  window.addEventListener('resize', function () { if (G.screen !== 'game') return; var ss = (G.steps || []).filter(Boolean); if (ss.length) { $('#pbar').style.minHeight = ''; holdBar(ss); if (G.step) { renderPrompt(); renderSlots(); } else clearBar(); } sizeCanvas(); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (G.screen === 'game' && G.m) fitStage(); }).observe($('#stage'));

  window.SMG = { end: function (w) { endRound(w); }, P: function () { return P; }, S: function () { return S; }, load: load, save: save, L: function () { return L; }, stars: stars, cleared: cleared, starSum: starSum, totalStars: totalStars, learnedCount: learnedCount, SFX: SFX, say: say, startRound: startRound, showScreen: showScreen, refreshSnd: refreshSnd, G: function () { return G; }, update: update, frame: frame, AUTO: AUTO, NR: NR, unlockCount: unlockCount, NRL: NR, sizeCanvas: sizeCanvas, ctxA: ctxA, leaveGame: leaveGame, afterLeave: function () {} };
})();
