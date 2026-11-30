// EMBERFALL — crafting.js
// One job: gather / craft / build rules — what a click harvests, what keys
// build, what each recipe costs and gives.

import { CONFIG } from './config.js';
import { addItem, hasCost, payCost } from './player.js';
import { nearestResource, removeDepleted } from './world.js';
import { nearestWolf, damageWolves } from './wolves.js';

export function createBuilds() {
  return { fires: [], walls: [] };
}

// A click in the world: gather a resource, or swing at a wolf, or nothing.
export function clickWorld(game, wx, wy) {
  const { player, world, pack, builds } = game;
  if (player.attackTimer > 0) return;
  // A wolf in range is always the priority: fight first.
  const wolf = nearestWolf(pack, wx, wy, CONFIG.player.attackRange + 30);
  if (wolf && Math.hypot(wolf.x - player.x, wolf.y - player.y) < CONFIG.player.attackRange + 40) {
    swingAt(game, wolf);
    return;
  }
  const res = nearestResource(world, wx, wy, CONFIG.player.gatherRange);
  if (res) {
    player.gatherTarget = res;
    player.gatherProgress = 0;
    // Out of reach? Walk to it first, then gather automatically.
    const d = Math.hypot(res.x - player.x, res.y - player.y);
    player.moveTarget = d > CONFIG.player.gatherRange + res.size - 10 ? { x: res.x, y: res.y } : null;
    return;
  }
  // Empty ground click: walk-attack swing in that direction (no target).
  player.attackTimer = CONFIG.player.attackCooldownSec;
  player.attackAnim = 0.25;
  game.sfx('swing');
}

function swingAt(game, wolf) {
  const { player } = game;
  player.attackTimer = CONFIG.player.attackCooldownSec;
  player.attackAnim = 0.25;
  const dmg = player.hasSpear ? CONFIG.player.spearDamage : CONFIG.player.fistDamage;
  const hits = damageWolves(game.pack, player.x, player.y, CONFIG.player.attackRange + 18, dmg);
  if (hits > 0) {
    game.sfx('hit');
    game.floaters.push({ x: wolf.x, y: wolf.y - 24, text: `-${dmg}`, color: '#ffd23f', t: 0 });
    if (wolf.hp <= 0) {
      player.kills += 1;
      addItem(player, 'meat', 1);
      game.floaters.push({ x: wolf.x, y: wolf.y - 44, text: '+1 MEAT', color: '#ff9d6b', t: 0 });
      game.sfx('kill');
    }
  } else {
    game.sfx('swing');
  }
}

// Hold-to-gather: called every frame while a target is set.
export function updateGather(game, dt) {
  const { player, world } = game;
  const target = player.gatherTarget;
  if (!target || target.hits <= 0) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  const d = Math.hypot(target.x - player.x, target.y - player.y);
  if (d > CONFIG.player.gatherRange + target.size) {
    // Still walking there: keep the target. Otherwise the click was a miss.
    if (!player.moveTarget) {
      player.gatherTarget = null;
      player.gatherProgress = 0;
    }
    return;
  }
  const need = target.kind === 'tree' ? CONFIG.gather.treeTimeSec
    : target.kind === 'rock' ? CONFIG.gather.rockTimeSec
    : target.kind === 'bush' ? CONFIG.gather.bushTimeSec
    : CONFIG.gather.grassTimeSec;
  player.gatherProgress += dt / need;
  if (player.gatherProgress >= 1) {
    player.gatherProgress = 0;
    target.hits -= 1;
    const yieldText = harvestYield(game, target);
    game.floaters.push({ x: target.x, y: target.y - 26, text: yieldText, color: '#b8f28a', t: 0 });
    game.sfx('gather');
    if (target.hits <= 0) removeDepleted(world);
  }
}

function harvestYield(game, target) {
  const p = game.player;
  if (target.kind === 'tree') { addItem(p, 'wood', CONFIG.gather.treeWood); return `+${CONFIG.gather.treeWood} WOOD`; }
  if (target.kind === 'rock') { addItem(p, 'stone', CONFIG.gather.rockStone); return `+${CONFIG.gather.rockStone} STONE`; }
  if (target.kind === 'bush') { addItem(p, 'berry', CONFIG.gather.bushBerries); return `+${CONFIG.gather.bushBerries} BERRY`; }
  addItem(p, 'fiber', CONFIG.gather.grassFiber);
  return `+${CONFIG.gather.grassFiber} FIBER`;
}

export function tryBuildCampfire(game) {
  const { player, builds } = game;
  if (!payCost(player, CONFIG.campfire.buildCost)) return 'need 5 WOOD + 3 STONE';
  builds.fires.push({ x: player.x + 44 * player.facing, y: player.y + 30, lit: true, flicker: Math.random() * 10 });
  game.sfx('build');
  return 'CAMPFIRE BUILT — wolves fear its light';
}

export function tryBuildWall(game) {
  const { player, builds } = game;
  if (!payCost(player, CONFIG.wall.buildCost)) return 'need 4 WOOD';
  builds.walls.push({ x: player.x + 52 * player.facing, y: player.y, hp: CONFIG.wall.hp });
  game.sfx('build');
  return 'WALL BUILT';
}

export function tryCraftTorch(game) {
  const { player } = game;
  if (!payCost(player, CONFIG.torch.craftCost)) return 'need 2 FIBER + 1 WOOD';
  addItem(player, 'torch', 1);
  player.torchLit = true;
  game.sfx('build');
  return 'TORCH LIT — press T again to douse it';
}

export function tryCraftSpear(game) {
  const { player } = game;
  if (player.hasSpear) return 'you already carry a spear';
  if (!payCost(player, CONFIG.spear.craftCost)) return 'need 3 WOOD + 2 STONE';
  player.hasSpear = true;
  game.sfx('build');
  return 'SPEAR CRAFTED — click a wolf to strike';
}

// Standing near a lit campfire slowly cooks raw meat into a bigger meal.
export function cookNearFire(game, dt) {
  const { player, builds } = game;
  if (player.inv.meat <= 0) return;
  for (const f of builds.fires) {
    if (Math.hypot(f.x - player.x, f.y - player.y) < CONFIG.campfire.cookRadius) {
      player.cookTimer = (player.cookTimer || 0) + dt;
      if (player.cookTimer > 6) {
        player.cookTimer = 0;
        player.inv.meat -= 1;
        player.hunger = Math.min(CONFIG.player.hungerMax, player.hunger + CONFIG.food.cookedMeatHunger);
        game.floaters.push({ x: player.x, y: player.y - 30, text: 'COOKED MEAT +65', color: '#ffb347', t: 0 });
        game.sfx('eat');
      }
      return;
    }
  }
  player.cookTimer = 0;
}
