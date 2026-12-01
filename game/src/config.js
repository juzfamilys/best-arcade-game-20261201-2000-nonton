// MOTHLIGHT — a lantern-moth arcade game.
// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 20,
  speed: 460,
  fireInterval: 0.22,
  invulnerable: 1.6,
  bulletSpeed: 780,
  bulletRadius: 5,
};

export const LIVES = 3;

/** One wave lasts until its quota of wasps has been spawned and cleared. */
export const WAVE = {
  baseQuota: 10,
  quotaPerWave: 4,
  spawnInterval: 1.05,
  intervalScale: 0.93,
  minInterval: 0.34,
  clearBonus: 100,
};

export const WASP = {
  radius: 18,
  speed: 95,
  speedPerWave: 13,
  wobble: 55,
  wobbleSpeed: 2.2,
  stingChancePerSecond: 0.16,
  stingSpeed: 260,
  score: 50,
};

export const DARTER = {
  radius: 14,
  speed: 150,
  speedPerWave: 18,
  score: 75,
  /** Fraction of a wave's quota that arrives as darters, from wave 3 on. */
  shareFromWave: 3,
  share: 0.3,
};

export const POLLEN = {
  radius: 10,
  fallSpeed: 70,
  drift: 26,
  basePoints: 10,
  dropChance: 0.55,
  spawnInterval: 2.4,
};

export const POWERUP = {
  radius: 14,
  fallSpeed: 60,
  /** Seconds a twin-light power-up lasts. */
  twinSeconds: 10,
  spawnEveryWaves: 2,
};

export const COMBO = { max: 5, windowSeconds: 4 };

export const POOL = { bullets: 48, wasps: 40, pollen: 40, particles: 160, popups: 24, stings: 32 };

export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1d2b4a',
  stars: '#cdd7ff',
  moth: '#ffd76a',
  mothWing: '#fff3c4',
  pulse: '#ffe9a3',
  wasp: '#ff5d73',
  waspStripe: '#2b0f1e',
  darter: '#ff9f43',
  pollen: '#7dffb2',
  bloom: '#7dd7ff',
  twin: '#e08cff',
  panel: '#141a2e',
  text: '#f4f1e4',
  muted: '#9aa5c4',
  danger: '#ff5d73',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'mothlight.best';
