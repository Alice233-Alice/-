import type { Theme, ThemeId } from '../themes';

export type CosmosPlane = 'sky' | 'surface' | 'subterranean' | 'underworld';

export type RGB = readonly [number, number, number];

export type Point2D = readonly [number, number];

export interface MapPalette {
  themeId: ThemeId;
  mode: 'dark' | 'light';
  plane: CosmosPlane;
  biome?: string;
  // Terrain baker RGB triplets
  seaOuter: RGB;
  seaDeep: RGB;
  seaShallow: RGB;
  ripple: RGB;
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
  // Song dynasty mountains
  peakLight: string;
  peakShade: string;
  peakStroke: string;
  snowLight: string;
  fireLight: string;
  cloudWash: string;
  cloudLine: string;
  // Rivers & waterways
  riverFill: string;
  riverEdge: string;
  waterCycle: string;
  // Routes & transit arrays
  roadMain: string;
  roadSub: string;
  roadHighlight: string;
  transitStar: string;
  transitOfficial: string;
  transitShadow: string;
  // Territory auras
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
  // Landmarks & glyphs
  iconFill: string;
  iconStroke: string;
  iconGold: string;
  iconJade: string;
  iconCrimson: string;
  iconRose: string;
  // Frame, inscriptions & plaques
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
}

export interface SongMountainOptions {
  snow?: boolean;
  fire?: boolean;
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
// 1. Deterministic Noise & Geometry Utilities (100% SSR / Node Safe)
// ============================================================================

export function hash2d(x: number, y: number, seed = 1): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 53.3) * 43758.5453123;
  return h - Math.floor(h);
}

export function valueNoise2d(x: number, y: number, seed = 1): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2d(x: number, y: number, seed = 1, octaves = 3): number {
  if (octaves === 3) {
    return (
      valueNoise2d(x, y, seed) * 0.55 +
      valueNoise2d(x * 2.1, y * 2.1, seed + 11) * 0.3 +
      valueNoise2d(x * 4.2, y * 4.2, seed + 23) * 0.15
    );
  }
  const count = Math.max(1, Math.floor(octaves));
  let total = 0;
  let weightSum = 0;
  let freq = 1;
  let weight = 0.55;
  for (let i = 0; i < count; i++) {
    total += valueNoise2d(x * freq, y * freq, seed + i * 11) * weight;
    weightSum += weight;
    freq *= 2.08;
    weight *= 0.52;
  }
  return weightSum > 0 ? total / weightSum : 0;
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
  return 1 / Math.pow(Math.max(0.25, scale), 0.82);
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
// 2. Color Helpers & 6-Theme Adaptive Palette Resolver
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

function parseHexColor(color: string, fallback: RGB): RGB {
  const trimmed = color.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed);
  if (hexMatch) {
    const raw = hexMatch[1];
    if (raw.length === 3) {
      return [
        parseInt(raw[0] + raw[0], 16),
        parseInt(raw[1] + raw[1], 16),
        parseInt(raw[2] + raw[2], 16),
      ];
    }
    return [
      parseInt(raw.slice(0, 2), 16),
      parseInt(raw.slice(2, 4), 16),
      parseInt(raw.slice(4, 6), 16),
    ];
  }
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(trimmed);
  if (rgbMatch) {
    return [clampByte(Number(rgbMatch[1])), clampByte(Number(rgbMatch[2])), clampByte(Number(rgbMatch[3]))];
  }
  return fallback;
}

