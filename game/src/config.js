// FARLIGHT — every tuning number and colour in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One stardate day passes every this many seconds of play. */
export const SECONDS_PER_DAY = 18;

/** The star at the middle of the chart. */
export const STAR = { x: 640, y: 360, radius: 46 };

/** The homeport station's orbit around the star. */
export const HOMEPORT = { orbit: 96, radius: 16 };

/** The asteroid belt: a ring of drifting rocks between the crystal and jungle orbits. */
export const BELT = { inner: 356, outer: 384, count: 26 };

export const SHIP = {
  radius: 11,
  thrust: 300, // px/s^2
  maxSpeed: 330,
  drag: 0.45, // velocity lost per second when not thrusting
  fuelBurn: 2.6, // fuel per second of thrust
  fuelMax: 100,
  hullMax: 100,
  scanRange: 78, // distance past a planet's edge where scanning works
  landSpeed: 70, // land only this slow, or the landing is hard
  hardLandingDamage: 16,
  asteroidDamage: 9,
};

/** The rover: driven on a planet's surface. */
export const ROVER = {
  speed: 150,
  accel: 420,
  radius: 10,
  sampleValue: 12, // data per sample point
  crystalFuel: 30, // fuel a frost crystal restores
};

export const SCAN = { data: 8 };

/** Upgrades bought at the homeport with data. */
export const UPGRADES = [
  { id: 'fuel', key: '1', name: '补充燃料', desc: '油箱加满', cost: 0 },
  { id: 'scanner', key: '2', name: '扫描仪 Mk-II', desc: '扫描距离 +60%', cost: 30 },
  { id: 'tank', key: '3', name: '加大油箱', desc: '油箱上限 +50', cost: 40 },
  { id: 'hull', key: '4', name: '船体加固', desc: '修满船体，上限 +25', cost: 35 },
];

export const SCORE = {
  discovery: 100,
  sample: 5,
  scan: 10,
  hullBonus: 1, // per hull point left at the win
  fuelBonus: 1, // per fuel point left at the win
};

/**
 * The six worlds of the Farlight system, in orbit order, plus the anomaly
 * at the system's edge. Each planet carries one discovery site: reach it
 * with the rover and the find goes into the discovery log.
 */
export const PLANETS = [
  {
    id: 'ember', name: '烬火星', en: 'EMBER', orbit: 128, radius: 24,
    colour: '#e2593a', dark: '#7a2413', accent: '#ffb347',
    kind: '熔岩', feature: '熔岩河在黑色玄武岩之间发光，热流从裂缝中升起。',
    site: '熔火遗迹', siteDesc: '一座半埋在凝固熔岩中的环形遗迹，刻着星图。',
    samples: 3, terrain: 'lava',
  },
  {
    id: 'frost', name: '霜晶星', en: 'FROST', orbit: 196, radius: 22,
    colour: '#9fd8ef', dark: '#2e5a74', accent: '#e8fbff',
    kind: '冰霜', feature: '冰盖之下有液态水回响，燃料水晶在冰缝里发光。',
    site: '冰喷泉', siteDesc: '一柱冰水喷上夜空，又落回成晶莹的冰雨。',
    samples: 3, terrain: 'frost', fuelCrystals: 2,
  },
  {
    id: 'tide', name: '潮汐星', en: 'TIDE', orbit: 264, radius: 26,
    colour: '#3f8fd2', dark: '#123a5e', accent: '#7fd4ff',
    kind: '海洋', feature: '整颗星是一片没有陆地的海，潮汐高达数十米。',
    site: '沉没方尖碑', siteDesc: '方尖碑立在浅滩上，潮水退去时露出未知的文字。',
    samples: 3, terrain: 'ocean',
  },
  {
    id: 'prism', name: '晶簇星', en: 'PRISM', orbit: 330, radius: 20,
    colour: '#b678e8', dark: '#4a2270', accent: '#e6c2ff',
    kind: '水晶', feature: '整片平原长满天然水晶，折射着恒星的光。',
    site: '水晶塔', siteDesc: '一座天然水晶塔，塔顶聚焦出一束冷光。',
    samples: 3, terrain: 'crystal',
  },
  {
    id: 'verdant', name: '翠蔓星', en: 'VERDANT', orbit: 402, radius: 28,
    colour: '#58b368', dark: '#1e4d2a', accent: '#c8f7a0',
    kind: '丛林', feature: '藤蔓覆盖了整片大陆，孢子云在林冠上漂浮。',
    site: '藤蔓神庙', siteDesc: '藤蔓缠绕的神庙，门楣上刻着与遗迹相同的星图。',
    samples: 3, terrain: 'jungle',
  },
  {
    id: 'anomaly', name: '远光异常体', en: 'FARLIGHT', orbit: 556, radius: 26,
    colour: '#ffd76a', dark: '#8a6a10', accent: '#fff3c4',
    kind: '异常体', feature: '它在星系边缘静静发光，像一盏等了很久的灯。',
    site: '远光之心', siteDesc: '光芒的源头：一颗悬浮的星核，温暖而安静。',
    samples: 0, terrain: 'anomaly',
  },
];

export const PALETTE = {
  space: '#05070f',
  star: '#ffd76a',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelBorder: 'rgba(140, 180, 255, 0.35)',
  text: '#eef2fb',
  muted: '#93a3c0',
  accent: '#7fd4ff',
  gold: '#ffd76a',
  danger: '#ff6b5e',
  good: '#7be495',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
export const BEST_KEY = 'farlight.best';
