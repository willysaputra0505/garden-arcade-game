// Sprout Siege — entry point and game loop. One file, one job: own the
// canvas, wire input to the game, advance time, and draw every frame.
//
// ?shot=start|play|cover|mobile|end&seed=N stages a fixed scene for
// screenshots; without it the game starts on the title screen and plays
// normally. ?portrait=1 switches the game to the phone-shaped layout
// (720x1280) for the mobile shot and for touch play.

import { DAY_SECONDS } from './config.js';
import { L, setLayout } from './layout.js';
import { advanceDay, bedRect, newGame, seasonOf, showMessage } from './state.js';
import { tickCrops } from './crops.js';
import { tickPests } from './pests.js';
import { bedAt, handleClick, handleKey } from './input.js';
import { render } from './render.js';
import { shotGame } from './shots.js';
import { clamp } from './rng.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261201);

// Pick the layout before anything else: it fixes the canvas size, the
// bed grid and every toolbar rect the game reads from here on.
setLayout(params.get('portrait') === '1');

// The frame around the canvas follows the layout's shape: 16:9 on
// desktop, 9:16 on a phone, so the game fills a portrait screen
// instead of a letterboxed strip.
const wrap = document.getElementById('wrap');
if (params.get('portrait') === '1') {
  wrap.style.width = 'min(100vw, 56.25vh)';
  wrap.style.height = 'min(100vh, 177.78vw)';
}

const canvas = document.getElementById('game');
canvas.width = L.viewW;
canvas.height = L.viewH;
const ctx = canvas.getContext('2d');

let state = shot ? shotGame(shot, seed) : newGame(seed);

// Exposed for play-testing: the harness reads and drives the game
// through this handle instead of guessing at pixels.
window.__game = {
  get state() { return state; },
  get portrait() { return L.viewW < L.viewH; },
  click(x, y) { handleClick(state, x, y); },
  key(k) { handleKey(state, k); },
  bedRect(i) { return bedRect(i); },
};

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (L.viewW / rect.width),
    y: (event.clientY - rect.top) * (L.viewH / rect.height),
  };
}

// Pointer events carry mouse, pen and touch alike, so one handler
// serves the desktop and the phone: a tap is a click, a finger drag
// moves the gardener. (v1 listened to mouse events only, so touch
// relied on the browser synthesising them.)
canvas.addEventListener('pointermove', (event) => {
  const p = toCanvasCoords(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.inside = true;
  state.hoverBed = state.screen === 'play' ? bedAt(state, p.x, p.y) : -1;
});

canvas.addEventListener('pointerleave', () => {
  state.mouse.inside = false;
  state.hoverBed = -1;
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const p = toCanvasCoords(event);
  state.mouseDown = true;
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.inside = true;
  handleClick(state, p.x, p.y);
});

window.addEventListener('pointerup', () => {
  state.mouseDown = false;
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
  }
  handleKey(state, event.key);
});

function endDay(state) {
  const rolled = advanceDay(state);
  if (rolled === 'season') {
    const season = seasonOf(state);
    state.dayBanner = `${season.name} begins!`;
    state.dayBannerSub = `${season.bonusCrop}s pay DOUBLE this season`;
    state.dayBannerTimer = 3;
    sfx.season();
  } else if (rolled === true) {
    state.dayBanner = `Year ${state.year} — Spring again!`;
    state.dayBannerSub = 'The pests are hungrier this year';
    state.dayBannerTimer = 3;
    sfx.season();
  } else {
    state.dayBanner = `Day ${state.day} — ${seasonOf(state).name}`;
    state.dayBannerSub = '';
    state.dayBannerTimer = 2;
    sfx.dayEnd();
  }
  // A new day brings a small stipend and a fresh wave of pests.
  state.coins += 5;
  state.spawnTimer = 3;
  state.endDayRequested = false;
}

function tick(state, dt) {
  state.time += dt;
  // Particles and popups always animate, even on the title screen.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'leaf') p.vy += 60 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt;
    p.y -= 26 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
  for (const bed of state.beds) {
    if (bed.flash > 0) bed.flash -= dt;
    if (bed.shake > 0) bed.shake -= dt;
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.dayBannerTimer > 0) state.dayBannerTimer -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.restartRequested) {
    state = newGame(seed);
    state.screen = 'play';
    return state;
  }
  if (state.screen !== 'play' || state.paused) return;

  if (state.endDayRequested) {
    endDay(state);
    return state;
  }
  state.dayClock -= dt;
  if (state.dayClock <= 0) endDay(state);

  tickCrops(state, dt);
  tickPests(state, dt);

  if (state.lives <= 0) {
    state.screen = 'over';
    state.overReason = 'The last heart is gone — the pests ate the garden.';
    sfx.gameOver();
  }
  return state;
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const next = tick(state, dt);
  if (next) state = next;
  render(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
