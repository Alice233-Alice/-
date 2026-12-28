import { MACRO_DOMAIN_NAMES, resolveCosmosPlane, type CosmosPlane } from '../../灯火阑珊/map-system';
import type { SchemaType } from '../schema';

export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2400;

/** V4 样板基准画幅（1920 × 1440）与 3200 × 2400 皇舆画幅的精确比例（5 / 3） */
const V4_BASE_WIDTH = 1920;
const V4_BASE_HEIGHT = 1440;
const K = WORLD_WIDTH / V4_BASE_WIDTH; // 5 / 3

function sc(x: number, y: number): Point2D {
  return [Math.round(x * K), Math.round(y * K)];
}

/** 与 landmark-glyphs.ts 严格对齐的 24 式国风微缩图章联合类型（零运行时耦合，Node tsx 可独立测试） */
export type MapGlyphId =
  | 'palace'
  | 'watergate'
  | 'market'
  | 'tower'
  | 'bridge'
  | 'tavern'
  | 'boat'
  | 'dock'
  | 'peak_stage'
  | 'plank_road'
  | 'pass_fort'
  | 'oasis'
  | 'sect_gate'
  | 'cave_abode'
  | 'scripture_pavilion'
  | 'herb_hut'
  | 'transit_array'
  | 'portal_stele'
  | 'giant_tree'
  | 'vortex'
  | 'sword_tomb'
  | 'spirit_well'
  | 'volcano_forge'
  | 'crystal_palace';

export type Point2D = readonly [number, number];

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export type LandPlateBiome =
  | 'central'
  | 'west'
  | 'south'
  | 'volcano'
  | 'east'
  | 'north'
  | 'ice'
  | 'sky_lower'
  | 'sky_mid'
  | 'sky_upper'
  | 'sub_shallow'
  | 'sub_mid'
  | 'sub_deep'
  | 'sub_lava'
  | 'underworld_rift'
  | 'underworld_bank'
  | 'underworld_core';

export interface WorldLandPlate {
  id: string;
  name: string;
  domain: string;
  biome: LandPlateBiome;
  seed: number;
  basePoints: Point2D[];
  polygon: Point2D[];
  bbox: BoundingBox;
}

export interface MountainPeak {
  x: number;
  y: number;
  scale: number;
  variant: 'default' | 'snow' | 'fire' | 'crystal' | 'mist';
}

export interface AtlasRidgePeak {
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

export interface AtlasForestSpot {
  x: number;
  y: number;
  count: number;
  spread: number;
  jungle?: boolean;
}

export interface AtlasDomainBorder {
  id: string;
  tone: PoiSealTone;
  points: Point2D[];
}

export interface AtlasCompassSpot {
  x: number;
  y: number;
  r: number;
}

export interface WorldRiver {
  id: string;
  name: string;
  startWidth: number;
  endWidth: number;
  waypoints: Point2D[];
  style: 'normal' | 'underworld' | 'lava' | 'celestial' | 'subterranean';
}

export interface WorldSpecialFeature {
  id: string;
  kind:
    | 'vortex'
    | 'rift'
    | 'storm'
    | 'miasma'
    | 'floes'
    | 'starfield'
    | 'void_hole'
    | 'water_tracks'
    | 'lava_sea'
    | 'barrier';
  x: number;
  y: number;
  radius?: number;
  points?: Point2D[];
  label?: string;
}

export interface RegionInscription {
  id: string;
  text: string;
  sub?: string;
  x: number;
  y: number;
  size: number;
  kind: 'continent' | 'sea' | 'outer' | 'corridor' | 'hazard' | 'subregion' | 'stratum';
  minZoom?: number;
  domain?: string;
}

export type PoiRank =
  | 'continent_hub'
  | 'forbidden_zone'
  | 'plane_portal'
  | 'sect_seat'
  | 'holy_site'
  | 'corridor_post'
  | 'abyss_tier'
  | 'celestial_ruin'
  | 'subterranean_site'
  | 'underworld_site'
  | 'dynamic_location';

export type PoiRankLabel =
  | '洲域仙都'
  | '独立禁地'
  | '跨界裂口'
  | '三十宗门'
  | '圣境奇观'
  | '关津古驿'
  | '禁地内阶'
  | '九霄星墟'
  | '九渊地窟'
  | '幽界古迹'
  | '游历所录';

export type PoiSealTone = 'jade' | 'gold' | 'crimson' | 'rose' | 'violet';

export interface WorldPoi {
  id: string;
  name: string;
  shortName: string;
  plane: CosmosPlane;
  domain: string;
  lod: 1 | 2 | 3;
  rank: PoiRank;
  rankLabel: PoiRankLabel;
  glyph: MapGlyphId;
  seal: string;
  tone: PoiSealTone;
  x: number;
  y: number;
  danger: number;
  desc: string;
  factionNames?: string[];
  companionNames?: string[];
  resources?: string[];
  targetPlane?: CosmosPlane;
  isDynamic?: boolean;
  aliases?: string[];
}

export interface VectorLayerSegment {
  id: string;
  label: string;
  kind: 'water_yang' | 'water_sink' | 'water_drain' | 'water_return' | 'array_star' | 'array_official' | 'array_black';
  fromId?: string;
  toId?: string;
  waypoints: Point2D[];
  dashed?: boolean;
  note: string;
}

export interface CosmosPlaneAtlas {
  plane: CosmosPlane;
  title: string;
  subtitle: string;
  altitudeNote: string;
  accessHint: string;
  width: number;
  height: number;
  defaultCamera: { cx: number; cy: number; zoom: number };
  plates: WorldLandPlate[];
  peaks: MountainPeak[];
  ridgePeaks: AtlasRidgePeak[];
  forests: AtlasForestSpot[];
  domainBorders: AtlasDomainBorder[];
  compassSpots: AtlasCompassSpot[];
  waveSpots: Point2D[];
  rivers: WorldRiver[];
  features: WorldSpecialFeature[];
  inscriptions: RegionInscription[];
  pois: WorldPoi[];
  waterCycleLayer: VectorLayerSegment[];
  transitArrayLayer: VectorLayerSegment[];
}

// ================= 确定性几何、置换表多重分形与哈希工具（零 Math.random） =================

const V4_PERM = new Uint8Array(512);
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
  for (let i = 0; i < 512; i++) V4_PERM[i] = p[i & 255];
})();

export function v4Hash2(x: number, y: number, s = 1): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function v4ValueNoise2d(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const X = xi & 255;
  const Y = yi & 255;
  const a = V4_PERM[X + V4_PERM[Y]] / 255;
  const b = V4_PERM[X + 1 + V4_PERM[Y]] / 255;
  const c = V4_PERM[X + V4_PERM[Y + 1]] / 255;
  const d = V4_PERM[X + 1 + V4_PERM[Y + 1]] / 255;
  return a + (b - a) * u + (c + (d - c) * u - (a + (b - a) * u)) * v;
}

export function v4Fbm2d(x: number, y: number, octaves = 6): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  let cx = x;
  let cy = y;
  for (let i = 0; i < octaves; i++) {
    sum += amp * v4ValueNoise2d(cx * freq, cy * freq);
    norm += amp;
    freq *= 2.07;
    amp *= 0.5;
    const nx = cx * 0.8 - cy * 0.6 + 13.7;
    const ny = cx * 0.6 + cy * 0.8 + 29.3;
    cx = nx;
    cy = ny;
  }
  return sum / norm;
}

export function v4RidgedFbm2d(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(v4ValueNoise2d(x * freq, y * freq) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    freq *= 2.11;
    amp *= 0.5;
  }
  return sum / norm;
}

export function v4SegDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

export function fnv1aHash(text: string, salt = 0): number {
  let h = (2166136261 ^ (salt * 2654435761)) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function fnv1aUnit(text: string, salt = 0): number {
  return (fnv1aHash(text, salt) % 100000) / 100000;
}

function coordHash(x: number, y: number, seed: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 53.3) * 43758.5453123;
  return h - Math.floor(h);
}

// ================= V4 四重乾坤连续高程场（3200 × 2400，100% Node/SSR 安全） =================

const V4_INNER_GLASS_ISLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [996, 1125, 28, 0.78],
  [1046, 1142, 34, 0.81],
  [968, 1178, 22, 0.74],
  [1018, 1188, 25, 0.76],
  [1096, 1156, 32, 0.8],
  [1072, 1108, 20, 0.72],
  [1138, 1134, 22, 0.73],
  [1058, 1198, 21, 0.73],
  [1118, 1196, 24, 0.75],
  [924, 1204, 18, 0.71],
  [1156, 1174, 20, 0.72],
];

const V4_OUTER_VOLCANO_ARC: ReadonlyArray<readonly [number, number, number, number]> = [
  [1188, 1206, 28, 0.78],
  [1238, 1222, 34, 0.81],
  [1206, 1248, 19, 0.71],
  [1288, 1236, 30, 0.79],
  [1336, 1242, 28, 0.77],
  [1264, 1262, 18, 0.7],
  [1374, 1248, 20, 0.72],
  [1346, 1270, 17, 0.7],
];

/**
 * V4 定稿样板 1:1 移植：1920 × 1440 基准空间上的四海环抱五域高程场。
 * 四海最外圈（北海永夜海、西海潮音海/天泣洋、东海龙眠海/无尽洋、南海茫茫赤洋）100% 渐沉为深海 (< 0)。
 * 预计算 AABB 包围盒剪枝 + 深海远洋快速路径，保证视觉 100% 等价的同时冷启动烘焙提速 8~10 倍。
 */
type MassSpec = readonly [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  lim2: number,
  invR135: number,
  strength: number,
  vx: number,
  vy: number,
  invL2: number,
];

function buildMassSpecs(
  raw: ReadonlyArray<readonly [number, number, number, number, number, number]>,
  limFactor: number,
  falloffFactor: number,
): MassSpec[] {
  return raw.map(([ax, ay, bx, by, r, strength]) => {
    const lim = r * limFactor;
    const vx = bx - ax;
    const vy = by - ay;
    const l2 = vx * vx + vy * vy || 1;
    return [
      ax,
      ay,
      bx,
      by,
      Math.min(ax, bx) - lim,
      Math.max(ax, bx) + lim,
      Math.min(ay, by) - lim,
      Math.max(ay, by) + lim,
      lim * lim,
      1 / (r * falloffFactor),
      strength,
      vx,
      vy,
      1 / l2,
    ];
  });
}

function evalMassSpecs(wx: number, wy: number, specs: readonly MassSpec[], base: number, floorVal: number): number {
  let tectonic = base;
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    if (wx < s[4] || wx > s[5] || wy < s[6] || wy > s[7]) continue;
    const vx = s[11];
    const vy = s[12];
    let tSeg = ((wx - s[0]) * vx + (wy - s[1]) * vy) * s[13];
    if (tSeg < 0) tSeg = 0;
    else if (tSeg > 1) tSeg = 1;
    const dx = wx - (s[0] + tSeg * vx);
    const dy = wy - (s[1] + tSeg * vy);
    const d2 = dx * dx + dy * dy;
    if (d2 < s[8]) {
      const t = 1 - Math.sqrt(d2) * s[9];
      const val = t > 0 ? floorVal + t * t * (3 - 2 * t) * s[10] : floorVal;
      if (val > tectonic) tectonic = val;
    }
  }
  return tectonic;
}

type BaySpec = readonly [
  cx: number,
  cy: number,
  invRx: number,
  invRy: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  depth: number,
];

function buildBaySpecs(raw: ReadonlyArray<readonly [number, number, number, number, number]>): BaySpec[] {
  return raw.map(([cx, cy, rx, ry, depth]) => [
    cx,
    cy,
    1 / rx,
    1 / ry,
    cx - rx * 1.25,
    cx + rx * 1.25,
    cy - ry * 1.25,
    cy + ry * 1.25,
    depth,
  ]);
}

type SpineSpec = readonly [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  w2: number,
  invW: number,
  vx: number,
  vy: number,
  invL2: number,
];

function buildSpineSpecs(raw: ReadonlyArray<readonly [number, number, number, number, number]>): SpineSpec[] {
  return raw.map(([ax, ay, bx, by, w]) => {
    const vx = bx - ax;
    const vy = by - ay;
    const l2 = vx * vx + vy * vy || 1;
    return [
      ax,
      ay,
      bx,
      by,
      Math.min(ax, bx) - w,
      Math.max(ax, bx) + w,
      Math.min(ay, by) - w,
      Math.max(ay, by) + w,
      w * w,
      1 / w,
      vx,
      vy,
      1 / l2,
    ];
  });
}

const SURFACE_MASS_SPECS: readonly MassSpec[] = buildMassSpecs(
  [
    // 1. 北冥双陆体系（北岸永夜冰封古陆 + 南岸雪线暖湾大半岛 + 玄冰岛 + 珊瑚海市）
    [785, 255, 1215, 265, 108, 1.05],
    [735, 285, 855, 328, 76, 0.96],
    [1145, 275, 1268, 322, 72, 0.94],
    [965, 212, 1025, 235, 58, 0.92],
    [925, 495, 1085, 445, 78, 0.96],
    [895, 545, 935, 495, 48, 0.85],
    [1152, 442, 1168, 448, 28, 0.78],
    [1042, 404, 1054, 408, 20, 0.72],
    // 2. 神州 · 浮黎本陆
    [755, 595, 1095, 608, 148, 1.06],
    [725, 725, 1145, 735, 176, 1.08],
    [775, 845, 1085, 855, 142, 1.02],
    [1125, 588, 1218, 566, 52, 0.88],
    // 3. 西庚 · 瀚海西洲 + 赤金走廊 + 潮音海死星盐陨铁碎陆
    [335, 525, 495, 565, 126, 1.04],
    [315, 675, 535, 705, 146, 1.06],
    [345, 805, 485, 835, 106, 0.96],
    [545, 692, 705, 708, 48, 0.83],
    [142, 685, 158, 702, 26, 0.76],
    [178, 742, 186, 748, 15, 0.7],
    // 4. 南炎次大陆 + 百蛮雨林大半岛 + 流霞半岛 + 千岛琉璃湾 + 外弧活火山长链
    [765, 925, 895, 975, 88, 0.97],
    [745, 1035, 955, 1065, 116, 1.03],
    [675, 1095, 765, 1165, 72, 0.92],
    [865, 1105, 958, 1168, 68, 0.91],
    ...V4_INNER_GLASS_ISLES.map(([ix, iy, ir, istr]) => [ix, iy, ix + 5, iy + 3, ir, istr] as const),
    ...V4_OUTER_VOLCANO_ARC.map(([ix, iy, ir, istr]) => [ix, iy, ix + 4, iy + 3, ir, istr] as const),
    // 5. 东苍 · 云梦浮洲 + 苍茫古径 + 龙眠海水晶礁 + 雷暴海孤崖 + 蓬莱幻海
    [1235, 706, 1242, 710, 20, 0.73],
    [1282, 714, 1288, 716, 18, 0.72],
    [1324, 722, 1328, 724, 16, 0.7],
    [1405, 655, 1565, 705, 124, 1.04],
    [1415, 785, 1585, 835, 132, 1.05],
    [1435, 895, 1545, 938, 92, 0.94],
    [1708, 785, 1722, 795, 26, 0.75],
    [1744, 825, 1752, 830, 17, 0.7],
    [1248, 946, 1256, 952, 22, 0.74],
    [1475, 1095, 1492, 1104, 28, 0.76],
    [1536, 1128, 1548, 1134, 22, 0.73],
  ],
  1.65,
  1.35,
);

const SURFACE_BAY_SPECS: readonly BaySpec[] = buildBaySpecs([
  [985, 378, 245, 46, 0.66], // 北冥冰海大海峡
  [842, 276, 26, 18, 0.42], // 北冥渊万丈玄冰裂湖
  [1085, 298, 42, 28, 0.44], // 永夜古陆东南冰峡湾
  [218, 686, 36, 62, 0.56], // 碎金渊万丈海底绝峡深槽
  [635, 555, 92, 88, 0.6], // 西北瀚海大湾
  [1148, 665, 68, 52, 0.56], // 神州东海云海湾
  [955, 818, 44, 26, 0.34], // 神州江南大泽湖
  [625, 845, 96, 86, 0.6], // 西南断崖大海湾
  [858, 1042, 22, 16, 0.38], // 汤谷灵泉火山湖
  [815, 1152, 52, 46, 0.54], // 朱雀南湾
  [1025, 1055, 82, 58, 0.56], // 千岛琉璃内海湾
  [1255, 865, 115, 110, 0.62], // 雷暴海狂雷内洋
  [1638, 795, 52, 95, 0.58], // 东洋龙眠海峡
]);

const SURFACE_SPINE_SPECS: readonly SpineSpec[] = buildSpineSpecs([
  [775, 238, 1215, 248, 72], // 北冥太古玄冰脊
  [325, 495, 395, 815, 82], // 西庚天脊雪岭
  [745, 585, 1045, 598, 74], // 神州昆仑—抱雪—太岳北脉
  [745, 895, 895, 955, 68], // 十万巫山天堑
  [715, 1055, 755, 1155, 58], // 南炎百蛮火脉
  [885, 1025, 945, 1135, 56], // 南炎赤霞火岭
  [1425, 635, 1545, 885, 74], // 东苍建木灵山脉
]);

const SKY_MASS_SPECS: readonly MassSpec[] = buildMassSpecs(
  [
    [380, 290, 960, 220, 92, 0.92],
    [960, 220, 1540, 290, 92, 0.92],
    [340, 625, 960, 545, 126, 0.98],
    [960, 545, 1580, 625, 126, 0.98],
    [320, 1055, 960, 985, 154, 1.02],
    [960, 985, 1600, 1055, 154, 1.02],
  ],
  1.55,
  1.32,
);

const SUB_MASS_SPECS: readonly MassSpec[] = buildMassSpecs(
  [
    [355, 315, 1565, 318, 122, 0.98],
    [345, 718, 1575, 728, 134, 1.0],
    [365, 1118, 1145, 1126, 132, 0.98],
    [1395, 1085, 1615, 1145, 138, 1.04],
  ],
  1.55,
  1.32,
);

const UW_MASS_SPECS: readonly MassSpec[] = buildMassSpecs(
  [
    [340, 325, 585, 425, 148, 0.96],
    [395, 815, 625, 1085, 165, 1.0],
    [1125, 545, 1555, 665, 175, 1.04],
    [1145, 815, 1585, 985, 185, 1.06],
    [1185, 1065, 1525, 1135, 148, 0.98],
  ],
  1.6,
  1.34,
);

const UW_STYX_PTS: ReadonlyArray<Point2D> = [
  [390, 145],
  [615, 365],
  [825, 595],
  [868, 845],
  [842, 1085],
  [935, 1345],
];

function evalSurfaceBaseHeight(x: number, y: number): number {
  // 最外圈极速早退：距离画框极近区域必然为深海，无需做域扭曲与 6 倍频分形计算
  const edgeMarginX = x < V4_BASE_WIDTH - x ? x : V4_BASE_WIDTH - x;
  const edgeMarginY = y < V4_BASE_HEIGHT - y ? y : V4_BASE_HEIGHT - y;
  if (edgeMarginX < 28 || edgeMarginY < 24) {
    return -0.78;
  }

  const wx = x + (v4Fbm2d(x * 0.0046, y * 0.0046, 3) - 0.5) * 108;
  const wy = y + (v4Fbm2d(x * 0.0046 + 9.4, y * 0.0046 + 4.1, 3) - 0.5) * 104;

  let tectonic = evalMassSpecs(wx, wy, SURFACE_MASS_SPECS, -0.68, -0.45);

  // 仅当存在陆块隆起影响时才检查海湾雕刻
  if (tectonic > -0.67) {
    for (let i = 0; i < SURFACE_BAY_SPECS.length; i++) {
      const b = SURFACE_BAY_SPECS[i];
      if (wx < b[4] || wx > b[5] || wy < b[6] || wy > b[7]) continue;
      const ex = (wx - b[0]) * b[2];
      const ey = (wy - b[1]) * b[3];
      const d2 = ex * ex + ey * ey;
      if (d2 < 1.5625) {
        const c = 1 - Math.sqrt(d2);
        if (c > 0) tectonic -= c * c * b[8];
      }
    }
  }

  // 强制四海最外圈边界渐沉为深洋（100% 四海环抱，绝无大陆贴框）
  const minEdge = Math.min(edgeMarginX / 110, edgeMarginY / 95);
  if (minEdge < 1.0) {
    tectonic -= Math.pow(1 - Math.max(0, minEdge), 1.6) * 0.85;
  }

  // 深海远洋快速路径：tectonic < -0.56 时即便叠加最大噪声也远低于最外圈水口排线 (-0.132)，视觉 100% 等价
  if (tectonic < -0.56) {
    return tectonic;
  }

  const macroNoise = (v4Fbm2d(x * 0.0052, y * 0.0052, 6) - 0.48) * 0.56;
  const microCoast = (v4Fbm2d(x * 0.024, y * 0.024, 4) - 0.5) * 0.16;
  let h = tectonic + macroNoise + microCoast;

  // 构造龙脉高程脊（仅命中脊线 AABB 包围盒时才计算 4 倍频 ridgedFbm）
  if (h > 0.02) {
    let spineMask = 0;
    for (let i = 0; i < SURFACE_SPINE_SPECS.length; i++) {
      const sp = SURFACE_SPINE_SPECS[i];
      if (x < sp[4] || x > sp[5] || y < sp[6] || y > sp[7]) continue;
      const vx = sp[10];
      const vy = sp[11];
      let tSeg = ((x - sp[0]) * vx + (y - sp[1]) * vy) * sp[12];
      if (tSeg < 0) tSeg = 0;
      else if (tSeg > 1) tSeg = 1;
      const dx = x - (sp[0] + tSeg * vx);
      const dy = y - (sp[1] + tSeg * vy);
      const d2 = dx * dx + dy * dy;
      if (d2 < sp[8]) {
        const m = 1 - Math.sqrt(d2) * sp[9];
        if (m > spineMask) spineMask = m;
      }
    }
    if (spineMask > 0) {
      h += spineMask * v4RidgedFbm2d(x * 0.01, y * 0.01, 4) * 0.56;
    }
  }
  return h;
}

