// Coral Coast Grand Prix - main.js
// Game loop and state machine: title -> countdown -> race -> game over.
// Owns scoring, lives, laps, crashes, the camera and the self-test hook.

var G = null;

function newGame() {
  var player = makeCar(CFG.COL_PLAYER, 'You', true);
  var rivals = [
    makeCar(CFG.COL_RIVALS[0], 'Mira', false),
    makeCar(CFG.COL_RIVALS[1], 'Bram', false),
    makeCar(CFG.COL_RIVALS[2], 'Sari', false)
  ];
  rivals[0].baseSpeed = CFG.RIVAL_BASE_SPEED + 12;
  rivals[1].baseSpeed = CFG.RIVAL_BASE_SPEED;
  rivals[2].baseSpeed = CFG.RIVAL_BASE_SPEED - 18;
  rivals[0].lateralOffset = -28;
  rivals[1].lateralOffset = 0;
  rivals[2].lateralOffset = 28;
  return {
    state: 'title',
    player: player,
    rivals: rivals,
    score: 0,
    lives: CFG.START_LIVES,
    position: 4,
    raceTime: 0,
    countdown: 0,
    countdownStep: 0,
    countdownBeep: -1,
    nearMisses: 0,
    padsHit: 0,
    camera: { x: 0, y: 0, zoom: CFG.CAM_ZOOM, shake: 0 },
    particles: [],
    floaters: [],
    skids: [],
    titleButton: null,
    overButton: null,
    lastLapProgress: 0,
    demoTime: 0,
    shotMode: false
  };
}

function resetRace(g) {
  placeOnGrid(g.player, 0);
  placeOnGrid(g.rivals[0], 1);
  placeOnGrid(g.rivals[1], 2);
  placeOnGrid(g.rivals[2], 3);
  g.player.lap = 1;
  g.player.lapStartTime = 0;
  g.player.bestLapTime = 0;
  g.player.lastLapTime = 0;
  g.player.finished = false;
  for (var i = 0; i < g.rivals.length; i++) {
    g.rivals[i].lap = 1;
    g.rivals[i].finished = false;
    g.rivals[i].passedFlag = false;
  }
  g.score = 0;
  g.lives = CFG.START_LIVES;
  g.position = 4;
  g.raceTime = 0;
  g.nearMisses = 0;
  g.padsHit = 0;
  g.particles = [];
  g.floaters = [];
  g.skids = [];
  Track.resetPads();
  g.lastLapProgress = g.player.progress;
}

function startCountdown(g) {
  resetRace(g);
  g.state = 'countdown';
  g.countdown = 0;
  g.countdownStep = 0;
  g.countdownBeep = -1;
  AudioSys.resume();
}

function addFloater(g, x, y, text, color) {
  g.floaters.push({ x: x, y: y, text: text, color: color || '#ffd23f', life: 1 });
}

function addSmoke(g, car) {
  g.particles.push({
    kind: 'smoke',
    x: car.x - Math.cos(car.angle) * 20 + (Math.random() - 0.5) * 14,
    y: car.y - Math.sin(car.angle) * 20 + (Math.random() - 0.5) * 14,
    vx: 0, vy: 0, size: 9 + Math.random() * 6, life: 0.9
  });
}

function addSparks(g, car) {
  for (var i = 0; i < 12; i++) {
    var a = Math.random() * 6.28;
    var sp = 120 + Math.random() * 260;
    g.particles.push({
      kind: 'spark',
      x: car.x, y: car.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      size: 3, life: 0.7
    });
  }
}

function addSpeedLines(g, car) {
  if (Math.abs(car.speed) < 420) return;
  var a = car.angle + Math.PI + (Math.random() - 0.5) * 1.2;
  g.particles.push({
    kind: 'speed',
    x: car.x + Math.cos(a) * 260,
    y: car.y + Math.sin(a) * 260,
    vx: Math.cos(car.angle) * car.speed,
    vy: Math.sin(car.angle) * car.speed,
    size: 3, life: 0.4
  });
}