function buildBasePaletteForTheme(theme: Theme): MapPalette {
  const id: ThemeId = theme.id;
  const isLight = theme.mode === 'light';
  const goldRgb = parseHexColor(theme.colors.gold, isLight ? [158, 98, 32] : [230, 189, 118]);
  const jadeRgb = parseHexColor(theme.colors.jade, isLight ? [42, 112, 102] : [104, 197, 178]);
  const dangerRgb = parseHexColor(theme.colors.danger, isLight ? [196, 62, 52] : [223, 116, 104]);
  const relationRgb = parseHexColor(theme.colors.relation, isLight ? [184, 74, 108] : [216, 137, 157]);

  if (id === 'shanhai') {
    return {
      themeId: id,
      mode: 'light',
      plane: 'surface',
      seaOuter: [196, 188, 168],
      seaDeep: [212, 205, 186],
      seaShallow: [233, 228, 211],
      ripple: [72, 114, 106],
      landLow: [238, 237, 220],
      landMid: [192, 216, 192],
      landHigh: [174, 198, 174],
      landWest: [208, 188, 154],
      landSouth: [224, 198, 174],
      landEast: [184, 216, 192],
      landNorth: [208, 226, 226],
      landIce: [244, 248, 250],
      landVolcano: [208, 168, 146],
      bgInner: '#efe8d7',
      bgOuter: '#d8ceb6',
      grid: 'rgba(34, 72, 66, 0.12)',
      coastInk: '#2b534c',
      coastOuterInk: 'rgba(43, 83, 76, 0.38)',
      peakLight: 'rgba(38, 108, 96, 0.56)',
      peakShade: 'rgba(26, 54, 52, 0.38)',
      peakStroke: '#244a45',
      snowLight: 'rgba(255, 254, 250, 0.9)',
      fireLight: 'rgba(196, 84, 58, 0.58)',
      cloudWash: 'rgba(252, 249, 240, 0.64)',
      cloudLine: 'rgba(48, 84, 78, 0.46)',
      riverFill: 'rgba(50, 122, 134, 0.6)',
      riverEdge: 'rgba(30, 82, 94, 0.82)',
      waterCycle: '#226b78',
      roadMain: '#8b5c22',
      roadSub: 'rgba(72, 66, 52, 0.42)',
      roadHighlight: '#9a4138',
      transitStar: '#8b6224',
      transitOfficial: '#295f5d',
      transitShadow: '#7b4352',
      auraDanger: 'rgba(178, 72, 60, 0.22)',
      auraSafe: 'rgba(46, 122, 98, 0.18)',
      auraStorm: 'rgba(116, 78, 164, 0.2)',
      auraMiasma: 'rgba(126, 98, 92, 0.24)',
      auraSky: 'rgba(64, 132, 152, 0.22)',
      wallFill: 'rgba(220, 212, 190, 0.62)',
      wallStroke: '#4c574b',
      wallInnerStroke: '#f4eedf',
      streetAxis: 'rgba(52, 82, 74, 0.22)',
      iconFill: '#f7f2e5',
      iconStroke: '#213533',
      iconGold: theme.colors.gold,
      iconJade: theme.colors.jade,
      iconCrimson: theme.colors.crimson,
      iconRose: theme.colors.relation,
      frameBorder: 'rgba(38, 86, 82, 0.36)',
      frameText: '#445a54',
      wmContinent: 'rgba(28, 54, 52, 0.48)',
      wmSea: 'rgba(34, 82, 86, 0.48)',
      wmOuter: 'rgba(80, 74, 60, 0.4)',
      plaqueBg: 'rgba(248, 243, 230, 0.95)',
      plaqueBorder: 'rgba(38, 86, 82, 0.45)',
      plaqueActive: '#265c5a',
      textPrimary: theme.colors.textPrimary,
      textSecondary: theme.colors.textSecondary,
    };
  }

  if (id === 'peachPudding') {
    return {
      themeId: id,
      mode: 'light',
      plane: 'surface',
      seaOuter: [212, 190, 179],
      seaDeep: [224, 204, 193],
      seaShallow: [242, 228, 218],
      ripple: [126, 94, 90],
      landLow: [250, 247, 235],
      landMid: [204, 226, 208],
      landHigh: [218, 206, 184],
      landWest: [228, 200, 170],
      landSouth: [238, 202, 196],
      landEast: [194, 224, 206],
      landNorth: [216, 232, 234],
      landIce: [250, 252, 254],
      landVolcano: [226, 178, 168],
      bgInner: '#fcf5ee',
      bgOuter: '#ead5c8',
      grid: 'rgba(170, 112, 122, 0.13)',
      coastInk: '#6b4744',
      coastOuterInk: 'rgba(132, 86, 92, 0.42)',
      peakLight: 'rgba(54, 138, 112, 0.54)',
      peakShade: 'rgba(86, 60, 58, 0.32)',
      peakStroke: '#42564d',
      snowLight: 'rgba(255, 253, 250, 0.92)',
      fireLight: 'rgba(217, 88, 122, 0.54)',
      cloudWash: 'rgba(255, 253, 249, 0.68)',
      cloudLine: 'rgba(136, 94, 96, 0.44)',
      riverFill: 'rgba(66, 144, 156, 0.56)',
      riverEdge: 'rgba(46, 108, 120, 0.78)',
      waterCycle: '#2c7a88',
      roadMain: '#b04e3c',
      roadSub: 'rgba(124, 88, 84, 0.42)',
      roadHighlight: '#d9587a',
      transitStar: '#c44567',
      transitOfficial: '#2e8b6d',
      transitShadow: '#9e4c78',
      auraDanger: 'rgba(208, 68, 86, 0.2)',
      auraSafe: 'rgba(46, 143, 108, 0.18)',
      auraStorm: 'rgba(148, 96, 196, 0.2)',
      auraMiasma: 'rgba(154, 108, 122, 0.22)',
      auraSky: 'rgba(86, 148, 186, 0.2)',
      wallFill: 'rgba(242, 224, 214, 0.66)',
      wallStroke: '#8d5f5c',
      wallInnerStroke: '#fffaf6',
      streetAxis: 'rgba(176, 112, 122, 0.24)',
      iconFill: '#fffcf8',
      iconStroke: '#402a27',
      iconGold: theme.colors.warning,
      iconJade: theme.colors.jade,
      iconCrimson: theme.colors.crimson,
      iconRose: theme.colors.accent,
      frameBorder: 'rgba(206, 104, 128, 0.38)',
      frameText: '#6f504c',
      wmContinent: 'rgba(82, 48, 44, 0.44)',
      wmSea: 'rgba(58, 102, 106, 0.46)',
      wmOuter: 'rgba(122, 86, 82, 0.38)',
      plaqueBg: 'rgba(255, 252, 248, 0.96)',
      plaqueBorder: 'rgba(214, 128, 150, 0.54)',
      plaqueActive: '#d9587a',
      textPrimary: theme.colors.textPrimary,
      textSecondary: theme.colors.textSecondary,
    };
  }

  if (id === 'duskInk') {
    return {
      themeId: id,
      mode: 'dark',
      plane: 'surface',
      seaOuter: [12, 25, 29],
      seaDeep: [18, 37, 42],
      seaShallow: [28, 54, 58],
      ripple: [132, 178, 164],
      landLow: [32, 57, 56],
      landMid: [45, 74, 66],
      landHigh: [68, 72, 58],
      landWest: [74, 66, 52],
      landSouth: [68, 56, 52],
      landEast: [36, 72, 62],
      landNorth: [46, 70, 74],
      landIce: [82, 108, 116],
      landVolcano: [82, 52, 48],
      bgInner: '#1e393e',
      bgOuter: '#102327',
      grid: 'rgba(222, 198, 146, 0.085)',
      coastInk: '#9ac2b0',
      coastOuterInk: 'rgba(154, 194, 176, 0.3)',
      peakLight: 'rgba(130, 192, 168, 0.46)',
      peakShade: 'rgba(10, 22, 24, 0.64)',
      peakStroke: '#a7d0be',
      snowLight: 'rgba(232, 242, 240, 0.78)',
      fireLight: 'rgba(224, 114, 78, 0.58)',
      cloudWash: 'rgba(226, 232, 218, 0.11)',
      cloudLine: 'rgba(164, 196, 182, 0.42)',
      riverFill: 'rgba(92, 176, 188, 0.52)',
      riverEdge: 'rgba(142, 212, 218, 0.74)',
      waterCycle: '#76c9d2',
      roadMain: theme.colors.gold,
      roadSub: 'rgba(218, 194, 144, 0.35)',
      roadHighlight: '#f0c678',
      transitStar: '#e4be74',
      transitOfficial: '#73b7a7',
      transitShadow: '#c7828e',
      auraDanger: 'rgba(212, 100, 88, 0.25)',
      auraSafe: 'rgba(115, 183, 167, 0.19)',
      auraStorm: 'rgba(162, 110, 224, 0.22)',
      auraMiasma: 'rgba(156, 112, 118, 0.24)',
      auraSky: 'rgba(126, 196, 214, 0.22)',
      wallFill: 'rgba(32, 54, 55, 0.58)',
      wallStroke: '#bca272',
      wallInnerStroke: '#1a3236',
      streetAxis: 'rgba(222, 198, 146, 0.14)',
      iconFill: '#183135',
      iconStroke: '#eee4cf',
      iconGold: theme.colors.gold,
      iconJade: theme.colors.jade,
      iconCrimson: theme.colors.danger,
      iconRose: theme.colors.relation,
      frameBorder: 'rgba(216, 179, 108, 0.28)',
      frameText: '#bcc2b4',
      wmContinent: 'rgba(236, 218, 176, 0.34)',
      wmSea: 'rgba(148, 198, 194, 0.36)',
      wmOuter: 'rgba(176, 168, 148, 0.28)',
      plaqueBg: 'rgba(20, 38, 42, 0.92)',
      plaqueBorder: 'rgba(216, 179, 108, 0.4)',
      plaqueActive: '#e6be72',
      textPrimary: theme.colors.textPrimary,
      textSecondary: theme.colors.textSecondary,
    };
  }

  if (id === 'starrailGlass') {
    return {
      themeId: id,
      mode: 'dark',
      plane: 'surface',
      seaOuter: [6, 10, 22],
      seaDeep: [10, 17, 36],
      seaShallow: [18, 32, 62],
      ripple: [104, 198, 228],
      landLow: [20, 34, 62],
      landMid: [28, 50, 82],
      landHigh: [46, 56, 94],
      landWest: [54, 52, 78],
      landSouth: [58, 44, 72],
      landEast: [24, 56, 80],
      landNorth: [34, 62, 92],
      landIce: [84, 128, 164],
      landVolcano: [82, 46, 68],
      bgInner: '#131f40',
      bgOuter: '#070b18',
      grid: 'rgba(142, 186, 255, 0.09)',
      coastInk: '#7ad8e8',
      coastOuterInk: 'rgba(92, 225, 230, 0.32)',
      peakLight: 'rgba(92, 210, 232, 0.46)',
      peakShade: 'rgba(7, 12, 28, 0.72)',
      peakStroke: '#96e4f2',
      snowLight: 'rgba(228, 244, 255, 0.84)',
      fireLight: 'rgba(240, 118, 124, 0.6)',
      cloudWash: 'rgba(180, 228, 255, 0.12)',
      cloudLine: 'rgba(130, 210, 238, 0.44)',
      riverFill: 'rgba(84, 204, 232, 0.54)',
      riverEdge: 'rgba(136, 236, 252, 0.8)',
      waterCycle: '#5ce1e6',
      roadMain: theme.colors.gold,
      roadSub: 'rgba(176, 198, 246, 0.34)',
      roadHighlight: '#5ce1e6',
      transitStar: '#f2c97d',
      transitOfficial: '#5ce1e6',
      transitShadow: '#d45d79',
      auraDanger: 'rgba(240, 104, 120, 0.25)',
      auraSafe: 'rgba(92, 225, 230, 0.19)',
      auraStorm: 'rgba(164, 122, 255, 0.26)',
      auraMiasma: 'rgba(154, 104, 168, 0.24)',
      auraSky: 'rgba(107, 180, 255, 0.26)',
      wallFill: 'rgba(18, 30, 58, 0.62)',
      wallStroke: '#8ec4ea',
      wallInnerStroke: '#0b1228',
      streetAxis: 'rgba(142, 198, 255, 0.15)',
      iconFill: '#0e1732',
      iconStroke: '#e6eeff',
      iconGold: theme.colors.gold,
      iconJade: theme.colors.jade,
      iconCrimson: theme.colors.danger,
      iconRose: theme.colors.relation,
      frameBorder: 'rgba(92, 225, 230, 0.3)',
      frameText: '#9fb4d8',
      wmContinent: 'rgba(222, 232, 255, 0.32)',
      wmSea: 'rgba(116, 208, 236, 0.38)',
      wmOuter: 'rgba(148, 166, 206, 0.28)',
      plaqueBg: 'rgba(11, 18, 38, 0.91)',
      plaqueBorder: 'rgba(92, 225, 230, 0.42)',
      plaqueActive: '#5ce1e6',
      textPrimary: theme.colors.textPrimary,
      textSecondary: theme.colors.textSecondary,
    };
  }

  if (id === 'velvetOpera') {
    return {
      themeId: id,
      mode: 'dark',
      plane: 'surface',
      seaOuter: [10, 5, 13],
      seaDeep: [18, 9, 22],
      seaShallow: [34, 18, 36],
      ripple: [186, 132, 148],
      landLow: [36, 22, 38],
      landMid: [50, 30, 46],
      landHigh: [68, 44, 52],
      landWest: [72, 46, 44],
      landSouth: [78, 34, 48],
      landEast: [44, 38, 52],
      landNorth: [46, 36, 56],
      landIce: [92, 78, 102],
      landVolcano: [94, 34, 48],
      bgInner: '#211022',
      bgOuter: '#0d060e',
      grid: 'rgba(237, 208, 157, 0.08)',
      coastInk: '#d8b48c',
      coastOuterInk: 'rgba(232, 114, 142, 0.3)',
      peakLight: 'rgba(196, 144, 128, 0.46)',
      peakShade: 'rgba(12, 5, 14, 0.72)',
      peakStroke: '#e6c59c',
      snowLight: 'rgba(246, 234, 232, 0.8)',
      fireLight: 'rgba(232, 74, 111, 0.62)',
      cloudWash: 'rgba(242, 214, 218, 0.1)',
      cloudLine: 'rgba(218, 174, 152, 0.4)',
      riverFill: 'rgba(164, 116, 168, 0.48)',
      riverEdge: 'rgba(222, 178, 214, 0.72)',
      waterCycle: '#d898e6',
      roadMain: theme.colors.gold,
      roadSub: 'rgba(222, 186, 158, 0.34)',
      roadHighlight: '#e84a6f',
      transitStar: '#edd09d',
      transitOfficial: '#f082a0',
      transitShadow: '#b84b78',
      auraDanger: 'rgba(240, 74, 104, 0.28)',
      auraSafe: 'rgba(102, 207, 166, 0.18)',
      auraStorm: 'rgba(183, 148, 244, 0.25)',
      auraMiasma: 'rgba(184, 62, 102, 0.25)',
      auraSky: 'rgba(224, 186, 146, 0.22)',
      wallFill: 'rgba(34, 18, 35, 0.62)',
      wallStroke: '#d6b482',
      wallInnerStroke: '#150a16',
      streetAxis: 'rgba(237, 208, 157, 0.14)',
      iconFill: '#1a0e1c',
      iconStroke: '#f4e6d8',
      iconGold: theme.colors.gold,
      iconJade: theme.colors.success,
      iconCrimson: theme.colors.danger,
      iconRose: theme.colors.accent,
      frameBorder: 'rgba(237, 208, 157, 0.28)',
      frameText: '#c8aeb8',
      wmContinent: 'rgba(242, 216, 176, 0.34)',
      wmSea: 'rgba(212, 152, 176, 0.35)',
      wmOuter: 'rgba(176, 144, 158, 0.28)',
      plaqueBg: 'rgba(22, 12, 23, 0.92)',
      plaqueBorder: 'rgba(232, 126, 152, 0.4)',
      plaqueActive: '#edd09d',
      textPrimary: theme.colors.textPrimary,
      textSecondary: theme.colors.textSecondary,
    };
  }

  // Default: 'lantern' (玄玉青金琉璃古卷)
  return {
    themeId: id,
    mode: isLight ? 'light' : 'dark',
    plane: 'surface',
    seaOuter: [4, 11, 17],
    seaDeep: [8, 21, 30],
    seaShallow: [15, 39, 50],
    ripple: [114, 178, 166],
    landLow: [20, 46, 50],
    landMid: [30, 63, 58],
    landHigh: [46, 62, 54],
    landWest: [58, 53, 43],
    landSouth: [56, 46, 44],
    landEast: [24, 62, 54],
    landNorth: [34, 58, 66],
    landIce: [64, 92, 104],
    landVolcano: [74, 42, 38],
    bgInner: '#0e232c',
    bgOuter: '#061219',
    grid: 'rgba(224, 192, 136, 0.08)',
    coastInk: '#8ab8a8',
    coastOuterInk: 'rgba(138, 184, 168, 0.3)',
    peakLight: 'rgba(122, 196, 172, 0.46)',
    peakShade: 'rgba(4, 15, 21, 0.68)',
    peakStroke: '#9ad0bc',
    snowLight: 'rgba(228, 242, 246, 0.8)',
    fireLight: 'rgba(228, 102, 72, 0.6)',
    cloudWash: 'rgba(216, 236, 238, 0.11)',
    cloudLine: 'rgba(138, 184, 168, 0.42)',
    riverFill: 'rgba(84, 188, 204, 0.54)',
    riverEdge: 'rgba(132, 224, 238, 0.78)',
    waterCycle: '#68d4e0',
    roadMain: rgbToHex(goldRgb),
    roadSub: 'rgba(220, 188, 134, 0.35)',
    roadHighlight: '#f3c674',
    transitStar: '#eab96a',
    transitOfficial: rgbToHex(jadeRgb),
    transitShadow: rgbToHex(relationRgb),
    auraDanger: rgbaStr(dangerRgb, 0.25),
    auraSafe: rgbaStr(jadeRgb, 0.18),
    auraStorm: 'rgba(168, 96, 232, 0.22)',
    auraMiasma: 'rgba(176, 86, 98, 0.23)',
    auraSky: 'rgba(116, 206, 232, 0.22)',
    wallFill: 'rgba(20, 42, 50, 0.58)',
    wallStroke: '#b89e70',
    wallInnerStroke: '#0d222c',
    streetAxis: 'rgba(224, 192, 136, 0.14)',
    iconFill: '#0d222c',
    iconStroke: '#ebd9b8',
    iconGold: theme.colors.gold,
    iconJade: theme.colors.jade,
    iconCrimson: theme.colors.danger,
    iconRose: theme.colors.relation,
    frameBorder: 'rgba(224, 188, 124, 0.24)',
    frameText: '#b8aa92',
    wmContinent: 'rgba(238, 216, 172, 0.34)',
    wmSea: 'rgba(134, 196, 198, 0.36)',
    wmOuter: 'rgba(168, 158, 138, 0.28)',
    plaqueBg: 'rgba(9, 25, 33, 0.92)',
    plaqueBorder: 'rgba(224, 186, 118, 0.38)',
    plaqueActive: '#f3c674',
    textPrimary: theme.colors.textPrimary,
    textSecondary: theme.colors.textSecondary,
  };
}

