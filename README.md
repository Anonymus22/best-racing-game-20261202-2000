[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Anonymus22/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Anonymus22/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

# Coral Coast Grand Prix

An original top-down circuit racing game for the make.fun "Make the best
racing game" bounty. Race three laps around a coral-coast circuit - a long
straight with boost pads, a right sweeper, a tight hairpin and an S-curve -
against three rivals (Mira, Bram and Sari) who stay close for the whole race.

## The rule

Finish 3 laps before your 3 lives run out. Hitting the barrier hard costs a
life and your speed. Boost pads and near-miss overtakes earn bonus points;
every lap completed pays +1000, and your finishing position pays a bonus.

## Controls

- **Up / W** - accelerate
- **Down / S** - brake / reverse
- **Left / Right / A / D** - steer (steer hard at speed to drift)
- **Space** - boost (spends boost energy, refills over time)
- **R** - instant restart
- **M** - mute
- **Mouse** - click START RACE and RACE AGAIN buttons

## How to play

Open `game/index.html` in a desktop browser - no build step, no network, no
install. Brake early for the hairpin, cut the S-curve, and ride the boost
pads on the long straight. Drifting through corners lays skid marks and
smoke but keeps your speed up. The HUD shows your score at the top, lives
in the top-left corner, lap and position at the top-right, speed and race
time at the bottom. The game ends with a final score, best lap, position
and grade when you finish lap 3 or lose your last life.

## Sound

All sound is synthesised live with WebAudio - an engine hum that rises with
speed, a boost whoosh, a crash thud and a lap chime. No audio files.

## Structure

- `game/index.html` - the page that loads the game
- `game/src/config.js` - every tuning number
- `game/src/track.js` - the circuit spline, distance and progress
- `game/src/cars.js` - player and rival physics
- `game/src/input.js` - keyboard and mouse
- `game/src/audio.js` - synthesised WebAudio sounds
- `game/src/render.js` - world, cars, HUD and screens
- `game/src/shots.js` - deterministic staged screenshot scenes
- `game/src/main.js` - loop, state machine, scoring and self-test
- `main.ts` - hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
