import type { Theme, ThemeId } from '../themes';

export type CosmosPlane = 'sky' | 'surface' | 'subterranean' | 'underworld';

export type ScrollStylePreset = 'auto' | 'silk' | 'lacquer' | 'qinglv';

export type RGB = readonly [number, number, number];

export type Point2D = readonly [number, number];

export interface InkRidgePeak {
  x: number;
  y: number;
  w: number;
  h: number;
  skew: number;
  snow?: boolean;
  fire?: boolean;
  crystal?: boolean;
  seed: number;
}

export interface ForestClusterSpot {
  x: number;
  y: number;
  count: number;
  spread: number;
  jungle?: boolean;
}

export type DomainBorderTone = 'jade' | 'gold' | 'crimson' | 'rose' | 'violet';

export interface DomainBorderLoop {
  id?: string;
  tone: DomainBorderTone;
  points: ReadonlyArray<Point2D>;
}

export type EstateHouseRect = readonly [number, number, number, number];

export interface ScrollFrameOptions {
  title?: string;
  subtitle?: string;
  sealLines?: readonly [string, string];
  showHeaderPills?: boolean;
  showSeal?: boolean;
  sealOffsetX?: number;
  sealOffsetY?: number;
  margin?: number;
}

export interface MapPalette {
  themeId: ThemeId;
  mode: 'dark' | 'light';
  isDark: boolean;
  scrollPreset: ScrollStylePreset;
  plane: CosmosPlane;
  biome?: string;
  // Terrain baker RGB triplets (V4 + backward-compatible fields)
  seaOuter: RGB;
  seaDeep: RGB;
  seaShallow: RGB;
  ripple: RGB;
  rippleInkRgb: RGB;
  coastInkRgb: RGB;
  landPlain: RGB;
  landHill: RGB;
  landWarm: RGB;
  landSnow: RGB;
  landLow: RGB;
  landMid: RGB;
  landHigh: RGB;
  landWest: RGB;
  landSouth: RGB;
  landEast: RGB;
  landNorth: RGB;
  landIce: RGB;
  landVolcano: RGB;
  // Background & grid
  bgInner: string;
  bgOuter: string;
  grid: string;
  // Coast & contours
  coastInk: string;
  coastOuterInk: string;
  // V4 Ink Ridge & Song dynasty mountains
  mtnBody: string;
  mtnWash: string;
  mtnWashHigh: string;
  mtnFireWash: string;
  mtnSnowWash: string;
  mtnShade: string;
  mtnInk: string;
  mtnSubInk: string;
  peakLight: string;
  peakShade: string;
  peakStroke: string;
  snowLight: string;
  fireLight: string;
  cloudWash: string;
  cloudLine: string;
  // V4 Forests
  forestInk: string;
  jungleInk: string;
  // Rivers & waterways
  riverWater: string;
  riverBank: string;
  riverFill: string;
  riverEdge: string;
  waterCycle: string;
  waterTrack: string;
  // Routes & transit arrays
  roadInk: string;
  roadMain: string;
  roadSub: string;
  roadHighlight: string;
  transitStar: string;
  transitOfficial: string;
  transitShadow: string;
  // Territory auras / domain borders
  auraDanger: string;
  auraSafe: string;
  auraStorm: string;
  auraMiasma: string;
  auraSky: string;
  // City walls & urban fabric
  wallFill: string;
  wallStroke: string;
  wallInnerStroke: string;
  streetAxis: string;
  // Landmarks, dots & glyphs
  iconFill: string;
  iconStroke: string;
  iconGold: string;
  iconJade: string;
  iconCrimson: string;
  iconRose: string;
  sealRed: string;
  dotTown: string;
  dotLabel: string;
  iceStroke: string;
  // Frame, inscriptions & plaques
  frameInk: string;
  frameBorder: string;
  frameText: string;
  wmContinent: string;
  wmSea: string;
  wmOuter: string;
  plaqueBg: string;
  plaqueBorder: string;
  plaqueActive: string;
  textPrimary: string;
  textSecondary: string;
}

export interface ResolveMapPaletteOptions {
  plane?: CosmosPlane;
  biome?: string;
  scrollPreset?: ScrollStylePreset;
}

export interface SongMountainOptions {
  snow?: boolean;
  fire?: boolean;
  crystal?: boolean;
  mist?: boolean;
  singlePeak?: boolean;
  opacity?: number;
}

export interface TaperedRiverOptions {
  segmentsPerSpan?: number;
  taperPower?: number;
  invScale?: number;
  fillStyle?: string;
  strokeStyle?: string;
  centerHighlight?: boolean;
}

export type RouteTrackStyle =
  | 'direct'
  | 'indirect'
  | 'selected'
  | 'star_hub'
  | 'official_array'
  | 'shadow_array'
  | 'water_cycle'
  | 'corridor';

export interface RouteTrackOptions {
  curveBow?: number;
  alpha?: number;
  showMilestones?: boolean;
}

export type TerritoryAuraKind = 'danger' | 'hostile' | 'safe' | 'storm' | 'miasma' | 'sky';

export interface CityWallRect {
  x: number;
  y: number;
  width: number;
  height: number;
  chamfer?: number;
}

// ============================================================================
// 1. Deterministic Permutation-Table Noise & Geometry Utilities (100% SSR Safe)
// ============================================================================

const PERM = new Uint8Array(512);
(() => {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let seed = 1337;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
})();

export function hash2d(x: number, y: number, seed = 1): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return v - Math.floor(v);
}

/**
 * Smooth 256-entry permutation-table value noise (eliminates blocky hash artifacts).
 * When `seed === 0`, matches the V4 reference `vnoise(x, y)` exactly.
 */
export function valueNoise2d(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const s = seed === 0 ? 0 : Math.floor(seed);
  const X = (xi + s * 37) & 255;
  const Y = (yi + s * 73) & 255;
  const a = PERM[X + PERM[Y]] / 255;
  const b = PERM[X + 1 + PERM[Y]] / 255;
  const c = PERM[X + PERM[Y + 1]] / 255;
  const d = PERM[X + 1 + PERM[Y + 1]] / 255;
  return a + (b - a) * u + (c + (d - c) * u - (a + (b - a) * u)) * v;
}

/**
 * 6~7 octave multifractal noise with per-octave rotational domain warp
 * to eliminate axis-aligned grid artifacts.
 */
export function fbm2d(x: number, y: number, octaves = 6, seed = 0): number {
  const count = Math.max(1, Math.min(8, Math.floor(octaves)));
  let cx = x;
  let cy = y;
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < count; i++) {
    sum += amp * valueNoise2d(cx * freq, cy * freq, seed);
    norm += amp;
    freq *= 2.07;
    amp *= 0.5;
    const nx = cx * 0.8 - cy * 0.6 + 13.7;
    const ny = cx * 0.6 + cy * 0.8 + 29.3;
    cx = nx;
    cy = ny;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Ridged multifractal noise for tectonic dragon-vein mountain spines.
 */
export function ridgedFbm2d(x: number, y: number, octaves = 4, seed = 0): number {
  const count = Math.max(1, Math.min(8, Math.floor(octaves)));
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < count; i++) {
    const n = 1 - Math.abs(valueNoise2d(x * freq, y * freq, seed) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    freq *= 2.11;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Shortest Euclidean distance from point (px, py) to line segment (ax, ay)-(bx, by).
 */
export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

export function fnv1aUnit(input: string, salt = 1): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 100000) / 100000;
}

export function dampedInvScale(scale: number): number {
  return 1 / Math.pow(Math.max(0.25, scale), 0.72);
}

export function fractalSubdividePolygon(
  points: ReadonlyArray<Point2D>,
  iterations = 4,
  amplitude = 15,
  seed = 5,
): Point2D[] {
  if (points.length < 3 || iterations <= 0) {
    return points.map(p => [p[0], p[1]] as const);
  }
  const refLen = Math.max(55, amplitude * 3.6);
  const hashFreq = amplitude > 25 ? 0.08 : 0.3;
  let cur: Array<[number, number]> = points.map(p => [p[0], p[1]]);
  let amp = amplitude;
  for (let k = 0; k < iterations; k++) {
    const next: Array<[number, number]> = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i];
      const b = cur[(i + 1) % cur.length];
      next.push(a);
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const off = (hash2d(mx * hashFreq, my * hashFreq, seed + k * 13) - 0.5) * amp * Math.min(1.3, len / refLen);
      next.push([mx + (-dy / len) * off, my + (dx / len) * off]);
    }
    cur = next;
    amp *= 0.52;
  }
  return cur;
}

// ============================================================================
// 2. Color Helpers & V4 Scroll / 6-Theme Adaptive Palette Resolver
// ============================================================================

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(rgb: RGB): string {
  return `#${rgb.map(v => clampByte(v).toString(16).padStart(2, '0')).join('')}`;
}