export function resolveMapPalette(theme: Theme, options?: ResolveMapPaletteOptions): MapPalette {
  const plane: CosmosPlane = options?.plane ?? 'surface';
  const biome = options?.biome;
  const pal = buildBasePaletteForTheme(theme);
  pal.plane = plane;
  pal.biome = biome;
  const isLight = pal.mode === 'light';

  // Plane atmosphere shifts (harmonious with every light/dark theme)
  if (plane === 'underworld' || biome === 'underworld') {
    const tintDeep: RGB = isLight ? [216, 208, 218] : [13, 10, 20];
    const tintShallow: RGB = isLight ? [232, 226, 236] : [25, 20, 38];
    const tintRipple: RGB = isLight ? [116, 104, 138] : [148, 128, 186];
    const tintLand: RGB = isLight ? [226, 222, 228] : [30, 24, 42];
    const k = isLight ? 0.52 : 0.72;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [202, 194, 206] : [8, 6, 14], k);
    pal.seaDeep = mixRgb(pal.seaDeep, tintDeep, k);
    pal.seaShallow = mixRgb(pal.seaShallow, tintShallow, k);
    pal.ripple = mixRgb(pal.ripple, tintRipple, 0.65);
    pal.landLow = mixRgb(pal.landLow, tintLand, k);
    pal.landMid = mixRgb(pal.landMid, isLight ? [210, 204, 216] : [42, 34, 56], k);
    pal.bgInner = isLight ? '#ebe4ee' : '#181222';
    pal.bgOuter = isLight ? '#dad1e0' : '#0b0812';
    pal.riverFill = isLight ? 'rgba(98, 86, 124, 0.5)' : 'rgba(130, 106, 174, 0.5)';
    pal.riverEdge = isLight ? 'rgba(72, 60, 98, 0.74)' : 'rgba(182, 158, 224, 0.76)';
    pal.peakLight = isLight ? 'rgba(104, 92, 126, 0.44)' : 'rgba(142, 122, 178, 0.42)';
    pal.peakStroke = isLight ? '#4f4662' : '#b7a4d6';
    pal.coastInk = isLight ? '#5a4f6e' : '#a896c8';
    pal.waterCycle = isLight ? '#6e5898' : '#b294e8';
  } else if (plane === 'subterranean' || biome === 'cavern') {
    const tintDeep: RGB = isLight ? [218, 208, 194] : [16, 12, 14];
    const tintShallow: RGB = isLight ? [232, 220, 204] : [36, 24, 22];
    const tintLand: RGB = isLight ? [226, 214, 196] : [44, 34, 30];
    const k = isLight ? 0.5 : 0.72;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [204, 192, 178] : [10, 8, 10], k);
    pal.seaDeep = mixRgb(pal.seaDeep, tintDeep, k);
    pal.seaShallow = mixRgb(pal.seaShallow, tintShallow, k);
    pal.ripple = mixRgb(pal.ripple, isLight ? [154, 114, 86] : [208, 134, 88], 0.65);
    pal.landLow = mixRgb(pal.landLow, tintLand, k);
    pal.landMid = mixRgb(pal.landMid, isLight ? [212, 194, 174] : [62, 46, 38], k);
    pal.bgInner = isLight ? '#ece0d0' : '#1b1414';
    pal.bgOuter = isLight ? '#dacab6' : '#0e0a0b';
    pal.peakLight = isLight ? 'rgba(148, 108, 76, 0.48)' : 'rgba(186, 134, 92, 0.44)';
    pal.peakStroke = isLight ? '#644a38' : '#d2a882';
    pal.coastInk = isLight ? '#6e523e' : '#c69a74';
    pal.riverFill = isLight ? 'rgba(186, 94, 54, 0.48)' : 'rgba(218, 104, 64, 0.5)';
    pal.riverEdge = isLight ? 'rgba(146, 68, 38, 0.74)' : 'rgba(246, 146, 98, 0.76)';
  } else if (plane === 'sky') {
    const tintDeep: RGB = isLight ? [216, 228, 238] : [8, 18, 36];
    const tintShallow: RGB = isLight ? [238, 244, 248] : [20, 42, 72];
    const tintLand: RGB = isLight ? [246, 248, 250] : [36, 64, 92];
    const k = isLight ? 0.56 : 0.68;
    pal.seaOuter = mixRgb(pal.seaOuter, isLight ? [202, 216, 230] : [5, 11, 24], k);
    pal.seaDeep = mixRgb(pal.seaDeep, tintDeep, k);
    pal.seaShallow = mixRgb(pal.seaShallow, tintShallow, k);
    pal.ripple = mixRgb(pal.ripple, isLight ? [102, 142, 172] : [142, 206, 238], 0.68);
    pal.landLow = mixRgb(pal.landLow, tintLand, k);
    pal.landMid = mixRgb(pal.landMid, isLight ? [232, 240, 246] : [54, 88, 118], k);
    pal.bgInner = isLight ? '#e8f0f6' : '#10223c';
    pal.bgOuter = isLight ? '#d2e0ec' : '#061020';
    pal.peakLight = isLight ? 'rgba(84, 142, 178, 0.45)' : 'rgba(148, 216, 246, 0.46)';
    pal.peakStroke = isLight ? '#446a84' : '#b8e4f8';
    pal.coastInk = isLight ? '#4c7490' : '#9ad4ee';
    pal.cloudWash = isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(204, 236, 252, 0.16)';
  }

  // Secondary biome atmosphere refinements (for local diorama)
  if (biome === 'glacier') {
    pal.bgInner = isLight ? '#e8f0f2' : '#0d202c';
    pal.bgOuter = isLight ? '#d5e2e8' : '#06121b';
    pal.peakLight = isLight ? 'rgba(116, 168, 192, 0.48)' : 'rgba(156, 220, 242, 0.5)';
    pal.peakStroke = isLight ? '#486d80' : '#bce8f7';
    pal.riverFill = isLight ? 'rgba(92, 158, 184, 0.5)' : 'rgba(118, 212, 238, 0.52)';
    pal.riverEdge = isLight ? 'rgba(62, 118, 144, 0.72)' : 'rgba(176, 236, 252, 0.78)';
  } else if (biome === 'frontier') {
    pal.bgInner = isLight ? '#f0e6d2' : '#1b1d1e';
    pal.bgOuter = isLight ? '#e0d2b6' : '#0f1112';
    pal.peakLight = isLight ? 'rgba(164, 128, 82, 0.46)' : 'rgba(188, 152, 102, 0.42)';
    pal.peakStroke = isLight ? '#6e5638' : '#cfb282';
  } else if (biome === 'archipelago') {
    pal.peakLight = isLight ? 'rgba(54, 134, 104, 0.48)' : 'rgba(98, 202, 164, 0.46)';
  }

  return pal;
}