function evalSkyBaseHeight(x: number, y: number): number {
  const edgeMarginX = x < V4_BASE_WIDTH - x ? x : V4_BASE_WIDTH - x;
  const edgeMarginY = y < V4_BASE_HEIGHT - y ? y : V4_BASE_HEIGHT - y;
  if (edgeMarginX < 32 || edgeMarginY < 26) {
    return -0.78;
  }

  const wx = x + (v4Fbm2d(x * 0.0044 + 17.3, y * 0.0044 + 5.7, 3) - 0.5) * 86;
  const wy = y + (v4Fbm2d(x * 0.0044 + 28.1, y * 0.0044 + 13.9, 3) - 0.5) * 76;

  let tectonic = evalMassSpecs(wx, wy, SKY_MASS_SPECS, -0.66, -0.42);

  // 太古战场死寂黑孔 & 天渊苍穹伤痕裂口
  if (wx > 895 && wx < 1031 && wy > 495 && wy < 601) {
    const holeD = Math.hypot((wx - 963) / 54, (wy - 548) / 42);
    if (holeD < 1.2) tectonic -= Math.pow(Math.max(0, 1 - holeD), 1.7) * 0.72;
  }
  if (wx > 318 && wx < 662 && wy > 882 && wy < 1062) {
    const scarD = v4SegDist(wx, wy, 355, 920, 625, 1025);
    if (scarD < 34) tectonic -= (1 - scarD / 34) * 0.42;
  }

  const minEdge = Math.min(edgeMarginX / 120, edgeMarginY / 100);
  if (minEdge < 1.0) {
    tectonic -= Math.pow(1 - Math.max(0, minEdge), 1.6) * 0.85;
  }

  if (tectonic < -0.56) {
    return tectonic;
  }

  const macro = (v4Fbm2d(x * 0.0056 + 41, y * 0.0056 + 19, 6) - 0.48) * 0.42;
  const micro = (v4Fbm2d(x * 0.022 + 7, y * 0.022 + 11, 4) - 0.5) * 0.12;
  let h = tectonic + macro + micro;
  if (h > 0.02) {
    h += v4RidgedFbm2d(x * 0.009 + 5, y * 0.009 + 9, 4) * 0.24;
  }
  return h;
}

function evalSubterraneanBaseHeight(x: number, y: number): number {
  const edgeMarginX = x < V4_BASE_WIDTH - x ? x : V4_BASE_WIDTH - x;
  const edgeMarginY = y < V4_BASE_HEIGHT - y ? y : V4_BASE_HEIGHT - y;
  if (edgeMarginX < 30 || edgeMarginY < 26) {
    return -0.78;
  }

  const wx = x + (v4Fbm2d(x * 0.0048 + 53.2, y * 0.0048 + 21.4, 3) - 0.5) * 78;
  const wy = y + (v4Fbm2d(x * 0.0048 + 71.8, y * 0.0048 + 37.6, 3) - 0.5) * 72;

  let tectonic = evalMassSpecs(wx, wy, SUB_MASS_SPECS, -0.66, -0.44);

  // 浅渊暗河沟槽与岩浆裂隙
  if (wx > 256 && wx < 1644 && wy > 290 && wy < 350) {
    const riverD = v4SegDist(wx, wy, 280, 325, 1620, 315);
    if (riverD < 22) tectonic -= (1 - riverD / 22) * 0.22;
  }
  if (wx > 1190 && wx < 1310 && wy > 952 && wy < 1278) {
    const gapD = Math.hypot((wx - 1250) / 52, (wy - 1115) / 145);
    if (gapD < 1.1) tectonic -= Math.pow(Math.max(0, 1 - gapD), 1.5) * 0.56;
  }

  const minEdge = Math.min(edgeMarginX / 115, edgeMarginY / 98);
  if (minEdge < 1.0) {
    tectonic -= Math.pow(1 - Math.max(0, minEdge), 1.6) * 0.85;
  }

  if (tectonic < -0.56) {
    return tectonic;
  }

  const macro = (v4Fbm2d(x * 0.0054 + 83, y * 0.0054 + 29, 6) - 0.48) * 0.44;
  const micro = (v4Fbm2d(x * 0.024 + 17, y * 0.024 + 31, 4) - 0.5) * 0.14;
  let h = tectonic + macro + micro;
  if (h > 0.02) {
    h += v4RidgedFbm2d(x * 0.011 + 12, y * 0.011 + 21, 4) * 0.34;
  }
  return h;
}

function evalUnderworldBaseHeight(x: number, y: number): number {
  const edgeMarginX = x < V4_BASE_WIDTH - x ? x : V4_BASE_WIDTH - x;
  const edgeMarginY = y < V4_BASE_HEIGHT - y ? y : V4_BASE_HEIGHT - y;
  if (edgeMarginX < 30 || edgeMarginY < 26) {
    return -0.78;
  }

  const wx = x + (v4Fbm2d(x * 0.0045 + 109.4, y * 0.0045 + 47.2, 3) - 0.5) * 92;
  const wy = y + (v4Fbm2d(x * 0.0045 + 131.7, y * 0.0045 + 63.8, 3) - 0.5) * 88;

  let tectonic = evalMassSpecs(wx, wy, UW_MASS_SPECS, -0.68, -0.44);

  // 万里忘川冥海主河槽（仅当落入忘川 AABB 时才计算段距）
  if (tectonic > -0.67 && wx > 270 && wx < 1058 && wy > 25 && wy < 1465) {
    let minStyx = 9999;
    for (let i = 0; i < UW_STYX_PTS.length - 1; i++) {
      const a = UW_STYX_PTS[i];
      const b = UW_STYX_PTS[i + 1];
      if (
        wx < Math.min(a[0], b[0]) - 118 ||
        wx > Math.max(a[0], b[0]) + 118 ||
        wy < Math.min(a[1], b[1]) - 118 ||
        wy > Math.max(a[1], b[1]) + 118
      ) {
        continue;
      }
      const d = v4SegDist(wx, wy, a[0], a[1], b[0], b[1]);
      if (d < minStyx) minStyx = d;
    }
    if (minStyx < 118) {
      const c = Math.max(0, 1 - minStyx / 118);
      tectonic -= c * c * 0.92;
    }
  }

  const minEdge = Math.min(edgeMarginX / 115, edgeMarginY / 98);
  if (minEdge < 1.0) {
    tectonic -= Math.pow(1 - Math.max(0, minEdge), 1.6) * 0.85;
  }

  if (tectonic < -0.56) {
    return tectonic;
  }

  const macro = (v4Fbm2d(x * 0.0052 + 149, y * 0.0052 + 73, 6) - 0.48) * 0.48;
  const micro = (v4Fbm2d(x * 0.023 + 39, y * 0.023 + 57, 4) - 0.5) * 0.14;
  let h = tectonic + macro + micro;
  if (h > 0.02) {
    h += v4RidgedFbm2d(x * 0.01 + 27, y * 0.01 + 43, 4) * 0.32;
  }
  return h;
}

/**
 * 连续分形高程场统一入口（3200 × 2400 世界坐标）。
 * 返回值 > 0 表示陆地/浮洲/岩层台地，< 0 表示大洋/冰海/星海/冥海。
 */
export function evalPlaneHeight(plane: CosmosPlane, wx: number, wy: number): number {
  const bx = wx / K;
  const by = wy / K;
  switch (plane) {
    case 'sky':
      return evalSkyBaseHeight(bx, by);
    case 'subterranean':
      return evalSubterraneanBaseHeight(bx, by);
    case 'underworld':
      return evalUnderworldBaseHeight(bx, by);
    case 'surface':
    default:
      return evalSurfaceBaseHeight(bx, by);
  }
}

function computeBBox(polygon: readonly Point2D[]): BoundingBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of polygon) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

function subdividePolygon(points: readonly Point2D[], iterations: number, amplitude: number, seed: number): Point2D[] {
  let cur: Point2D[] = points.map(([x, y]) => [x, y]);
  let amp = amplitude;
  for (let k = 0; k < iterations; k++) {
    const next: Point2D[] = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i];
      const b = cur[(i + 1) % cur.length];
      next.push(a);
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const offset = (coordHash(mx * 0.08, my * 0.08, seed + k * 13) - 0.5) * amp * Math.min(1.25, len / 180);
      next.push([Math.round((mx + (-dy / len) * offset) * 10) / 10, Math.round((my + (dx / len) * offset) * 10) / 10]);
    }
    cur = next;
    amp *= 0.52;
  }
  return cur;
}

function makePlate(
  id: string,
  name: string,
  domain: string,
  biome: LandPlateBiome,
  seed: number,
  basePoints: Point2D[],
  iterations?: number,
  amplitude?: number,
): WorldLandPlate {
  const iter = iterations ?? (basePoints.length > 6 ? 4 : 3);
  const amp = amplitude ?? (basePoints.length > 6 ? 38 : 14);
  const polygon = subdividePolygon(basePoints, iter, amp, seed);
  return {
    id,
    name,
    domain,
    biome,
    seed,
    basePoints,
    polygon,
    bbox: computeBBox(polygon),
  };
}

function makeScaledIslandPlate(
  id: string,
  name: string,
  domain: string,
  biome: LandPlateBiome,
  seed: number,
  bx: number,
  by: number,
  br: number,
): WorldLandPlate {
  const r = Math.max(14, br * 0.92);
  const pts: Point2D[] = [
    sc(bx - r, by - r * 0.42),
    sc(bx + r * 0.2, by - r * 0.78),
    sc(bx + r * 1.05, by - r * 0.15),
    sc(bx + r * 0.65, by + r * 0.72),
    sc(bx - r * 0.55, by + r * 0.68),
  ];
  return makePlate(id, name, domain, biome, seed, pts, 2, 10);
}

interface RidgeChainSpec {
  pts: ReadonlyArray<Point2D>;
  count: number;
  size: number;
  snow?: boolean;
  fire?: boolean;
  crystal?: boolean;
  spread?: number;
  minH?: number;
}

function generateAtlasRidgePeaks(plane: CosmosPlane, chains: readonly RidgeChainSpec[], seedOffset = 0): AtlasRidgePeak[] {
  const peaks: AtlasRidgePeak[] = [];
  chains.forEach((ch, ci) => {
    const totalSegs = ch.pts.length - 1;
    if (totalSegs <= 0) return;
    for (let i = 0; i < ch.count; i++) {
      const u = i / Math.max(1, ch.count - 1);
      const segF = Math.min(totalSegs - 0.0001, u * totalSegs);
      const si = Math.floor(segF);
      const st = segF - si;
      const a = ch.pts[si];
      const b = ch.pts[si + 1];
      const spread = (ch.spread ?? 30) * K;
      const px = Math.round(a[0] * K + (b[0] - a[0]) * K * st + (v4Hash2(ci, i, 11 + seedOffset) - 0.5) * spread);
      const py = Math.round(a[1] * K + (b[1] - a[1]) * K * st + (v4Hash2(i, ci, 23 + seedOffset) - 0.5) * spread * 0.72);
      if (px < 50 || px >= WORLD_WIDTH - 50 || py < 60 || py >= WORLD_HEIGHT - 50) continue;
      if (evalPlaneHeight(plane, px, py) < (ch.minH ?? 0.03)) continue;

      const bell = Math.sin(u * Math.PI) * 0.52 + 0.58;
      const s = ch.size * bell * (0.68 + v4Hash2(i, ci, 37 + seedOffset) * 0.56);
      peaks.push({
        x: px,
        y: py,
        w: Math.round((13.5 + v4Hash2(i, ci, 41 + seedOffset) * 7.5) * s * K * 10) / 10,
        h: Math.round((11 + v4Hash2(ci, i, 53 + seedOffset) * 9) * s * K * 10) / 10,
        skew: Math.round((v4Hash2(i, ci, 61 + seedOffset) - 0.46) * 0.34 * 1000) / 1000,
        ...(ch.snow ? { snow: true } : {}),
        ...(ch.fire ? { fire: true } : {}),
        ...(ch.crystal ? { crystal: true } : {}),
        seed: seedOffset * 1000 + ci * 100 + i,
      });
    }
  });
  return peaks.sort((a, b) => a.y - b.y);
}

function toLegacyMountainPeaks(ridgePeaks: readonly AtlasRidgePeak[], defaultVariant: MountainPeak['variant'] = 'default'): MountainPeak[] {
  return ridgePeaks.map(pk => ({
    x: pk.x,
    y: pk.y,
    scale: Math.round((pk.h / (22 * K)) * 100) / 100,
    variant: pk.snow ? 'snow' : pk.fire ? 'fire' : pk.crystal ? 'crystal' : defaultVariant,
  }));
}

export function pointInPolygon(x: number, y: number, polygon: readonly Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-7) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function inferMapGlyphId(name: string, category = '', desc = ''): MapGlyphId {
  const text = `${name} ${category} ${desc}`;
  if (/归墟|涡流|海眼|漩涡|黑孔|裂隙/.test(text)) return 'vortex';
  if (/建木|神木|枯冢|古树|林海|花谷|遗誓林|雨林/.test(text)) return 'giant_tree';
  if (/万剑|剑冢|残剑|断刃|碎金渊/.test(text)) return 'sword_tomb';
  if (/炎渊|火山|铸日|熔岩|火狱|赤焰|白焰|青焰|黑焰|火核|汤谷/.test(text)) return 'volcano_forge';
  if (/水晶|龙阙|珊瑚|云泽国|冰窟|钟乳|晶窟/.test(text)) return 'crystal_palace';
  if (/寒泉|灵泉|轮回井|灵池|神泉|水井|流素/.test(text)) return 'spirit_well';
  if (/星枢|阵枢|官阵|暗桩|传送阵/.test(text)) return 'transit_array';
  if (/界碑|禁碑|石门|裂口|虚瀑|缝隙|拱门/.test(text)) return 'portal_stele';
  if (/药庐|药宫|草堂|花原|茅舍/.test(text)) return 'herb_hut';
  if (/藏剑阁|藏经|蜃楼|书院|典籍/.test(text)) return 'scripture_pavilion';
  if (/洞府|内室|静室|石室|地宫|皇陵|虫巢|异族窟/.test(text)) return 'cave_abode';
  if (/仙宫|剑庐|离火宫|垂曜宫|龙吟阁|朝露阁|牵丝阁|赤霄阁|惊秋剑宗|烬天教|沉沙古庭|劫灰神祠|山门|宗/.test(text) || category === '宗门')
    return 'sect_gate';
  if (/绿洲|死漠|戈壁|沙/.test(text)) return 'oasis';
  if (/关|驿|刀城|雪线|灯塔|哨/.test(text)) return 'pass_fort';
  if (/古径|栈道|碑林|水巷|仙轨|古道/.test(text)) return 'plank_road';
  if (/峰|岭|崖|巅|观月|望乡|演武|登仙台|天庭|战场|星墟/.test(text)) return 'peak_stage';
  if (/渡|港|码头|寒玉京|半仙巷|船坞/.test(text)) return 'dock';
  if (/舟|漕渠|画舫|天河|幽帆|风月楼/.test(text)) return 'boat';
  if (/酒|茶|客栈|夜市/.test(text)) return 'tavern';
  if (/桥|断桥|奈何/.test(text)) return 'bridge';
  if (/水门|望北津|裂谷|天堑/.test(text)) return 'watergate';
  if (/黑市|诡市|海市|森罗坊|瓦市|当铺|坊市/.test(text)) return 'market';
  if (/帝阙|皇城|百坊|春明京|王城|白城|残城|仙城|城镇/.test(text) || category === '城镇') return 'palace';
  if (/台|阁|塔|楼|衙|府|水榭/.test(text)) return 'tower';
  return 'peak_stage';
}

// ============================================================================
// 第二重 · 山海表界（surface · 3200 × 2400 四海环抱五域皇舆方幅）
// ============================================================================

const SURFACE_PLATES: WorldLandPlate[] = [
  // 1. 神州·浮黎本陆（居中独尊，紧贴 V4 高程场陆块）
  makePlate('shenzhou', '神州·浮黎本陆', '神州', 'central', 3, [
    sc(720, 565),
    sc(885, 535),
    sc(1075, 550),
    sc(1205, 565),
    sc(1185, 650),
    sc(1210, 745),
    sc(1155, 855),
    sc(1045, 910),
    sc(895, 925),
    sc(765, 905),
    sc(695, 790),
    sc(682, 668),
  ]),
  // 2. 西庚·瀚海西洲 + 赤金走廊窄峡
  makePlate('xigeng', '西庚·瀚海西洲', '西庚', 'west', 9, [
    sc(310, 465),
    sc(468, 495),
    sc(555, 595),
    sc(585, 675),
    sc(688, 682),
    sc(692, 725),
    sc(575, 745),
    sc(535, 845),
    sc(415, 882),
    sc(292, 825),
    sc(258, 665),
    sc(268, 545),
  ]),
  makeScaledIslandPlate('deadstar_isle', '死星盐陨铁碎陆', '潮音海', 'west', 91, 150, 694, 24),
  // 3. 南炎·赤霞高原 + 西南百蛮火山雨林大半岛 + 东南流霞半岛
  makePlate('nanyan_main', '南炎·赤霞高原', '南炎', 'south', 15, [
    sc(755, 925),
    sc(915, 955),
    sc(995, 1045),
    sc(975, 1145),
    sc(915, 1185),
    sc(835, 1135),
    sc(778, 1182),
    sc(695, 1168),
    sc(648, 1085),
    sc(695, 1005),
  ]),
  // 南炎千岛琉璃湾（11 座内环暖洋翡翠岛群）
  makeScaledIslandPlate('ny_i1', '千岛琉璃湾·赤螺岛', '南炎', 'south', 201, 996, 1125, 26),
  makeScaledIslandPlate('ny_i2', '千岛琉璃湾·流霞主岛', '南炎', 'south', 202, 1046, 1142, 32),
  makeScaledIslandPlate('ny_i3', '千岛琉璃湾·暖泉屿', '南炎', 'south', 203, 968, 1178, 20),
  makeScaledIslandPlate('ny_i4', '千岛琉璃湾·珊瑚礁洲', '南炎', 'south', 204, 1018, 1188, 24),
  makeScaledIslandPlate('ny_i5', '千岛琉璃湾·铸日崖主岛', '南炎', 'south', 205, 1096, 1156, 30),
  makeScaledIslandPlate('ny_i6', '千岛琉璃湾·碧涛岛', '南炎', 'south', 206, 1072, 1108, 18),
  makeScaledIslandPlate('ny_i7', '千岛琉璃湾·翠螺礁', '南炎', 'south', 207, 1138, 1134, 20),
  makeScaledIslandPlate('ny_i8', '千岛琉璃湾·白沙洲', '南炎', 'south', 208, 1058, 1198, 19),
  makeScaledIslandPlate('ny_i9', '千岛琉璃湾·赤髓屿', '南炎', 'south', 209, 1118, 1196, 22),
  makeScaledIslandPlate('ny_i10', '千岛琉璃湾·云帆岛', '南炎', 'south', 210, 924, 1204, 17),
  makeScaledIslandPlate('ny_i11', '千岛琉璃湾·琉璃外礁', '南炎', 'south', 219, 1156, 1174, 18),
  // 南炎外弧沸海活火山岛链（8 座冒烟活火山岛，总计 19 座 ny_* 岛屿板块）
  makeScaledIslandPlate('ny_v1', '外弧火山链·赤炉岛', '南炎', 'volcano', 211, 1188, 1206, 26),
  makeScaledIslandPlate('ny_v2', '外弧火山链·烬天主峰岛', '南炎', 'volcano', 212, 1238, 1222, 32),
  makeScaledIslandPlate('ny_v3', '外弧火山链·硫烟礁', '南炎', 'volcano', 213, 1206, 1248, 18),
  makeScaledIslandPlate('ny_v4', '外弧火山链·熔骨屿', '南炎', 'volcano', 214, 1288, 1236, 28),
  makeScaledIslandPlate('ny_v5', '外弧火山链·劫灰神祠岛', '南炎', 'volcano', 215, 1336, 1242, 26),
  makeScaledIslandPlate('ny_v6', '外弧火山链·黑曜礁', '南炎', 'volcano', 216, 1264, 1262, 17),
  makeScaledIslandPlate('ny_v7', '外弧火山链·炎口东屿', '南炎', 'volcano', 217, 1374, 1248, 19),
  makeScaledIslandPlate('ny_v8', '外弧火山链·地火末礁', '南炎', 'volcano', 218, 1346, 1270, 16),

  // 4. 东苍·云梦浮洲 + 苍茫古径礁链 + 龙眠海云泽水晶礁 + 雷暴海孤崖 + 蓬莱幻海雾岛
  makePlate('dongcang', '东苍·云梦浮洲', '东苍', 'east', 31, [
    sc(1385, 612),
    sc(1538, 635),
    sc(1618, 745),
    sc(1605, 868),
    sc(1548, 955),
    sc(1445, 952),
    sc(1375, 845),
    sc(1365, 712),
  ]),
  makeScaledIslandPlate('cg_r1', '苍茫古径·断桥礁', '苍茫古径', 'east', 33, 1238, 708, 18),
  makeScaledIslandPlate('cg_r2', '苍茫古径·沧浪礁', '苍茫古径', 'east', 34, 1285, 715, 16),
  makeScaledIslandPlate('cg_r3', '苍茫古径·青藤礁', '苍茫古径', 'east', 35, 1326, 723, 15),
  makeScaledIslandPlate('yunze_isle', '龙眠海·云泽国水晶群礁', '龙眠海', 'east', 38, 1715, 790, 24),
  makeScaledIslandPlate('leibao_isle', '雷暴海·浮空雷磁孤崖', '雷暴海', 'east', 39, 1252, 949, 20),
  makeScaledIslandPlate('pl_i1', '蓬莱幻海·蜃雾浮岛', '蓬莱幻海', 'east', 36, 1484, 1100, 26),
  makeScaledIslandPlate('pl_i2', '蓬莱幻海·碧霄雾屿', '蓬莱幻海', 'east', 37, 1542, 1131, 20),

  // 5. 北冥·凛冬双陆（被宽阔北冥冰海严格分离，与永夜海域归墟完全独立）
  makePlate('beiming_south', '北冥南岸·雪线暖湾半岛', '北冥', 'north', 41, [
    sc(882, 545),
    sc(912, 475),
    sc(1008, 435),
    sc(1108, 428),
    sc(1105, 488),
    sc(1015, 522),
    sc(942, 558),
  ]),
  makeScaledIslandPlate('hanyu_isle', '北冥·玄冰岛', '北冥', 'north', 42, 1158, 444, 24),
  makeScaledIslandPlate('shanhu_isle', '北冥·珊瑚海市礁洲', '北冥冰海', 'north', 43, 1046, 406, 17),
  makePlate('beiming_north', '北冥北岸·永夜冰封古陆', '北冥', 'ice', 45, [
    sc(712, 265),
    sc(845, 208),
    sc(995, 188),
    sc(1165, 212),
    sc(1285, 285),
    sc(1255, 342),
    sc(1115, 336),
    sc(945, 332),
    sc(742, 342),
  ]),
];

