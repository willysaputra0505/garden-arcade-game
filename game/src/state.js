// Sprout Siege — the game's state and the season calendar. One file,
// one job: what a run looks like, and how days and seasons advance.

import {
  CAN_CAPACITY, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, SEASONS, START_COINS, START_LIVES,
} from './config.js';
import { L } from './layout.js';
import { makeRng } from './rng.js';

// Bed positions are fixed so the mouse, the pests and the renderer all
// agree on where a bed is. The grid comes from the active layout:
// 3x2 on desktop, 2x3 on a phone-shaped screen.
export function bedRect(index) {
  const col = index % L.cols;
  const row = Math.floor(index / L.cols);
  return {
    x: L.gardenX + col * (L.bedW + L.gapX),
    y: L.gardenY + row * (L.bedH + L.gapY),
    w: L.bedW,
    h: L.bedH,
    cx: L.gardenX + col * (L.bedW + L.gapX) + L.bedW / 2,
    cy: L.gardenY + row * (L.bedH + L.gapY) + L.bedH / 2,
  };
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const beds = [];
  for (let i = 0; i < L.cols * L.rows; i++) {
    beds.push({ crop: null, stage: 0, growth: 0, water: 0, flash: 0, shake: 0 });
  }
  return {
    screen: 'title', // title | play | over
    paused: false,
    seed,
    rng,
    time: 0,
    score: 0,
    coins: START_COINS,
    lives: START_LIVES,
    day: 1, // 1-based day inside the current season
    seasonIndex: 0,
    year: 1,
    dayClock: DAY_SECONDS, // seconds left in this day
    water: CAN_CAPACITY,
    seeds: { carrot: 3, tomato: 2, pumpkin: 1 },
    harvested: { carrot: 0, tomato: 0, pumpkin: 0 },
    tool: 'water', // water | plant | harvest
    plantCrop: 'carrot',
    beds,
    pests: [],
    spawnTimer: 5,
    particles: [],
    popups: [],
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    harvestedTotal: 0,
    squashedTotal: 0,
    eatenTotal: 0,
    mouse: { x: 640, y: 360, inside: false },
    cursorBed: -1,
    endDayRequested: false,
    restartRequested: false,
    hoverBed: -1,
    hoverPest: -1,
    message: '',
    messageTimer: 0,
    dayBanner: '',
    dayBannerTimer: 0,
    overReason: '',
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

// Absolute day number across the whole run (1, 2, 3, ...).
export function absoluteDay(state) {
  return (state.year - 1) * SEASONS.length * DAYS_PER_SEASON
    + state.seasonIndex * DAYS_PER_SEASON + state.day;
}

// Wave number shown on screen: one wave per day.
export function waveOf(state) {
  return absoluteDay(state);
}

export function seasonBonusCrop(state) {
  return seasonOf(state).bonusCrop;
}

// Move to the next day. Returns true when a whole year rolled over.
export function advanceDay(state) {
  state.day += 1;
  state.dayClock = DAY_SECONDS;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex += 1;
    if (state.seasonIndex >= SEASONS.length) {
      state.seasonIndex = 0;
      state.year += 1;
      return true;
    }
    return 'season';
  }
  return false;
}

export function addScore(state, base, x, y, label) {
  const mult = state.combo > 1 ? state.combo : 1;
  const gained = base * mult;
  state.score += gained;
  state.popups.push({ x, y, text: `+${gained}${label ? ' ' + label : ''}`, life: 1.1, max: 1.1 });
  return gained;
}

export function bumpCombo(state) {
  state.combo = Math.min(5, state.combo + 1);
  state.comboTimer = 3.0;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
}

export function showMessage(state, text, seconds = 2.2) {
  state.message = text;
  state.messageTimer = seconds;
}
