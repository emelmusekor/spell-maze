/* 그림 그리기 (캔버스로 직접 그림) */
(function (root) {
  'use strict';
  var SM = root.SM = root.SM || {};
  var TAU = Math.PI * 2;

  // 구간별 색: 4학년은 밝고 둥근 숲, 6학년은 어두운 네온 정거장
  var THEME = {
    4: [
      { bg: '#bfe39b', f1: '#d4efb4', f2: '#c8e8a6', wall: '#3d7a3c', wallHi: '#5aa14f', deco: 'leaf', tok: '#f6dfae', tokS: '#a8743a', tokT: '#5a3516', ink: '#2f5d2c' },
      { bg: '#a9d6e8', f1: '#cdeaf4', f2: '#bfe2ef', wall: '#4f7fa3', wallHi: '#7fb0d0', deco: 'drop', tok: '#fff1c9', tokS: '#6c8fb0', tokT: '#274a6a', ink: '#2c5878' },
      { bg: '#1f2b52', f1: '#2b3a6c', f2: '#263463', wall: '#9a86e8', wallHi: '#c7b8ff', deco: 'star', tok: '#ffe9a8', tokS: '#d9a93b', tokT: '#3a2a68', ink: '#c7b8ff' }
    ],
    6: [
      { bg: '#0d1530', f1: '#17234a', f2: '#1b2a56', wall: '#37d6ee', wallHi: '#9af0ff', deco: 'grid', tok: '#0f2f4d', tokS: '#47e0ff', tokT: '#d8fbff', ink: '#37d6ee' },
      { bg: '#0f2740', f1: '#24506f', f2: '#2a5b7c', wall: '#bfe9ff', wallHi: '#ffffff', deco: 'snow', tok: '#12385a', tokS: '#9fdcff', tokT: '#f0fbff', ink: '#9fdcff' },
      { bg: '#220f2a', f1: '#37183f', f2: '#3d1c46', wall: '#ff6b8a', wallHi: '#ffb0c2', deco: 'spark', tok: '#3a1630', tokS: '#ff8aa6', tokT: '#fff0f4', ink: '#ff8aa6' }
    ]
  };
  SM.THEME = THEME;

  var COL4 = ['#b5703a', '#e6a65a', '#9a9aa6', '#d8707a', '#6cb4e4'];
  var COL6 = ['#3bc3d6', '#f2b84b', '#e3687e', '#8f7cf0', '#5fd38a'];
  var SKIN = {
    4: { cols: COL4, colN: ['갈색', '노랑', '회색', '분홍', '파랑'], colU: [0, 6, 14, 26, 40], hats: ['없음', '잎 모자', '리본', '왕관'], hatU: [0, 8, 20, 36], trails: ['발자국', '나뭇잎', '별', '하트'], trU: [0, 10, 24, 40] },
    6: { cols: COL6, colN: ['청록', '금색', '장미', '보라', '연두'], colU: [0, 6, 14, 26, 40], hats: ['없음', '안테나', '헤드셋', '후광'], hatU: [0, 8, 20, 36], trails: ['불꽃', '조각', '고리', '별'], trU: [0, 10, 24, 40] }
  };
  SM.SKIN = SKIN;

  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, Math.round(r + k))); g = Math.max(0, Math.min(255, Math.round(g + k))); b = Math.max(0, Math.min(255, Math.round(b + k)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // ---- 다람쥐 (4학년) / 로봇 (6학년)
  function drawPlayer(c, g, x, y, s, face, t, skin, moving, blink) {
    c.save(); c.translate(x, y);
    var bob = moving ? Math.sin(t * 16) * s * 0.06 : Math.sin(t * 3) * s * 0.03;
    c.translate(0, bob);
    c.scale(face * s, s);
    var col = SKIN[g].cols[skin.c] || SKIN[g].cols[0];
    if (g === 4) {
      // 꼬리
      c.fillStyle = shade(col, 28); c.save(); c.rotate(-0.4 + Math.sin(t * 5) * 0.12); ell(c, -0.62, -0.28, 0.3, 0.62, -0.3); c.restore();
      c.fillStyle = col; ell(c, 0, 0.12, 0.5, 0.46);
      c.fillStyle = '#fff3d6'; ell(c, 0.12, 0.2, 0.28, 0.3);
      c.fillStyle = col; circ(c, 0.22, -0.34, 0.37);
      c.fillStyle = shade(col, -25); circ(c, 0.02, -0.66, 0.15); circ(c, 0.38, -0.7, 0.15);
      c.fillStyle = '#ffd3d3'; circ(c, 0.02, -0.66, 0.07); circ(c, 0.38, -0.7, 0.07);
      c.fillStyle = '#fff3d6'; ell(c, 0.4, -0.22, 0.2, 0.15);
      c.fillStyle = '#2a1a10'; circ(c, 0.57, -0.28, 0.06);
      if (!blink) { c.fillStyle = '#2a1a10'; circ(c, 0.36, -0.44, 0.075); c.fillStyle = '#fff'; circ(c, 0.38, -0.46, 0.028); } else { c.strokeStyle = '#2a1a10'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(0.3, -0.43); c.lineTo(0.43, -0.43); c.stroke(); }
      c.fillStyle = shade(col, -30);
      var w = moving ? Math.sin(t * 16) * 0.08 : 0; ell(c, -0.12 + w, 0.56, 0.17, 0.1); ell(c, 0.28 - w, 0.56, 0.17, 0.1);
      if (skin.h === 1) { c.fillStyle = '#4caf50'; ell(c, 0.18, -0.72, 0.3, 0.12, -0.2); c.fillStyle = '#2e7d32'; ell(c, 0.18, -0.72, 0.3, 0.025, -0.2); }
      if (skin.h === 2) { c.fillStyle = '#ff6fa0'; ell(c, 0.05, -0.78, 0.15, 0.1, 0.5); ell(c, 0.35, -0.78, 0.15, 0.1, -0.5); c.fillStyle = '#d63a78'; circ(c, 0.2, -0.76, 0.06); }
      if (skin.h === 3) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-0.02, -0.66); c.lineTo(0.02, -0.98); c.lineTo(0.12, -0.78); c.lineTo(0.22, -1.02); c.lineTo(0.32, -0.78); c.lineTo(0.42, -0.98); c.lineTo(0.46, -0.66); c.closePath(); c.fill(); }
    } else {
      // 로봇
      var gl = 0.5 + Math.sin(t * 8) * 0.3;
      c.fillStyle = 'rgba(255,190,80,' + (moving ? 0.9 : 0.5) + ')'; c.beginPath(); c.moveTo(-0.2, 0.55); c.lineTo(0, 0.55 + (moving ? 0.55 + Math.sin(t * 30) * 0.1 : 0.25)); c.lineTo(0.2, 0.55); c.fill();
      c.fillStyle = shade(col, -50); rr(c, -0.36, 0.5, 0.72, 0.16, 0.08); c.fill();
      c.fillStyle = col; rr(c, -0.46, -0.1, 0.92, 0.66, 0.2); c.fill();
      c.fillStyle = shade(col, 40); rr(c, -0.38, -0.04, 0.76, 0.16, 0.08); c.fill();
      c.fillStyle = shade(col, -30); circ(c, -0.52, 0.2, 0.1); circ(c, 0.52, 0.2, 0.1);
      c.fillStyle = '#eef6ff'; rr(c, -0.4, -0.72, 0.8, 0.66, 0.22); c.fill();
      c.fillStyle = '#16213f'; rr(c, -0.32, -0.6, 0.64, 0.42, 0.16); c.fill();
      c.fillStyle = blink ? '#16213f' : 'rgba(120,255,255,' + (0.7 + gl * 0.3) + ')';
      circ(c, -0.13 + 0.05, -0.4, 0.075); circ(c, 0.17 + 0.05, -0.4, 0.075);
      c.strokeStyle = '#eef6ff'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, -0.72); c.lineTo(0.05, -0.9); c.stroke(); c.fillStyle = '#ff6b8a'; circ(c, 0.05, -0.93, 0.07);
      if (skin.h === 1) { c.fillStyle = '#ffd23f'; circ(c, 0.05, -0.93, 0.11); }
      if (skin.h === 2) { c.strokeStyle = '#ffb02e'; c.lineWidth = 0.08; c.beginPath(); c.arc(0, -0.38, 0.46, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.fillStyle = '#ffb02e'; rr(c, -0.52, -0.46, 0.12, 0.26, 0.05); c.fill(); }
      if (skin.h === 3) { c.strokeStyle = 'rgba(255,240,150,0.95)'; c.lineWidth = 0.07; c.beginPath(); c.ellipse(0, -1.05, 0.34, 0.1, 0, 0, TAU); c.stroke(); }
    }
    c.restore();
  }

  function drawChaser(c, g, x, y, s, face, t, o) {
    // o: {boss, zone, frozen, sleep}
    c.save(); c.translate(x, y);
    var big = o.boss ? 1.25 : 1, bob = Math.sin(t * 9 + x) * s * 0.05;
    c.translate(0, bob);
    c.scale(face * s * big, s * big);
    if (g === 4) {
      var fur = o.zone === 2 ? '#c9b8ff' : (o.zone === 0 && o.boss ? '#7a5a48' : '#ee8a3a');
      if (o.scared) fur = '#8fb8ff';
      if (o.zone === 0 && o.boss) {
        // 멧돼지
        c.fillStyle = fur; ell(c, -0.05, 0.1, 0.62, 0.48); circ(c, 0.45, -0.1, 0.36);
        c.fillStyle = '#5a3f32'; c.beginPath(); c.moveTo(0.2, -0.38); c.lineTo(0.3, -0.7); c.lineTo(0.42, -0.4); c.fill(); c.beginPath(); c.moveTo(0.5, -0.4); c.lineTo(0.64, -0.68); c.lineTo(0.7, -0.3); c.fill();
        c.fillStyle = '#e8b8a0'; ell(c, 0.72, -0.02, 0.2, 0.17); c.fillStyle = '#4a2a20'; circ(c, 0.77, -0.04, 0.035); circ(c, 0.67, -0.04, 0.035);
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0.62, 0.05); c.lineTo(0.78, 0.26); c.lineTo(0.7, 0.04); c.fill();
        c.fillStyle = '#2a1a10'; circ(c, 0.5, -0.2, 0.06);
        c.fillStyle = '#5a3f32'; ell(c, -0.3, 0.56, 0.12, 0.1); ell(c, 0.2, 0.56, 0.12, 0.1);
      } else {
        c.fillStyle = fur; c.save(); c.rotate(0.3 + Math.sin(t * 6) * 0.1); ell(c, -0.7, 0.0, 0.44, 0.2, 0.5); c.fillStyle = '#fff'; ell(c, -1.02, -0.17, 0.14, 0.12); c.restore();
        c.fillStyle = fur; ell(c, 0, 0.12, 0.54, 0.4);
        circ(c, 0.38, -0.2, 0.34);
        c.beginPath(); c.moveTo(0.2, -0.4); c.lineTo(0.18, -0.8); c.lineTo(0.42, -0.5); c.fill(); c.beginPath(); c.moveTo(0.42, -0.5); c.lineTo(0.58, -0.8); c.lineTo(0.62, -0.36); c.fill();
        c.fillStyle = '#fff6ea'; ell(c, 0.55, -0.08, 0.22, 0.15);
        c.fillStyle = '#2a1a10'; circ(c, 0.74, -0.1, 0.05);
        c.fillStyle = o.sleep > 0 ? '#2a1a10' : '#2a1a10'; if (o.sleep > 0) { c.fillRect(0.34, -0.26, 0.14, 0.035); } else { circ(c, 0.44, -0.26, 0.06); c.fillStyle = '#fff'; circ(c, 0.46, -0.28, 0.02); }
        c.fillStyle = shade(fur, -40); ell(c, -0.22, 0.5, 0.14, 0.09); ell(c, 0.22, 0.5, 0.14, 0.09);
        if (o.zone === 2) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(0.2, -0.5); c.lineTo(0.24, -0.78); c.lineTo(0.34, -0.6); c.lineTo(0.44, -0.8); c.lineTo(0.5, -0.5); c.fill(); }
        if (o.boss && o.zone === 1) { c.strokeStyle = 'rgba(60,120,200,.9)'; c.lineWidth = 0.05; c.beginPath(); c.arc(0.1, 0.1, 0.72, 0, TAU); c.stroke(); }
      }
    } else {
      var body = o.zone === 2 ? '#ff5d7e' : (o.zone === 1 ? '#8ad0ff' : '#aab8d8');
      if (o.scared) body = '#5f8dff';
      c.rotate(Math.sin(t * 3) * 0.05);
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 0.05;
      var ra = t * 22; c.beginPath(); c.moveTo(-0.7 * Math.cos(ra), -0.62); c.lineTo(0.7 * Math.cos(ra), -0.62); c.moveTo(0, -0.45); c.lineTo(0, -0.62); c.stroke();
      c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, 0.62, 0.46, 0, 0, TAU); c.fill();
      c.fillStyle = shade('#808080', -60); c.beginPath(); c.ellipse(0, 0.08, 0.62, 0.17, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#1b2442'; rr(c, -0.4, -0.22, 0.8, 0.34, 0.16); c.fill();
      var pulse = o.sleep > 0 ? 0.25 : 0.7 + Math.sin(t * 10) * 0.3;
      c.fillStyle = 'rgba(255,70,70,' + pulse + ')'; circ(c, 0.1, -0.06, 0.13); c.fillStyle = 'rgba(255,200,200,' + pulse + ')'; circ(c, 0.1, -0.06, 0.05);
      c.fillStyle = body; if (o.boss) { for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 0.28 - 0.1, -0.4); c.lineTo(i * 0.28, -0.72); c.lineTo(i * 0.28 + 0.1, -0.4); c.fill(); } }
      c.fillStyle = shade('#808080', -40); ell(c, -0.26, 0.52, 0.1, 0.07); ell(c, 0.26, 0.52, 0.1, 0.07);
    }
    c.restore();
    if (o.scared) { c.save(); c.translate(x, y); c.fillStyle = '#bfe4ff'; for (var sd = 0; sd < 2; sd++) { var sy = ((t * 2.2 + sd * 0.5) % 1); c.globalAlpha = 1 - sy; c.beginPath(); c.ellipse((sd ? 0.75 : -0.75) * s, (-0.7 + sy * 0.6) * s, s * 0.07, s * 0.12, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,60,.6)'; c.lineWidth = 3; c.font = '900 ' + Math.round(s * 0.7) + 'px sans-serif'; c.textAlign = 'center'; c.strokeText('!', 0, -s * 1.05); c.fillText('!', 0, -s * 1.05); c.restore(); }
    else if (o.rage > 0 && !(o.sleep > 0)) { c.save(); c.translate(x, y); var rg = Math.min(5, o.rage) / 5; c.strokeStyle = 'rgba(255,60,40,' + (0.45 + 0.4 * rg) + ')'; c.lineWidth = Math.max(2, s * (0.06 + 0.08 * rg)); c.beginPath(); c.arc(0, 0, s * (0.92 + 0.06 * Math.sin(t * 12)), 0, TAU); c.stroke(); c.fillStyle = '#ff4b3a'; for (var rk = 0; rk < Math.min(5, o.rage); rk++) { var ra2 = -Math.PI / 2 + (rk - (Math.min(5, o.rage) - 1) / 2) * 0.42; c.beginPath(); c.arc(Math.cos(ra2) * s * 1.2, Math.sin(ra2) * s * 1.2 + Math.sin(t * 10 + rk) * s * 0.04, s * 0.1, 0, TAU); c.fill(); } c.restore(); }
    if (o.frozen > 0) { c.save(); c.translate(x, y); c.fillStyle = 'rgba(160,225,255,.6)'; c.strokeStyle = '#e6f8ff'; c.lineWidth = 2; rr(c, -s * 0.7, -s * 0.7, s * 1.4, s * 1.4, s * 0.25); c.fill(); c.stroke(); c.restore(); }
    if (o.sleep > 0) { c.save(); c.fillStyle = 'rgba(255,255,255,.9)'; c.font = 'bold ' + Math.round(s * 0.55) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('z', x + s * 0.5, y - s * 0.8 + Math.sin(t * 4) * 3); c.fillText('Z', x + s * 0.8, y - s * 1.1 + Math.sin(t * 4 + 1) * 3); c.restore(); }
  }

  function wrapLines(c, text, maxW) {
    var ws = text.split(' '), lines = [], cur = '';
    ws.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }

  // 칩 (글자·낱말·그림·문장)
  function drawToken(c, g, th, cx, cy, cell, tok, t, state) {
    // state: {flash}
    var pulse = 1 + Math.sin(t * 4 + tok.ph) * 0.04, s = cell;
    c.save(); c.translate(cx, cy + Math.sin(t * 3 + tok.ph) * s * 0.025); c.scale(pulse, pulse);
    var fill = th.tok, stroke = th.tokS, txt = th.tokT;
    if (tok.flash > 0) { fill = '#ff9a9a'; stroke = '#d33'; txt = '#4a0d0d'; }
    if (tok.hint > 0) { var hp = 0.5 + 0.5 * Math.sin(t * 12); fill = '#fff1a0'; stroke = '#ff9d00'; txt = '#3a2600'; c.save(); c.strokeStyle = 'rgba(255,200,40,' + (0.5 + 0.5 * hp) + ')'; c.lineWidth = Math.max(3, s * 0.08); c.beginPath(); c.arc(0, 0, s * (0.55 + 0.08 * hp), 0, TAU); c.stroke(); c.restore(); }
    c.lineWidth = Math.max(2, s * 0.05);
    if (tok.style === 'letter') {
      var r = s * 0.37;
      c.shadowColor = g === 6 ? 'rgba(80,220,255,.7)' : 'rgba(0,0,0,.25)'; c.shadowBlur = g === 6 ? 12 : 5; c.shadowOffsetY = g === 6 ? 0 : 3;
      c.fillStyle = fill; c.strokeStyle = stroke;
      if (g === 4) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.shadowBlur = 0; c.strokeStyle = 'rgba(168,116,58,.35)'; c.beginPath(); c.arc(0, 0, r * 0.78, 0, TAU); c.stroke(); }
      else { c.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08); } c.closePath(); c.fill(); c.stroke(); c.shadowBlur = 0; }
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.fillStyle = txt; c.font = '800 ' + Math.round(s * 0.5) + 'px "Malgun Gothic","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(tok.label, 0, s * 0.03);
    } else if (tok.style === 'emoji') {
      var r2 = s * 0.4;
      c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 6; c.fillStyle = g === 4 ? '#fffbe8' : '#12385a'; c.strokeStyle = stroke;
      c.beginPath(); c.arc(0, 0, r2, 0, TAU); c.fill(); c.stroke(); c.shadowBlur = 0;
      c.font = Math.round(s * 0.52) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#000'; c.fillText(tok.label, 0, s * 0.04);
    } else {
      var wide = tok.style === 'wide', fs = Math.round(s * (wide ? 0.27 : 0.3)), maxW = s * (wide ? 3.0 : 2.1);
      c.font = '800 ' + fs + 'px "Malgun Gothic","Segoe UI",sans-serif';
      var lines = [tok.label];
      if (wide) { lines = wrapLines(c, tok.label, maxW * 0.62); if (lines.length > 2) { fs = Math.round(fs * 0.85); c.font = '800 ' + fs + 'px "Malgun Gothic","Segoe UI",sans-serif'; lines = wrapLines(c, tok.label, maxW * 0.7); } }
      var w = 0; lines.forEach(function (l) { w = Math.max(w, c.measureText(l).width); });
      while (w > maxW && fs > 11) { fs -= 1; c.font = '800 ' + fs + 'px "Malgun Gothic","Segoe UI",sans-serif'; w = 0; lines.forEach(function (l) { w = Math.max(w, c.measureText(l).width); }); }
      var ph = fs * 1.25 * lines.length + s * 0.22, pw = Math.max(s * 0.8, w + s * 0.34);
      c.shadowColor = g === 6 ? 'rgba(80,220,255,.7)' : 'rgba(0,0,0,.25)'; c.shadowBlur = g === 6 ? 12 : 5; c.shadowOffsetY = g === 6 ? 0 : 3;
      if (state && state.x1 > state.x0) { var hw = pw / 2 * pulse, shL = state.x0 - (cx - hw), shR = (cx + hw) - state.x1; if (shL > 0) c.translate(shL / pulse, 0); else if (shR > 0) c.translate(-shR / pulse, 0); }
      c.fillStyle = fill; c.strokeStyle = stroke; rr(c, -pw / 2, -ph / 2, pw, ph, Math.min(ph / 2, s * 0.3)); c.fill(); c.stroke(); c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.fillStyle = txt; c.textAlign = 'center'; c.textBaseline = 'middle';
      lines.forEach(function (l, i) { c.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.25 + s * 0.02); });
      tok.pw = pw; tok.pH = ph;
    }
    c.restore();
  }

  function drawItem(c, g, cx, cy, cell, it, t) {
    var r = cell * 0.34, pulse = 1 + Math.sin(t * 6 + it.ph) * 0.08;
    c.save(); c.translate(cx, cy); c.scale(pulse, pulse);
    var cols = { spd: ['#ffe066', '#e09a00'], frz: ['#bff0ff', '#3a9ad9'], map: ['#d9ffbf', '#4aa83a'], shd: ['#d6c4ff', '#6b46c1'], hp: ['#ffd0dc', '#e0245e'] }[it.k];
    c.shadowColor = cols[0]; c.shadowBlur = 14; c.fillStyle = cols[0]; c.strokeStyle = cols[1]; c.lineWidth = Math.max(2, cell * 0.05);
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.shadowBlur = 0;
    c.strokeStyle = cols[1]; c.fillStyle = cols[1]; c.lineWidth = cell * 0.06; c.lineCap = 'round'; c.lineJoin = 'round';
    if (it.k === 'spd') { c.beginPath(); c.moveTo(r * 0.15, -r * 0.65); c.lineTo(-r * 0.4, r * 0.1); c.lineTo(r * 0.05, r * 0.1); c.lineTo(-r * 0.15, r * 0.65); c.lineTo(r * 0.45, -r * 0.15); c.lineTo(0, -r * 0.15); c.closePath(); c.fill(); }
    if (it.k === 'frz') { for (var i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -r * 0.65); c.lineTo(0, r * 0.65); c.stroke(); c.restore(); } }
    if (it.k === 'shd') { c.beginPath(); c.moveTo(0, -r * 0.65); c.lineTo(r * 0.55, -r * 0.35); c.lineTo(r * 0.45, r * 0.25); c.lineTo(0, r * 0.7); c.lineTo(-r * 0.45, r * 0.25); c.lineTo(-r * 0.55, -r * 0.35); c.closePath(); c.fill(); }
    if (it.k === 'hp') { c.beginPath(); c.moveTo(0, r * 0.6); c.bezierCurveTo(-r * 0.9, -r * 0.05, -r * 0.5, -r * 0.7, 0, -r * 0.25); c.bezierCurveTo(r * 0.5, -r * 0.7, r * 0.9, -r * 0.05, 0, r * 0.6); c.fill(); }
    if (it.k === 'map') { c.beginPath(); c.moveTo(-r * 0.55, r * 0.4); c.lineTo(-r * 0.1, -r * 0.1); c.lineTo(r * 0.15, r * 0.25); c.lineTo(r * 0.55, -r * 0.45); c.stroke(); circ(c, r * 0.55, -r * 0.45, r * 0.13); }
    c.restore();
  }

  // 바닥 장식과 배경
  function drawBackdrop(c, th, w, h, t, g) {
    c.fillStyle = th.bg; c.fillRect(0, 0, w, h);
    c.save();
    if (th.deco === 'star' || th.deco === 'grid' || th.deco === 'spark') {
      c.fillStyle = 'rgba(255,255,255,.5)';
      for (var i = 0; i < 40; i++) { var x = (i * 977) % w, y = (i * 613) % h, r = 1 + (i % 3) * 0.5 + Math.sin(t * 2 + i) * 0.5; c.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t + i)); circ(c, x, y, Math.max(0.5, r)); }
    }
    c.restore();
  }

  function drawFloor(c, th, ox, oy, cell, cols, rows, t, g, iceMod) {
    var r = Math.max(3, cell * 0.12);
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      c.fillStyle = ((x + y) & 1) ? th.f1 : th.f2;
      c.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    }
    if (iceMod) {
      c.fillStyle = 'rgba(210,245,255,.28)'; c.fillRect(ox, oy, cols * cell, rows * cell);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
      for (var i = 0; i < cols * rows / 5; i++) { var x0 = ox + ((i * 131) % (cols * cell)), y0 = oy + ((i * 71) % (rows * cell)); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + cell * 0.4, y0 + cell * 0.15); c.stroke(); }
    }
  }

  function drawWalls(c, th, m, ox, oy, cell, t) {
    var cols = m.cols, rows = m.rows, o = m.open;
    c.lineCap = 'round'; c.lineJoin = 'round';
    var lw = Math.max(5, cell * 0.14);
    function seg(x1, y1, x2, y2) { c.moveTo(ox + x1 * cell, oy + y1 * cell); c.lineTo(ox + x2 * cell, oy + y2 * cell); }
    for (var pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var i = y * cols + x;
        if (y === 0 || !(o[i] & 1)) seg(x, y, x + 1, y);
        if (x === 0 || !(o[i] & 8)) seg(x, y, x, y + 1);
        if (y === rows - 1) seg(x, y + 1, x + 1, y + 1);
        if (x === cols - 1) seg(x + 1, y, x + 1, y + 1);
        if (y < rows - 1 && !(o[i] & 4)) seg(x, y + 1, x + 1, y + 1);
        if (x < cols - 1 && !(o[i] & 2)) seg(x + 1, y, x + 1, y + 1);
      }
      if (pass === 0) { c.strokeStyle = th.wall; c.lineWidth = lw; } else { c.strokeStyle = th.wallHi; c.lineWidth = Math.max(1.5, lw * 0.28); }
      c.stroke();
    }
  }

  function drawGates(c, th, m, ox, oy, cell, t) {
    m.gates.forEach(function (g) {
      var x = g.a % m.cols, y = (g.a / m.cols) | 0, x1, y1, x2, y2;
      if (g.d === 1) { x1 = x + 1; y1 = y + 0.12; x2 = x + 1; y2 = y + 0.88; } else { x1 = x + 0.12; y1 = y + 1; x2 = x + 0.88; y2 = y + 1; }
      c.save(); c.lineCap = 'round';
      if (g.on) { c.strokeStyle = 'rgba(120,255,160,.55)'; c.setLineDash([cell * 0.1, cell * 0.12]); c.lineWidth = Math.max(3, cell * 0.07); }
      else { c.strokeStyle = '#ffb02e'; c.lineWidth = Math.max(5, cell * 0.14); c.shadowColor = '#ff8a00'; c.shadowBlur = 8; }
      c.beginPath(); c.moveTo(ox + x1 * cell, oy + y1 * cell); c.lineTo(ox + x2 * cell, oy + y2 * cell); c.stroke(); c.restore();
    });
  }

  function drawPortal(c, g, cx, cy, cell, t, col) {
    c.save(); c.translate(cx, cy);
    for (var i = 0; i < 3; i++) { c.strokeStyle = col; c.globalAlpha = 0.85 - i * 0.22; c.lineWidth = Math.max(2, cell * 0.06); c.beginPath(); c.ellipse(0, 0, cell * (0.38 - i * 0.1), cell * (0.38 - i * 0.1) * (0.8 + 0.2 * Math.sin(t * 3 + i)), t * (1 + i), 0, TAU * 0.8); c.stroke(); }
    c.restore();
  }

  SM.art = { drawPlayer: drawPlayer, drawChaser: drawChaser, drawToken: drawToken, drawItem: drawItem, drawBackdrop: drawBackdrop, drawFloor: drawFloor, drawWalls: drawWalls, drawGates: drawGates, drawPortal: drawPortal, circ: circ, rr: rr };
})(typeof window !== 'undefined' ? window : globalThis);
