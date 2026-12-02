// Sprout Siege — crops: planting, watering, growing, harvesting.
// One file, one job: everything that happens inside a garden bed.

import {
  CROPS, CROP_ORDER, WATER_PER_USE, WATER_DRAIN_PER_SECOND, WATERED_AT,
} from './config.js';
import { clamp } from './rng.js';
import { addScore, bedRect, bumpCombo, seasonBonusCrop, showMessage } from './state.js';
import { sfx } from './audio.js';

export function cropDef(key) {
  return CROPS[key];
}

// Stage from growth 0..1: 0 seed, 1 sprout, 2 growing, 3 ripe.
export function stageOf(growth) {
  if (growth >= 1) return 3;
  if (growth >= 0.66) return 2;
  if (growth >= 0.3) return 1;
  return 0;
}

export function plantCrop(state, bedIndex, cropKey) {
  const bed = state.beds[bedIndex];
  const def = CROPS[cropKey];
  if (!def) return false;
  if (bed.crop) { showMessage(state, 'That bed is already planted!'); sfx.denied(); return false; }
  if (state.seeds[cropKey] <= 0) { showMessage(state, `No ${def.name} seeds left — harvest to earn coins!`); sfx.denied(); return false; }
  if (state.coins < def.seedCost) { showMessage(state, `Need ${def.seedCost} coins for ${def.name} seeds`); sfx.denied(); return false; }
  state.seeds[cropKey] -= 1;
  state.coins -= def.seedCost;
  bed.crop = cropKey;
  bed.growth = 0;
  bed.stage = 0;
  bed.water = 0;
  bed.flash = 0.5;
  sfx.plant();
  return true;
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) { showMessage(state, 'Nothing planted there yet — plant a seed first!'); sfx.denied(); return false; }
  if (state.water < WATER_PER_USE) { showMessage(state, 'Can is empty! Click the barrel to refill.'); sfx.denied(); return false; }
  if (bed.water >= 100) { showMessage(state, 'That bed is soaked already.'); return false; }
  state.water -= WATER_PER_USE;
  bed.water = clamp(bed.water + 34, 0, 100);
  bed.flash = 0.4;
  spawnWaterDrops(state, bedIndex);
  sfx.water();
  return true;
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop || bed.stage < 3) return false;
  const def = CROPS[bed.crop];
  const isBonus = seasonBonusCrop(state) === bed.crop;
  const base = def.points * (isBonus ? 2 : 1);
  const rect = bedRect(bedIndex);
  bumpCombo(state);
  addScore(state, base, rect.cx, rect.cy - 30, isBonus ? 'SEASON x2!' : '');
  state.coins += def.coins;
  state.harvested[bed.crop] += 1;
  state.harvestedTotal += 1;
  spawnHarvestBurst(state, bedIndex, def.fruit);
  bed.crop = null;
  bed.growth = 0;
  bed.stage = 0;
  bed.water = 0;
  sfx.harvest();
  return true;
}

// Growth ticks in real time, but only while the bed is watered — water
// and soil carry between days, so a watered bed keeps working.
export function tickCrops(state, dt) {
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    if (bed.flash > 0) bed.flash -= dt;
    if (bed.shake > 0) bed.shake -= dt;
    if (!bed.crop) continue;
    if (bed.water > 0) {
      bed.water = clamp(bed.water - WATER_DRAIN_PER_SECOND * dt, 0, 100);
      if (bed.water >= WATERED_AT && bed.stage < 3) {
        const def = CROPS[bed.crop];
        bed.growth = clamp(bed.growth + dt / def.growSeconds, 0, 1);
        const next = stageOf(bed.growth);
        if (next > bed.stage) {
          bed.stage = next;
          spawnGrowPuff(state, i);
        }
      }
    }
  }
}

function spawnWaterDrops(state, bedIndex) {
  const r = bedRect(bedIndex);
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      kind: 'drop',
      x: r.cx + (state.rng() - 0.5) * 180, y: r.cy - 40 + (state.rng() - 0.5) * 60,
      vx: (state.rng() - 0.5) * 30, vy: 90 + state.rng() * 60,
      life: 0.5, max: 0.5, size: 3 + state.rng() * 3, color: '#4db2ff',
    });
  }
}

function spawnHarvestBurst(state, bedIndex, color) {
  const r = bedRect(bedIndex);
  for (let i = 0; i < 14; i++) {
    const a = state.rng() * Math.PI * 2;
    state.particles.push({
      kind: 'leaf',
      x: r.cx, y: r.cy - 20,
      vx: Math.cos(a) * (40 + state.rng() * 90), vy: Math.sin(a) * (40 + state.rng() * 90) - 40,
      life: 0.8, max: 0.8, size: 4 + state.rng() * 4, color,
    });
  }
}

function spawnGrowPuff(state, bedIndex) {
  const r = bedRect(bedIndex);
  for (let i = 0; i < 6; i++) {
    state.particles.push({
      kind: 'puff',
      x: r.cx + (state.rng() - 0.5) * 120, y: r.cy + (state.rng() - 0.5) * 60,
      vx: 0, vy: -24,
      life: 0.6, max: 0.6, size: 5 + state.rng() * 5, color: '#b8e986',
    });
  }
}

export { CROP_ORDER };
