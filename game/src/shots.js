// Screenshot staging behind ?shot=title|flight|surface|anomaly&seed=N.
// Each scene is the real game stepped forward at a fixed 1/60 from a
// seeded galaxy, driven by a pilot that flies the ship the way a player
// would (thrust toward a target, brake to arrive soft), so the frame is
// honest gameplay and the same seed always lands on the same frame. The
// screenshot script only has to open the URL and press the shutter.
//
// The anomaly scene plays the whole game through the real rules — scan,
// land, drive the rover to each discovery site, take off — with the ship
// placed beside each world the way a director would, then flies to the
// anomaly and discovers it, so the frame is the real win screen with the
// full discovery log.

import { STAR } from './config.js';
import { MODE_SURFACE, SCREEN_PLAYING, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const STEP = 1 / 60;
const SHOT_SEED = 11;

/** A fake input the director steers: thrustAxis() reads the live axis. */
function pilotInput() {
  const input = {
    axis: null,
    waypoint: null,
    thrustAxis() { return this.axis; },
    clearWaypoint() { this.waypoint = null; },
  };
  return input;
}

/**
 * Fly the ship to a live point (a function returning {x, y}) with a
 * PD controller: full thrust far away, gentle braking as it closes in.
 * Stops when the ship is within `arrive` px and slower than `slow`.
 */
function flyTo(world, input, target, maxSeconds, arrive = 40, slow = 60) {
  let detour = null;
  for (let t = 0; t < maxSeconds; t += STEP) {
    const p = target();
    // Route around the star when the direct lane would graze its corona.
    // The detour latches until the ship reaches it, then the direct lane resumes.
    if (detour && Math.hypot(detour.x - world.ship.x, detour.y - world.ship.y) < 50) detour = null;
    let aim = p;
    if (!detour) {
      const bx = p.x - world.ship.x;
      const by = p.y - world.ship.y;
      const lenSq = bx * bx + by * by;
      if (lenSq > 1) {
        const s = Math.max(0, Math.min(1, ((STAR.x - world.ship.x) * bx + (STAR.y - world.ship.y) * by) / lenSq));
        const cx = world.ship.x + bx * s;
        const cy = world.ship.y + by * s;
        if (Math.hypot(STAR.x - cx, STAR.y - cy) < STAR.radius + 60) {
          let nx = (world.ship.x + p.x) / 2 - STAR.x;
          let ny = (world.ship.y + p.y) / 2 - STAR.y;
          const nLen = Math.hypot(nx, ny);
          if (nLen < 10) { nx = -by; ny = bx; } else { nx /= nLen; ny /= nLen; }
          detour = { x: STAR.x + nx * (STAR.radius + 130), y: STAR.y + ny * (STAR.radius + 130) };
        }
      }
    }
    if (detour) aim = detour;
    const dx = aim.x - world.ship.x;
    const dy = aim.y - world.ship.y;
    const dist = Math.hypot(dx, dy);
    if (aim === p && dist < arrive && world.shipSpeed < slow) {
      input.axis = null;
      return true;
    }
    const want = Math.min(240, dist * 0.9);
    const ax = (dx / Math.max(1, dist)) * want - world.ship.vx;
    const ay = (dy / Math.max(1, dist)) * want - world.ship.vy;
    const len = Math.hypot(ax, ay);
    input.axis = len > 24 ? { x: ax / len, y: ay / len } : null;
    world.update(STEP, input);
    if (world.screen !== SCREEN_PLAYING) return false;
  }
  return false;
}

/** Drive the rover right until it reaches the discovery site (or time runs out). */
function driveToSite(world, input, maxSeconds) {
  for (let t = 0; t < maxSeconds; t += STEP) {
    const rover = world.rover;
    if (!rover.planet) return false;
    input.axis = rover.x < rover.planet.siteX - 20 ? { x: 1, y: 0 } : null;
    world.update(STEP, input);
    if (rover.planet.siteReached) return true;
    if (world.screen !== SCREEN_PLAYING) return false;
  }
  return world.rover.planet?.siteReached ?? false;
}

/** Play one planet through the real rules: scan, land, rover to its site, take off. */
function playPlanet(world, input, planet) {
  // Place the ship beside the world (the director's cut) and fly the last stretch.
  world.ship.x = planet.x + planet.radius + 90;
  world.ship.y = planet.y - 40;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.fuel = world.fuelMax;
  if (!planet.scanned) world.scanPlanet(planet);
  flyTo(world, input, () => ({ x: planet.x, y: planet.y - planet.radius - 30 }), 6, 46, 60);
  world.landOn(planet);
  if (world.mode !== MODE_SURFACE) return false;
  const found = driveToSite(world, input, 16);
  world.takeOff();
  return found;
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  const input = pilotInput();
  world.reset();
  if (name === 'title') {
    world.screen = SCREEN_TITLE;
    for (let i = 0; i < 5 / STEP; i += 1) {
      for (const planet of world.galaxy.planets) planet.angle += planet.angularSpeed * STEP;
      world.galaxy.place();
      world.time += STEP;
    }
    return { screen: SCREEN_TITLE, seed: SHOT_SEED };
  }

  world.startGame();
  world.logOpen = true;

  if (name === 'flight') {
    const ember = world.galaxy.planets[0];
    flyTo(world, input, () => ({ x: ember.x + 70, y: ember.y - 50 }), 20, 90, 80);
    if (!ember.scanned) world.scanPlanet(ember);
    // Settle into a hover beside the scanned world, log open.
    flyTo(world, input, () => ({ x: ember.x + 90, y: ember.y - 60 }), 6, 60, 30);
    input.axis = null;
    world.update(STEP, input);
    return { screen: SCREEN_PLAYING, seed: SHOT_SEED };
  }

  if (name === 'surface') {
    const frost = world.galaxy.planets[1];
    flyTo(world, input, () => ({ x: frost.x + 70, y: frost.y - 50 }), 20, 90, 80);
    if (!frost.scanned) world.scanPlanet(frost);
    flyTo(world, input, () => ({ x: frost.x, y: frost.y - frost.radius - 30 }), 6, 46, 60);
    world.landOn(frost);
    driveToSite(world, input, 16);
    input.axis = null;
    world.update(STEP, input);
    return { screen: SCREEN_PLAYING, seed: SHOT_SEED };
  }

  // anomaly: the full tour, then the discovery at the edge.
  const planets = world.galaxy.planets;
  for (let i = 0; i < 5; i += 1) playPlanet(world, input, planets[i]);
  const anomaly = planets[5];
  world.ship.x = anomaly.x + anomaly.radius + 110;
  world.ship.y = anomaly.y - 60;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.fuel = world.fuelMax;
  if (!anomaly.scanned) world.scanPlanet(anomaly);
  flyTo(world, input, () => ({ x: anomaly.x + 60, y: anomaly.y - 40 }), 6, 64, 50);
  world.discoverAnomaly();
  return { screen: SCREEN_WIN, seed: SHOT_SEED };
}
