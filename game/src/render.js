// Sprout Siege — every pixel on screen. One file, one job: draw the
// garden, the crops at every stage, the pests, the gardener with the
// watering can, and all of the HUD, from the state and nothing else.

import {
  VIEW_W, VIEW_H, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON,
  PESTS, CAN_CAPACITY, BED_W, BED_H,
} from './config.js';
import { bedRect, seasonOf, waveOf } from './state.js';
import { barrelRect, endDayRect, seedCardRect } from './input.js';
import { clamp } from './rng.js';

// ---- palette ---------------------------------------------------------
const WOOD = '#6b4423';
const WOOD_DARK = '#4e2f16';
const CREAM = '#fff8e1';
const PANEL = '#fff3c4';
const INK = '#3a2410';
const GRASS_A = '#6db356';
const GRASS_B = '#5da24a';

// ---- helpers ---------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = WOOD;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the frame -------------------------------------------------------
export function render(ctx, state) {
  drawLawn(ctx, state);
  drawTopHud(ctx, state);
  drawCalendar(ctx, state);
  drawBeds(ctx, state);
  drawPests(ctx, state);
  drawParticles(ctx, state);
  drawBottomPanel(ctx, state);
  drawGardener(ctx, state);
  drawPopups(ctx, state);
  drawMessage(ctx, state);
  drawDayBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
  if (state.paused && state.screen === 'play') drawPaused(ctx, state);
}

function drawLawn(ctx, state) {
  const season = seasonOf(state);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mow stripes.
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) ctx.fillRect(i * 220, 100, 110, VIEW_H - 100);
  }
  // A picket fence along the top of the garden.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 100, VIEW_W, 8);
  for (let x = 20; x < VIEW_W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 100); ctx.lineTo(x + 14, 88); ctx.lineTo(x + 28, 100);
    ctx.lineTo(x + 28, 112); ctx.lineTo(x, 112);
    ctx.closePath();
    ctx.fill();
  }
  // Corner flowers, purely decorative.
  drawFlower(ctx, 60, 620, '#ff6b9d');
  drawFlower(ctx, 96, 660, '#ffd23e');
  drawFlower(ctx, 1220, 640, '#ff6b9d');
  drawFlower(ctx, 1180, 668, '#c58bff');
  // A lazy sun in the sky strip.
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath(); ctx.arc(1180, 34, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(90, 30, 14, 0, Math.PI * 2); ctx.arc(112, 26, 18, 0, Math.PI * 2); ctx.arc(134, 32, 13, 0, Math.PI * 2); ctx.fill();
}

function drawFlower(ctx, x, y, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 22); ctx.stroke();
}

// ---- top HUD: score, lives, wave, coins ------------------------------
function drawTopHud(ctx, state) {
  ctx.fillStyle = WOOD_DARK;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, 60, VIEW_W, 4);

  // Lives: hearts in the top-left corner.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 36 + i * 40, 32, 15, i < state.lives ? '#ff4d6d' : '#5a3a28');
  }
  text(ctx, 'LIVES', 150, 20, 11, '#d8b98a', 'left');
  text(ctx, `${state.lives} / 3`, 150, 44, 15, '#ffffff', 'left');

  // Score, dead centre and biggest on screen.
  text(ctx, 'SCORE', 640, 16, 13, '#ffd23e');
  text(ctx, String(state.score), 640, 42, 30, '#ffffff');
  if (state.combo > 1) {
    ctx.fillStyle = '#ff8c1a';
    rr(ctx, 742, 24, 92, 30, 15);
    ctx.fill();
    text(ctx, `COMBO x${state.combo}`, 788, 40, 15, '#ffffff');
  }

  // Wave (day) and coins on the right.
  text(ctx, `WAVE ${waveOf(state)}`, 1000, 32, 20, '#ffffff');
  drawCoin(ctx, 1108, 32, 13);
  text(ctx, String(state.coins), 1130, 32, 20, '#ffd23e', 'left');
}

