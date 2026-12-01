// Every pixel of Sunpetal Acres: the sky and hills, the beds and their crops at
// each stage of growth, the gardener with the watering can in hand, and the
// interface around them — the day and season bar, the season calendar, the seed
// shop, the harvest basket and the toolbar. It only reads the world, never
// changes it, and hitTest answers what a click at a point means.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, FONT, LAYOUT, PALETTE,
  SEASONS, SEASON_SKY, TOOLS, TOOL_ORDER, WEATHER,
} from './config.js';
import { dayInSeason, growthStage, seasonOf, yearOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SHOP_ROW_H = 36;
const TOOLBAR_CARD_H = 124;

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '400'} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function seasonSky(season) {
  return SEASON_SKY[season];
}

/** Plot rectangle (logical pixels) for a plot index. */
export function plotRect(index) {
  const garden = LAYOUT.garden;
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: garden.x + col * (garden.plotW + garden.gapX),
    y: garden.y + row * (garden.plotH + garden.gapY),
    w: garden.plotW,
    h: garden.plotH,
  };
}

/** Toolbar card rectangle for the i-th card (tools first, then seeds). */
function toolbarCardRect(i) {
  const bar = LAYOUT.toolbar;
  return {
    x: bar.x + i * (bar.cardW + bar.gap),
    y: bar.y,
    w: bar.cardW,
    h: TOOLBAR_CARD_H,
  };
}

/** Shop row rectangle for the i-th crop. */
function shopRowRect(i) {
  const shop = LAYOUT.shop;
  return { x: shop.x + 10, y: shop.y + 34 + i * SHOP_ROW_H, w: shop.w - 20, h: 32 };
}

function sellButtonRect() {
  const harvest = LAYOUT.harvest;
  return { x: harvest.x + harvest.w - 118, y: harvest.y + harvest.h - 38, w: 106, h: 28 };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/**
 * What a click at logical (x, y) means, or { type: 'none' }. The main loop
 * calls this first; only a click on a bed reaches the world as a plot action.
 */
export function hitTest(state, x, y) {
  if (inside(LAYOUT.endDay, x, y)) return { type: 'endDay' };
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    if (inside(toolbarCardRect(i), x, y)) return { type: 'tool', key: TOOL_ORDER[i] };
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(toolbarCardRect(TOOL_ORDER.length + i), x, y)) {
      return { type: 'seed', key: CROP_ORDER[i] };
    }
    if (inside(shopRowRect(i), x, y)) return { type: 'buy', key: CROP_ORDER[i] };
  }
  if (inside(sellButtonRect(), x, y)) return { type: 'sell' };
  for (let index = 0; index < state.plots.length; index += 1) {
    if (inside(plotRect(index), x, y)) return { type: 'plot', index };
  }
  return { type: 'none' };
}

