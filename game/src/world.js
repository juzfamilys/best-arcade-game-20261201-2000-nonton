// The game's rules and state, with no drawing and no browser in it: the lantern moth, its
// light pulses, thorn wasps and darters, drifting pollen, power-ups, waves, combo scoring,
// lives. step() advances one fixed step and returns what happened as bit flags, so the caller
// can react (sounds, announcements) without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns: every entity comes from a fixed pool.

import {
  COMBO, DARTER, FIELD, LIVES, PLAYER, POLLEN, POOL, POWERUP, WASP, WAVE,
} from './config.js';

export const KIND_WASP = 0;
export const KIND_DARTER = 1;
export const KIND_BLOOM = 0;
export const KIND_TWIN = 1;

export const EVENT_PICKUP = 1;
export const EVENT_BURST = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_POWERUP = 32;

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

function makePool(size, make) {
  const pool = [];
  for (let i = 0; i < size; i += 1) pool.push(make());
  return pool;
}

export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 2,
      twinkle: random() * Math.PI * 2,
    });
  }

  const player = {
    x: FIELD.width / 2, y: FIELD.height - 120,
    invulnerable: 0, fireTimer: 0, shield: false, twinTimer: 0,
  };
  const bullets = makePool(POOL.bullets, () => ({ active: false, x: 0, y: 0 }));
  const wasps = makePool(POOL.wasps, () => ({
    active: false, kind: KIND_WASP, x: 0, y: 0, baseX: 0, phase: 0,
    speed: 0, stingTimer: 0, radius: WASP.radius,
  }));
  const stings = makePool(POOL.stings, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0 }));
  const pollen = makePool(POOL.pollen, () => ({
    active: false, x: 0, y: 0, phase: 0, kind: 0,
  }));
  const powerups = makePool(4, () => ({ active: false, kind: KIND_BLOOM, x: 0, y: 0 }));
  const particles = makePool(POOL.particles, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff',
  }));
  const popups = makePool(POOL.popups, () => ({
    active: false, x: 0, y: 0, life: 0, text: '', color: '#fff',
  }));

  const state = {
    player, bullets, wasps, stings, pollen, powerups, particles, popups, stars,
    score: 0, lives: LIVES, wave: 1, combo: 0, comboTimer: 0,
    elapsed: 0, spawned: 0, spawnTimer: 0.8, pollenTimer: POLLEN.spawnInterval,
    waveBanner: 0, flash: 0, shake: 0,
  };

  function free(pool) {
    for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
    return null;
  }

  function burstParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (p === null) return;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.maxLife = 0.4 + random() * 0.4;
      p.life = p.maxLife;
      p.size = 2 + random() * 3;
      p.color = color;
    }
  }

  function popup(x, y, text, color) {
    const p = free(popups);
    if (p === null) return;
    p.active = true;
    p.x = x; p.y = y; p.life = 1;
    p.text = text; p.color = color;
  }

  function waveQuota() {
    return WAVE.baseQuota + WAVE.quotaPerWave * (state.wave - 1);
  }

  function spawnInterval() {
    return Math.max(WAVE.minInterval, WAVE.spawnInterval * WAVE.intervalScale ** (state.wave - 1));
  }

  function spawnWasp() {
    const w = free(wasps);
    if (w === null) return;
    const darter = state.wave >= DARTER.shareFromWave && random() < DARTER.share;
    w.active = true;
    w.kind = darter ? KIND_DARTER : KIND_WASP;
    w.radius = darter ? DARTER.radius : WASP.radius;
    w.baseX = 40 + random() * (FIELD.width - 80);
    w.x = w.baseX;
    w.y = -30;
    w.phase = random() * Math.PI * 2;
    w.speed = (darter ? DARTER.speed : WASP.speed)
      + (darter ? DARTER.speedPerWave : WASP.speedPerWave) * (state.wave - 1)
      + random() * 30;
    w.stingTimer = 1 + random() * 2;
    state.spawned += 1;
  }

  function spawnPollen(x, y) {
    const p = free(pollen);
    if (p === null) return;
    p.active = true;
    p.x = x; p.y = y;
    p.phase = random() * Math.PI * 2;
    p.kind = 0;
  }

  function spawnPowerup(kind) {
    const p = free(powerups);
    if (p === null) return;
    p.active = true;
    p.kind = kind;
    p.x = 120 + random() * (FIELD.width - 240);
    p.y = -20;
  }

  function fireBullet() {
    const offsets = state.player.twinTimer > 0 ? [-12, 12] : [0];
    for (const off of offsets) {
      const b = free(bullets);
      if (b === null) return;
      b.active = true;
      b.x = player.x + off;
      b.y = player.y - PLAYER.radius;
    }
  }

  function hurtPlayer(events) {
    if (player.shield) {
      player.shield = false;
      burstParticles(player.x, player.y, '#7dd7ff', 18, 180);
      return events | EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    player.invulnerable = PLAYER.invulnerable;
    state.flash = 0.35;
    state.shake = 0.4;
    burstParticles(player.x, player.y, '#ffd76a', 22, 220);
    if (state.lives === 0) return events | EVENT_HIT | EVENT_OVER;
    return events | EVENT_HIT;
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height - 120;
    player.invulnerable = 0;
    player.fireTimer = 0;
    player.shield = false;
    player.twinTimer = 0;
    for (const pool of [bullets, wasps, stings, pollen, powerups, particles, popups]) {
      for (const e of pool) e.active = false;
    }
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.elapsed = 0;
    state.spawned = 0;
    state.spawnTimer = 0.8;
    state.pollenTimer = POLLEN.spawnInterval;
    state.waveBanner = 2;
    state.flash = 0;
    state.shake = 0;
  }

  /**
   * One fixed step. `move` is {x, y} (-1..1 each axis, from keys) plus an optional
   * `target` {x, y} in logical field coordinates (from the pointer). With `harmless`
   * set (the title screen's backdrop) things drift but nothing touches the player
   * and nothing scores.
   */
  function step(dt, move, firing, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.twinTimer > 0) player.twinTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- player movement ---
    const mx = move.x;
    const my = move.y;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      player.x += (mx / len) * PLAYER.speed * dt;
      player.y += (my / len) * PLAYER.speed * dt;
    } else if (move.target) {
      const dx = move.target.x - player.x;
      const dy = move.target.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const v = Math.min(PLAYER.speed * 1.15, dist * 8);
        player.x += (dx / dist) * v * dt;
        player.y += (dy / dist) * v * dt;
      }
    }
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x));
    player.y = Math.min(FIELD.height - 40, Math.max(70, player.y));

    // --- firing ---
    player.fireTimer -= dt;
    if (firing && !harmless && player.fireTimer <= 0) {
      fireBullet();
      player.fireTimer = PLAYER.fireInterval;
    }

    // --- spawning ---
    if (!harmless) {
      if (state.spawned < waveQuota()) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnWasp();
          state.spawnTimer = spawnInterval();
        }
      }
      state.pollenTimer -= dt;
      if (state.pollenTimer <= 0) {
        spawnPollen(40 + random() * (FIELD.width - 80), -16);
        state.pollenTimer = POLLEN.spawnInterval + random() * 1.2;
      }
    } else if (state.spawned < 6) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnWasp();
        state.spawnTimer = 1.4;
      }
    }

    // --- bullets ---
    for (const b of bullets) {
      if (!b.active) continue;
      b.y -= PLAYER.bulletSpeed * dt;
      if (b.y < -12) { b.active = false; continue; }
      for (const w of wasps) {
        if (!w.active) continue;
        if (circleHit(b.x, b.y, PLAYER.bulletRadius, w.x, w.y, w.radius)) {
          b.active = false;
          w.active = false;
          const points = w.kind === KIND_DARTER ? DARTER.score : WASP.score;
          if (!harmless) {
            state.score += points;
            popup(w.x, w.y, `+${points}`, '#ffe9a3');
          }
          burstParticles(w.x, w.y, w.kind === KIND_DARTER ? '#ff9f43' : '#ff5d73', 16, 200);
          if (!harmless && random() < POLLEN.dropChance) spawnPollen(w.x, w.y);
          events |= EVENT_BURST;
          break;
        }
      }
    }

    // --- wasps ---
    let waspsLeft = 0;
    for (const w of wasps) {
      if (!w.active) continue;
      waspsLeft += 1;
      w.phase += dt * WASP.wobbleSpeed;
      w.y += w.speed * dt;
      if (w.kind === KIND_WASP) {
        w.x = w.baseX + Math.sin(w.phase) * WASP.wobble;
      } else {
        // Darters dive at the moth once they are halfway down.
        if (w.y > FIELD.height * 0.45) {
          const dx = player.x - w.x;
          w.x += Math.max(-1, Math.min(1, dx / 60)) * 140 * dt;
        }
      }
      if (w.y > FIELD.height + 40) { w.active = false; continue; }
      // Stings from wave 2 on.
      if (!harmless && state.wave >= 2 && w.kind === KIND_WASP) {
        w.stingTimer -= dt;
        if (w.stingTimer <= 0 && random() < WASP.stingChancePerSecond) {
          const s = free(stings);
          if (s !== null) {
            const dx = player.x - w.x;
            const dy = player.y - w.y;
            const len = Math.hypot(dx, dy) || 1;
            s.active = true;
            s.x = w.x; s.y = w.y + w.radius;
            s.vx = (dx / len) * WASP.stingSpeed;
            s.vy = (dy / len) * WASP.stingSpeed;
          }
          w.stingTimer = 1.6 + random() * 1.6;
        }
      }
      if (harmless || player.invulnerable > 0) continue;
      if (circleHit(player.x, player.y, PLAYER.radius - 4, w.x, w.y, w.radius - 2)) {
        w.active = false;
        burstParticles(w.x, w.y, '#ff5d73', 14, 180);
        events = hurtPlayer(events);
        if (events & EVENT_OVER) return events;
      }
    }

    // --- stings ---
    for (const s of stings) {
      if (!s.active) continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -12 || s.x > FIELD.width + 12 || s.y < -12 || s.y > FIELD.height + 12) {
        s.active = false;
        continue;
      }
      if (!harmless && player.invulnerable <= 0
        && circleHit(player.x, player.y, PLAYER.radius - 4, s.x, s.y, 5)) {
        s.active = false;
        events = hurtPlayer(events);
        if (events & EVENT_OVER) return events;
      }
    }

    // --- pollen ---
    for (const p of pollen) {
      if (!p.active) continue;
      p.phase += dt * 2;
      p.y += POLLEN.fallSpeed * dt;
      p.x += Math.sin(p.phase) * POLLEN.drift * dt;
      if (p.y > FIELD.height + 16) { p.active = false; continue; }
      if (harmless) continue;
      if (circleHit(player.x, player.y, PLAYER.radius + 6, p.x, p.y, POLLEN.radius)) {
        p.active = false;
        if (!harmless) {
          state.combo = Math.min(COMBO.max, state.combo + 1);
          state.comboTimer = COMBO.windowSeconds;
          const points = POLLEN.basePoints * state.combo;
          state.score += points;
          popup(p.x, p.y, `+${points}`, '#7dffb2');
          burstParticles(p.x, p.y, '#7dffb2', 8, 120);
          events |= EVENT_PICKUP;
        }
      }
    }

    // --- power-ups ---
    for (const p of powerups) {
      if (!p.active) continue;
      p.y += POWERUP.fallSpeed * dt;
      if (p.y > FIELD.height + 20) { p.active = false; continue; }
      if (harmless) continue;
      if (circleHit(player.x, player.y, PLAYER.radius + 6, p.x, p.y, POWERUP.radius)) {
        p.active = false;
        if (p.kind === KIND_BLOOM) {
          player.shield = true;
          popup(player.x, player.y - 30, 'BLOOM SHIELD', '#7dd7ff');
        } else {
          player.twinTimer = POWERUP.twinSeconds;
          popup(player.x, player.y - 30, 'TWIN LIGHT', '#e08cff');
        }
        events |= EVENT_POWERUP;
      }
    }

    // --- particles & popups ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
    for (const p of popups) {
      if (!p.active) continue;
      p.life -= dt * 0.9;
      if (p.life <= 0) { p.active = false; continue; }
      p.y -= 34 * dt;
    }

    // --- wave clear ---
    if (!harmless && state.spawned >= waveQuota() && waspsLeft === 0) {
      state.score += WAVE.clearBonus;
      state.wave += 1;
      state.spawned = 0;
      state.spawnTimer = 1.2;
      state.waveBanner = 2;
      if (state.wave % POWERUP.spawnEveryWaves === 0) {
        spawnPowerup(state.wave % 4 === 0 ? KIND_TWIN : KIND_BLOOM);
      }
      events |= EVENT_WAVE;
    }
    return events;
  }

  reset();
  return { state, reset, step, waveQuota };
}