function drawHeart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.3, y, x, y + s * 0.9);
  ctx.fill();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c89300';
  ctx.stroke();
  text(ctx, 'C', x, y + 1, r + 2, '#8a6400');
}

// ---- season calendar -------------------------------------------------
function drawCalendar(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 64, VIEW_W, 36);
  const season = seasonOf(state);
  text(ctx, `${season.name} · Year ${state.year}`, 84, 82, 15, '#ffffff', 'left');
  const bonus = CROPS[season.bonusCrop];
  text(ctx, `Bonus crop: ${bonus.name} pays DOUBLE`, 300, 82, 13, '#ffe27a', 'left');

  const cellW = 30, cellH = 24, gap = 4;
  const totalW = SEASONS.length * DAYS_PER_SEASON * (cellW + gap) - gap;
  let x = VIEW_W - totalW - 16;
  const y = 70;
  for (let s = 0; s < SEASONS.length; s++) {
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const isCurrent = s === state.seasonIndex && d === state.day;
      const isPast = s < state.seasonIndex || (s === state.seasonIndex && d < state.day);
      ctx.fillStyle = isCurrent ? '#ffffff' : isPast ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.16)';
      rr(ctx, x, y, cellW, cellH, 5);
      ctx.fill();
      if (isCurrent) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ff8c1a';
        ctx.stroke();
      }
      text(ctx, String(d), x + cellW / 2, y + cellH / 2 + 1, 12, isCurrent ? '#3a2410' : '#ffffff');
      x += cellW + gap;
    }
    x += 6;
  }
}