const SURFACE_RIDGE_PEAKS: AtlasRidgePeak[] = generateAtlasRidgePeaks('surface', [
  // 北冥永夜古陆：双层雄浑冰川雪山脉 + 雪线暖湾冻原山脊
  { pts: [[765, 226], [915, 214], [1065, 222], [1205, 244]], count: 36, size: 1.15, snow: true },
  { pts: [[755, 295], [815, 315]], count: 12, size: 0.96, snow: true },
  { pts: [[1025, 268], [1155, 278], [1245, 305]], count: 18, size: 0.98, snow: true },
  { pts: [[915, 518], [995, 478], [1072, 448]], count: 18, size: 0.92, snow: true },
  // 西庚：天脊雪岭弧形巨脉 + 腹地断岭 + 赤金走廊夹峙崖
  { pts: [[315, 485], [298, 595], [312, 705], [358, 805], [425, 845]], count: 40, size: 1.22, snow: true },
  { pts: [[415, 555], [455, 625], [478, 685]], count: 16, size: 0.9 },
  { pts: [[565, 676], [635, 685], [695, 688]], count: 14, size: 0.76 },
  // 神州：西北昆仑冰脊 -> 朔北抱雪峰 -> 太岳鸣玉群山 -> 西南十万巫山
  { pts: [[725, 618], [815, 576], [925, 568], [1035, 582], [1115, 608]], count: 40, size: 1.16, snow: true },
  { pts: [[845, 628], [945, 636], [1035, 652]], count: 18, size: 0.86 },
  { pts: [[738, 875], [805, 918], [885, 946], [942, 958]], count: 30, size: 1.12 },
  // 南炎：百蛮火山雨林脊 + 赤霞汤谷火脉 + 千岛与外弧活火山群峰
  { pts: [[688, 1065], [718, 1118], [756, 1166]], count: 18, size: 1.02, fire: true },
  { pts: [[815, 1005], [898, 1025], [936, 1085], [938, 1148]], count: 24, size: 0.98, fire: true },
  {
    pts: [[1046, 1142], [1096, 1156], [1188, 1206], [1238, 1222], [1288, 1236], [1336, 1242], [1374, 1248]],
    count: 24,
    size: 0.88,
    fire: true,
    spread: 14,
    minH: -0.04,
  },
  // 东苍：建木灵山脉与南岬山岭
  { pts: [[1415, 638], [1468, 718], [1518, 805], [1535, 888]], count: 30, size: 1.08 },
  { pts: [[1485, 675], [1548, 735], [1578, 795]], count: 16, size: 0.88 },
]);

const SURFACE_PEAKS: MountainPeak[] = toLegacyMountainPeaks(SURFACE_RIDGE_PEAKS);

const SURFACE_FORESTS: AtlasForestSpot[] = [
  { x: Math.round(895 * K), y: Math.round(665 * K), count: 28, spread: Math.round(74 * K) },
  { x: Math.round(1035 * K), y: Math.round(685 * K), count: 24, spread: Math.round(64 * K) },
  { x: Math.round(885 * K), y: Math.round(795 * K), count: 26, spread: Math.round(68 * K) },
  { x: Math.round(725 * K), y: Math.round(1118 * K), count: 44, spread: Math.round(84 * K), jungle: true },
  { x: Math.round(815 * K), y: Math.round(1075 * K), count: 30, spread: Math.round(66 * K), jungle: true },
  { x: Math.round(1485 * K), y: Math.round(785 * K), count: 44, spread: Math.round(92 * K), jungle: true },
  { x: Math.round(1545 * K), y: Math.round(715 * K), count: 30, spread: Math.round(68 * K) },
  { x: Math.round(415 * K), y: Math.round(645 * K), count: 18, spread: Math.round(48 * K) },
];

const SURFACE_DOMAIN_BORDERS: AtlasDomainBorder[] = [
  {
    id: 'border_shenzhou',
    tone: 'jade',
    points: [sc(765, 608), sc(1095, 616), sc(1125, 785), sc(1045, 868), sc(825, 858), sc(755, 725)],
  },
  {
    id: 'border_xigeng',
    tone: 'gold',
    points: [sc(315, 525), sc(512, 565), sc(538, 765), sc(445, 838), sc(308, 785)],
  },
  {
    id: 'border_beiming',
    tone: 'jade',
    points: [sc(755, 222), sc(1225, 232), sc(1248, 328), sc(745, 325)],
  },
  {
    id: 'border_nanyan',
    tone: 'rose',
    points: [sc(695, 998), sc(955, 1005), sc(968, 1168), sc(682, 1162)],
  },
  {
    id: 'border_volcano_arc',
    tone: 'crimson',
    points: [sc(1175, 1185), sc(1385, 1218), sc(1392, 1268), sc(1168, 1248)],
  },
  {
    id: 'border_dongcang',
    tone: 'jade',
    points: [sc(1408, 655), sc(1588, 688), sc(1595, 895), sc(1425, 885)],
  },
];

const SURFACE_COMPASS_SPOTS: AtlasCompassSpot[] = [
  { x: Math.round(335 * K), y: Math.round(1135 * K), r: Math.round(56 * K) },
  { x: Math.round(1695 * K), y: Math.round(255 * K), r: Math.round(38 * K) },
];

const SURFACE_WAVE_SPOTS: Point2D[] = [
  sc(145, 345),
  sc(215, 425),
  sc(125, 885),
  sc(265, 1065),
  sc(475, 1245),
  sc(785, 1315),
  sc(1145, 1335),
  sc(1565, 1295),
  sc(1765, 1045),
  sc(1785, 595),
  sc(1665, 315),
  sc(1425, 145),
  sc(545, 125),
  sc(345, 195),
  sc(860, 1345),
  sc(1795, 865),
];

const SURFACE_RIVERS: WorldRiver[] = [
  // 北冥永夜古陆：2 条冰川融水冰河向南注入北冥冰海
  {
    id: 'bm_glacier_w',
    name: '永夜古陆·西冰川融河',
    startWidth: 1.3,
    endWidth: 4.6,
    style: 'normal',
    waypoints: [sc(912, 238), sc(932, 278), sc(924, 316), sc(938, 348)],
  },
  {
    id: 'bm_glacier_e',
    name: '永夜古陆·东冰川融河',
    startWidth: 1.2,
    endWidth: 4.0,
    style: 'normal',
    waypoints: [sc(1096, 245), sc(1078, 282), sc(1085, 322)],
  },
  // 神州母河 · 九曲天河主干 + 西南载命沉水支脉 + 南北干支流
  {
    id: 'tianhe_main',
    name: '九曲天河主干',
    startWidth: 1.8,
    endWidth: 8.2,
    style: 'normal',
    waypoints: [
      sc(755, 625),
      sc(812, 668),
      sc(865, 662),
      sc(928, 706),
      sc(998, 704),
      sc(1068, 738),
      sc(1142, 728),
    ],
  },
  {
    id: 'tianhe_sink',
    name: '九曲天河·西南载命沉水支脉',
    startWidth: 2.0,
    endWidth: 5.4,
    style: 'underworld',
    waypoints: [sc(845, 695), sc(818, 775), sc(792, 845), sc(782, 918)],
  },
  {
    id: 'sz_n1',
    name: '北塞灵河',
    startWidth: 1.3,
    endWidth: 3.6,
    style: 'normal',
    waypoints: [sc(862, 598), sc(864, 632), sc(865, 662)],
  },
  {
    id: 'sz_n2',
    name: '太岳清溪',
    startWidth: 1.3,
    endWidth: 4.0,
    style: 'normal',
    waypoints: [sc(976, 612), sc(984, 658), sc(998, 704)],
  },
  {
    id: 'sz_s1',
    name: '江南水网主脉',
    startWidth: 1.5,
    endWidth: 6.4,
    style: 'normal',
    waypoints: [sc(835, 805), sc(905, 818), sc(978, 836), sc(1055, 832), sc(1112, 868)],
  },
  // 西庚雪岭融水绿洲河系
  {
    id: 'xg_r1',
    name: '雪岭融水河',
    startWidth: 1.4,
    endWidth: 4.6,
    style: 'normal',
    waypoints: [sc(348, 585), sc(405, 635), sc(448, 695), sc(468, 768)],
  },
  {
    id: 'xg_r2',
    name: '白虎溪',
    startWidth: 1.0,
    endWidth: 2.8,
    style: 'normal',
    waypoints: [sc(438, 585), sc(428, 616), sc(405, 635)],
  },
  // 南炎：汤谷灵泉发源的 3 条入海树状河系（赤水江 + 朱雀炎溪 + 百蛮雨林河）
  {
    id: 'ny_r1',
    name: '南炎·赤水江',
    startWidth: 1.6,
    endWidth: 5.6,
    style: 'normal',
    waypoints: [sc(862, 1048), sc(892, 1085), sc(935, 1108), sc(968, 1126)],
  },
  {
    id: 'ny_r2',
    name: '南炎·朱雀炎溪',
    startWidth: 1.3,
    endWidth: 4.4,
    style: 'normal',
    waypoints: [sc(846, 1052), sc(805, 1088), sc(786, 1134)],
  },
  {
    id: 'ny_r3',
    name: '百蛮雨林火溪',
    startWidth: 1.2,
    endWidth: 3.8,
    style: 'normal',
    waypoints: [sc(716, 1082), sc(738, 1124), sc(752, 1164)],
  },
  // 东苍建木双溪
  {
    id: 'dc_r1',
    name: '建木西脉',
    startWidth: 1.4,
    endWidth: 5.0,
    style: 'normal',
    waypoints: [sc(1478, 735), sc(1435, 768), sc(1388, 764)],
  },
  {
    id: 'dc_r2',
    name: '花谷青溪',
    startWidth: 1.4,
    endWidth: 5.4,
    style: 'normal',
    waypoints: [sc(1495, 755), sc(1535, 818), sc(1578, 868)],
  },
];

const SURFACE_FEATURES: WorldSpecialFeature[] = [
  { id: 'guixu_vortex', kind: 'vortex', x: 1658, y: 152, radius: 120, label: '归墟无底海眼' },
  {
    id: 'eternal_night_tracks',
    kind: 'water_tracks',
    x: 1658,
    y: 252,
    points: [sc(930, 198), sc(995, 152), [1658, 152], sc(1060, 198)],
    label: '永夜海底百道水蓝仙轨',
  },
  { id: 'beiming_floes', kind: 'floes', x: Math.round(985 * K), y: Math.round(384 * K), radius: 340, label: '北冥冰海万载浮冰' },
  {
    id: 'suijinyuan_rift',
    kind: 'rift',
    x: 335,
    y: 1143,
    points: [
      [322, 1054],
      [335, 1143],
      [320, 1236],
    ],
    label: '碎金渊万丈剑峡',
  },
  { id: 'thunder_sea_storm', kind: 'storm', x: Math.round(1252 * K), y: Math.round(940 * K), radius: 180, label: '雷暴海紫电沸海' },
  { id: 'shenmu_miasma', kind: 'miasma', x: Math.round(1438 * K), y: Math.round(668 * K), radius: 84, label: '神木枯冢灰瘴洼地' },
  { id: 'shiling_miasma', kind: 'miasma', x: Math.round(506 * K), y: Math.round(796 * K), radius: 105, label: '蚀灵死漠焚风区' },
];

const SURFACE_INSCRIPTIONS: RegionInscription[] = [
  // 五域大陆主铭文
  { id: 'ins_beiming_n', text: '北 冥 · 永 夜 冰 封 古 陆', sub: '北冥朔北岸', x: Math.round(995 * K), y: Math.round(288 * K), size: 22, kind: 'continent', domain: '北冥' },
  { id: 'ins_beiming_s', text: '北 冥 半 岛', sub: '雪线暖湾', x: Math.round(985 * K), y: Math.round(482 * K), size: 16, kind: 'subregion', minZoom: 1.2, domain: '北冥' },
  { id: 'ins_xigeng', text: '西  庚  瀚  海', sub: '瀚海西洲', x: Math.round(416 * K), y: Math.round(695 * K), size: 30, kind: 'continent', domain: '西庚' },
  { id: 'ins_shenzhou', text: '神   州   中   土', sub: '浮黎本陆', x: Math.round(945 * K), y: Math.round(772 * K), size: 34, kind: 'continent', domain: '神州' },
  { id: 'ins_nanyan', text: '南  炎  赤  霞', sub: '赤霞高原', x: Math.round(835 * K), y: Math.round(1076 * K), size: 24, kind: 'continent', domain: '南炎' },
  { id: 'ins_dongcang', text: '东  苍  浮  洲', sub: '云梦浮洲', x: Math.round(1502 * K), y: Math.round(796 * K), size: 28, kind: 'continent', domain: '东苍' },
  // 四海环抱大洋与内海书法大字
  { id: 'ins_sea_yn', text: '北 海 · 永 夜 海 域', x: Math.round(695 * K), y: Math.round(112 * K), size: 20, kind: 'outer', domain: '永夜海域' },
  { id: 'ins_sea_bm', text: '北  冥  冰  海', x: Math.round(945 * K), y: Math.round(385 * K), size: 17, kind: 'sea', domain: '北冥冰海' },
  { id: 'ins_sea_cy', text: '西 海 · 潮 音 海', x: Math.round(175 * K), y: Math.round(555 * K), size: 21, kind: 'outer', domain: '潮音海' },
  { id: 'ins_outer_w', text: '天 泣 洋 · 海 图 断 绝', x: Math.round(148 * K), y: Math.round(935 * K), size: 16, kind: 'outer', domain: '天泣洋' },
  { id: 'ins_sea_lm', text: '东 海 · 龙 眠 海', x: Math.round(1755 * K), y: Math.round(655 * K), size: 21, kind: 'outer', domain: '龙眠海' },
  { id: 'ins_outer_e', text: '无 尽 洋 · 琉 璃 迷 海', x: Math.round(1765 * K), y: Math.round(435 * K), size: 16, kind: 'outer', domain: '无尽洋' },
  { id: 'ins_outer_s', text: '南 海 · 茫 茫 赤 洋', x: Math.round(635 * K), y: Math.round(1325 * K), size: 22, kind: 'outer', domain: '四海' },
  { id: 'ins_sub_qd', text: '千 岛 琉 璃 湾', x: Math.round(1035 * K), y: Math.round(1086 * K), size: 17, kind: 'sea', domain: '南炎' },
  { id: 'ins_sea_lb', text: '雷  暴  海', x: Math.round(1245 * K), y: Math.round(892 * K), size: 18, kind: 'sea', domain: '雷暴海' },
  { id: 'ins_sea_pl', text: '蓬 莱 幻 海', x: Math.round(1465 * K), y: Math.round(1045 * K), size: 17, kind: 'sea', domain: '蓬莱幻海' },
  // 走廊海峡与大洲子域（中近视距优雅渐显）
  { id: 'ins_cor_cj', text: '赤金走廊', x: Math.round(628 * K), y: Math.round(702 * K), size: 14, kind: 'corridor', minZoom: 1.15, domain: '赤金走廊' },
  { id: 'ins_cor_cm', text: '苍茫古径', x: Math.round(1284 * K), y: Math.round(692 * K), size: 14, kind: 'corridor', minZoom: 1.15, domain: '苍茫古径' },
  { id: 'ins_cor_xx', text: '雪 线', x: Math.round(926 * K), y: Math.round(528 * K), size: 14, kind: 'corridor', minZoom: 1.15, domain: '雪线' },
  { id: 'ins_cor_lm', text: '龙眠海峡', x: Math.round(1642 * K), y: Math.round(792 * K), size: 14, kind: 'corridor', minZoom: 1.25, domain: '龙眠海峡' },
  { id: 'ins_haz_sm', text: '蚀灵死漠', x: Math.round(506 * K), y: Math.round(796 * K), size: 15, kind: 'hazard', minZoom: 1.35, domain: '西庚' },
  { id: 'ins_sub_kl', text: '昆仑冰脊', x: Math.round(780 * K), y: Math.round(605 * K), size: 14, kind: 'subregion', minZoom: 1.45, domain: '神州' },
  { id: 'ins_sub_ty', text: '太岳群山', x: Math.round(1025 * K), y: Math.round(612 * K), size: 14, kind: 'subregion', minZoom: 1.45, domain: '神州' },
  { id: 'ins_sub_gz', text: '关中河谷', x: Math.round(855 * K), y: Math.round(688 * K), size: 14, kind: 'subregion', minZoom: 1.55, domain: '神州' },
  { id: 'ins_sub_zy', text: '中原天河平原', x: Math.round(985 * K), y: Math.round(742 * K), size: 14, kind: 'subregion', minZoom: 1.55, domain: '神州' },
  { id: 'ins_sub_jn', text: '江南泽国', x: Math.round(1035 * K), y: Math.round(845 * K), size: 14, kind: 'subregion', minZoom: 1.55, domain: '神州' },
  { id: 'ins_sub_ws', text: '十万巫山', x: Math.round(818 * K), y: Math.round(932 * K), size: 14, kind: 'subregion', minZoom: 1.45, domain: '神州' },
  { id: 'ins_sub_bm_rain', text: '百蛮火山雨林', x: Math.round(715 * K), y: Math.round(1118 * K), size: 14, kind: 'subregion', minZoom: 1.35, domain: '南炎' },
  { id: 'ins_sub_tj', text: '天脊雪岭', x: Math.round(325 * K), y: Math.round(645 * K), size: 14, kind: 'subregion', minZoom: 1.45, domain: '西庚' },
];

