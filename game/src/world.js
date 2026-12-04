// FARLIGHT — the game itself. Owns the screen state (title, playing,
// paused, over, win), the clock, the stardate, the resources and every
// rule: thrust flight, scanning, landing, rover driving, sampling,
// discoveries, the homeport shop, asteroids, fuel and hull. Drawing lives
// in render.js / hud.js / screens.js; this file only decides what happens.

import {
  BELT, FIELD, HOMEPORT, ROVER, SCORE, SECONDS_PER_DAY, SHIP, STAR, UPGRADES,
} from './config.js';
import { createGalaxy, terrainHeightAt } from './galaxy.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAYING = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const MODE_FLIGHT = 'flight';
export const MODE_SURFACE = 'surface';

const DRIFT_TO_OVER = 4; // seconds adrift on empty tanks before the end

export class World {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.screen = SCREEN_TITLE;
    this.mode = MODE_FLIGHT;
    this.bestScore = 0;
    this.reset();
  }

  reset() {
    this.galaxy = createGalaxy(this.rng);
    this.time = 0;
    this.elapsed = 0;
    this.day = 1;
    this.score = 0;
    this.data = 0;
    this.discoveries = 0;
    this.scans = 0;
    this.samplesTaken = 0;
    this.log = [];
    this.banner = null;
    this.shopOpen = false;
    this.logOpen = true;
    this.upgrades = { scanner: false, tank: false, hull: false };
    this.fuelMax = SHIP.fuelMax;
    this.hullMax = SHIP.hullMax;
    this.scanRange = SHIP.scanRange;
    this.ship = {
      x: STAR.x + HOMEPORT.orbit + 40, y: STAR.y - 30,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: this.fuelMax, hull: this.hullMax,
      invulnerable: 0, thrusting: false,
    };
    this.rover = { x: 90, vx: 0, planet: null };
    this.mode = MODE_FLIGHT;
    this.detour = null;
    this.driftTimer = 0;
    this.endReason = '';
    this.endScore = 0;
    this.logLine('启程：离开母港，前往远光异常体。');
  }

  startGame() {
    this.reset();
    this.screen = SCREEN_PLAYING;
  }

  // ---- log -------------------------------------------------------------

  logLine(text) {
    this.log.push({ day: this.day, text });
    if (this.log.length > 40) this.log.shift();
  }

  setBanner(text, seconds = 2.6) {
    this.banner = { text, until: this.time + seconds };
  }

  // ---- helpers -----------------------------------------------------------

  get shipSpeed() {
    return Math.hypot(this.ship.vx, this.ship.vy);
  }

  nearestPlanet(maxDist = Infinity) {
    let best = null;
    let bestDist = maxDist;
    for (const planet of this.galaxy.planets) {
      const d = Math.hypot(planet.x - this.ship.x, planet.y - this.ship.y) - planet.radius;
      if (d < bestDist) { bestDist = d; best = planet; }
    }
    return best === null ? null : { planet: best, dist: bestDist };
  }

  homeportDist() {
    return Math.hypot(this.galaxy.homeport.x - this.ship.x, this.galaxy.homeport.y - this.ship.y);
  }

  /**
   * The point the ship should steer toward for a waypoint: the waypoint
   * itself, unless the direct lane passes through the star's corona, in
   * which case a detour point around the star until the lane is clear.
   */
  waypointTarget(waypoint) {
    if (this.detour) {
      const d = Math.hypot(this.detour.x - this.ship.x, this.detour.y - this.ship.y);
      if (d < 40) this.detour = null;
      else return this.detour;
    }
    const ax = this.ship.x;
    const ay = this.ship.y;
    const bx = waypoint.x - ax;
    const by = waypoint.y - ay;
    const lenSq = bx * bx + by * by;
    if (lenSq < 1) return waypoint;
    const t = Math.max(0, Math.min(1, ((STAR.x - ax) * bx + (STAR.y - ay) * by) / lenSq));
    const cx = ax + bx * t;
    const cy = ay + by * t;
    const clear = Math.hypot(STAR.x - cx, STAR.y - cy);
    if (clear > STAR.radius + 70) return waypoint;
    // Push the midpoint of the lane away from the star until it is clear.
    const mx = (ax + waypoint.x) / 2;
    const my = (ay + waypoint.y) / 2;
    let nx = mx - STAR.x;
    let ny = my - STAR.y;
    const nLen = Math.hypot(nx, ny);
    if (nLen < 10) { nx = -by; ny = bx; }
    else { nx /= nLen; ny /= nLen; }
    this.detour = { x: STAR.x + nx * (STAR.radius + 120), y: STAR.y + ny * (STAR.radius + 120) };
    return this.detour;
  }

  /** What the E key would do right now, for the on-screen prompt. */
  contextAction() {
    if (this.screen !== SCREEN_PLAYING) return null;
    if (this.shopOpen) return { label: '按 E 关闭母港', kind: 'shop' };
    if (this.mode === MODE_SURFACE) {
      if (this.rover.x < 140) return { label: '按 E 返回飞船', kind: 'takeoff' };
      return null;
    }
    if (this.homeportDist() < HOMEPORT.radius + 44) return { label: '按 E 停靠母港（补给 / 升级）', kind: 'shop' };
    const near = this.nearestPlanet();
    if (!near) return null;
    if (near.planet.def.id === 'anomaly') {
      if (!near.planet.scanned && near.dist < this.scanRange) return { label: '按 E 扫描远光异常体', kind: 'scan' };
      if (near.planet.scanned && near.dist < 70) return { label: '按 E 发现远光之心', kind: 'anomaly' };
      return null;
    }
    if (!near.planet.scanned && near.dist < this.scanRange) return { label: `按 E 扫描${near.planet.def.name}`, kind: 'scan' };
    if (near.planet.scanned && near.dist < 46) return { label: `按 E 着陆${near.planet.def.name}`, kind: 'land' };
    return null;
  }

  // ---- actions -----------------------------------------------------------

  scanPlanet(planet) {
    planet.scanned = true;
    this.scans += 1;
    this.data += 8;
    this.score += SCORE.scan;
    this.logLine(`扫描${planet.def.name}：${planet.def.feature}`);
    this.setBanner(`已扫描 ${planet.def.name} · ${planet.def.kind}`);
    this.sound.scan();
  }

  landOn(planet) {
    const hard = this.shipSpeed > SHIP.landSpeed;
    if (hard) {
      this.damage(SHIP.hardLandingDamage, `硬着陆${planet.def.name}，船体受损`);
    } else {
      this.logLine(`着陆${planet.def.name}，漫游车出舱。`);
    }
    this.mode = MODE_SURFACE;
    this.rover = { x: 90, vx: 0, planet };
    this.ship.vx = 0;
    this.ship.vy = 0;
    this.sound.land();
  }

  takeOff() {
    const planet = this.rover.planet;
    if (!planet) return;
    this.mode = MODE_FLIGHT;
    this.ship.x = planet.x;
    this.ship.y = planet.y - planet.radius - 46;
    this.ship.vx = 0;
    this.ship.vy = 0;
    this.ship.fuel = Math.max(0, this.ship.fuel - 2);
    this.logLine(`离开${planet.def.name}，返回轨道。`);
    this.setBanner('已返回轨道');
    this.sound.click();
  }

  discoverAnomaly() {
    const planet = this.galaxy.planets.find((p) => p.def.id === 'anomaly');
    planet.discovered = true;
    this.discoveries += 1;
    this.score += SCORE.discovery;
    this.logLine(`发现远光之心：${planet.def.siteDesc}`);
    this.winGame();
  }

  buyUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    if (id === 'fuel') {
      this.ship.fuel = this.fuelMax;
      this.logLine('母港补给：油箱加满。');
      this.setBanner('燃料已加满');
      this.sound.buy();
      return;
    }
    if (this.upgrades[id]) { this.setBanner('已安装过该升级'); return; }
    if (this.data < def.cost) { this.setBanner(`数据不足：需要 ${def.cost} 数据`); return; }
    this.data -= def.cost;
    this.upgrades[id] = true;
    if (id === 'scanner') this.scanRange = Math.round(SHIP.scanRange * 1.6);
    if (id === 'tank') { this.fuelMax += 50; this.ship.fuel = this.fuelMax; }
    if (id === 'hull') { this.hullMax += 25; this.ship.hull = this.hullMax; }
    this.logLine(`母港升级：${def.name}（${def.desc}）。`);
    this.setBanner(`已安装 ${def.name}`);
    this.sound.buy();
  }

  /** The E key: scan, land, dock, take off, or discover the anomaly. */
  tryInteract() {
    const action = this.contextAction();
    if (!action) return;
    if (action.kind === 'shop') {
      this.shopOpen = !this.shopOpen;
      this.sound.click();
      return;
    }
    if (action.kind === 'takeoff') { this.takeOff(); return; }
    const near = this.nearestPlanet();
    if (!near) return;
    if (action.kind === 'scan') this.scanPlanet(near.planet);
    else if (action.kind === 'land') this.landOn(near.planet);
    else if (action.kind === 'anomaly') this.discoverAnomaly();
  }

  damage(amount, message) {
    if (this.ship.invulnerable > 0) return;
    this.ship.hull = Math.max(0, this.ship.hull - amount);
    this.ship.invulnerable = 1.2;
    if (message) {
      this.logLine(message);
      this.setBanner(message);
    }
    this.sound.damage();
    if (this.ship.hull <= 0) this.endGame('船体解体，飞船化作星尘。');
  }

  endGame(reason) {
    if (this.screen !== SCREEN_PLAYING) return;
    this.screen = SCREEN_OVER;
    this.endReason = reason;
    this.endScore = this.score;
    this.logLine(`任务结束：${reason}`);
    this.sound.lose();
    this.sound.setThrust(false, 0);
  }

  winGame() {
    if (this.screen !== SCREEN_PLAYING) return;
    this.score += Math.round(this.ship.hull) * SCORE.hullBonus + Math.round(this.ship.fuel) * SCORE.fuelBonus;
    this.screen = SCREEN_WIN;
    this.endScore = this.score;
    this.logLine('任务完成：远光已被发现。');
    this.sound.win();
    this.sound.setThrust(false, 0);
  }

  // ---- per-frame update ----------------------------------------------------

  update(dt, input) {
    if (this.screen !== SCREEN_PLAYING) return;
    this.time += dt;
    this.elapsed += dt;
    this.day = 1 + Math.floor(this.elapsed / SECONDS_PER_DAY);
    if (this.banner && this.time > this.banner.until) this.banner = null;
    // The homeport shop is a modal: the system waits while the player shops.
    if (this.shopOpen) return;

    // The system keeps turning under the player.
    for (const planet of this.galaxy.planets) planet.angle += planet.angularSpeed * dt;
    this.galaxy.homeport.angle += this.galaxy.homeport.angularSpeed * dt;
    for (const rock of this.galaxy.asteroids) {
      rock.angle += rock.speed * dt;
      rock.rot += rock.spin * dt;
    }
    this.galaxy.place();

    if (this.mode === MODE_FLIGHT) this.updateFlight(dt, input);
    else this.updateSurface(dt, input);
  }

  updateFlight(dt, input) {
    const ship = this.ship;
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    const axis = input.thrustAxis();
    let thrusting = false;
    let tx = 0;
    let ty = 0;
    if (axis) {
      tx = axis.x; ty = axis.y; thrusting = true;
      input.clearWaypoint();
    } else if (input.waypoint) {
      // Steer toward the waypoint, routing around the star when the direct
      // lane would graze its corona.
      const target = this.waypointTarget(input.waypoint);
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 26) {
        if (target === input.waypoint) input.clearWaypoint();
        else this.detour = null;
      } else if (this.shipSpeed < 130 || dist > 160) {
        tx = dx / dist; ty = dy / dist; thrusting = true;
      }
    }

    if (thrusting && ship.fuel > 0) {
      ship.vx += tx * SHIP.thrust * dt;
      ship.vy += ty * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.angle = Math.atan2(ty, tx);
    }
    // Drag, then clamp to top speed.
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = this.shipSpeed;
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.thrusting = thrusting && ship.fuel > 0;
    this.sound.setThrust(ship.thrusting, Math.min(1, this.shipSpeed / SHIP.maxSpeed));

    // Keep the ship on the chart.
    ship.x = Math.max(16, Math.min(FIELD.width - 16, ship.x));
    ship.y = Math.max(16, Math.min(FIELD.height - 16, ship.y));

    // The star burns: keep clear.
    const starDist = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
    if (starDist < STAR.radius + SHIP.radius) {
      const nx = (ship.x - STAR.x) / starDist;
      const ny = (ship.y - STAR.y) / starDist;
      ship.x = STAR.x + nx * (STAR.radius + SHIP.radius + 1);
      ship.y = STAR.y + ny * (STAR.radius + SHIP.radius + 1);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      this.damage(12, '飞船擦过恒星日冕，船体受损。');
    }

    // Planets are solid: bounce off, hard at speed.
    for (const planet of this.galaxy.planets) {
      const dx = ship.x - planet.x;
      const dy = ship.y - planet.y;
      const d = Math.hypot(dx, dy);
      const min = planet.radius + SHIP.radius;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        ship.x = planet.x + nx * (min + 1);
        ship.y = planet.y + ny * (min + 1);
        const into = ship.vx * nx + ship.vy * ny;
        if (into < 0) {
          ship.vx -= 1.6 * into * nx;
          ship.vy -= 1.6 * into * ny;
        }
        if (this.shipSpeed > 130) this.damage(6, `飞船撞上${planet.def.name}，船体受损。`);
      }
    }

    // The asteroid belt: a wrong lane costs hull.
    for (const rock of this.galaxy.asteroids) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.hypot(dx, dy);
      const min = rock.radius + SHIP.radius;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        ship.x = rock.x + nx * (min + 1);
        ship.y = rock.y + ny * (min + 1);
        ship.vx = nx * 140;
        ship.vy = ny * 140;
        this.damage(SHIP.asteroidDamage, '飞船撞上小行星，船体受损。');
      }
    }

    // Empty tanks: drift, then the end.
    if (ship.fuel <= 0) {
      this.driftTimer += dt;
      if (this.driftTimer > DRIFT_TO_OVER) this.endGame('燃料耗尽，飞船漂流在星海之中。');
    } else {
      this.driftTimer = 0;
    }
  }

  updateSurface(dt, input) {
    const rover = this.rover;
    const planet = rover.planet;
    if (!planet) return;
    const axis = input.thrustAxis();
    let accel = 0;
    if (axis) accel = axis.x * ROVER.accel;
    rover.vx += accel * dt;
    rover.vx *= Math.max(0, 1 - 2.2 * dt);
    rover.vx = Math.max(-ROVER.speed, Math.min(ROVER.speed, rover.vx));
    rover.x = Math.max(26, Math.min(FIELD.width - 26, rover.x + rover.vx * dt));

    // Sample points: drive over one to collect it.
    for (const sample of planet.samples) {
      if (!sample.taken && Math.abs(rover.x - sample.x) < 26) {
        sample.taken = true;
        this.samplesTaken += 1;
        this.data += ROVER.sampleValue;
        this.score += SCORE.sample;
        this.logLine(`采集样本：${planet.def.name}样本（数据 +${ROVER.sampleValue}）。`);
        this.sound.pickup();
      }
    }
    // Frost worlds hide fuel crystals in the ice.
    for (const crystal of planet.crystals) {
      if (!crystal.taken && Math.abs(rover.x - crystal.x) < 26) {
        crystal.taken = true;
        this.ship.fuel = Math.min(this.fuelMax, this.ship.fuel + ROVER.crystalFuel);
        this.logLine(`采集燃料水晶：燃料 +${ROVER.crystalFuel}。`);
        this.setBanner(`燃料水晶 +${ROVER.crystalFuel}`);
        this.sound.crystal();
      }
    }
    // The discovery site, at the far end of the surface.
    if (!planet.siteReached && Math.abs(rover.x - planet.siteX) < 44) {
      planet.siteReached = true;
      planet.discovered = true;
      this.discoveries += 1;
      this.score += SCORE.discovery;
      this.logLine(`发现${planet.def.site}：${planet.def.siteDesc}`);
      this.setBanner(`发现：${planet.def.site}！`, 3.5);
      this.sound.discover();
    }
  }
}
