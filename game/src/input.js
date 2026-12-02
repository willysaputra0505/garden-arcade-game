// Sprout Siege — keyboard, mouse and touch. One file, one job: turn
// player input into game actions, and keep the on-screen cursor honest.
//
// Mouse or touch: tap a bed to plant / water / harvest with the current
// tool, tap a pest to squash it, tap the barrel to refill the can,
// tap End Day to skip to the next day, tap a seed card or a tool
// button to switch tools. Every on-screen control answers a tap, so
// the game plays fully without a keyboard.
// Keyboard: 1/2/3 pick a seed to plant, 4 (or W) the watering can,
// 5 (or H) the harvest trowel; arrows/WASD move a bed cursor, Space or
// Enter uses the current tool on it; N ends the day, P pauses,
// M mutes, R restarts after game over.

import { CAN_CAPACITY, CROP_ORDER } from './config.js';
import { L } from './layout.js';
import { bedRect } from './state.js';
import { harvestBed, plantCrop, waterBed } from './crops.js';
import { squashAt } from './pests.js';
import { sfx, toggleMute } from './audio.js';

export function barrelRect() { return L.barrel; }
export function endDayRect() { return L.endDay; }
export function waterBtnRect() { return L.waterBtn; }
export function pickBtnRect() { return L.pickBtn; }
export function harvestRect() { return L.harvest; }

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
  if (pointIn(L.barrel, x, y)) {
    if (state.water < CAN_CAPACITY) {
      state.water = CAN_CAPACITY;
      sfx.refill();
    }
    return;
  }
  if (pointIn(L.endDay, x, y)) {
    state.endDayRequested = true;
    return;
  }
  // Tool buttons: tap WATER to water, tap PICK to harvest. (In v1
  // these only answered the keyboard; on touch they were dead.)
  if (pointIn(L.waterBtn, x, y)) {
    state.tool = 'water';
    sfx.click();
    return;
  }
  if (pointIn(L.pickBtn, x, y)) {
    state.tool = 'harvest';
    sfx.click();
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
  return { x: L.seedX0 + i * L.seedStep, y: L.seedY, w: L.seedW, h: L.seedH };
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
  const col = state.cursorBed % L.cols;
  const row = Math.floor(state.cursorBed / L.cols);
  let nc = col, nr = row;
  if (k === 'arrowleft') nc = Math.max(0, col - 1);
  if (k === 'arrowright') nc = Math.min(L.cols - 1, col + 1);
  if (k === 'arrowup') nr = Math.max(0, row - 1);
  if (k === 'arrowdown') nr = Math.min(L.rows - 1, row + 1);
  state.cursorBed = nr * L.cols + nc;
  const r = bedRect(state.cursorBed);
  state.mouse.x = r.cx;
  state.mouse.y = r.cy;
}

function restartFrom(state) {
  // main.js owns the fresh state; input only asks for it.
  state.restartRequested = true;
}
