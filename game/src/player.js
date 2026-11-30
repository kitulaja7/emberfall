// EMBERFALL — player.js
// One job: the survivor — movement, health / hunger / stamina, inventory,
// and the numbers the HUD reads.

import { CONFIG } from './config.js';

export function createPlayer() {
  return {
    x: CONFIG.worldW / 2,
    y: CONFIG.worldH / 2,
    vx: 0,
    vy: 0,
    facing: 1, // -1 left, 1 right
    moving: false,
    running: false,
    hp: CONFIG.player.hpMax,
    hunger: CONFIG.player.hungerMax,
    stamina: CONFIG.player.staminaMax,
    hasSpear: false,
    torchLit: false,
    torches: 0,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, torch: 0, meat: 0 },
    gathered: 0,
    kills: 0,
    nightsSurvived: 0,
    attackTimer: 0,
    attackAnim: 0,
    hurtTimer: 0,
    gatherTarget: null,
    gatherProgress: 0,
    moveTarget: null, // click-to-move: walk here, then gather the target
  };
}

export function playerSpeed(p) {
  return p.running && p.stamina > 1 ? CONFIG.player.runSpeed : CONFIG.player.walkSpeed;
}

export function updatePlayer(p, input, dt, world) {
  const k = CONFIG.keys;
  let dx = 0;
  let dy = 0;
  if (input.down(k.left)) dx -= 1;
  if (input.down(k.right)) dx += 1;
  if (input.down(k.up)) dy -= 1;
  if (input.down(k.down)) dy += 1;
  // No keys held and a click destination set: walk toward it (click-to-move).
  if (dx === 0 && dy === 0 && p.moveTarget) {
    const mdx = p.moveTarget.x - p.x;
    const mdy = p.moveTarget.y - p.y;
    const md = Math.hypot(mdx, mdy);
    if (md < 42) {
      p.moveTarget = null;
    } else {
      dx = mdx / md;
      dy = mdy / md;
    }
  } else if (dx !== 0 || dy !== 0) {
    p.moveTarget = null; // manual movement cancels the walk
  }
  const len = Math.hypot(dx, dy) || 1;
  p.moving = dx !== 0 || dy !== 0;
  p.running = p.moving && input.down(k.run) && p.stamina > 1;
  const speed = playerSpeed(p);
  p.x += (dx / len) * speed * dt;
  p.y += (dy / len) * speed * dt;
  p.x = Math.max(24, Math.min(CONFIG.worldW - 24, p.x));
  p.y = Math.max(24, Math.min(CONFIG.worldH - 24, p.y));
  if (dx !== 0) p.facing = dx > 0 ? 1 : -1;

  if (p.running) p.stamina = Math.max(0, p.stamina - CONFIG.player.staminaDrain * dt);
  else p.stamina = Math.min(CONFIG.player.staminaMax, p.stamina + CONFIG.player.staminaRegen * dt);

  // Hunger always falls; an empty belly eats health instead.
  p.hunger = Math.max(0, p.hunger - CONFIG.player.hungerDrainPerSec * dt);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - CONFIG.player.starveDps * dt);

  p.attackTimer = Math.max(0, p.attackTimer - dt);
  p.attackAnim = Math.max(0, p.attackAnim - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
}

export function hurtPlayer(p, dmg) {
  p.hp = Math.max(0, p.hp - dmg);
  p.hurtTimer = 0.5;
  return p.hp <= 0;
}

export function eatBerry(p) {
  if (p.inv.berry <= 0) return false;
  p.inv.berry -= 1;
  p.hunger = Math.min(CONFIG.player.hungerMax, p.hunger + CONFIG.food.berryHunger);
  return true;
}

export function eatMeat(p, cooked) {
  if (p.inv.meat <= 0) return false;
  p.inv.meat -= 1;
  const gain = cooked ? CONFIG.food.cookedMeatHunger : CONFIG.food.meatHunger;
  p.hunger = Math.min(CONFIG.player.hungerMax, p.hunger + gain);
  return true;
}

export function addItem(p, id, n) {
  p.inv[id] = (p.inv[id] || 0) + n;
  p.gathered += n;
}

export function hasCost(p, cost) {
  return Object.entries(cost).every(([id, n]) => (p.inv[id] || 0) >= n);
}

export function payCost(p, cost) {
  if (!hasCost(p, cost)) return false;
  for (const [id, n] of Object.entries(cost)) p.inv[id] -= n;
  return true;
}

export function isDead(p) {
  return p.hp <= 0;
}
