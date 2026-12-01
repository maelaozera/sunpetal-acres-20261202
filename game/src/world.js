// The garden's rules: beds and crops, water and soil, days and seasons, the
// seed shop and the harvest basket. Pure state plus small actions; the renderer
// only reads it, the input only calls its actions, and the screenshot scenes
// drive it forward with the same actions a player would use.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAYS_PER_YEAR, PEST_CHANCE,
  SEASONS, START_COINS, WEATHER, WILT_AFTER_DRY_DAYS,
} from './config.js';
import { pickWeighted, randomInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_YEAR_END = 1;
export const EVENT_MESSAGE = 2;

/** Growth stage of a crop: 0 seed, 1 sprout, 2 growing, 3 ripe and ready. */
export function growthStage(crop) {
  if (crop.growth >= crop.days) return 3;
  if (crop.growth <= 0) return 0;
  if (crop.growth < crop.days / 3) return 1;
  return 2;
}

/** Season name for an absolute day number (day 1 is the first day of Spring). */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** Day inside its season, 1 to 7. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Year number for an absolute day number. */
export function yearOf(day) {
  return Math.floor((day - 1) / DAYS_PER_YEAR) + 1;
}

function emptyPlot() {
  return { crop: null, wet: false, dryDays: 0, pest: false, wilted: false };
}

function emptyCounts() {
  const counts = {};
  for (const key of CROP_ORDER) counts[key] = 0;
  return counts;
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    totalEarned: 0,
    seeds: emptyCounts(),
    harvest: emptyCounts(),
    plots: [],
    weather: 'sunny',
    tomorrow: 'sunny',
    selectedTool: 'water',
    selectedSeed: 'tomato',
    message: 'Welcome to Sunpetal Acres! Plant a seed, water it, and watch it grow.',
    screen: 'title',
    paused: false,
    over: false,
    muted: false,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, pestsShooed: 0 },
    gardener: { plot: 7, action: 'idle', actionT: 0 },
    particles: [],
    flash: null,
  };
  state.seeds.sunflower = 2;
  state.seeds.carrot = 2;
  state.seeds.tomato = 1;
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) state.plots.push(emptyPlot());

  function plotIndex(col, row) {
    return row * BEDS.cols + col;
  }

  function plotAt(x, y) {
    const garden = { x: 24, y: 72, plotW: 118, plotH: 88, gapX: 10, gapY: 10 };
    const col = Math.floor((x - garden.x) / (garden.plotW + garden.gapX));
    const row = Math.floor((y - garden.y) / (garden.plotH + garden.gapY));
    if (col < 0 || col >= BEDS.cols || row < 0 || row >= BEDS.rows) return -1;
    const px = garden.x + col * (garden.plotW + garden.gapX);
    const py = garden.y + row * (garden.plotH + garden.gapY);
    if (x < px || x > px + garden.plotW || y < py || y > py + garden.plotH) return -1;
    return plotIndex(col, row);
  }

  function rollWeather() {
    const keys = Object.keys(WEATHER);
    const weights = keys.map((key) => WEATHER[key].chance);
    return pickWeighted(random, keys, weights);
  }

  function spawnParticles(kind, x, y, count) {
    // Cap the particle list: a long auto-played scene would otherwise pile up
    // thousands of drops that never age in a screenshot and paint over the crops.
    for (let index = 0; index < count; index += 1) {
      if (state.particles.length >= 240) state.particles.shift();
      state.particles.push({
        kind,
        x: x + (random() - 0.5) * 40,
        y: y + (random() - 0.5) * 12,
        vx: (random() - 0.5) * 30,
        vy: kind === 'water' ? 60 + random() * 60 : -30 - random() * 50,
        life: 0.7 + random() * 0.4,
        age: 0,
      });
    }
  }

  function plotCenter(index) {
    const garden = { x: 24, y: 72, plotW: 118, plotH: 88, gapX: 10, gapY: 10 };
    const col = index % BEDS.cols;
    const row = Math.floor(index / BEDS.cols);
    return {
      x: garden.x + col * (garden.plotW + garden.gapX) + garden.plotW / 2,
      y: garden.y + row * (garden.plotH + garden.gapY) + garden.plotH / 2,
    };
  }

  function setMessage(text) {
    state.message = text;
  }

  /** Plant the selected seed in an empty plot. Returns true when it worked. */
  function plantAt(index) {
    const plot = state.plots[index];
    if (!plot || plot.crop) return false;
    const key = state.selectedSeed;
    if (state.seeds[key] <= 0) {
      setMessage(`No ${CROPS[key].name} seeds left — buy more in the Seed Shop.`);
      return false;
    }
    state.seeds[key] -= 1;
    plot.crop = { type: key, growth: 0, days: CROPS[key].days };
    plot.dryDays = 0;
    plot.wilted = false;
    state.stats.planted += 1;
    state.gardener.plot = index;
    state.gardener.action = 'plant';
    state.gardener.actionT = 0.6;
    spawnParticles('leaf', plotCenter(index).x, plotCenter(index).y, 6);
    setMessage(`Planted ${CROPS[key].name}. Water it every day so it grows!`);
    return true;
  }

  /** Water a plot: wet soil, revive a wilted crop, wash aphids away. */
  function waterAt(index) {
    const plot = state.plots[index];
    if (!plot) return false;
    plot.wet = true;
    plot.dryDays = 0;
    if (plot.wilted) {
      plot.wilted = false;
      setMessage('A wilted crop perks up again after a good drink.');
    } else if (plot.pest) {
      plot.pest = false;
      state.stats.pestsShooed += 1;
      setMessage('The watering can washes the aphids away!');
    } else if (plot.crop) {
      setMessage(`Watered the ${CROPS[plot.crop.type].name}.`);
    } else {
      setMessage('Watered the bare soil — ready for seeds.');
    }
    state.stats.watered += 1;
    state.gardener.plot = index;
    state.gardener.action = 'water';
    state.gardener.actionT = 0.9;
    const centre = plotCenter(index);
    spawnParticles('water', centre.x, centre.y - 10, 14);
    return true;
  }

  /** Pick a ripe crop into the harvest basket. */
  function harvestAt(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return false;
    if (growthStage(plot.crop) < 3) {
      setMessage(`That ${CROPS[plot.crop.type].name} is not ripe yet — give it more sun and water.`);
      return false;
    }
    const crop = CROPS[plot.crop.type];
    state.harvest[plot.crop.type] += crop.yield;
    state.stats.harvested += crop.yield;
    state.gardener.plot = index;
    state.gardener.action = 'harvest';
    state.gardener.actionT = 0.7;
    const centre = plotCenter(index);
    spawnParticles('spark', centre.x, centre.y - 20, 10);
    setMessage(`Harvested ${crop.yield} ${crop.name}! Sell the basket for ${crop.sellPrice} coins each.`);
    state.plots[index] = emptyPlot();
    state.plots[index].wet = plot.wet;
    return true;
  }

  /** Dig a plot clear: removes its crop and dries the soil. */
  function clearAt(index) {
    const plot = state.plots[index];
    if (!plot) return false;
    if (!plot.crop && !plot.wet && !plot.pest) {
      setMessage('That bed is already clear.');
      return false;
    }
    state.plots[index] = emptyPlot();
    state.gardener.plot = index;
    state.gardener.action = 'dig';
    state.gardener.actionT = 0.5;
    setMessage('Bed cleared and ready for something new.');
    return true;
  }

  /** Click a plot with the currently selected tool or seed. */
  function useOnPlot(index) {
    if (index < 0 || index >= state.plots.length) return false;
    if (state.selectedTool === 'water') return waterAt(index);
    if (state.selectedTool === 'hand') return harvestAt(index);
    if (state.selectedTool === 'shovel') return clearAt(index);
    return false;
  }

  /** Buy one seed packet when the coins cover it. */
  function buySeed(key) {
    const crop = CROPS[key];
    if (state.coins < crop.seedPrice) {
      setMessage(`Not enough coins for ${crop.name} seeds (${crop.seedPrice} coins). Sell some harvest first!`);
      return false;
    }
    state.coins -= crop.seedPrice;
    state.seeds[key] += 1;
    setMessage(`Bought a ${crop.name} seed packet for ${crop.seedPrice} coins.`);
    return true;
  }

  /** Sell everything in the harvest basket for coins. */
  function sellAll() {
    let total = 0;
    let pieces = 0;
    for (const key of CROP_ORDER) {
      const count = state.harvest[key];
      if (count > 0) {
        total += count * CROPS[key].sellPrice;
        pieces += count;
        state.harvest[key] = 0;
      }
    }
    if (pieces === 0) {
      setMessage('The harvest basket is empty — pick something ripe first.');
      return false;
    }
    state.coins += total;
    state.totalEarned += total;
    state.stats.sold += pieces;
    state.flash = { text: `+${total} coins!`, age: 0 };
    setMessage(`Sold ${pieces} pieces of produce for ${total} coins. The market loves fresh food!`);
    return true;
  }

  /** Advance one day: grow crops, roll weather and pests, turn the season. */
  function endDay() {
    const season = seasonOf(state.day);
    let grown = 0;
    let wilted = 0;
    for (const plot of state.plots) {
      if (!plot.crop) {
        plot.wet = false;
        continue;
      }
      if (plot.pest) {
        plot.wet = false;
        continue;
      }
      if (plot.wet) {
        const inSeason = CROPS[plot.crop.type].seasons.includes(season);
        plot.crop.growth = Math.min(plot.crop.days, plot.crop.growth + (inSeason ? 2 : 1));
        plot.dryDays = 0;
        grown += 1;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= WILT_AFTER_DRY_DAYS && !plot.wilted) {
          plot.wilted = true;
          plot.crop.growth = Math.max(0, plot.crop.growth - 1);
          wilted += 1;
        }
      }
      plot.wet = false;
    }
    state.day += 1;
    state.weather = state.tomorrow;
    state.tomorrow = rollWeather();
    if (state.weather === 'rain') {
      for (const plot of state.plots) plot.wet = true;
    }
    if (random() < PEST_CHANCE) {
      const grown_plots = state.plots
        .map((plot, index) => ({ plot, index }))
        .filter(({ plot }) => plot.crop && !plot.pest);
      if (grown_plots.length > 0) {
        const pick = grown_plots[randomInt(random, grown_plots.length)];
        pick.plot.pest = true;
        setMessage(`Aphids found the ${CROPS[pick.plot.crop.type].name}! Water that bed to wash them off.`);
      }
    } else if (wilted > 0) {
      setMessage(`Day ${state.day - 1} ended: ${grown} crops grew, ${wilted} wilted from thirst. Water daily!`);
    } else {
      setMessage(`Day ${state.day - 1} ended: ${grown} crops grew under a ${WEATHER[state.weather].label.toLowerCase()} sky.`);
    }
    if (state.day > DAYS_PER_YEAR) {
      state.over = true;
      state.screen = 'over';
      return EVENT_YEAR_END;
    }
    return EVENT_MESSAGE;
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.totalEarned = 0;
    state.seeds = emptyCounts();
    state.harvest = emptyCounts();
    state.seeds.sunflower = 2;
    state.seeds.carrot = 2;
    state.seeds.tomato = 1;
    state.plots = [];
    for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) state.plots.push(emptyPlot());
    state.weather = 'sunny';
    state.tomorrow = rollWeather();
    state.selectedTool = 'water';
    state.selectedSeed = 'tomato';
    state.message = 'Welcome to Sunpetal Acres! Plant a seed, water it, and watch it grow.';
    state.screen = 'title';
    state.paused = false;
    state.over = false;
    state.stats = { planted: 0, watered: 0, harvested: 0, sold: 0, pestsShooed: 0 };
    state.gardener = { plot: 7, action: 'idle', actionT: 0 };
    state.particles = [];
    state.flash = null;
  }

  /** Advance particles and the gardener's action pose by `dt` seconds. */
  function step(dt) {
    for (let index = state.particles.length - 1; index >= 0; index -= 1) {
      const particle = state.particles[index];
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.age >= particle.life) state.particles.splice(index, 1);
    }
    if (state.gardener.actionT > 0) {
      state.gardener.actionT -= dt;
      if (state.gardener.actionT <= 0) state.gardener.action = 'idle';
    }
    if (state.flash) {
      state.flash.age += dt;
      if (state.flash.age > 1.4) state.flash = null;
    }
  }

  return {
    state,
    plotAt,
    plotCenter,
    plantAt,
    waterAt,
    harvestAt,
    clearAt,
    useOnPlot,
    buySeed,
    sellAll,
    endDay,
    reset,
    step,
    seasonOf,
    dayInSeason,
    yearOf,
  };
}
