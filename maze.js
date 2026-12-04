/* 미로 만들기 (순수 계산, 브라우저·노드 공용) */
(function (root) {
  'use strict';
  var SM = root.SM = root.SM || {};
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // 0 위, 1 오른쪽, 2 아래, 3 왼쪽

  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // open[i] 의 비트 d(1<<d) 가 켜져 있으면 i 칸에서 d 방향으로 갈 수 있다.
  function gen(cols, rows, rng, braid, gateN) {
    var n = cols * rows, open = new Uint8Array(n), seen = new Uint8Array(n), i, d;
    var start = Math.floor(rng() * n), stack = [start]; seen[start] = 1;
    while (stack.length) {
      var c = stack[stack.length - 1], cx = c % cols, cy = (c / cols) | 0, opts = [];
      for (d = 0; d < 4; d++) {
        var nx = cx + DX[d], ny = cy + DY[d];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (!seen[ny * cols + nx]) opts.push(d);
      }
      if (!opts.length) { stack.pop(); continue; }
      d = opts[Math.floor(rng() * opts.length)];
      var j = (cy + DY[d]) * cols + cx + DX[d];
      open[c] |= 1 << d; open[j] |= 1 << ((d + 2) & 3); seen[j] = 1; stack.push(j);
    }
    var tree = new Uint8Array(open);
    // 구멍 뚫기(돌아갈 길)
    var walls = [];
    for (i = 0; i < n; i++) {
      var x = i % cols, y = (i / cols) | 0;
      if (x < cols - 1 && !(open[i] & 2)) walls.push([i, 1]);
      if (y < rows - 1 && !(open[i] & 4)) walls.push([i, 2]);
    }
    for (var k = walls.length - 1; k > 0; k--) { var r = Math.floor(rng() * (k + 1)), t = walls[k]; walls[k] = walls[r]; walls[r] = t; }
    var nb = Math.round(walls.length * braid), w;
    for (k = 0; k < nb; k++) { w = walls[k]; var j2 = w[0] + DX[w[1]] + DY[w[1]] * cols; open[w[0]] |= 1 << w[1]; open[j2] |= 1 << ((w[1] + 2) & 3); }
    // 움직이는 벽(문): 나무 길이 아닌 칸 사이에만. 열려 있다/닫혀 있다 번갈아.
    var gates = [];
    for (k = nb; k < walls.length && gates.length < (gateN || 0); k++) {
      w = walls[k]; gates.push({ a: w[0], d: w[1], b: w[0] + DX[w[1]] + DY[w[1]] * cols, grp: gates.length & 1, on: false });
    }
    return { cols: cols, rows: rows, n: n, open: open, tree: tree, gates: gates };
  }

  function setGate(m, g, on) {
    g.on = on;
    if (on) { m.open[g.a] |= 1 << g.d; m.open[g.b] |= 1 << ((g.d + 2) & 3); }
    else { m.open[g.a] &= ~(1 << g.d); m.open[g.b] &= ~(1 << ((g.d + 2) & 3)); }
  }

  function dist(m, from, useTree) {
    var o = useTree ? m.tree : m.open, D = new Int16Array(m.n).fill(-1), q = [from], h = 0; D[from] = 0;
    while (h < q.length) {
      var c = q[h++], cx = c % m.cols, cy = (c / m.cols) | 0;
      for (var d = 0; d < 4; d++) {
        if (!(o[c] & (1 << d))) continue;
        var j = (cy + DY[d]) * m.cols + cx + DX[d];
        if (D[j] < 0) { D[j] = D[c] + 1; q.push(j); }
      }
    }
    return D;
  }

  // 풀 수 있나: 나무 길만으로 모든 칸에 갈 수 있어야 한다.
  function solvable(m) {
    var D = dist(m, 0, true);
    for (var i = 0; i < m.n; i++) if (D[i] < 0) return false;
    return true;
  }

  SM.maze = { gen: gen, dist: dist, solvable: solvable, setGate: setGate, rngFrom: rngFrom, DX: DX, DY: DY };
})(typeof window !== 'undefined' ? window : globalThis);