const SURFACE_POIS: WorldPoi[] = [
  // ---- LOD 1：独立大禁地与跨界裂口（7处） ----
  {
    id: 'guixu',
    name: '归墟',
    shortName: '归墟',
    plane: 'surface',
    domain: '归墟',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'vortex',
    seal: '禁',
    tone: 'crimson',
    x: 1658,
    y: 152,
    danger: 99,
    desc: '越过北冥永夜古陆最北崩断冰崖、位于永夜海域尽头的深海无底海眼；八荒浊水与黄泉跨界冥脉终汇于此，内渊甘渊骊宫为先天水灵许听雨道场。',
    companionNames: ['许听雨'],
    resources: ['先天甘渊露', '太素泉珠', '混沌母气'],
    aliases: ['归墟·万水终焉', '归墟海眼'],
  },
  {
    id: 'suijinyuan',
    name: '碎金渊·万剑冢',
    shortName: '碎金渊',
    plane: 'surface',
    domain: '碎金渊',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'sword_tomb',
    seal: '禁',
    tone: 'crimson',
    x: 335,
    y: 1143,
    danger: 88,
    desc: '西洋潮音海最西端被太古冲天剑气劈开的万丈海底绝峡，群剑矗立孕疯魔剑灵；入峡前须弃一柄佩剑投渊求鸣。',
    resources: ['碎金晶髓', '古剑道铭', '先天金种'],
    aliases: ['碎金渊', '万剑冢'],
  },
  {
    id: 'shenmu_kuzhong',
    name: '神木枯冢',
    shortName: '神木枯冢',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'giant_tree',
    seal: '禁',
    tone: 'crimson',
    x: Math.round(1438 * K),
    y: Math.round(668 * K),
    danger: 88,
    desc: '东苍太古建木西北背阴塌陷深洼，与阳面晴岚花谷仅隔封山禁碑；淤积建木衰败死气，踏入者寿元十倍流逝、伤口生花木化。',
    resources: ['枯荣道果', '岁月沉木'],
    aliases: ['万古枯荣渊', '神木枯冢·葬仙藤狱'],
  },
  {
    id: 'yanyuan_rift',
    name: '无尽炎渊裂口',
    shortName: '炎渊裂口',
    plane: 'surface',
    domain: '无尽炎渊',
    lod: 1,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'volcano_forge',
    seal: '渊',
    tone: 'crimson',
    x: Math.round(1386 * K),
    y: Math.round(1252 * K),
    danger: 92,
    desc: '南炎东南外弧活火山链海底地壳裂口，直潜数万丈可入九渊地脉最深处的五重概念焚蚀火狱【无尽炎渊】。',
    targetPlane: 'subterranean',
    resources: ['地心火精', '赤曜火晶'],
  },
  {
    id: 'wushan_waterfall',
    name: '巫山天堑虚瀑',
    shortName: '巫山虚瀑',
    plane: 'surface',
    domain: '神州',
    lod: 1,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'portal_stele',
    seal: '冥',
    tone: 'violet',
    x: Math.round(782 * K),
    y: Math.round(918 * K),
    danger: 78,
    desc: '九曲天河第八九曲交汇口一水判阴阳，三成载命沉水冲出断崖半空没入虚空裂隙，化作忘川冥海注往【九泉幽界·黄泉古迹】。',
    targetPlane: 'underworld',
    aliases: ['九曲尾闾虚瀑', '入幽界口'],
  },
  {
    id: 'zhuixing_jiaoyuan',
    name: '坠星焦原',
    shortName: '坠星焦原',
    plane: 'surface',
    domain: '西庚',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'portal_stele',
    seal: '霄',
    tone: 'gold',
    x: Math.round(332 * K),
    y: Math.round(506 * K),
    danger: 84,
    desc: '西庚西北天脊雪岭山脚，正上方斜悬下霄三万里苍穹伤痕【天渊】；每逢天渊大潮，群星轰坠砸出焦原与空间裂隙。',
    targetPlane: 'sky',
    resources: ['星陨玄铁', '渊气碎晶'],
    aliases: ['天渊投影·坠星焦原'],
  },
  {
    id: 'daoxuan_tianxu',
    name: '倒悬天墟裂隙',
    shortName: '倒悬天墟',
    plane: 'surface',
    domain: '倒悬天墟',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'vortex',
    seal: '墟',
    tone: 'violet',
    x: Math.round(1586 * K),
    y: Math.round(1168 * K),
    danger: 86,
    desc: '蓬莱幻海外缘偶现之五行逆反绝域入口，水火倒转、昼夜颠倒，唯逢大潮蜃雾散开方露一隙。',
    aliases: ['倒悬天墟', '倒悬天墟·五行逆反界'],
  },

  // ---- LOD 2：圣境仙都与世界书 30 大宗门表界驻地（32处） ----
  // 神州 (10)
  {
    id: 'liusu_lingjing',
    name: '流素灵境',
    shortName: '流素灵境',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'spirit_well',
    seal: '源',
    tone: 'jade',
    x: Math.round(748 * K),
    y: Math.round(624 * K),
    danger: 20,
    desc: '悬于神州西北昆仑云巅的万水天门，方圆十里禁空；太素神泉承归墟逆涌先天真水，乃九曲天河发源圣地。',
    companionNames: ['许听雨'],
    resources: ['太素神泉', '先天真水'],
  },
  {
    id: 'changming_xiangong',
    name: '长明仙宫',
    shortName: '长明仙宫',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '宗',
    tone: 'gold',
    x: Math.round(816 * K),
    y: Math.round(594 * K),
    danger: 15,
    desc: '神州西北昆仑云巅正道渡劫巨擘，执掌太古道藏、九野通衢阵枢公证与诸洲盟约。',
    factionNames: ['长明仙宫'],
    resources: ['太古道藏', '星枢公证符'],
  },
  {
    id: 'baoxue_wangji',
    name: '抱雪峰·忘机剑庐',
    shortName: '忘机剑庐',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '剑',
    tone: 'jade',
    x: Math.round(908 * K),
    y: Math.round(586 * K),
    danger: 15,
    desc: '神州朔北抱雪峰绝巅，弃万法专修极道之剑的隐世剑宗，渡劫中期剑仙白清弦坐镇清修。',
    factionNames: ['忘机剑庐'],
    companionNames: ['白清弦'],
    resources: ['剑道真意', '冰髓寒玉'],
    aliases: ['抱雪峰', '忘机剑庐', '白清弦洞府', '洞府内室', '洞府外院', '观月台', '演武场', '藏剑阁'],
  },
  {
    id: 'taiyue_mingyu',
    name: '太岳·鸣玉山',
    shortName: '鸣玉山',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'peak_stage',
    seal: '宗',
    tone: 'gold',
    x: Math.round(1018 * K),
    y: Math.round(626 * K),
    danger: 18,
    desc: '神州太岳群山厚土岳气体修大宗，弃法宝而徒手撼岳。',
    factionNames: ['鸣玉山'],
    aliases: ['鸣玉山'],
  },
  {
    id: 'daxia_dique',
    name: '大夏帝阙',
    shortName: '大夏帝阙',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'continent_hub',
    rankLabel: '洲域仙都',
    glyph: 'transit_array',
    seal: '都',
    tone: 'gold',
    x: Math.round(936 * K),
    y: Math.round(716 * K),
    danger: 10,
    desc: '大夏仙朝云巅帝都，聚社稷法网与天河灵航；设巨型【洲际星枢】，地底另尘封直通九霄与幽界的绝天古阵。',
    factionNames: ['大夏仙朝'],
    companionNames: ['南宫云裳'],
    resources: ['灵航行帖', '仙朝典籍'],
    aliases: ['大夏仙朝', '神州帝都'],
  },
  {
    id: 'wendao_feng',
    name: '问道峰',
    shortName: '问道峰',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'peak_stage',
    seal: '峰',
    tone: 'jade',
    x: Math.round(856 * K),
    y: Math.round(748 * K),
    danger: 15,
    desc: '九曲天河中游拔地而起的神秀孤峰，中州论道演法名山，可俯瞰天河如素练。',
    aliases: ['神州天河', '九曲天河', '天河古渡', '神州官道'],
  },
  {
    id: 'chunming_jing',
    name: '春明京',
    shortName: '春明京',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'continent_hub',
    rankLabel: '洲域仙都',
    glyph: 'palace',
    seal: '京',
    tone: 'gold',
    x: Math.round(1064 * K),
    y: Math.round(736 * K),
    danger: 45,
    desc: '白榆王朝中土帝都，百零八坊枕九曲天河而建，城北望北津通接大江南北，西府内霜台与东朝澄江台分庭抗礼。',
    companionNames: ['君凤仪'],
    aliases: [
      '白榆帝都',
      '春明京·朱雀百坊',
      '朱雀百坊',
      '城西废漕渠',
      '西城黑市',
      '城南废药庐',
      '望北津',
      '西府·内霜台',
      '内霜台',
      '澄江台',
    ],
  },
  {
    id: 'tongjin_senluo',
    name: '通津都会·万象森罗坊',
    shortName: '通津都会',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'market',
    seal: '商',
    tone: 'gold',
    x: Math.round(1086 * K),
    y: Math.round(804 * K),
    danger: 15,
    desc: '神州东南水陆总枢，天下首商万象森罗坊总坛，商轨通诸洲唯认等价契约；地底浅渊暗藏魔道暗面【千机诡市】。',
    factionNames: ['万象森罗坊'],
    resources: ['五域奇珍', '黑市秘闻'],
    aliases: ['通津都会', '万象森罗坊'],
  },
  {
    id: 'taixu_shenlou',
    name: '云海·太虚蜃楼',
    shortName: '太虚蜃楼',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'scripture_pavilion',
    seal: '楼',
    tone: 'jade',
    x: Math.round(1184 * K),
    y: Math.round(582 * K),
    danger: 22,
    desc: '游移于神州东岸云海蜃景之间的特立秘宗，推演天机、录古今信史作五域公凭。',
    factionNames: ['太虚蜃楼'],
    aliases: ['太虚蜃楼'],
  },
  {
    id: 'kurou_shan',
    name: '西南天堑·哭肉山',
    shortName: '哭肉山',
    plane: 'surface',
    domain: '神州',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(748 * K),
    y: Math.round(888 * K),
    danger: 76,
    desc: '神州西南十万巫山天堑魔道巨擘，盘踞天河虚隙冥雾，常捞取忘川死泥炼制诡异刑具。',
    factionNames: ['哭肉山'],
    aliases: ['哭肉山'],
  },
  // 西庚与走廊 (7)
  {
    id: 'zheliuguan',
    name: '折柳关',
    shortName: '折柳关',
    plane: 'surface',
    domain: '赤金走廊',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'pass_fort',
    seal: '关',
    tone: 'gold',
    x: Math.round(586 * K),
    y: Math.round(698 * K),
    danger: 42,
    desc: '赤金走廊西口咽喉雄关，战修结阵共命世代抗魔潮，春折柳洗剑送行、刻名镇魂碑，设中型【关津官阵】。',
    factionNames: ['折柳关'],
  },
  {
    id: 'chuiyao_dian',
    name: '垂曜殿·琼轮垂曜宫',
    shortName: '琼轮垂曜宫',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'palace',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(446 * K),
    y: Math.round(742 * K),
    danger: 75,
    desc: '西庚魔道巨擘主殿，大乘大圆满女帝朔望舒统七殿十二堂，掌五域暗杀谍报网络。',
    factionNames: ['琼轮垂曜宫'],
    companionNames: ['朔望舒', '婵织烟', '朔璃鸢'],
    resources: ['暗桩密报', '琼月灵材'],
    aliases: ['垂曜殿', '琼轮垂曜宫'],
  },
  {
    id: 'baidi_daocheng',
    name: '白虎天堑·白帝刀城',
    shortName: '白帝刀城',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'transit_array',
    seal: '宗',
    tone: 'gold',
    x: Math.round(386 * K),
    y: Math.round(668 * K),
    danger: 32,
    desc: '西庚天脊刀峡霸刀正道大宗，镇守庚金主脉与雪岭冰川融水绿洲水源，设西洲【洲际星枢】。',
    factionNames: ['白帝刀城'],
    aliases: ['白帝刀城', '白虎天堑'],
  },
  {
    id: 'yunqi_tianyu',
    name: '云栖浮石境·青冥天羽氏',
    shortName: '青冥天羽氏',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'peak_stage',
    seal: '妖',
    tone: 'jade',
    x: Math.round(368 * K),
    y: Math.round(566 * K),
    danger: 55,
    desc: '西庚天脊雪岭绝顶浮空灵境，太古云雀妖族青冥天羽氏栖居地，天生契合吐纳天渊倾泻之渊气。',
    factionNames: ['青冥天羽氏'],
    companionNames: ['羽岚'],
    aliases: ['云栖浮石境', '青冥天羽氏', '天脊雪岭'],
  },
  {
    id: 'jingqiu_jianzong',
    name: '潮音断崖·惊秋剑宗',
    shortName: '惊秋剑宗',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(318 * K),
    y: Math.round(774 * K),
    danger: 68,
    desc: '西庚西坡黑铁断崖临潮音海而立，奉剑为凶器，与神州忘机剑庐结有世仇。',
    factionNames: ['惊秋剑宗'],
    aliases: ['惊秋剑宗', '黑铁断崖'],
  },
  {
    id: 'chensha_guting',
    name: '蚀灵死漠·沉沙古庭',
    shortName: '沉沙古庭',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'pass_fort',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(506 * K),
    y: Math.round(796 * K),
    danger: 80,
    desc: '西庚东部蚀灵死漠魔道移动古堡，熔古兽遗骸与陨铁铸城，于倒吸真元之死漠劫掠沙墟。',
    factionNames: ['沉沙古庭'],
    resources: ['古国青铜', '陨铁残骸'],
    aliases: ['沉沙古庭', '蚀灵死漠'],
  },
  {
    id: 'xizhou_baicheng',
    name: '西洲绿洲白城',
    shortName: '绿洲白城',
    plane: 'surface',
    domain: '西庚',
    lod: 2,
    rank: 'continent_hub',
    rankLabel: '洲域仙都',
    glyph: 'oasis',
    seal: '城',
    tone: 'gold',
    x: Math.round(458 * K),
    y: Math.round(628 * K),
    danger: 22,
    desc: '依雪岭冰川融水内陆河串珠绿洲而建的西庚商旅白石大城，驼铃与灵舟共泊。',
  },
  // 南炎与雷暴海 (6)
  {
    id: 'danyang_lihuo',
    name: '赤霞高原·丹阳离火宫',
    shortName: '丹阳离火宫',
    plane: 'surface',
    domain: '南炎',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'transit_array',
    seal: '宗',
    tone: 'gold',
    x: Math.round(848 * K),
    y: Math.round(1016 * K),
    danger: 20,
    desc: '南炎北段膏腴红土高原正道巨擘，修太阳真火与巡天枪，守护汤谷灵泉并外锁火山链，设南炎【洲际星枢】。',
    factionNames: ['丹阳离火宫'],
    resources: ['赤壤灵芝', '汤泉灵露'],
    aliases: ['赤霞高原', '丹阳离火宫'],
  },
  {
    id: 'liuliwan_yeshi',
    name: '千岛琉璃湾·流霞夜市',
    shortName: '千岛琉璃湾',
    plane: 'surface',
    domain: '南炎',
    lod: 2,
    rank: 'continent_hub',
    rankLabel: '洲域仙都',
    glyph: 'tavern',
    seal: '城',
    tone: 'gold',
    x: 1653,
    y: 1879,
    danger: 25,
    desc: '碧蓝暖洋内环千岛城邦，彩琉璃筑城、温泉入户，水上流霞夜市通宵痛饮赤髓烈酒。',
    resources: ['琉璃火晶', '赤髓烈酒'],
    aliases: ['千岛琉璃湾', '流霞夜市'],
  },
  {
    id: 'zhuri_ya',
    name: '半沉火山·铸日崖',
    shortName: '铸日崖',
    plane: 'surface',
    domain: '南炎',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'volcano_forge',
    seal: '器',
    tone: 'gold',
    x: Math.round(1096 * K),
    y: Math.round(1158 * K),
    danger: 28,
    desc: '南炎半沉海火山口炼器圣地，五域神兵阵核与破冰巨舰龙骨皆出于此，岛内严令禁斗。',
    factionNames: ['铸日崖'],
    aliases: ['铸日崖'],
  },
  {
    id: 'jintian_jiao',
    name: '外弧沸海·烬天教',
    shortName: '烬天教',
    plane: 'surface',
    domain: '南炎',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'volcano_forge',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(1238 * K),
    y: Math.round(1222 * K),
    danger: 78,
    desc: '南炎东南沸海活火山口魔道巨擘，盗取无尽炎渊黑焰隔护体罡气直焚元神。',
    factionNames: ['烬天教'],
    aliases: ['烬天教'],
  },
  {
    id: 'jiehui_shenci',
    name: '炎渊裂口·劫灰神祠',
    shortName: '劫灰神祠',
    plane: 'surface',
    domain: '南炎',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '祠',
    tone: 'gold',
    x: 2137,
    y: 2022,
    danger: 62,
    desc: '坐落无尽炎渊裂口畔的神秘中立古祠，供奉太古净世残火，罪修受焚骨刑重修可勾销前尘恩怨。',
    factionNames: ['劫灰神祠'],
    aliases: ['劫灰神祠'],
  },
  {
    id: 'chixiao_ge',
    name: '浮空雷磁崖·赤霄阁',
    shortName: '赤霄阁',
    plane: 'surface',
    domain: '雷暴海',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'tower',
    seal: '魔',
    tone: 'crimson',
    x: 2081,
    y: 1528,
    danger: 82,
    desc: '雷暴海狂雷核心浮空雷磁崖上的大乘魔宗，引天地狂雷淬体、修血雷重刃，天机于此尽碎。',
    factionNames: ['赤霄阁'],
    companionNames: ['沈倩宁'],
    resources: ['雷劫液', '雷霆晶髓'],
    aliases: ['赤霄阁', '浮空雷磁崖', '雷暴海'],
  },
  // 东苍与龙眠海 (6)
  {
    id: 'jianmu_longyin',
    name: '建木神树·苍木龙吟阁',
    shortName: '苍木龙吟阁',
    plane: 'surface',
    domain: '东苍',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'giant_tree',
    seal: '木',
    tone: 'jade',
    x: Math.round(1488 * K),
    y: Math.round(742 * K),
    danger: 20,
    desc: '东苍洲心万丈太古建木巨干之上，正道御兽大宗苍木龙吟阁世代镇守西北背阴神木枯冢，并掌东苍【洲际星枢】。',
    factionNames: ['苍木龙吟阁'],
    resources: ['青木灵液', '七彩晨露'],
    aliases: ['建木神树', '苍木龙吟阁'],
  },
  {
    id: 'fuyun_zhaolu',
    name: '冠顶浮岛·浮云朝露阁',
    shortName: '浮云朝露阁',
    plane: 'surface',
    domain: '东苍',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '宗',
    tone: 'jade',
    x: Math.round(1512 * K),
    y: Math.round(692 * K),
    danger: 18,
    desc: '悬于东苍建木万丈树冠之巅的浮空灵岛，探入下霄底缘采七彩晨露，精罡风弓术与跨海灵丹商盟。',
    factionNames: ['浮云朝露阁'],
    companionNames: ['安迟迟'],
    aliases: ['浮云朝露阁', '朝露峰'],
  },
  {
    id: 'qinglan_yunmeng',
    name: '晴岚花谷·云梦药宫',
    shortName: '云梦药宫',
    plane: 'surface',
    domain: '东苍',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'herb_hut',
    seal: '医',
    tone: 'jade',
    x: Math.round(1518 * K),
    y: Math.round(826 * K),
    danger: 15,
    desc: '东苍百丈温煦台地，五域医道圣地云梦药宫所在，四时百草繁茂，掌续命仙草与化形灵参。',
    factionNames: ['云梦药宫'],
    resources: ['化形灵参', '续命仙草'],
    aliases: ['晴岚花谷', '云梦药宫'],
  },
  {
    id: 'hongshu_qiansi',
    name: '红树迷泽·牵丝阁',
    shortName: '牵丝阁',
    plane: 'surface',
    domain: '东苍',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(1456 * K),
    y: Math.round(908 * K),
    danger: 54,
    desc: '盘踞东苍沿海气根红树迷泽与蓬莱蜃雾的纯女修魔宗，精擅音香牵丝秘术。',
    factionNames: ['牵丝阁'],
    aliases: ['红树迷泽', '牵丝阁'],
  },
  {
    id: 'yishi_lin',
    name: '隐世林海·遗誓林',
    shortName: '遗誓林',
    plane: 'surface',
    domain: '东苍',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'giant_tree',
    seal: '狐',
    tone: 'jade',
    x: Math.round(1568 * K),
    y: Math.round(766 * K),
    danger: 36,
    desc: '东苍东缘隐世林海，太古古狐异族栖居之境，立誓凝银线唯辨世间真伪。',
    factionNames: ['遗誓林'],
    aliases: ['遗誓林'],
  },
  {
    id: 'yunze_wangcheng',
    name: '龙眠海·云泽国水晶王城',
    shortName: '云泽国',
    plane: 'surface',
    domain: '龙眠海',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'crystal_palace',
    seal: '龙',
    tone: 'jade',
    x: 2828,
    y: 1329,
    danger: 38,
    desc: '东洋龙眠海深处太古水龙古国水晶王城，统摄四海水族，世代共奉万水之宗许听雨为水脉圣母。',
    factionNames: ['云泽国'],
    companionNames: ['许听雨'],
    aliases: ['云泽国', '水晶王城'],
  },
  // 北冥 (3)
  {
    id: 'hanyu_jing',
    name: '暖湾玄冰岛·寒玉京',
    shortName: '寒玉京',
    plane: 'surface',
    domain: '北冥',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'dock',
    seal: '港',
    tone: 'jade',
    x: 1845,
    y: 750,
    danger: 25,
    desc: '北冥南岸暖湾玄冰岛不冻良港，迎龙眠海暖流与海底火泉辟出雾凇仙城；入港须封剑，掌浮冰海图、引航灯阵与【关津官阵】。',
    factionNames: ['寒玉京'],
    resources: ['封丹寒玉匣', '龙鲸脂'],
    aliases: ['寒玉京', '玄冰岛'],
  },
  {
    id: 'shanhu_haishi',
    name: '珊瑚海市·泣珠幻海庭',
    shortName: '珊瑚海市',
    plane: 'surface',
    domain: '北冥冰海',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'crystal_palace',
    seal: '鲛',
    tone: 'jade',
    x: Math.round(1046 * K),
    y: Math.round(406 * K),
    danger: 35,
    desc: '北冥浅海暖湾珊瑚礁群中的鲛人王族通商海市，以歌易珠，产避水鲛绡与鲛人泣珠，共奉许听雨。',
    factionNames: ['泣珠幻海庭'],
    resources: ['鲛人泣珠', '避水鲛绡'],
    aliases: ['珊瑚海市', '泣珠幻海庭'],
  },
  {
    id: 'changzhou_xueyuan',
    name: '永夜古陆·长昼雪原',
    shortName: '长昼雪原',
    plane: 'surface',
    domain: '北冥',
    lod: 2,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'peak_stage',
    seal: '冰',
    tone: 'gold',
    x: Math.round(1036 * K),
    y: Math.round(252 * K),
    danger: 64,
    desc: '北冥北岸永夜冰封古陆腹地，半年长昼玄冰映照天幕道痕、半年永夜极光横空，唯有苦修孤身涉冰原静悟。',
    aliases: ['长昼雪原'],
  },

  // ---- LOD 3：四大走廊海峡关津小驿、禁地内阶与南北五域风物细部（49处） ----
  // 雪线、北冥双陆与极北归墟 (12)
  {
    id: 'rongxue_yi',
    name: '融雪驿',
    shortName: '融雪驿',
    plane: 'surface',
    domain: '雪线',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'tavern',
    seal: '驿',
    tone: 'gold',
    x: Math.round(904 * K),
    y: Math.round(538 * K),
    danger: 32,
    desc: '雪线南麓山口最后人烟补给处，木壁悬满北行未归客名牌。',
  },
  {
    id: 'bingnianlun',
    name: '冰年轮原野',
    shortName: '冰年轮原野',
    plane: 'surface',
    domain: '雪线',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'peak_stage',
    seal: '原',
    tone: 'jade',
    x: Math.round(958 * K),
    y: Math.round(496 * K),
    danger: 56,
    desc: '雪线北坡万载层叠玄冰冻原，冰层深处封冻上古异兽与古修遗骸，破冰见风即腐。',
  },
  {
    id: 'lanyan_dengta',
    name: '六座蓝焰灯塔',
    shortName: '蓝焰灯塔',
    plane: 'surface',
    domain: '雪线',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'tower',
    seal: '灯',
    tone: 'jade',
    x: Math.round(1028 * K),
    y: Math.round(468 * K),
    danger: 44,
    desc: '每隔百里矗立冰原古道的引路蓝焰古塔，塔底常留过客谢礼柴酒，千载无人私盗。',
  },
  {
    id: 'shuobei_bingya',
    name: '朔北崩断冰崖',
    shortName: '崩断冰崖',
    plane: 'surface',
    domain: '北冥',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'portal_stele',
    seal: '崖',
    tone: 'crimson',
    x: Math.round(996 * K),
    y: Math.round(206 * K),
    danger: 74,
    desc: '永夜冰封古陆最北端崩断绝壁，踏出此崖即入死灰天光笼罩的永夜海域。',
  },
  {
    id: 'jiguang_bingwan',
    name: '极光冰湾',
    shortName: '极光冰湾',
    plane: 'surface',
    domain: '北冥',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'crystal_palace',
    seal: '湾',
    tone: 'jade',
    x: Math.round(1206 * K),
    y: Math.round(292 * K),
    danger: 58,
    desc: '永夜冰封古陆东翼冰岬环抱的幽碧冰湾，永夜极光倒映冰晶海面，偶现寒玉灵髓。',
  },
  {
    id: 'shuilan_xiangui',
    name: '永夜海底百道水蓝仙轨',
    shortName: '水蓝仙轨',
    plane: 'surface',
    domain: '永夜海域',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'plank_road',
    seal: '轨',
    tone: 'jade',
    x: Math.round(995 * K),
    y: Math.round(148 * K),
    danger: 84,
    desc: '许听雨沉珠点化渊眼所织周天水纲，稳固黄泉至归墟跨界排浊水压，亦供冰蓝水蝶逆脉潜入黄泉。',
  },
  {
    id: 'guixu_waiyuan',
    name: '外渊·混沌涡流',
    shortName: '外渊涡流',
    plane: 'surface',
    domain: '归墟',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '外',
    tone: 'crimson',
    x: Math.round(944 * K),
    y: Math.round(102 * K),
    danger: 95,
    desc: '归墟外围永夜混沌涡流，剥夺生机灵气归于混沌，化神以下无镇空重宝触之立湮。',
  },
  {
    id: 'guixu_zhongyuan',
    name: '中渊·少昊弃琴谷',
    shortName: '少昊弃琴谷',
    plane: 'surface',
    domain: '归墟',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'peak_stage',
    seal: '中',
    tone: 'violet',
    x: Math.round(856 * K),
    y: Math.round(112 * K),
    danger: 97,
    desc: '归墟中渊沉列太古坠海仙山遗脉与少昊弃琴深谷，海底暗流激荡常鸣太古琴音。',
  },
  {
    id: 'guixu_ganyuan',
    name: '内渊·甘渊骊宫',
    shortName: '甘渊骊宫',
    plane: 'surface',
    domain: '归墟',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'crystal_palace',
    seal: '宫',
    tone: 'jade',
    x: Math.round(1078 * K),
    y: Math.round(84 * K),
    danger: 90,
    desc: '归墟内核净土，怒涛尽息、荧光珊瑚与星砂辉映，许听雨重炼先天太素真水逆哺云巅流素灵境之处。',
    companionNames: ['许听雨'],
  },
  {
    id: 'beiming_yuan',
    name: '北冥渊',
    shortName: '北冥渊',
    plane: 'surface',
    domain: '北冥',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '渊',
    tone: 'crimson',
    x: Math.round(842 * K),
    y: Math.round(256 * K),
    danger: 82,
    desc: '北冥永夜古陆雪痕冰原深处万丈玄冰深渊，寒潮倒卷，深埋太古白民之国封印遗迹。',
    aliases: ['雪痕冰原', '北冥渊'],
  },
  {
    id: 'fengxing_bingku',
    name: '封星冰窟',
    shortName: '封星冰窟',
    plane: 'surface',
    domain: '北冥',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'crystal_palace',
    seal: '窟',
    tone: 'jade',
    x: Math.round(768 * K),
    y: Math.round(284 * K),
    danger: 76,
    desc: '北冥渊底宏大幽蓝冰窟，窟心太素灵池泛起金辉与星河倒影，乘黄瑞兽梦杳泠于玄茧中沉眠万载。',
    companionNames: ['梦杳泠'],
    aliases: ['封星冰窟'],
  },
  {
    id: 'hanyu_dengzhen',
    name: '寒玉京雾凇灯阵',
    shortName: '雾凇灯阵',
    plane: 'surface',
    domain: '北冥',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'tower',
    seal: '阵',
    tone: 'jade',
    x: Math.round(1082 * K),
    y: Math.round(456 * K),
    danger: 24,
    desc: '寒玉京外海引航千灯法阵，破开北冥冰海浓雾与流冰暗礁，接引远航商船归港。',
  },
  // 赤金走廊 (4)
  {
    id: 'sanchakou_lvzhou',
    name: '三岔口绿洲',
    shortName: '三岔口绿洲',
    plane: 'surface',
    domain: '赤金走廊',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'oasis',
    seal: '驿',
    tone: 'gold',
    x: Math.round(676 * K),
    y: Math.round(704 * K),
    danger: 48,
    desc: '赤金走廊东端入漠咽喉，驼队飞舟补给、销赃与悬赏黑市汇聚，黎明前清场移尸。',
  },
  {
    id: 'suijin_xiagu',
    name: '碎金峡谷',
    shortName: '碎金峡谷',
    plane: 'surface',
    domain: '赤金走廊',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'market',
    seal: '矿',
    tone: 'gold',
    x: Math.round(632 * K),
    y: Math.round(694 * K),
    danger: 46,
    desc: '赤金走廊中段裸露庚金矿脉峡道，设西庚精矿公盘交割驿，常有假矿伏杀。',
  },
  {
    id: 'chiyan_liegu',
    name: '赤焰裂谷',
    shortName: '赤焰裂谷',
    plane: 'surface',
    domain: '赤金走廊',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'volcano_forge',
    seal: '裂',
    tone: 'crimson',
    x: Math.round(638 * K),
    y: Math.round(726 * K),
    danger: 58,
    desc: '赤金走廊南岔灼热干裂地缝，栖息耐火沙蜥，地火偶会突喷。',
  },
  {
    id: 'nanyan_zousi_heilu',
    name: '西南断崖走私黑路',
    shortName: '西南黑路',
    plane: 'surface',
    domain: '赤金走廊',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'plank_road',
    seal: '暗',
    tone: 'violet',
    x: Math.round(716 * K),
    y: Math.round(978 * K),
    danger: 64,
    desc: '自赤焰裂谷南侧山隙绕过西南断崖海湾、避开神州官卡潜通南炎高原的隐秘走私栈道。',
  },
  // 苍茫古径 (4)
  {
    id: 'laohuai_haiyi',
    name: '老槐海驿',
    shortName: '老槐海驿',
    plane: 'surface',
    domain: '苍茫古径',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'tavern',
    seal: '驿',
    tone: 'gold',
    x: Math.round(1152 * K),
    y: Math.round(726 * K),
    danger: 26,
    desc: '苍茫古径西端神州渡口，旅人题壁留讯、兑换清目避瘴古道灵茶的起程海驿。',
  },
  {
    id: 'duanqiao_beilin',
    name: '断桥碑林',
    shortName: '断桥碑林',
    plane: 'surface',
    domain: '苍茫古径',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'plank_road',
    seal: '碑',
    tone: 'gold',
    x: Math.round(1238 * K),
    y: Math.round(708 * K),
    danger: 44,
    desc: '浅海礁脊潮落方显的沉陆残碑阵，夜潮起时常闻上古商队驼铃幻音。',
  },
  {
    id: 'qingteng_guan',
    name: '青藤关',
    shortName: '青藤关',
    plane: 'surface',
    domain: '苍茫古径',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'pass_fort',
    seal: '关',
    tone: 'jade',
    x: Math.round(1326 * K),
    y: Math.round(722 * K),
    danger: 30,
    desc: '苍茫古径东端入东苍门户，八百里古木穹顶长廊起点，百年问心古树垂藤审验来客煞气。',
  },
  {
    id: 'canglang_mize',
    name: '沧浪迷泽古道',
    shortName: '沧浪迷泽',
    plane: 'surface',
    domain: '苍茫古径',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'plank_road',
    seal: '泽',
    tone: 'jade',
    x: 2232,
    y: 1133,
    danger: 42,
    desc: '沧浪浅海盐雾蒸腾的跨礁青石湿苔古道，涨潮没顶、雾中潜伏拟态水妖。',
  },
  // 龙眠海峡 (4)
  {
    id: 'hongshu_shuixiang',
    name: '红树水巷',
    shortName: '红树水巷',
    plane: 'surface',
    domain: '龙眠海峡',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'boat',
    seal: '巷',
    tone: 'jade',
    x: Math.round(1595 * K),
    y: Math.round(805 * K),
    danger: 45,
    desc: '龙眠海峡西侧东苍入海巨木气根交织成的幽暗迷宫水巷。',
  },
  {
    id: 'mianlong_gongmen',
    name: '眠龙拱门与水族使节站',
    shortName: '眠龙拱门',
    plane: 'surface',
    domain: '龙眠海峡',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'portal_stele',
    seal: '界',
    tone: 'gold',
    x: Math.round(1642 * K),
    y: Math.round(792 * K),
    danger: 52,
    desc: '龙眠海峡中线法定海疆，古龙脊骨所化万丈珊瑚石拱，三千年老蛟驻守查验潮音玉牌与【关津官阵】。',
    aliases: ['眠龙拱门', '水族使节站'],
  },
  {
    id: 'mianlong_yuan',
    name: '眠龙渊',
    shortName: '眠龙渊',
    plane: 'surface',
    domain: '龙眠海峡',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '渊',
    tone: 'crimson',
    x: Math.round(1645 * K),
    y: Math.round(728 * K),
    danger: 84,
    desc: '龙眠海峡北端深海暗流潜通的水族祭祀禁地，外族擅入即遭重水绞杀。',
  },
  {
    id: 'tankui_fenchang',
    name: '叹喟坟场',
    shortName: '叹喟坟场',
    plane: 'surface',
    domain: '龙眠海峡',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'dock',
    seal: '冢',
    tone: 'crimson',
    x: Math.round(1665 * K),
    y: Math.round(852 * K),
    danger: 66,
    desc: '龙眠海峡东侧万丈大陆架渊壁沉船堆积之地，打捞遗宝须向巡海夜叉缴一成海葬税。',
  },
  // 碎金渊四阶 + 死星盐碎陆 (5)
  {
    id: 'canjian_tan',
    name: '碎金渊·残剑滩',
    shortName: '残剑滩',
    plane: 'surface',
    domain: '碎金渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'sword_tomb',
    seal: '滩',
    tone: 'crimson',
    x: Math.round(244 * K),
    y: Math.round(672 * K),
    danger: 76,
    desc: '碎金渊浅滩第一阶，近世断刃林立，无形剑丝专穿肺腑。',
  },
  {
    id: 'duanren_ya',
    name: '碎金渊·断刃崖',
    shortName: '断刃崖',
    plane: 'surface',
    domain: '碎金渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'sword_tomb',
    seal: '崖',
    tone: 'crimson',
    x: Math.round(232 * K),
    y: Math.round(716 * K),
    danger: 84,
    desc: '碎金渊陡壁第二阶，残存上古剑痕，无形剑气直袭神魂。',
  },
  {
    id: 'wanjian_shenyuan',
    name: '碎金渊·万剑深渊',
    shortName: '万剑深渊',
    plane: 'surface',
    domain: '碎金渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'sword_tomb',
    seal: '渊',
    tone: 'crimson',
    x: Math.round(202 * K),
    y: Math.round(722 * K),
    danger: 90,
    desc: '碎金渊第三阶，疯魔剑灵游荡，深处以铁索封镇数柄清明古剑。',
  },
  {
    id: 'xiantian_jinsui',
    name: '碎金渊·先天金髓渊底',
    shortName: '先天金髓',
    plane: 'surface',
    domain: '碎金渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'spirit_well',
    seal: '髓',
    tone: 'gold',
    x: Math.round(196 * K),
    y: Math.round(664 * K),
    danger: 94,
    desc: '碎金渊峡底锋锐本源所在，久留者五脏血肉渐化精金，蕴先天金种。',
  },
  {
    id: 'sixingyan_isle',
    name: '死星盐碎陆',
    shortName: '死星盐岛',
    plane: 'surface',
    domain: '潮音海',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'oasis',
    seal: '盐',
    tone: 'gold',
    x: Math.round(150 * K),
    y: Math.round(694 * K),
    danger: 72,
    desc: '潮音海极西碎金渊更西处孤悬的荒芜陨铁碎陆，地表析出奇珍死星盐。',
    resources: ['死星盐', '陨铁矿'],
  },
  // 神木枯冢四阶 + 封山禁碑 (5)
  {
    id: 'fengshan_jinbei',
    name: '神木枯冢·封山禁碑',
    shortName: '封山禁碑',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'portal_stele',
    seal: '碑',
    tone: 'gold',
    x: Math.round(1465 * K),
    y: Math.round(702 * K),
    danger: 52,
    desc: '隔绝建木阳面晴岚花谷与背阴枯冢的太古石碑，苍木龙吟阁弟子轮值镇守。',
  },
  {
    id: 'kugu_wailin',
    name: '神木枯冢·枯骨外林',
    shortName: '枯骨外林',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'giant_tree',
    seal: '枯',
    tone: 'crimson',
    x: Math.round(1446 * K),
    y: Math.round(686 * K),
    danger: 80,
    desc: '枯冢第一重腐域，灰瘴锁林，踏入者寿元十倍飞逝。',
  },
  {
    id: 'jibian_tengyu',
    name: '神木枯冢·畸变藤狱',
    shortName: '畸变藤狱',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'giant_tree',
    seal: '藤',
    tone: 'crimson',
    x: Math.round(1426 * K),
    y: Math.round(654 * K),
    danger: 86,
    desc: '枯冢第二重腐域，树瘤活尸与嗜血妖藤盘结交缠，潜伏尸花妖。',
  },
  {
    id: 'suiyue_huijin',
    name: '神木枯冢·岁月灰烬',
    shortName: '岁月灰烬',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'herb_hut',
    seal: '岁',
    tone: 'crimson',
    x: Math.round(1414 * K),
    y: Math.round(678 * K),
    danger: 90,
    desc: '枯冢第三重腐域，枯荣时序错乱，一息春荣一息秋朽。',
  },
  {
    id: 'kurong_sihe',
    name: '神木枯冢·枯荣死核',
    shortName: '枯荣死核',
    plane: 'surface',
    domain: '神木枯冢',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '核',
    tone: 'crimson',
    x: Math.round(1406 * K),
    y: Math.round(646 * K),
    danger: 94,
    desc: '建木排浊最深根源，生死界限彻底扭曲，孕育枯荣道果与远古树魔。',
  },
  // 九曲天河与五域风物细部（含南炎百蛮火山雨林、朱雀南港、珊瑚暖礁屿）(15)
  {
    id: 'banxian_dukou',
    name: '半仙巷渡口',
    shortName: '半仙巷渡口',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'dock',
    seal: '渡',
    tone: 'gold',
    x: Math.round(1105 * K),
    y: Math.round(768 * K),
    danger: 18,
    desc: '九曲天河下游渔火连绵的散修商渡，临近通津都会，半仙巷暗售古旧残丹与行船路引。',
  },
  {
    id: 'yishui_fenliuya',
    name: '一水判阴阳分流崖',
    shortName: '阴阳分流崖',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'watergate',
    seal: '崖',
    tone: 'jade',
    x: Math.round(836 * K),
    y: Math.round(722 * K),
    danger: 42,
    desc: '九曲天河第八九曲天然判分阴阳之崖口；逢劫乱沉水暴涨，许听雨常撑伞立崖截流护持寒泉。',
  },
  {
    id: 'jiuqu_weilu_liegu',
    name: '九曲尾闾裂谷',
    shortName: '尾闾裂谷',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'watergate',
    seal: '峡',
    tone: 'violet',
    x: Math.round(794 * K),
    y: Math.round(852 * K),
    danger: 70,
    desc: '神州西南巫山深处万丈地裂，天河沉水奔涌至此化作玄青垂天虚瀑滑入九泉幽界。',
  },
  {
    id: 'kunlun_xueyi',
    name: '昆仑冰脊雪驿',
    shortName: '昆仑雪驿',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'pass_fort',
    seal: '驿',
    tone: 'jade',
    x: Math.round(738 * K),
    y: Math.round(658 * K),
    danger: 28,
    desc: '登临流素灵境十里禁空法域前的山麓歇脚驿亭，过往大能皆于此按落遁光徒步登阶。',
  },
  {
    id: 'guanzhong_lingqu',
    name: '关中灵渠坊',
    shortName: '关中灵渠',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'watergate',
    seal: '坊',
    tone: 'gold',
    x: Math.round(878 * K),
    y: Math.round(668 * K),
    danger: 12,
    desc: '神州关中河谷沃野灌溉灵渠与凡仙混居大镇，岁稔年丰、百岁少疾。',
  },
  {
    id: 'jiangnan_louchuan',
    name: '江南烟雨楼船渡',
    shortName: '烟雨楼船渡',
    plane: 'surface',
    domain: '神州',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'boat',
    seal: '舟',
    tone: 'jade',
    x: Math.round(1045 * K),
    y: Math.round(848 * K),
    danger: 14,
    desc: '神州东南江南泽国万丈楼船泊岸大渡，画舫如织、丝竹终夜不歇。',
  },
  {
    id: 'tanggu_lingquan',
    name: '赤霞·汤谷灵泉',
    shortName: '汤谷灵泉',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'spirit_well',
    seal: '泉',
    tone: 'gold',
    x: Math.round(858 * K),
    y: Math.round(1062 * K),
    danger: 22,
    desc: '南炎赤霞高原腹地日出温汤火山灵泉，三脉赤水发源于此，泉露能涤火毒、固阳元，由丹阳离火宫世代护持。',
  },
  {
    id: 'chixia_titian',
    name: '云上赤霞梯田',
    shortName: '赤霞梯田',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'herb_hut',
    seal: '田',
    tone: 'gold',
    x: Math.round(792 * K),
    y: Math.round(1048 * K),
    danger: 16,
    desc: '南炎北段膏腴红土高原层叠云上灵田，盛产赤壤灵芝与炎阳灵稻。',
  },
  {
    id: 'baiman_yulin',
    name: '百蛮火山雨林',
    shortName: '百蛮雨林',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'giant_tree',
    seal: '林',
    tone: 'rose',
    x: Math.round(702 * K),
    y: Math.round(1118 * K),
    danger: 54,
    desc: '南炎西南大半岛十万火山雨林，地热蒸腾、赤藤遮天，栖息百蛮古部与罕见炎毒灵药。',
    resources: ['赤藤炎果', '百蛮蛊木'],
  },
  {
    id: 'zhuque_nangang',
    name: '朱雀南港',
    shortName: '朱雀南港',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'dock',
    seal: '港',
    tone: 'gold',
    x: Math.round(752 * K),
    y: Math.round(1162 * K),
    danger: 28,
    desc: '百蛮半岛东南朱雀南湾良港，南洋赤髓酒船与千岛琉璃商队必泊之埠。',
  },
  {
    id: 'shanhu_nuanjiao',
    name: '珊瑚暖礁屿',
    shortName: '珊瑚暖礁',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'crystal_palace',
    seal: '礁',
    tone: 'jade',
    x: Math.round(972 * K),
    y: Math.round(1180 * K),
    danger: 26,
    desc: '千岛琉璃湾西缘暖流珊瑚礁屿，夜潮退去时荧光珊瑚绵延数里。',
  },
  {
    id: 'nanyan_chuanwu',
    name: '外弧破冰巨舰船坞',
    shortName: '破冰船坞',
    plane: 'surface',
    domain: '南炎',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'dock',
    seal: '坞',
    tone: 'gold',
    x: 2052,
    y: 2010,
    danger: 38,
    desc: '依托铸日崖海底火山熔炉修筑的巨舰船坞，专为远航北冥冰海与雷暴海锻造破冰龙骨。',
  },
  {
    id: 'penglai_wudao',
    name: '蓬莱蜃雾游岛',
    shortName: '蓬莱游岛',
    plane: 'surface',
    domain: '蓬莱幻海',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'herb_hut',
    seal: '雾',
    tone: 'jade',
    x: Math.round(1484 * K),
    y: Math.round(1100 * K),
    danger: 48,
    desc: '蓬莱幻海随潮汐游移的海外仙雾孤岛，偶现古仙药圃与牵丝阁秘港。',
  },
  {
    id: 'jianmu_genquan',
    name: '建木根系灵泉',
    shortName: '建木灵泉',
    plane: 'surface',
    domain: '东苍',
    lod: 3,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'spirit_well',
    seal: '灵',
    tone: 'jade',
    x: Math.round(1465 * K),
    y: Math.round(792 * K),
    danger: 24,
    desc: '太古建木万里虬根渗出青木灵液汇成之碧潭，泽被东苍沃野林海。',
  },
  {
    id: 'xueling_gengjin_kuang',
    name: '雪岭庚金古矿',
    shortName: '庚金古矿',
    plane: 'surface',
    domain: '西庚',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'cave_abode',
    seal: '矿',
    tone: 'gold',
    x: Math.round(335 * K),
    y: Math.round(625 * K),
    danger: 54,
    desc: '西庚天脊雪岭主脉深处的庚金矿洞，白帝刀城与西洲铸器宗师历代采炼星陨铁之所。',
  },
];

