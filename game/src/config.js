// Coral Coast Grand Prix - config.js
// Every tuning number for the game lives here, so balance changes never
// hunt through the logic files.

var CFG = {
  // World and track
  WORLD_W: 2600,
  WORLD_H: 1700,
  ROAD_HALF: 72,
  TRACK_SAMPLES: 800,
  TOTAL_LAPS: 3,
  START_LIVES: 3,

  // The closed-loop centreline. A coastal circuit: a long bottom straight
  // with boost pads, a right sweeper, a tight top-right hairpin, an
  // S-curve across the top, and a twisty left side back to the start.
  TRACK_POINTS: [
    [500, 1350], [1400, 1450], [2200, 1400], [2380, 1050],
    [2300, 650], [2100, 380], [1750, 300], [1500, 480],
    [1250, 320], [900, 300], [600, 500], [420, 850], [380, 1150]
  ],

  // Player car physics (speed in world units per second)
  PLAYER_ACCEL: 420,
  PLAYER_BRAKE: 700,
  PLAYER_MAX_SPEED: 480,
  PLAYER_REVERSE_MAX: 140,
  PLAYER_DRAG: 0.55,
  GRASS_DRAG: 2.4,
  GRASS_MAX_SPEED: 190,
  STEER_RATE: 2.6,
  DRIFT_STEER: 3.4,
  DRIFT_MIN_SPEED: 300,
  BOOST_POWER: 520,
  BOOST_DRAIN: 55,
  BOOST_REGEN: 9,
  BOOST_MIN_USE: 25,

  // Crashes and lives
  WALL_MARGIN: 58,
  CRASH_SPEED: 240,
  CRASH_COOLDOWN: 1.2,
  CRASH_SPEED_KEEP: 0.25,

  // Scoring
  SCORE_PER_METRE: 0.12,
  NEAR_MISS_BONUS: 250,
  BOOST_PAD_BONUS: 100,
  LAP_BONUS: 1000,
  FINISH_BONUS: [2000, 1200, 600, 200],

  // Rival AI
  RIVAL_BASE_SPEED: 405,
  RIVAL_SPEED_SPREAD: 34,
  RIVAL_RUBBER_BAND: 60,
  RIVAL_LOOKAHEAD: 26,

  // Camera and view
  VIEW_W: 1280,
  VIEW_H: 720,
  CAM_ZOOM: 1.0,
  COVER_ZOOM: 0.82,

  // Colours: coral coast palette - sand, turquoise sea, coral cars
  COL_SAND: '#eed9a4',
  COL_SEA: '#2fb3a8',
  COL_SEA_DEEP: '#1e8f96',
  COL_GRASS: '#8fce6e',
  COL_GRASS_DARK: '#79bd5c',
  COL_ASPHALT: '#4a4a52',
  COL_ASPHALT_EDGE: '#33333a',
  COL_CURB_RED: '#e84c3d',
  COL_CURB_WHITE: '#f5f2e8',
  COL_LINE: '#f5f2e8',
  COL_HUD_BG: 'rgba(12, 20, 28, 0.72)',
  COL_HUD_TEXT: '#ffffff',
  COL_HUD_ACCENT: '#ffd23f',
  COL_PLAYER: '#ff5a4e',
  COL_RIVALS: ['#19b8d8', '#ffc93c', '#9b6dd6'],
  COL_SMOKE: 'rgba(220, 220, 220, 0.55)',
  COL_SPARK: '#ffd23f'
};
