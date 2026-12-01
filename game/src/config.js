// Sunpetal Acres: every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts this many days; a year is four seasons. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;

/** Weather shown on the day it is rolled for. Rain waters every bed for free. */
export const WEATHER = {
  sunny: { label: 'Sunny', chance: 0.6 },
  cloudy: { label: 'Cloudy', chance: 0.25 },
  rain: { label: 'Rainy', chance: 0.15 },
};

/** Chance each dawn that aphids settle on one growing crop. */
export const PEST_CHANCE = 0.18;

/** A crop left dry this many dawns in a row wilts and loses a day of growth. */
export const WILT_AFTER_DRY_DAYS = 2;

/** Coins the gardener starts with. */
export const START_COINS = 40;

/**
 * Every crop the seed shop sells. days is how many watered dawns it needs to
 * ripen; yield is how many pieces one harvest gives; seasons lists the seasons
 * where it grows a day faster (its growth counts double on a watered dawn).
 */
export const CROPS = {
  sunflower: {
    name: 'Sunflower', days: 2, yield: 1, seedPrice: 2, sellPrice: 8,
    seasons: ['Summer', 'Spring'], leaf: '#3f9e4d', fruit: '#f2c230', accent: '#7a4a21',
  },
  carrot: {
    name: 'Carrot', days: 3, yield: 2, seedPrice: 3, sellPrice: 12,
    seasons: ['Spring', 'Autumn'], leaf: '#4caf50', fruit: '#e8702a', accent: '#2f7d32',
  },
  tomato: {
    name: 'Tomato', days: 4, yield: 2, seedPrice: 5, sellPrice: 18,
    seasons: ['Summer'], leaf: '#2e8b3a', fruit: '#d93a2b', accent: '#7cb342',
  },
  corn: {
    name: 'Corn', days: 5, yield: 2, seedPrice: 6, sellPrice: 24,
    seasons: ['Summer'], leaf: '#66a83c', fruit: '#f5d90a', accent: '#8d6e1f',
  },
  pumpkin: {
    name: 'Pumpkin', days: 6, yield: 1, seedPrice: 8, sellPrice: 30,
    seasons: ['Autumn'], leaf: '#3d8b40', fruit: '#ef7d1a', accent: '#2e6b2e',
  },
};
export const CROP_ORDER = ['sunflower', 'carrot', 'tomato', 'corn', 'pumpkin'];

/** Tools on the bottom toolbar, in the order they are drawn. */
export const TOOLS = {
  water: { name: 'Watering Can', key: '1', hint: 'Water a bed' },
  hand: { name: 'Harvest Hand', key: '2', hint: 'Pick ripe crops' },
  shovel: { name: 'Shovel', key: '3', hint: 'Clear a bed' },
};
export const TOOL_ORDER = ['water', 'hand', 'shovel'];

/** The garden beds: rows of plots, each plot one crop. */
export const BEDS = { cols: 6, rows: 4 };

/** Where everything sits on the 1280x720 logical field. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 54 },
  garden: { x: 24, y: 72, plotW: 118, plotH: 88, gapX: 10, gapY: 10 },
  logBar: { x: 24, y: 466, w: 758, h: 34 },
  toolbar: { x: 24, y: 512, w: 758, h: 128, cardW: 92, gap: 4 },
  helpLine: { x: 24, y: 652, w: 758, h: 40 },
  panel: { x: 806, y: 72, w: 450 },
  calendar: { x: 806, y: 72, w: 450, h: 118 },
  shop: { x: 806, y: 202, w: 450, h: 226 },
  harvest: { x: 806, y: 440, w: 450, h: 120 },
  weather: { x: 806, y: 572, w: 450, h: 128 },
  endDay: { x: 1108, y: 8, w: 148, h: 38 },
};

/** Palette: a warm garden morning that shifts a little with the season. */
export const PALETTE = {
  skySpring: ['#bfe3f2', '#e8f6df'],
  skySummer: ['#8ec9ee', '#fdf3c9'],
  skyAutumn: ['#e8b96f', '#fbeed3'],
  skyWinter: ['#aebfd0', '#eef3f6'],
  hill: '#7fb069',
  hillFar: '#a3c98a',
  fence: '#a9805b',
  soilDry: '#8a5a33',
  soilWet: '#5d3a1e',
  soilEdge: '#6e4526',
  panel: '#fff8e7',
  panelEdge: '#d9c39a',
  text: '#3a2a18',
  muted: '#7a6a52',
  accent: '#2e7d32',
  gold: '#b8860b',
  danger: '#c0392b',
};

/** Sky tints per season, so the year feels different as it turns. */
export const SEASON_SKY = {
  Spring: PALETTE.skySpring,
  Summer: PALETTE.skySummer,
  Autumn: PALETTE.skyAutumn,
  Winter: PALETTE.skyWinter,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpetal-acres.best';