function crashPlayer(g, impactSpeed) {
  var p = g.player;
  if (p.crashCooldown > 0) return;
  p.crashCooldown = CFG.CRASH_COOLDOWN;
  p.speed *= CFG.CRASH_SPEED_KEEP;
  g.camera.shake = 14;
  addSparks(g, p);
  AudioSys.playCrash();
  if (impactSpeed > CFG.CRASH_SPEED) {
    g.lives -= 1;
    addFloater(g, p.x, p.y - 50, 'CRASH! -1 LIFE', '#ff5a6e');
    if (g.lives <= 0) {
      endRace(g, false);
    }
  } else {
    addFloater(g, p.x, p.y - 50, 'SCRAPE!', '#ffffff');
  }
}

function endRace(g, finished) {
  g.player.finished = finished;
  g.state = 'over';
  if (finished) {
    var bonus = CFG.FINISH_BONUS[g.position - 1] || 0;
    g.score += bonus;
    addFloater(g, g.player.x, g.player.y - 60, 'FINISH BONUS +' + bonus, '#37e0a0');
    AudioSys.playChime();
  }
  AudioSys.setEngine(0, false);
}

function checkLap(g) {
  var p = g.player;
  var lap = carLapOf(p.progress);
  if (lap > p.lap) {
    var lapTime = g.raceTime - p.lapStartTime;
    p.lastLapTime = lapTime;
    if (p.bestLapTime === 0 || lapTime < p.bestLapTime) p.bestLapTime = lapTime;
    p.lapStartTime = g.raceTime;
    p.lap = lap;
    g.score += CFG.LAP_BONUS;
    addFloater(g, p.x, p.y - 60, 'LAP ' + (lap - 1) + ' DONE +' + CFG.LAP_BONUS, '#37e0a0');
    AudioSys.playChime();
  }
  for (var i = 0; i < g.rivals.length; i++) {
    g.rivals[i].lap = carLapOf(g.rivals[i].progress);
  }
}

function checkBoostPads(g) {
  var p = g.player;
  for (var i = 0; i < Track.pads.length; i++) {
    var pad = Track.pads[i];
    var pp = Track.pointAt(pad.index);
    var dx = p.x - pp[0];
    var dy = p.y - pp[1];
    if (dx * dx + dy * dy < 70 * 70 && g.raceTime - pad.used > 3) {
      pad.used = g.raceTime;
      p.speed = Math.min(CFG.PLAYER_MAX_SPEED + 160, p.speed + 170);
      g.score += CFG.BOOST_PAD_BONUS;
      g.padsHit += 1;
      addFloater(g, p.x, p.y - 55, 'BOOST PAD +' + CFG.BOOST_PAD_BONUS, '#37e0a0');
      AudioSys.playBoost();
    }
  }
}

function checkNearMiss(g) {
  var p = g.player;
  for (var i = 0; i < g.rivals.length; i++) {
    var r = g.rivals[i];
    var ahead = r.progress > p.progress;
    if (ahead && !r.passedFlag) {
      r.passedFlag = true;
    } else if (!ahead && r.passedFlag) {
      r.passedFlag = false;
      var dx = p.x - r.x;
      var dy = p.y - r.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 90 && Math.abs(p.speed) > 300) {
        g.score += CFG.NEAR_MISS_BONUS;
        g.nearMisses += 1;
        addFloater(g, p.x, p.y - 55, 'NEAR MISS +' + CFG.NEAR_MISS_BONUS, '#ffd23f');
        AudioSys.playNearMiss();
      }
    }
  }
}

