// Coral Coast Grand Prix - cars.js
// Car physics: the player car (accelerate, brake, steer, drift, boost) and
// the three AI rivals that follow the racing line with rubber-banding.

function makeCar(color, name, isPlayer) {
  return {
    color: color,
    name: name,
    isPlayer: !!isPlayer,
    x: 0, y: 0, angle: 0,
    speed: 0,
    velX: 0, velY: 0,
    index: 0,
    progress: 0,
    lap: 1,
    lapStartTime: 0,
    lastLapTime: 0,
    bestLapTime: 0,
    drifting: false,
    driftTime: 0,
    boost: 100,
    boosting: false,
    crashCooldown: 0,
    finished: false,
    finishTime: 0,
    passedFlag: false,
    targetSpeed: 0
  };
}

function placeOnGrid(car, gridSlot) {
  // Grid slots sit just behind the start line, staggered two by two.
  var idx = Track.N - 46 + Math.floor(gridSlot / 2) * -22;
  var p = Track.pointAt(idx);
  var t = Track.tangentAt(idx);
  var side = (gridSlot % 2 === 0) ? -34 : 34;
  car.x = p[0] + (-t[1]) * side;
  car.y = p[1] + t[0] * side;
  car.angle = Math.atan2(t[1], t[0]);
  car.index = Track.wrapIndex(idx);
  car.progress = idx - Track.N;
  car.speed = 0;
  car.velX = 0;
  car.velY = 0;
  car.drifting = false;
  car.boost = 100;
  car.finished = false;
}

function angleDiff(a, b) {
  var d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function updatePlayer(car, input, dt, events) {
  var near = Track.nearestIndex(car.x, car.y, car.index);
  car.index = near.index;
  var onRoad = near.dist <= CFG.ROAD_HALF;
  var maxSpeed = onRoad ? CFG.PLAYER_MAX_SPEED : CFG.GRASS_MAX_SPEED;

  var accel = 0;
  if (input.up) accel += CFG.PLAYER_ACCEL;
  if (input.down) accel -= CFG.PLAYER_BRAKE;
  car.speed += accel * dt;

  // Drag always pulls speed toward zero; grass drags much harder.
  var drag = onRoad ? CFG.PLAYER_DRAG : CFG.GRASS_DRAG;
  car.speed -= car.speed * drag * dt;
  if (car.speed > maxSpeed) car.speed = Math.max(maxSpeed, car.speed - 900 * dt);
  if (car.speed < -CFG.PLAYER_REVERSE_MAX) car.speed = -CFG.PLAYER_REVERSE_MAX;
  if (!input.up && !input.down && Math.abs(car.speed) < 8) car.speed = 0;

  // Steering scales with speed; hard steering at speed starts a drift.
  var steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  var speedFactor = Math.min(1, Math.abs(car.speed) / 220);
  var wantDrift = Math.abs(steerInput) > 0 && Math.abs(car.speed) > CFG.DRIFT_MIN_SPEED && input.up;
  car.drifting = wantDrift;
  var steerRate = wantDrift ? CFG.DRIFT_STEER : CFG.STEER_RATE;
  car.angle += steerInput * steerRate * speedFactor * dt * (car.speed >= 0 ? 1 : -1);
  if (car.drifting) car.driftTime += dt; else car.driftTime = 0;

  // Boost: Space spends boost energy for a burst of speed.
  car.boosting = false;
  if (input.boost && car.boost > CFG.BOOST_MIN_USE && car.speed > 60) {
    car.speed += CFG.BOOST_POWER * dt;
    car.boost -= CFG.BOOST_DRAIN * dt;
    car.boosting = true;
    if (car.boost < 0) car.boost = 0;
  } else {
    car.boost = Math.min(100, car.boost + CFG.BOOST_REGEN * dt);
  }

  // Velocity follows heading, with a sideways slide while drifting.
  var grip = car.drifting ? 0.86 : 0.97;
  var targetVX = Math.cos(car.angle) * car.speed;
  var targetVY = Math.sin(car.angle) * car.speed;
  car.velX += (targetVX - car.velX) * grip;
  car.velY += (targetVY - car.velY) * grip;
  car.x += car.velX * dt;
  car.y += car.velY * dt;

  // Track progress is advanced in updatePlayerProgress (main.js), using
  // the index before and after this move; here we only report the road.
  var after = Track.nearestIndex(car.x, car.y, car.index);
  car.index = after.index;
  return { dist: after.dist, onRoad: onRoad };
}

function updatePlayerProgress(car, prevIndex) {
  var d = car.index - prevIndex;
  if (d > Track.N / 2) d -= Track.N;
  if (d < -Track.N / 2) d += Track.N;
  if (d > 0 && d < 40) car.progress += d;
  else if (d < 0 && d > -12) car.progress += d;
}

function updateRival(car, playerProgress, dt, events) {
  // Follow the racing line a little ahead, slowing for tight corners.
  var look = Track.wrapIndex(car.index + CFG.RIVAL_LOOKAHEAD);
  var target = Track.pointAt(look);
  var lat = car.lateralOffset || 0;
  var t = Track.tangentAt(look);
  var tx = target[0] + (-t[1]) * lat;
  var ty = target[1] + t[0] * lat;
  var wantAngle = Math.atan2(ty - car.y, tx - car.x);
  var diff = angleDiff(wantAngle, car.angle);
  var curve = Math.abs(Track.curvatureAt(look));
  var cornerSlow = Math.max(0.55, 1 - curve * 2.2);

  // Rubber-band: rivals stay close for a whole race.
  var gap = playerProgress - car.progress;
  var band = 1 + Math.max(-0.12, Math.min(0.14, gap / 4000)) * CFG.RIVAL_RUBBER_BAND / 60;
  car.targetSpeed = car.baseSpeed * cornerSlow * band;

  car.speed += (car.targetSpeed - car.speed) * Math.min(1, 1.6 * dt);
  var steer = Math.max(-1, Math.min(1, diff * 2.2));
  car.angle += steer * 2.4 * dt * Math.min(1, Math.abs(car.speed) / 200 + 0.2);
  car.velX = Math.cos(car.angle) * car.speed;
  car.velY = Math.sin(car.angle) * car.speed;
  car.x += car.velX * dt;
  car.y += car.velY * dt;

  var after = Track.nearestIndex(car.x, car.y, car.index);
  var d = after.index - car.index;
  if (d > Track.N / 2) d -= Track.N;
  if (d < -Track.N / 2) d += Track.N;
  if (d > 0 && d < 40) car.progress += d;
  car.index = after.index;
  // Keep rivals on the road: nudge them back toward the centreline.
  var dist = after.dist;
  if (dist > CFG.ROAD_HALF - 6) {
    var p = Track.pointAt(car.index);
    car.x += (p[0] - car.x) * 0.12;
    car.y += (p[1] - car.y) * 0.12;
  }
}

function carLapOf(progress) {
  if (progress < 0) return 1;
  return Math.min(CFG.TOTAL_LAPS, Math.floor(progress / Track.N) + 1);
}

function carFinished(progress) {
  return progress >= CFG.TOTAL_LAPS * Track.N;
}
