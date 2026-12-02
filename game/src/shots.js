// Sprout Siege — staged scenes for the entry's screenshots. One file,
// one job: put the real game into a fixed, readable state so a
// screenshot shows it at its best. Every scene is built only from the
// game's own state, logic and renderer — nothing is drawn by hand here,
// so each shot is a genuine render of the game itself.
//
// ?shot=start  — title screen over a fresh Day 1 garden
// ?shot=play   — mid-game: beds at every growth stage, pests inbound
// ?shot=cover  — the cover: a busy ripe garden, pests, combo, full HUD
// ?shot=mobile — the phone shot: the same game in the portrait layout
//                (?portrait=1), mid-game with the touch hint on screen
// ?shot=end    — game over with a final score
// &seed=N      — fixes the random seed so a scene repeats exactly
// &portrait=1  — switches the whole game to the 720x1280 phone layout

import { CROPS } from './config.js';
import { bedRect, newGame, seasonOf } from './state.js';

function plantAt(state, bedIndex, cropKey, growth, water) {
  const bed = state.beds[bedIndex];
  bed.crop = cropKey;
  bed.growth = growth;
  bed.stage = growth >= 1 ? 3 : growth >= 0.66 ? 2 : growth >= 0.3 ? 1 : 0;
  bed.water = water;
}

function addPest(state, kind, x, y) {
  const def = { aphid: 26, slug: 16, beetle: 46 }[kind];
  state.pests.push({
    kind, x, y, dir: x < 640 ? 1 : -1,
    speed: def, hp: kind === 'slug' ? 2 : 1, maxHp: kind === 'slug' ? 2 : 1,
    wobble: 0, flash: 0,
  });
}

export function stageShot(state, shot) {
  if (shot === 'start') {
    state.screen = 'title';
    state.day = 1;
    state.seasonIndex = 0;
    plantAt(state, 0, 'carrot', 0.15, 60);
    plantAt(state, 1, 'tomato', 0.45, 70);
    plantAt(state, 4, 'pumpkin', 0.8, 55);
    return;
  }
  if (shot === 'play') {
    state.screen = 'play';
    state.day = 3;
    state.seasonIndex = 0;
    state.score = 740;
    state.coins = 63;
    state.combo = 2;
    state.comboTimer = 2;
    state.water = 7;
    state.dayClock = 28;
    state.seeds = { carrot: 4, tomato: 3, pumpkin: 2 };
    state.harvested = { carrot: 6, tomato: 3, pumpkin: 1 };
    plantAt(state, 0, 'carrot', 0.1, 80);
    plantAt(state, 1, 'tomato', 0.45, 65);
    plantAt(state, 2, 'pumpkin', 0.85, 40);
    plantAt(state, 3, 'carrot', 1, 30);
    plantAt(state, 4, 'tomato', 0.7, 90);
    addPest(state, 'aphid', 60, 300);
    addPest(state, 'slug', 1220, 420);
    addPest(state, 'beetle', 90, 480);
    state.mouse = { x: 720, y: 300, inside: true };
    state.hoverBed = 1;
    return;
  }
  if (shot === 'cover') {
    state.screen = 'play';
    state.day = 6;
    state.seasonIndex = 1; // Summer: tomatoes pay double.
    state.score = 2840;
    state.coins = 128;
    state.combo = 4;
    state.comboTimer = 2.4;
    state.water = 6;
    state.dayClock = 19;
    state.seeds = { carrot: 5, tomato: 4, pumpkin: 2 };
    state.harvested = { carrot: 12, tomato: 9, pumpkin: 4 };
    state.harvestedTotal = 25;
    state.squashedTotal = 11;
    plantAt(state, 0, 'carrot', 1, 45);
    plantAt(state, 1, 'tomato', 1, 60);
    plantAt(state, 2, 'pumpkin', 0.9, 35);
    plantAt(state, 3, 'tomato', 0.5, 80);
    plantAt(state, 4, 'pumpkin', 0.35, 70);
    plantAt(state, 5, 'carrot', 0.75, 50);
    addPest(state, 'aphid', 70, 250);
    addPest(state, 'slug', 1210, 330);
    addPest(state, 'beetle', 120, 520);
    addPest(state, 'aphid', 1150, 500);
    state.popups.push({ x: 290, y: 190, text: '+50 SEASON x2!', life: 1.1, max: 1.1 });
    state.popups.push({ x: 1000, y: 300, text: '+15 Beetle squashed!', life: 1.1, max: 1.1 });
    state.mouse = { x: 745, y: 250, inside: true };
    state.mouseDown = true;
    state.hoverBed = 1;
    return;
  }
  if (shot === 'mobile') {
    // Phone layout only: load with ?shot=mobile&portrait=1. Beds at
    // every growth stage, the gardener mid-water on a ripe bed, the
    // touch hint strip under the toolbar. Positions come from bedRect,
    // so they follow the portrait grid (2 columns x 3 rows).
    state.screen = 'play';
    state.day = 4;
    state.seasonIndex = 0; // Spring: carrots pay double.
    state.score = 1290;
    state.coins = 86;
    state.combo = 3;
    state.comboTimer = 2;
    state.water = 8;
    state.dayClock = 31;
    state.seeds = { carrot: 5, tomato: 3, pumpkin: 2 };
    state.harvested = { carrot: 8, tomato: 4, pumpkin: 2 };
    state.harvestedTotal = 14;
    state.squashedTotal = 7;
    plantAt(state, 0, 'carrot', 1, 45);
    plantAt(state, 1, 'tomato', 0.7, 60);
    plantAt(state, 2, 'pumpkin', 0.4, 70);
    plantAt(state, 3, 'carrot', 0.5, 80);
    plantAt(state, 4, 'tomato', 1, 30);
    plantAt(state, 5, 'pumpkin', 0.9, 50);
    addPest(state, 'aphid', 80, 300);
    addPest(state, 'slug', 640, 600);
    addPest(state, 'beetle', 120, 850);
    const r0 = bedRect(0);
    const r1 = bedRect(1);
    state.popups.push({ x: r0.cx, y: r0.cy - 60, text: '+25 SEASON x2!', life: 1.1, max: 1.1 });
    state.mouse = { x: r1.cx, y: r1.cy, inside: true };
    state.mouseDown = true;
    state.hoverBed = 1;
    return;
  }
  if (shot === 'end') {
    state.screen = 'over';
    state.day = 5;
    state.seasonIndex = 1;
    state.score = 1980;
    state.coins = 41;
    state.lives = 0;
    state.harvestedTotal = 18;
    state.squashedTotal = 9;
    state.eatenTotal = 3;
    state.bestCombo = 4;
    state.overReason = 'The last heart is gone — the pests ate the garden.';
    plantAt(state, 0, 'carrot', 0.6, 40);
    plantAt(state, 1, 'tomato', 1, 20);
    plantAt(state, 4, 'pumpkin', 0.3, 60);
    addPest(state, 'slug', 620, 320);
    return;
  }
}

// A fixed-seed fresh game, so a screenshot scene never depends on the
// clock or on Math.random.
export function shotGame(shot, seed) {
  const state = newGame(seed);
  stageShot(state, shot);
  return state;
}

export { CROPS, bedRect, seasonOf };
