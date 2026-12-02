// Coral Coast Grand Prix - shots.js
// Deterministic staged scenes behind ?shot=cover|drift|finish|gameover.
// Each one sets up a single composed mid-action moment so screenshots
// never depend on lucky timing.

var Shots = (function () {
  function placeCarAt(car, index, lat, speed) {
    var p = Track.pointAt(index);
    var t = Track.tangentAt(index);
    car.x = p[0] + (-t[1]) * lat;
    car.y = p[1] + t[0] * lat;
    car.angle = Math.atan2(t[1], t[0]);
    car.index = Track.wrapIndex(index);
    car.progress = index - Track.N;
    car.speed = speed;
    car.velX = Math.cos(car.angle) * speed;
    car.velY = Math.sin(car.angle) * speed;
  }

  function clusterOnBend(g) {
    // Cover: mid-race on the right sweeper, all four cars close together.
    var bend = Math.floor(Track.N * 0.31);
    placeCarAt(g.player, bend, -18, 430);
    g.player.progress = bend - Track.N + Track.N * 1;
    g.player.lap = 2;
    placeCarAt(g.rivals[0], bend + 26, 22, 425);
    g.rivals[0].progress = g.player.progress - 26;
    placeCarAt(g.rivals[1], bend - 14, 30, 440);
    g.rivals[1].progress = g.player.progress + 14;
    placeCarAt(g.rivals[2], bend + 52, -30, 415);
    g.rivals[2].progress = g.player.progress - 52;
    g.score = 2450;
    g.raceTime = 83.4;
    g.player.bestLapTime = 41.2;
    g.player.boost = 62;
    g.state = 'race';
    g.camera.zoom = CFG.COVER_ZOOM;
  }

  function driftScene(g) {
    // Drift: the player sliding through the top-right hairpin, with skid
    // marks and tyre smoke already laid down behind the car.
    var hairpin = Math.floor(Track.N * 0.44);
    placeCarAt(g.player, hairpin, 10, 380);
    g.player.angle += 0.55;
    g.player.drifting = true;
    g.player.driftTime = 0.6;
    g.player.progress = hairpin - Track.N + Track.N * 1;
    g.player.lap = 2;
    placeCarAt(g.rivals[0], hairpin - 60, -20, 360);
    g.rivals[0].progress = g.player.progress + 60;
    placeCarAt(g.rivals[1], hairpin + 90, 24, 350);
    g.rivals[1].progress = g.player.progress - 90;
    placeCarAt(g.rivals[2], hairpin + 160, -26, 340);
    g.rivals[2].progress = g.player.progress - 160;
    g.score = 3120;
    g.raceTime = 96.8;
    g.player.bestLapTime = 40.6;
    g.player.boost = 45;
    // Pre-laid skid marks curving through the hairpin.
    g.skids = [];
    for (var i = 0; i < 26; i++) {
      var idx = hairpin - 90 + i * 4;
      var p = Track.pointAt(idx);
      var t = Track.tangentAt(idx);
      var lat = 14 + Math.sin(i * 0.3) * 10;
      var x = p[0] + (-t[1]) * lat;
      var y = p[1] + t[0] * lat;
      var p2 = Track.pointAt(idx + 4);
      var t2 = Track.tangentAt(idx + 4);
      var lat2 = 14 + Math.sin((i + 1) * 0.3) * 10;
      g.skids.push({
        x1: x, y1: y,
        x2: p2[0] + (-t2[1]) * lat2, y2: p2[1] + t2[0] * lat2,
        life: 0.9
      });
    }
    // Smoke puffs trailing the rear wheels.
    g.particles = [];
    for (var s = 0; s < 14; s++) {
      g.particles.push({
        kind: 'smoke',
        x: g.player.x - Math.cos(g.player.angle) * (30 + s * 9) + (s % 3 - 1) * 12,
        y: g.player.y - Math.sin(g.player.angle) * (30 + s * 9) + (s % 2) * 14 - 7,
        vx: 0, vy: 0, size: 10 + s, life: 0.9 - s * 0.05
      });
    }
    g.state = 'race';
    g.camera.zoom = CFG.CAM_ZOOM;
  }

  function finishScene(g) {
    // Finish: final lap, the player crossing the checkered line in 1st.
    placeCarAt(g.player, 6, -12, 520);
    g.player.progress = Track.N * 3 - 6;
    g.player.lap = 3;
    g.player.boosting = true;
    placeCarAt(g.rivals[0], Track.N - 70, 20, 470);
    g.rivals[0].progress = Track.N * 3 - 70;
    placeCarAt(g.rivals[1], Track.N - 130, -24, 460);
    g.rivals[1].progress = Track.N * 3 - 130;
    placeCarAt(g.rivals[2], Track.N - 200, 26, 450);
    g.rivals[2].progress = Track.N * 3 - 200;
    g.score = 7980;
    g.raceTime = 124.6;
    g.player.bestLapTime = 39.8;
    g.player.boost = 30;
    g.floaters.push({ x: g.player.x, y: g.player.y - 60, text: 'FINAL LAP +1000', color: '#ffd23f', life: 1 });
    g.state = 'race';
    g.camera.zoom = CFG.CAM_ZOOM;
  }

  function gameoverScene(g) {
    // Game over: the results screen with a big final score.
    g.state = 'over';
    g.player.finished = true;
    g.player.lap = 3;
    g.player.bestLapTime = 39.8;
    g.score = 8750;
    g.raceTime = 128.3;
    g.nearMisses = 4;
    g.padsHit = 5;
    g.position = 1;
    placeCarAt(g.player, 40, 0, 0);
    // The player finished first: give the player the furthest progress so
    // the HUD position (recomputed from progress) reads 1st.
    g.player.progress = Track.N * 3;
    g.rivals[0].progress = Track.N * 3 - 120;
    g.rivals[1].progress = Track.N * 3 - 200;
    g.rivals[2].progress = Track.N * 3 - 260;
    g.camera.zoom = CFG.CAM_ZOOM;
  }

  function apply(name, g) {
    if (name === 'cover') clusterOnBend(g);
    else if (name === 'drift') driftScene(g);
    else if (name === 'finish') finishScene(g);
    else if (name === 'gameover') gameoverScene(g);
    else return false;
    // Point the camera at the player for the shot.
    g.camera.x = g.player.x - CFG.VIEW_W / (2 * g.camera.zoom);
    g.camera.y = g.player.y - CFG.VIEW_H / (2 * g.camera.zoom);
    g.camera.shake = 0;
    updatePosition(g);
    return true;
  }

  function updatePosition(g) {
    var all = [g.player].concat(g.rivals);
    var sorted = all.slice().sort(function (a, b) { return b.progress - a.progress; });
    for (var i = 0; i < sorted.length; i++) {
      if (sorted[i].isPlayer) g.position = i + 1;
    }
  }

  return { apply: apply, updatePosition: updatePosition };
})();
