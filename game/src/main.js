// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps for its particles and poses, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and year end.
//
// ?seed=N fixes the weather and pests. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_YEAR_END } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CURSOR_DOWN, ACTION_CURSOR_LEFT, ACTION_CURSOR_RIGHT,
  ACTION_CURSOR_UP, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_SEED_1,
  ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5, ACTION_SELL,
  ACTION_TOOL_HAND, ACTION_TOOL_SHOVEL, ACTION_TOOL_WATER, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, -1, -1, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audioUnlock = () => audio.unlock();
  window.addEventListener('pointerdown', audioUnlock);
  window.addEventListener('keydown', audioUnlock);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let cursorPlot = 7;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    cursorPlot = 7;
    announce('Playing. Plant seeds, water them daily, and harvest when ripe.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.totalEarned > best) {
      best = world.state.totalEarned;
      saveBest(best);
    }
    announce(`The year is done. You earned ${world.state.totalEarned} coins. Best ${best}.`);
  }

  function applyToolToPlot(index) {
    const state = world.state;
    if (state.selectedTool === 'water') {
      if (world.waterAt(index)) audio.play('water');
    } else if (state.selectedTool === 'hand') {
      if (world.harvestAt(index)) audio.play('harvest');
    } else if (world.clearAt(index)) {
      audio.play('plant');
    }
  }

  function applySeedToPlot(index) {
    if (world.plantAt(index)) audio.play('plant');
    else audio.play('error');
  }

  function handleClick(point) {
    const state = world.state;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    const hit = renderer.hitTest(state, point.x, point.y);
    if (hit.type === 'plot') {
      cursorPlot = hit.index;
      const plot = state.plots[hit.index];
      if (!plot.crop) applySeedToPlot(hit.index);
      else applyToolToPlot(hit.index);
    } else if (hit.type === 'tool') {
      state.selectedTool = hit.key;
      announce(`${hit.key === 'water' ? 'Watering can' : hit.key === 'hand' ? 'Harvest hand' : 'Shovel'} selected.`);
    } else if (hit.type === 'seed') {
      state.selectedSeed = hit.key;
      state.selectedTool = 'water';
      announce(`Seed selected. Click an empty bed to plant it.`);
    } else if (hit.type === 'buy') {
      if (world.buySeed(hit.key)) audio.play('coin');
      else audio.play('error');
    } else if (hit.type === 'sell') {
      if (world.sellAll()) audio.play('coin');
      else audio.play('error');
    } else if (hit.type === 'endDay') {
      if (world.endDay() === EVENT_YEAR_END) {
        audio.play('day');
        endYear();
      } else {
        audio.play('day');
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const state = world.state;
    // Clicks work on every screen: they start the game from the title or the
    // year-end screen, resume from pause, and work the garden while playing.
    for (const click of input.takeClicks()) handleClick(click);
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      state.muted = audio.isMuted();
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_TOOL_WATER) state.selectedTool = 'water';
    if (actions & ACTION_TOOL_HAND) state.selectedTool = 'hand';
    if (actions & ACTION_TOOL_SHOVEL) state.selectedTool = 'shovel';
    const seedActions = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5];
    for (let i = 0; i < seedActions.length; i += 1) {
      if (actions & seedActions[i]) {
        state.selectedSeed = CROP_ORDER[i];
        state.selectedTool = 'water';
      }
    }
    if (actions & ACTION_CURSOR_UP) cursorPlot = Math.max(0, cursorPlot - 6);
    if (actions & ACTION_CURSOR_DOWN) cursorPlot = Math.min(23, cursorPlot + 6);
    if (actions & ACTION_CURSOR_LEFT) cursorPlot = Math.max(0, cursorPlot - 1);
    if (actions & ACTION_CURSOR_RIGHT) cursorPlot = Math.min(23, cursorPlot + 1);
    if (actions & ACTION_CONFIRM) {
      const plot = state.plots[cursorPlot];
      if (!plot.crop) applySeedToPlot(cursorPlot);
      else applyToolToPlot(cursorPlot);
    }
    if (actions & ACTION_SELL) {
      if (world.sellAll()) audio.play('coin');
    }
    if (actions & ACTION_END_DAY) {
      if (world.endDay() === EVENT_YEAR_END) {
        audio.play('day');
        endYear();
      } else {
        audio.play('day');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      world.step(dt);
    }
    const hover = input.mouse.inside ? world.plotAt(input.mouse.x, input.mouse.y) : -1;
    renderer.draw(world.state, screen, best, hover, screen === SCREEN_PLAY ? cursorPlot : -1, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpetal Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