function rgbaStr(rgb: RGB, alpha: number): string {
  return `rgba(${clampByte(rgb[0])}, ${clampByte(rgb[1])}, ${clampByte(rgb[2])}, ${Number(alpha.toFixed(3))})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return [
    clampByte(a[0] + (b[0] - a[0]) * k),
    clampByte(a[1] + (b[1] - a[1]) * k),
    clampByte(a[2] + (b[2] - a[2]) * k),
  ];
}

interface ScrollPaletteSeed {
  themeId: ThemeId;
  scrollPreset: ScrollStylePreset;
  isDark: boolean;
  seaOuter: RGB;
  seaDeep: RGB;
  seaShallow: RGB;
  landPlain: RGB;
  landHill: RGB;
  landHigh: RGB;
  landWarm: RGB;
  landSnow: RGB;
  coastInkRgb: RGB;
  rippleInkRgb: RGB;
  mtnBody: string;
  mtnWash: string;
  mtnWashHigh: string;
  mtnFireWash: string;
  mtnSnowWash: string;
  mtnShade: string;
  mtnInk: string;
  mtnSubInk: string;
  forestInk: string;
  jungleInk: string;
  riverWater: string;
  riverBank: string;
  roadInk: string;
  waterTrack: string;
  grid: string;
  frameInk: string;
  wmContinent: string;
  wmSea: string;
  wmOuter: string;
  dotTown: string;
  dotLabel: string;
  plaqueBg: string;
  plaqueBorder: string;
  plaqueActive: string;
  textPrimary: string;
  textSecondary: string;
  sealRed: string;
  jade: string;
  gold: string;
  rose: string;
  iceStroke: string;
}

function hydrateMapPalette(seed: ScrollPaletteSeed): MapPalette {
  const isDark = seed.isDark;
  const coastHex = rgbToHex(seed.coastInkRgb);
  const bgInner = rgbToHex(seed.seaDeep);
  const bgOuter = rgbToHex(seed.seaOuter);

  return {
    themeId: seed.themeId,
    mode: isDark ? 'dark' : 'light',
    isDark,
    scrollPreset: seed.scrollPreset,
    plane: 'surface',
    seaOuter: seed.seaOuter,
    seaDeep: seed.seaDeep,
    seaShallow: seed.seaShallow,
    ripple: seed.rippleInkRgb,
    rippleInkRgb: seed.rippleInkRgb,
    coastInkRgb: seed.coastInkRgb,
    landPlain: seed.landPlain,
    landHill: seed.landHill,
    landWarm: seed.landWarm,
    landSnow: seed.landSnow,
    landLow: seed.landPlain,
    landMid: seed.landHill,
    landHigh: seed.landHigh,
    landWest: mixRgb(seed.landPlain, seed.landWarm, 0.52),
    landSouth: seed.landWarm,
    landEast: mixRgb(seed.landPlain, seed.landHill, 0.65),
    landNorth: mixRgb(seed.landPlain, seed.landSnow, 0.55),
    landIce: seed.landSnow,
    landVolcano: mixRgb(seed.landWarm, isDark ? [92, 42, 34] : [196, 146, 124], 0.55),
    bgInner,
    bgOuter,
    grid: seed.grid,
    coastInk: coastHex,
    coastOuterInk: rgbaStr(seed.coastInkRgb, isDark ? 0.34 : 0.38),
    mtnBody: seed.mtnBody,
    mtnWash: seed.mtnWash,
    mtnWashHigh: seed.mtnWashHigh,
    mtnFireWash: seed.mtnFireWash,
    mtnSnowWash: seed.mtnSnowWash,
    mtnShade: seed.mtnShade,
    mtnInk: seed.mtnInk,
    mtnSubInk: seed.mtnSubInk,
    peakLight: seed.mtnWashHigh,
    peakShade: seed.mtnShade,
    peakStroke: seed.mtnInk,
    snowLight: seed.mtnSnowWash,
    fireLight: seed.mtnFireWash,
    cloudWash: isDark ? 'rgba(232, 224, 206, 0.12)' : 'rgba(252, 248, 238, 0.62)',
    cloudLine: seed.mtnSubInk,
    forestInk: seed.forestInk,
    jungleInk: seed.jungleInk,
    riverWater: seed.riverWater,
    riverBank: seed.riverBank,
    riverFill: seed.riverWater,
    riverEdge: seed.riverBank,
    waterCycle: seed.waterTrack,
    waterTrack: seed.waterTrack,
    roadInk: seed.roadInk,
    roadMain: seed.gold,
    roadSub: seed.roadInk,
    roadHighlight: seed.plaqueActive,
    transitStar: seed.gold,
    transitOfficial: seed.jade,
    transitShadow: seed.rose,
    auraDanger: isDark ? 'rgba(184, 60, 54, 0.22)' : 'rgba(176, 53, 42, 0.18)',
    auraSafe: isDark ? 'rgba(73, 158, 135, 0.20)' : 'rgba(53, 115, 98, 0.16)',
    auraStorm: isDark ? 'rgba(164, 124, 226, 0.22)' : 'rgba(116, 78, 156, 0.18)',
    auraMiasma: isDark ? 'rgba(168, 92, 118, 0.22)' : 'rgba(142, 74, 96, 0.18)',
    auraSky: isDark ? 'rgba(112, 186, 214, 0.22)' : 'rgba(64, 124, 146, 0.18)',
    wallFill: isDark ? 'rgba(42, 34, 31, 0.62)' : 'rgba(222, 208, 182, 0.64)',
    wallStroke: seed.mtnInk,
    wallInnerStroke: isDark ? bgInner : '#f5ecd8',
    streetAxis: seed.grid,
    iconFill: isDark ? '#1e191a' : '#f6eedc',
    iconStroke: seed.mtnInk,
    iconGold: seed.gold,
    iconJade: seed.jade,
    iconCrimson: seed.sealRed,
    iconRose: seed.rose,
    sealRed: seed.sealRed,
    dotTown: seed.dotTown,
    dotLabel: seed.dotLabel,
    iceStroke: seed.iceStroke,
    frameInk: seed.frameInk,
    frameBorder: seed.frameInk,
    frameText: seed.textSecondary,
    wmContinent: seed.wmContinent,
    wmSea: seed.wmSea,
    wmOuter: seed.wmOuter,
    plaqueBg: seed.plaqueBg,
    plaqueBorder: seed.plaqueBorder,
    plaqueActive: seed.plaqueActive,
    textPrimary: seed.textPrimary,
    textSecondary: seed.textSecondary,
  };
}

function buildSilkScrollSeed(themeId: ThemeId, scrollPreset: ScrollStylePreset): ScrollPaletteSeed {
  // V4 古卷熟绢 (THEMES[0])
  return {
    themeId,
    scrollPreset,
    isDark: false,
    seaOuter: [176, 164, 138],
    seaDeep: [194, 182, 156],
    seaShallow: [214, 202, 176],
    landPlain: [231, 218, 192],
    landHill: [215, 200, 169],
    landHigh: [188, 175, 145],
    landWarm: [224, 198, 168],
    landSnow: [242, 241, 235],
    coastInkRgb: [76, 60, 44],
    rippleInkRgb: [128, 112, 90],
    mtnBody: '#ded0b3',
    mtnWash: 'rgba(114, 134, 112, 0.34)',
    mtnWashHigh: 'rgba(82, 112, 108, 0.44)',
    mtnFireWash: 'rgba(176, 92, 64, 0.38)',
    mtnSnowWash: 'rgba(248, 248, 244, 0.84)',
    mtnShade: 'rgba(82, 66, 48, 0.28)',
    mtnInk: '#3b2e22',
    mtnSubInk: 'rgba(72, 56, 42, 0.62)',
    forestInk: 'rgba(74, 92, 64, 0.58)',
    jungleInk: 'rgba(58, 96, 66, 0.66)',
    riverWater: '#95a899',
    riverBank: 'rgba(86, 72, 54, 0.56)',
    roadInk: 'rgba(104, 78, 52, 0.62)',
    waterTrack: 'rgba(64, 116, 128, 0.48)',
    grid: 'rgba(110, 90, 66, 0.13)',
    frameInk: 'rgba(92, 72, 50, 0.60)',
    wmContinent: 'rgba(74, 56, 38, 0.22)',
    wmSea: 'rgba(68, 56, 40, 0.34)',
    wmOuter: 'rgba(68, 54, 38, 0.44)',
    dotTown: '#54402e',
    dotLabel: '#36281c',
    plaqueBg: 'rgba(246, 238, 220, 0.94)',
    plaqueBorder: 'rgba(104, 82, 56, 0.68)',
    plaqueActive: '#a8362b',
    textPrimary: '#261c14',
    textSecondary: '#63503c',
    sealRed: '#b0352a',
    jade: '#357362',
    gold: '#8f6524',
    rose: '#963f52',
    iceStroke: 'rgba(116, 142, 152, 0.62)',
  };
}

function buildLacquerScrollSeed(themeId: ThemeId, scrollPreset: ScrollStylePreset): ScrollPaletteSeed {
  // V4 玄漆泥金 (THEMES[1])
  return {
    themeId,
    scrollPreset,
    isDark: true,
    seaOuter: [11, 9, 13],
    seaDeep: [17, 15, 20],
    seaShallow: [26, 23, 29],
    landPlain: [39, 33, 30],
    landHill: [49, 40, 35],
    landHigh: [62, 50, 42],
    landWarm: [52, 36, 31],
    landSnow: [96, 106, 116],
    coastInkRgb: [192, 158, 106],
    rippleInkRgb: [122, 98, 68],
    mtnBody: '#28211f',
    mtnWash: 'rgba(168, 136, 86, 0.20)',
    mtnWashHigh: 'rgba(196, 158, 98, 0.28)',
    mtnFireWash: 'rgba(196, 78, 48, 0.34)',
    mtnSnowWash: 'rgba(182, 198, 212, 0.46)',
    mtnShade: 'rgba(10, 8, 11, 0.64)',
    mtnInk: '#d6b278',
    mtnSubInk: 'rgba(196, 162, 108, 0.54)',
    forestInk: 'rgba(142, 126, 92, 0.46)',
    jungleInk: 'rgba(118, 138, 96, 0.48)',
    riverWater: '#1a252d',
    riverBank: 'rgba(184, 150, 98, 0.50)',
    roadInk: 'rgba(186, 152, 102, 0.48)',
    waterTrack: 'rgba(108, 186, 212, 0.42)',
    grid: 'rgba(196, 162, 108, 0.09)',
    frameInk: 'rgba(196, 162, 108, 0.48)',
    wmContinent: 'rgba(214, 182, 128, 0.16)',
    wmSea: 'rgba(196, 168, 122, 0.28)',
    wmOuter: 'rgba(212, 182, 132, 0.36)',
    dotTown: '#cfa96e',
    dotLabel: 'rgba(232, 212, 178, 0.84)',
    plaqueBg: 'rgba(22, 18, 21, 0.92)',
    plaqueBorder: 'rgba(198, 162, 106, 0.64)',
    plaqueActive: '#f6d592',
    textPrimary: '#f4e8d4',
    textSecondary: '#b8a68d',
    sealRed: '#b83c36',
    jade: '#499e87',
    gold: '#d4a656',
    rose: '#b85c74',
    iceStroke: 'rgba(156, 188, 206, 0.48)',
  };
}

function buildQinglvScrollSeed(themeId: ThemeId, scrollPreset: ScrollStylePreset): ScrollPaletteSeed {
  // V4 千里青绿 (THEMES[2])
  return {
    themeId,
    scrollPreset,
    isDark: true,
    seaOuter: [11, 23, 28],
    seaDeep: [17, 34, 40],
    seaShallow: [29, 54, 58],
    landPlain: [48, 56, 45],
    landHill: [46, 76, 63],
    landHigh: [42, 96, 95],
    landWarm: [66, 56, 44],
    landSnow: [182, 206, 212],
    coastInkRgb: [204, 174, 116],
    rippleInkRgb: [116, 148, 138],
    mtnBody: '#304339',
    mtnWash: 'rgba(72, 158, 126, 0.42)',
    mtnWashHigh: 'rgba(46, 118, 136, 0.52)',
    mtnFireWash: 'rgba(204, 88, 56, 0.44)',
    mtnSnowWash: 'rgba(224, 240, 246, 0.72)',
    mtnShade: 'rgba(12, 26, 32, 0.62)',
    mtnInk: '#e2c486',
    mtnSubInk: 'rgba(164, 204, 184, 0.58)',
    forestInk: 'rgba(24, 58, 48, 0.66)',
    jungleInk: 'rgba(32, 86, 62, 0.68)',
    riverWater: '#1c404a',
    riverBank: 'rgba(198, 172, 118, 0.50)',
    roadInk: 'rgba(212, 186, 132, 0.50)',
    waterTrack: 'rgba(116, 212, 226, 0.46)',
    grid: 'rgba(198, 184, 142, 0.10)',
    frameInk: 'rgba(206, 178, 120, 0.48)',
    wmContinent: 'rgba(228, 214, 176, 0.18)',
    wmSea: 'rgba(192, 214, 202, 0.30)',
    wmOuter: 'rgba(212, 226, 214, 0.38)',
    dotTown: '#dfbe7e',
    dotLabel: 'rgba(238, 230, 208, 0.86)',
    plaqueBg: 'rgba(16, 30, 34, 0.92)',
    plaqueBorder: 'rgba(204, 176, 118, 0.62)',
    plaqueActive: '#ffe19c',
    textPrimary: '#f5efe0',
    textSecondary: '#b6c4ba',
    sealRed: '#c24038',
    jade: '#4bb39a',
    gold: '#d9ae5f',
    rose: '#c4667c',
    iceStroke: 'rgba(176, 220, 228, 0.52)',
  };
}

function buildAutoSeedForTheme(theme: Theme): ScrollPaletteSeed {
  const id = theme.id;

  if (id === 'shanhai') {
    return buildSilkScrollSeed(id, 'auto');
  }
  if (id === 'lantern') {
    return buildLacquerScrollSeed(id, 'auto');
  }
  if (id === 'duskInk') {
    return buildQinglvScrollSeed(id, 'auto');
  }

  if (id === 'peachPudding') {
    // 暖杏熟宣：温润米杏宣纸古卷，佐蜜桃朱砂与清茶石绿
    return {
      themeId: id,
      scrollPreset: 'auto',
      isDark: false,
      seaOuter: [204, 186, 174],
      seaDeep: [218, 202, 190],
      seaShallow: [235, 222, 210],
      landPlain: [246, 236, 222],
      landHill: [232, 214, 196],
      landHigh: [209, 188, 168],
      landWarm: [238, 206, 194],
      landSnow: [250, 248, 246],
      coastInkRgb: [104, 68, 66],
      rippleInkRgb: [154, 120, 114],
      mtnBody: '#ebdacc',
      mtnWash: 'rgba(92, 146, 124, 0.34)',
      mtnWashHigh: 'rgba(66, 128, 112, 0.44)',
      mtnFireWash: 'rgba(206, 98, 112, 0.36)',
      mtnSnowWash: 'rgba(255, 252, 250, 0.88)',
      mtnShade: 'rgba(104, 68, 64, 0.24)',
      mtnInk: '#563836',
      mtnSubInk: 'rgba(102, 68, 66, 0.56)',
      forestInk: 'rgba(64, 116, 94, 0.56)',
      jungleInk: 'rgba(50, 118, 92, 0.64)',
      riverWater: '#9ab9b8',
      riverBank: 'rgba(106, 76, 72, 0.50)',
      roadInk: 'rgba(136, 86, 82, 0.58)',
      waterTrack: 'rgba(62, 134, 142, 0.46)',
      grid: 'rgba(164, 108, 114, 0.13)',
      frameInk: 'rgba(136, 84, 92, 0.54)',
      wmContinent: 'rgba(96, 58, 54, 0.22)',
      wmSea: 'rgba(84, 72, 74, 0.32)',
      wmOuter: 'rgba(98, 68, 68, 0.40)',
      dotTown: '#6e4542',
      dotLabel: '#452b29',
      plaqueBg: 'rgba(254, 248, 242, 0.95)',
      plaqueBorder: 'rgba(176, 104, 120, 0.62)',
      plaqueActive: '#c84567',
      textPrimary: '#362321',
      textSecondary: '#735753',
      sealRed: '#c2475c',
      jade: '#2e8b6d',
      gold: '#b06a2c',
      rose: '#c84b74',
      iceStroke: 'rgba(128, 158, 174, 0.58)',
    };
  }

  if (id === 'starrailGlass') {
    // 玄夜星轨泥银：深穹黛蓝宣绢与流银冰青墨线
    return {
      themeId: id,
      scrollPreset: 'auto',
      isDark: true,
      seaOuter: [8, 12, 24],
      seaDeep: [13, 20, 38],
      seaShallow: [22, 35, 62],
      landPlain: [27, 38, 62],
      landHill: [35, 51, 80],
      landHigh: [48, 66, 98],
      landWarm: [52, 42, 66],
      landSnow: [152, 186, 212],
      coastInkRgb: [164, 210, 232],
      rippleInkRgb: [96, 142, 176],
      mtnBody: '#1e2c48',
      mtnWash: 'rgba(96, 178, 212, 0.28)',
      mtnWashHigh: 'rgba(122, 198, 232, 0.38)',
      mtnFireWash: 'rgba(212, 92, 114, 0.36)',
      mtnSnowWash: 'rgba(214, 236, 252, 0.64)',
      mtnShade: 'rgba(6, 10, 22, 0.66)',
      mtnInk: '#b9daf0',
      mtnSubInk: 'rgba(154, 198, 228, 0.52)',
      forestInk: 'rgba(92, 148, 166, 0.48)',
      jungleInk: 'rgba(72, 166, 168, 0.52)',
      riverWater: '#152d44',
      riverBank: 'rgba(148, 204, 232, 0.48)',
      roadInk: 'rgba(202, 184, 146, 0.46)',
      waterTrack: 'rgba(92, 225, 230, 0.46)',
      grid: 'rgba(148, 188, 248, 0.09)',
      frameInk: 'rgba(146, 202, 232, 0.44)',
      wmContinent: 'rgba(204, 222, 250, 0.16)',
      wmSea: 'rgba(146, 204, 232, 0.28)',
      wmOuter: 'rgba(168, 194, 232, 0.34)',
      dotTown: '#a8d4ee',
      dotLabel: 'rgba(224, 236, 255, 0.86)',
      plaqueBg: 'rgba(12, 19, 38, 0.92)',
      plaqueBorder: 'rgba(116, 204, 226, 0.58)',
      plaqueActive: '#7ce8ec',
      textPrimary: '#eef3ff',
      textSecondary: '#9fb2d4',
      sealRed: '#d45d79',
      jade: '#5ce1e6',
      gold: '#f0c678',
      rose: '#e688b2',
      iceStroke: 'rgba(168, 224, 248, 0.52)',
    };
  }

  // velvetOpera: 绛漆描金（暗绛紫漆底配描金古卷墨线）
  return {
    themeId: id,
    scrollPreset: 'auto',
    isDark: true,
    seaOuter: [13, 7, 15],
    seaDeep: [20, 11, 22],
    seaShallow: [32, 18, 34],
    landPlain: [42, 26, 36],
    landHill: [54, 33, 44],
    landHigh: [69, 44, 52],
    landWarm: [66, 32, 42],
    landSnow: [132, 122, 144],
    coastInkRgb: [216, 180, 132],
    rippleInkRgb: [148, 108, 122],
    mtnBody: '#2b1925',
    mtnWash: 'rgba(186, 136, 116, 0.24)',
    mtnWashHigh: 'rgba(214, 166, 124, 0.32)',
    mtnFireWash: 'rgba(218, 72, 102, 0.38)',
    mtnSnowWash: 'rgba(232, 218, 224, 0.54)',
    mtnShade: 'rgba(10, 5, 12, 0.66)',
    mtnInk: '#e4c28e',
    mtnSubInk: 'rgba(214, 174, 136, 0.52)',
    forestInk: 'rgba(148, 112, 122, 0.46)',
    jungleInk: 'rgba(132, 128, 108, 0.48)',
    riverWater: '#22172c',
    riverBank: 'rgba(212, 172, 126, 0.48)',
    roadInk: 'rgba(216, 182, 138, 0.46)',
    waterTrack: 'rgba(196, 146, 218, 0.42)',
    grid: 'rgba(232, 198, 148, 0.085)',
    frameInk: 'rgba(222, 182, 134, 0.46)',
    wmContinent: 'rgba(236, 206, 166, 0.16)',
    wmSea: 'rgba(206, 152, 174, 0.28)',
    wmOuter: 'rgba(218, 178, 168, 0.34)',
    dotTown: '#deb982',
    dotLabel: 'rgba(242, 226, 214, 0.86)',
    plaqueBg: 'rgba(24, 13, 24, 0.92)',
    plaqueBorder: 'rgba(218, 156, 148, 0.58)',
    plaqueActive: '#f2d39c',
    textPrimary: '#f6ede6',
    textSecondary: '#c2aab6',
    sealRed: '#d44568',
    jade: '#62c49e',
    gold: '#e6c286',
    rose: '#eb789c',
    iceStroke: 'rgba(198, 178, 210, 0.48)',
  };
}

export function resolveMapPalette(theme: Theme, options?: ResolveMapPaletteOptions): MapPalette {
  const plane: CosmosPlane = options?.plane ?? 'surface';
  const biome = options?.biome;
  const scrollPreset: ScrollStylePreset = options?.scrollPreset ?? 'auto';

  let seed: ScrollPaletteSeed;
  if (scrollPreset === 'silk') {
    seed = buildSilkScrollSeed(theme.id, 'silk');
  } else if (scrollPreset === 'lacquer') {
    seed = buildLacquerScrollSeed(theme.id, 'lacquer');
  } else if (scrollPreset === 'qinglv') {
    seed = buildQinglvScrollSeed(theme.id, 'qinglv');
  } else {
    seed = buildAutoSeedForTheme(theme);
  }

  const pal = hydrateMapPalette(seed);
  pal.plane = plane;
  pal.biome = biome;
  const isLight = !pal.isDark;

  // Plane atmosphere refinements (gentle, silk-consistent across all presets)
  if (plane === 'underworld' || biome === 'underworld') {
    const k = isLight ? 0.44 : 0.62;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [184, 178, 192] : [9, 7, 16], k);
    pal.seaDeep = mixRgb(pal.seaDeep, isLight ? [202, 196, 210] : [15, 12, 24], k);
    pal.seaShallow = mixRgb(pal.seaShallow, isLight ? [220, 214, 226] : [26, 22, 40], k);
    pal.landPlain = mixRgb(pal.landPlain, isLight ? [224, 218, 226] : [34, 29, 44], k);
    pal.landHill = mixRgb(pal.landHill, isLight ? [206, 200, 214] : [45, 38, 58], k);
    pal.landHigh = mixRgb(pal.landHigh, isLight ? [184, 178, 196] : [58, 49, 74], k);
    pal.landLow = pal.landPlain;
    pal.landMid = pal.landHill;
    pal.coastInkRgb = mixRgb(pal.coastInkRgb, isLight ? [82, 70, 98] : [178, 162, 212], 0.55);
    pal.rippleInkRgb = mixRgb(pal.rippleInkRgb, isLight ? [118, 108, 138] : [132, 118, 168], 0.6);
    pal.ripple = pal.rippleInkRgb;
    pal.coastInk = rgbToHex(pal.coastInkRgb);
    pal.bgInner = rgbToHex(pal.seaDeep);
    pal.bgOuter = rgbToHex(pal.seaOuter);
    pal.mtnBody = isLight ? '#d8d0dc' : '#262032';
    pal.mtnWash = isLight ? 'rgba(104, 92, 126, 0.34)' : 'rgba(138, 118, 176, 0.28)';
    pal.mtnWashHigh = isLight ? 'rgba(84, 72, 112, 0.44)' : 'rgba(158, 136, 198, 0.36)';
    pal.mtnInk = isLight ? '#443a54' : '#c6b4e2';
    pal.mtnSubInk = isLight ? 'rgba(76, 66, 94, 0.56)' : 'rgba(176, 160, 208, 0.50)';
    pal.riverWater = isLight ? '#8e86a2' : '#1c182c';
    pal.riverBank = isLight ? 'rgba(78, 68, 98, 0.54)' : 'rgba(176, 158, 212, 0.48)';
    pal.riverFill = pal.riverWater;
    pal.riverEdge = pal.riverBank;
    pal.waterTrack = isLight ? 'rgba(106, 86, 146, 0.48)' : 'rgba(172, 144, 224, 0.46)';
    pal.waterCycle = pal.waterTrack;
    pal.peakLight = pal.mtnWashHigh;
    pal.peakStroke = pal.mtnInk;
  } else if (plane === 'subterranean' || biome === 'cavern') {
    const k = isLight ? 0.44 : 0.62;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [184, 168, 150] : [12, 8, 9], k);
    pal.seaDeep = mixRgb(pal.seaDeep, isLight ? [202, 186, 166] : [20, 14, 14], k);
    pal.seaShallow = mixRgb(pal.seaShallow, isLight ? [220, 204, 184] : [36, 24, 21], k);
    pal.landPlain = mixRgb(pal.landPlain, isLight ? [228, 212, 188] : [46, 35, 30], k);
    pal.landHill = mixRgb(pal.landHill, isLight ? [210, 190, 164] : [62, 46, 38], k);
    pal.landHigh = mixRgb(pal.landHigh, isLight ? [188, 164, 138] : [78, 56, 46], k);
    pal.landLow = pal.landPlain;
    pal.landMid = pal.landHill;
    pal.coastInkRgb = mixRgb(pal.coastInkRgb, isLight ? [96, 68, 48] : [208, 158, 108], 0.55);
    pal.rippleInkRgb = mixRgb(pal.rippleInkRgb, isLight ? [146, 108, 78] : [168, 114, 78], 0.6);
    pal.ripple = pal.rippleInkRgb;
    pal.coastInk = rgbToHex(pal.coastInkRgb);
    pal.bgInner = rgbToHex(pal.seaDeep);
    pal.bgOuter = rgbToHex(pal.seaOuter);
    pal.mtnBody = isLight ? '#dac9b0' : '#302420';
    pal.mtnWash = isLight ? 'rgba(148, 104, 72, 0.34)' : 'rgba(184, 126, 82, 0.28)';
    pal.mtnWashHigh = isLight ? 'rgba(168, 96, 62, 0.44)' : 'rgba(208, 114, 72, 0.36)';
    pal.mtnInk = isLight ? '#523a28' : '#dab082';
    pal.mtnSubInk = isLight ? 'rgba(92, 66, 46, 0.56)' : 'rgba(196, 152, 108, 0.50)';
    pal.riverWater = isLight ? '#b47456' : '#381e18';
    pal.riverBank = isLight ? 'rgba(118, 68, 44, 0.56)' : 'rgba(224, 146, 98, 0.50)';
    pal.riverFill = pal.riverWater;
    pal.riverEdge = pal.riverBank;
    pal.peakLight = pal.mtnWashHigh;
    pal.peakStroke = pal.mtnInk;
  } else if (plane === 'sky') {
    const k = isLight ? 0.46 : 0.58;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [188, 202, 214] : [8, 16, 30], k);
    pal.seaDeep = mixRgb(pal.seaDeep, isLight ? [206, 218, 228] : [14, 28, 50], k);
    pal.seaShallow = mixRgb(pal.seaShallow, isLight ? [228, 236, 242] : [26, 48, 78], k);
    pal.landPlain = mixRgb(pal.landPlain, isLight ? [242, 244, 246] : [42, 62, 86], k);
    pal.landHill = mixRgb(pal.landHill, isLight ? [226, 234, 240] : [56, 82, 110], k);
    pal.landHigh = mixRgb(pal.landHigh, isLight ? [208, 222, 234] : [74, 104, 134], k);
    pal.landLow = pal.landPlain;
    pal.landMid = pal.landHill;
    pal.coastInkRgb = mixRgb(pal.coastInkRgb, isLight ? [74, 104, 126] : [174, 216, 238], 0.55);
    pal.rippleInkRgb = mixRgb(pal.rippleInkRgb, isLight ? [112, 142, 166] : [132, 186, 218], 0.6);
    pal.ripple = pal.rippleInkRgb;
    pal.coastInk = rgbToHex(pal.coastInkRgb);
    pal.bgInner = rgbToHex(pal.seaDeep);
    pal.bgOuter = rgbToHex(pal.seaOuter);
    pal.mtnBody = isLight ? '#e4ebf0' : '#24384e';
    pal.mtnWash = isLight ? 'rgba(92, 138, 168, 0.34)' : 'rgba(128, 192, 226, 0.28)';
    pal.mtnWashHigh = isLight ? 'rgba(68, 118, 152, 0.44)' : 'rgba(156, 212, 242, 0.38)';
    pal.mtnInk = isLight ? '#3a566c' : '#c0e2f6';
    pal.mtnSubInk = isLight ? 'rgba(72, 100, 124, 0.56)' : 'rgba(166, 208, 234, 0.52)';
    pal.peakLight = pal.mtnWashHigh;
    pal.peakStroke = pal.mtnInk;
  }

  if (biome === 'glacier') {
    pal.landPlain = mixRgb(pal.landPlain, pal.landSnow, isLight ? 0.55 : 0.38);
    pal.landLow = pal.landPlain;
    pal.mtnBody = isLight ? '#e8ecec' : '#2a3740';
    pal.riverWater = isLight ? '#98b4be' : '#182c38';
    pal.riverFill = pal.riverWater;
  } else if (biome === 'frontier') {
    pal.landPlain = mixRgb(pal.landPlain, pal.landWarm, 0.42);
    pal.landLow = pal.landPlain;
  }

  return pal;
}

// ============================================================================
// 3. V4 Programmatic Chinese Cartography Brushes
// ============================================================================

/**
 * V4 Opaque-occluding calligraphic mountain ridge peak:
 * 1) Solid opaque `palette.mtnBody` base fill (occludes rear peaks, NO bottom baseline stroke)
 * 2) Mineral green / snow / volcanic fire / crystal linear wash fading into silk ground
 * 3) Right-side shaded slope (`palette.mtnShade`)
 * 4) Interior hemp-fiber texture strokes (披麻皴 `palette.mtnSubInk`)
 * 5) Crisp outer ridge bone-line (`palette.mtnInk`, open base)
 * 6) Subtle summit volcano smoke wisp when `fire && h > 11 && seed % 3 === 0`
 */
export function drawInkRidgePeak(
  ctx: CanvasRenderingContext2D,
  peak: InkRidgePeak,
  palette: MapPalette,
  invScale = 1,
): void {
  const { x, y, w, h, skew, snow, fire, crystal, seed } = peak;
  const apexX = x + w * skew;
  const apexY = y - h;
  const shL = x - w * 0.52;
  const shLY = y - h * (0.42 + hash2d(seed, 1, 3) * 0.16);
  const shR = x + w * 0.54;
  const shRY = y - h * (0.38 + hash2d(seed, 2, 7) * 0.18);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const traceSilhouette = (): void => {
    ctx.beginPath();
    ctx.moveTo(x - w, y + 3);
    ctx.quadraticCurveTo(x - w * 0.75, y - 0.5, shL, shLY);
    ctx.quadraticCurveTo(apexX - w * 0.16, apexY + h * 0.12, apexX, apexY);
    ctx.quadraticCurveTo(apexX + w * 0.18, apexY + h * 0.15, shR, shRY);
    ctx.quadraticCurveTo(x + w * 0.78, y - 0.5, x + w, y + 3);
  };

  // 1. Opaque silk/lacquer body occlusion (no bottom stroke so base melts into paper)
  traceSilhouette();
  ctx.closePath();
  ctx.fillStyle = palette.mtnBody;
  ctx.fill();

  // 2. Mineral pigment / snow / ember / crystal wash fading to transparent
  const gWash = ctx.createLinearGradient(apexX, apexY, apexX, y + 3);
  const crystalTop = palette.isDark ? 'rgba(116, 212, 232, 0.42)' : 'rgba(72, 148, 168, 0.36)';
  const topWash = snow
    ? palette.mtnSnowWash
    : fire
      ? palette.mtnFireWash
      : crystal
        ? crystalTop
        : h > 14
          ? palette.mtnWashHigh
          : palette.mtnWash;
  gWash.addColorStop(0, topWash);
  gWash.addColorStop(0.82, fire ? palette.mtnFireWash : palette.mtnWash);
  gWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gWash;
  ctx.fill();

  // 3. Right shaded flank
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.quadraticCurveTo(apexX + w * 0.18, apexY + h * 0.15, shR, shRY);
  ctx.quadraticCurveTo(x + w * 0.78, y - 0.5, x + w, y + 3);
  ctx.lineTo(apexX + w * 0.05, y + 3);
  ctx.quadraticCurveTo(apexX - w * 0.08, y - h * 0.42, apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = palette.mtnShade;
  ctx.fill();

  // 4. Interior central spine & hemp-fiber (披麻皴) brushwork
  ctx.strokeStyle = palette.mtnSubInk;
  ctx.lineWidth = 0.72 * invScale;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.quadraticCurveTo(apexX - w * 0.06, y - h * 0.45, apexX + w * 0.04, y + 1.5);
  for (let k = 1; k <= 3; k++) {
    const t = k / 4;
    const sx = apexX + (shR - apexX) * t;
    const sy = apexY + (shRY - apexY) * t;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.24, Math.min(y + 2, sy + h * 0.42));
  }
  ctx.stroke();

  // 5. Outer ridge bone-line (open base — never closes bottom baseline!)
  ctx.strokeStyle = palette.mtnInk;
  ctx.lineWidth = Math.max(0.75, Math.min(1.3, h / 12)) * invScale;
  traceSilhouette();
  ctx.stroke();

  // 6. Active volcanic summit smoke wisp
  if (fire && h > 11 && seed % 3 === 0) {
    ctx.strokeStyle = palette.sealRed;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.85 * invScale;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY - 1);
    ctx.quadraticCurveTo(apexX + 4, apexY - 7, apexX + 1, apexY - 12);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Upgraded Song-dynasty mountain cluster (backward-compatible API)
 * using V4 opaque silk body occlusion and open-base melt into paper.
 */
export function drawSongMountainCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  options: SongMountainOptions = {},
  palette: MapPalette,
  invScale = 1,
): void {
  const s = Math.max(0.15, scale);
  const seedBase = Math.abs(Math.round(x * 7 + y * 13));
  const peaks: InkRidgePeak[] = options.singlePeak
    ? [
        {
          x,
          y,
          w: 24 * s,
          h: 22 * s,
          skew: 0.04,
          snow: options.snow,
          fire: options.fire,
          crystal: options.crystal,
          seed: seedBase,
        },
      ]
    : [
        {
          x: x - 13 * s,
          y: y + 4 * s,
          w: 14.5 * s,
          h: 12.5 * s,
          skew: -0.08,
          snow: options.snow,
          fire: options.fire,
          crystal: options.crystal,
          seed: seedBase + 1,
        },
        {
          x: x + 12 * s,
          y: y + 4.5 * s,
          w: 13.5 * s,
          h: 11.5 * s,
          skew: 0.09,
          snow: options.snow,
          fire: options.fire,
          crystal: options.crystal,
          seed: seedBase + 2,
        },
        {
          x,
          y,
          w: 20 * s,
          h: 20.5 * s,
          skew: 0.02,
          snow: options.snow,
          fire: options.fire,
          crystal: options.crystal,
          seed: seedBase + 3,
        },
      ];

  ctx.save();
  if (options.opacity !== undefined) {
    ctx.globalAlpha *= options.opacity;
  }

  for (let i = 0; i < peaks.length; i++) {
    drawInkRidgePeak(ctx, peaks[i], palette, invScale);
  }

  if (options.mist !== false && !options.singlePeak) {
    ctx.strokeStyle = palette.cloudLine;
    ctx.lineWidth = 0.78 * invScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y + 3.2 * s);
    ctx.quadraticCurveTo(x - 6 * s, y + 1.0 * s, x + 2 * s, y + 3.4 * s);
    ctx.quadraticCurveTo(x + 10 * s, y + 5.2 * s, x + 17.5 * s, y + 2.4 * s);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * V4 Calligraphic ink-stipple forest & tropical jungle canopy half-arcs
 * (never cartoon green circles).
 */
export function drawInkForestClusters(
  ctx: CanvasRenderingContext2D,
  spots: ReadonlyArray<ForestClusterSpot>,
  palette: MapPalette,
  invScale = 1,
  isLandAt?: (wx: number, wy: number) => boolean,
): void {
  if (spots.length === 0) return;

  ctx.save();
  ctx.lineWidth = 0.85 * invScale;
  ctx.lineCap = 'round';

  for (let s = 0; s < spots.length; s++) {
    const spot = spots[s];
    const isJungle = Boolean(spot.jungle);
    ctx.strokeStyle = isJungle ? palette.jungleInk : palette.forestInk;
    for (let i = 0; i < spot.count; i++) {
      const tx = spot.x + (hash2d(s, i, 91) - 0.5) * spot.spread;
      const ty = spot.y + (hash2d(i, s, 97) - 0.5) * spot.spread * 0.6;
      if (isLandAt && !isLandAt(tx, ty)) continue;
      const r = (isJungle ? 2.0 : 1.6) + (i % 3) * 0.65;
      ctx.beginPath();
      ctx.arc(tx, ty, r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * V4 Catmull-Rom meandering branching river stroke with outer ink riverbanks
 * and tapered water ribbon.
 */
export function drawBranchingRiver(
  ctx: CanvasRenderingContext2D,
  waypoints: ReadonlyArray<Point2D>,
  w0: number,
  w1: number,
  palette: MapPalette,
  invScale = 1,
  customWaterColor?: string,
): void {
  if (waypoints.length < 2) return;

  const dense: Array<[number, number]> = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, i + 2)];
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      const t2 = t * t;
      const t3 = t2 * t;
      const bx =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const by =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      const meander = Math.sin((i * 8 + s) * 0.85) * 3.0;
      dense.push([bx + meander * 0.55, by + meander]);
    }
  }
  const last = waypoints[waypoints.length - 1];
  dense.push([last[0], last[1]]);

  const denom = Math.max(1, dense.length - 1);
  const waterCol = customWaterColor ?? palette.riverWater;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < dense.length - 1; i++) {
    const t = i / denom;
    const w = (w0 + (w1 - w0) * Math.pow(t, 1.15)) * invScale;
    ctx.strokeStyle = palette.riverBank;
    ctx.lineWidth = w + 1.0 * invScale;
    ctx.beginPath();
    ctx.moveTo(dense[i][0], dense[i][1]);
    ctx.lineTo(dense[i + 1][0], dense[i + 1][1]);
    ctx.stroke();

    ctx.strokeStyle = waterCol;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Catmull-Rom spline calligraphic tapered river ribbon with tangent-normal
 * width expansion and delicate twin-ink riverbanks.
 */
export function drawTaperedRiverRibbon(
  ctx: CanvasRenderingContext2D,
  waypoints: ReadonlyArray<Point2D>,
  startWidth: number,
  endWidth: number,
  palette: MapPalette,
  options: TaperedRiverOptions = {},
): void {
  if (waypoints.length < 2) return;

  const segments = Math.max(3, Math.floor(options.segmentsPerSpan ?? 8));
  const taperPower = options.taperPower ?? 0.92;
  const invScale = options.invScale ?? 1;

  const dense: Array<[number, number]> = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, i + 2)];
    for (let step = 0; step < segments; step++) {
      const t = step / segments;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      dense.push([x, y]);
    }
  }
  const last = waypoints[waypoints.length - 1];
  dense.push([last[0], last[1]]);

  const leftSide: Array<[number, number]> = [];
  const rightSide: Array<[number, number]> = [];
  const denom = Math.max(1, dense.length - 1);

  for (let i = 0; i < dense.length; i++) {
    const t = i / denom;
    const halfW = (startWidth + (endWidth - startWidth) * Math.pow(t, taperPower)) * 0.5;
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    leftSide.push([dense[i][0] + nx * halfW, dense[i][1] + ny * halfW]);
    rightSide.push([dense[i][0] - nx * halfW, dense[i][1] - ny * halfW]);
  }

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < leftSide.length; i++) {
    if (i === 0) ctx.moveTo(leftSide[i][0], leftSide[i][1]);
    else ctx.lineTo(leftSide[i][0], leftSide[i][1]);
  }
  for (let i = rightSide.length - 1; i >= 0; i--) {
    ctx.lineTo(rightSide[i][0], rightSide[i][1]);
  }
  ctx.closePath();

  ctx.fillStyle = options.fillStyle ?? palette.riverWater;
  ctx.fill();

  ctx.strokeStyle = options.strokeStyle ?? palette.riverBank;
  ctx.lineWidth = 0.85 * invScale;
  ctx.lineJoin = 'round';
  ctx.stroke();

  if (options.centerHighlight) {
    ctx.beginPath();
    for (let i = 0; i < dense.length; i++) {
      if (i === 0) ctx.moveTo(dense[i][0], dense[i][1]);
      else ctx.lineTo(dense[i][0], dense[i][1]);
    }
    ctx.strokeStyle = palette.cloudWash;
    ctx.lineWidth = Math.max(0.5, Math.min(startWidth, endWidth) * 0.18) * invScale;
    ctx.stroke();
  }

  ctx.restore();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const inner = r * 0.36;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + inner, y - inner);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + inner, y + inner);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - inner, y + inner);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - inner, y - inner);
  ctx.closePath();
  ctx.fill();
}

function sampleRouteMidpoint(points: ReadonlyArray<Point2D>, bowOffset: number): { x: number; y: number; ctrl?: Point2D } {
  if (points.length === 2) {
    const a = points[0];
    const b = points[1];
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    if (bowOffset === 0) {
      return { x: mx, y: my };
    }
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx + (-dy / len) * bowOffset;
    const cy = my + (dx / len) * bowOffset;
    return {
      x: 0.25 * a[0] + 0.5 * cx + 0.25 * b[0],
      y: 0.25 * a[1] + 0.5 * cy + 0.25 * b[1],
      ctrl: [cx, cy],
    };
  }
  const mid = points[Math.floor(points.length / 2)];
  return { x: mid[0], y: mid[1] };
}

function traceSmoothPolyline(ctx: CanvasRenderingContext2D, points: ReadonlyArray<Point2D>, ctrl?: Point2D): void {
  ctx.beginPath();
  if (points.length === 2) {
    ctx.moveTo(points[0][0], points[0][1]);
    if (ctrl) ctx.quadraticCurveTo(ctrl[0], ctrl[1], points[1][0], points[1][1]);
    else ctx.lineTo(points[1][0], points[1][1]);
    return;
  }
  if (points.length === 3) {
    ctx.moveTo(points[0][0], points[0][1]);
    ctx.quadraticCurveTo(points[1][0], points[1][1], points[2][0], points[2][1]);
    return;
  }
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i][0] + points[i + 1][0]) * 0.5;
    const yc = (points[i][1] + points[i + 1][1]) * 0.5;
    ctx.quadraticCurveTo(points[i][0], points[i][1], xc, yc);
  }
  const end = points[points.length - 1];
  ctx.lineTo(end[0], end[1]);
}

/**
 * Multi-tier cartographic route & spirit-vein brush.
 */
export function drawRouteTrack(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<Point2D>,
  style: RouteTrackStyle,
  palette: MapPalette,
  invScale = 1,
  options: RouteTrackOptions = {},
): void {
  if (points.length < 2) return;

  const defaultBow =
    points.length === 2
      ? style === 'star_hub'
        ? -Math.min(68, Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) * 0.16)
        : style === 'direct' || style === 'selected' || style === 'indirect'
          ? -14
          : 0
      : 0;
  const bow = options.curveBow ?? defaultBow;
  const midInfo = sampleRouteMidpoint(points, bow);

  ctx.save();
  if (options.alpha !== undefined) {
    ctx.globalAlpha *= options.alpha;
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (style === 'selected') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadHighlight;
    ctx.globalAlpha *= 0.28;
    ctx.lineWidth = 5.0 * invScale;
    ctx.stroke();

    ctx.globalAlpha = options.alpha ?? 1;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadHighlight;
    ctx.lineWidth = 2.2 * invScale;
    ctx.stroke();

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.roadHighlight;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 3.8 * invScale);
    }
  } else if (style === 'direct') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadMain;
    ctx.globalAlpha *= 0.18;
    ctx.lineWidth = 3.8 * invScale;
    ctx.stroke();

    ctx.globalAlpha = options.alpha ?? 1;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadMain;
    ctx.lineWidth = 1.65 * invScale;
    ctx.stroke();

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.roadMain;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 3.0 * invScale);
    }
  } else if (style === 'indirect') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadInk;
    ctx.lineWidth = 1.25 * invScale;
    ctx.setLineDash([4.5 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'star_hub') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitStar;
    ctx.globalAlpha *= 0.2;
    ctx.lineWidth = 4.2 * invScale;
    ctx.stroke();

    ctx.globalAlpha = (options.alpha ?? 1) * 0.88;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitStar;
    ctx.lineWidth = 1.5 * invScale;
    ctx.setLineDash([7 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.transitStar;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 4.0 * invScale);
    }
  } else if (style === 'official_array') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitOfficial;
    ctx.lineWidth = 1.35 * invScale;
    ctx.setLineDash([5.5 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.transitOfficial;
      ctx.beginPath();
      ctx.arc(midInfo.x, midInfo.y, 2.0 * invScale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'shadow_array') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitShadow;
    ctx.globalAlpha *= 0.78;
    ctx.lineWidth = 1.2 * invScale;
    ctx.setLineDash([2.2 * invScale, 5.2 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'water_cycle') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.waterTrack;
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = 3.8 * invScale;
    ctx.stroke();

    ctx.globalAlpha = (options.alpha ?? 1) * 0.7;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.waterTrack;
    ctx.lineWidth = 1.35 * invScale;
    ctx.setLineDash([8.5 * invScale, 6 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.waterTrack;
      ctx.beginPath();
      ctx.arc(midInfo.x, midInfo.y, 2.2 * invScale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadInk;
    ctx.globalAlpha *= 0.82;
    ctx.lineWidth = 1.25 * invScale;
    ctx.setLineDash([4.8 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function resolveDomainBorderColor(tone: DomainBorderTone, palette: MapPalette): string {
  switch (tone) {
    case 'jade':
      return palette.iconJade;
    case 'crimson':
      return palette.sealRed;
    case 'rose':
      return palette.iconRose;
    case 'violet':
      return palette.isDark ? '#b48ce6' : '#73509e';
    default:
      return palette.iconGold;
  }
}

/**
 * V4 Antique dash-dot cartographic domain & hazard border loops
 * (completely replaces fluorescent spray-paint blobs).
 */
export function drawDomainBorders(
  ctx: CanvasRenderingContext2D,
  borders: ReadonlyArray<DomainBorderLoop>,
  palette: MapPalette,
  invScale = 1,
): void {
  if (borders.length === 0) return;

  for (let bi = 0; bi < borders.length; bi++) {
    const border = borders[bi];
    const pts = border.points;
    if (pts.length < 3) continue;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const next = pts[(i + 1) % pts.length];
      const mx = (cur[0] + next[0]) * 0.5;
      const my = (cur[1] + next[1]) * 0.5;
      if (i === 0) {
        ctx.moveTo(mx, my);
      }
      ctx.quadraticCurveTo(cur[0], cur[1], mx, my);
    }
    ctx.closePath();

    ctx.strokeStyle = resolveDomainBorderColor(border.tone, palette);
    ctx.globalAlpha = palette.isDark ? 0.46 : 0.52;
    ctx.lineWidth = 1.25 * invScale;
    ctx.setLineDash([6 * invScale, 3.5 * invScale, 1.6 * invScale, 3.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

/**
 * Upgraded V4 Territory demarcation brush:
 * Draws refined double-ring antique dash-dot border enclosures
 * (ZERO radial-gradient neon spray blobs!).
 * Retains delicate lightning polylines for `storm` and subtle 4-point star sparks for `sky`.
 */
export function drawTerritoryAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  kind: TerritoryAuraKind,
  palette: MapPalette,
  invScale = 1,
): void {
  const r = Math.max(8, radius);
  const strokeColor =
    kind === 'danger' || kind === 'hostile'
      ? palette.sealRed
      : kind === 'safe'
        ? palette.iconJade
        : kind === 'storm'
          ? palette.isDark
            ? 'rgba(196, 156, 246, 0.56)'
            : 'rgba(112, 76, 148, 0.50)'
          : kind === 'miasma'
            ? palette.iconRose
            : palette.iconGold;

  ctx.save();
  ctx.lineCap = 'round';

  // Outer cartographic dash-dot boundary loop
  ctx.strokeStyle = strokeColor;
  ctx.globalAlpha = palette.isDark ? 0.44 : 0.48;
  ctx.lineWidth = 1.15 * invScale;
  ctx.setLineDash([6 * invScale, 3.5 * invScale, 1.6 * invScale, 3.5 * invScale]);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  // Inner delicate companion hairline
  ctx.globalAlpha = palette.isDark ? 0.22 : 0.24;
  ctx.lineWidth = 0.72 * invScale;
  ctx.setLineDash([2.8 * invScale, 4.2 * invScale]);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (kind === 'storm') {
    ctx.strokeStyle = palette.isDark ? 'rgba(196, 156, 246, 0.46)' : 'rgba(112, 76, 148, 0.40)';
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.0 * invScale;
    for (let i = 0; i < 3; i++) {
      const a0 = hash2d(x + i * 7, y, 13) * Math.PI * 2;
      const r0 = r * (0.2 + i * 0.14);
      const sx = x + Math.cos(a0) * r0;
      const sy = y + Math.sin(a0) * r0;
      const mx = sx + (hash2d(i, x, 29) - 0.5) * r * 0.36;
      const my = sy + (hash2d(y, i, 37) - 0.5) * r * 0.36;
      const ex = mx + (hash2d(i + 5, y, 43) - 0.5) * r * 0.34;
      const ey = my + (hash2d(x, i + 5, 51) - 0.5) * r * 0.34;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  } else if (kind === 'sky') {
    ctx.fillStyle = palette.iconGold;
    ctx.globalAlpha = 0.44;
    for (let i = 0; i < 5; i++) {
      const ang = hash2d(x, y + i * 11, 61) * Math.PI * 2;
      const dist = r * (0.25 + hash2d(i, x + y, 71) * 0.48);
      drawFourPointStar(ctx, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, (2.0 + (i % 2)) * invScale);
    }
  }

  ctx.restore();
}

/**
 * V4 Classical 16-direction maritime compass rose (古典罗经风花盘).
 */
export function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  palette: MapPalette,
  invScale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = palette.frameInk;
  ctx.fillStyle = palette.frameInk;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 0.85 * invScale;

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const outer = i % 4 === 0 ? 1.38 : 0.96;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
    ctx.lineTo(Math.cos(a) * r * outer, Math.sin(a) * r * outer);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(0, -r * 1.52);
  ctx.lineTo(Math.max(3.5, r * 0.085), -r * 0.32);
  ctx.lineTo(-Math.max(3.5, r * 0.085), -r * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * V4 Song/Ming nautical double-arc ocean wave motifs (宋明海图双弧海涛纹).
 */
export function drawOceanWaveMotifs(
  ctx: CanvasRenderingContext2D,
  spots: ReadonlyArray<Point2D>,
  palette: MapPalette,
  invScale = 1,
): void {
  if (spots.length === 0) return;

  ctx.save();
  ctx.strokeStyle = palette.frameInk;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 0.9 * invScale;
  ctx.lineCap = 'round';

  for (let i = 0; i < spots.length; i++) {
    const wx = spots[i][0];
    const wy = spots[i][1];
    ctx.beginPath();
    ctx.moveTo(wx - 18, wy);
    ctx.quadraticCurveTo(wx - 9, wy - 5, wx, wy);
    ctx.quadraticCurveTo(wx + 9, wy - 5, wx + 18, wy);
    ctx.moveTo(wx - 10, wy + 5);
    ctx.quadraticCurveTo(wx, wy + 1, wx + 12, wy + 5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * V4 Grounded two-layer arched bridge spanning water banks (踏实跨岸双层拱桥).
 */
export function drawGroundedBridge(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  palette: MapPalette,
  invScale = 1,
): void {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5 - 6;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = palette.mtnInk;
  ctx.lineWidth = 5.8 * invScale;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();

  ctx.strokeStyle = palette.isDark ? '#cbb082' : '#efe3c8';
  ctx.lineWidth = 3.0 * invScale;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();

  ctx.restore();
}

/**
 * V4 Pitched-roof shaded estate & urban ward house blocks (坡屋顶阴影街坊院落块).
 */
export function drawEstateHouses(
  ctx: CanvasRenderingContext2D,
  houses: ReadonlyArray<EstateHouseRect>,
  palette: MapPalette,
  invScale = 1,
): void {
  if (houses.length === 0) return;

  const fillRoof = palette.isDark ? 'rgba(58, 48, 42, 0.56)' : 'rgba(210, 194, 164, 0.64)';
  ctx.save();
  ctx.strokeStyle = palette.mtnSubInk;
  ctx.lineWidth = 0.85 * invScale;

  for (let i = 0; i < houses.length; i++) {
    const [hx, hy, hw, hh] = houses[i];
    ctx.fillStyle = fillRoof;
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeRect(hx, hy, hw, hh);
    ctx.fillStyle = palette.mtnShade;
    ctx.fillRect(hx, hy + hh * 0.5, hw, hh * 0.5);
  }

  ctx.restore();
}

/**
 * V4 Imperial cartographic double-line calibrated scroll frame with alternating
 * meridian ticks, optional header pills, and bottom-left cinnabar seal stamp.
 */
export function drawCartographicScrollFrame(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  palette: MapPalette,
  options: ScrollFrameOptions = {},
): void {
  if (vw < 40 || vh < 40) return;

  const m = options.margin ?? 8;
  ctx.save();

  // Outer & inner hairline borders
  ctx.strokeStyle = palette.frameInk;
  ctx.lineWidth = 1.15;
  ctx.strokeRect(m, m, vw - m * 2, vh - m * 2);
  ctx.lineWidth = 0.75;
  ctx.strokeRect(m + 4.5, m + 4.5, vw - (m + 4.5) * 2, vh - (m + 4.5) * 2);

  // Calibrated alternating border scale ticks
  ctx.fillStyle = palette.frameInk;
  ctx.globalAlpha = 0.26;
  for (let tx = m + 18; tx < vw - m - 36; tx += 52) {
    ctx.fillRect(tx, m, 26, 4.5);
    ctx.fillRect(tx, vh - m - 4.5, 26, 4.5);
  }
  for (let ty = m + 18; ty < vh - m - 36; ty += 52) {
    ctx.fillRect(m, ty, 4.5, 26);
    ctx.fillRect(vw - m - 4.5, ty, 4.5, 26);
  }
  ctx.globalAlpha = 1;

  // Optional header title/subtitle pills
  const shouldShowHeader = options.showHeaderPills ?? Boolean(options.title || options.subtitle);
  if (shouldShowHeader) {
    const drawHeaderPill = (text: string, x: number, align: 'left' | 'right'): void => {
      ctx.font = '600 12px "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif';
      const tw = ctx.measureText(text).width + 16;
      const bx = align === 'left' ? x : x - tw;
      ctx.fillStyle = palette.plaqueBg;
      ctx.globalAlpha = 0.86;
      ctx.fillRect(bx, m + 8, tw, 21);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.plaqueBorder;
      ctx.lineWidth = 0.75;
      ctx.strokeRect(bx, m + 8, tw, 21);
      ctx.fillStyle = palette.textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + tw * 0.5, m + 18.5);
    };

    if (options.title) {
      drawHeaderPill(options.title, m + 12, 'left');
    }
    if (options.subtitle) {
      drawHeaderPill(options.subtitle, vw - m - 12, 'right');
    }
  }

  // Bottom-left cinnabar square seal stamp (朱砂篆印)
  if (options.showSeal !== false) {
    const sealLines = options.sealLines ?? (['四海', '坤舆'] as const);
    const sx = options.sealOffsetX ?? 22;
    const sy = options.sealOffsetY ?? vh - 50;
    ctx.fillStyle = palette.plaqueBg;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(sx - 2, sy - 2, 30, 30);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = palette.sealRed;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(sx, sy, 26, 26);
    ctx.fillStyle = 'rgba(176, 53, 42, 0.14)';
    ctx.fillRect(sx, sy, 26, 26);
    ctx.fillStyle = palette.sealRed;
    ctx.font = '700 10.5px "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sealLines[0], sx + 13, sy + 7.5);
    ctx.fillText(sealLines[1], sx + 13, sy + 18.5);
  }

  ctx.restore();
}

/**
 * Imperial double-line rammed-earth city wall enclosure with projecting bastions
 * (马面折角), central imperial axis avenue (御街中轴), and 108-ward chessboard fabric (百坊棋盘).
 */
export function drawCityWallEnclosure(
  ctx: CanvasRenderingContext2D,
  rectOrPoly: CityWallRect | ReadonlyArray<Point2D>,
  palette: MapPalette,
  invScale = 1,
): void {
  let poly: Point2D[];
  let x0: number;
  let y0: number;
  let x1: number;
  let y1: number;

  if (Array.isArray(rectOrPoly)) {
    if (rectOrPoly.length < 3) return;
    poly = rectOrPoly as Point2D[];
    x0 = Infinity;
    y0 = Infinity;
    x1 = -Infinity;
    y1 = -Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [px, py] = poly[i];
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
  } else {
    const r = rectOrPoly as CityWallRect;
    const ch = Math.min(r.chamfer ?? 24, r.width * 0.25, r.height * 0.25);
    x0 = r.x;
    y0 = r.y;
    x1 = r.x + r.width;
    y1 = r.y + r.height;
    poly = [
      [x0 + ch, y0],
      [x1, y0],
      [x1, y1],
      [x0 + ch, y1],
      [x0, (y0 + y1) * 0.5],
    ];
  }

  ctx.save();

  ctx.beginPath();
  for (let i = 0; i < poly.length; i++) {
    if (i === 0) ctx.moveTo(poly[i][0], poly[i][1]);
    else ctx.lineTo(poly[i][0], poly[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = palette.wallFill;
  ctx.fill();

  ctx.save();
  ctx.clip();

  const midY = (y0 + y1) * 0.5;
  const midX = (x0 + x1) * 0.5;
  ctx.strokeStyle = palette.streetAxis;
  ctx.lineWidth = 2.2 * invScale;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, midY);
  ctx.lineTo(x1 - 8, midY);
  ctx.moveTo(midX, y0 + 8);
  ctx.lineTo(midX, y1 - 8);
  ctx.stroke();

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 0.85 * invScale;
  const stepX = 52;
  const stepY = 44;
  for (let fx = x0 + 36; fx < x1 - 20; fx += stepX) {
    ctx.beginPath();
    ctx.moveTo(fx, y0 + 6);
    ctx.lineTo(fx, y1 - 6);
    ctx.stroke();
    for (let fy = y0 + 16; fy < y1 - 28; fy += stepY) {
      ctx.strokeRect(fx + 5, fy + 4, stepX - 12, stepY - 12);
    }
  }
  ctx.restore();

  ctx.beginPath();
  for (let i = 0; i < poly.length; i++) {
    if (i === 0) ctx.moveTo(poly[i][0], poly[i][1]);
    else ctx.lineTo(poly[i][0], poly[i][1]);
  }
  ctx.closePath();
  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = 2.8 * invScale;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  ctx.strokeStyle = palette.wallInnerStroke;
  ctx.lineWidth = 1.0 * invScale;
  ctx.setLineDash([5.5 * invScale, 5.5 * invScale]);
  ctx.stroke();
  ctx.setLineDash([]);

  const bastionSize = 4.4 * invScale;
  ctx.fillStyle = palette.wallStroke;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    ctx.fillRect(a[0] - bastionSize * 0.5, a[1] - bastionSize * 0.5, bastionSize, bastionSize);

    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len >= 130) {
      const count = Math.min(3, Math.floor(len / 115));
      for (let m = 1; m <= count; m++) {
        const t = m / (count + 1);
        const bx = a[0] + (b[0] - a[0]) * t;
        const by = a[1] + (b[1] - a[1]) * t;
        ctx.fillRect(bx - bastionSize * 0.42, by - bastionSize * 0.42, bastionSize * 0.84, bastionSize * 0.84);
      }
    }
  }

  ctx.restore();
}
