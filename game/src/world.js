// EMBERFALL — world.js
// One job: generate the island — trees, rocks, berry bushes, grass, a pond —
// and answer "what resource is near this point?" for gathering.

import { CONFIG } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    grass: [],
    ponds: [],
    flowers: [],
  };

  // One pond, kept clear of the spawn clearing in the middle.
  world.ponds.push({ x: 560, y: 420, rx: 220, ry: 150 });
  world.ponds.push({ x: 2150, y: 1350, rx: 260, ry: 170 });

  const inPond = (x, y, pad) =>
    world.ponds.some((p) => {
      const dx = (x - p.x) / (p.rx + pad);
      const dy = (y - p.y) / (p.ry + pad);
      return dx * dx + dy * dy < 1;
    });

  const scatter = (list, count, make) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 20) {
      const x = range(rng, 90, CONFIG.worldW - 90);
      const y = range(rng, 90, CONFIG.worldH - 90);
      // Keep the spawn clearing (world centre) open so the player starts safe.
      const dc = Math.hypot(x - CONFIG.worldW / 2, y - CONFIG.worldH / 2);
      if (dc < 190) continue;
      if (inPond(x, y, 40)) continue;
      list.push(make(x, y));
      placed++;
    }
  };

  scatter(world.trees, 110, (x, y) => ({
    kind: 'tree', x, y, hits: CONFIG.gather.treeHits, maxHits: CONFIG.gather.treeHits,
    size: range(rng, 20, 30), sway: range(rng, 0, Math.PI * 2),
  }));
  scatter(world.rocks, 55, (x, y) => ({
    kind: 'rock', x, y, hits: CONFIG.gather.rockHits, maxHits: CONFIG.gather.rockHits,
    size: range(rng, 16, 26), rot: range(rng, 0, Math.PI * 2),
  }));
  scatter(world.bushes, 48, (x, y) => ({
    kind: 'bush', x, y, hits: CONFIG.gather.bushHits, maxHits: CONFIG.gather.bushHits,
    size: range(rng, 15, 21),
  }));
  scatter(world.grass, 170, (x, y) => ({
    kind: 'grass', x, y, hits: CONFIG.gather.grassHits, maxHits: CONFIG.gather.grassHits,
    size: range(rng, 10, 15),
  }));
  scatter(world.flowers, 90, (x, y) => ({
    x, y, color: ['#e58aa5', '#f2d06b', '#b48ae5'][rangeInt(rng, 0, 2)],
  }));
  return world;
}

export function allResources(world) {
  return [...world.trees, ...world.rocks, ...world.bushes, ...world.grass];
}

// Nearest resource the player can reach from (x, y), or null.
export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of allResources(world)) {
    if (r.hits <= 0) continue;
    const d = Math.hypot(r.x - x, r.y - y) - r.size;
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

export function removeDepleted(world) {
  world.trees = world.trees.filter((t) => t.hits > 0);
  world.rocks = world.rocks.filter((t) => t.hits > 0);
  world.bushes = world.bushes.filter((t) => t.hits > 0);
  world.grass = world.grass.filter((t) => t.hits > 0);
}

export function isInPond(world, x, y) {
  return world.ponds.some((p) => {
    const dx = (x - p.x) / p.rx;
    const dy = (y - p.y) / p.ry;
    return dx * dx + dy * dy < 1;
  });
}