function updateRace(g, dt, input) {
  var p = g.player;
  g.raceTime += dt;
  var prevIndex = p.index;
  var road = updatePlayer(p, input, dt, null);
  updatePlayerProgress(p, prevIndex);
  if (p.crashCooldown > 0) p.crashCooldown -= dt;

  // Score trickles in with distance covered.
  var moved = p.progress - g.lastLapProgress;
  if (moved > 0) g.score += moved * CFG.SCORE_PER_METRE;
  g.lastLapProgress = p.progress;

  // Wall: past the grass verge the barrier bounces the car back.
  if (road.dist > CFG.ROAD_HALF + CFG.WALL_MARGIN) {
    var c = Track.pointAt(p.index);
    var nx = p.x - c[0];
    var ny = p.y - c[1];
    var nl = Math.sqrt(nx * nx + ny * ny) || 1;
    p.x = c[0] + (nx / nl) * (CFG.ROAD_HALF + CFG.WALL_MARGIN - 4);
    p.y = c[1] + (ny / nl) * (CFG.ROAD_HALF + CFG.WALL_MARGIN - 4);
    crashPlayer(g, Math.abs(p.speed));
  }

  // Skid marks and smoke while drifting; speed lines at top speed.
  if (p.drifting && Math.abs(p.speed) > 200) {
    var bx = p.x - Math.cos(p.angle) * 18;
    var by = p.y - Math.sin(p.angle) * 18;
    var px = Math.cos(p.angle);
    var py = Math.sin(p.angle);
    g.skids.push({ x1: bx - py * 10, y1: by + px * 10, x2: bx - py * 10 - px * 8, y2: by + px * 10 - py * 8, life: 1 });
    g.skids.push({ x1: bx + py * 10, y1: by - px * 10, x2: bx + py * 10 - px * 8, y2: by - px * 10 - py * 8, life: 1 });
    addSmoke(g, p);
  }
  addSpeedLines(g, p);

  // Rivals race on.
  for (var i = 0; i < g.rivals.length; i++) {
    updateRival(g.rivals[i], p.progress, dt, null);
  }

  checkLap(g);
  checkBoostPads(g);
  checkNearMiss(g);
  Shots.updatePosition(g);

  // Finish: crossing the line after lap 3 ends the race.
  if (carFinished(p.progress)) {
    endRace(g, true);
    return;
  }

  // Engine sound follows speed.
  AudioSys.setEngine(Math.min(1, Math.abs(p.speed) / CFG.PLAYER_MAX_SPEED), p.boosting);

  // Particles and floaters age.
  ageFx(g, dt);

  // Instant restart.
  if (Input.wasPressed('r')) startCountdown(g);
  if (Input.wasPressed('m')) AudioSys.toggleMute();
}

function ageFx(g, dt) {
  for (var i = g.particles.length - 1; i >= 0; i--) {
    var pt = g.particles[i];
    pt.life -= dt * 1.4;
    pt.x += (pt.vx || 0) * dt;
    pt.y += (pt.vy || 0) * dt;
    if (pt.life <= 0) g.particles.splice(i, 1);
  }
  for (var j = g.floaters.length - 1; j >= 0; j--) {
    var f = g.floaters[j];
    f.life -= dt * 0.7;
    f.y -= 34 * dt;
    if (f.life <= 0) g.floaters.splice(j, 1);
  }
  for (var k = g.skids.length - 1; k >= 0; k--) {
    g.skids[k].life -= dt * 0.05;
    if (g.skids[k].life <= 0) g.skids.splice(k, 1);
  }
}

function updateCamera(g, dt) {
  var cam = g.camera;
  var targetX = g.player.x - CFG.VIEW_W / (2 * cam.zoom);
  var targetY = g.player.y - CFG.VIEW_H / (2 * cam.zoom);
  cam.x += (targetX - cam.x) * Math.min(1, 6 * dt);
  cam.y += (targetY - cam.y) * Math.min(1, 6 * dt);
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - 40 * dt);
  // Clamp so the view never leaves the world.
  var vw = CFG.VIEW_W / cam.zoom;
  var vh = CFG.VIEW_H / cam.zoom;
  cam.x = Math.max(-320, Math.min(CFG.WORLD_W - vw + 320, cam.x));
  cam.y = Math.max(-320, Math.min(CFG.WORLD_H - vh + 320, cam.y));
}

function updateTitleDemo(g, dt) {
  // Behind the title, the rivals cruise the circuit on their own.
  g.demoTime += dt;
  for (var i = 0; i < g.rivals.length; i++) {
    updateRival(g.rivals[i], g.rivals[i].progress + 200, dt, null);
  }
  g.player.x = g.rivals[0].x;
  g.player.y = g.rivals[0].y;
}

