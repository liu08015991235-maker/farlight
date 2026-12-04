// Keyboard and mouse, read fresh every frame. The ship flies with thrust
// keys (WASD or arrows); a mouse click drops a navigation waypoint the ship
// steers toward on its own. Actions (confirm, interact, log, pause, mute,
// upgrade keys) are edge-triggered: takeActions() returns what was pressed
// since the last call and clears it.

export const ACTION_CONFIRM = 1;
export const ACTION_INTERACT = 2;
export const ACTION_LOG = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_UPGRADE_1 = 32;
export const ACTION_UPGRADE_2 = 64;
export const ACTION_UPGRADE_3 = 128;
export const ACTION_UPGRADE_4 = 256;

const CONFIRM_KEYS = new Set([' ', 'Enter']);
const INTERACT_KEYS = new Set(['e', 'E']);
const LOG_KEYS = new Set(['l', 'L']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const MUTE_KEYS = new Set(['m', 'M']);

export class Input {
  constructor(canvas, toField) {
    this.canvas = canvas;
    this.toField = toField;
    this.keys = new Set();
    this.actions = 0;
    this.waypoint = null;
    this.mouse = { x: 0, y: 0, down: false };

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.key);
      if (CONFIRM_KEYS.has(event.key)) this.actions |= ACTION_CONFIRM;
      else if (INTERACT_KEYS.has(event.key)) this.actions |= ACTION_INTERACT;
      else if (LOG_KEYS.has(event.key)) this.actions |= ACTION_LOG;
      else if (PAUSE_KEYS.has(event.key)) this.actions |= ACTION_PAUSE;
      else if (MUTE_KEYS.has(event.key)) this.actions |= ACTION_MUTE;
      else if (event.key === '1') this.actions |= ACTION_UPGRADE_1;
      else if (event.key === '2') this.actions |= ACTION_UPGRADE_2;
      else if (event.key === '3') this.actions |= ACTION_UPGRADE_3;
      else if (event.key === '4') this.actions |= ACTION_UPGRADE_4;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('pointerdown', (event) => {
      const p = this.toField(event.clientX, event.clientY);
      this.mouse = { x: p.x, y: p.y, down: true };
      this.waypoint = { x: p.x, y: p.y };
      // A click also confirms: it starts the game from the title screen.
      this.actions |= ACTION_CONFIRM;
    });
    canvas.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  /** Thrust direction from the keys: { x, y } each in -1..1, or null when idle. */
  thrustAxis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('A') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('D') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('W') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('S') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  /** Whether a thrust key is held right now (any direction). */
  get thrusting() {
    return this.thrustAxis() !== null;
  }

  takeActions() {
    const taken = this.actions;
    this.actions = 0;
    return taken;
  }

  clearWaypoint() {
    this.waypoint = null;
  }
}
