// Keyboard and mouse for Sunpetal Acres. The game reads input every frame from
// here and nowhere else: keys arrive as one-shot actions (a press is seen once),
// the mouse as a position plus a queue of clicks, so a click is never lost
// between frames and never fires twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;
export const ACTION_TOOL_WATER = 32;
export const ACTION_TOOL_HAND = 64;
export const ACTION_TOOL_SHOVEL = 128;
export const ACTION_SEED_1 = 256;
export const ACTION_SEED_2 = 512;
export const ACTION_SEED_3 = 1024;
export const ACTION_SEED_4 = 2048;
export const ACTION_SEED_5 = 4096;
export const ACTION_CURSOR_UP = 8192;
export const ACTION_CURSOR_DOWN = 16384;
export const ACTION_CURSOR_LEFT = 32768;
export const ACTION_CURSOR_RIGHT = 65536;

const KEY_ACTIONS = {
  ' ': ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  n: ACTION_END_DAY,
  N: ACTION_END_DAY,
  s: ACTION_SELL,
  S: ACTION_SELL,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
  1: ACTION_TOOL_WATER,
  2: ACTION_TOOL_HAND,
  3: ACTION_TOOL_SHOVEL,
  q: ACTION_SEED_1,
  Q: ACTION_SEED_1,
  w: ACTION_SEED_2,
  W: ACTION_SEED_2,
  e: ACTION_SEED_3,
  E: ACTION_SEED_3,
  r: ACTION_SEED_4,
  R: ACTION_SEED_4,
  t: ACTION_SEED_5,
  T: ACTION_SEED_5,
  ArrowUp: ACTION_CURSOR_UP,
  ArrowDown: ACTION_CURSOR_DOWN,
  ArrowLeft: ACTION_CURSOR_LEFT,
  ArrowRight: ACTION_CURSOR_RIGHT,
};

export function createInput(canvas) {
  const mouse = { x: -1, y: -1, inside: false };
  const clicks = [];
  let pending = 0;
  let preventDefaultKeys = true;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.key];
    if (action === undefined) return;
    pending |= action;
    if (preventDefaultKeys && (event.key === ' ' || event.key.startsWith('Arrow'))) {
      event.preventDefault();
    }
  }

  function onMouseMove(event) {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  }

  function onMouseLeave() {
    mouse.inside = false;
  }

  function onClick(event) {
    const point = toLogical(event);
    clicks.push(point);
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', onMouseLeave);
  canvas.addEventListener('click', onClick);

  return {
    mouse,
    /** One-shot actions pressed since the last call, as a bitmask. */
    takeActions() {
      const actions = pending;
      pending = 0;
      return actions;
    },
    /** Clicks since the last call, oldest first, each {x, y} in logical pixels. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Stop swallowing Space and arrow keys (used while a text field has focus). */
    setPreventDefaultKeys(value) {
      preventDefaultKeys = value;
    },
  };
}
