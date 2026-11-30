// EMBERFALL — config.js
// One job: every tunable number, key binding and crafting recipe in one place.

export const CONFIG = {
  viewW: 1280,
  viewH: 720,
  worldW: 2600,
  worldH: 1800,

  // A full day is 100 seconds of play: 55 s of daylight, 45 s of night.
  dayLengthSec: 100,
  dayFraction: 0.55,

  player: {
    radius: 16,
    walkSpeed: 175,
    runSpeed: 265,
    staminaMax: 100,
    staminaDrain: 26, // per second while running
    staminaRegen: 16,
    hpMax: 100,
    hungerMax: 100,
    hungerDrainPerSec: 0.55, // ~3 minutes from full to empty
    starveDps: 4,
    gatherRange: 110,
    attackRange: 78,
    attackCooldownSec: 0.45,
    spearDamage: 16,
    fistDamage: 7,
  },

  wolf: {
    radius: 15,
    hp: 30,
    speed: 150,
    stalkDistance: 260,
    attackRange: 34,
    biteDamage: 9,
    biteCooldownSec: 1.1,
    fireFearRadius: 210, // a lit campfire keeps wolves this far away
    spawnPerNight: 2, // plus one more each night after the first
  },

  campfire: {
    lightRadius: 240,
    cookRadius: 120,
    buildCost: { wood: 5, stone: 3 },
  },

  wall: {
    buildCost: { wood: 4 },
    hp: 60,
    size: 44,
  },

  torch: {
    craftCost: { fiber: 2, wood: 1 },
    lightRadius: 150,
  },

  spear: {
    craftCost: { wood: 3, stone: 2 },
  },

  gather: {
    treeHits: 3, treeWood: 3, treeTimeSec: 0.55,
    rockHits: 3, rockStone: 3, rockTimeSec: 0.55,
    bushHits: 2, bushBerries: 3, bushTimeSec: 0.4,
    grassHits: 1, grassFiber: 2, grassTimeSec: 0.3,
  },

  food: {
    berryHunger: 26,
    meatHunger: 42,
    cookedMeatHunger: 65,
  },

  keys: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    run: ['ShiftLeft', 'ShiftRight'],
    eat: ['KeyQ'],
    campfire: ['KeyC'],
    wall: ['KeyF'],
    torch: ['KeyT'],
    spear: ['KeyV'],
    restart: ['KeyR'],
  },
};

// Crafting recipes shown in the craft panel (key, name, cost, what it does).
export const RECIPES = [
  { key: 'C', name: 'CAMPFIRE', cost: { wood: 5, stone: 3 }, blurb: 'Light + warmth. Wolves will not come close. Cook meat near it.' },
  { key: 'F', name: 'WOOD WALL', cost: { wood: 4 }, blurb: 'A barricade. Wolves must chew through it first.' },
  { key: 'T', name: 'TORCH', cost: { fiber: 2, wood: 1 }, blurb: 'Carry your own light into the dark.' },
  { key: 'V', name: 'SPEAR', cost: { wood: 3, stone: 2 }, blurb: 'Long reach, heavy hits. Without it you fight bare-handed.' },
  { key: 'Q', name: 'EAT BERRY', cost: { berry: 1 }, blurb: '+26 hunger. Meat (from wolves) feeds you more.' },
];

export const ITEM_DEFS = [
  { id: 'wood', label: 'WOOD', color: '#b07a3e' },
  { id: 'stone', label: 'STONE', color: '#9aa0a8' },
  { id: 'berry', label: 'BERRY', color: '#e5484d' },
  { id: 'fiber', label: 'FIBER', color: '#c9b458' },
  { id: 'torch', label: 'TORCH', color: '#f5a623' },
  { id: 'meat', label: 'MEAT', color: '#c96f4a' },
];
