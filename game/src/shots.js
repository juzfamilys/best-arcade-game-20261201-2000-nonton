// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (keep clear of
// wasps, chase the lowest pollen, fire the whole time), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward `targetX` while keeping clear of any wasp closing in from above. */
function autopilot(state, skilled) {
  const player = state.player;
  let threat = null;
  let threatGap = Infinity;
  for (const w of state.wasps) {
    if (!w.active) continue;
    const dy = player.y - w.y;
    if (dy < 0 || dy > 260) continue;
    const gap = Math.abs(w.x - player.x);
    if (gap < threatGap) {
      threatGap = gap;
      threat = w;
    }
  }
  let x = 0;
  if (threat !== null && threatGap < 110) {
    x = threat.x > player.x ? -1 : 1;
    if (player.x < 80) x = 1;
    if (player.x > FIELD.width - 80) x = -1;
  } else {
    let pollen = null;
    for (const p of state.pollen) {
      if (p.active && (pollen === null || p.y > pollen.y)) pollen = p;
    }
    const target = pollen === null ? FIELD.width / 2 : pollen.x;
    x = target > player.x + 10 ? 1 : target < player.x - 10 ? -1 : 0;
  }
  // Hold a band near the bottom, drifting up a little when the sky is clear.
  let y = 0;
  const homeY = FIELD.height - 140;
  if (threat === null && player.y > homeY + 30) y = -1;
  else if (player.y < homeY - 60) y = 1;
  return { move: { x, y }, fire: skilled };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skilled = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = skilled
      ? autopilot(world.state, true)
      : { move: { x: 0, y: 0 }, fire: i % 90 < 30 };
    if (world.step(STEP, pilot.move, pilot.fire, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  if (over) {
    // Let the hit flash fade so the game-over panel reads crisp in the shot.
    world.state.flash = 0;
    world.state.shake = 0;
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
