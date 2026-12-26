/* 스펠링 미로 — 화면(시작·판 고르기·꾸러미)과 시작 */
(function () {
  'use strict';
  var SM = window.SM, SMG = window.SMG, $ = function (s) { return document.querySelector(s); };
  var Q = new URLSearchParams(location.search), AUTO = SMG.AUTO;
  SMG.load();
  var S = SMG.S(), L = SMG.L();
  window.onerror = function (m, s, l) { (window.__err = window.__err || []).push(m + ' @' + String(s).split('/').pop() + ':' + l); };
  window.addEventListener('unhandledrejection', function (e) { (window.__err = window.__err || []).push(String(e.reason && e.reason.message || e.reason)); });

  function setTheme(g) { document.body.className = document.body.className.replace(/\bg[46]\b/g, '').trim() + ' g' + g; }
  function show(id) { SMG.showScreen(id); }
  function medal(g, u) { var c = SMG.cleared(g, u); return c >= 18 ? 3 : c >= 12 ? 2 : c >= 6 ? 1 : 0; }

  // ---------------------------------------------------------------- 시작
  var COL = ['#ff6b6b', '#ffb62e', '#37c871', '#3aa0ff', '#c46bff'];
  function renderTitle() {
    var g = S.sel.g; setTheme(g);
    var lg = $('#logo'); lg.innerHTML = '';
    '스펠링 미로'.split('').forEach(function (ch, i) { var s = document.createElement('span'); if (ch === ' ') s.className = 'sp'; else { s.textContent = ch; s.style.animationDelay = (i * 0.15) + 's'; } lg.appendChild(s); });
    document.querySelectorAll('#title .gb').forEach(function (b) { b.classList.toggle('on', +b.dataset.g === g); });
    var grid = $('#unitGrid'); grid.innerHTML = '';
    SM.units(g).forEach(function (U) {
      var u = U.n, m = medal(g, u), b = document.createElement('button'); b.className = 'uc';
      b.innerHTML = '<span class="no">' + u + '</span><b></b><small></small><div class="st">🌟 ' + SMG.learnedCount(g, u) + '/' + SM.unitTotal(g, u) + '</div>' + (m ? '<span class="md">' + ['', '🥉', '🥈', '🥇'][m] + '</span>' : '');
      b.querySelector('b').textContent = U.title; b.querySelector('small').textContent = U.titleKo;
      b.onclick = function () { SMG.SFX.tap(); SMG.ctxA(); openStages(u); };
      grid.appendChild(b);
    });
    SMG.refreshSnd();
  }
  document.querySelectorAll('#title .gb').forEach(function (b) { b.onclick = function () { S.sel.g = +b.dataset.g; SMG.save(); SMG.SFX.tap(); renderTitle(); }; });
  $('#bShop').onclick = function () { SMG.SFX.tap(); openShop('title'); };

  // 첫 화면으로 돌아오면 고르던 단원이 목록에 보이게 한다
  function seeUnit(u) { var g = $('#unitGrid'), b = g.children[u - 1]; if (!b || g.scrollHeight <= g.clientHeight + 4) return; g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2; }

  // ---------------------------------------------------------------- 판 고르기
  function openStages(u) {
    var g = S.sel.g; S.sel.u = u; SMG.save(); setTheme(g);
    try { CL.open({ grade: g, unit: u, done: SMG.cleared(g, u), starSum: SMG.starSum(g, u), learned: SMG.learnedCount(g, u), total: SM.unitTotal(g, u) }); } catch (e) {}
    var U = SM.units(g)[u - 1], st = SMG.stars(g, u);
    $('#stTitle').innerHTML = ''; $('#stTitle').textContent = U.title; var sm = document.createElement('small'); sm.textContent = U.titleKo; $('#stTitle').appendChild(sm);
    $('#stMast').textContent = '🌟 ' + SMG.learnedCount(g, u) + '/' + SM.unitTotal(g, u) + '   ⭐ ' + SMG.starSum(g, u) + '/54';
    var grid = $('#stGrid'); grid.innerHTML = '';
    SM.LIST[g].forEach(function (d, i) {
      if (i % 6 === 0) { var h = document.createElement('div'); h.className = 'grp'; h.textContent = SM.ZONES[g][i / 6]; grid.appendChild(h); }
      var open = i === 0 || st[i - 1] > 0 || Q.has('all') || Q.has('solo'), b = document.createElement('button');
      b.className = 'sc' + (open ? '' : ' lock') + (d.boss ? ' boss' : '') + (d.bonus ? ' bonus' : '');
      b.innerHTML = '<span class="n">' + (i + 1) + '</span><b></b><div class="s">' + [1, 2, 3].map(function (k) { return k <= st[i] ? '⭐' : '☆'; }).join('') + '</div>';
      b.querySelector('b').textContent = d.name;
      b.onclick = function () { if (!open) { SMG.SFX.bad(); return; } SMG.SFX.tap(); SMG.ctxA(); SMG.startRound(g, u, i); };
      grid.appendChild(b);
    });
    var best = S.endless[g] || 0, cl = SMG.cleared(g, u) >= 18 || Q.has('all') || Q.has('solo'), e = document.createElement('button');
    e.className = 'sc' + (cl ? ' bonus' : ' lock'); e.style.gridColumn = 'span 2';
    e.innerHTML = '<span class="n">♾️</span><b></b><div class="s"></div>'; e.querySelector('b').textContent = (g === 4 ? '끝없는 숲길' : '끝없는 복도') + (cl ? '' : ' (18판을 다 깨면 열려요)');
    e.querySelector('.s').textContent = best ? '최고 ' + best + '개' : '';
    e.onclick = function () { if (!cl) { SMG.SFX.bad(); return; } SMG.SFX.tap(); SMG.startRound(g, u, 0, { endless: true }); };
    grid.appendChild(e);
    show('stages'); grid.scrollTop = 0;
    // 다음에 할 판이 보이게
    var next = 0; for (var i = 0; i < 18; i++) { if (st[i] > 0) next = i + 1; } if (next > 17) next = 17;
    var kids = grid.querySelectorAll('.sc'); if (kids[next] && next > 3) setTimeout(function () { try { kids[next].scrollIntoView({ block: 'center' }); } catch (e) {} }, 30);
  }
  $('#stBack').onclick = function () { SMG.SFX.tap(); renderTitle(); show('title'); seeUnit(S.sel.u); };
  $('#stShop').onclick = function () { SMG.SFX.tap(); openShop('stages'); };
  SMG.afterLeave = function () { setTheme(S.sel.g); openStages(S.sel.u); };

  // ---------------------------------------------------------------- 꾸러미
  var shopTab = 'd', shopBack = 'title', dexUnit = 1;
  function openShop(from) { shopBack = from; setTheme(S.sel.g); dexUnit = S.sel.u || 1; renderShop(); show('shop'); }
  $('#shBack').onclick = function () { SMG.SFX.tap(); if (shopBack === 'stages') openStages(S.sel.u); else { renderTitle(); show('title'); seeUnit(S.sel.u); } };
  document.querySelectorAll('#shop .gb').forEach(function (b) { b.onclick = function () { shopTab = b.dataset.t; SMG.SFX.tap(); renderShop(); }; });
  function preview(g, skin) {
    var cvp = document.createElement('canvas'); cvp.width = 128; cvp.height = 128; var c = cvp.getContext('2d');
    SM.art.drawPlayer(c, g, 64, 70, 44, 1, 1.2, skin, false, false); return cvp;
  }
  var UPG = [
    { k: 'spd', ic: '👟', n: '빠른 발', d: '달리는 속도가 빨라져요', max: 3, cost: [4, 8, 14] },
    { k: 'hp', ic: '❤️', n: '든든한 마음', d: '시작 하트가 하나 늘어요', max: 2, cost: [8, 16] },
    { k: 'item', ic: '✨', n: '아이템 달인', d: '아이템이 더 오래, 더 자주 나와요', max: 3, cost: [4, 8, 14] }
  ];
  function renderShop() {
    var g = S.sel.g, body = $('#shBody'); body.innerHTML = '';
    document.querySelectorAll('#shop .gb').forEach(function (b) { b.classList.toggle('on', b.dataset.t === shopTab); });
    $('#shCoin').textContent = (g === 4 ? '🌰 ' : '🔩 ') + S.coins;
    var ts = SMG.totalStars(g), K = SM.SKIN[g];
    if (shopTab === 'd') {
      var sk = S.skin[g];
      function sec(title, names, unl, kind) {
        var h = document.createElement('div'); h.className = 'sec'; h.textContent = title; body.appendChild(h);
        var row = document.createElement('div'); row.className = 'opts';
        names.forEach(function (nm, i) {
          var ok = ts >= unl[i], b = document.createElement('button'); b.className = 'op' + (sk[kind] === i ? ' on' : '') + (ok ? '' : ' lk');
          if (kind !== 't') { var s2 = { c: sk.c, h: sk.h, t: sk.t }; s2[kind] = i; b.appendChild(preview(g, s2)); }
          var sp = document.createElement('span'); sp.textContent = ok ? nm : '🔒 ⭐' + unl[i]; b.appendChild(sp);
          b.onclick = function () { if (!ok) { SMG.SFX.bad(); return; } sk[kind] = i; SMG.save(); SMG.SFX.tap(); renderShop(); };
          row.appendChild(b);
        });
        body.appendChild(row);
      }
      var tip = document.createElement('div'); tip.className = 'sec'; tip.textContent = '⭐ ' + ts + '개 모았어요'; body.appendChild(tip);
      sec('색', K.colN, K.colU, 'c'); sec('모자', K.hats, K.hatU, 'h'); sec('발자국', K.trails, K.trU, 't');
    } else if (shopTab === 'u') {
      UPG.forEach(function (U) {
        var lv = S.upg[U.k], row = document.createElement('div'); row.className = 'upg';
        var cost = lv < U.max ? U.cost[lv] : 0;
        row.innerHTML = '<span class="ic"></span><div><b></b><small></small><span class="lv"></span></div><button></button>';
        row.querySelector('.ic').textContent = U.ic; row.querySelector('b').textContent = U.n; row.querySelector('small').textContent = U.d;
        row.querySelector('.lv').textContent = ' ' + '●'.repeat(lv) + '○'.repeat(U.max - lv);
        var bt = row.querySelector('button'); bt.textContent = lv >= U.max ? '최고!' : (g === 4 ? '🌰 ' : '🔩 ') + cost; bt.disabled = lv >= U.max || S.coins < cost;
        bt.onclick = function () { if (S.coins < cost || lv >= U.max) return; S.coins -= cost; S.upg[U.k]++; SMG.save(); SMG.SFX.done(); renderShop(); };
        body.appendChild(row);
      });
    } else {
      var us = document.createElement('div'); us.className = 'unsel';
      for (var u = 1; u <= 12; u++) (function (u) { var b = document.createElement('button'); b.textContent = u; b.className = u === dexUnit ? 'on' : ''; b.onclick = function () { dexUnit = u; SMG.SFX.tap(); renderShop(); }; us.appendChild(b); })(u);
      body.appendChild(us);
      var U2 = SM.units(g)[dexUnit - 1], h2 = document.createElement('div'); h2.className = 'sec'; h2.textContent = U2.title + '  🌟 ' + SMG.learnedCount(g, dexUnit) + '/' + SM.unitTotal(g, dexUnit); body.appendChild(h2);
      var dex = document.createElement('div'); dex.className = 'dex';
      function card(key, e, en, ko, cls) { var ok = L[g].has(key), d = document.createElement('div'); d.className = 'dc' + (ok ? '' : ' no') + (cls ? ' ' + cls : ''); d.innerHTML = '<span class="e"></span><b></b><small></small>'; d.querySelector('.e').textContent = ok ? (e || '⭐') : '❔'; d.querySelector('b').textContent = ok ? en : '???'; d.querySelector('small').textContent = ok ? ko : ''; dex.appendChild(d); }
      U2.words.forEach(function (w, i) { card('w:' + dexUnit + ':' + i, w.emoji, w.en, w.ko); });
      U2.sentences.forEach(function (s, i) { card('s:' + dexUnit + ':' + i, '💬', s.en, s.ko, 'sen'); });
      U2.qa.forEach(function (q, i) { card('q:' + dexUnit + ':' + i, '🗨️', q.a, q.q, 'sen'); });
      body.appendChild(dex);
    }
  }

  // ---------------------------------------------------------------- 시작
  var q = Q;
  if (q.get('g')) { var gg = +q.get('g'); if (gg === 4 || gg === 6) S.sel.g = gg; }
  SMG.refreshSnd();
  if (S.dpL) document.body.classList.add('dpL');
  setTheme(S.sel.g);
  renderTitle(); show('title');
  try { CL.mount($('#clHost')); CL.ready(function (i) { if (i.grade && !q.get('g')) { S.sel.g = i.grade; SMG.save(); if (SMG.G().screen === 'title') renderTitle(); } }); } catch (e) {}
  requestAnimationFrame(SMG.frame);

  var results = [];
  window.__sm = { S: S, L: L, SMG: SMG, results: results, openStages: openStages };
  var uu = +q.get('u');
  if (uu >= 1 && uu <= 12) { S.sel.u = uu; if (AUTO === null || !q.has('r')) openStages(uu); }

  // ---- 자동 시험: ?auto[=good|bad|idle]&g=4&u=3[&r=시작 판][&n=판 수][&endless]
  if (AUTO !== null) {
    var g0 = S.sel.g, u0 = uu || 1, r0 = (+q.get('r') || 1) - 1, cnt = +q.get('n') || 18, ran = 0, tot = 0, wins = 0;
    if (q.has('learnall')) { /* 시험: 처음부터 */ }
    setInterval(function () { var Gx = SMG.G(); if (Gx.auto) for (var k = 0; k < 40; k++) SMG.update(1 / 30); }, 16);
    SMG.onEnd = function (res) {
      results.push(res); ran++; tot += res.sim; if (res.win) wins++;
      var next = res.ri + 1;
      if (q.has('endless') || ran >= cnt || next >= 18) { document.title = 'DONE g' + g0 + ' u' + u0 + ' rounds=' + ran + ' wins=' + wins + ' sim=' + tot.toFixed(0) + ' learned=' + SMG.learnedCount(g0, u0) + '/' + SM.unitTotal(g0, u0); return; }
      setTimeout(function () { SMG.startRound(g0, u0, next); }, 0);
    };
    setTimeout(function () { SMG.startRound(g0, u0, q.has('endless') ? 0 : r0, { endless: q.has('endless') }); }, 100);
  }
})();