// ============================================================================
// 3. Core Programmatic Chinese Cartography Brushes
// ============================================================================

/**
 * Song-dynasty "A Thousand Li of Rivers and Mountains" (千里江山) asymmetric
 * mineral-green mountain cluster with sunlit/shaded mist-fade gradients,
 * hemp-fiber (披麻皴) interior ridge strokes, and twin-hooked waist cloud wisps.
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
  const peaks = options.singlePeak
    ? [{ dx: 0, dy: 0, w: 26 * s, h: 25 * s, main: true }]
    : [
        { dx: -13.5 * s, dy: 4.5 * s, w: 15 * s, h: 13 * s, main: false },
        { dx: 12.5 * s, dy: 5 * s, w: 14 * s, h: 12 * s, main: false },
        { dx: 0, dy: 0, w: 20.5 * s, h: 21.5 * s, main: true },
      ];

  ctx.save();
  if (options.opacity !== undefined) {
    ctx.globalAlpha *= options.opacity;
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  for (let idx = 0; idx < peaks.length; idx++) {
    const pk = peaks[idx];
    const px = x + pk.dx;
    const py = y + pk.dy;
    const w = pk.w;
    const h = pk.h;
    const baseY = py + 3.2 * Math.min(1.4, s);

    // 1. Sunlit left slope (azurite/snow/ember fading to transparent -> natural 云雾锁腰)
    const gLight = ctx.createLinearGradient(px - w * 0.42, py - h, px, baseY);
    gLight.addColorStop(0, options.snow ? palette.snowLight : options.fire ? palette.fireLight : palette.peakLight);
    gLight.addColorStop(0.74, options.fire ? palette.fireLight : palette.peakLight);
    gLight.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.beginPath();
    ctx.moveTo(px - w, baseY);
    ctx.bezierCurveTo(px - w * 0.54, py + 1, px - w * 0.32, py - h * 0.78, px, py - h);
    ctx.quadraticCurveTo(px - w * 0.14, py - h * 0.42, px - w * 0.08, baseY);
    ctx.closePath();
    ctx.fillStyle = gLight;
    ctx.fill();

    // 2. Shaded right slope (deep mineral ink fading to transparent)
    const gShade = ctx.createLinearGradient(px, py - h, px + w * 0.52, baseY);
    gShade.addColorStop(0, palette.peakShade);
    gShade.addColorStop(0.8, palette.peakShade);
    gShade.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.beginPath();
    ctx.moveTo(px, py - h);
    ctx.bezierCurveTo(px + w * 0.34, py - h * 0.74, px + w * 0.58, py + 1, px + w, baseY);
    ctx.lineTo(px - w * 0.08, baseY);
    ctx.quadraticCurveTo(px - w * 0.14, py - h * 0.42, px, py - h);
    ctx.closePath();
    ctx.fillStyle = gShade;
    ctx.fill();

    // 3. Outer ridge contour + interior hemp-fiber texture strokes (披麻皴细脉)
    ctx.strokeStyle = palette.peakStroke;
    ctx.lineWidth = (pk.main ? 1.12 : 0.84) * invScale;
    ctx.beginPath();
    ctx.moveTo(px - w * 0.92, py + 2);
    ctx.bezierCurveTo(px - w * 0.52, py, px - w * 0.32, py - h * 0.78, px, py - h);
    ctx.bezierCurveTo(px + w * 0.34, py - h * 0.74, px + w * 0.56, py, px + w * 0.92, py + 2);
    // Primary central ridge fold
    ctx.moveTo(px, py - h);
    ctx.quadraticCurveTo(px - w * 0.16, py - h * 0.48, px - w * 0.1, py - 0.8);
    // Secondary sunlit slope hemp-fiber veins
    ctx.moveTo(px - w * 0.25, py - h * 0.56);
    ctx.quadraticCurveTo(px - w * 0.38, py - h * 0.25, px - w * 0.46, py + 0.5);
    if (pk.main) {
      ctx.moveTo(px + w * 0.22, py - h * 0.5);
      ctx.quadraticCurveTo(px + w * 0.36, py - h * 0.22, px + w * 0.45, py + 0.6);
    }
    ctx.stroke();
  }

  // 4. Twin-hooked drifting waist cloud wisps (山腰双钩流云纹)
  if (options.mist !== false && !options.singlePeak) {
    ctx.strokeStyle = palette.cloudLine;
    ctx.lineWidth = 0.82 * invScale;
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, y + 3.2 * s);
    ctx.quadraticCurveTo(x - 6.5 * s, y + 0.8 * s, x + 2 * s, y + 3.4 * s);
    ctx.quadraticCurveTo(x + 10.5 * s, y + 5.6 * s, x + 18.5 * s, y + 2.4 * s);
    // Subtle second lower twin-hook curve
    ctx.moveTo(x - 11.5 * s, y + 5.4 * s);
    ctx.quadraticCurveTo(x - 2 * s, y + 3.8 * s, x + 8.5 * s, y + 6.2 * s);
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
  const taperPower = options.taperPower ?? 0.78;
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

  ctx.fillStyle = options.fillStyle ?? palette.riverFill;
  ctx.fill();

  ctx.strokeStyle = options.strokeStyle ?? palette.riverEdge;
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
 * Multi-tier cartographic route & spirit-vein brush:
 * - direct: 1-hop solid luminous path with milestone star-spark
 * - indirect: 2~3 hop ancient post-road dashed line
 * - selected: highlighted shortest path with warm halo & bright star-sparks
 * - star_hub: Nine-Wilds tier-1 intercontinental golden transit arc
 * - official_array: Nine-Wilds tier-2 official border/pass transit line
 * - shadow_array: Nine-Wilds tier-3 covert black-market/desert shadow line
 * - water_cycle: Grand Taisu spirit-water cycle current
 * - corridor: Ancient trade corridor / plank road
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
    ctx.lineWidth = 5.4 * invScale;
    ctx.stroke();

    ctx.globalAlpha = options.alpha ?? 1;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadHighlight;
    ctx.lineWidth = 2.35 * invScale;
    ctx.stroke();

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.roadHighlight;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 4.1 * invScale);
    }
  } else if (style === 'direct') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadMain;
    ctx.globalAlpha *= 0.2;
    ctx.lineWidth = 4.2 * invScale;
    ctx.stroke();

    ctx.globalAlpha = options.alpha ?? 1;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadMain;
    ctx.lineWidth = 1.75 * invScale;
    ctx.stroke();

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.roadMain;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 3.2 * invScale);
    }
  } else if (style === 'indirect') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadSub;
    ctx.lineWidth = 1.3 * invScale;
    ctx.setLineDash([4.5 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'star_hub') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitStar;
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = 4.6 * invScale;
    ctx.stroke();

    ctx.globalAlpha = (options.alpha ?? 1) * 0.9;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitStar;
    ctx.lineWidth = 1.6 * invScale;
    ctx.setLineDash([7 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.transitStar;
      drawFourPointStar(ctx, midInfo.x, midInfo.y, 4.4 * invScale);
    }
  } else if (style === 'official_array') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitOfficial;
    ctx.lineWidth = 1.4 * invScale;
    ctx.setLineDash([5.5 * invScale, 4.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.transitOfficial;
      ctx.beginPath();
      ctx.arc(midInfo.x, midInfo.y, 2.2 * invScale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'shadow_array') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.transitShadow;
    ctx.globalAlpha *= 0.78;
    ctx.lineWidth = 1.25 * invScale;
    ctx.setLineDash([2.2 * invScale, 5.2 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'water_cycle') {
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.waterCycle;
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = 4.2 * invScale;
    ctx.stroke();

    ctx.globalAlpha = (options.alpha ?? 1) * 0.65;
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.waterCycle;
    ctx.lineWidth = 1.4 * invScale;
    ctx.setLineDash([9 * invScale, 6.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options.showMilestones !== false) {
      ctx.fillStyle = palette.waterCycle;
      ctx.beginPath();
      ctx.arc(midInfo.x, midInfo.y, 2.4 * invScale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // corridor
    traceSmoothPolyline(ctx, points, midInfo.ctrl);
    ctx.strokeStyle = palette.roadMain;
    ctx.globalAlpha *= 0.75;
    ctx.lineWidth = 1.35 * invScale;
    ctx.setLineDash([7 * invScale, 5.5 * invScale]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Territory influence & environmental hazard aura wash:
 * - danger / hostile: cinnabar alert radial glow + subtle dashed encirclement
 * - safe: tranquil jade sanctuary glow
 * - storm: boiling violet lightning sea aura with deterministic crackling arcs
 * - miasma: somber ghostly haze for forbidden woods / underworld
 * - sky: luminous celestial starlight aura
 */