const SURFACE_WATER_CYCLE: VectorLayerSegment[] = [
  {
    id: 'wc_yang',
    label: '九曲天河阳水东润沧海',
    kind: 'water_yang',
    fromId: 'liusu_lingjing',
    toId: 'tongjin_senluo',
    waypoints: [sc(748, 624), sc(865, 662), sc(936, 716), sc(1068, 738), sc(1152, 726), sc(1365, 760)],
    note: '前七曲横贯神州润养万城，七成澄澈阳水东出汇入四海。',
  },
  {
    id: 'wc_sink',
    label: '西南载命沉水滑入九泉幽界',
    kind: 'water_sink',
    fromId: 'yishui_fenliuya',
    toId: 'wushan_waterfall',
    waypoints: [sc(845, 695), sc(818, 775), sc(792, 845), sc(782, 918)],
    dashed: true,
    note: '三成载命沉水于西南天堑没入虚空裂隙，化作幽界万里忘川。',
  },
  {
    id: 'wc_drain',
    label: '诸海百川与黄泉排浊汇归墟',
    kind: 'water_drain',
    fromId: 'wushan_waterfall',
    toId: 'guixu',
    waypoints: [sc(782, 918), sc(648, 815), sc(688, 435), sc(865, 165), [1658, 152]],
    dashed: true,
    note: '黄泉井底滤去魂怨的枯寂死水顺跨界冥脉远注朔北归墟，与八荒浊水同涤返清。',
  },
  {
    id: 'wc_return',
    label: '归墟甘渊先天真水逆哺流素',
    kind: 'water_return',
    fromId: 'guixu_ganyuan',
    toId: 'liusu_lingjing',
    waypoints: [sc(1078, 84), sc(915, 168), sc(772, 385), sc(748, 624)],
    note: '许听雨于甘渊骊宫重炼先天太素真水，沿周天水纲逆哺昆仑流素灵境。',
  },
];