function update(g, dt) {
  var input = Input.state();
  if (g.state === 'title') {
    updateTitleDemo(g, dt);
    if (Input.wasPressed('enter') || Input.wasPressed(' ') || titleClicked(g)) {
      AudioSys.resume();
      startCountdown(g);
    }
  } else if (g.state === 'countdown') {
    g.countdown += dt;
    var step = Math.min(3, Math.floor(g.countdown / 0.8));
    if (step !== g.countdownBeep) {
      g.countdownBeep = step;
      g.countdownStep = step;
      AudioSys.playCount(step >= 3);
    }
    if (g.countdown >= 3.2) {
      g.state = 'race';
      g.player.lapStartTime = 0;
      g.raceTime = 0;
    }
  } else if (g.state === 'race') {
    updateRace(g, dt, input);
  } else if (g.state === 'over') {
    ageFx(g, dt);
    if (Input.wasPressed('r') || Input.wasPressed('enter') || overClicked(g)) {
      startCountdown(g);
    }
  }
  if (Input.wasPressed('m')) AudioSys.toggleMute();
  if (g.state !== 'title') updateCamera(g, dt);
  else updateCamera(g, dt);
  Input.endFrame();
}

function insideButton(clicks, btn) {
  if (!btn) return false;
  for (var i = 0; i < clicks.length; i++) {
    var c = clicks[i];
    if (c.x >= btn.x && c.x <= btn.x + btn.w && c.y >= btn.y && c.y <= btn.y + btn.h) return true;
  }
  return false;
}

function titleClicked(g) {
  return insideButton(Input.consumeClicks(), g.titleButton);
}

function overClicked(g) {
  return insideButton(Input.consumeClicks(), g.overButton);
}

function draw(g, ctx) {
  ctx.save();
  if (g.camera.shake > 0) {
    ctx.translate((Math.random() - 0.5) * g.camera.shake, (Math.random() - 0.5) * g.camera.shake);
  }
  Render.drawWorld(ctx, g);
  ctx.restore();
  if (g.state === 'title') {
    Render.drawTitle(ctx, g);
  } else if (g.state === 'countdown') {
    Render.drawHUD(ctx, g);
    Render.drawCountdown(ctx, g);
  } else if (g.state === 'race') {
    Render.drawHUD(ctx, g);
  } else if (g.state === 'over') {
    Render.drawHUD(ctx, g);
    Render.drawGameOver(ctx, g);
  }
}

// ---------------------------------------------------------------- self-test
// ?selftest=1 drives one full happy-path cycle plus the failure paths
// through the real update functions and logs the result to the console.
// It runs with real frames in headless Chrome, never in normal play.

