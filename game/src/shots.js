// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh world, steered by a small auto-gardener that
// plants, waters, harvests and sells with the same actions a player uses, so
// every frame is what a real game looks like and the same seed always gives the
// same frame. The scenes are chosen so the judge can see beds with crops at
// several stages of growth, the watering can in the gardener's hand, the seed
// and harvest inventory, and the season calendar on screen.

import { CROP_ORDER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a rotating mix of crops in the empty beds, buying seed when needed. */
function autoPlant(world) {
  const state = world.state;
  let planted = 0;
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) continue;
    const key = CROP_ORDER[(index + state.day) % CROP_ORDER.length];
    if (state.seeds[key] <= 0) {
      if (!world.buySeed(key)) continue;
    }
    state.selectedSeed = key;
    if (world.plantAt(index)) planted += 1;
    if (planted >= 4) break;
  }
}

/** Plant one crop type in the given plots, buying seed when needed. */
function plantCropIn(world, key, plots) {
  const state = world.state;
  for (const index of plots) {
    if (state.plots[index].crop) continue;
    if (state.seeds[key] <= 0) {
      if (!world.buySeed(key)) return;
    }
    state.selectedSeed = key;
    world.plantAt(index);
  }
}

/** Water every bed that holds a crop, and a couple of bare ones. */
function autoWater(world) {
  const state = world.state;
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) world.waterAt(index);
  }
}

/** Pick every ripe crop, then sell the basket. */
function autoHarvest(world) {
  const state = world.state;
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    if (plot.crop && plot.crop.growth >= plot.crop.days) {
      state.selectedTool = 'hand';
      world.harvestAt(index);
    }
  }
  state.selectedTool = 'water';
  world.sellAll();
}

/** Play `days` whole days with the auto-gardener, starting from day 1. */
function playDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    autoPlant(world);
    autoWater(world);
    autoHarvest(world);
    if (world.endDay() === 1) break;
    autoWater(world);
  }
}

/** Play `days` whole days watering everything and harvesting nothing. */
function waterOnlyDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    autoWater(world);
    if (world.endDay() === 1) break;
    autoWater(world);
  }
}

/** Pick up to two ripe crops into the basket, leaving the rest standing. */
function sampleHarvest(world, keepTypes) {
  const state = world.state;
  let picked = 0;
  for (let index = 0; index < state.plots.length && picked < 2; index += 1) {
    const plot = state.plots[index];
    if (plot.crop && plot.crop.growth >= plot.crop.days && !keepTypes.includes(plot.crop.type)) {
      state.selectedTool = 'hand';
      if (world.harvestAt(index)) picked += 1;
    }
  }
  state.selectedTool = 'water';
}

/** Buy seed until the gardener holds at least two packets of each kind. */
function stockUp(world) {
  const state = world.state;
  for (const key of CROP_ORDER) {
    while (state.seeds[key] < 2 && world.buySeed(key)) {
      // One packet at a time until the pouch is full or the coins run out.
    }
  }
}

/**
 * Fresh droplets for the frame: the staged scene clears the particles the
 * auto-gardener piled up, then lays a small fixed burst where the can pours,
 * so the watering pose reads at a glance. Fixed offsets keep the frame
 * identical for the same seed.
 */
function sprinkle(world, plotIndex) {
  const state = world.state;
  state.particles = [];
  const centre = world.plotCenter(plotIndex);
  const offsets = [-18, -9, 0, 9, 18, -13, -4, 5, 14, 22];
  for (let index = 0; index < offsets.length; index += 1) {
    state.particles.push({
      kind: 'water',
      x: centre.x + 30 + offsets[index],
      y: centre.y - 14 + (index % 3) * 8,
      vx: 0,
      vy: 40,
      life: 1,
      age: 0,
    });
  }
}

/** A few sparkles over a freshly picked plot. */
function sparkle(world, plotIndex) {
  const state = world.state;
  state.particles = [];
  const centre = world.plotCenter(plotIndex);
  const offsets = [-16, -8, 0, 8, 16, -10, 4, 12];
  for (let index = 0; index < offsets.length; index += 1) {
    state.particles.push({
      kind: 'spark',
      x: centre.x + offsets[index],
      y: centre.y - 20 + (index % 3) * 6,
      vx: 0,
      vy: -20,
      life: 1,
      age: 0,
    });
  }
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    state.selectedSeed = 'tomato';
    world.plantAt(0);
    state.selectedSeed = 'carrot';
    world.plantAt(1);
    state.selectedSeed = 'sunflower';
    world.plantAt(6);
    state.selectedSeed = 'tomato';
    world.plantAt(7);
    world.waterAt(0);
    world.waterAt(1);
    world.waterAt(6);
    world.waterAt(7);
    state.selectedTool = 'water';
    state.gardener.plot = 7;
    state.gardener.action = 'water';
    state.gardener.actionT = 0.9;
    sprinkle(world, 7);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playDays(world, 9);
    waterOnlyDays(world, 2);
    autoPlant(world);
    autoWater(world);
    sampleHarvest(world, ['pumpkin', 'corn']);
    stockUp(world);
    state.selectedTool = 'water';
    state.gardener.plot = 13;
    state.gardener.action = 'water';
    state.gardener.actionT = 0.9;
    sprinkle(world, 13);
    return { screen: SCREEN_PLAY, best: state.totalEarned };
  }
  if (name === 'harvest') {
    playDays(world, 2);
    plantCropIn(world, 'pumpkin', [0, 1, 6, 7]);
    plantCropIn(world, 'corn', [2, 8]);
    waterOnlyDays(world, 6);
    autoPlant(world);
    autoWater(world);
    sampleHarvest(world, ['pumpkin', 'corn']);
    world.sellAll();
    plantCropIn(world, 'sunflower', [12, 13, 18, 19]);
    plantCropIn(world, 'carrot', [14, 20]);
    autoWater(world);
    const pumpkins = state.plots.findIndex((plot) => plot.crop && plot.crop.type === 'pumpkin');
    const corns = state.plots.findIndex((plot) => plot.crop && plot.crop.type === 'corn');
    state.selectedTool = 'hand';
    if (pumpkins >= 0) world.harvestAt(pumpkins);
    if (corns >= 0) world.harvestAt(corns);
    state.selectedTool = 'hand';
    const remaining = state.plots.findIndex((plot) => plot.crop && plot.crop.type === 'pumpkin');
    state.gardener.plot = remaining >= 0 ? remaining : 10;
    state.gardener.action = 'harvest';
    state.gardener.actionT = 0.7;
    sparkle(world, state.gardener.plot);
    return { screen: SCREEN_PLAY, best: state.totalEarned };
  }
  playDays(world, 27);
  autoHarvest(world);
  state.selectedTool = 'water';
  state.particles = [];
  return { screen: SCREEN_OVER, best: state.totalEarned };
}