const SURFACE_TRANSIT_ARRAYS: VectorLayerSegment[] = [
  // 五大洲际星枢（巨型折跃金弧）
  {
    id: 'arr_star_sz_xg',
    label: '大夏帝阙 ⇄ 白帝刀城（洲际星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'baidi_daocheng',
    waypoints: [sc(936, 716), sc(665, 615), sc(386, 668)],
    note: '巨型洲际星枢：耗上品灵石与虚空晶石，瞬息跨洲折跃。',
  },
  {
    id: 'arr_star_sz_ny',
    label: '大夏帝阙 ⇄ 丹阳离火宫（洲际星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'danyang_lihuo',
    waypoints: [sc(936, 716), sc(912, 868), sc(848, 1016)],
    note: '巨型洲际星枢：神州直跃南炎赤霞高原。',
  },
  {
    id: 'arr_star_sz_dc',
    label: '大夏帝阙 ⇄ 苍木龙吟阁（洲际星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'jianmu_longyin',
    waypoints: [sc(936, 716), sc(1218, 662), sc(1488, 742)],
    note: '巨型洲际星枢：神州跨越沧浪浅海直抵东苍建木。',
  },
  {
    id: 'arr_star_sz_bm',
    label: '大夏帝阙 ⇄ 寒玉京（北境主航星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'hanyu_jing',
    waypoints: [sc(936, 716), sc(1062, 562), sc(1158, 444)],
    note: '大夏与北冥寒玉京高阶跨洲折跃主线。',
  },
  // 关津官阵（中型）
  {
    id: 'arr_off_cj',
    label: '神州 ⇄ 折柳关（关津官阵）',
    kind: 'array_official',
    fromId: 'daxia_dique',
    toId: 'zheliuguan',
    waypoints: [sc(936, 716), sc(765, 706), sc(586, 698)],
    note: '中型关津官阵：折跃约半个时辰，入阵须查验路引度牒与身家清白。',
  },
  {
    id: 'arr_off_cm',
    label: '通津都会 ⇄ 青藤关 ⇄ 眠龙拱门（关津官阵）',
    kind: 'array_official',
    fromId: 'tongjin_senluo',
    toId: 'mianlong_gongmen',
    waypoints: [sc(1086, 804), sc(1238, 708), sc(1326, 722), sc(1642, 792)],
    note: '东苍与龙眠海峡要冲官阵，入东洋须验潮音玉牌。',
  },
  {
    id: 'arr_off_ny',
    label: '丹阳离火宫 ⇄ 千岛琉璃湾（关津官阵）',
    kind: 'array_official',
    fromId: 'danyang_lihuo',
    toId: 'liuliwan_yeshi',
    waypoints: [sc(848, 1016), sc(948, 1086), sc(1046, 1142)],
    note: '南炎高原至千岛暖洋官阵航线。',
  },
  // 荒墟暗桩（微型黑市潜渡）
  {
    id: 'arr_blk_1',
    label: '三岔口绿洲 ⇄ 沉沙古庭 ⇄ 通津地底诡市（荒墟暗桩）',
    kind: 'array_black',
    fromId: 'sanchakou_lvzhou',
    toId: 'tongjin_senluo',
    waypoints: [sc(506, 796), sc(676, 704), sc(895, 835), sc(1086, 804)],
    dashed: true,
    note: '微型荒墟暗桩：索价昂贵且落点偶有漂移，专供负罪修士与黑市走私潜渡避查。',
  },
  {
    id: 'arr_blk_2',
    label: '西南黑路 ⇄ 牵丝阁 ⇄ 烬天教（荒墟暗桩）',
    kind: 'array_black',
    fromId: 'nanyan_zousi_heilu',
    toId: 'hongshu_qiansi',
    waypoints: [sc(716, 978), sc(995, 1175), sc(1238, 1222), sc(1456, 908)],
    dashed: true,
    note: '绕过正道星枢与官阵稽查的魔道跨海暗桩网。',
  },
];

// ============================================================================
// 第一重 · 苍穹九霄（sky · 凌虚三至九万丈 3200 × 2400 星海方幅）
// ============================================================================

const SKY_PLATES: WorldLandPlate[] = [
  makePlate('sky_upper_dome', '上霄·琉璃界膜', '天道裂隙', 'sky_upper', 301, [
    sc(340, 265),
    sc(720, 175),
    sc(960, 152),
    sc(1200, 175),
    sc(1580, 265),
    sc(1525, 385),
    sc(1180, 315),
    sc(960, 295),
    sc(740, 315),
    sc(395, 385),
  ]),
  makePlate('sky_mid_starfield', '中霄·巡天星墟', '太古战场', 'sky_mid', 302, [
    sc(295, 565),
    sc(705, 485),
    sc(960, 462),
    sc(1215, 485),
    sc(1625, 565),
    sc(1575, 735),
    sc(1205, 665),
    sc(960, 645),
    sc(715, 665),
    sc(345, 735),
  ]),
  makePlate('sky_lower_clouds', '下霄·万里云洋', '星陨废墟', 'sky_lower', 303, [
    sc(265, 955),
    sc(695, 885),
    sc(960, 865),
    sc(1225, 885),
    sc(1655, 955),
    sc(1615, 1215),
    sc(1215, 1148),
    sc(960, 1135),
    sc(705, 1148),
    sc(305, 1215),
  ]),
];

const SKY_RIDGE_PEAKS: AtlasRidgePeak[] = generateAtlasRidgePeaks(
  'sky',
  [
    { pts: [[485, 295], [765, 235], [1165, 235], [1445, 295]], count: 22, size: 0.88, crystal: true, minH: -0.05 },
    { pts: [[425, 625], [745, 555], [1185, 555], [1495, 625]], count: 28, size: 1.02, crystal: true, minH: -0.05 },
    { pts: [[385, 1045], [725, 965], [1195, 965], [1545, 1045]], count: 32, size: 1.08, snow: true, minH: -0.05 },
  ],
  11,
);

const SKY_PEAKS: MountainPeak[] = toLegacyMountainPeaks(SKY_RIDGE_PEAKS, 'mist');

const SKY_DOMAIN_BORDERS: AtlasDomainBorder[] = [
  { id: 'sky_border_tianyuan', tone: 'crimson', points: [sc(340, 895), sc(615, 935), sc(645, 1065), sc(365, 1035)] },
  { id: 'sky_border_battlefield', tone: 'violet', points: [sc(835, 485), sc(1095, 485), sc(1115, 625), sc(815, 625)] },
];

const SKY_COMPASS_SPOTS: AtlasCompassSpot[] = [{ x: Math.round(1695 * K), y: Math.round(245 * K), r: Math.round(44 * K) }];

const SKY_RIVERS: WorldRiver[] = [
  {
    id: 'sky_star_river',
    name: '中霄巡天星河',
    startWidth: 4.5,
    endWidth: 11.5,
    style: 'celestial',
    waypoints: [sc(315, 645), sc(645, 578), sc(960, 558), sc(1285, 582), sc(1605, 652)],
  },
  {
    id: 'sky_whale_current',
    name: '下霄雷鲸高空风帆航道',
    startWidth: 2.5,
    endWidth: 6.5,
    style: 'celestial',
    waypoints: [sc(685, 1085), sc(985, 1035), sc(1295, 1055), sc(1525, 1112)],
  },
];

const SKY_FEATURES: WorldSpecialFeature[] = [
  {
    id: 'tianyuan_scar',
    kind: 'rift',
    x: Math.round(492 * K),
    y: Math.round(978 * K),
    points: [sc(325, 912), sc(482, 978), sc(648, 1038)],
    label: '天渊三万里苍穹伤痕',
  },
  { id: 'sky_void_hole', kind: 'void_hole', x: Math.round(963 * K), y: Math.round(548 * K), radius: 82, label: '太古战场中心死寂黑孔' },
  {
    id: 'tiandao_rift_fx',
    kind: 'rift',
    x: Math.round(972 * K),
    y: Math.round(212 * K),
    points: [sc(825, 198), sc(972, 212), sc(1122, 194)],
    label: '天道裂隙金色法则断纹',
  },
  {
    id: 'gangfeng_barrier',
    kind: 'barrier',
    x: Math.round(960 * K),
    y: Math.round(1225 * K),
    points: [sc(225, 1245), sc(645, 1192), sc(960, 1180), sc(1275, 1192), sc(1695, 1245)],
    label: '九天罡风层屏障',
  },
];

const SKY_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_sky_up', text: '上 霄 · 琉 璃 界 膜', sub: '凌虚八至九万丈', x: Math.round(960 * K), y: Math.round(256 * K), size: 22, kind: 'stratum', domain: '天道裂隙' },
  { id: 'ins_sky_mid', text: '中 霄 · 巡 天 星 墟', sub: '凌虚五至八万丈', x: Math.round(960 * K), y: Math.round(625 * K), size: 24, kind: 'stratum', domain: '太古战场' },
  { id: 'ins_sky_low', text: '下 霄 · 万 里 云 洋', sub: '凌虚三至五万丈', x: Math.round(960 * K), y: Math.round(1108 * K), size: 24, kind: 'stratum', domain: '星陨废墟' },
  { id: 'ins_sky_wind', text: '九 天 罡 风 雷 海', x: Math.round(960 * K), y: Math.round(1286 * K), size: 18, kind: 'hazard', domain: '天渊' },
];

const SKY_POIS: WorldPoi[] = [
  // LOD 1 (4)
  {
    id: 'sky_tianyuan',
    name: '天渊·苍穹伤痕',
    shortName: '天渊',
    plane: 'sky',
    domain: '天渊',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'vortex',
    seal: '禁',
    tone: 'crimson',
    x: Math.round(482 * K),
    y: Math.round(978 * K),
    danger: 95,
    desc: '横贯下霄西北天幕三万里之狰狞虚空断口，斜悬于西庚雪岭与潮音海上空，吞吐星骸乱流与暴烈浊煞渊气；非元婴莫入。',
    resources: ['罡风精粹', '星核星髓'],
    aliases: ['天渊'],
  },
  {
    id: 'sky_xingyun_feixu',
    name: '星陨废墟',
    shortName: '星陨废墟',
    plane: 'sky',
    domain: '星陨废墟',
    lod: 1,
    rank: 'celestial_ruin',
    rankLabel: '九霄星墟',
    glyph: 'peak_stage',
    seal: '墟',
    tone: 'gold',
    x: Math.round(742 * K),
    y: Math.round(996 * K),
    danger: 85,
    desc: '下霄天渊引力撕扯而成的连绵浮空仙宫残骸海，古仙残余神通偶现，非化神莫久留。',
    resources: ['古仙残器', '星辰碎片'],
  },
  {
    id: 'sky_taigu_zhanchang',
    name: '太古战场·九天遗迹',
    shortName: '太古战场',
    plane: 'sky',
    domain: '太古战场',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'sword_tomb',
    seal: '战',
    tone: 'crimson',
    x: Math.round(963 * K),
    y: Math.round(548 * K),
    danger: 96,
    desc: '中霄巡天星墟深处太古神魔战场，祖龙神凤万丈骸骨横陈虚空，残存杀威绞碎神识，合体大能亦陨。',
    aliases: ['太古战场', '九天遗迹'],
  },
  {
    id: 'sky_tiandao_liexi',
    name: '天道裂隙',
    shortName: '天道裂隙',
    plane: 'sky',
    domain: '天道裂隙',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'portal_stele',
    seal: '裂',
    tone: 'violet',
    x: Math.round(972 * K),
    y: Math.round(212 * K),
    danger: 99,
    desc: '上霄琉璃界膜穹顶崩裂处，金色法则断纹遍布虚空，直视易致肉身神识道化湮灭；脉动爆发时下界星枢尽乱。',
  },
  // LOD 2 (6)
  {
    id: 'sky_wanli_yunyang',
    name: '下霄·万里云洋浮岛',
    shortName: '万里云洋',
    plane: 'sky',
    domain: '星陨废墟',
    lod: 2,
    rank: 'celestial_ruin',
    rankLabel: '九霄星墟',
    glyph: 'sect_gate',
    seal: '云',
    tone: 'jade',
    x: Math.round(1032 * K),
    y: Math.round(1008 * K),
    danger: 68,
    desc: '穿透九天罡风层后铺展的无垠云海天洋，散布古仙遗留浮空列岛与高空云帆驿道。',
  },
  {
    id: 'sky_jianmu_crown',
    name: '建木树冠采露端',
    shortName: '建木采露端',
    plane: 'sky',
    domain: '东苍',
    lod: 2,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'giant_tree',
    seal: '木',
    tone: 'jade',
    x: Math.round(1485 * K),
    y: Math.round(1082 * K),
    danger: 52,
    desc: '东苍太古建木万丈树冠刺破罡风层探入下霄底缘之处，浮云朝露阁弟子常于此采集七彩晨露。',
    factionNames: ['浮云朝露阁'],
    targetPlane: 'surface',
  },
  {
    id: 'sky_xuntian_xingxu',
    name: '中霄·巡天星墟',
    shortName: '巡天星墟',
    plane: 'sky',
    domain: '太古战场',
    lod: 2,
    rank: 'celestial_ruin',
    rankLabel: '九霄星墟',
    glyph: 'transit_array',
    seal: '星',
    tone: 'gold',
    x: Math.round(625 * K),
    y: Math.round(578 * K),
    danger: 84,
    desc: '凌虚五至八万丈云气断绝处，群星运转形成璀璨星河浅滩，须借朔日天渊空间涟漪逆登。',
  },
  {
    id: 'sky_gutianting',
    name: '古天庭断阙',
    shortName: '古天庭断阙',
    plane: 'sky',
    domain: '太古战场',
    lod: 2,
    rank: 'celestial_ruin',
    rankLabel: '九霄星墟',
    glyph: 'palace',
    seal: '阙',
    tone: 'gold',
    x: Math.round(1228 * K),
    y: Math.round(562 * K),
    danger: 88,
    desc: '漂浮于中霄星河间的太古天庭倾颓玉阙，偶有仙阶禁制与残碑流传。',
  },
  {
    id: 'sky_dengxiantai',
    name: '荒废登仙台',
    shortName: '荒废登仙台',
    plane: 'sky',
    domain: '太古战场',
    lod: 2,
    rank: 'celestial_ruin',
    rankLabel: '九霄星墟',
    glyph: 'peak_stage',
    seal: '台',
    tone: 'gold',
    x: Math.round(1425 * K),
    y: Math.round(616 * K),
    danger: 82,
    desc: '中霄古仙迎候飞升者的残破玉台，星轨交汇处仍残余一丝接引仙辉。',
  },
  {
    id: 'sky_liuli_jiemo',
    name: '上霄·琉璃界膜',
    shortName: '琉璃界膜',
    plane: 'sky',
    domain: '天道裂隙',
    lod: 2,
    rank: 'holy_site',
    rankLabel: '圣境奇观',
    glyph: 'crystal_palace',
    seal: '膜',
    tone: 'violet',
    x: Math.round(1325 * K),
    y: Math.round(252 * K),
    danger: 94,
    desc: '包裹凡界三界的晶莹苍穹胎膜，偶现渡劫圆满者飞升仙界留下的霞光残痕。',
  },
  // LOD 3 (6)
  {
    id: 'sky_gangfeng_layer',
    name: '九天罡风层',
    shortName: '九天罡风层',
    plane: 'sky',
    domain: '天渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'portal_stele',
    seal: '风',
    tone: 'crimson',
    x: Math.round(565 * K),
    y: Math.round(1188 * K),
    danger: 82,
    desc: '横亘天渊与下霄下方的天然风刃屏障，金丹以下触之成粉，盛产罡风精粹。',
    targetPlane: 'surface',
  },
  {
    id: 'sky_xingchen_zhong',
    name: '天渊·浮空星辰冢',
    shortName: '浮空星辰冢',
    plane: 'sky',
    domain: '天渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'peak_stage',
    seal: '冢',
    tone: 'gold',
    x: Math.round(422 * K),
    y: Math.round(1038 * K),
    danger: 88,
    desc: '千万坠落陨星受天渊引力束缚环聚成的浮空星带，内蕴星核星髓。',
  },
  {
    id: 'sky_guzhan_cangu',
    name: '天渊·古战残骨带',
    shortName: '古战残骨带',
    plane: 'sky',
    domain: '天渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'sword_tomb',
    seal: '骨',
    tone: 'crimson',
    x: Math.round(396 * K),
    y: Math.round(952 * K),
    danger: 93,
    desc: '漂浮于天渊深处的太古神魔断兵与残骨带，杀意凝而不散。',
  },
  {
    id: 'sky_yuanhe_duankou',
    name: '天渊·渊核断口',
    shortName: '渊核断口',
    plane: 'sky',
    domain: '天渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '核',
    tone: 'crimson',
    x: Math.round(335 * K),
    y: Math.round(918 * K),
    danger: 98,
    desc: '天渊最核心空间彻底崩绝之处，直通界外虚无奇点。',
  },
  {
    id: 'sky_leijing_route',
    name: '雷鲸洄游风道',
    shortName: '雷鲸风道',
    plane: 'sky',
    domain: '星陨废墟',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'boat',
    seal: '鲸',
    tone: 'jade',
    x: Math.round(1235 * K),
    y: Math.round(1055 * K),
    danger: 66,
    desc: '下霄云洋间太古雷鲸群落迁徙与高空灵舟借风横渡的跨洲航道。',
  },
  {
    id: 'sky_siji_heikong',
    name: '战场中心死寂黑孔',
    shortName: '死寂黑孔',
    plane: 'sky',
    domain: '太古战场',
    lod: 3,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'vortex',
    seal: '孔',
    tone: 'violet',
    x: Math.round(963 * K),
    y: Math.round(488 * K),
    danger: 96,
    desc: '太古战场中心十里万籁死寂处悬着的漆黑孔洞，乃自中霄逆穿上霄琉璃界膜的唯一门径。',
  },
];

const SKY_WATER_CYCLE: VectorLayerSegment[] = [
  {
    id: 'sky_wc_resonance',
    label: '天渊与归墟隔界潮汐共振',
    kind: 'water_drain',
    fromId: 'sky_tianyuan',
    toId: 'sky_tiandao_liexi',
    waypoints: [sc(482, 978), sc(705, 588), sc(972, 212)],
    dashed: true,
    note: '天渊大潮爆发时牵动界膜与朔北归墟共振，令下界群星轰坠、星枢偏乱。',
  },
];

const SKY_TRANSIT_ARRAYS: VectorLayerSegment[] = [
  {
    id: 'sky_arr_ascend',
    label: '九天罡风 ➔ 朔日天渊涟漪 ➔ 死寂黑孔 ➔ 上霄',
    kind: 'array_star',
    fromId: 'sky_gangfeng_layer',
    toId: 'sky_tiandao_liexi',
    waypoints: [sc(565, 1188), sc(482, 978), sc(625, 578), sc(963, 488), sc(972, 212)],
    dashed: true,
    note: '登天逆阶路径：穿罡风入下霄，借朔日天渊涟漪登中霄，入寂静黑孔达上霄。',
  },
];

