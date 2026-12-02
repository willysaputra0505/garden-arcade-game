// Sprout Siege — pests: spawning, crawling, eating and squashing.
// One file, one job: the threat that makes the garden an arcade game.

import { PESTS, PEST_ORDER, maxPestsAlive, spawnIntervalSeconds } from './config.js';
import { L } from './layout.js';
import { range } from './rng.js';
import { addScore, bedRect, bumpCombo, showMessage } from './state.js';
import { sfx } from './audio.js';

// Pests wander in from the left or right edge and march at the nearest
// bed that holds a crop. A pest that reaches its bed eats the whole crop
// and costs a life — that is the one clear reason a run ends.
export function tickPests(state, dt) {
  state.spawnTimer -= dt;
  const alive = state.pests.length;
  if (state.spawnTimer <= 0 && alive < maxPestsAlive(state.day)) {
    spawnPest(state);
    state.spawnTimer = spawnIntervalSeconds(state.day) * (0.7 + state.rng() * 0.6);
  }
  for (let i = state.pests.length - 1; i >= 0; i--) {
    const pest = state.pests[i];
    if (pest.flash > 0) pest.flash -= dt;
    const target = pestTargetBed(state, pest);
    if (target < 0) {
      // No crop anywhere: the pest wanders off the far edge and leaves.
      pest.x += pest.dir * pest.speed * 0.4 * dt;
      if (pest.x < -60 || pest.x > L.viewW + 60) state.pests.splice(i, 1);
      continue;
    }
    const bed = bedRect(target);
    const dx = bed.cx - pest.x;
    const dy = bed.cy - pest.y;
    const dist = Math.hypot(dx, dy);
    pest.wobble += dt * 6;
    if (dist < 46) {
      eatCrop(state, pest, target);
      state.pests.splice(i, 1);
      continue;
    }
    pest.x += (dx / dist) * pest.speed * dt;
    pest.y += (dy / dist) * pest.speed * dt + Math.sin(pest.wobble) * 6 * dt;
  }
}

function spawnPest(state) {
  const day = state.day;
  const kinds = PEST_ORDER.filter((k) => PESTS[k].minDay <= day);
  const kind = kinds[Math.floor(state.rng() * kinds.length)];
  const def = PESTS[kind];
  const fromLeft = state.rng() < 0.5;
  state.pests.push({
    kind,
    x: fromLeft ? -30 : L.viewW + 30,
    y: range(state.rng, L.gardenY + 20, L.gardenY + L.rows * (L.bedH + L.gapY)),
    dir: fromLeft ? 1 : -1,
    speed: def.speed * (1 + day * 0.04),
    hp: def.hp,
    maxHp: def.hp,
    wobble: state.rng() * 6,
    flash: 0,
  });
}

// The nearest bed that currently holds a crop.
export function pestTargetBed(state, pest) {
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < state.beds.length; i++) {
    if (!state.beds[i].crop) continue;
    const r = bedRect(i);
    const d = Math.hypot(r.cx - pest.x, r.cy - pest.y);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

function eatCrop(state, pest, bedIndex) {
  const bed = state.beds[bedIndex];
  const wasRipe = bed.stage >= 3;
  const cropName = bed.crop;
  bed.crop = null;
  bed.growth = 0;
  bed.stage = 0;
  bed.water = 0;
  bed.shake = 0.6;
  state.lives -= 1;
  state.eatenTotal += 1;
  state.combo = 0;
  state.comboTimer = 0;
  const def = PESTS[pest.kind];
  const r = bedRect(bedIndex);
  state.popups.push({
    x: r.cx, y: r.cy - 40,
    text: `A ${def.name} ate your ${cropName}! -1 LIFE`,
    life: 1.6, max: 1.6, color: '#ff5252',
  });
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      kind: 'leaf', x: r.cx, y: r.cy - 10,
      vx: (state.rng() - 0.5) * 160, vy: -40 - state.rng() * 80,
      life: 0.7, max: 0.7, size: 4 + state.rng() * 4, color: '#8d6e63',
    });
  }
  showMessage(state, wasRipe
    ? `A ${def.name} ate your ripe ${cropName}! Guard the beds!`
    : `A ${def.name} munched your ${cropName} — click pests to squash them!`, 2.6);
  sfx.pestEat();
}

// Clicking a pest squashes it. Slugs take two hits. Squashing pays
// points and feeds the combo, so risky clicks near a bed are rewarded.
export function squashAt(state, x, y) {
  for (let i = state.pests.length - 1; i >= 0; i--) {
    const pest = state.pests[i];
    if (Math.hypot(pest.x - x, pest.y - y) < 34) {
      pest.hp -= 1;
      pest.flash = 0.25;
      if (pest.hp > 0) {
        sfx.squash();
        state.popups.push({ x: pest.x, y: pest.y - 24, text: 'Tough one!', life: 0.7, max: 0.7 });
        return true;
      }
      const def = PESTS[pest.kind];
      bumpCombo(state);
      addScore(state, def.points, pest.x, pest.y - 20, def.name + ' squashed!');
      state.squashedTotal += 1;
      for (let j = 0; j < 8; j++) {
        state.particles.push({
          kind: 'puff', x: pest.x, y: pest.y,
          vx: (state.rng() - 0.5) * 120, vy: (state.rng() - 0.5) * 120,
          life: 0.5, max: 0.5, size: 4 + state.rng() * 4, color: def.color,
        });
      }
      state.pests.splice(i, 1);
      sfx.squash();
      return true;
    }
  }
  return false;
}
