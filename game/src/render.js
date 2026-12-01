// Drawing only: the night-garden backdrop, every entity, the HUD and the four screens.
// The canvas is scaled to the window; the game logic always works in FIELD coordinates.

import { FIELD, FONT, PALETTE, PLAYER, POLLEN, POWERUP } from './config.js';
import { KIND_BLOOM, KIND_DARTER, KIND_TWIN } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMoth(ctx, x, y, radius, time, invulnerable) {
  const flap = Math.sin(time * 14) * 0.55;
  const blink = invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  if (blink) ctx.globalAlpha = 0.35;
  // Glow.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 2.6);
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.45)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Wings.
  ctx.fillStyle = PALETTE.mothWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.35));
    ctx.beginPath();
    ctx.ellipse(side * radius * 0.95, -radius * 0.25, radius * 0.95, radius * 0.55, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.moth;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.42, radius * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = PALETTE.moth;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -radius * 0.8);
  ctx.quadraticCurveTo(-10, -radius * 1.4, -14, -radius * 1.5);
  ctx.moveTo(4, -radius * 0.8);
  ctx.quadraticCurveTo(10, -radius * 1.4, 14, -radius * 1.5);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#241a05';
  ctx.beginPath();
  ctx.arc(-4, -radius * 0.35, 2.4, 0, Math.PI * 2);
  ctx.arc(4, -radius * 0.35, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWasp(ctx, w, time) {
  const flap = Math.sin(time * 22 + w.phase) * 0.5;
  ctx.save();
  ctx.translate(w.x, w.y);
  // Wings.
  ctx.fillStyle = 'rgba(205, 215, 255, 0.75)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.6 + flap * 0.3));
    ctx.beginPath();
    ctx.ellipse(side * w.radius * 0.7, -w.radius * 0.5, w.radius * 0.7, w.radius * 0.32, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body: striped thorn wasp.
  ctx.fillStyle = w.kind === KIND_DARTER ? '#ff9f43' : PALETTE.wasp;
  ctx.beginPath();
  ctx.ellipse(0, 0, w.radius * 0.72, w.radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.waspStripe;
  ctx.beginPath();
  ctx.ellipse(0, w.radius * 0.25, w.radius * 0.68, w.radius * 0.22, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -w.radius * 0.3, w.radius * 0.6, w.radius * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stinger.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(-5, w.radius * 0.95);
  ctx.lineTo(0, w.radius * 1.45);
  ctx.lineTo(5, w.radius * 0.95);
  ctx.closePath();
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-5, -w.radius * 0.55, 3, 0, Math.PI * 2);
  ctx.arc(5, -w.radius * 0.55, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best, screen) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  // Lives: hearts top-left.
  for (let i = 0; i < 3; i += 1) {
    const x = 28 + i * 34;
    const y = 26;
    ctx.fillStyle = i < state.lives ? '#ff5d73' : 'rgba(255, 93, 115, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 10, y - 4, x - 2, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 2, y - 12, x + 10, y - 4, x, y + 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('LIVES', 28, 48);
  // Score top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 14);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`BEST ${best}`, FIELD.width / 2, 52);
  // Combo under the score.
  if (state.combo > 1) {
    ctx.fillStyle = '#7dffb2';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 74);
  }
  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 18);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('MOTHLIGHT', FIELD.width - 28, 50);
  if (screen === SCREEN_PLAY && state.player.shield) {
    ctx.fillStyle = '#7dd7ff';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('BLOOM SHIELD', FIELD.width - 28, 70);
  }
  if (screen === SCREEN_PLAY && state.player.twinTimer > 0) {
    ctx.fillStyle = '#e08cff';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`TWIN LIGHT ${Math.ceil(state.player.twinTimer)}s`, FIELD.width - 28, 90);
  }
}

function drawPanel(ctx, lines, title) {
  const w = 560;
  const h = 120 + lines.length * 30;
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2;
  ctx.fillStyle = 'rgba(10, 13, 28, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.moth;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, y + 26);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 19px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, y + 84 + i * 30);
  });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || FIELD.width;
    const ch = canvas.clientHeight || FIELD.height;
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  function draw(state, screen, best, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    if (state.shake > 0) {
      const s = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    // Stars.
    for (const star of state.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + star.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.stars;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    // Ground glow at the bottom.
    const ground = ctx.createLinearGradient(0, FIELD.height - 90, 0, FIELD.height);
    ground.addColorStop(0, 'rgba(125, 255, 178, 0)');
    ground.addColorStop(1, 'rgba(125, 255, 178, 0.12)');
    ctx.fillStyle = ground;
    ctx.fillRect(0, FIELD.height - 90, FIELD.width, 90);

    // Pollen.
    for (const p of state.pollen) {
      if (!p.active) continue;
      const pulse = 0.7 + 0.3 * Math.sin(time * 5 + p.phase);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = PALETTE.pollen;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POLLEN.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eafff1';
      ctx.beginPath();
      ctx.arc(p.x, p.y, POLLEN.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Power-ups.
    for (const p of state.powerups) {
      if (!p.active) continue;
      const color = p.kind === KIND_BLOOM ? '#7dd7ff' : '#e08cff';
      const pulse = 0.75 + 0.25 * Math.sin(time * 6);
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POWERUP.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `800 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === KIND_BLOOM ? 'B' : 'T', p.x, p.y + 1);
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'alphabetic';
    }

    // Wasps.
    for (const w of state.wasps) {
      if (w.active) drawWasp(ctx, w, time);
    }

    // Stings.
    ctx.fillStyle = '#ff8fa3';
    for (const s of state.stings) {
      if (!s.active) continue;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bullets.
    for (const b of state.bullets) {
      if (!b.active) continue;
      ctx.fillStyle = PALETTE.pulse;
      ctx.beginPath();
      ctx.arc(b.x, b.y, PLAYER.bulletRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 233, 163, 0.35)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, PLAYER.bulletRadius * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player.
    if (screen !== SCREEN_OVER) {
      drawMoth(ctx, state.player.x, state.player.y, PLAYER.radius, time, state.player.invulnerable);
      if (state.player.shield) {
        ctx.strokeStyle = 'rgba(125, 215, 255, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(state.player.x, state.player.y, PLAYER.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Particles.
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score popups.
    ctx.textAlign = 'center';
    ctx.font = `800 18px ${FONT}`;
    for (const p of state.popups) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // Wave banner.
    if (screen === SCREEN_PLAY && state.waveBanner > 0) {
      ctx.globalAlpha = Math.min(1, state.waveBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.moth;
      ctx.font = `800 44px ${FONT}`;
      ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 190);
      ctx.globalAlpha = 1;
    }

    drawHud(ctx, state, best, screen);

    // Screens.
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(8, 10, 24, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel(ctx, [
        'You are Luma, a lantern moth in the night garden.',
        'Gather glowing pollen, burst the thorn wasps —',
        'chain pickups to raise your combo up to x5.',
        '',
        'Move: arrows / WASD / mouse    Fire: Space or click',
        'P pause    M mute    Beware the darters from wave 3.',
      ], 'MOTHLIGHT');
      ctx.fillStyle = PALETTE.moth;
      ctx.font = `800 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Press Space or click to start', FIELD.width / 2, FIELD.height / 2 + 195);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(8, 10, 24, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel(ctx, ['Take a breath. The garden waits.', '', 'Press P or Space to keep flying.'], 'PAUSED');
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(8, 10, 24, 0.62)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const lines = [
        `FINAL SCORE  ${state.score}`,
        `BEST  ${best}`,
        `WAVE REACHED  ${state.wave}`,
        '',
        'Press Space or click to fly again.',
      ];
      drawPanel(ctx, lines, 'GAME OVER');
    }

    // Hit flash.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 80, ${Math.min(0.35, state.flash)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  return { draw, toLogical };
}
