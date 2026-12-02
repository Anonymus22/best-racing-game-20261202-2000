// Coral Coast Grand Prix - track.js
// The closed-loop circuit: a Catmull-Rom spline through CFG.TRACK_POINTS,
// sampled into a dense centreline, with helpers for distance, progress,
// curvature, boost pads and scenery placement.

var Track = (function () {
  var N = CFG.TRACK_SAMPLES;
  var pts = [];
  var tangents = [];
  var cumulative = [];
  var totalLength = 0;
  var pads = [];

  function catmullRom(p0, p1, p2, p3, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  function build() {
    var ctrl = CFG.TRACK_POINTS;
    var m = ctrl.length;
    var per = N / m;
    for (var i = 0; i < m; i++) {
      for (var j = 0; j < per; j++) {
        var t = j / per;
        pts.push(catmullRom(ctrl[(i - 1 + m) % m], ctrl[i], ctrl[(i + 1) % m], ctrl[(i + 2) % m], t));
      }
    }
    // 800 / 13 control points is not an integer step, so the sampling loop
    // lands a few extra points: take the real count as N from here on,
    // so points and tangents always have the same length.
    N = pts.length;
    for (var k = 0; k < N; k++) {
      var a = pts[(k + 1) % N];
      var b = pts[(k - 1 + N) % N];
      var dx = a[0] - b[0];
      var dy = a[1] - b[1];
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      tangents.push([dx / len, dy / len]);
      if (k === 0) {
        cumulative.push(0);
      } else {
        var px = pts[k][0] - pts[k - 1][0];
        var py = pts[k][1] - pts[k - 1][1];
        cumulative.push(cumulative[k - 1] + Math.sqrt(px * px + py * py));
      }
    }
    var last = pts[N - 1];
    var first = pts[0];
    totalLength = cumulative[N - 1] + Math.sqrt((first[0] - last[0]) * (first[0] - last[0]) + (first[1] - last[1]) * (first[1] - last[1]));
    // Boost pads sit on the long bottom straight, just after the start line.
    pads = [
      { index: Math.floor(N * 0.055), used: 0 },
      { index: Math.floor(N * 0.105), used: 0 }
    ];
  }

  function wrapIndex(i) {
    return ((i % N) + N) % N;
  }

  // Nearest centreline sample to (x, y), searched in a window around a hint
  // index so it stays cheap at 60 fps. Falls back to a full scan.
  function nearestIndex(x, y, hint) {
    var best = hint;
    var bestD = Infinity;
    var span = 90;
    for (var o = -span; o <= span; o++) {
      var i = wrapIndex(hint + o);
      var dx = pts[i][0] - x;
      var dy = pts[i][1] - y;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD > 400 * 400) {
      for (var k = 0; k < N; k++) {
        var ex = pts[k][0] - x;
        var ey = pts[k][1] - y;
        var ed = ex * ex + ey * ey;
        if (ed < bestD) { bestD = ed; best = k; }
      }
    }
    return { index: best, dist: Math.sqrt(bestD) };
  }

  function pointAt(i) {
    return pts[wrapIndex(i)];
  }

  function tangentAt(i) {
    return tangents[wrapIndex(i)];
  }

  // Signed turn rate at a sample: how sharply the road bends there.
  function curvatureAt(i) {
    var t1 = tangents[wrapIndex(i)];
    var t2 = tangents[wrapIndex(i + 8)];
    var cross = t1[0] * t2[1] - t1[1] * t2[0];
    var dot = t1[0] * t2[0] + t1[1] * t2[1];
    return Math.atan2(cross, dot);
  }

  // Signed lateral offset of a point from the centreline at sample i:
  // positive means left of the driving direction.
  function lateralOffset(x, y, i) {
    var p = pts[wrapIndex(i)];
    var t = tangents[wrapIndex(i)];
    var dx = x - p[0];
    var dy = y - p[1];
    return dx * (-t[1]) + dy * t[0];
  }

  function resetPads() {
    for (var i = 0; i < pads.length; i++) pads[i].used = 0;
  }

  // Deterministic scenery: a seeded shuffle so palms never move between runs.
  function seededRandom(seed) {
    var s = seed;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  var scenery = null;
  function getScenery() {
    if (scenery) return scenery;
    var rnd = seededRandom(20261203);
    scenery = [];
    var tries = 0;
    while (scenery.length < 46 && tries < 800) {
      tries++;
      var x = 120 + rnd() * (CFG.WORLD_W - 240);
      var y = 120 + rnd() * (CFG.WORLD_H - 240);
      var near = nearestIndex(x, y, 0);
      if (near.dist < CFG.ROAD_HALF + 95) continue;
      var ok = true;
      for (var i = 0; i < scenery.length; i++) {
        var dx = scenery[i].x - x;
        var dy = scenery[i].y - y;
        if (dx * dx + dy * dy < 130 * 130) { ok = false; break; }
      }
      if (!ok) continue;
      scenery.push({ x: x, y: y, kind: rnd() < 0.7 ? 'palm' : 'bush', s: 0.8 + rnd() * 0.5, ph: rnd() * 6.28 });
    }
    return scenery;
  }

  build();

  return {
    N: N,
    totalLength: totalLength,
    pads: pads,
    wrapIndex: wrapIndex,
    nearestIndex: nearestIndex,
    pointAt: pointAt,
    tangentAt: tangentAt,
    curvatureAt: curvatureAt,
    lateralOffset: lateralOffset,
    resetPads: resetPads,
    getScenery: getScenery,
    points: pts,
    tangents: tangents
  };
})();
