// Sprout Siege — tuning, crops, seasons and pests. One file, one job:
// every number the game balances on lives here so the rest of the code
// only reads it.

// Canvas size (fixed logical resolution; CSS scales it to the window).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// A day lasts this long in seconds before it ends on its own.
export const DAY_SECONDS = 45;
// How long a combo survives without another scoring action.
export const COMBO_WINDOW = 3.0;
// Lives at the start of a run.
export const START_LIVES = 3;
// Coins at the start of a run.
export const START_COINS = 40;

// Crops. growSeconds is the time a watered crop needs to go from seed to
// ripe; stages are 0 (seed) .. 3 (ripe). Each crop pays on a different
// schedule, so the choice of what to plant is the choice of what to risk.
export const CROPS = {
  carrot: {
    key: 'carrot', name: 'Carrot', plural: 'Carrots',
    seedCost: 5, points: 10, coins: 6, growSeconds: 12,
    leaf: '#3fae4a', fruit: '#ff7f2a', seed: '#ffd23e',
  },
  tomato: {
    key: 'tomato', name: 'Tomato', plural: 'Tomatoes',
    seedCost: 12, points: 25, coins: 14, growSeconds: 20,
    leaf: '#2e8b3a', fruit: '#e5382a', seed: '#ff5b4d',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', plural: 'Pumpkins',
    seedCost: 25, points: 60, coins: 34, growSeconds: 32,
    leaf: '#2f7d32', fruit: '#ff8c1a', seed: '#ffa94d',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin'];

// Seasons: 7 days each. The season's crop pays double points, so the
// smart plant changes as the calendar turns.
export const SEASONS = [
  { name: 'Spring', bonusCrop: 'carrot', sky: '#bfe8ff', grass: '#69b455', grassDark: '#57a047' },
  { name: 'Summer', bonusCrop: 'tomato', sky: '#aee3ff', grass: '#7cc24e', grassDark: '#68ad40' },
  { name: 'Autumn', bonusCrop: 'pumpkin', sky: '#ffe3b3', grass: '#a8a04e', grassDark: '#93893f' },
];
export const DAYS_PER_SEASON = 7;

// Pests. speed is px per second, hp is clicks to squash, points is the
// squash reward. Beetles only show up once the garden is established.
export const PESTS = {
  aphid:  { key: 'aphid',  name: 'Aphid',  speed: 26, hp: 1, points: 5,  minDay: 1, color: '#7ac74f', belly: '#a8e063' },
  slug:   { key: 'slug',   name: 'Slug',   speed: 16, hp: 2, points: 10, minDay: 2, color: '#8d6e63', belly: '#bcaaa4' },
  beetle: { key: 'beetle', name: 'Beetle', speed: 46, hp: 1, points: 15, minDay: 4, color: '#37474f', belly: '#607d8b' },
};
export const PEST_ORDER = ['aphid', 'slug', 'beetle'];

// How often a new pest wanders in, in seconds; it shortens as days pass.
export function spawnIntervalSeconds(day) {
  return Math.max(3.2, 8.5 - day * 0.55);
}
// How many pests may be on the field at once.
export function maxPestsAlive(day) {
  return Math.min(9, 2 + Math.floor(day / 2));
}

// Water: the can holds this much, one watering spends one unit, and a
// watered bed drinks this much per second while its crop grows.
export const CAN_CAPACITY = 10;
export const WATER_PER_USE = 1;
export const WATER_DRAIN_PER_SECOND = 0.55;
// A bed counts as watered while its moisture is at least this much.
export const WATERED_AT = 25;

// Garden layout: 3 columns x 2 rows of beds.
export const BED_COLS = 3;
export const BED_ROWS = 2;
export const BED_W = 300;
export const BED_H = 168;
export const BED_GAP_X = 36;
export const BED_GAP_Y = 30;
export const GARDEN_X = 140;
export const GARDEN_Y = 128;