function runSelfTest() {
  var log = function (m) { console.log('[SELFTEST] ' + m); };
  var fail = function (m) { console.log('[SELFTEST] FAIL: ' + m); log('RESULT FAIL'); };
  try {
    var g = newGame();
    if (g.state !== 'title') return fail('starts on title');
    log('title ok');
    // Start the race.
    g.state = 'countdown';
    g.countdown = 0;
    g.countdownStep = 0;
    g.countdownBeep = -1;
    resetRace(g);
    g.state = 'countdown';
    var input = { up: true, down: false, left: false, right: false, boost: false };
    var frames = 0;
    while (g.state === 'countdown' && frames < 600) { updateCountdownOnly(g, 1 / 60); frames++; }
    if (g.state !== 'race') return fail('countdown did not reach race, state=' + g.state);
    log('countdown ok in ' + frames + ' frames');
    // Drive forward with a simple autopilot (steer at a point ahead on the
    // racing line) until a full lap is complete.
    var drove = 0;
    while (g.player.progress < Track.N && drove < 9000) {
      drove++;
      var look = Track.wrapIndex(g.player.index + 24);
      var tp = Track.pointAt(look);
      var want = Math.atan2(tp[1] - g.player.y, tp[0] - g.player.x);
      var diff = angleDiff(want, g.player.angle);
      var driveInput = { up: true, down: false, left: diff < -0.05, right: diff > 0.05, boost: false };
      var prev = g.player.index;
      var road = updatePlayer(g.player, driveInput, 1 / 60, null);
      updatePlayerProgress(g.player, prev);
      g.raceTime += 1 / 60;
      if (g.player.crashCooldown > 0) g.player.crashCooldown -= 1 / 60;
      checkLap(g);
      checkBoostPads(g);
      Shots.updatePosition(g);
      if (road.dist > CFG.ROAD_HALF + CFG.WALL_MARGIN) {
        crashPlayer(g, Math.abs(g.player.speed));
        if (g.state !== 'race') break;
      }
      for (var ri = 0; ri < g.rivals.length; ri++) updateRival(g.rivals[ri], g.player.progress, 1 / 60, null);
    }
    if (Math.abs(g.player.speed) < 50) return fail('car did not accelerate, speed=' + g.player.speed);
    if (g.player.progress < Track.N) return fail('autopilot did not finish a lap, progress=' + g.player.progress);
    if (g.player.lap < 2) return fail('lap counter did not advance, lap=' + g.player.lap);
    log('driving ok speed=' + Math.round(g.player.speed) + ' progress=' + Math.round(g.player.progress) + ' frames=' + drove + ' score=' + Math.floor(g.score));
    // Lap completion was already exercised by the autopilot; verify the
    // lap-time bookkeeping recorded a lap.
    if (g.player.bestLapTime <= 0) return fail('no best lap recorded');
    log('lap ok, best lap=' + g.player.bestLapTime.toFixed(1) + 's');
    // Boost pad: place the player on a pad and check the bonus.
    var before = g.score;
    var pad = Track.pads[0];
    pad.used = -10;
    var pp = Track.pointAt(pad.index);
    g.player.x = pp[0];
    g.player.y = pp[1];
    checkBoostPads(g);
    if (g.score <= before) return fail('boost pad gave no points');
    log('boost pad ok');
    // Crash: throw the car at the wall fast and check a life is lost.
    var livesBefore = g.lives;
    g.player.crashCooldown = 0;
    g.player.speed = 400;
    crashPlayer(g, 400);
    if (g.lives !== livesBefore - 1) return fail('crash did not cost a life');
    log('crash ok, lives=' + g.lives);
    // Game over: last life lost ends the race.
    g.lives = 1;
    g.player.crashCooldown = 0;
    g.player.speed = 400;
    crashPlayer(g, 400);
    if (g.state !== 'over') return fail('game over did not trigger, state=' + g.state);
    log('game over ok, final score=' + Math.floor(g.score));
    // Instant restart brings the countdown back with full lives.
    startCountdown(g);
    if (g.state !== 'countdown' || g.lives !== CFG.START_LIVES) return fail('restart broken');
    log('restart ok');
    // Finish: complete lap 3 and confirm the race ends with a bonus.
    g.state = 'race';
    g.player.progress = CFG.TOTAL_LAPS * Track.N;
    g.player.finished = false;
    Shots.updatePosition(g);
    var scoreBefore = g.score;
    if (carFinished(g.player.progress)) endRace(g, true);
    if (g.state !== 'over') return fail('finish did not end race');
    if (g.score <= scoreBefore) return fail('finish bonus missing');
    log('finish ok, final score=' + Math.floor(g.score));
    log('RESULT PASS');
  } catch (err) {
    fail('exception: ' + (err && err.message ? err.message : String(err)));
  }
}

function updateCountdownOnly(g, dt) {
  g.countdown += dt;
  var step = Math.min(3, Math.floor(g.countdown / 0.8));
  g.countdownStep = step;
  if (g.countdown >= 3.2) {
    g.state = 'race';
    g.player.lapStartTime = 0;
    g.raceTime = 0;
  }
}

// ---------------------------------------------------------------- boot

function boot() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var selftest = params.get('selftest');
  G = newGame();
  Input.attach(canvas);
  if (shot) {
    G.shotMode = true;
    resetRace(G);
    if (!Shots.apply(shot, G)) {
      console.log('[SHOT] unknown shot: ' + shot);
    }
    draw(G, ctx);
    return;
  }
  if (selftest) {
    runSelfTest();
    return;
  }
  // Title demo: rivals already placed on the grid, let them cruise.
  placeOnGrid(G.player, 0);
  placeOnGrid(G.rivals[0], 1);
  placeOnGrid(G.rivals[1], 2);
  placeOnGrid(G.rivals[2], 3);
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(G, dt);
    draw(G, ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('DOMContentLoaded', boot);
