// FARLIGHT — boot and main loop. Owns the canvas, the clock and the
// wiring between input, sound and world; every rule lives in world.js and
// every drawing helper in the module it belongs to.
//
// ?seed=N fixes the galaxy. ?shot=title|flight|surface|anomaly (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { makeRandom } from './random.js';
import {
  ACTION_CONFIRM, ACTION_INTERACT, ACTION_LOG, ACTION_MUTE, ACTION_PAUSE,
  ACTION_UPGRADE_1, ACTION_UPGRADE_2, ACTION_UPGRADE_3, ACTION_UPGRADE_4,
  Input,
} from './input.js';
import { SoundBank } from './audio.js';
import {
  MODE_SURFACE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAYING, SCREEN_TITLE, SCREEN_WIN, World,
} from './world.js';
import { drawShip, drawSpace, drawSurface, drawWaypoint } from './render.js';
import { drawHud } from './hud.js';
import { drawOver, drawPaused, drawTitle, drawWin } from './screens.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

// Live play is seeded from the clock; a staged shot is seeded from its URL
// so the frame is reproducible.
const seed = shotName
  ? (Number.isInteger(seedParam) ? seedParam : 11)
  : (Date.now() % 2147483646) + 1;
const rng = makeRandom(seed);
const sound = new SoundBank();
const world = new World(rng, sound);
world.bestScore = readBest();

// Exposed for local playtesting only: drive the game from a script and
// read its state back. The game never reads this itself.
window.__farlight = { world, sound };

/** Keep the canvas as large as the window allows at the field's aspect. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const cssW = Math.floor(FIELD.width * scale);
  const cssH = Math.floor(FIELD.height * scale);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.floor(FIELD.width * dpr);
  canvas.height = Math.floor(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

const input = new Input(canvas, toField);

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

function announce(message) {
  status.textContent = message;
}

function draw() {
  if (world.mode === MODE_SURFACE && world.screen !== SCREEN_TITLE) drawSurface(ctx, world);
  else drawSpace(ctx, world);
  if (world.screen === SCREEN_PLAYING || world.screen === SCREEN_PAUSED) {
    if (world.mode !== MODE_SURFACE) {
      drawShip(ctx, world);
      drawWaypoint(ctx, world, input.waypoint);
    }
    drawHud(ctx, world);
  }
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (world.screen === SCREEN_OVER) drawOver(ctx, world);
  else if (world.screen === SCREEN_WIN) drawWin(ctx, world);
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  const MAX_FRAME = 0.25;

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) {
        if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) {
          if (world.endScore > world.bestScore) {
            world.bestScore = world.endScore;
            saveBest(world.bestScore);
          }
        }
        world.startGame();
        announce('Playing. Fly to the Farlight anomaly.');
      } else if (world.screen === SCREEN_PAUSED) {
        world.screen = SCREEN_PLAYING;
        announce('Playing.');
      }
    }
    if (world.screen === SCREEN_PLAYING) {
      if (actions & ACTION_INTERACT) {
        sound.unlock();
        world.tryInteract();
      }
      if (actions & ACTION_LOG) {
        world.logOpen = !world.logOpen;
        sound.click();
      }
      if (world.shopOpen) {
        if (actions & ACTION_UPGRADE_1) world.buyUpgrade('fuel');
        else if (actions & ACTION_UPGRADE_2) world.buyUpgrade('scanner');
        else if (actions & ACTION_UPGRADE_3) world.buyUpgrade('tank');
        else if (actions & ACTION_UPGRADE_4) world.buyUpgrade('hull');
      }
      if (actions & ACTION_PAUSE) {
        if (world.shopOpen) world.shopOpen = false;
        else {
          world.screen = SCREEN_PAUSED;
          sound.setThrust(false, 0);
          announce('Paused.');
        }
      }
    } else if (world.screen === SCREEN_PAUSED && (actions & ACTION_PAUSE)) {
      world.screen = SCREEN_PLAYING;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (world.screen === SCREEN_TITLE) {
      // The title's backdrop: the chart turns slowly behind it.
      world.time += STEP;
      for (const planet of world.galaxy.planets) planet.angle += planet.angularSpeed * STEP;
      world.galaxy.place();
    } else if (world.screen === SCREEN_PLAYING) {
      while (accumulator >= STEP) {
        world.update(STEP, input);
        accumulator -= STEP;
        if (world.screen !== SCREEN_PLAYING) break;
      }
      if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) {
        if (world.endScore > world.bestScore) {
          world.bestScore = world.endScore;
          saveBest(world.bestScore);
        }
        announce(world.screen === SCREEN_WIN
          ? `Found the Farlight. Score ${world.endScore}.`
          : `Game over. Score ${world.endScore}.`);
      }
    } else {
      accumulator = 0;
    }
    draw();
  }

  // Leaving the tab pauses a running game rather than letting fuel burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.screen === SCREEN_PLAYING) {
      world.screen = SCREEN_PAUSED;
      sound.setThrust(false, 0);
      announce('Paused.');
    }
  });

  announce('FARLIGHT. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
