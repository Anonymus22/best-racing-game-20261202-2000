// Coral Coast Grand Prix - render.js
// Everything drawn on screen: the coastal circuit, the cars with distinct
// silhouettes, speed lines, skid marks, smoke and sparks, the HUD with the
// score at the top, and the title, countdown and game-over screens.

var Render = (function () {
  var W = CFG.VIEW_W;
  var H = CFG.VIEW_H;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground(ctx, cam) {
    // Sand base, turquoise sea framing the coast, grass infield.
    ctx.fillStyle = CFG.COL_SAND;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.fillStyle = CFG.COL_SEA;
    ctx.fillRect(-400, -400, CFG.WORLD_W + 800, 260);
    ctx.fillStyle = CFG.COL_SEA_DEEP;
    ctx.fillRect(-400, -400, CFG.WORLD_W + 800, 60);
    ctx.fillStyle = CFG.COL_SAND;
    ctx.fillRect(0, 0, CFG.WORLD_W, CFG.WORLD_H);
    // Grass infield: the loop of the centreline filled in.
    ctx.beginPath();
    var pts = Track.points;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = CFG.COL_GRASS;
    ctx.fill();
    // Sea shimmer lines along the top coast.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (var s = 0; s < 5; s++) {
      ctx.beginPath();
      var y = 30 + s * 44;
      for (var x = 0; x <= CFG.WORLD_W; x += 90) {
        ctx.lineTo(x, y + Math.sin(x / 160 + s) * 8);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTrack(ctx, cam) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    var pts = Track.points;
    var n = pts.length;
    function pathThrough(scale) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i <= n; i++) {
        var p = pts[i % n];
        var q = pts[(i + 1) % n];
        var mx = (p[0] + q[0]) / 2;
        var my = (p[1] + q[1]) / 2;
        ctx.quadraticCurveTo(p[0], p[1], mx, my);
      }
      ctx.closePath();
    }
    // Red/white curbs on the outer edge, then asphalt, then centre dashes.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = CFG.COL_CURB_RED;
    ctx.lineWidth = CFG.ROAD_HALF * 2 + 22;
    pathThrough();
    ctx.stroke();
    ctx.strokeStyle = CFG.COL_ASPHALT;
    ctx.lineWidth = CFG.ROAD_HALF * 2;
    pathThrough();
    ctx.stroke();
    ctx.strokeStyle = CFG.COL_ASPHALT_EDGE;
    ctx.lineWidth = CFG.ROAD_HALF * 2 + 4;
    ctx.globalAlpha = 0.35;
    pathThrough();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = CFG.COL_ASPHALT;
    ctx.lineWidth = CFG.ROAD_HALF * 2 - 4;
    pathThrough();
    ctx.stroke();
    // Centre dashed line.
    ctx.strokeStyle = CFG.COL_LINE;
    ctx.lineWidth = 5;
    ctx.setLineDash([34, 30]);
    pathThrough();
    ctx.stroke();
    ctx.setLineDash([]);
    // Edge lines.
    ctx.strokeStyle = 'rgba(245,242,232,0.8)';
    ctx.lineWidth = 4;
    drawOffsetLine(ctx, CFG.ROAD_HALF - 8);
    drawOffsetLine(ctx, -(CFG.ROAD_HALF - 8));
    // Boost pads: chevrons across the road.
    for (var b = 0; b < Track.pads.length; b++) {
      var pad = Track.pads[b];
      var p = Track.pointAt(pad.index);
      var t = Track.tangentAt(pad.index);
      var ang = Math.atan2(t[1], t[0]);
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.rotate(ang);
      ctx.fillStyle = '#37e0a0';
      ctx.globalAlpha = 0.9;
      for (var c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.moveTo(c * 26 - 12, -CFG.ROAD_HALF + 14);
        ctx.lineTo(c * 26 + 12, -CFG.ROAD_HALF + 14);
        ctx.lineTo(c * 26, -CFG.ROAD_HALF + 44);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOOST', 0, 6);
      ctx.restore();
    }
    // Checkered start/finish line.
    drawStartLine(ctx);
    ctx.restore();
  }

  function drawOffsetLine(ctx, off) {
    var pts = Track.points;
    var n = pts.length;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var idx = i % n;
      var p = pts[idx];
      var t = Track.tangents[idx];
      var x = p[0] + (-t[1]) * off;
      var y = p[1] + t[0] * off;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawStartLine(ctx) {
    var p = Track.pointAt(0);
    var t = Track.tangentAt(0);
    var ang = Math.atan2(t[1], t[0]);
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(ang);
    var cell = 16;
    for (var r = -2; r < 2; r++) {
      for (var c = 0; c < 9; c++) {
        ctx.fillStyle = ((r + c) % 2 === 0) ? '#111111' : '#ffffff';
        ctx.fillRect(r * cell, -CFG.ROAD_HALF + c * cell, cell, cell);
      }
    }
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START / FINISH', 0, -CFG.ROAD_HALF - 14);
    ctx.restore();
  }

  function drawScenery(ctx, cam) {
    var items = Track.getScenery();
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.kind === 'palm') drawPalm(ctx, it.x, it.y, it.s, it.ph);
      else drawBush(ctx, it.x, it.y, it.s);
    }
    ctx.restore();
  }

  function drawPalm(ctx, x, y, s, ph) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = '#8a6b46';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -22, 14, -34);
    ctx.stroke();
    ctx.fillStyle = '#2fae5f';
    for (var i = 0; i < 6; i++) {
      var a = ph + i * 1.05;
      ctx.beginPath();
      ctx.moveTo(14, -34);
      ctx.quadraticCurveTo(14 + Math.cos(a) * 26, -34 + Math.sin(a) * 16 - 8, 14 + Math.cos(a) * 40, -34 + Math.sin(a) * 22 + 6);
      ctx.quadraticCurveTo(14 + Math.cos(a) * 22, -34 + Math.sin(a) * 12 + 2, 14, -34);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(10, -30, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -28, 4, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  function drawBush(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath(); ctx.arc(-10, 0, 14, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -4, 16, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 6, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff7a9e';
    ctx.beginPath(); ctx.arc(-6, -8, 3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 0, 3, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  function drawSkids(ctx, cam, skids) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.strokeStyle = 'rgba(20,20,24,0.5)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (var i = 0; i < skids.length; i++) {
      var s = skids[i];
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawCar(ctx, cam, car, isPlayer) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    var L = 46, Wd = 26;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, -L / 2 + 3, -Wd / 2 + 4, L, Wd, 8);
    ctx.fill();
    // Body with a distinct silhouette per car.
    ctx.fillStyle = car.color;
    roundRect(ctx, -L / 2, -Wd / 2, L, Wd, 9);
    ctx.fill();
    if (isPlayer) {
      // Rear spoiler + centre stripe mark the player car.
      ctx.fillStyle = '#22222a';
      ctx.fillRect(-L / 2 - 3, -Wd / 2 - 2, 6, Wd + 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -4, L - 8, 8);
    } else if (car.name === 'Mira') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(2, 0, 7, 0, 6.29); ctx.fill();
    } else if (car.name === 'Bram') {
      ctx.fillStyle = '#22222a';
      ctx.fillRect(-4, -Wd / 2, 10, 5);
      ctx.fillRect(-4, Wd / 2 - 5, 10, 5);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -3, 14, 6);
    }
    // Windshield and nose.
    ctx.fillStyle = '#bfe8ef';
    roundRect(ctx, 2, -Wd / 2 + 5, 12, Wd - 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(L / 2 - 2, -6); ctx.lineTo(L / 2 + 8, 0); ctx.lineTo(L / 2 - 2, 6);
    ctx.closePath(); ctx.fill();
    // Wheels.
    ctx.fillStyle = '#16161c';
    ctx.fillRect(-L / 2 + 4, -Wd / 2 - 3, 10, 5);
    ctx.fillRect(-L / 2 + 4, Wd / 2 - 2, 10, 5);
    ctx.fillRect(L / 2 - 14, -Wd / 2 - 3, 10, 5);
    ctx.fillRect(L / 2 - 14, Wd / 2 - 2, 10, 5);
    // Name tag above rivals.
    if (!isPlayer) {
      ctx.rotate(-car.angle);
      ctx.fillStyle = 'rgba(12,20,28,0.75)';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      var label = car.name;
      var wdt = ctx.measureText(label).width + 12;
      roundRect(ctx, -wdt / 2, -34, wdt, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, -21);
    }
    ctx.restore();
  }

  function drawParticles(ctx, cam, particles) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (p.kind === 'smoke') {
        ctx.fillStyle = CFG.COL_SMOKE;
        ctx.globalAlpha = Math.max(0, p.life) * 0.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, 6.29); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = CFG.COL_SPARK;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 6.29); ctx.fill();
      } else if (p.kind === 'speed') {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFloaters(ctx, cam, floaters) {
    ctx.save();
    ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    for (var i = 0; i < floaters.length; i++) {
      var f = floaters[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawHeart(ctx, x, y, s, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -7, -12, 0, -5);
    ctx.bezierCurveTo(7, -12, 11, -4, 0, 6);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function formatTime(t) {
    if (!t || t <= 0) return '--:--.-';
    var m = Math.floor(t / 60);
    var s = t - m * 60;
    var whole = Math.floor(s);
    var tenth = Math.floor((s - whole) * 10);
    return (m < 10 ? '0' : '') + m + ':' + (whole < 10 ? '0' : '') + whole + '.' + tenth;
  }

  function positionText(pos) {
    return pos === 1 ? '1st' : pos === 2 ? '2nd' : pos === 3 ? '3rd' : '4th';
  }

  function drawHUD(ctx, g) {
    var player = g.player;
    ctx.fillStyle = CFG.COL_HUD_BG;
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 64, W, 2);
    // Lives, top-left corner.
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 18, 26);
    for (var i = 0; i < CFG.START_LIVES; i++) {
      drawHeart(ctx, 34 + i * 30, 44, 1.15, i < g.lives);
    }
    // Score, big at the top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COL_HUD_ACCENT;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SCORE', W / 2, 22);
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(Math.floor(g.score)), W / 2, 54);
    // Lap and position, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('LAP ' + player.lap + '/' + CFG.TOTAL_LAPS, W - 18, 30);
    ctx.fillStyle = positionText(g.position) === '1st' ? CFG.COL_HUD_ACCENT : CFG.COL_HUD_TEXT;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('POS ' + positionText(g.position), W - 18, 56);
    // Speed, bottom-right, big and readable. The box is tall enough that
    // the boost hint sits above the big number without touching it.
    var kmh = Math.round(Math.abs(player.speed) * 0.62);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(12,20,28,0.72)';
    roundRect(ctx, W - 218, H - 118, 200, 100, 10);
    ctx.fill();
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText(player.boosting ? 'BOOST!' : 'SPACE = BOOST', W - 28, H - 96);
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(String(kmh), W - 78, H - 48);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = CFG.COL_HUD_ACCENT;
    ctx.fillText('km/h', W - 28, H - 48);
    // Timer and best lap, bottom-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(12,20,28,0.72)';
    roundRect(ctx, 18, H - 92, 250, 74, 10);
    ctx.fill();
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('TIME ' + formatTime(g.raceTime), 34, H - 52);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText('BEST LAP ' + formatTime(player.bestLapTime), 34, H - 28);
    // Boost meter, bottom-centre.
    var bw = 260;
    ctx.fillStyle = 'rgba(12,20,28,0.72)';
    roundRect(ctx, W / 2 - bw / 2, H - 46, bw, 28, 8);
    ctx.fill();
    ctx.fillStyle = player.boost > CFG.BOOST_MIN_USE ? '#37e0a0' : '#e84c3d';
    roundRect(ctx, W / 2 - bw / 2 + 4, H - 42, (bw - 8) * (player.boost / 100), 20, 6);
    ctx.fill();
    ctx.fillStyle = CFG.COL_HUD_TEXT;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOOST', W / 2, H - 26);
    // Final lap banner.
    if (g.state === 'race' && player.lap === CFG.TOTAL_LAPS && !player.finished) {
      ctx.fillStyle = CFG.COL_HUD_ACCENT;
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('FINAL LAP!', W / 2, 108);
    }
    // Mute hint, above the speed box.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(AudioSys.isMuted() ? 'MUTED (M)' : 'M = MUTE', W - 18, H - 130);
  }

  function drawCountdown(ctx, g) {
    var step = g.countdownStep; // 0,1,2 show 3,2,1 - step 3 shows GO!
    // Lights: three circles that fill red one by one, then green on GO.
    var cy = 210;
    for (var i = 0; i < 3; i++) {
      var lit = step >= i;
      ctx.beginPath();
      ctx.arc(W / 2 - 70 + i * 70, cy, 30, 0, 6.29);
      ctx.fillStyle = step >= 3 ? '#37e0a0' : (lit ? '#ff3b30' : 'rgba(255,255,255,0.25)');
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = step >= 3 ? '#37e0a0' : '#ffffff';
    ctx.font = 'bold 92px sans-serif';
    ctx.fillText(step >= 3 ? 'GO!' : String(3 - step), W / 2, 360);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Hold UP to accelerate - brake early for the hairpin!', W / 2, 410);
  }

  function drawTitle(ctx, g) {
    ctx.fillStyle = 'rgba(8, 30, 34, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('CORAL COAST', W / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('GRAND PRIX', W / 2, 258);
    ctx.fillStyle = '#bfe8ef';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Finish 3 laps before your 3 lives run out.', W / 2, 310);
    ctx.fillText('Boost pads and near-miss overtakes earn bonus points.', W / 2, 342);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('UP / W accelerate    DOWN / S brake    LEFT / RIGHT steer', W / 2, 408);
    ctx.fillText('SPACE boost    R instant restart    M mute    Click buttons too', W / 2, 438);
    // Start button.
    ctx.fillStyle = '#ff5a4e';
    roundRect(ctx, W / 2 - 150, 480, 300, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('START RACE', W / 2, 522);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#dfe9e8';
    ctx.fillText('or press ENTER', W / 2, 580);
    g.titleButton = { x: W / 2 - 150, y: 480, w: 300, h: 64 };
  }

  function gradeFor(score) {
    if (score >= 9000) return 'S';
    if (score >= 6500) return 'A';
    if (score >= 4000) return 'B';
    return 'C';
  }

  function drawGameOver(ctx, g) {
    ctx.fillStyle = 'rgba(8, 18, 24, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    var won = g.player.finished;
    ctx.fillStyle = won ? '#37e0a0' : '#ff5a6e';
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText(won ? 'RACE COMPLETE!' : 'GAME OVER', W / 2, 150);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 205);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText(String(Math.floor(g.score)), W / 2, 295);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('GRADE ' + gradeFor(g.score), W / 2, 350);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Laps ' + Math.min(CFG.TOTAL_LAPS, g.player.lap) + '/' + CFG.TOTAL_LAPS +
      '    Best lap ' + formatTime(g.player.bestLapTime) +
      '    Position ' + positionText(g.position), W / 2, 410);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText('Near misses ' + g.nearMisses + '    Boost pads ' + g.padsHit +
      '    Time ' + formatTime(g.raceTime), W / 2, 448);
    ctx.fillStyle = '#ff5a4e';
    roundRect(ctx, W / 2 - 170, 490, 340, 60, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('RACE AGAIN', W / 2, 529);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#dfe9e8';
    ctx.fillText('or press R for an instant restart', W / 2, 590);
    g.overButton = { x: W / 2 - 170, y: 490, w: 340, h: 60 };
  }

  function drawWorld(ctx, g) {
    var cam = g.camera;
    drawBackground(ctx, cam);
    drawTrack(ctx, cam);
    drawScenery(ctx, cam);
    drawSkids(ctx, cam, g.skids);
    var cars = [g.player].concat(g.rivals);
    for (var i = 0; i < cars.length; i++) {
      drawCar(ctx, cam, cars[i], cars[i].isPlayer);
    }
    drawParticles(ctx, cam, g.particles);
    drawFloaters(ctx, cam, g.floaters);
  }

  return {
    drawWorld: drawWorld,
    drawHUD: drawHUD,
    drawCountdown: drawCountdown,
    drawTitle: drawTitle,
    drawGameOver: drawGameOver,
    formatTime: formatTime,
    positionText: positionText
  };
})();
