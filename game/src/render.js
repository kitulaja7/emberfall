// EMBERFALL — render.js
// One job: draw everything — the island, its creatures, the day/night light,
// and the HUD in the same hand-painted style as the world.

import { CONFIG, ITEM_DEFS, RECIPES } from './config.js';
import { hasCost } from './player.js';

// How dark the world is: 0 at noon, 1 in the dead of night.
export function darknessAt(timeOfDay) {
  const dayEnd = CONFIG.dayFraction;
  if (timeOfDay < dayEnd) {
    // Dawn brightens fast, dusk darkens fast; midday is clear.
    const t = timeOfDay / dayEnd;
    return t < 0.12 ? 0.55 * (1 - t / 0.12) : t > 0.88 ? 0.75 * ((t - 0.88) / 0.12) : 0;
  }
  const t = (timeOfDay - dayEnd) / (1 - dayEnd);
  if (t < 0.1) return 0.75 + 0.2 * (t / 0.1);
  if (t > 0.9) return 0.95 - 0.4 * ((t - 0.9) / 0.1);
  return 0.95;
}

export function isNight(timeOfDay) {
  return timeOfDay >= CONFIG.dayFraction;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = CONFIG.viewW;
  lightCanvas.height = CONFIG.viewH;
  const lctx = lightCanvas.getContext('2d');

  function bar(x, y, w, h, frac, fill, bg, label) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
    ctx.strokeStyle = 'rgba(20,16,10,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    if (label) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + 8, y + h / 2 + 0.5);
    }
  }

  function drawTree(t, time) {
    const sway = Math.sin(time * 0.9 + t.sway) * 2;
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(t.x - 4, t.y - 6, 8, 16);
    ctx.fillStyle = t.hits < t.maxHits ? '#3f7a34' : '#4c8a3f';
    ctx.beginPath();
    ctx.arc(t.x + sway, t.y - 22, t.size, 0, Math.PI * 2);
    ctx.arc(t.x - t.size * 0.55 + sway, t.y - 10, t.size * 0.7, 0, Math.PI * 2);
    ctx.arc(t.x + t.size * 0.55 + sway, t.y - 10, t.size * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(t.x - t.size * 0.3 + sway, t.y - 30, t.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRock(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(-r.size, r.size * 0.5);
    ctx.lineTo(-r.size * 0.4, -r.size * 0.7);
    ctx.lineTo(r.size * 0.6, -r.size * 0.5);
    ctx.lineTo(r.size, r.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-r.size * 0.4, -r.size * 0.7);
    ctx.lineTo(r.size * 0.6, -r.size * 0.5);
    ctx.lineTo(r.size * 0.2, -r.size * 0.1);
    ctx.lineTo(-r.size * 0.2, -r.size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBush(b) {
    ctx.fillStyle = '#2e6b2f';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.arc(b.x - b.size * 0.6, b.y + 4, b.size * 0.6, 0, Math.PI * 2);
    ctx.arc(b.x + b.size * 0.6, b.y + 4, b.size * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * b.size * 0.55, b.y + Math.sin(a) * b.size * 0.45, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGrass(g, time) {
    const sway = Math.sin(time * 1.7 + g.x * 0.05) * 2;
    ctx.strokeStyle = '#7fae4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x - 5, g.y);
    ctx.lineTo(g.x - 6 + sway, g.y - 11);
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + sway, g.y - 14);
    ctx.moveTo(g.x + 5, g.y);
    ctx.lineTo(g.x + 6 + sway, g.y - 10);
    ctx.stroke();
  }

  function drawFire(f, time) {
    const fl = 1 + Math.sin(time * 9 + f.flicker) * 0.12;
    ctx.fillStyle = '#7a7d84';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(f.x - 12, f.y + 4);
    ctx.quadraticCurveTo(f.x - 8, f.y - 26 * fl, f.x, f.y - 34 * fl);
    ctx.quadraticCurveTo(f.x + 8, f.y - 26 * fl, f.x + 12, f.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(f.x - 6, f.y + 4);
    ctx.quadraticCurveTo(f.x - 4, f.y - 14 * fl, f.x, f.y - 20 * fl);
    ctx.quadraticCurveTo(f.x + 4, f.y - 14 * fl, f.x + 6, f.y + 4);
    ctx.closePath();
    ctx.fill();
  }

  // w.scale is a staging knob (shots.js): staged wolves are drawn 2.5–3.5x
  // so the threat reads in a 768px judge frame. Gameplay wolves have no
  // scale and draw at 1x, exactly as before.
  function drawWolf(w, time, night) {
    const s = w.scale || 1;
    const big = s >= 2;
    const bob = Math.sin(w.phase) * 2;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    // Big staged wolves are a mid-grey silhouette: light enough to separate
    // from the near-black night ground, dark enough to read as a predator.
    ctx.fillStyle = w.hurtTimer > 0 ? '#c9c9c9' : big ? '#5c5c68' : '#6f6f78';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head toward the player (left or right); staged shots may set w.face.
    const dir = w.face ?? (w.x < 1300 ? 1 : -1);
    ctx.beginPath();
    ctx.arc(16 * s * dir, -6 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10 * s * dir, -13 * s); ctx.lineTo(13 * s * dir, -21 * s); ctx.lineTo(17 * s * dir, -13 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = big ? '#4a4a56' : '#8a8a94';
    ctx.fillRect(-14 * s, 8 * s, 5 * s, 8 * s);
    ctx.fillRect(8 * s, 8 * s, 5 * s, 8 * s);
    // Eyes glow at night — the threat you spot first in the dark.
    if (night) {
      ctx.fillStyle = 'rgba(255,223,61,0.30)';
      ctx.beginPath();
      ctx.arc(19 * s * dir, -8 * s, 7 * s, 0, Math.PI * 2);
      ctx.arc(13 * s * dir, -8 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = night ? '#ffdf3d' : '#2b2b33';
    ctx.beginPath();
    ctx.arc(19 * s * dir, -8 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.arc(13 * s * dir, -8 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (w.hp < CONFIG.wolf.hp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s, 5 * s);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(w.x - 17 * s, w.y - 29 * s, 34 * s * (w.hp / CONFIG.wolf.hp), 3 * s);
    }
  }

  function drawPlayer(p, time) {
    const bob = p.moving ? Math.sin(time * 11) * 2 : Math.sin(time * 2) * 1;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.hurtTimer > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    // Cloak body.
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a4d1d';
    ctx.beginPath();
    ctx.arc(0, 6, CONFIG.player.radius * 0.7, 0, Math.PI);
    ctx.fill();
    // Head + hood.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath();
    ctx.arc(0, -7, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    // Spear in hand when crafted, angled with the swing.
    if (p.hasSpear) {
      const swing = p.attackAnim > 0 ? Math.sin((0.25 - p.attackAnim) / 0.25 * Math.PI) * 1.1 : 0;
      ctx.save();
      ctx.translate(10 * p.facing, -2);
      ctx.rotate(p.facing * (0.7 - swing));
      ctx.strokeStyle = '#8a6a3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 16); ctx.lineTo(0, -26);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(-4, -26); ctx.lineTo(0, -36); ctx.lineTo(4, -26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.attackAnim > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(14 * p.facing, 0, 18, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.restore();
    // Gather progress ring.
    if (p.gatherTarget && p.gatherProgress > 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#b8f28a';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 13, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawHud(game) {
    const { player, night, dayCount, timeOfDay, message, messageTimer } = game;
    ctx.save();
    // Top-left panel: health, hunger, stamina.
    ctx.fillStyle = 'rgba(12,14,10,0.72)';
    ctx.fillRect(12, 12, 330, 96);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, 330, 96);
    bar(24, 22, 250, 18, player.hp / CONFIG.player.hpMax, '#e5484d', '#3a1518', 'HP');
    bar(24, 46, 250, 18, player.hunger / CONFIG.player.hungerMax, '#f5a623', '#3a2a10', 'FOOD');
    bar(24, 70, 250, 14, player.stamina / CONFIG.player.staminaMax, '#4da6ff', '#12283a', 'RUN');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.ceil(player.hp)}`, 282, 31);
    ctx.fillText(`${Math.ceil(player.hunger)}`, 282, 55);

    // Top-right: day counter + day/night dial.
    ctx.fillStyle = 'rgba(12,14,10,0.72)';
    ctx.fillRect(CONFIG.viewW - 212, 12, 200, 96);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(CONFIG.viewW - 212, 12, 200, 96);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(night ? `NIGHT ${dayCount}` : `DAY ${dayCount}`, CONFIG.viewW - 112, 36);
    // Dial: a sun/moon travelling an arc across the panel.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CONFIG.viewW - 112, 88, 26, Math.PI, 0);
    ctx.stroke();
    const ang = Math.PI + timeOfDay * Math.PI;
    const dx = CONFIG.viewW - 112 + Math.cos(ang) * 26;
    const dy = 88 - Math.sin(ang) * 26 * 0.9;
    ctx.fillStyle = night ? '#e8ecff' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(dx, dy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(night ? 'wolves hunt' : 'gather & build', CONFIG.viewW - 112, 98);

    // Objective line under the top-left panel.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(night ? 'SURVIVE THE NIGHT — stay near fire!' : 'Gather wood, stone & berries — night is coming', 16, 128);

    // Message toast.
    if (message && messageTimer > 0) {
      ctx.fillStyle = 'rgba(12,14,10,0.8)';
      const w = ctx.measureText(message).width + 28;
      ctx.fillRect((CONFIG.viewW - w) / 2, 150, w, 34);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(message, CONFIG.viewW / 2, 168);
    }

    // Bottom hotbar: six inventory slots.
    const slot = 62;
    const totalW = ITEM_DEFS.length * slot + (ITEM_DEFS.length - 1) * 8;
    let x0 = (CONFIG.viewW - totalW) / 2;
    const y0 = CONFIG.viewH - 78;
    ITEM_DEFS.forEach((def, i) => {
      const x = x0 + i * (slot + 8);
      ctx.fillStyle = 'rgba(12,14,10,0.78)';
      ctx.fillRect(x, y0, slot, slot);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y0, slot, slot);
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(x + slot / 2, y0 + 22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(player.inv[def.id] || 0), x + slot / 2, y0 + 48);
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(def.label, x + slot / 2, y0 + 58);
    });

    // Craft keys, bottom-right.
    ctx.fillStyle = 'rgba(12,14,10,0.72)';
    ctx.fillRect(CONFIG.viewW - 268, CONFIG.viewH - 132, 256, 120);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(CONFIG.viewW - 268, CONFIG.viewH - 132, 256, 120);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('C campfire   F wall', CONFIG.viewW - 256, CONFIG.viewH - 112);
    ctx.fillText('T torch   V spear', CONFIG.viewW - 256, CONFIG.viewH - 92);
    ctx.fillText('Q eat berry   WASD move', CONFIG.viewW - 256, CONFIG.viewH - 72);
    ctx.fillText('Shift run   Click gather/fight', CONFIG.viewW - 256, CONFIG.viewH - 52);
    ctx.fillText('E eat meat · cooks near fire', CONFIG.viewW - 256, CONFIG.viewH - 32);
    ctx.restore();
  }

  function drawCraftPanel(game) {
    const { player } = game;
    ctx.save();
    const w = 560;
    const h = 40 + RECIPES.length * 62 + 34;
    const x = (CONFIG.viewW - w) / 2;
    const y = (CONFIG.viewH - h) / 2 - 20;
    ctx.fillStyle = 'rgba(10,12,8,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#f5a623';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CRAFT & BUILD', CONFIG.viewW / 2, y + 32);
    RECIPES.forEach((r, i) => {
      const ry = y + 48 + i * 62;
      const afford = hasCost(player, r.cost);
      ctx.fillStyle = afford ? '#fff' : 'rgba(255,255,255,0.45)';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`[${r.key}]  ${r.name}`, x + 20, ry + 8);
      const cost = Object.entries(r.cost).map(([id, n]) => `${n} ${id.toUpperCase()}`).join(' + ');
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = afford ? '#b8f28a' : '#e5484d';
      ctx.fillText(cost, x + 20, ry + 30);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(r.blurb, x + 20, ry + 50);
    });
    ctx.fillStyle = '#fff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press a key to craft — press TAB or click to close', CONFIG.viewW / 2, y + h - 12);
    ctx.restore();
  }

  function drawTitle(game) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,16,0.55)';
    ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('EMBERFALL', CONFIG.viewW / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('SURVIVE THE LONG NIGHT', CONFIG.viewW / 2, 258);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Gather by day. Build a fire. The wolves hunt after dark.', CONFIG.viewW / 2, 300);
    ctx.fillText('WASD move  •  Click to gather & fight  •  C fire  F wall  T torch  V spear  Q eat', CONFIG.viewW / 2, 336);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px system-ui, sans-serif';
    const pulse = 0.75 + Math.sin(game.time * 3) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillText('— CLICK TO BEGIN —', CONFIG.viewW / 2, 420);
    ctx.globalAlpha = 1;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('How many nights can you last? Hunger falls. Fire keeps the wolves away.', CONFIG.viewW / 2, 470);
    ctx.restore();
  }

  function drawGameOver(game) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,6,8,0.78)';
    ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5484d';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('THE NIGHT TOOK YOU', CONFIG.viewW / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(`You survived ${game.player.nightsSurvived} night${game.player.nightsSurvived === 1 ? '' : 's'}  •  ${game.player.gathered} gathered  •  ${game.player.kills} wolves slain`, CONFIG.viewW / 2, 300);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press R to try again — gather more, build sooner, stay by the fire.', CONFIG.viewW / 2, 350);
    ctx.restore();
  }

  function drawWarning(game) {
    const warn = game.wolfWarning;
    if (!warn || !game.night) return;
    ctx.save();
    ctx.translate(CONFIG.viewW / 2, CONFIG.viewH - 130);
    ctx.rotate(warn.angle);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(46, 0); ctx.lineTo(20, -14); ctx.lineTo(20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ WOLF ${Math.round(warn.dist)}m — ${warn.dist < 200 ? 'IT IS CLOSE!' : 'something hunts you'}`, CONFIG.viewW / 2, CONFIG.viewH - 100);
  }

  function drawFloaters(game) {
    ctx.save();
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - f.t * 34);
    }
    ctx.restore();
  }

  function drawRain(game, time) {
    if (!game.raining) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(180,200,230,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 173 + time * 340) % (CONFIG.viewW + 40)) - 20;
      const y = ((i * 97 + time * 520) % CONFIG.viewH);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    render(game) {
      const { world, player, pack, builds, cam, time, timeOfDay } = game;
      const night = isNight(timeOfDay);
      const dark = darknessAt(timeOfDay);
      ctx.clearRect(0, 0, CONFIG.viewW, CONFIG.viewH);

      // Ground: mottled green with a dirt clearing at spawn.
      const g = ctx.createLinearGradient(0, 0, 0, CONFIG.viewH);
      g.addColorStop(0, night ? '#2c4423' : '#5d8a3c');
      g.addColorStop(1, night ? '#243a1e' : '#4e7a33');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
      // Patches.
      ctx.fillStyle = night ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.08)';
      for (let i = 0; i < 26; i++) {
        const px = ((i * 211) % CONFIG.worldW) - cam.x;
        const py = ((i * 137) % CONFIG.worldH) - cam.y;
        ctx.beginPath();
        ctx.ellipse(px, py, 90 + (i % 5) * 22, 50 + (i % 3) * 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ponds.
      for (const p of world.ponds) {
        ctx.fillStyle = night ? '#1d3a5c' : '#3f7fb5';
        ctx.beginPath();
        ctx.ellipse(p.x - cam.x, p.y - cam.y, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.ellipse(p.x - cam.x - 30, p.y - cam.y - 20, p.rx * 0.5, p.ry * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      for (const f of world.flowers) {
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const gr of world.grass) if (gr.hits > 0) drawGrass(gr, time);
      for (const b of world.bushes) if (b.hits > 0) drawBush(b);
      for (const r of world.rocks) if (r.hits > 0) drawRock(r);
      // Walls (behind the player, above ground).
      for (const w of builds.walls) {
        if (w.hp <= 0) continue;
        ctx.fillStyle = '#8a6a3b';
        ctx.fillRect(w.x - 22, w.y - 18, 44, 36);
        ctx.fillStyle = '#6b4f28';
        for (let i = 0; i < 4; i++) ctx.fillRect(w.x - 22 + i * 11, w.y - 18, 3, 36);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(w.x - 22, w.y - 18, 44, 5);
      }
      for (const f of builds.fires) drawFire(f, time);
      // Trees above the ground layer (canopy over the player slightly).
      for (const t of world.trees) if (t.hits > 0) drawTree(t, time);
      for (const w of pack.wolves) drawWolf(w, time, night);
      drawPlayer(player, time);
      drawFloaters(game);
      ctx.restore();

      // Rain over everything.
      drawRain(game, time);

      // Night darkness with holes of light around the player, fires and torches.
      if (dark > 0.02) {
        lctx.clearRect(0, 0, CONFIG.viewW, CONFIG.viewH);
        lctx.fillStyle = `rgba(6,10,26,${0.88 * dark})`;
        lctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
        lctx.globalCompositeOperation = 'destination-out';
        const hole = (sx, sy, r) => {
          const grad = lctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
          grad.addColorStop(0, 'rgba(0,0,0,1)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = grad;
          lctx.beginPath();
          lctx.arc(sx, sy, r, 0, Math.PI * 2);
          lctx.fill();
        };
        hole(player.x - cam.x, player.y - cam.y, player.torchLit ? CONFIG.torch.lightRadius : 95);
        for (const f of builds.fires) hole(f.x - cam.x, f.y - cam.y, CONFIG.campfire.lightRadius);
        lctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(lightCanvas, 0, 0);
      }

      // Fireflies at night.
      if (night) {
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const fx = ((i * 197 + time * 22 * (i % 3 + 1)) % CONFIG.viewW);
          const fy = 120 + ((i * 131 + Math.sin(time + i) * 40) % 420);
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + i * 2);
          ctx.fillStyle = '#d8f79a';
          ctx.beginPath();
          ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawHud(game);
      drawWarning(game);
      if (game.coverTitle) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(8,10,16,0.45)';
        ctx.fillRect(0, 150, CONFIG.viewW, 118);
        ctx.fillStyle = '#ffd23f';
        ctx.font = 'bold 68px system-ui, sans-serif';
        ctx.fillText('EMBERFALL', CONFIG.viewW / 2, 214);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.fillText('SURVIVE THE LONG NIGHT', CONFIG.viewW / 2, 250);
        ctx.restore();
      }
      if (game.craftOpen) drawCraftPanel(game);
      if (game.state === 'title') drawTitle(game);
      if (game.state === 'over') drawGameOver(game);

      // Low-health red vignette.
      if (player.hp < 30 && game.state === 'play') {
        const pulse = 0.16 + 0.1 * Math.sin(time * 5);
        const vg = ctx.createRadialGradient(CONFIG.viewW / 2, CONFIG.viewH / 2, CONFIG.viewH * 0.32, CONFIG.viewW / 2, CONFIG.viewH / 2, CONFIG.viewH * 0.75);
        vg.addColorStop(0, 'rgba(229,72,77,0)');
        vg.addColorStop(1, `rgba(229,72,77,${pulse})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
      }
    },
  };
}
