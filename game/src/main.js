// EMBERFALL — main.js
// One job: boot the game, run the loop, own the day/night clock, the camera,
// and turn key presses and clicks into the actions the other files define.

import { CONFIG } from './config.js';
import { generateWorld } from './world.js';
import { createPlayer, updatePlayer, hurtPlayer, eatBerry, eatMeat, isDead } from './player.js';
import { createWolfPack, spawnNightWolves, updateWolves, wolfWarning } from './wolves.js';
import { createBuilds, clickWorld, updateGather, tryBuildCampfire, tryBuildWall, tryCraftTorch, tryCraftSpear, cookNearFire } from './crafting.js';
import { createRenderer, isNight } from './render.js';
import { createInput } from './input.js';
import { createSfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.viewW;
canvas.height = CONFIG.viewH;

const input = createInput(canvas);
const sfx = createSfx();
const renderer = createRenderer(canvas);

function newGame() {
  return {
    state: 'title', // title -> play -> over
    world: generateWorld(20261201),
    player: createPlayer(),
    pack: createWolfPack(),
    builds: createBuilds(),
    floaters: [],
    cam: { x: 0, y: 0 },
    time: 0,
    timeOfDay: 0.06, // just after dawn
    dayCount: 1,
    night: false,
    raining: false,
    craftOpen: false,
    coverTitle: false,
    message: '',
    messageTimer: 0,
    sfx,
  };
}

let game = newGame();

function showMessage(text, secs = 3) {
  game.message = text;
  game.messageTimer = secs;
}

function startPlay() {
  game.state = 'play';
  showMessage('Gather wood, stone & berries — night is coming', 4);
}

// Dusk: the pack arrives. Dawn: count the survived night, clear the pack.
function advanceClock(dt) {
  const wasNight = game.night;
  game.timeOfDay += dt / CONFIG.dayLengthSec;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.dayCount += 1;
  }
  game.night = isNight(game.timeOfDay);
  if (game.night && !wasNight) {
    spawnNightWolves(game.pack, game.dayCount, game.player, 20261201);
    showMessage(`NIGHT ${game.dayCount} — wolves are hunting`, 4);
    sfx('night');
  } else if (!game.night && wasNight) {
    game.player.nightsSurvived += 1;
    game.pack.wolves = [];
    showMessage(`You survived night ${game.player.nightsSurvived}! Day ${game.dayCount} dawns.`, 4);
    sfx('dawn');
  }
}

function updateCamera() {
  const p = game.player;
  const tx = p.x - CONFIG.viewW / 2;
  const ty = p.y - CONFIG.viewH / 2;
  game.cam.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.viewW, tx));
  game.cam.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.viewH, ty));
}

function handleKeys() {
  const k = CONFIG.keys;
  if (input.pressed(['Tab', 'KeyB'])) {
    game.craftOpen = !game.craftOpen;
    input.consumePressed();
  }
  if (input.pressed(k.campfire) && !game.craftOpen) showMessage(tryBuildCampfire(game));
  if (input.pressed(k.wall) && !game.craftOpen) showMessage(tryBuildWall(game));
  if (input.pressed(k.torch)) {
    if (game.player.inv.torch > 0) {
      game.player.torchLit = !game.player.torchLit;
      showMessage(game.player.torchLit ? 'Torch lit' : 'Torch doused');
    } else {
      showMessage(tryCraftTorch(game));
    }
  }
  if (input.pressed(k.spear)) showMessage(tryCraftSpear(game));
  if (input.pressed(k.eat)) {
    if (eatBerry(game.player)) { showMessage('Ate a berry (+26 hunger)'); sfx('eat'); }
    else showMessage('No berries — pick them from red bushes');
  }
  if (input.pressed(['KeyE'])) {
    if (eatMeat(game.player, false)) { showMessage('Ate meat (+42 hunger)'); sfx('eat'); }
    else showMessage('No meat — slay a wolf, or cook it by the fire');
  }
  if (input.pressed(k.restart) && game.state === 'over') {
    game = newGame();
    game.state = 'play';
    showMessage('A new dawn. Survive it.', 3);
  }
}

function update(dt) {
  game.time += dt;
  game.messageTimer = Math.max(0, game.messageTimer - dt);
  for (const f of game.floaters) f.t += dt;
  game.floaters = game.floaters.filter((f) => f.t < 1.1);

  if (game.state !== 'play') {
    // The game-over screen still listens for R (restart).
    if (game.state === 'over' && input.pressed(CONFIG.keys.restart)) {
      game = newGame();
      game.state = 'play';
      showMessage('A new dawn. Survive it.', 3);
    }
    input.consumePressed();
    return;
  }
  advanceClock(dt);
  updatePlayer(game.player, input, dt, game.world);
  // Death can come from starvation as well as from a bite: check it here.
  if (isDead(game.player)) {
    game.state = 'over';
    sfx('hurt');
    return;
  }
  updateGather(game, dt);
  cookNearFire(game, dt);
  updateWolves(game.pack, dt, game.player, game.builds.fires, game.builds.walls, (dmg) => {
    if (hurtPlayer(game.player, dmg)) {
      game.state = 'over';
      sfx('hurt');
    } else {
      sfx('hurt');
    }
  });
  game.wolfWarning = wolfWarning(game.pack, game.player);
  game.raining = !game.night && Math.sin(game.dayCount * 7.3 + game.timeOfDay * 9) > 0.55;
  handleKeys();

  const click = input.consumeClick();
  if (click) {
    const wx = click.x + game.cam.x;
    const wy = click.y + game.cam.y;
    clickWorld(game, wx, wy);
  }
  input.consumePressed();
  updateCamera();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0);
  frame.last = now;
  update(dt);
  window.__emberfall = game; // keep the debug handle on the live object
  renderer.render(game);
  requestAnimationFrame(frame);
}

// Staged screenshot mode: ?shot=cover|day|craft|night — a fixed scene, no
// simulation, so the frame is exactly the one the maker composed.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  if (stageShot(game, shot)) {
    game.state = 'play';
    // Freeze the simulation; only the flame flicker (render time) moves.
    const frozen = game;
    const tick = (now) => {
      frozen.time = (now || 0) / 1000;
      renderer.render(frozen);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    requestAnimationFrame(frame);
  }
} else {
  const click = (e) => {
    if (game.state === 'title') startPlay();
    else if (game.state === 'over') { game = newGame(); game.state = 'play'; }
  };
  canvas.addEventListener('click', click);
  requestAnimationFrame(frame);
}

// For automated checks: window.__emberfall exposes the live game state.
window.__emberfall = game;
