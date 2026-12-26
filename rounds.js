/* 판 목록과 단계(문제) 만들기 (순수 계산, 브라우저·노드 공용) */
(function (root) {
  'use strict';
  var SM = root.SM = root.SM || {};
  var C = root.ENG_CONTENT;

  // ---------------------------------------------------------------- 판 목록
  // kind: 놀이 방식, n: 단계 수, mods: tele(순간이동) dark(어둠) ice(얼음) shift(움직이는 벽)
  // ch: 방해꾼 [수, 속도(칸/초), 정지 시작 지연], sz: 미로 크기(0~1), pool: unit|prev|mix, rush: 제한 시간(초)
  function D(kind, name, desc, o) { o = o || {}; o.kind = kind; o.name = name; o.desc = desc; return o; }
  var LIST = {
    4: [
      D('pic', '그림 줍기', '그림에 맞게 글자를 차례로 주워요', { n: 6, ch: [1, 1.2], sz: 0.2, zone: 0 }),
      D('hearpic', '소리 방', '들리는 낱말의 그림 방으로 가요', { n: 9, ch: [1, 1.6], sz: 0.3, zone: 0 }),
      D('blank', '빠진 글자', '비어 있는 글자만 주워요', { n: 8, ch: [1, 1.7], sz: 0.4, zone: 0 }),
      D('room', '뜻 방 찾기', '뜻에 맞는 낱말 방으로 가요', { n: 9, ch: [1, 1.8], sz: 0.5, zone: 0 }),
      D('pic', '철자 모으기', '글자를 차례로! 아이템도 써 봐요', { n: 8, ch: [1, 1.9], sz: 0.6, zone: 0 }),
      D('boss', '큰 멧돼지!', '멧돼지를 따돌리며 끝까지!', { mix: ['pic', 'room', 'hear', 'blank'], n: 6, ch: [1, 2.4], sz: 0.7, zone: 0, boss: 1 }),
      D('hear', '귀로 철자', '소리를 듣고 철자를 모아요', { n: 6, ch: [1, 1.9], sz: 0.4, zone: 1 }),
      D('firstL', '첫 글자 열쇠', '낱말의 첫 글자 방을 찾아요', { n: 11, ch: [1, 2.0], sz: 0.5, zone: 1 }),
      D('order', '말 이어 붙이기', '낱말 칩을 순서대로 주워 문장 만들기', { n: 5, ch: [1, 1.9], sz: 0.6, zone: 1 }),
      D('qa', '물어보면 대답', '질문에 맞는 대답 방으로!', { n: 9, ch: [1, 2.0], sz: 0.6, zone: 1 }),
      D('blank', '순간이동 숲', '반짝 문으로 순간이동해요', { n: 8, ch: [1, 2.1], sz: 0.7, mods: ['tele'], zone: 1 }),
      D('boss', '개울 대장', '두 마리가 쫓아와요!', { mix: ['order', 'blank', 'qa', 'pic', 'hearpic'], n: 7, ch: [2, 1.8], sz: 0.8, zone: 1, boss: 2 }),
      D('pic', '반딧불 숲', '깜깜한 숲, 반딧불 불빛으로 찾아요', { n: 6, ch: [1, 2.0], sz: 0.6, mods: ['dark'], zone: 2 }),
      D('rush', '도토리 보물 방', '쫓아오는 것 없이 보물 방을 최대한 많이!', { rush: 40, ch: [0, 0], sz: 0.6, rk: ['room', 'hearpic'], zone: 2, bonus: 1 }),
      D('room', '지난 단원 숲길', '지난 단원 낱말도 나와요', { n: 11, ch: [1, 2.2], sz: 0.8, pool: 'prev', zone: 2 }),
      D('order', '어둠 속 문장', '불빛 속에서 문장을 만들어요', { n: 5, ch: [1, 2.1], sz: 0.8, mods: ['dark'], zone: 2 }),
      D('rush', '번개 달리기', '빠르게! 맞는 방을 많이 찾아요', { rush: 50, ch: [1, 1.8], sz: 0.7, rk: ['room', 'hearpic', 'firstL'], mods: ['tele'], pool: 'mix', zone: 2 }),
      D('boss', '달빛 여우 왕!', '마지막 보스! 두 마리를 피해요', { mix: ['pic', 'hearpic', 'order', 'qa', 'blank', 'hear'], n: 6, ch: [2, 1.3], sz: 0.9, zone: 2, boss: 3, pool: 'mix' })
    ],
    6: [
      D('room', '낱말 방 찾기', '뜻에 맞는 낱말 방으로 가요', { n: 9, ch: [1, 1.7], sz: 0.4, zone: 0 }),
      D('hear', '듣고 철자', '소리를 듣고 철자를 모아요', { n: 5, ch: [1, 1.4], sz: 0.5, zone: 0 }),
      D('blank', '두 글자 비었어요', '빠진 글자 두 개를 순서대로!', { n: 8, ch: [1, 1.8], sz: 0.5, zone: 0 }),
      D('order', '문장 조립', '낱말 칩을 주워 문장을 완성해요', { n: 5, ch: [1, 1.8], sz: 0.6, zone: 0 }),
      D('qa', '질문과 대답', '질문에 맞는 대답 방을 찾아요', { n: 9, ch: [1, 1.9], sz: 0.6, zone: 0 }),
      D('boss', '경비 드론 대장', '드론의 추격을 따돌려요!', { mix: ['room', 'hear', 'blank', 'order', 'qa'], n: 6, ch: [1, 2.2], sz: 0.8, zone: 0, boss: 1 }),
      D('long', '긴 낱말 해독', '가짜 글자를 피해 긴 낱말을!', { n: 4, ch: [1, 1.8], sz: 0.7, zone: 1 }),
      D('dialog', '대답 만들기', '질문에 맞는 대답 문장을 만들어요', { n: 5, ch: [1, 2.3], sz: 0.7, zone: 1 }),
      D('pick', '어순 점검', '어순이 맞는 문장 방을 찾아요', { n: 8, ch: [1, 2.3], sz: 0.7, zone: 1 }),
      D('blank', '얼음 복도', '미끄러워요! 벽까지 쭉 미끄러져요', { n: 8, ch: [1, 2.2], sz: 0.8, mods: ['ice'], zone: 1 }),
      D('hear', '정전 구역', '불이 꺼졌어요, 소리를 들어요', { n: 5, ch: [1, 1.8], sz: 0.8, mods: ['dark'], zone: 1 }),
      D('boss', '화물칸 경비 로봇', '두 대가 쫓아와요!', { mix: ['qa', 'room', 'pick', 'order', 'room'], n: 5, ch: [2, 1.5], sz: 0.9, zone: 1, boss: 2 }),
      D('order', '어두운 문장', '어둠 속에서 문장을 조립해요', { n: 5, ch: [1, 2.4], sz: 0.9, mods: ['dark'], zone: 2 }),
      D('rush', '보너스 격납고', '추격 없음! 낱말 방을 최대한 많이', { rush: 45, ch: [0, 0], sz: 0.7, rk: ['room', 'qa'], zone: 2, bonus: 1, pool: 'mix' }),
      D('qa', '지난 단원 복습', '지난 단원 질문도 나와요', { n: 11, ch: [1, 2.5], sz: 0.9, pool: 'prev', zone: 2 }),
      D('long', '움직이는 벽', '벽이 열렸다 닫혀요', { n: 4, ch: [1, 1.9], sz: 0.9, mods: ['shift'], zone: 2 }),
      D('rush', '초고속 질주', '순간이동으로 빠르게 방을 찾아요', { rush: 55, ch: [1, 2.2], sz: 0.8, rk: ['room', 'qa', 'pick'], mods: ['tele'], pool: 'mix', zone: 2 }),
      D('boss', '메인 컴퓨터', '마지막 보스! 모든 방식이 나와요', { mix: ['dialog', 'pick', 'long', 'room', 'qa', 'order', 'hear'], n: 5, ch: [2, 1.6], sz: 0.9, mods: ['dark'], zone: 2, boss: 3, pool: 'mix' })
    ]
  };
  SM.LIST = LIST;
  SM.ZONES = { 4: ['도토리 숲길', '구불구불 개울', '달빛 깊은 숲'], 6: ['도킹 구역', '얼음 화물칸', '동력 중심부'] };
  SM.ENDLESS = ['room', 'blank', 'order', 'qa', 'hearpic', 'pic', 'hear', 'firstL', 'long', 'dialog', 'pick'];
  SM.kindsOf = { 4: ['pic', 'hear', 'hearpic', 'blank', 'firstL', 'room', 'order', 'qa'], 6: ['room', 'hear', 'blank', 'order', 'qa', 'long', 'dialog', 'pick', 'pic'] };

  // ---------------------------------------------------------------- 자료 도우미
  function units(g) { return C['g' + g]; }
  function ri(rng, n) { return Math.floor(rng() * n); }
  function shuffle(a, rng) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = ri(rng, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function key(it) { return it.t + ':' + it.u + ':' + it.i; }
  SM.key = key;
  function isLetters(en) { return /^[a-z]+$/.test(en); }
  function unitRange(g, u, mode) {
    var us = [];
    if (mode === 'prev') { for (var k = 1; k < u; k++) us.push(k); if (!us.length) us = [u]; }
    else if (mode === 'mix') { for (var k2 = 1; k2 <= u; k2++) us.push(k2); }
    else us = [u];
    return us;
  }
  function words(g, us) { var r = []; us.forEach(function (u) { units(g)[u - 1].words.forEach(function (w, i) { r.push({ t: 'w', u: u, i: i, w: w }); }); }); return r; }
  function sents(g, us) { var r = []; us.forEach(function (u) { units(g)[u - 1].sentences.forEach(function (s, i) { r.push({ t: 's', u: u, i: i, s: s }); }); }); return r; }
  function qas(g, us) { var r = []; us.forEach(function (u) { units(g)[u - 1].qa.forEach(function (q, i) { r.push({ t: 'q', u: u, i: i, q: q }); }); }); return r; }

  // 아직 못 익힌 것을 먼저, 그다음 섞어서
  function choose(arr, n, rng, learned, used) {
    var sc = arr.map(function (it) { return { it: it, s: ((learned && learned.has(key(it))) ? 1 : 0) + rng() * 0.9 + ((used && used[key(it)]) ? 3 : 0) }; });
    sc.sort(function (a, b) { return a.s - b.s; });
    return sc.slice(0, n).map(function (x) { return x.it; });
  }
  function koConflict(a, b) {
    var A = String(a).split(/[,，]\s*/), B = String(b).split(/[,，]\s*/);
    for (var i = 0; i < A.length; i++) for (var j = 0; j < B.length; j++) {
      var x = A[i].replace(/\(.*?\)/g, '').trim(), y = B[j].replace(/\(.*?\)/g, '').trim();
      if (x && y && (x === y || x.indexOf(y) >= 0 || y.indexOf(x) >= 0)) return true;
    }
    return false;
  }
  var ALPHA = 'abcdefghijklmnopqrstuvwxyz'.split('');
  function extraLetters(avoid, k, rng) {
    var pool = shuffle(ALPHA.filter(function (c) { return avoid.indexOf(c) < 0; }), rng), r = [];
    for (var i = 0; i < k && i < pool.length; i++) r.push({ id: pool[i], label: pool[i] });
    return r;
  }
  function chunks(s) { return s.split(' '); }
  // 대문자·마침표로 정답이 새지 않게: 문장 조각·문장 보기는 맨 앞 낱말을 소문자로, 끝 부호는 떼어서 보여 준다
  var PROPER = null;
  function proper() {
    if (PROPER) return PROPER; PROPER = { i: 1 };
    var low = {}, cap = [];
    var scan = function (t) { chunks(t).forEach(function (w, wi, wa) { var b = w.replace(/[^A-Za-z']/g, ''); if (!b) return; if (/^[a-z]/.test(b)) low[b] = 1; else if (wi > 0 && !/[.?!]$/.test(wa[wi - 1]) && b.length > 1) cap.push(b.toLowerCase()); }); };
    [4, 6].forEach(function (g) { C['g' + g].forEach(function (U) { U.sentences.forEach(function (x) { scan(x.en); }); U.qa.forEach(function (x) { scan(x.a); scan(x.q); }); U.words.forEach(function (x) { if (/^[a-z]/.test(x.en)) low[x.en.split(' ')[0]] = 1; }); }); });
    cap.forEach(function (b) { if (!low[b]) PROPER[b] = 1; });
    return PROPER;
  }
  function maskChunk(c, isFirst, isLast) {
    var r = c;
    if (isLast) r = r.replace(/[.?!,]+$/, '');
    if (isFirst) { var b = r.replace(/[^A-Za-z']/g, '').toLowerCase(); if (!proper()[b] && !/^I('|$)/.test(r)) r = r.charAt(0).toLowerCase() + r.slice(1); }
    return r;
  }

  // ---------------------------------------------------------------- 단계 만들기
  // ctx: {g,u,rng,pool,learned,used,lv(0~1 난이도)}
  function wordItems(ctx, kind, n) {
    var g = ctx.g, us = unitRange(g, ctx.u, ctx.pool), all = words(g, us).filter(function (x) { return kind === 'room' || isLetters(x.w.en); });
    if (kind === 'room') return choose(all, n, ctx.rng, ctx.learned, ctx.used);
    var lo = 3, hi = 99, hasEmoji = false;
    if (kind === 'pic' || kind === 'hear' || kind === 'blank' || kind === 'firstL') { lo = g === 4 ? 3 : 4; hi = g === 4 ? 6 : (kind === 'hear' ? 7 : 9); }
    if (kind === 'long') { lo = 7; }
    var pref = function (lo, hi) { return all.filter(function (x) { var L = x.w.en.length; return L >= lo && L <= hi && (kind !== 'pic' && kind !== 'firstL' || g !== 4 || x.w.emoji); }); };
    var list = pref(lo, hi);
    if (list.length < n) list = all.filter(function (x) { return x.w.en.length >= lo && x.w.en.length <= hi; });
    if (list.length < n && kind === 'long') { var s = all.slice().sort(function (a, b) { return b.w.en.length - a.w.en.length; }); list = s.slice(0, Math.max(n, 5)); }
    if (list.length < n) list = all.filter(function (x) { return x.w.en.length >= 3; });
    if (list.length < n) list = all;
    if (list.length < n) { // 이 단원에 철자 낱말이 모자라면 같은 학년 다른 단원에서 보충
      var more = words(g, unitRange(g, 12, 'mix')).filter(function (x) { return isLetters(x.w.en) && x.w.en.length >= 3 && x.w.en.length <= 9; });
      list = list.concat(more.filter(function (x) { return !list.some(function (y) { return key(y) === key(x); }); }));
    }
    return choose(list, n, ctx.rng, ctx.learned, ctx.used);
  }
  function emojiWords(ctx, n, exceptEn) {
    var g = ctx.g, us = unitRange(g, ctx.u, ctx.pool), list = words(g, us).filter(function (x) { return x.w.emoji && isLetters(x.w.en); });
    var used = ctx.used || {}, fresh = list.filter(function (x) { return !used[key(x)]; });
    if (fresh.length < n) { // 그림 낱말이 다 나왔으면 앞 단원에서 보충(같은 판에서 같은 낱말이 또 나오지 않게)
      var more = words(g, unitRange(g, ctx.u, 'mix')).filter(function (x) { return x.w.emoji && isLetters(x.w.en) && !used[key(x)]; });
      if (more.length < n) more = words(g, unitRange(g, 12, 'mix')).filter(function (x) { return x.w.emoji && isLetters(x.w.en) && !used[key(x)]; });
      if (more.length >= n) list = more;
    }
    return choose(list, n, ctx.rng, ctx.learned, ctx.used);
  }

  function slotsOf(txts, shown) { return txts.map(function (t, i) { return { t: shown && shown[i] ? t : '', ok: !!(shown && shown[i]) }; }); }

  function letterStep(kind, it, ctx, o) {
    var en = it.w.en, ch = en.split(''), lv = ctx.lv || 0, g = ctx.g, shown = ch.map(function () { return false; }), fill = ch.map(function (_, i) { return i; });
    var expect = ch.map(function (c) { return { id: c, label: c }; });
    var extra = o.extra != null ? o.extra : (g === 4 ? 2 : 3) + Math.round(lv * 2);
    var prompt = { ko: it.w.ko, emoji: it.w.emoji || '', hear: false };
    var decoys;
    if (kind === 'hear') { prompt = { ko: '', emoji: '', hear: true, auto: true }; }
    if (kind === 'blank' || kind === 'firstL') {
      var m = kind === 'firstL' ? 1 : Math.max(1, Math.min(o.miss || 1, ch.length - 2));
      var idx;
      if (kind === 'firstL') idx = [0];
      else { var cand = shuffle(ch.map(function (_, i) { return i; }), ctx.rng).slice(0, m); idx = cand.sort(function (a, b) { return a - b; }); }
      shown = ch.map(function (_, i) { return idx.indexOf(i) < 0; });
      fill = idx; expect = idx.map(function (i) { return { id: ch[i], label: ch[i] }; });
      var avoid = expect.map(function (e) { return e.id; });
      decoys = extraLetters(avoid, kind === 'firstL' ? 3 : (g === 4 ? 2 : 3), ctx.rng);
    } else {
      decoys = extraLetters(ch, Math.max(2, Math.min(extra, 12 - ch.length)), ctx.rng);
    }
    return { kind: kind, src: it, mode: kind === 'firstL' ? 'one' : 'seq', style: 'letter', prompt: prompt, speak: en, slots: slotsOf(ch, shown).map(function (s, i) { if (shown[i]) s.t = ch[i]; return s; }), fill: fill, expect: expect, decoys: decoys, word: en };
  }

  function roomStep(it, ctx) {
    var g = ctx.g, nd = g === 4 ? 2 : 3, seen = {}, ds = [];
    seen[it.w.en] = 1;
    var okc = function (x) { return !seen[x.w.en] && !koConflict(x.w.ko, it.w.ko); };
    var all = words(g, unitRange(g, 12, 'mix')).filter(okc);
    var tiers = [all.filter(function (x) { return x.u === it.u; }), all.filter(function (x) { return x.u !== it.u && x.u <= ctx.u; }), all];
    tiers.forEach(function (t) { shuffle(t, ctx.rng).forEach(function (x) { if (ds.length < nd && !seen[x.w.en]) { seen[x.w.en] = 1; ds.push(x); } }); });
    // 정답만 대문자(요일·달)이거나 정답만 소문자이면 보기 하나를 같은 꼴로
    var cap = function (t) { return /^[A-Z]/.test(t); };
    if (ds.length && !ds.some(function (x) { return cap(x.w.en) === cap(it.w.en); })) { var alt = shuffle(all.filter(function (x) { return !seen[x.w.en] && cap(x.w.en) === cap(it.w.en); }), ctx.rng)[0]; if (alt) ds[0] = alt; }
    return { kind: 'room', src: it, mode: 'one', style: 'word', prompt: { ko: it.w.ko, emoji: g === 4 ? (it.w.emoji || '') : '', hear: false }, speak: it.w.en, slots: [{ t: '', ok: false, wide: 1 }], fill: [0], expect: [{ id: it.w.en, label: it.w.en }], decoys: ds.map(function (x) { return { id: x.w.en, label: x.w.en }; }), word: it.w.en };
  }

  function hearpicStep(it, ctx) {
    var g = ctx.g, pool = words(g, unitRange(g, 12, 'mix')).filter(function (x) { return x.w.emoji && x.w.en !== it.w.en && x.w.emoji !== it.w.emoji && !koConflict(x.w.ko, it.w.ko); });
    var near = pool.filter(function (x) { return x.u === it.u; });
    var ds = choose(near.length >= 2 ? near : pool, 2, ctx.rng, null, null);
    var seen = {}; seen[it.w.emoji] = 1; ds = ds.filter(function (x) { if (seen[x.w.emoji]) return false; seen[x.w.emoji] = 1; return true; });
    if (ds.length < 2) ds = choose(pool, 3, ctx.rng, null, null).filter(function (x) { if (seen[x.w.emoji]) return false; seen[x.w.emoji] = 1; return true; }).slice(0, 2);
    return { kind: 'hearpic', src: it, mode: 'one', style: 'emoji', prompt: { ko: '', emoji: '', hear: true, auto: true }, speak: it.w.en, slots: [{ t: '', ok: false }], fill: [0], expect: [{ id: it.w.en, label: it.w.emoji }], decoys: ds.map(function (x) { return { id: x.w.en, label: x.w.emoji }; }), word: it.w.en, answerEmoji: it.w.emoji };
  }

  function orderStep(kind, it, ctx, o) {
    var g = ctx.g, ex = chunks(it.t === 's' ? it.s.en : it.q.a), ko = it.t === 's' ? it.s.ko : it.q.ko[1];
    var ids = {}, lab = {}; ex.forEach(function (c, i) { ids[c] = 1; lab[maskChunk(c, i === 0, i === ex.length - 1)] = 1; lab[maskChunk(c, true, true)] = 1; });
    var pool = [];
    var addPool = function (s) { chunks(s.s.en).forEach(function (c, i, a) { var m = maskChunk(c, true, true); if (!ids[c] && !lab[m] && pool.indexOf(c) < 0 && pool.map(function (x) { return maskChunk(x, true, true); }).indexOf(m) < 0) pool.push(c); }); };
    sents(g, unitRange(g, ctx.u, 'unit')).forEach(addPool);
    if (pool.length < 3) sents(g, unitRange(g, 12, 'mix')).forEach(addPool);
    var nd = g === 4 ? 2 : 3;
    var ds = shuffle(pool, ctx.rng).slice(0, nd).map(function (c) { return { id: c, label: maskChunk(c, true, true) }; });
    var prompt = kind === 'dialog' ? { ko: '대답: ' + it.q.ko[1], en: it.q.q, emoji: '', hear: false, auto: true } : { ko: ko, emoji: '', hear: false };
    return { kind: kind, src: it, mode: 'seq', style: 'word', prompt: prompt, speak: ex.join(' '), slots: ex.map(function () { return { t: '', ok: false, wide: 1 }; }), fill: ex.map(function (_, i) { return i; }), expect: ex.map(function (c, i) { return { id: c, label: maskChunk(c, i === 0, i === ex.length - 1), show: c }; }), decoys: ds, word: ex.join(' ') };
  }

  /* 다른 물음의 대답이라도 이 물음에 맞을 수 있으면 오답 보기로 쓰지 않는다 (물음 꼴, 그 물음에 맞는 대답 꼴) */
  var QA_CLASH = [
    [/^How (are|about) you\b/i, /^(I'm (great|fine|good|okay|sad|happy|angry)\b|Not |No, I'm not|Yes, I am)/i],
    [/^How('s| is) your\b/i, /^It's (sweet|salty|sour|spicy|delicious|good|great)\b/i],
    [/^(Are|Is|Can|Do|Does|Would|Will|May|Let's)\b/i, /^(Yes|No|Sure|Sorry|Sounds|Okay|Not |I'm (great|fine|good|okay|sad|happy|angry)\b)/i],
    [/^Do you know anything about\b/i, /^It's (sweet|salty|delicious)\b/i],
    [/\bWhere is\b|^Where's\b/i, /^It's (on|in|under|behind|next to|near|by) (the|front)\b/i],
    [/^How can I get\b/i, /^(Take |It's in front)/i],
    [/^(What can we do|How about)\b/i, /^(How about|We should)\b/i],
    [/^When is\b/i, /^It's on\b/i],
    [/^How often\b/i, /^((One|Two|Three|Four|Five|Six) times|Once|Twice|Every)\b/i],
    [/^Why are you (?!happy)/i, /^Because (?!I won)/i],
    [/^(What|Where) are you going\b/i, /^I'm going to\b/i],
    [/How much is it\?$/i, /\bwon\.$/i],
    [/^(Who is (he|she)|What does (he|she) do)\b/i, /^(He|She)'s (a|an|my)\b/i]
  ];
  function qaClash(q, a) {
    if (/What do you think\?$/i.test(q) && /^I (don't )?think\b/i.test(a)) return !(/\bshe's\b/i.test(a) !== /\bshe's\b/i.test(q) && !/^I think so/i.test(a));
    return QA_CLASH.some(function (r) { return r[0].test(q) && r[1].test(a); });
  }
  function qaStep(it, ctx) {
    var g = ctx.g, q = it.q, nd = g === 4 ? 2 : 3;
    var ban = {}; qas(g, unitRange(g, 12, 'mix')).forEach(function (x) { if (x.q.q === q.q || qaClash(q.q, x.q.a)) ban[x.q.a] = 1; });
    var near = qas(g, unitRange(g, it.u, 'unit')).filter(function (x) { return !ban[x.q.a]; });
    var far = qas(g, unitRange(g, 12, 'mix')).filter(function (x) { return !ban[x.q.a]; });
    var seen = {}, ds = [];
    shuffle(near, ctx.rng).concat(shuffle(far, ctx.rng)).forEach(function (x) { if (ds.length < nd && !seen[x.q.a]) { seen[x.q.a] = 1; ds.push({ id: x.q.a, label: x.q.a }); } });
    // 대답이 물음꼴(How about ...?)이면 보기 하나도 물음꼴로
    if (/\?$/.test(q.a) && !ds.some(function (d) { return /\?$/.test(d.id); })) { var qq = shuffle(qas(g, unitRange(g, 12, 'mix')).map(function (x) { return x.q.q; }).filter(function (t) { return /\?$/.test(t) && t !== q.q && !qaClash(q.q, t); }), ctx.rng)[0]; if (qq) ds[0] = { id: qq, label: qq }; }
    var wide = [q.a].concat(ds.map(function (d) { return d.id; })).some(function (a) { return a.length > 16; });
    return { kind: 'qa', src: it, mode: 'one', style: wide ? 'wide' : 'word', prompt: { ko: g === 4 ? q.ko[0] : '', en: q.q, emoji: '', hear: false, auto: true }, speak: q.q, say2: q.a, slots: [{ t: '', ok: false, wide: 1 }], fill: [0], expect: [{ id: q.a, label: q.a }], decoys: ds, word: q.a };
  }

  function pickStep(it, ctx) {
    var s = it.s.en, ex = chunks(s), seen = {}, outs = [];
    // 보기는 모두 같은 모양(맨 앞 대문자·끝 부호)으로 맞춘다
    var low = ex.map(function (c, i) { return maskChunk(c, i === 0, i === ex.length - 1); }), endP = (s.match(/[.?!]+$/) || [''])[0];
    var dress = function (a) { var r = a.slice(); if (!proper()[r[0].toLowerCase()] ) r[0] = r[0].charAt(0).toUpperCase() + r[0].slice(1); return r.join(' ') + endP; };
    var okDress = dress(low) === s;
    seen[s] = 1;
    var tries = 0;
    while (outs.length < 2 && tries++ < 40) {
      var a = (okDress ? low : ex).slice(), i = ri(ctx.rng, a.length), j = ri(ctx.rng, a.length);
      if (i === j || a[i] === a[j]) continue;
      if (Math.abs(i - j) === 2 && a[(i + j) / 2] === 'and') continue; // 캔과 병 ↔ 병과 캔은 둘 다 맞는 말
      var t = a[i]; a[i] = a[j]; a[j] = t;
      var str = okDress ? dress(a) : a.join(' ');
      if (!seen[str] && /^\d/.test(str) === /^\d/.test(s)) { seen[str] = 1; outs.push(str); }
    }
    return { kind: 'pick', src: it, mode: 'one', style: 'wide', prompt: { ko: it.s.ko, emoji: '', hear: false }, speak: s, slots: [{ t: '', ok: false, wide: 1 }], fill: [0], expect: [{ id: s, label: s }], decoys: outs.map(function (x) { return { id: x, label: x }; }), word: s };
  }

  function sentItems(ctx, n, minT, maxT, strict) {
    var all = sents(ctx.g, unitRange(ctx.g, ctx.u, ctx.pool)), list = all.filter(function (x) { var c = chunks(x.s.en).length; return (c >= minT && c <= maxT) || (!strict && ctx.learned && !ctx.learned.has(key(x)) && c >= 2 && c <= 8); });
    if (list.length < n) list = all.filter(function (x) { return chunks(x.s.en).length >= 2; });
    if (list.length < n) list = all;
    return choose(list, n, ctx.rng, ctx.learned, ctx.used);
  }

  // 한 단계 만들기. 반복되지 않게 used 에 기록.
  function makeStep(kind, ctx, forced) {
    var g = ctx.g, st, it;
    ctx.used = ctx.used || {};
    if (kind === 'pic' || kind === 'hear' || kind === 'blank' || kind === 'long' || kind === 'firstL') {
      it = forced || wordItems(ctx, kind, 1)[0];
      st = letterStep(kind, it, ctx, { miss: g === 6 ? 2 : 1, extra: kind === 'long' ? 4 : null });
    } else if (kind === 'room') { it = forced || wordItems(ctx, 'room', 1)[0]; st = roomStep(it, ctx); }
    else if (kind === 'hearpic') { it = forced || emojiWords(ctx, 1)[0]; st = hearpicStep(it, ctx); }
    else if (kind === 'order') { it = forced || sentItems(ctx, 1, g === 4 ? 2 : 3, 7)[0]; st = orderStep('order', it, ctx); }
    else if (kind === 'pick') { it = forced || sentItems(ctx, 1, 3, 12, true)[0]; st = pickStep(it, ctx); }
    else if (kind === 'qa' || kind === 'dialog') {
      var qa = qas(g, unitRange(g, ctx.u, ctx.pool)), cand = qa;
      if (kind === 'dialog') { var f = qa.filter(function (x) { return chunks(x.q.a).length >= 2; }); if (f.length) cand = f; }
      it = forced || choose(cand, 1, ctx.rng, ctx.learned, ctx.used)[0];
      st = kind === 'qa' ? qaStep(it, ctx) : orderStep('dialog', it, ctx);
    } else throw new Error('모르는 놀이 방식 ' + kind);
    ctx.used[key(it)] = 1;
    st.key = key(it);
    // 낱말 한 개에 걸리는 시간 = 이동 + 읽기
    st.time = (g === 4 ? 22 : 20) + (st.mode === 'seq' ? st.expect.length * (g === 4 ? 3.6 : 3.6) : 5);
    return st;
  }

  function stepKinds(def, grade) {
    var base = def.mix || [def.kind];
    return base;
  }
  // 판 하나의 단계 목록 (rush 판은 처음 몇 개만, 나머지는 game 이 필요할 때 makeStep)
  function buildRound(g, u, def, rng, learned) {
    var ctx = { g: g, u: u, rng: rng, pool: def.pool || 'unit', learned: learned, used: {}, lv: def.sz || 0 };
    var kinds = def.mix || [def.kind], n = def.rush ? 0 : (def.n || 1), steps = [];
    for (var i = 0; i < n; i++) steps.push(makeStep(kinds[i % kinds.length], ctx));
    return { steps: steps, ctx: ctx };
  }

  SM.makeStep = makeStep;
  SM.buildRound = buildRound;
  SM.unitTotal = function (g, u) { var U = units(g)[u - 1]; return U.words.length + U.sentences.length + U.qa.length; };
  SM.unitKeys = function (g, u) { var U = units(g)[u - 1], r = []; U.words.forEach(function (_, i) { r.push('w:' + u + ':' + i); }); U.sentences.forEach(function (_, i) { r.push('s:' + u + ':' + i); }); U.qa.forEach(function (_, i) { r.push('q:' + u + ':' + i); }); return r; };
  SM.units = units;
  SM.shuffle = shuffle;
})(typeof window !== 'undefined' ? window : globalThis);
