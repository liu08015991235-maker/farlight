// FARLIGHT — everything the game draws in flight and on the surface:
// the starfield, the star, the orbits, the planets with their labels, the
// homeport, the asteroid belt, the ship, and the rover's terrain. The HUD,
// the discovery log and the screens live in hud.js and screens.js.

import { BELT, FIELD, HOMEPORT, PALETTE, STAR } from './config.js';
import { terrainHeightAt } from './galaxy.js';

/** A soft radial glow centred at (x, y). */
function glow(ctx, x, y, radius, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawSpace(ctx, world) {
  const { galaxy } = world;
  // Deep space.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, '#070b1a');
  bg.addColorStop(0.55, '#05070f');
  bg.addColorStop(1, '#0a0618');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars, twinkling on their own slow clocks.
  for (const star of galaxy.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(world.time * star.speed + star.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit rings, faint so the chart stays readable.
  ctx.strokeStyle = 'rgba(150, 180, 255, 0.14)';
  ctx.lineWidth = 1;
  for (const planet of galaxy.planets) {
    ctx.beginPath();
    ctx.ellipse(STAR.x, STAR.y, planet.orbit, planet.orbit * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The asteroid belt.
  ctx.strokeStyle = 'rgba(180, 170, 150, 0.16)';
  ctx.beginPath();
  ctx.ellipse(STAR.x, STAR.y, (BELT.inner + BELT.outer) / 2, ((BELT.inner + BELT.outer) / 2) * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawStar(ctx, world);
  drawHomeport(ctx, world);
  for (const rock of galaxy.asteroids) drawAsteroid(ctx, rock);
  for (const planet of galaxy.planets) drawPlanet(ctx, planet, world.time);
}

function drawStar(ctx, world) {
  const pulse = 1 + 0.04 * Math.sin(world.time * 1.4);
  glow(ctx, STAR.x, STAR.y, STAR.radius * 4.4, '#ff9d2e', 0.5);
  glow(ctx, STAR.x, STAR.y, STAR.radius * 2.2, '#ffd76a', 0.75);
  const g = ctx.createRadialGradient(
    STAR.x - 10, STAR.y - 12, 4, STAR.x, STAR.y, STAR.radius * pulse,
  );
  g.addColorStop(0, '#fff6d8');
  g.addColorStop(0.6, '#ffcf5e');
  g.addColorStop(1, '#ff8c1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px ' + 'system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('远光星', STAR.x, STAR.y + STAR.radius + 20);
}

function drawHomeport(ctx, world) {
  const hp = world.galaxy.homeport;
  glow(ctx, hp.x, hp.y, 44, '#7fd4ff', 0.35);
  ctx.strokeStyle = '#bfe9ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, HOMEPORT.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e2233';
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, HOMEPORT.radius - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('母港', hp.x, hp.y - HOMEPORT.radius - 8);
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = '#8d8578';
  ctx.beginPath();
  for (let i = 0; i < rock.verts.length; i += 1) {
    const a = (i / rock.verts.length) * Math.PI * 2;
    const r = rock.radius * rock.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, planet, time) {
  const { def } = planet;
  const isAnomaly = def.id === 'anomaly';
  if (isAnomaly) {
    // The anomaly shimmers: rotating diamonds inside a breathing glow.
    const breathe = 1 + 0.12 * Math.sin(time * 2.2);
    glow(ctx, planet.x, planet.y, planet.radius * 4, '#ffd76a', 0.55);
    ctx.save();
    ctx.translate(planet.x, planet.y);
    ctx.rotate(time * 0.5);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.strokeRect(-planet.radius * 0.62 * breathe, -planet.radius * 0.62 * breathe, planet.radius * 1.24 * breathe, planet.radius * 1.24 * breathe);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
    ctx.strokeRect(-planet.radius * 0.45 * breathe, -planet.radius * 0.45 * breathe, planet.radius * 0.9 * breathe, planet.radius * 0.9 * breathe);
    ctx.restore();
    const g = ctx.createRadialGradient(planet.x - 6, planet.y - 8, 2, planet.x, planet.y, planet.radius * 0.8);
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(1, '#ffd76a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius * 0.55 * breathe, 0, Math.PI * 2);
    ctx.fill();
  } else {
    glow(ctx, planet.x, planet.y, planet.radius * 2.4, def.colour, 0.28);
    const g = ctx.createRadialGradient(
      planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.4, 2,
      planet.x, planet.y, planet.radius,
    );
    g.addColorStop(0, def.accent);
    g.addColorStop(0.45, def.colour);
    g.addColorStop(1, def.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks: a darker patch and a pale cap, so no two worlds look alike.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(planet.x + planet.radius * 0.3, planet.y + planet.radius * 0.25, planet.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(planet.x - planet.radius * 0.25, planet.y - planet.radius * 0.45, planet.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    if (planet.discovered) {
      ctx.strokeStyle = '#7be495';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Label: name, kind, and whether it has been scanned or discovered.
  const status = planet.discovered ? ' ✓ 已发现' : planet.scanned ? ' · 已扫描' : '';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.scanned || isAnomaly ? '#ffffff' : 'rgba(238,242,251,0.75)';
  ctx.fillText(`${def.name}${status}`, planet.x, planet.y - planet.radius - 10);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(147,163,192,0.9)';
  ctx.fillText(isAnomaly ? '星系边缘 · 终点' : `${def.kind}行星`, planet.x, planet.y + planet.radius + 16);
}

export function drawShip(ctx, world) {
  const ship = world.ship;
  if (world.screen !== 'playing' && world.screen !== 'paused') return;
  // Blink while invulnerable after a hit.
  if (ship.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 12 + Math.random() * 8;
    const g = ctx.createLinearGradient(-10, 0, -10 - flick - 10, 0);
    g.addColorStop(0, '#ffd76a');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flick - 8, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // The ship: a dart with swept wings and a lit cockpit.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(5, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWaypoint(ctx, world, waypoint) {
  if (!waypoint) return;
  const pulse = 1 + 0.15 * Math.sin(world.time * 5);
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(waypoint.x, waypoint.y, 9 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(waypoint.x - 14, waypoint.y);
  ctx.lineTo(waypoint.x - 5, waypoint.y);
  ctx.moveTo(waypoint.x + 5, waypoint.y);
  ctx.lineTo(waypoint.x + 14, waypoint.y);
  ctx.moveTo(waypoint.x, waypoint.y - 14);
  ctx.lineTo(waypoint.x, waypoint.y - 5);
  ctx.moveTo(waypoint.x, waypoint.y + 5);
  ctx.lineTo(waypoint.x, waypoint.y + 14);
  ctx.stroke();
  ctx.restore();
}

// ---- surface mode ----------------------------------------------------------

const SURFACE_SKY = {
  lava: ['#2a0d08', '#12040a'],
  frost: ['#0a1c2e', '#040a14'],
  ocean: ['#06233d', '#020812'],
  crystal: ['#1d0a33', '#08040f'],
  jungle: ['#0a2412', '#031007'],
  anomaly: ['#241a05', '#0d0902'],
};

export function drawSurface(ctx, world) {
  const planet = world.rover.planet;
  const { def } = planet;
  const sky = SURFACE_SKY[def.terrain] ?? SURFACE_SKY.lava;
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, sky[0]);
  bg.addColorStop(1, sky[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // A few stars above the horizon, a neighbouring world hanging in the
  // sky, and the system's star low on the horizon.
  for (const star of world.galaxy.stars.slice(0, 60)) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(world.time * star.speed + star.phase));
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y * 0.55, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A neighbouring planet in the sky, for depth.
  const skyX = 880 + planet.index * 30;
  const skyY = 132;
  glow(ctx, skyX, skyY, 110, def.colour, 0.3);
  ctx.fillStyle = def.dark;
  ctx.beginPath();
  ctx.arc(skyX, skyY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.colour;
  ctx.beginPath();
  ctx.arc(skyX - 8, skyY - 8, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(238,242,251,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(skyX, skyY, 62, 14, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  glow(ctx, 180, 120, 90, '#ffd76a', 0.5);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(180, 120, 22, 0, Math.PI * 2);
  ctx.fill();

  // A distant ridge, darker than the near ground, for depth.
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 32) {
    const y = 500 + Math.sin(x * 0.008 + planet.index * 2.1) * 22 + Math.sin(x * 0.021 + planet.index) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();

  // The terrain: a filled profile in the planet's colours.
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (const p of planet.terrain) ctx.lineTo(p.x, p.y);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  const tg = ctx.createLinearGradient(0, 480, 0, FIELD.height);
  tg.addColorStop(0, def.colour);
  tg.addColorStop(1, def.dark);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < planet.terrain.length; i += 1) {
    const p = planet.terrain[i];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  // The lander, where the rover started and where it returns.
  const landY = terrainHeightAt(planet.terrain, 90);
  drawLander(ctx, 90, landY);

  // Sample points: glowing markers waiting to be driven over.
  for (const sample of planet.samples) {
    if (sample.taken) continue;
    const y = terrainHeightAt(planet.terrain, sample.x);
    const bob = Math.sin(world.time * 3 + sample.x) * 3;
    glow(ctx, sample.x, y - 18 + bob, 26, def.accent, 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sample.x, y - 18 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('样本', sample.x, y - 34 + bob);
  }
  // Fuel crystals, only on the frost world.
  for (const crystal of planet.crystals) {
    if (crystal.taken) continue;
    const y = terrainHeightAt(planet.terrain, crystal.x);
    glow(ctx, crystal.x, y - 16, 30, '#7fe8ff', 0.7);
    ctx.fillStyle = '#bff4ff';
    ctx.beginPath();
    ctx.moveTo(crystal.x, y - 34);
    ctx.lineTo(crystal.x + 8, y - 12);
    ctx.lineTo(crystal.x - 8, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('燃料水晶', crystal.x, y - 42);
  }

  // The discovery site: a monument at the far end of the surface.
  drawSite(ctx, planet, world.time);

  // The rover.
  drawRover(ctx, world);
}

function drawLander(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#c8d2e8';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-12, -26);
  ctx.lineTo(12, -26);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5d47';
  ctx.fillRect(-12, -30, 24, 5);
  ctx.strokeStyle = '#8b93a3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-20, 8);
  ctx.moveTo(12, 0);
  ctx.lineTo(20, 8);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('着陆器 · 按 E 返回飞船', x, groundY + 24);
}

function drawSite(ctx, planet, time) {
  const { def } = planet;
  const x = planet.siteX;
  const y = terrainHeightAt(planet.terrain, x);
  const shimmer = 0.6 + 0.4 * Math.sin(time * 2);
  glow(ctx, x, y - 46, 70, def.accent, 0.35 * shimmer);
  ctx.save();
  ctx.translate(x, y);
  if (def.terrain === 'frost') {
    // A fountain of ice water.
    ctx.strokeStyle = 'rgba(190, 240, 255, 0.9)';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(i * 14, -46, i * 20, -70 - Math.abs(i) * 6);
      ctx.stroke();
    }
  } else if (def.terrain === 'crystal') {
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(0, -84);
    ctx.lineTo(16, 0);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(0, -84);
    ctx.lineTo(7, 0);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
  } else if (def.terrain === 'lava') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -14, 22, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ocean obelisk, jungle temple: a standing stone with a lit top.
    ctx.fillStyle = '#d8d2c4';
    ctx.fillRect(-10, -64, 20, 64);
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-13, -64);
    ctx.lineTo(0, -80);
    ctx.lineTo(13, -64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = planet.siteReached ? '#7be495' : PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.siteReached ? `✓ ${def.site}` : def.site, x, y - 92);
}

function drawRover(ctx, world) {
  const rover = world.rover;
  const planet = rover.planet;
  const y = terrainHeightAt(planet.terrain, rover.x);
  ctx.save();
  ctx.translate(rover.x, y);
  // Wheels.
  ctx.fillStyle = '#1a1d24';
  ctx.beginPath();
  ctx.arc(-14, -6, 7, 0, Math.PI * 2);
  ctx.arc(14, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a4152';
  ctx.beginPath();
  ctx.arc(-14, -6, 3, 0, Math.PI * 2);
  ctx.arc(14, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  // Body and mast.
  ctx.fillStyle = '#e8eefc';
  ctx.fillRect(-20, -26, 40, 16);
  ctx.fillStyle = '#ff5d47';
  ctx.fillRect(-20, -26, 40, 4);
  ctx.strokeStyle = '#c8d2e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -26);
  ctx.lineTo(10, -38);
  ctx.stroke();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(10, -38, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('漫游车', rover.x, y - 48);
}
