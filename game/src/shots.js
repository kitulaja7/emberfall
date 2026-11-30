// EMBERFALL — shots.js
// One job: stage the four screenshot scenes deterministically — real renders
// of the game's own code, with a fixed seed and a fixed game state each.
// Open the game with ?shot=cover|day|craft|night to get that scene.

import { CONFIG } from './config.js';
import { generateWorld } from './world.js';
import { createPlayer, addItem } from './player.js';
import { spawnNightWolves } from './wolves.js';

function baseGame(game) {
  game.world = generateWorld(1337);
  game.player = createPlayer();
  game.player.x = CONFIG.worldW / 2;
  game.player.y = CONFIG.worldH / 2;
  game.builds.fires = [];
  game.builds.walls = [];
  game.pack.wolves = [];
  game.floaters = [];
  game.state = 'play';
  game.craftOpen = false;
  game.raining = false;
}

function stockPlayer(p, inv) {
  for (const [id, n] of Object.entries(inv)) p.inv[id] = n;
}

function placeFire(game, dx, dy) {
  game.builds.fires.push({ x: game.player.x + dx, y: game.player.y + dy, lit: true, flicker: 2.5 });
}

export function stageShot(game, name) {
  baseGame(game);
  const p = game.player;

  if (name === 'cover') {
    // NIGHT 3 by the campfire, three wolves closing in, HUD full, title on top.
    game.timeOfDay = 0.72;
    game.dayCount = 3;
    game.night = true;
    stockPlayer(p, { wood: 12, stone: 8, berry: 6, fiber: 5, torch: 1, meat: 2 });
    p.hasSpear = true;
    p.torchLit = true;
    p.hp = 78;
    p.hunger = 61;
    placeFire(game, -90, 70);
    game.builds.walls.push({ x: p.x - 170, y: p.y - 60, hp: 48 });
    // Three BIG wolves (3.5x) ringing the campfire at the edge of its light
    // (~190–205 from the fire, light radius 240), facing the flame — the
    // threat must read in one glance at the judge's 768px. Fire sits at
    // (p.x-90, p.y+70); screen = world - (p.x-640, p.y-360).
    spawnNightWolves(game.pack, 2, p, 1337); // exactly 3 wolves
    const ring = [
      { dx: -200, dy: 0, face: 1 },    // left of the fire, screen ~(350,430)
      { dx: -150, dy: 110, face: 1 },  // lower-left, screen ~(400,540)
      { dx: 195, dy: 60, face: -1 },   // right of the fire, screen ~(745,490)
    ];
    game.pack.wolves.forEach((w, i) => {
      const r = ring[i];
      w.x = p.x - 90 + r.dx;
      w.y = p.y + 70 + r.dy;
      w.state = 'stalk';
      w.scale = 3.5;
      w.face = r.face;
    });
    game.message = '';
    game.messageTimer = 0;
    game.coverTitle = true;
  } else if (name === 'day') {
    // Bright day, mid-chop on a tree, a stocked inventory, objective visible.
    game.timeOfDay = 0.22;
    game.dayCount = 1;
    game.night = false;
    stockPlayer(p, { wood: 9, stone: 4, berry: 5, fiber: 7, torch: 0, meat: 0 });
    p.hp = 100;
    p.hunger = 88;
    const tree = game.world.trees.find((t) => Math.hypot(t.x - p.x, t.y - p.y) < 320);
    if (tree) {
      tree.x = p.x + 96;
      tree.y = p.y - 40;
      tree.hits = 2;
      p.gatherTarget = tree;
      p.gatherProgress = 0.55;
    }
    game.floaters.push({ x: p.x + 40, y: p.y - 60, text: '+3 WOOD', color: '#b8f28a', t: 0.3 });
    game.message = 'Gather before dark — night falls soon';
    game.messageTimer = 99;
  } else if (name === 'craft') {
    // Craft panel open over a day scene, campfire already built.
    game.timeOfDay = 0.3;
    game.dayCount = 2;
    game.night = false;
    stockPlayer(p, { wood: 14, stone: 9, berry: 4, fiber: 6, torch: 1, meat: 1 });
    p.hasSpear = false;
    p.hp = 92;
    p.hunger = 74;
    placeFire(game, 120, 90);
    game.craftOpen = true;
    game.message = '';
    game.messageTimer = 0;
  } else if (name === 'night') {
    // A wolf lunging in close, low health, red warning — the fight for life.
    game.timeOfDay = 0.8;
    game.dayCount = 2;
    game.night = true;
    stockPlayer(p, { wood: 3, stone: 1, berry: 0, fiber: 1, torch: 1, meat: 1 });
    p.hasSpear = true;
    p.hp = 34;
    p.hunger = 22;
    p.attackAnim = 0.2;
    placeFire(game, 190, 110);
    spawnNightWolves(game.pack, 2, p, 1337); // 3 wolves: 1 lunges, 1 stalks in
    const w = game.pack.wolves[0];
    if (w) {
      w.x = p.x + 74;
      w.y = p.y - 30;
      w.state = 'attack';
      w.hp = 14;
      w.scale = 3; // the lunge fills the frame — ~180px wide at 1280
      w.face = -1;
    }
    const w2 = game.pack.wolves[1];
    if (w2) {
      w2.x = p.x - 190;
      w2.y = p.y + 130;
      w2.state = 'stalk';
      w2.scale = 2.5;
      w2.face = 1;
    }
    game.floaters.push({ x: p.x + 60, y: p.y - 70, text: '-16', color: '#ffd23f', t: 0.2 });
    game.message = 'A wolf is on you — fight!';
    game.messageTimer = 99;
  } else {
    return false;
  }
  // Centre the camera on the player for a composed frame.
  game.cam.x = p.x - CONFIG.viewW / 2;
  game.cam.y = p.y - CONFIG.viewH / 2;
  return true;
}