// ============================================================================
// 第三重 · 九渊地脉（subterranean · 3200 × 2400 物理地底方幅）
// ============================================================================

const SUBTERRANEAN_PLATES: WorldLandPlate[] = [
  makePlate('sub_shallow_band', '浅渊·暗河灵窟', '无尽炎渊', 'sub_shallow', 401, [
    sc(245, 205),
    sc(745, 178),
    sc(1325, 185),
    sc(1685, 225),
    sc(1645, 455),
    sc(1225, 428),
    sc(725, 442),
    sc(275, 462),
  ]),
  makePlate('sub_mid_band', '中渊·沉陆遗墟', '无尽炎渊', 'sub_mid', 402, [
    sc(235, 585),
    sc(715, 558),
    sc(1315, 572),
    sc(1695, 608),
    sc(1655, 882),
    sc(1235, 862),
    sc(715, 875),
    sc(265, 888),
  ]),
  makePlate('sub_deep_band', '深渊·地壳裂海', '无尽炎渊', 'sub_deep', 403, [
    sc(255, 985),
    sc(745, 972),
    sc(1225, 988),
    sc(1195, 1255),
    sc(715, 1268),
    sc(285, 1245),
  ]),
  makePlate('sub_yanyuan_core', '无尽炎渊·地心火狱', '无尽炎渊', 'sub_lava', 404, [
    sc(1285, 955),
    sc(1695, 978),
    sc(1715, 1278),
    sc(1315, 1288),
    sc(1265, 1125),
  ]),
];

const SUBTERRANEAN_RIDGE_PEAKS: AtlasRidgePeak[] = generateAtlasRidgePeaks(
  'subterranean',
  [
    { pts: [[345, 385], [765, 355], [1185, 372], [1545, 358]], count: 28, size: 0.92, crystal: true, minH: -0.05 },
    { pts: [[365, 795], [785, 765], [1225, 785], [1565, 768]], count: 30, size: 0.98, minH: -0.05 },
    { pts: [[1345, 1025], [1515, 1068], [1645, 1135]], count: 22, size: 1.04, fire: true, minH: -0.05 },
  ],
  23,
);

const SUBTERRANEAN_PEAKS: MountainPeak[] = toLegacyMountainPeaks(SUBTERRANEAN_RIDGE_PEAKS);

const SUBTERRANEAN_DOMAIN_BORDERS: AtlasDomainBorder[] = [
  { id: 'sub_border_yanyuan', tone: 'crimson', points: [sc(1295, 975), sc(1685, 995), sc(1695, 1265), sc(1315, 1268)] },
  { id: 'sub_border_guishi', tone: 'rose', points: [sc(1025, 255), sc(1215, 255), sc(1225, 395), sc(1015, 395)] },
];

const SUBTERRANEAN_COMPASS_SPOTS: AtlasCompassSpot[] = [{ x: Math.round(215 * K), y: Math.round(1265 * K), r: Math.round(42 * K) }];

const SUBTERRANEAN_RIVERS: WorldRiver[] = [
  {
    id: 'sub_dark_river',
    name: '浅渊百川潜流暗河',
    startWidth: 2.5,
    endWidth: 7.5,
    style: 'subterranean',
    waypoints: [sc(285, 315), sc(615, 345), sc(945, 308), sc(1265, 348), sc(1605, 312)],
  },
  {
    id: 'sub_lava_sea',
    name: '深渊地壳岩浆暗海',
    startWidth: 6.0,
    endWidth: 16.0,
    style: 'lava',
    waypoints: [sc(325, 1135), sc(705, 1112), sc(1065, 1142), sc(1355, 1128), sc(1585, 1198)],
  },
];

const SUBTERRANEAN_FEATURES: WorldSpecialFeature[] = [
  { id: 'sub_yanyuan_vortex', kind: 'lava_sea', x: Math.round(1525 * K), y: Math.round(1142 * K), radius: 220, label: '无尽炎渊五重焚蚀火狱' },
  {
    id: 'sub_crust_rift',
    kind: 'rift',
    x: Math.round(785 * K),
    y: Math.round(1112 * K),
    points: [sc(385, 1085), sc(785, 1112), sc(1155, 1135)],
    label: '地煞罡风裂谷',
  },
  {
    id: 'sub_isolation_barrier',
    kind: 'barrier',
    x: Math.round(960 * K),
    y: Math.round(1335 * K),
    points: [sc(225, 1335), sc(1695, 1335)],
    label: '物理岩层止境（与九泉幽界阴阳隔离，掘地莫及）',
  },
];

const SUBTERRANEAN_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_sub_1', text: '浅 渊 · 暗 河 灵 窟', sub: '地下千至三千丈', x: Math.round(960 * K), y: Math.round(252 * K), size: 24, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_2', text: '中 渊 · 沉 陆 遗 墟', sub: '地下三千至万丈', x: Math.round(960 * K), y: Math.round(648 * K), size: 24, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_3', text: '深 渊 · 地 壳 裂 海', sub: '万丈以下熔岩暗海', x: Math.round(725 * K), y: Math.round(1055 * K), size: 23, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_4', text: '无 尽 炎 渊', sub: '五重概念焚蚀地心火狱', x: Math.round(1505 * K), y: Math.round(1025 * K), size: 22, kind: 'hazard', domain: '无尽炎渊' },
];

const SUBTERRANEAN_POIS: WorldPoi[] = [
  // LOD 1 (4)
  {
    id: 'sub_qian_yuan',
    name: '浅渊·暗河灵窟',
    shortName: '暗河灵窟',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 1,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'cave_abode',
    seal: '浅',
    tone: 'jade',
    x: Math.round(585 * K),
    y: Math.round(318 * K),
    danger: 52,
    desc: '地下千至三千丈钟乳溶洞与地下暗河网，伴生高阶灵石矿脉、阴煞晶窟与地火毒沼。',
    resources: ['高阶灵石矿', '阴煞晶'],
  },
  {
    id: 'sub_zhong_yuan',
    name: '中渊·沉陆遗墟',
    shortName: '沉陆遗墟',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 1,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'palace',
    seal: '中',
    tone: 'gold',
    x: Math.round(865 * K),
    y: Math.round(728 * K),
    danger: 76,
    desc: '地下三千至万丈太古板块崩裂沉埋之覆灭古国与仙城废墟，终年无光，神识受厚岩磁煞压制。',
  },
  {
    id: 'sub_shen_yuan',
    name: '深渊·地壳裂海',
    shortName: '地壳裂海',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 1,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'volcano_forge',
    seal: '深',
    tone: 'crimson',
    x: Math.round(725 * K),
    y: Math.round(1132 * K),
    danger: 88,
    desc: '地下万丈以下高压酷热岩浆暗海与地煞罡风裂谷，凡铁瞬熔。',
  },
  {
    id: 'sub_wujin_yanyuan',
    name: '无尽炎渊·地心火狱',
    shortName: '无尽炎渊',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'volcano_forge',
    seal: '禁',
    tone: 'crimson',
    x: Math.round(1515 * K),
    y: Math.round(1135 * K),
    danger: 95,
    desc: '九渊地脉最深处的五重概念焚蚀火狱，进口覆有上古火眼封禁，非元婴且无辟火异宝者莫近。',
    resources: ['祝融神火', '地心源晶'],
    aliases: ['无尽炎渊', '地心火狱'],
  },
  // LOD 2 (6)
  {
    id: 'sub_qianji_guishi',
    name: '千机诡市',
    shortName: '千机诡市',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'market',
    seal: '诡',
    tone: 'crimson',
    x: Math.round(1118 * K),
    y: Math.round(332 * K),
    danger: 64,
    desc: '神州通津都会正下方浅渊暗河中的魔道黑市总桩，万象森罗坊暗面，营黑渡、荒墟暗桩、买凶与秘闻。',
    factionNames: ['千机诡市'],
    targetPlane: 'surface',
    resources: ['黑市秘闻', '伪造路引'],
  },
  {
    id: 'sub_fumie_huangling',
    name: '覆灭古皇陵',
    shortName: '覆灭古皇陵',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'cave_abode',
    seal: '陵',
    tone: 'gold',
    x: Math.round(525 * K),
    y: Math.round(718 * K),
    danger: 74,
    desc: '沉埋中渊的太古王朝地宫皇陵，守陵石傀林立，暗藏前人坐化遗宝与失传秘典。',
  },
  {
    id: 'sub_chenlu_xiancheng',
    name: '沉陆古仙城',
    shortName: '沉陆古仙城',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'palace',
    seal: '城',
    tone: 'gold',
    x: Math.round(1182 * K),
    y: Math.round(735 * K),
    danger: 78,
    desc: '中渊板块塌陷吞没的上古洞天仙城废墟，残阵仍存，偶见荒墟暗桩入口。',
  },
  {
    id: 'sub_mangyan_ku',
    name: '盲眼异族窟',
    shortName: '盲眼异族窟',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'cave_abode',
    seal: '窟',
    tone: 'violet',
    x: Math.round(1465 * K),
    y: Math.round(698 * K),
    danger: 75,
    desc: '中渊幽暗岩窟中世代褪去双目、以听觉与磁煞辨物的地底异族聚落。',
  },
  {
    id: 'sub_shiling_chongchao',
    name: '噬灵虫巢',
    shortName: '噬灵虫巢',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'subterranean_site',
    rankLabel: '九渊地窟',
    glyph: 'cave_abode',
    seal: '虫',
    tone: 'crimson',
    x: Math.round(365 * K),
    y: Math.round(768 * K),
    danger: 80,
    desc: '中渊矿脉深处啃噬灵石与修士护体真元的噬灵虫巨巢，入渊者极忌惊动虫后。',
  },
  {
    id: 'sub_nanyan_portal',
    name: '南炎火山地火裂口',
    shortName: '地火裂口',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 2,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'portal_stele',
    seal: '口',
    tone: 'crimson',
    x: Math.round(1485 * K),
    y: Math.round(305 * K),
    danger: 82,
    desc: '连通表界南炎外弧活火山链与九渊地心火狱的垂直地脉裂井，劫灰神祠与烬天教盘踞于上。',
    targetPlane: 'surface',
  },
  // LOD 3：无尽炎渊五重概念焚蚀圈 (5)
  {
    id: 'sub_flame_red',
    name: '炎渊·赤焰层',
    shortName: '赤焰层',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'volcano_forge',
    seal: '赤',
    tone: 'crimson',
    x: Math.round(1345 * K),
    y: Math.round(1062 * K),
    danger: 78,
    desc: '无尽炎渊第一重：酷烈灼肉，火毒攻心致狂躁嗜杀，金丹修士勉强涉足边缘。',
  },
  {
    id: 'sub_flame_white',
    name: '炎渊·白焰层',
    shortName: '白焰层',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'volcano_forge',
    seal: '白',
    tone: 'gold',
    x: Math.round(1418 * K),
    y: Math.round(1108 * K),
    danger: 86,
    desc: '无尽炎渊第二重：炽白高温蚀穿阵纹，熔金毁器。',
  },
  {
    id: 'sub_flame_cyan',
    name: '炎渊·青焰层',
    shortName: '青焰层',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'volcano_forge',
    seal: '青',
    tone: 'jade',
    x: Math.round(1488 * K),
    y: Math.round(1152 * K),
    danger: 92,
    desc: '无尽炎渊第三重：超越凡铁承受之限，直接焚解周天灵气与护体真元。',
  },
  {
    id: 'sub_flame_black',
    name: '炎渊·黑焰层',
    shortName: '黑焰层',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'volcano_forge',
    seal: '黑',
    tone: 'violet',
    x: Math.round(1568 * K),
    y: Math.round(1192 * K),
    danger: 96,
    desc: '无尽炎渊第四重：焦黑火浪扭曲空间，无视皮囊直灼紫府元神，烬天教所盗黑焰源出于此。',
  },
  {
    id: 'sub_flame_void',
    name: '炎渊·虚无火核',
    shortName: '虚无火核',
    plane: 'subterranean',
    domain: '无尽炎渊',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'vortex',
    seal: '核',
    tone: 'crimson',
    x: Math.round(1648 * K),
    y: Math.round(1228 * K),
    danger: 100,
    desc: '无尽炎渊第五重地心至高火源，将寿数、记忆与存在痕迹从根源蒸发抹去，合体大能亦不敢轻触。',
  },
];

const SUBTERRANEAN_WATER_CYCLE: VectorLayerSegment[] = [
  {
    id: 'sub_wc_vein',
    label: '地底暗河与地火脉络',
    kind: 'water_yang',
    fromId: 'sub_qian_yuan',
    toId: 'sub_qianji_guishi',
    waypoints: [sc(585, 318), sc(865, 328), sc(1118, 332), sc(1485, 305)],
    note: '诸洲百川潜流与矿脉灵泉于浅渊交织成暗河商道。',
  },
];

const SUBTERRANEAN_TRANSIT_ARRAYS: VectorLayerSegment[] = [
  {
    id: 'sub_arr_black',
    label: '千机诡市 ⇄ 沉陆古仙城（荒墟暗桩网）',
    kind: 'array_black',
    fromId: 'sub_qianji_guishi',
    toId: 'sub_chenlu_xiancheng',
    waypoints: [sc(1118, 332), sc(1148, 535), sc(1182, 735)],
    dashed: true,
    note: '隐匿于浅渊诡市与中渊地窟之间的黑市潜渡暗桩。',
  },
];

// ============================================================================
// 第四重 · 九泉幽界（underworld · 3200 × 2400 无日冥界方幅）
// ============================================================================

const UNDERWORLD_PLATES: WorldLandPlate[] = [
  makePlate('uw_rift_shore', '浅滩阴阳缝隙', '黄泉古迹', 'underworld_rift', 501, [
    sc(205, 225),
    sc(575, 205),
    sc(695, 375),
    sc(615, 555),
    sc(295, 575),
    sc(195, 405),
  ]),
  makePlate('uw_west_bank', '忘川西岸·枉死残城', '黄泉古迹', 'underworld_bank', 502, [
    sc(245, 705),
    sc(675, 675),
    sc(745, 925),
    sc(645, 1195),
    sc(285, 1215),
    sc(215, 965),
  ]),
  makePlate('uw_huangquan_core', '黄泉古迹·九曲冥渡', '黄泉古迹', 'underworld_core', 503, [
    sc(955, 385),
    sc(1385, 345),
    sc(1715, 475),
    sc(1745, 915),
    sc(1585, 1215),
    sc(1155, 1235),
    sc(945, 995),
    sc(995, 685),
  ]),
];

const UNDERWORLD_RIDGE_PEAKS: AtlasRidgePeak[] = generateAtlasRidgePeaks(
  'underworld',
  [
    { pts: [[1025, 475], [1225, 425], [1425, 455]], count: 22, size: 0.96, minH: -0.05 },
    { pts: [[1525, 565], [1645, 705], [1675, 925]], count: 24, size: 1.06, minH: -0.05 },
    { pts: [[315, 785], [415, 905], [355, 1085]], count: 20, size: 0.9, minH: -0.05 },
  ],
  37,
);

const UNDERWORLD_PEAKS: MountainPeak[] = toLegacyMountainPeaks(UNDERWORLD_RIDGE_PEAKS, 'mist');

const UNDERWORLD_FORESTS: AtlasForestSpot[] = [
  { x: Math.round(1125 * K), y: Math.round(625 * K), count: 26, spread: Math.round(76 * K) },
  { x: Math.round(445 * K), y: Math.round(985 * K), count: 20, spread: Math.round(62 * K) },
];

const UNDERWORLD_DOMAIN_BORDERS: AtlasDomainBorder[] = [
  { id: 'uw_border_core', tone: 'violet', points: [sc(985, 445), sc(1665, 515), sc(1685, 1145), sc(1015, 1145)] },
  { id: 'uw_border_city', tone: 'rose', points: [sc(285, 745), sc(645, 745), sc(665, 1125), sc(295, 1135)] },
];

const UNDERWORLD_COMPASS_SPOTS: AtlasCompassSpot[] = [{ x: Math.round(1725 * K), y: Math.round(235 * K), r: Math.round(42 * K) }];

const UNDERWORLD_WAVE_SPOTS: Point2D[] = [
  sc(665, 425),
  sc(815, 575),
  sc(862, 785),
  sc(845, 1015),
  sc(915, 1265),
  sc(185, 1285),
];

const UNDERWORLD_RIVERS: WorldRiver[] = [
  {
    id: 'uw_wangchuan',
    name: '万里忘川冥海',
    startWidth: 16.0,
    endWidth: 38.0,
    style: 'underworld',
    waypoints: [sc(390, 145), sc(615, 365), sc(825, 595), sc(868, 845), sc(842, 1085), sc(935, 1345)],
  },
  {
    id: 'uw_drain_vein',
    name: '井底跨界排浊冥脉（远注朔北归墟）',
    startWidth: 4.5,
    endWidth: 9.0,
    style: 'underworld',
    waypoints: [sc(1525, 985), sc(1625, 1095), sc(1725, 1205), sc(1815, 1295)],
  },
];

const UNDERWORLD_FEATURES: WorldSpecialFeature[] = [
  { id: 'uw_flower_miasma', kind: 'miasma', x: Math.round(1095 * K), y: Math.round(615 * K), radius: 145, label: '唤名花原血色彼岸花海' },
  { id: 'uw_wells_vortex', kind: 'vortex', x: Math.round(1485 * K), y: Math.round(912 * K), radius: 105, label: '九口倒悬轮回井岁序罡风' },
  {
    id: 'uw_entry_rift',
    kind: 'rift',
    x: Math.round(355 * K),
    y: Math.round(215 * K),
    points: [sc(285, 178), sc(355, 215), sc(425, 252)],
    label: '巫山天河沉水虚瀑切入口',
  },
];

const UNDERWORLD_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_uw_rift', text: '浅 滩 · 阴 阳 缝 隙', sub: '掘穿九渊莫及 · 唯借虚瀑荒渡滑入', x: Math.round(415 * K), y: Math.round(345 * K), size: 19, kind: 'stratum', domain: '黄泉古迹' },
  { id: 'ins_uw_river', text: '万 里 忘 川 冥 海', sub: '天河载命沉水倾落化铅汞重水', x: Math.round(845 * K), y: Math.round(925 * K), size: 22, kind: 'sea', domain: '黄泉古迹' },
  { id: 'ins_uw_city', text: '枉 死 残 城', x: Math.round(465 * K), y: Math.round(965 * K), size: 20, kind: 'subregion', domain: '黄泉古迹' },
  { id: 'ins_uw_core', text: '黄 泉 古 迹', sub: '太古阴司坍缩核心 · 大梦纱幔双相', x: Math.round(1355 * K), y: Math.round(545 * K), size: 26, kind: 'continent', domain: '黄泉古迹' },
];

