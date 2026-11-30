// EMBERFALL — wolves.js
// One job: the night threat — wolves spawn at dusk, stalk, chase, bite,
// fear campfire light, and die to the spear (dropping meat).

import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';

export function createWolfPack() {
  return { wolves: [], spawnTimer: 0 };
}

export function wolvesForNight(night) {
  return CONFIG.wolf.spawnPerNight + Math.max(0, night - 1);
}

export function spawnNightWolves(pack, night, player, seed) {
  const rng = makeRng(seed * 1000 + night * 77);
  const count = wolvesForNight(night);
  for (let i = 0; i < count; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const dist = range(rng, 520, 720);
    pack.wolves.push({
      x: player.x + Math.cos(angle) * dist,
      y: player.y + Math.sin(angle) * dist,
      hp: CONFIG.wolf.hp,
      state: 'stalk', // stalk -> chase -> attack -> flee
      biteTimer: 0,
      hurtTimer: 0,
      phase: range(rng, 0, Math.PI * 2),
      speedJitter: range(rng, 0.9, 1.15),
    });
  }
}

function nearestFire(fires, x, y) {
  let best = Infinity;
  for (const f of fires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < best) best = d;
  }
  return best;
}

export function updateWolves(pack, dt, player, fires, walls, onBite) {
  const t = performance.now() / 1000;
  for (const w of pack.wolves) {
    w.biteTimer = Math.max(0, w.biteTimer - dt);
    w.hurtTimer = Math.max(0, w.hurtTimer - dt);
    const dPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    const dFire = nearestFire(fires, w.x, w.y);

    // Firelight terrifies wolves: they back off and circle wide.
    if (dFire < CONFIG.wolf.fireFearRadius && w.state !== 'flee') {
      w.state = 'flee';
    } else if (w.state === 'flee' && dFire > CONFIG.wolf.fireFearRadius + 90) {
      w.state = 'stalk';
    }

    let mx = 0;
    let my = 0;
    if (w.state === 'flee') {
      const away = Math.atan2(w.y - player.y, w.x - player.x);
      mx = Math.cos(away); my = Math.sin(away);
    } else if (w.state === 'stalk') {
      // Circle the prey at stalking distance, closing in slowly.
      const orbit = Math.atan2(w.y - player.y, w.x - player.x) + 0.55 * dt;
      const target = CONFIG.wolf.stalkDistance;
      const tx = player.x + Math.cos(orbit) * target;
      const ty = player.y + Math.sin(orbit) * target;
      mx = tx - w.x; my = ty - w.y;
      if (dPlayer < CONFIG.wolf.stalkDistance * 0.7) w.state = 'chase';
    } else if (w.state === 'chase' || w.state === 'attack') {
      mx = player.x - w.x; my = player.y - w.y;
      if (dPlayer > CONFIG.wolf.stalkDistance * 1.15) w.state = 'stalk';
      if (dPlayer < CONFIG.wolf.attackRange) {
        w.state = 'attack';
        if (w.biteTimer <= 0) {
          w.biteTimer = CONFIG.wolf.biteCooldownSec;
          onBite(CONFIG.wolf.biteDamage);
        }
      } else if (w.state === 'attack') {
        w.state = 'chase';
      }
    }

    const len = Math.hypot(mx, my) || 1;
    const speed = CONFIG.wolf.speed * w.speedJitter * (w.state === 'flee' ? 1.25 : 1);
    let nx = w.x + (mx / len) * speed * dt;
    let ny = w.y + (my / len) * speed * dt;
    // Walls block wolves: they slide along them instead of passing through.
    for (const wall of walls) {
      if (wall.hp <= 0) continue;
      if (Math.abs(nx - wall.x) < 34 && Math.abs(ny - wall.y) < 34) {
        nx = w.x; ny = w.y;
        wall.hp -= 14 * dt; // chewing through the barricade
        break;
      }
    }
    w.x = Math.max(20, Math.min(CONFIG.worldW - 20, nx));
    w.y = Math.max(20, Math.min(CONFIG.worldH - 20, ny));
    w.phase += dt * 6;
  }
  pack.wolves = pack.wolves.filter((w) => w.hp > 0);
}

export function damageWolves(pack, x, y, radius, dmg) {
  let hits = 0;
  for (const w of pack.wolves) {
    if (Math.hypot(w.x - x, w.y - y) < radius + CONFIG.wolf.radius) {
      w.hp -= dmg;
      w.hurtTimer = 0.35;
      w.state = 'chase';
      hits++;
    }
  }
  return hits;
}

export function nearestWolf(pack, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const w of pack.wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) { bestD = d; best = w; }
  }
  return best;
}

// Screen-edge direction to the closest wolf, for the warning arrow.
export function wolfWarning(pack, player) {
  const w = nearestWolf(pack, player.x, player.y, 900);
  if (!w) return null;
  return { angle: Math.atan2(w.y - player.y, w.x - player.x), dist: Math.hypot(w.x - player.x, w.y - player.y) };
}