// ---- beds and crops --------------------------------------------------
function drawBeds(ctx, state) {
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    const r = bedRect(i);
    const shakeX = bed.shake > 0 ? Math.sin(state.time * 40) * 3 : 0;
    ctx.save();
    ctx.translate(shakeX, 0);
    // Soil.
    ctx.fillStyle = bed.water > 25 ? '#5d3319' : '#7a4a2b';
    rr(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4e2f16';
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 16, r.y + (f * r.h) / 4);
      ctx.lineTo(r.x + r.w - 16, r.y + (f * r.h) / 4);
      ctx.stroke();
    }
    // Moisture bar along the bed's bottom edge.
    if (bed.crop) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 14, r.y + r.h - 16, r.w - 28, 8, 4);
      ctx.fill();
      ctx.fillStyle = bed.water >= 25 ? '#4db2ff' : '#ff9d4d';
      rr(ctx, r.x + 14, r.y + r.h - 16, (r.w - 28) * clamp(bed.water / 100, 0, 1), 8, 4);
      ctx.fill();
      drawCrop(ctx, bed, r, state);
    } else {
      text(ctx, 'empty bed — plant a seed!', r.cx, r.cy, 14, 'rgba(255,248,225,0.75)');
    }
    // Ripe badge in the bed's top-right corner.
    if (bed.crop && bed.stage >= 3) {
      ctx.fillStyle = '#ff8c1a';
      rr(ctx, r.x + r.w - 78, r.y + 10, 66, 24, 12);
      ctx.fill();
      text(ctx, 'RIPE!', r.x + r.w - 45, r.y + 23, 13, '#ffffff');
    }
    // Flash when just planted or watered.
    if (bed.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${bed.flash * 0.5})`;
      rr(ctx, r.x, r.y, r.w, r.h, 16);
      ctx.fill();
    }
    // Hover / keyboard-cursor highlight.
    if (state.hoverBed === i || state.cursorBed === i) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffd23e';
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 18);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCrop(ctx, bed, r, state) {
  const def = CROPS[bed.crop];
  const cx = r.cx, baseY = r.y + r.h - 26;
  const sway = Math.sin(state.time * 2 + r.x) * 2;
  const ripePulse = bed.stage === 3 ? 1 + Math.sin(state.time * 5) * 0.05 : 1;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(ripePulse, ripePulse);
  if (bed.stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = def.seed;
    for (const dx of [-40, 0, 40]) {
      ctx.beginPath(); ctx.arc(dx, -4, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (bed.stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, -6, -6, 22, -0.5 + sway * 0.02, def.leaf);
    leaf(ctx, 6, -6, 22, 0.5 + sway * 0.02, def.leaf);
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
  } else if (bed.stage === 2) {
    // Growing: a bushy plant with one small fruit.
    drawBush(ctx, 0, 0, 34, def.leaf, sway);
    drawFruit(ctx, bed.crop, 0, -34, 11, def);
  } else {
    // Ripe: full plant, big fruit, ready to pick.
    drawBush(ctx, 0, 0, 46, def.leaf, sway);
    if (bed.crop === 'pumpkin') {
      drawFruit(ctx, 'pumpkin', 0, -18, 30, def);
    } else if (bed.crop === 'tomato') {
      drawFruit(ctx, 'tomato', -18, -30, 14, def);
      drawFruit(ctx, 'tomato', 16, -38, 14, def);
      drawFruit(ctx, 'tomato', 0, -18, 14, def);
    } else {
      drawFruit(ctx, 'carrot', -16, -26, 13, def);
      drawFruit(ctx, 'carrot', 14, -30, 13, def);
      drawFruit(ctx, 'carrot', 0, -14, 13, def);
    }
    // Sparkles on a ripe crop; the RIPE badge sits in the bed's corner.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-26, -52, 3, 0, Math.PI * 2); ctx.arc(24, -56, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Dry warning: a droplet with a cross when the crop is thirsty.
  if (bed.stage < 3 && bed.water < 25) {
    drawDroplet(ctx, r.x + r.w - 26, r.y + 24, '#ff9d4d');
    text(ctx, 'THIRSTY', r.x + r.w - 26, r.y + 46, 10, '#ffd23e');
  }
}

function drawBush(ctx, x, y, size, color, sway) {
  ctx.fillStyle = color;
  for (const [dx, dy, s] of [[-size * 0.4, -size * 0.3, size * 0.55], [size * 0.4, -size * 0.3, size * 0.55], [0, -size * 0.55, size * 0.6]]) {
    ctx.beginPath();
    ctx.arc(x + dx + sway, y + dy, s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFruit(ctx, crop, x, y, s, def) {
  if (crop === 'carrot') {
    // Orange root tip poking out of the soil with green tops.
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y - s * 0.4);
    ctx.lineTo(x + s * 0.5, y - s * 0.4);
    ctx.lineTo(x, y + s);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, x - 4, y - s * 0.4, s * 0.9, -0.4, def.leaf);
    leaf(ctx, x + 4, y - s * 0.4, s * 0.9, 0.4, def.leaf);
    return;
  }
  ctx.fillStyle = def.fruit;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.3, s * 0.28, 0, Math.PI * 2); ctx.fill();
  if (crop === 'pumpkin') {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (const off of [-s * 0.45, 0, s * 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x + off, y, s * 0.22, s * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + 6, y - s - 10, x + 12, y - s - 8); ctx.stroke();
  } else {
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.arc(x, y - s + 2, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDroplet(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.bezierCurveTo(x + 8, y + 2, x + 6, y + 10, x, y + 10);
  ctx.bezierCurveTo(x - 6, y + 10, x - 8, y + 2, x, y - 10);
  ctx.fill();
}

// ---- pests -----------------------------------------------------------
function drawPests(ctx, state) {
  for (const pest of state.pests) {
    const def = PESTS[pest.kind];
    const bob = Math.sin(pest.wobble) * 2;
    ctx.save();
    ctx.translate(pest.x, pest.y + bob);
    if (pest.flash > 0) ctx.globalAlpha = 0.55;
    if (pest.kind === 'aphid') {
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.belly;
      ctx.beginPath(); ctx.ellipse(0, 4, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-18, -20); ctx.moveTo(12, -10); ctx.lineTo(18, -20); ctx.stroke();
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath(); ctx.arc(pest.dir * 14, -4, 3, 0, Math.PI * 2); ctx.fill();
    } else if (pest.kind === 'slug') {
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.ellipse(0, 2, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.belly;
      ctx.beginPath(); ctx.ellipse(0, 8, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-18, -22); ctx.moveTo(-6, -8); ctx.lineTo(-8, -22); ctx.stroke();
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath(); ctx.arc(-18, -23, 3, 0, Math.PI * 2); ctx.arc(-8, -23, 3, 0, Math.PI * 2); ctx.fill();
      // HP pips: slugs take two squashes.
      for (let h = 0; h < pest.maxHp; h++) {
        ctx.fillStyle = h < pest.hp ? '#ff5252' : 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.arc(-8 + h * 16, -32, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Beetle: shiny dark shell.
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.belly;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-7, -6, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 3;
      for (const s of [-1, 0, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 10, 6); ctx.lineTo(s * 14, 16); ctx.stroke();
      }
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath(); ctx.arc(pest.dir * 16, -2, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ---- particles and popups --------------------------------------------
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.kind === 'drop') {
      drawDroplet(ctx, p.x, p.y, p.color);
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, p.text, p.x, p.y, 18, p.color || '#ffffff');
    ctx.globalAlpha = 1;
  }
}

// ---- bottom panel: seeds, tools, harvest, barrel, end day ------------
function drawBottomPanel(ctx, state) {
  ctx.fillStyle = WOOD_DARK;
  ctx.fillRect(0, 580, VIEW_W, 140);
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, 580, VIEW_W, 4);

  // Seed cards: the seed inventory, with key, cost and stock.
  text(ctx, 'SEEDS — click a card or press 1 / 2 / 3, then click a bed', 140, 592, 11, '#d8b98a', 'left');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const def = CROPS[CROP_ORDER[i]];
    const card = seedCardRect(i);
    const active = state.tool === 'plant' && state.plantCrop === def.key;
    ctx.fillStyle = active ? '#ffe27a' : PANEL;
    rr(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.lineWidth = active ? 4 : 2;
    ctx.strokeStyle = active ? '#ff8c1a' : WOOD;
    ctx.stroke();
    drawFruit(ctx, def.key, card.x + 26, card.y + 40, 13, def);
    text(ctx, def.name, card.x + 48, card.y + 22, 15, INK, 'left');
    text(ctx, `x${state.seeds[def.key]} · ${def.seedCost} coins`, card.x + 48, card.y + 44, 12, '#6b4423', 'left');
    text(ctx, `${def.points} pts · ${def.growSeconds}s`, card.x + 48, card.y + 62, 11, '#8a6d3b', 'left');
    ctx.fillStyle = WOOD_DARK;
    rr(ctx, card.x + card.w - 26, card.y + 6, 20, 20, 5);
    ctx.fill();
    text(ctx, String(i + 1), card.x + card.w - 16, card.y + 17, 12, '#ffffff');
  }

  // Tool buttons: water (4) and harvest (5).
  drawToolButton(ctx, 610, 596, 76, 76, state.tool === 'water', '4', 'WATER', '#4db2ff');
  drawToolButton(ctx, 692, 596, 76, 76, state.tool === 'harvest', '5', 'PICK', '#ff8c1a');

  // Harvest inventory: what the season has paid out so far.
  panel(ctx, 786, 596, 164, 76);
  text(ctx, 'HARVEST', 868, 610, 11, '#8a6d3b');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const def = CROPS[CROP_ORDER[i]];
    const x = 812 + i * 52;
    drawFruit(ctx, def.key, x, 648, 11, def);
    text(ctx, String(state.harvested[def.key]), x + 16, 648, 15, INK, 'left');
  }

  // Water barrel: click to refill the can.
  const barrel = barrelRect();
  ctx.fillStyle = '#8d6e63';
  rr(ctx, barrel.x, barrel.y, barrel.w, barrel.h, 10);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#5d4037';
  ctx.stroke();
  const fillH = (barrel.h - 16) * clamp(state.water / CAN_CAPACITY, 0, 1);
  ctx.fillStyle = '#4db2ff';
  rr(ctx, barrel.x + 8, barrel.y + barrel.h - 8 - fillH, barrel.w - 16, fillH, 6);
  ctx.fill();
  text(ctx, `CAN ${state.water}/${CAN_CAPACITY}`, barrel.x + barrel.w / 2, barrel.y - 12, 11, '#ffffff');
  text(ctx, 'BARREL', barrel.x + barrel.w / 2, barrel.y + barrel.h / 2 - 8, 12, '#ffffff');
  text(ctx, 'click: refill', barrel.x + barrel.w / 2, barrel.y + barrel.h / 2 + 12, 10, '#ffe0b2');

  // End Day button with the day timer.
  const end = endDayRect();
  ctx.fillStyle = '#2e7d32';
  rr(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1b5e20';
  ctx.stroke();
  text(ctx, 'END DAY', end.x + end.w / 2, end.y + 26, 16, '#ffffff');
  text(ctx, `N · ${Math.ceil(state.dayClock)}s left`, end.x + end.w / 2, end.y + 50, 12, '#c8e6c9');
  const dayFrac = clamp(state.dayClock / 45, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, end.x + 10, end.y + end.h - 12, end.w - 20, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  rr(ctx, end.x + 10, end.y + end.h - 12, (end.w - 20) * dayFrac, 6, 3);
  ctx.fill();
}

function drawToolButton(ctx, x, y, w, h, active, key, label, color) {
  ctx.fillStyle = active ? '#ffe27a' : PANEL;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.lineWidth = active ? 4 : 2;
  ctx.strokeStyle = active ? '#ff8c1a' : WOOD;
  ctx.stroke();
  if (label === 'WATER') {
    ctx.save();
    ctx.translate(x + w / 2, y + 34);
    ctx.fillStyle = color;
    rr(ctx, -16, -8, 32, 16, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -4); ctx.lineTo(26, -14); ctx.lineTo(28, -8); ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawDroplet(ctx, x + w / 2 + 14, y + 56, color);
  } else {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 34, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 18, 5, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, label, x + w / 2, y + h - 12, 11, INK);
  ctx.fillStyle = WOOD_DARK;
  rr(ctx, x + w - 24, y + 4, 20, 20, 5);
  ctx.fill();
  text(ctx, key, x + w - 14, y + 15, 12, '#ffffff');
}

// ---- the gardener, watering can in hand -------------------------------
function drawGardener(ctx, state) {
  if (state.screen !== 'play' || state.paused) return;
  const m = state.mouse;
  if (!m.inside) return;
  const x = m.x, y = m.y;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Body: overalls.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, x - 13, y - 6, 26, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#f4c89a';
  ctx.beginPath(); ctx.arc(x, y - 16, 13, 0, Math.PI * 2); ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(x, y - 24, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 26, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 11, y - 28, 22, 4);
  // Eyes.
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath(); ctx.arc(x - 5, y - 16, 1.8, 0, Math.PI * 2); ctx.arc(x + 5, y - 16, 1.8, 0, Math.PI * 2); ctx.fill();
  // Arm + watering can, always in hand.
  const watering = state.mouseDown;
  ctx.strokeStyle = '#f4c89a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 10, y + 2); ctx.lineTo(x + 26, y + 10); ctx.stroke();
  ctx.save();
  ctx.translate(x + 30, y + 12);
  ctx.rotate(watering ? -0.5 : -0.15);
  ctx.fillStyle = '#5aa9e6';
  rr(ctx, -12, -8, 24, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#3d8bc2';
  ctx.beginPath();
  ctx.moveTo(10, -4); ctx.lineTo(22, -12); ctx.lineTo(24, -7); ctx.lineTo(12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Water drops while the can is tipped.
  if (watering && state.tool === 'water') {
    for (let i = 0; i < 3; i++) {
      drawDroplet(ctx, x + 46 + i * 5, y + 26 + i * 9, '#4db2ff');
    }
  }
  // Tool label under the gardener.
  const label = state.tool === 'plant' ? `Plant ${CROPS[state.plantCrop].name}`
    : state.tool === 'harvest' ? 'Pick ripe crops' : 'Watering can';
  text(ctx, label, x, y + 52, 12, '#ffffff');
}

// ---- overlays ----------------------------------------------------------
function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  ctx.globalAlpha = clamp(state.messageTimer, 0, 1);
  const w = ctx.measureText(state.message).width + 40;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  rr(ctx, VIEW_W / 2 - 260, 540, 520, 34, 17);
  ctx.fill();
  text(ctx, state.message, VIEW_W / 2, 558, 15, '#ffffff');
  ctx.globalAlpha = 1;
}

function drawDayBanner(ctx, state) {
  if (state.dayBannerTimer <= 0 || !state.dayBanner) return;
  const a = clamp(state.dayBannerTimer, 0, 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, VIEW_W / 2 - 230, 240, 460, 84, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  rr(ctx, VIEW_W / 2 - 230, 240, 460, 84, 16);
  ctx.stroke();
  text(ctx, state.dayBanner, VIEW_W / 2, 272, 30, '#ffffff');
  text(ctx, state.dayBannerSub || '', VIEW_W / 2, 304, 15, '#ffe27a');
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,14,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 240, 110, 800, 420, 24);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = WOOD;
  ctx.stroke();
  text(ctx, 'SPROUT SIEGE', 640, 178, 64, '#2e7d32');
  text(ctx, 'an arcade gardening game', 640, 226, 22, '#6b4423');
  text(ctx, 'Plant seeds. Water them. Harvest before the pests do.', 640, 268, 17, INK);
  text(ctx, 'Squash aphids, slugs and beetles — combos pay more!', 640, 296, 17, INK);
  text(ctx, 'Each season doubles one crop. Watch the calendar!', 640, 324, 17, INK);
  // How to play, in one glance.
  const rows = [
    ['1 / 2 / 3', 'pick a seed, click an empty bed to plant it'],
    ['4  or  W', 'watering can — click a bed to water it'],
    ['5  or  H', 'trowel — click a ripe crop to harvest it'],
    ['Click pest', 'squash it before it eats your crop (costs a life!)'],
    ['N', 'end the day early   ·   P pause   ·   M sound'],
  ];
  let y = 356;
  for (const [key, desc] of rows) {
    ctx.fillStyle = WOOD_DARK;
    rr(ctx, 330, y - 13, 110, 24, 6);
    ctx.fill();
    text(ctx, key, 385, y, 13, '#ffffff');
    text(ctx, desc, 452, y, 15, INK, 'left');
    y += 30;
  }
  // Pulsing start prompt.
  const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO START', 640, 512, 22, '#e5382a');
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,5,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 330, 120, 620, 440, 24);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = WOOD;
  ctx.stroke();
  text(ctx, 'GAME OVER', 640, 178, 52, '#e5382a');
  text(ctx, state.overReason || 'The pests ate the garden.', 640, 222, 17, INK);
  text(ctx, 'FINAL SCORE', 640, 272, 16, '#8a6d3b');
  text(ctx, String(state.score), 640, 318, 56, '#2e7d32');
  const stats = [
    `Days survived: ${waveOf(state)}  ·  Season: ${seasonOf(state).name} Year ${state.year}`,
    `Crops harvested: ${state.harvestedTotal}  ·  Pests squashed: ${state.squashedTotal}`,
    `Crops eaten: ${state.eatenTotal}  ·  Best combo: x${state.bestCombo}`,
  ];
  let y = 380;
  for (const s of stats) {
    text(ctx, s, 640, y, 16, INK);
    y += 28;
  }
  const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R TO PLAY AGAIN', 640, 512, 20, '#e5382a');
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED — press P to resume', 640, 360, 30, '#ffffff');
}