const UNDERWORLD_POIS: WorldPoi[] = [
  // LOD 1 (4)
  {
    id: 'uw_yinyang_rift',
    name: '阴阳缝隙暗渡',
    shortName: '阴阳缝隙',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 1,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'portal_stele',
    seal: '隙',
    tone: 'violet',
    x: Math.round(355 * K),
    y: Math.round(258 * K),
    danger: 68,
    desc: '连接阳世巫山天河沉水虚瀑与古祠荒渡的阴阳断层切入口，掘穿九渊地脉亦莫能及。',
    targetPlane: 'surface',
  },
  {
    id: 'uw_wangchuan_sea',
    name: '万里忘川冥海',
    shortName: '忘川冥海',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 1,
    rank: 'underworld_site',
    rankLabel: '幽界古迹',
    glyph: 'boat',
    seal: '川',
    tone: 'violet',
    x: Math.round(848 * K),
    y: Math.round(745 * K),
    danger: 82,
    desc: '承接天河载命沉水倾落化作的铅汞重水冥海，蚀骨沉宝，唯有幽帆渡船与梦莲庇护可涉。',
  },
  {
    id: 'uw_huangquan_guji',
    name: '黄泉古迹·九曲冥渡',
    shortName: '黄泉古迹',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'bridge',
    seal: '禁',
    tone: 'crimson',
    x: Math.round(1235 * K),
    y: Math.round(768 * K),
    danger: 92,
    desc: '坍缩沉眠之太古地府核心，表里双相：晚棠摇引魂铃撑开三丈大梦纱幔巡渡时，绝境显化紫晶花海与白玉奈何净土。',
    companionNames: ['晚棠'],
    resources: ['遗梦魂晶', '孟婆汤原浆'],
    aliases: ['黄泉古迹'],
  },
  {
    id: 'uw_wanzhang_shimen',
    name: '万丈亘古石门',
    shortName: '亘古石门',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 1,
    rank: 'forbidden_zone',
    rankLabel: '独立禁地',
    glyph: 'portal_stele',
    seal: '门',
    tone: 'crimson',
    x: Math.round(1665 * K),
    y: Math.round(812 * K),
    danger: 99,
    desc: '黄泉古迹尽头紧闭的万丈亘古石门，封存太古森罗地府全盛权柄，令阴世坍缩至今。',
  },
  // LOD 2 (6)
  {
    id: 'uw_fengyuelou',
    name: '忘川风月楼',
    shortName: '忘川风月楼',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'boat',
    seal: '楼',
    tone: 'rose',
    x: Math.round(525 * K),
    y: Math.round(405 * K),
    danger: 58,
    desc: '游弋于浅滩阴阳缝隙水雾中的销金画舫与渡厄幽帆秘宗，不收灵石凡金，唯收真实记忆作资。',
    factionNames: ['忘川风月楼'],
  },
  {
    id: 'uw_wangsi_cancheng',
    name: '枉死残城',
    shortName: '枉死残城',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'underworld_site',
    rankLabel: '幽界古迹',
    glyph: 'palace',
    seal: '城',
    tone: 'violet',
    x: Math.round(455 * K),
    y: Math.round(878 * K),
    danger: 72,
    desc: '忘川西岸历朝滞留亡魂聚居的残破阴城，阴风呜咽、孤灯点点。',
  },
  {
    id: 'uw_yinsi_jiuya',
    name: '断折阴司旧衙',
    shortName: '阴司旧衙',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'underworld_site',
    rankLabel: '幽界古迹',
    glyph: 'tower',
    seal: '衙',
    tone: 'gold',
    x: Math.round(585 * K),
    y: Math.round(1055 * K),
    danger: 76,
    desc: '忘川岸畔太古阴司崩毁残留的旧日判官衙署废墟，偶存死籍残页。',
  },
  {
    id: 'uw_huanming_huayuan',
    name: '外域·唤名花原',
    shortName: '唤名花原',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'herb_hut',
    seal: '花',
    tone: 'crimson',
    x: Math.round(1095 * K),
    y: Math.round(615 * K),
    danger: 82,
    desc: '黄泉古迹第一重诡域：灰雾化亲故之声贴耳唤名，应声回首者真名剥落、生魂当场化作殷红彼岸花。',
    aliases: ['黄泉古迹·唤名花原', '唤名花原'],
  },
  {
    id: 'uw_wangchuan_duanqiao',
    name: '中枢·忘川断桥（彼岸提灯人）',
    shortName: '忘川断桥',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'bridge',
    seal: '桥',
    tone: 'jade',
    x: Math.round(1178 * K),
    y: Math.round(812 * K),
    danger: 84,
    desc: '黄泉古迹第二重中枢：崩断奈何石桥横跨铅汞冥水，正道守界者【彼岸提灯人】巡渡缉夺舍、为晚棠护梦卫宿。',
    factionNames: ['彼岸提灯人'],
    aliases: ['忘川断桥', '残魂断桥', '黄泉古迹·残魂断桥', '彼岸提灯人'],
  },
  {
    id: 'uw_taisu_hanquan',
    name: '内核·太素寒泉',
    shortName: '太素寒泉',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 2,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'spirit_well',
    seal: '莲',
    tone: 'jade',
    x: Math.round(1545 * K),
    y: Math.round(772 * K),
    danger: 95,
    desc: '天河本源清核汇成之澄澈寒泉，黄泉圣灵晚棠的九品水月净莲本体静浮泉心。',
    companionNames: ['晚棠'],
    aliases: ['太素寒泉', '黄泉古迹·太素寒泉'],
  },
  // LOD 3 (5)
  {
    id: 'uw_wangxiang_tai',
    name: '望乡台·孟婆石灶',
    shortName: '望乡台',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'peak_stage',
    seal: '台',
    tone: 'gold',
    x: Math.round(1295 * K),
    y: Math.round(858 * K),
    danger: 86,
    desc: '忘川断桥畔高台，石灶自沸孟婆汤原浆，饮之消心魔亦洗空半生道果。',
    resources: ['孟婆汤原浆'],
    aliases: ['望乡台', '黄泉古迹·望乡台'],
  },
  {
    id: 'uw_lunhui_jing',
    name: '九口倒悬轮回井',
    shortName: '轮回井区',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 3,
    rank: 'abyss_tier',
    rankLabel: '禁地内阶',
    glyph: 'spirit_well',
    seal: '井',
    tone: 'crimson',
    x: Math.round(1465 * K),
    y: Math.round(905 * K),
    danger: 92,
    desc: '黄泉内核外围九口倒悬古井，溢散拆解道行的岁序罡风，逢甲子大潮九井逆涌。',
    aliases: ['轮回井', '黄泉古迹·轮回井区'],
  },
  {
    id: 'uw_wujian_dao',
    name: '无间轮回道暗凿痕',
    shortName: '无间轮回道',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 3,
    rank: 'sect_seat',
    rankLabel: '三十宗门',
    glyph: 'sect_gate',
    seal: '魔',
    tone: 'crimson',
    x: Math.round(1395 * K),
    y: Math.round(998 * K),
    danger: 90,
    desc: '魔道巨擘【无间轮回道】潜入黄泉古井周边暗凿石井、妄图窃取太古阴司权柄的秘点。',
    factionNames: ['无间轮回道'],
    aliases: ['无间轮回道'],
  },
  {
    id: 'uw_paizhuo_mingmai',
    name: '井底跨界排浊冥脉',
    shortName: '排浊冥脉',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 3,
    rank: 'plane_portal',
    rankLabel: '跨界裂口',
    glyph: 'vortex',
    seal: '脉',
    tone: 'violet',
    x: Math.round(1635 * K),
    y: Math.round(1112 * K),
    danger: 94,
    desc: '轮回井底滤去魂怨真名之枯寂死水顺石门根底潜穿虚空、远注表界朔北【归墟】的跨界冥脉。',
    targetPlane: 'surface',
  },
  {
    id: 'uw_guishi_dangpu',
    name: '幽帆鬼市当铺',
    shortName: '鬼市当铺',
    plane: 'underworld',
    domain: '黄泉古迹',
    lod: 3,
    rank: 'corridor_post',
    rankLabel: '关津古驿',
    glyph: 'market',
    seal: '当',
    tone: 'gold',
    x: Math.round(425 * K),
    y: Math.round(485 * K),
    danger: 54,
    desc: '浅滩阴阳缝隙雾气间的鬼市旧当铺，走阴客以阳寿或残魂换取渡川舟引与避讳灯油。',
  },
];

const UNDERWORLD_WATER_CYCLE: VectorLayerSegment[] = [
  {
    id: 'uw_wc_flow',
    label: '天河沉水入忘川 ➔ 轮回井滤怨 ➔ 排浊冥脉直注归墟',
    kind: 'water_drain',
    fromId: 'uw_yinyang_rift',
    toId: 'uw_paizhuo_mingmai',
    waypoints: [sc(355, 258), sc(848, 745), sc(1178, 812), sc(1465, 905), sc(1635, 1112)],
    dashed: true,
    note: '三界太素水环之阴世段：滤去众生魂怨后潜穿虚空归于朔北归墟涤清。',
  },
];

const UNDERWORLD_TRANSIT_ARRAYS: VectorLayerSegment[] = [
  {
    id: 'uw_arr_ferry',
    label: '阴阳缝隙 ⇄ 忘川风月楼 ⇄ 忘川断桥（幽帆渡路）',
    kind: 'array_black',
    fromId: 'uw_yinyang_rift',
    toId: 'uw_wangchuan_duanqiao',
    waypoints: [sc(355, 258), sc(525, 405), sc(848, 745), sc(1178, 812)],
    dashed: true,
    note: '幽界无官设星枢，往来唯借风月楼渡厄幽帆或晚棠大梦纱幔引路。',
  },
];

// ============================================================================
// 四重乾坤总图字典与查询/动态地点融合 API
// ============================================================================

export const WORLD_ATLASES: Record<CosmosPlane, CosmosPlaneAtlas> = {
  sky: {
    plane: 'sky',
    title: '苍穹九霄',
    subtitle: '凌虚三至九万丈 · 上中下三重天宇星海卷',
    altitudeNote: '下霄万里云洋 · 中霄巡天星墟 · 上霄琉璃界膜',
    accessHint: '穿九天罡风带入下霄，借朔日天渊涟漪逆登中霄，入战场死寂黑孔达上霄。',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    defaultCamera: { cx: 1600, cy: 1200, zoom: 0.96 },
    plates: SKY_PLATES,
    peaks: SKY_PEAKS,
    ridgePeaks: SKY_RIDGE_PEAKS,
    forests: [],
    domainBorders: SKY_DOMAIN_BORDERS,
    compassSpots: SKY_COMPASS_SPOTS,
    waveSpots: [],
    rivers: SKY_RIVERS,
    features: SKY_FEATURES,
    inscriptions: SKY_INSCRIPTIONS,
    pois: SKY_POIS,
    waterCycleLayer: SKY_WATER_CYCLE,
    transitArrayLayer: SKY_TRANSIT_ARRAYS,
  },
  surface: {
    plane: 'surface',
    title: '山海表界',
    subtitle: '四海环抱 · 五域居中 · 两连两断皇舆全卷',
    altitudeNote: '五洲双陆悬于四海中央，北海永夜、西海潮音、东海龙眠、南海赤洋一览无余',
    accessHint: '北冥双陆隔北冥冰海相望，归墟独立坐落极北永夜海域；南炎高原南接百蛮雨林与千岛活火山弧。',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    defaultCamera: { cx: 1600, cy: 1200, zoom: 0.96 },
    plates: SURFACE_PLATES,
    peaks: SURFACE_PEAKS,
    ridgePeaks: SURFACE_RIDGE_PEAKS,
    forests: SURFACE_FORESTS,
    domainBorders: SURFACE_DOMAIN_BORDERS,
    compassSpots: SURFACE_COMPASS_SPOTS,
    waveSpots: SURFACE_WAVE_SPOTS,
    rivers: SURFACE_RIVERS,
    features: SURFACE_FEATURES,
    inscriptions: SURFACE_INSCRIPTIONS,
    pois: SURFACE_POIS,
    waterCycleLayer: SURFACE_WATER_CYCLE,
    transitArrayLayer: SURFACE_TRANSIT_ARRAYS,
  },
  subterranean: {
    plane: 'subterranean',
    title: '九渊地脉',
    subtitle: '诸洲万丈岩层之下 · 浅中深三重物理地底卷',
    altitudeNote: '物理地底与阴世九泉幽界严格隔离，入渊须携引路罗盘与定脉灵灯',
    accessHint: '浅渊暗河灵窟藏千机诡市，中渊埋沉陆遗墟，深渊南炎裂口直潜五重无尽炎渊。',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    defaultCamera: { cx: 1600, cy: 1200, zoom: 0.96 },
    plates: SUBTERRANEAN_PLATES,
    peaks: SUBTERRANEAN_PEAKS,
    ridgePeaks: SUBTERRANEAN_RIDGE_PEAKS,
    forests: [],
    domainBorders: SUBTERRANEAN_DOMAIN_BORDERS,
    compassSpots: SUBTERRANEAN_COMPASS_SPOTS,
    waveSpots: [],
    rivers: SUBTERRANEAN_RIVERS,
    features: SUBTERRANEAN_FEATURES,
    inscriptions: SUBTERRANEAN_INSCRIPTIONS,
    pois: SUBTERRANEAN_POIS,
    waterCycleLayer: SUBTERRANEAN_WATER_CYCLE,
    transitArrayLayer: SUBTERRANEAN_TRANSIT_ARRAYS,
  },
  underworld: {
    plane: 'underworld',
    title: '九泉幽界',
    subtitle: '太古阴司坍缩残界 · 忘川冥海与黄泉古迹卷',
    altitudeNote: '掘穿九渊地脉亦莫能及 · 唯借巫山天河沉水虚瀑或古祠荒渡阴阳缝隙滑入',
    accessHint: '浅滩缝隙游弋忘川风月楼，中层万里忘川冥海，核心黄泉古迹分花原、断桥、寒泉石门三阶。',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    defaultCamera: { cx: 1600, cy: 1200, zoom: 0.96 },
    plates: UNDERWORLD_PLATES,
    peaks: UNDERWORLD_PEAKS,
    ridgePeaks: UNDERWORLD_RIDGE_PEAKS,
    forests: UNDERWORLD_FORESTS,
    domainBorders: UNDERWORLD_DOMAIN_BORDERS,
    compassSpots: UNDERWORLD_COMPASS_SPOTS,
    waveSpots: UNDERWORLD_WAVE_SPOTS,
    rivers: UNDERWORLD_RIVERS,
    features: UNDERWORLD_FEATURES,
    inscriptions: UNDERWORLD_INSCRIPTIONS,
    pois: UNDERWORLD_POIS,
    waterCycleLayer: UNDERWORLD_WATER_CYCLE,
    transitArrayLayer: UNDERWORLD_TRANSIT_ARRAYS,
  },
};

export const ALL_WORLD_POIS: readonly WorldPoi[] = [
  ...SKY_POIS,
  ...SURFACE_POIS,
  ...SUBTERRANEAN_POIS,
  ...UNDERWORLD_POIS,
];

export function getPlaneAtlas(plane: CosmosPlane): CosmosPlaneAtlas {
  return WORLD_ATLASES[plane] ?? WORLD_ATLASES.surface;
}

function normalizePoiLookupKey(value: string): string {
  return String(value ?? '')
    .trim()
    .replace(/[\s·•\-—_：:／/|（）()]/gu, '');
}

export function matchesPoiName(poi: WorldPoi, query: string): boolean {
  const q = normalizePoiLookupKey(query);
  if (!q) return false;
  const candidates = [poi.name, poi.shortName, ...(poi.aliases ?? []), ...(poi.factionNames ?? [])]
    .map(normalizePoiLookupKey)
    .filter(Boolean);
  return candidates.some(c => c === q || c.includes(q) || q.includes(c));
}

export function findWorldPoiByName(
  query: string,
  plane?: CosmosPlane,
  extraPois?: readonly WorldPoi[],
): WorldPoi | undefined {
  const pool = extraPois
    ? [...(plane ? getPlaneAtlas(plane).pois : ALL_WORLD_POIS), ...extraPois]
    : plane
      ? getPlaneAtlas(plane).pois
      : ALL_WORLD_POIS;
  const q = normalizePoiLookupKey(query);
  if (!q) return undefined;

  const exact = pool.find(poi =>
    [poi.id, poi.name, poi.shortName, ...(poi.aliases ?? []), ...(poi.factionNames ?? [])].some(
      cand => normalizePoiLookupKey(cand) === q,
    ),
  );
  if (exact) return exact;

  return pool.find(poi => matchesPoiName(poi, query));
}

function findPlatesForDomain(atlas: CosmosPlaneAtlas, domain: string): WorldLandPlate[] {
  const matched = atlas.plates.filter(p => p.domain === domain);
  if (matched.length > 0) return matched;
  if (atlas.plane === 'surface') {
    if (/北冥|永夜|雪线|归墟/.test(domain)) {
      return atlas.plates.filter(p => p.id === 'beiming_south' || p.id === 'beiming_north');
    }
    if (/赤金|潮音|西庚|碎金/.test(domain)) {
      return atlas.plates.filter(p => p.id === 'xigeng');
    }
    if (/南炎|雷暴|炎渊/.test(domain)) {
      return atlas.plates.filter(p => p.id === 'nanyan_main');
    }
    if (/东苍|苍茫|龙眠|蓬莱|神木/.test(domain)) {
      return atlas.plates.filter(p => p.id === 'dongcang');
    }
  }
  return atlas.plates.length > 0 ? [atlas.plates[0]] : [];
}

function placeDeterministicallyInsidePlate(plane: CosmosPlane, name: string, plate: WorldLandPlate): Point2D {
  const { minX, maxX, minY, maxY } = plate.bbox;
  const spanX = Math.max(20, maxX - minX);
  const spanY = Math.max(20, maxY - minY);
  const padX = Math.min(spanX * 0.14, 48);
  const padY = Math.min(spanY * 0.14, 42);

  let polyFallback: Point2D | null = null;
  for (let attempt = 0; attempt < 32; attempt++) {
    const ux = fnv1aUnit(name, 101 + attempt * 7);
    const uy = fnv1aUnit(name, 307 + attempt * 11);
    const x = minX + padX + ux * Math.max(8, spanX - padX * 2);
    const y = minY + padY + uy * Math.max(8, spanY - padY * 2);
    if (pointInPolygon(x, y, plate.polygon)) {
      const pt: Point2D = [Math.round(x), Math.round(y)];
      if (evalPlaneHeight(plane, pt[0], pt[1]) > 0.02) {
        return pt;
      }
      if (!polyFallback) polyFallback = pt;
    }
  }
  if (polyFallback) return polyFallback;

  let cx = 0;
  let cy = 0;
  for (const [px, py] of plate.basePoints) {
    cx += px;
    cy += py;
  }
  const n = Math.max(1, plate.basePoints.length);
  return [Math.round(cx / n), Math.round(cy / n)];
}

export type DynamicWorldLocationSource = Pick<SchemaType, '地点库'> & {
  本尊?: Pick<SchemaType['本尊'], '行踪'>;
  世界地图?: SchemaType['世界地图'];
  $地图锚点?: Record<string, string>;
};

function collectWorldMapComponents(state: DynamicWorldLocationSource | null | undefined): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>();
  const ensure = (id: string) => {
    let set = adjacency.get(id);
    if (!set) {
      set = new Set<string>();
      adjacency.set(id, set);
    }
    return set;
  };

  for (const [rawId, entry] of Object.entries(state?.世界地图 ?? {})) {
    const id = String(rawId ?? '').trim();
    if (!id || MACRO_DOMAIN_NAMES.has(id)) continue;
    const set = ensure(id);
    for (const rawNext of entry?.connections ?? []) {
      const next = String(rawNext ?? '').trim();
      if (!next || next === id || MACRO_DOMAIN_NAMES.has(next)) continue;
      set.add(next);
      ensure(next).add(id);
    }
  }

  const currentRegion = String(state?.本尊?.行踪?.当前区域 ?? '').trim();
  if (currentRegion && !MACRO_DOMAIN_NAMES.has(currentRegion)) {
    const curSet = ensure(currentRegion);
    for (const rawChan of state?.本尊?.行踪?.可用通道 ?? []) {
      const next = String(rawChan ?? '').trim();
      if (!next || next === currentRegion || MACRO_DOMAIN_NAMES.has(next)) continue;
      curSet.add(next);
      ensure(next).add(currentRegion);
    }
  }

  const componentByNode = new Map<string, Set<string>>();
  for (const node of adjacency.keys()) {
    if (componentByNode.has(node)) continue;
    const comp = new Set<string>();
    const queue = [node];
    comp.add(node);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const next of adjacency.get(cur) ?? []) {
        if (!comp.has(next)) {
          comp.add(next);
          queue.push(next);
        }
      }
    }
    for (const member of comp) {
      componentByNode.set(member, comp);
    }
  }

  return componentByNode;
}

/**
 * 将存档 `地点库` 中不在静态名录内的自定义地点，按确定性 FNV-1a 哈希融合进对应界域的大域多边形内部。
 * 同一局部连通簇若已锚定到静态宏观地标则不再拆分洒满全洲；未知自定义连通簇最多仅聚合为 1 个宏观代表点位。
 */
export function mergeDynamicWorldLocations(
  plane: CosmosPlane,
  state: DynamicWorldLocationSource | null | undefined,
): WorldPoi[] {
  const atlas = getPlaneAtlas(plane);
  const merged: WorldPoi[] = [...atlas.pois];
  const locationLib = state?.地点库;
  if (!locationLib) return merged;

  const currentRegion = String(state?.本尊?.行踪?.当前区域 ?? '').trim();
  const componentByNode = collectWorldMapComponents(state);
  const emittedComponents = new Set<Set<string>>();

  const staticAnchoredComponents = new Set<Set<string>>();
  for (const comp of new Set(componentByNode.values())) {
    for (const member of comp) {
      if (findWorldPoiByName(member)) {
        staticAnchoredComponents.add(comp);
        break;
      }
    }
  }

  const orderedNames = Object.keys(locationLib).sort((a, b) => {
    if (a === currentRegion) return -1;
    if (b === currentRegion) return 1;
    return a.localeCompare(b, 'zh-Hans-CN');
  });

  for (const rawName of orderedNames) {
    const entry = locationLib[rawName];
    const name = String(rawName ?? '').trim();
    if (!name || !entry) continue;
    if (findWorldPoiByName(name)) continue;

    const comp = componentByNode.get(name);
    if (comp) {
      if (staticAnchoredComponents.has(comp)) continue;
      if (emittedComponents.has(comp)) continue;
      emittedComponents.add(comp);
    }

    const anchorDomain = String(state?.$地图锚点?.[name] ?? entry.域 ?? '').trim();
    const resolvedPlane = resolveCosmosPlane({
      region: name,
      domain: anchorDomain,
      desc: entry.特,
    });
    if (resolvedPlane !== plane) continue;

    const candidatePlates = findPlatesForDomain(atlas, anchorDomain || entry.域 || '神州');
    if (candidatePlates.length === 0) continue;
    const plateIndex = fnv1aHash(name, 19) % candidatePlates.length;
    const plate = candidatePlates[plateIndex];
    const [x, y] = placeDeterministicallyInsidePlate(plane, name, plate);
    const danger = Number.isFinite(Number(entry.危)) ? Number(entry.危) : 20;
    const clusterAliases = comp ? Array.from(comp).filter(member => member !== name) : [];

    merged.push({
      id: `dyn_${fnv1aHash(`${plane}:${name}`, 31).toString(36)}`,
      name,
      shortName: name.includes('·') ? name.split('·').slice(-1)[0] || name : name,
      plane,
      domain: anchorDomain || entry.域 || plate.domain,
      lod: name === currentRegion ? 2 : 3,
      rank: 'dynamic_location',
      rankLabel: '游历所录',
      glyph: inferMapGlyphId(name, entry.类, entry.特),
      seal: name === currentRegion ? '在' : danger >= 75 ? '危' : entry.类 === '宗门' ? '宗' : entry.类 === '秘境' ? '秘' : '游',
      tone: name === currentRegion ? 'jade' : danger >= 75 ? 'crimson' : 'gold',
      x,
      y,
      danger,
      desc: entry.特 || `${anchorDomain || plate.domain}一带游历所录地点。`,
      resources: Array.isArray(entry.资) ? [...entry.资] : [],
      ...(clusterAliases.length ? { aliases: clusterAliases } : {}),
      isDynamic: true,
    });
  }

  return merged;
}
