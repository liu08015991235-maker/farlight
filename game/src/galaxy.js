// The Farlight system, generated from a seed: where each planet sits on
// its orbit, how fast it circles the star, where the asteroids drift, and
// the shape of every surface the rover can drive on. Nothing here draws or
// decides rules — it only lays out the system the world plays in.

import { BELT, FIELD, HOMEPORT, PLANETS, STAR } from './config.js';
import { range } from './random.js';

/** A planet's surface: a seeded height profile the rover drives over. */
function makeTerrain(random, kind) {
  const points = [];
  const count = 48;
  for (let i = 0; i <= count; i += 1) {
    const x = (i / count) * FIELD.width;
    // Gentle rolling hills, rougher on lava and crystal worlds.
    const rough = kind === 'lava' || kind === 'crystal' ? 0.9 : 0.45;
    const base = Math.sin(i * 0.55 + random() * 2) * 26 * rough
      + Math.sin(i * 0.21 + random() * 4) * 42 * rough;
    points.push({ x, y: 560 + base });
  }
  return points;
}

/** Height of the terrain at field x, linearly interpolated. */
export function terrainHeightAt(terrain, x) {
  const clamped = Math.max(0, Math.min(FIELD.width - 1, x));
  const i = Math.floor(clamped / FIELD.width * (terrain.length - 1));
  const a = terrain[i];
  const b = terrain[Math.min(terrain.length - 1, i + 1)];
  const t = (clamped - a.x) / Math.max(1, b.x - a.x);
  return a.y + (b.y - a.y) * t;
}

export function createGalaxy(random) {
  const planets = PLANETS.map((def, index) => {
    const angle = range(random, 0, Math.PI * 2);
    // Outer worlds circle slower, so the chart keeps moving at different rates.
    const angularSpeed = (0.028 + 0.05 / (1 + index * 0.45)) * (random() < 0.5 ? 1 : -1) * 0.5;
    const terrain = makeTerrain(random, def.terrain);
    // Sample points spread across the surface; the discovery site at the far end.
    const samples = [];
    for (let i = 0; i < def.samples; i += 1) {
      samples.push({
        x: 260 + i * 260 + range(random, -40, 40),
        taken: false,
      });
    }
    const crystals = [];
    for (let i = 0; i < (def.fuelCrystals ?? 0); i += 1) {
      crystals.push({ x: 420 + i * 380 + range(random, -30, 30), taken: false });
    }
    return {
      def, index, angle, angularSpeed,
      radius: def.radius, orbit: def.orbit,
      x: 0, y: 0, // filled in by place()
      scanned: false, discovered: false,
      terrain, samples, crystals,
      siteX: 1150,
      siteReached: false,
    };
  });

  const homeport = {
    angle: range(random, 0, Math.PI * 2),
    angularSpeed: 0.03,
    x: 0, y: 0,
  };

  const asteroids = [];
  for (let i = 0; i < BELT.count; i += 1) {
    const angle = range(random, 0, Math.PI * 2);
    const orbit = range(random, BELT.inner, BELT.outer);
    asteroids.push({
      angle, orbit,
      radius: range(random, 5, 13),
      speed: range(random, 0.02, 0.06) * (random() < 0.5 ? 1 : -1),
      spin: range(random, -1.2, 1.2),
      rot: range(random, 0, Math.PI * 2),
      verts: Array.from({ length: 7 }, () => range(random, 0.7, 1.15)),
      x: 0, y: 0,
    });
  }

  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: range(random, 0.5, 1.8),
      phase: range(random, 0, Math.PI * 2),
      speed: range(random, 0.4, 1.6),
    });
  }

  function place() {
    for (const planet of planets) {
      planet.x = STAR.x + Math.cos(planet.angle) * planet.orbit;
      planet.y = STAR.y + Math.sin(planet.angle) * planet.orbit * 0.55;
    }
    homeport.x = STAR.x + Math.cos(homeport.angle) * HOMEPORT.orbit;
    homeport.y = STAR.y + Math.sin(homeport.angle) * HOMEPORT.orbit * 0.55;
    for (const rock of asteroids) {
      rock.x = STAR.x + Math.cos(rock.angle) * rock.orbit;
      rock.y = STAR.y + Math.sin(rock.angle) * rock.orbit * 0.55;
    }
  }

  place();
  return { planets, homeport, asteroids, stars, place };
}
