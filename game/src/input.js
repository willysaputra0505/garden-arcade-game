// Sprout Siege — keyboard and mouse. One file, one job: turn player
// input into game actions, and keep the on-screen cursor honest.
//
// Mouse: click a bed to plant / water / harvest with the current tool,
// click a pest to squash it, click the barrel to refill the can,
// click End Day to skip to the next day.
// Keyboard: 1/2/3 pick a seed to plant, 4 (or W) the watering can,
// 5 (or H) the harvest trowel; arrows/WASD move a bed cursor, Space or
// Enter uses the current tool on it; N ends the day, P pauses,
// M mutes, R restarts after game over.

import { CAN_CAPACITY, CROP_ORDER } from './config.js';
import { bedRect } from './state.js';
import { harvestBed, plantCrop, waterBed } from './crops.js';
import { squashAt } from './pests.js';
import { sfx, toggleMute } from './audio.js';

const BARREL = { x: 1080, y: 596, w: 92, h: 76 };
const END_DAY = { x: 962, y: 596, w: 104, h: 76 };

export function barrelRect() { return BARREL; }
export function endDayRect() { return END_DAY; }

function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function bedAt(state, x, y) {
  for (let i = 0; i < state.beds.length; i++) {
    const r = bedRect(i);
    if (pointIn(r, x, y)) return i;
  }
  return -1;
}

export function handleClick(state, x, y) {
  if (state.screen === 'title') {
    state.screen = 'play';
    sfx.start();
    return;
  }
  if (state.screen === 'over') {
    restartFrom(state);
    return;
  }
  if (state.paused) return;
  // Pests first: a click on a pest always squashes, whatever the tool.
  if (squashAt(state, x, y)) return;
  if (pointIn(BARREL, x, y)) {
    if (state.water < CAN_CAPACITY) {
      state.water = CAN_CAPACITY;
      sfx.refill();
    }
    return;
  }
  if (pointIn(END_DAY, x, y)) {
    state.endDayRequested = true;
    return;
  }
  const bed = bedAt(state, x, y);
  if (bed >= 0) {
    useToolOnBed(state, bed);
    return;
  }
  // Clicking a seed card picks that seed.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const card = seedCardRect(i);
    if (pointIn(card, x, y)) {
      state.tool = 'plant';
      state.plantCrop = CROP_ORDER[i];
      sfx.click();
      return;
    }
  }
}

export function seedCardRect(i) {
  return { x: 140 + i * 150, y: 596, w: 136, h: 76 };
}

function useToolOnBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.tool === 'plant') {
    if (!plantCrop(state, bedIndex, state.plantCrop)) {
      // Planting failed on an occupied bed: watering it instead is the
      // friendly thing, so fall through only when the bed is empty.
    }
    return;
  }
  if (state.tool === 'harvest') {
    if (bed.crop && bed.stage >= 3) harvestBed(state, bedIndex);
    else if (bed.crop) waterBed(state, bedIndex);
    return;
  }
  // Watering can: water a planted bed, harvest a ripe one on the spot.
  if (bed.crop && bed.stage >= 3) harvestBed(state, bedIndex);
  else waterBed(state, bedIndex);
}

export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.screen === 'title') {
    if (k === 'enter' || k === ' ') { state.screen = 'play'; sfx.start(); }
    return;
  }
  if (state.screen === 'over') {
    if (k === 'r' || k === 'enter' || k === ' ') restartFrom(state);
    return;
  }
  if (k === 'p') { state.paused = !state.paused; sfx.click(); return; }
  if (k === 'm') { toggleMute(); return; }
  if (k === 'r') { restartFrom(state); return; }
  if (state.paused) return;
  if (k === '1' || k === '2' || k === '3') {
    state.tool = 'plant';
    state.plantCrop = CROP_ORDER[Number(k) - 1];
    sfx.click();
    return;
  }
  if (k === '4' || k === 'w') { state.tool = 'water'; sfx.click(); return; }
  if (k === '5' || k === 'h') { state.tool = 'harvest'; sfx.click(); return; }
  if (k === 'n') { state.endDayRequested = true; return; }
  if (k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown') {
    moveCursor(state, k);
    return;
  }
  if (k === ' ' || k === 'enter') {
    if (state.cursorBed >= 0) useToolOnBed(state, state.cursorBed);
  }
}

function moveCursor(state, k) {
  if (state.cursorBed === undefined || state.cursorBed < 0) state.cursorBed = 0;
  const col = state.cursorBed % 3;
  const row = Math.floor(state.cursorBed / 3);
  let nc = col, nr = row;
  if (k === 'arrowleft') nc = Math.max(0, col - 1);
  if (k === 'arrowright') nc = Math.min(2, col + 1);
  if (k === 'arrowup') nr = Math.max(0, row - 1);
  if (k === 'arrowdown') nr = Math.min(1, row + 1);
  state.cursorBed = nr * 3 + nc;
  const r = bedRect(state.cursorBed);
  state.mouse.x = r.cx;
  state.mouse.y = r.cy;
}

function restartFrom(state) {
  // main.js owns the fresh state; input only asks for it.
  state.restartRequested = true;
}