/** Draw one crop at its growth stage, rooted at (cx, baseY). */
function drawCrop(ctx, type, stage, cx, baseY, size, wilted) {
  const crop = CROPS[type];
  const leaf = wilted ? '#8a7a52' : crop.leaf;
  const fruit = wilted ? '#a08a6a' : crop.fruit;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.lineWidth = 3;
  ctx.strokeStyle = leaf;
  ctx.fillStyle = leaf;
  if (stage === 0) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -8, -12, -6);
    ctx.quadraticCurveTo(-4, -2, 0, 0);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -8, 12, -6);
    ctx.quadraticCurveTo(4, -2, 0, 0);
    ctx.fill();
  } else if (stage === 1) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.45);
    ctx.stroke();
    for (const angle of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(angle) * 10, -size * 0.42, 8, 4, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.6);
    ctx.stroke();
    for (const angle of [-1.0, -0.4, 0.3, 0.9]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(angle) * 15, -size * 0.5, 11, 5, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(-6, -size * 0.62, 3, 0, Math.PI * 2);
    ctx.arc(7, -size * 0.58, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'sunflower') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 1.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-12, -size * 0.5, 12, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(12, -size * 0.62, 12, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(0, -size * 1.25, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(0, -size * 1.25, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'carrot') {
    for (const angle of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(Math.sin(angle) * 16, -size * 0.5, Math.sin(angle) * 20, -size * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.lineTo(0, size * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'tomato') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.55);
    ctx.stroke();
    for (const angle of [-1.1, -0.5, 0.2, 0.8, 1.2]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(angle) * 17, -size * 0.42, 13, 6, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fruit;
    for (const [dx, dy] of [[-13, -size * 0.3], [12, -size * 0.38], [0, -size * 0.55], [-4, -size * 0.2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'corn') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-14, -size * 0.45, 14, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(14, -size * 0.6, 14, 5, 0.6, 0, Math.PI * 2);
    ctx.ellipse(-12, -size * 0.8, 12, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fruit;
    roundedRect(ctx, -6, -size * 1.05, 12, size * 0.5, 6);
    ctx.fill();
  } else if (type === 'pumpkin') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.5, 0);
    ctx.quadraticCurveTo(0, -size * 0.35, size * 0.5, 0);
    ctx.stroke();
    for (const dx of [-20, 0, 20]) {
      ctx.beginPath();
      ctx.ellipse(dx, -size * 0.18, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.05, size * 0.42, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.32);
    ctx.quadraticCurveTo(4, -size * 0.45, 8, -size * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

/** The gardener, standing by a plot, the watering can in hand when it is the tool. */
function drawGardener(ctx, state, time) {
  const rect = plotRect(state.gardener.plot);
  const x = rect.x + rect.w - 14;
  const y = rect.y + rect.h - 4;
  const bob = state.gardener.action === 'idle' ? Math.sin(time * 2) * 1.5 : 0;
  const watering = state.selectedTool === 'water' && state.gardener.action === 'water';
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#5b4636';
  roundedRect(ctx, -11, -16, 9, 16, 3);
  ctx.fill();
  roundedRect(ctx, 2, -16, 9, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#3f7d44';
  roundedRect(ctx, -14, -40, 28, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(-14, -40, 28, 5);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -48, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -55, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -57, 9, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#3f7d44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, -36);
  ctx.lineTo(22, -26);
  ctx.stroke();
  if (state.selectedTool === 'water') {
    ctx.fillStyle = '#3a7bd5';
    roundedRect(ctx, 18, -34, 22, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#3a7bd5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, -30);
    ctx.lineTo(52, watering ? -14 : -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(52, watering ? -13 : -21, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(26, -36, 7, Math.PI, 0);
    ctx.stroke();
  } else if (state.selectedTool === 'shovel') {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, -36);
    ctx.lineTo(30, -8);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(30, -8);
    ctx.lineTo(38, -2);
    ctx.lineTo(33, 4);
    ctx.lineTo(26, -1);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(24, -24, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const alpha = 1 - particle.age / particle.life;
    if (particle.kind === 'water') {
      ctx.fillStyle = `rgba(58, 123, 213, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.kind === 'spark') {
      ctx.fillStyle = `rgba(242, 194, 48, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(63, 158, 77, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(particle.x, particle.y, 4, 2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSky(ctx, state) {
  const season = seasonOf(state.day);
  const [top, bottom] = seasonSky(season);
  const gradient = ctx.createLinearGradient(0, 0, 0, 720);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255, 244, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(1150, 70, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const [cx, cy, w] of [[180, 60, 90], [420, 44, 120], [760, 66, 80]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(320, 400, 640, 460);
  ctx.quadraticCurveTo(960, 510, 1280, 450);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
}

function drawBeds(ctx, state, time, hoverPlot, cursorPlot) {
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    const rect = plotRect(index);
    ctx.fillStyle = plot.wet ? PALETTE.soilWet : PALETTE.soilDry;
    ctx.strokeStyle = PALETTE.soilEdge;
    ctx.lineWidth = 2;
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 2;
    for (let line = 1; line <= 2; line += 1) {
      const y = rect.y + (rect.h / 3) * line;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, y);
      ctx.lineTo(rect.x + rect.w - 8, y);
      ctx.stroke();
    }
    if (plot.wet) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      roundedRect(ctx, rect.x + 6, rect.y + 6, rect.w - 12, 10, 5);
      ctx.fill();
    }
    if (plot.crop) {
      const stage = growthStage(plot.crop);
      const pulse = stage === 3 ? 1 + Math.sin(time * 3 + index) * 0.05 : 1;
      ctx.save();
      ctx.translate(rect.x + rect.w / 2, rect.y + rect.h - 12);
      ctx.scale(pulse, pulse);
      ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h - 12));
      drawCrop(ctx, plot.crop.type, stage, rect.x + rect.w / 2, rect.y + rect.h - 12, 34, plot.wilted);
      ctx.restore();
      if (stage === 3) {
        ctx.strokeStyle = 'rgba(242, 194, 48, 0.9)';
        ctx.lineWidth = 3;
        roundedRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
        ctx.stroke();
        text(ctx, 'RIPE!', rect.x + rect.w - 10, rect.y + 14, 12, '#f2c230', '700', 'right');
      }
      if (plot.pest) {
        ctx.fillStyle = '#3a2a18';
        ctx.beginPath();
        ctx.arc(rect.x + 16, rect.y + 16, 5, 0, Math.PI * 2);
        ctx.arc(rect.x + 26, rect.y + 12, 4, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, '!', rect.x + 21, rect.y + 34, 16, PALETTE.danger, '800', 'center');
      }
      if (plot.wilted) {
        text(ctx, 'thirsty', rect.x + rect.w / 2, rect.y + 14, 11, '#e8dcc8', '700', 'center');
      }
    }
    if (index === hoverPlot || index === cursorPlot) {
      ctx.strokeStyle = index === cursorPlot ? '#f2c230' : 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3;
      roundedRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
      ctx.stroke();
    }
  }
}

function drawTopBar(ctx, state, best) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  text(ctx, 'Sunpetal Acres', 20, 28, 24, '#fdf6e3', '700');
  const season = seasonOf(state.day);
  const weather = WEATHER[state.weather].label;
  text(ctx, `Day ${state.day}  ·  ${season} (day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON})  ·  ${weather}`, 300, 28, 17, '#d8ecc9', '600');
  text(ctx, `Coins: ${state.coins}   Score: ${state.totalEarned}   Best: ${best}`, 1100, 28, 16, '#ffd94d', '700', 'right');
  ctx.fillStyle = '#f2c230';
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  roundedRect(ctx, LAYOUT.endDay.x, LAYOUT.endDay.y, LAYOUT.endDay.w, LAYOUT.endDay.h, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'End Day  (N)', LAYOUT.endDay.x + LAYOUT.endDay.w / 2, LAYOUT.endDay.y + 20, 15, '#3a2a18', '700', 'center');
}

function drawCalendar(ctx, state) {
  const cal = LAYOUT.calendar;
  panel(ctx, cal.x, cal.y, cal.w, cal.h);
  text(ctx, `Season Calendar — Year ${yearOf(state.day)}`, cal.x + 14, cal.y + 16, 15, PALETTE.text, '700');
  const season = seasonOf(state.day);
  const today = dayInSeason(state.day);
  const colW = (cal.w - 28) / 4;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const cx = cal.x + 14 + colW * s + colW / 2;
    const isCurrent = SEASONS[s] === season;
    text(ctx, SEASONS[s], cx, cal.y + 38, 12, isCurrent ? PALETTE.accent : PALETTE.muted, isCurrent ? '700' : '600', 'center');
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const dx = cal.x + 14 + colW * s + 12 + (d - 1) * ((colW - 24) / (DAYS_PER_SEASON - 1));
      const dy = cal.y + 78;
      const done = isCurrent ? d < today : SEASONS.indexOf(season) > s;
      const isToday = isCurrent && d === today;
      ctx.beginPath();
      ctx.arc(dx, dy, isToday ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isToday ? '#f2c230' : done ? PALETTE.accent : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isToday ? '#8a6d1f' : PALETTE.panelEdge;
      ctx.lineWidth = isToday ? 3 : 1.5;
      ctx.stroke();
      if (isToday) text(ctx, 'TODAY', dx, dy + 20, 9, '#8a6d1f', '800', 'center');
    }
  }
}

function drawShop(ctx, state) {
  const shop = LAYOUT.shop;
  panel(ctx, shop.x, shop.y, shop.w, shop.h);
  text(ctx, 'Seed Shop — click a row to buy seeds', shop.x + 14, shop.y + 16, 15, PALETTE.text, '700');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const key = CROP_ORDER[i];
    const crop = CROPS[key];
    const rect = shopRowRect(i);
    const afford = state.coins >= crop.seedPrice;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(46, 125, 50, 0.07)' : 'rgba(0, 0, 0, 0)';
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(rect.x + 14, rect.y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, rect.x + 28, rect.y + 16, 14, PALETTE.text, '600');
    text(ctx, `${crop.days}d · sells ${crop.sellPrice}c`, rect.x + 150, rect.y + 16, 12, PALETTE.muted);
    text(ctx, `Owned: ${state.seeds[key]}`, rect.x + 280, rect.y + 16, 13, PALETTE.text, '600');
    ctx.fillStyle = afford ? PALETTE.accent : '#9a8f7a';
    roundedRect(ctx, rect.x + rect.w - 64, rect.y + 5, 56, 22, 6);
    ctx.fill();
    text(ctx, `Buy ${crop.seedPrice}c`, rect.x + rect.w - 36, rect.y + 17, 12, '#ffffff', '700', 'center');
  }
  text(ctx, 'In-season crops grow twice as fast on watered days.', shop.x + 14, shop.y + shop.h - 12, 12, PALETTE.muted, '400');
}

function drawHarvest(ctx, state) {
  const harvest = LAYOUT.harvest;
  panel(ctx, harvest.x, harvest.y, harvest.w, harvest.h);
  text(ctx, 'Harvest Basket', harvest.x + 14, harvest.y + 16, 15, PALETTE.text, '700');
  let totalValue = 0;
  let totalPieces = 0;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const key = CROP_ORDER[i];
    const count = state.harvest[key];
    totalValue += count * CROPS[key].sellPrice;
    totalPieces += count;
    const x = harvest.x + 14 + i * 86;
    ctx.fillStyle = CROPS[key].fruit;
    ctx.beginPath();
    ctx.arc(x + 8, harvest.y + 44, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${CROPS[key].name}: ${count}`, x + 18, harvest.y + 44, 12, PALETTE.text, '600');
  }
  text(ctx, `${totalPieces} pieces worth ${totalValue} coins`, harvest.x + 14, harvest.y + 72, 13, PALETTE.muted);
  const button = sellButtonRect();
  ctx.fillStyle = totalPieces > 0 ? '#b8860b' : '#9a8f7a';
  roundedRect(ctx, button.x, button.y, button.w, button.h, 6);
  ctx.fill();
  text(ctx, 'Sell All  (S)', button.x + button.w / 2, button.y + 15, 13, '#ffffff', '700', 'center');
}

function drawWeather(ctx, state) {
  const box = LAYOUT.weather;
  panel(ctx, box.x, box.y, box.w, box.h);
  text(ctx, 'Weather & Garden Notes', box.x + 14, box.y + 16, 15, PALETTE.text, '700');
  text(ctx, `Today: ${WEATHER[state.weather].label} — ${state.weather === 'rain' ? 'rain waters every bed for free!' : state.weather === 'cloudy' ? 'soft light, crops grow as usual.' : 'bright sun, water your beds.'}`, box.x + 14, box.y + 44, 13, PALETTE.text);
  text(ctx, `Tomorrow: ${WEATHER[state.tomorrow].label}`, box.x + 14, box.y + 68, 13, PALETTE.text);
  const pests = state.plots.filter((plot) => plot.pest).length;
  const ripe = state.plots.filter((plot) => plot.crop && growthStage(plot.crop) === 3).length;
  const thirsty = state.plots.filter((plot) => plot.crop && !plot.wet).length;
  text(ctx, `Ripe now: ${ripe}   ·   Thirsty beds: ${thirsty}   ·   Aphids: ${pests}`, box.x + 14, box.y + 92, 13, pests > 0 ? PALETTE.danger : PALETTE.text, '600');
  text(ctx, 'Tip: plant what the season rewards — check the calendar.', box.x + 14, box.y + 114, 12, PALETTE.muted);
}

function drawToolbar(ctx, state) {
  const bar = LAYOUT.toolbar;
  text(ctx, 'Tools & Seeds — click to pick, then click a bed', bar.x, bar.y - 8, 13, '#3a2a18', '700');
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const key = TOOL_ORDER[i];
    const rect = toolbarCardRect(i);
    const selected = state.selectedTool === key;
    ctx.fillStyle = selected ? '#e6f2d8' : PALETTE.panel;
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 2;
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.stroke();
    if (key === 'water') {
      ctx.fillStyle = '#3a7bd5';
      roundedRect(ctx, rect.x + 28, rect.y + 22, 36, 20, 5);
      ctx.fill();
      ctx.strokeStyle = '#3a7bd5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x + 64, rect.y + 30);
      ctx.lineTo(rect.x + 80, rect.y + 44);
      ctx.stroke();
    } else if (key === 'hand') {
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(rect.x + 46, rect.y + 32, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rect.x + 30, rect.y + 18);
      ctx.lineTo(rect.x + 62, rect.y + 48);
      ctx.stroke();
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.moveTo(rect.x + 62, rect.y + 48);
      ctx.lineTo(rect.x + 72, rect.y + 54);
      ctx.lineTo(rect.x + 66, rect.y + 62);
      ctx.lineTo(rect.x + 56, rect.y + 54);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, TOOLS[key].name, rect.x + rect.w / 2, rect.y + 66, 12, PALETTE.text, '700', 'center');
    text(ctx, `key ${TOOLS[key].key}`, rect.x + rect.w / 2, rect.y + 84, 11, PALETTE.muted, '400', 'center');
    text(ctx, TOOLS[key].hint, rect.x + rect.w / 2, rect.y + 104, 10, PALETTE.muted, '400', 'center');
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const key = CROP_ORDER[i];
    const crop = CROPS[key];
    const rect = toolbarCardRect(TOOL_ORDER.length + i);
    const selected = state.selectedSeed === key;
    ctx.fillStyle = selected ? '#fff3c4' : PALETTE.panel;
    ctx.strokeStyle = selected ? '#b8860b' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 2;
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.stroke();
    drawCrop(ctx, key, 2, rect.x + rect.w / 2, rect.y + 52, 26, false);
    text(ctx, crop.name, rect.x + rect.w / 2, rect.y + 66, 12, PALETTE.text, '700', 'center');
    text(ctx, `seeds: ${state.seeds[key]}`, rect.x + rect.w / 2, rect.y + 84, 11, PALETTE.muted, '400', 'center');
    text(ctx, `key ${'qwert'[i].toUpperCase()}`, rect.x + rect.w / 2, rect.y + 104, 10, PALETTE.muted, '400', 'center');
  }
  const help = LAYOUT.helpLine;
  text(ctx, 'Click a seed card, then click an empty bed to plant · 1-3 tools · Q-T seeds · N end day · S sell · P pause · M sound', help.x, help.y + 12, 12, '#5a4a32', '600');
}

function drawLog(ctx, state) {
  const log = LAYOUT.logBar;
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  roundedRect(ctx, log.x, log.y, log.w, log.h, 8);
  ctx.fill();
  text(ctx, state.message, log.x + 12, log.y + 18, 13, PALETTE.text, '600');
  if (state.flash) {
    ctx.fillStyle = `rgba(184, 134, 11, ${Math.max(0, 1 - state.flash.age / 1.4)})`;
    text(ctx, state.flash.text, log.x + log.w - 12, log.y + 18, 15, '#b8860b', '800', 'right');
  }
}

function drawTitleOverlay(ctx, state, best) {
  ctx.fillStyle = 'rgba(30, 50, 30, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 130, 700, 440);
  text(ctx, 'Sunpetal Acres', 640, 190, 52, PALETTE.accent, '800', 'center');
  text(ctx, 'A little garden, a whole year of seasons.', 640, 232, 18, PALETTE.muted, '600', 'center');
  const lines = [
    'Plant seeds in the beds, water them every day, and pick them when they are ripe.',
    'Sell the harvest for coins, buy more seeds, and mind what each season rewards.',
    'Rain waters every bed for free. Aphids hate a good splash from the watering can.',
    'One year is 28 days — Spring, Summer, Autumn, Winter. How rich can your garden grow?',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 286 + i * 30, 15, PALETTE.text, '400', 'center'));
  text(ctx, 'Click or press Space to start', 640, 452, 20, PALETTE.accent, '700', 'center');
  text(ctx, `Best score: ${best} coins earned`, 640, 486, 14, PALETTE.muted, '600', 'center');
  text(ctx, 'Mouse + keyboard · 1-3 tools · Q-T seeds · N end day · S sell', 640, 524, 13, PALETTE.muted, '400', 'center');
}

function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 30, 0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'Paused', 640, 330, 48, '#fdf6e3', '800', 'center');
  text(ctx, 'Press P or click to keep gardening', 640, 380, 18, '#fdf6e3', '600', 'center');
}

function drawYearEndOverlay(ctx, state, best) {
  ctx.fillStyle = 'rgba(30, 50, 30, 0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 120, 600, 470);
  text(ctx, 'The year is done!', 640, 178, 40, PALETTE.accent, '800', 'center');
  text(ctx, 'Winter fades and the garden rests under the snow.', 640, 214, 16, PALETTE.muted, '600', 'center');
  const rows = [
    ['Coins earned all year', `${state.totalEarned}`],
    ['Crops planted', `${state.stats.planted}`],
    ['Pieces harvested', `${state.stats.harvested}`],
    ['Pieces sold', `${state.stats.sold}`],
    ['Beds watered', `${state.stats.watered}`],
    ['Aphids washed away', `${state.stats.pestsShooed}`],
    ['Best score', `${Math.max(best, state.totalEarned)} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 258 + i * 34;
    text(ctx, label, 400, y, 16, PALETTE.text, '600');
    text(ctx, value, 880, y, 16, PALETTE.text, '700', 'right');
  });
  text(ctx, 'Press Space to plant another year', 640, 524, 18, PALETTE.accent, '700', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    canvas.width = 1280;
    canvas.height = 720;
    canvas.style.width = `${Math.floor(1280 * scale)}px`;
    canvas.style.height = `${Math.floor(720 * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  /**
   * Paint the whole game. `time` drives only gentle animation (ripe glow,
   * gardener bob); screenshot scenes pass 0 so the frame is the same every run.
   */
  function draw(state, screen, best, hoverPlot, cursorPlot, time) {
    ctx.clearRect(0, 0, 1280, 720);
    drawSky(ctx, state);
    drawBeds(ctx, state, time, hoverPlot, cursorPlot);
    drawGardener(ctx, state, time);
    drawParticles(ctx, state);
    drawTopBar(ctx, state, best);
    drawCalendar(ctx, state);
    drawShop(ctx, state);
    drawHarvest(ctx, state);
    drawWeather(ctx, state);
    drawToolbar(ctx, state);
    drawLog(ctx, state);
    if (screen === SCREEN_TITLE) drawTitleOverlay(ctx, state, best);
    else if (screen === SCREEN_PAUSED) drawPausedOverlay(ctx);
    else if (screen === SCREEN_OVER) drawYearEndOverlay(ctx, state, best);
  }

  return { draw, hitTest, plotRect };
}