export function drawTerritoryAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  kind: TerritoryAuraKind,
  palette: MapPalette,
): void {
  const r = Math.max(8, radius);
  const color =
    kind === 'danger' || kind === 'hostile'
      ? palette.auraDanger
      : kind === 'safe'
        ? palette.auraSafe
        : kind === 'storm'
          ? palette.auraStorm
          : kind === 'miasma'
            ? palette.auraMiasma
            : palette.auraSky;

  ctx.save();
  const grad = ctx.createRadialGradient(x, y, Math.max(2, r * 0.08), x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(0.62, color);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'hostile') {
    ctx.strokeStyle = palette.iconCrimson;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'storm') {
    ctx.strokeStyle = palette.mode === 'light' ? 'rgba(116, 78, 164, 0.36)' : 'rgba(202, 162, 255, 0.38)';
    ctx.lineWidth = 1.05;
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
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < 5; i++) {
      const ang = hash2d(x, y + i * 11, 61) * Math.PI * 2;
      const dist = r * (0.25 + hash2d(i, x + y, 71) * 0.52);
      drawFourPointStar(ctx, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 2.2 + (i % 2));
    }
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

  // 1. Walled city interior ground fill
  ctx.beginPath();
  for (let i = 0; i < poly.length; i++) {
    if (i === 0) ctx.moveTo(poly[i][0], poly[i][1]);
    else ctx.lineTo(poly[i][0], poly[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = palette.wallFill;
  ctx.fill();

  // 2. Clipped interior: Imperial axis avenue + 108-ward chessboard blocks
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

  // 3. Outer rammed-earth city wall & projecting bastions (马面折角)
  ctx.beginPath();
  for (let i = 0; i < poly.length; i++) {
    if (i === 0) ctx.moveTo(poly[i][0], poly[i][1]);
    else ctx.lineTo(poly[i][0], poly[i][1]);
  }
  ctx.closePath();
  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = 3.0 * invScale;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  // Inner dashed battlement crenelation line
  ctx.strokeStyle = palette.wallInnerStroke;
  ctx.lineWidth = 1.05 * invScale;
  ctx.setLineDash([5.5 * invScale, 5.5 * invScale]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner & mid-wall bastions (马面墩台)
  const bastionSize = 4.6 * invScale;
  ctx.fillStyle = palette.wallStroke;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    // Corner watch-pier
    ctx.fillRect(a[0] - bastionSize * 0.5, a[1] - bastionSize * 0.5, bastionSize, bastionSize);

    // Mid-segment bastions on longer walls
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
