import { MACRO_DOMAIN_NAMES, resolveCosmosPlane, type CosmosPlane } from '../../灯火阑珊/map-system';
import type { SchemaType } from '../schema';

export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2000;

/** 与 landmark-glyphs.ts 严格对齐的 24 式国风微缩图章联合类型（零运行时耦合，Node ts-node 可独立测试） */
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
  rivers: WorldRiver[];
  features: WorldSpecialFeature[];
  inscriptions: RegionInscription[];
  pois: WorldPoi[];
  waterCycleLayer: VectorLayerSegment[];
  transitArrayLayer: VectorLayerSegment[];
}

// ================= 确定性几何与哈希工具（零 Math.random） =================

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
  const amp = amplitude ?? (basePoints.length > 6 ? 42 : 15);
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

function buildRidgeChain(
  waypoints: readonly Point2D[],
  spacing: number,
  scaleBase: number,
  variant: MountainPeak['variant'] = 'default',
  seed = 5,
): MountainPeak[] {
  const peaks: MountainPeak[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(2, Math.round(dist / spacing));
    for (let s = 0; s <= steps; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / steps;
      const jx = (coordHash(a[0] + s, b[1], seed) - 0.5) * spacing * 0.5;
      const jy = (coordHash(b[0], a[1] + s, seed + 4) - 0.5) * spacing * 0.5;
      const scale = scaleBase * (0.76 + coordHash(s, i, seed + 8) * 0.55);
      peaks.push({
        x: Math.round((a[0] + (b[0] - a[0]) * t + jx) * 10) / 10,
        y: Math.round((a[1] + (b[1] - a[1]) * t + jy) * 10) / 10,
        scale: Math.round(scale * 100) / 100,
        variant,
      });
    }
  }
  return peaks;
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
  if (/建木|神木|枯冢|古树|林海|花谷|遗誓林/.test(text)) return 'giant_tree';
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
  if (/台|阁|塔|楼|衙|府/.test(text)) return 'tower';
  return 'peak_stage';
}

// ============================================================================
// 第二重 · 山海表界（surface · 主视图 3200 × 2000）
// ============================================================================

const SURFACE_PLATES: WorldLandPlate[] = [
  // 1. 神州·浮黎本陆（独占已知陆域半壁）
  makePlate('shenzhou', '神州·浮黎本陆', '神州', 'central', 3, [
    [1180, 740],
    [1380, 680],
    [1620, 650],
    [1830, 710],
    [1980, 830],
    [2040, 980],
    [1970, 1130],
    [1810, 1210],
    [1610, 1240],
    [1420, 1230],
    [1280, 1160],
    [1190, 1020],
    [1135, 890],
  ]),
  // 2. 西庚·瀚海西洲 + 赤金走廊窄峡
  makePlate('xigeng', '西庚·瀚海西洲', '西庚', 'west', 9, [
    [560, 510],
    [790, 470],
    [980, 560],
    [1065, 740],
    [1155, 835],
    [1148, 905],
    [1035, 925],
    [940, 1020],
    [720, 1040],
    [540, 940],
    [485, 720],
  ]),
  makePlate('deadstar_isle', '死星盐陨铁碎陆', '潮音海', 'west', 91, [
    [190, 792],
    [244, 776],
    [258, 826],
    [204, 840],
  ]),
  // 3. 南炎·北段赤霞高原（借十万巫山陆连神州正南）
  makePlate('nanyan_main', '南炎·赤霞高原', '南炎', 'south', 15, [
    [1340, 1215],
    [1565, 1232],
    [1640, 1380],
    [1520, 1490],
    [1355, 1440],
    [1295, 1320],
  ]),
  // 南炎弦月千岛火山弧（18 座大小错落的岛链：10 座内环琉璃群岛 + 8 座外环沸海活火山岛）
  makePlate('ny_i1', '千岛琉璃湾·赤螺岛', '南炎', 'south', 201, [[1655, 1418], [1718, 1410], [1732, 1456], [1668, 1464]], 2, 10),
  makePlate('ny_i2', '千岛琉璃湾·流霞主岛', '南炎', 'south', 202, [[1726, 1438], [1792, 1430], [1808, 1484], [1738, 1492]], 2, 11),
  makePlate('ny_i3', '千岛琉璃湾·暖泉屿', '南炎', 'south', 203, [[1666, 1478], [1716, 1474], [1724, 1510], [1674, 1514]], 2, 8),
  makePlate('ny_i4', '千岛琉璃湾·珊瑚礁洲', '南炎', 'south', 204, [[1742, 1506], [1796, 1502], [1806, 1542], [1748, 1548]], 2, 9),
  makePlate('ny_i5', '千岛琉璃湾·碧涛岛', '南炎', 'south', 205, [[1816, 1464], [1882, 1456], [1898, 1504], [1828, 1512]], 2, 11),
  makePlate('ny_i6', '千岛琉璃湾·铸日外屿', '南炎', 'south', 206, [[1832, 1524], [1888, 1518], [1898, 1554], [1840, 1560]], 2, 9),
  makePlate('ny_i7', '千岛琉璃湾·翠螺礁', '南炎', 'south', 207, [[1896, 1484], [1938, 1478], [1946, 1510], [1904, 1516]], 2, 7),
  makePlate('ny_i8', '千岛琉璃湾·白沙洲', '南炎', 'south', 208, [[1602, 1476], [1648, 1470], [1656, 1506], [1608, 1512]], 2, 8),
  makePlate('ny_i9', '千岛琉璃湾·赤髓屿', '南炎', 'south', 209, [[1694, 1524], [1732, 1520], [1738, 1552], [1698, 1556]], 2, 7),
  makePlate('ny_i10', '千岛琉璃湾·云帆岛', '南炎', 'south', 210, [[1794, 1546], [1828, 1542], [1834, 1572], [1800, 1576]], 2, 7),
  makePlate('ny_v1', '外弧火山链·赤炉岛', '南炎', 'volcano', 211, [[1948, 1508], [2012, 1500], [2026, 1548], [1958, 1556]], 2, 10),
  makePlate('ny_v2', '外弧火山链·硫烟礁', '南炎', 'volcano', 212, [[1918, 1548], [1956, 1544], [1964, 1576], [1924, 1580]], 2, 7),
  makePlate('ny_v3', '外弧火山链·熔骨屿', '南炎', 'volcano', 213, [[2032, 1526], [2078, 1520], [2088, 1558], [2040, 1564]], 2, 8),
  makePlate('ny_v4', '外弧火山链·烬天主峰岛', '南炎', 'volcano', 214, [[2084, 1546], [2146, 1538], [2158, 1584], [2094, 1592]], 2, 10),
  makePlate('ny_v5', '外弧火山链·黑曜礁', '南炎', 'volcano', 215, [[2016, 1572], [2062, 1568], [2070, 1598], [2024, 1602]], 2, 7),
  makePlate('ny_v6', '外弧火山链·灰烬屿', '南炎', 'volcano', 216, [[2152, 1564], [2192, 1560], [2200, 1592], [2158, 1596]], 2, 7),
  makePlate('ny_v7', '外弧火山链·劫灰神祠岛', '南炎', 'volcano', 217, [[2196, 1566], [2242, 1560], [2250, 1598], [2202, 1604]], 2, 8),
  makePlate('ny_v8', '外弧火山链·地火末礁', '南炎', 'volcano', 218, [[2118, 1598], [2160, 1594], [2166, 1622], [2124, 1626]], 2, 6),

  // 4. 东苍·云梦浮洲 + 苍茫古径礁岛串 + 蓬莱幻海雾岛
  makePlate('dongcang', '东苍·云梦浮洲', '东苍', 'east', 31, [
    [2230, 860],
    [2420, 840],
    [2610, 960],
    [2730, 1130],
    [2690, 1265],
    [2520, 1285],
    [2355, 1185],
    [2225, 1020],
  ]),
  makePlate('cg_r1', '苍茫古径·断桥礁', '苍茫古径', 'east', 33, [[2085, 955], [2122, 948], [2128, 976], [2090, 980]], 2, 7),
  makePlate('cg_r2', '苍茫古径·青藤礁', '苍茫古径', 'east', 34, [[2152, 942], [2190, 938], [2195, 966], [2158, 970]], 2, 7),
  makePlate('pl_i1', '蓬莱幻海·蜃雾浮岛', '蓬莱幻海', 'east', 36, [[2460, 1420], [2518, 1412], [2526, 1455], [2468, 1460]], 2, 9),
  makePlate('pl_i2', '蓬莱幻海·碧霄雾屿', '蓬莱幻海', 'east', 37, [[2565, 1465], [2612, 1460], [2618, 1492], [2570, 1495]], 2, 8),

  // 5. 北冥·凛冬双陆（被北冥冰海分离，与永夜海域尽头归墟严格独立！）
  makePlate('beiming_south', '北冥南岸·暖湾半岛', '北冥', 'north', 41, [
    [1540, 645],
    [1640, 540],
    [1785, 485],
    [1915, 515],
    [1885, 595],
    [1790, 635],
    [1710, 685],
  ]),
  makePlate('hanyu_isle', '北冥·玄冰岛', '北冥', 'north', 42, [[1935, 535], [1982, 528], [1988, 565], [1942, 570]], 2, 7),
  makePlate('beiming_north', '北冥北岸·永夜冰封古陆', '北冥', 'ice', 45, [
    [1320, 285],
    [1580, 250],
    [1890, 255],
    [2120, 300],
    [2080, 390],
    [1860, 420],
    [1610, 410],
    [1365, 380],
  ]),
];

const SURFACE_PEAKS: MountainPeak[] = [
  ...buildRidgeChain([[545, 555], [530, 680], [548, 810], [585, 935], [665, 995]], 24, 0.68, 'snow', 5),
  ...buildRidgeChain([[990, 775], [1075, 805], [1150, 822]], 22, 0.48, 'default', 11),
  ...buildRidgeChain([[985, 945], [1070, 928], [1152, 918]], 22, 0.48, 'default', 17),
  ...buildRidgeChain([[1205, 775], [1285, 745], [1375, 740], [1455, 765]], 23, 0.72, 'snow', 23),
  ...buildRidgeChain([[1480, 785], [1585, 760], [1695, 768], [1785, 790]], 26, 0.56, 'default', 29),
  ...buildRidgeChain([[1515, 668], [1595, 650], [1675, 658], [1740, 682]], 20, 0.58, 'snow', 31),
  ...buildRidgeChain([[1240, 1115], [1325, 1175], [1425, 1205], [1525, 1212]], 22, 0.62, 'default', 37),
  ...buildRidgeChain([[1410, 1340], [1495, 1395], [1575, 1430]], 32, 0.52, 'fire', 41),
  { x: 1982, y: 1528, scale: 0.58, variant: 'fire' },
  { x: 2112, y: 1564, scale: 0.62, variant: 'fire' },
  { x: 2218, y: 1582, scale: 0.54, variant: 'fire' },
  ...buildRidgeChain([[1420, 320], [1620, 300], [1840, 307], [2020, 333]], 32, 0.58, 'snow', 47),
];

const SURFACE_RIVERS: WorldRiver[] = [
  {
    id: 'tianhe_main',
    name: '九曲天河主干',
    startWidth: 1.5,
    endWidth: 8.6,
    style: 'normal',
    waypoints: [
      [1275, 762],
      [1345, 815],
      [1315, 885],
      [1435, 905],
      [1485, 855],
      [1595, 885],
      [1645, 965],
      [1775, 955],
      [1885, 1015],
      [2015, 1005],
    ],
  },
  {
    id: 'tianhe_sink',
    name: '九曲天河·西南载命沉水支脉',
    startWidth: 3.0,
    endWidth: 4.8,
    style: 'underworld',
    waypoints: [
      [1435, 905],
      [1395, 1015],
      [1355, 1110],
      [1324, 1198],
    ],
  },
  { id: 'sz_n1', name: '北塞灵河', startWidth: 0.7, endWidth: 2.2, style: 'normal', waypoints: [[1540, 790], [1575, 845], [1595, 885]] },
  { id: 'sz_n2', name: '太岳清溪', startWidth: 0.7, endWidth: 2.4, style: 'normal', waypoints: [[1715, 805], [1745, 890], [1775, 955]] },
  { id: 'sz_s1', name: '关南素水', startWidth: 0.8, endWidth: 2.6, style: 'normal', waypoints: [[1565, 1135], [1620, 1050], [1645, 965]] },
  { id: 'sz_s2', name: '江南烟雨支脉', startWidth: 0.8, endWidth: 2.8, style: 'normal', waypoints: [[1720, 1165], [1810, 1095], [1885, 1015]] },
  { id: 'sz_s3', name: '东泽漕河', startWidth: 0.7, endWidth: 2.2, style: 'normal', waypoints: [[1825, 1140], [1915, 1125], [1982, 1105]] },
  { id: 'xg_r1', name: '雪岭融水河', startWidth: 0.9, endWidth: 2.8, style: 'normal', waypoints: [[585, 695], [685, 735], [785, 790], [835, 865]] },
  { id: 'xg_r2', name: '白虎溪', startWidth: 0.8, endWidth: 2.2, style: 'normal', waypoints: [[615, 875], [715, 895], [795, 935]] },
  { id: 'dc_r1', name: '建木西脉', startWidth: 0.9, endWidth: 3.0, style: 'normal', waypoints: [[2455, 1035], [2365, 1055], [2255, 1040]] },
  { id: 'dc_r2', name: '花谷青溪', startWidth: 0.9, endWidth: 2.8, style: 'normal', waypoints: [[2485, 1065], [2575, 1145], [2665, 1215]] },
];

const SURFACE_FEATURES: WorldSpecialFeature[] = [
  { id: 'guixu_vortex', kind: 'vortex', x: 1730, y: 132, radius: 92, label: '归墟无底海眼' },
  {
    id: 'eternal_night_tracks',
    kind: 'water_tracks',
    x: 1730,
    y: 206,
    points: [
      [1655, 260],
      [1730, 206],
      [1730, 144],
      [1805, 260],
    ],
    label: '永夜海底百道水蓝仙轨',
  },
  { id: 'beiming_floes', kind: 'floes', x: 1740, y: 456, radius: 240, label: '北冥冰海万载浮冰' },
  {
    id: 'suijinyuan_rift',
    kind: 'rift',
    x: 288,
    y: 812,
    points: [
      [272, 742],
      [292, 812],
      [278, 884],
    ],
    label: '碎金渊万丈剑峡',
  },
  { id: 'thunder_sea_storm', kind: 'storm', x: 2115, y: 1265, radius: 148, label: '雷暴海紫电沸海' },
  { id: 'shenmu_miasma', kind: 'miasma', x: 2385, y: 955, radius: 68, label: '神木枯冢灰瘴洼地' },
  { id: 'shiling_miasma', kind: 'miasma', x: 915, y: 855, radius: 92, label: '蚀灵死漠焚风区' },
];

const SURFACE_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_shenzhou', text: '神  州', sub: '浮黎本陆', x: 1635, y: 925, size: 30, kind: 'continent', domain: '神州' },
  { id: 'ins_xigeng', text: '西  庚', sub: '瀚海西洲', x: 765, y: 745, size: 25, kind: 'continent', domain: '西庚' },
  { id: 'ins_dongcang', text: '东  苍', sub: '云梦浮洲', x: 2495, y: 1095, size: 25, kind: 'continent', domain: '东苍' },
  { id: 'ins_nanyan', text: '南  炎', sub: '赤霞高原', x: 1475, y: 1355, size: 21, kind: 'continent', domain: '南炎' },
  { id: 'ins_beiming_s', text: '北 冥 半 岛', sub: '东北暖湾', x: 1745, y: 575, size: 16, kind: 'continent', domain: '北冥' },
  { id: 'ins_beiming_n', text: '永 夜 冰 封 古 陆', sub: '北冥朔北岸', x: 1725, y: 330, size: 17, kind: 'continent', domain: '北冥' },
  { id: 'ins_sea_bm', text: '北 冥 冰 海', x: 1735, y: 455, size: 15, kind: 'sea', domain: '北冥冰海' },
  { id: 'ins_sea_yn', text: '永 夜 海 域', x: 1725, y: 182, size: 15, kind: 'sea', domain: '永夜海域' },
  { id: 'ins_sea_cy', text: '潮 音 海', x: 385, y: 725, size: 17, kind: 'sea', domain: '潮音海' },
  { id: 'ins_sea_lb', text: '雷 暴 海', x: 2115, y: 1275, size: 16, kind: 'sea', domain: '雷暴海' },
  { id: 'ins_sea_pl', text: '蓬 莱 幻 海', x: 2465, y: 1375, size: 16, kind: 'sea', domain: '蓬莱幻海' },
  { id: 'ins_sea_lm', text: '龙 眠 海', x: 2925, y: 1025, size: 18, kind: 'sea', domain: '龙眠海' },
  { id: 'ins_outer_s', text: '茫 茫 赤 洋', x: 1560, y: 1745, size: 18, kind: 'outer', domain: '四海' },
  { id: 'ins_outer_w', text: '天 泣 洋 · 海图断绝', x: 175, y: 1120, size: 15, kind: 'outer', domain: '天泣洋' },
  { id: 'ins_outer_e', text: '无 尽 洋 · 琉璃迷海', x: 3010, y: 620, size: 15, kind: 'outer', domain: '无尽洋' },
  { id: 'ins_cor_cj', text: '赤金走廊', x: 1085, y: 872, size: 13, kind: 'corridor', minZoom: 1.15, domain: '赤金走廊' },
  { id: 'ins_cor_cm', text: '苍茫古径', x: 2135, y: 922, size: 13, kind: 'corridor', minZoom: 1.15, domain: '苍茫古径' },
  { id: 'ins_cor_xx', text: '雪 线', x: 1625, y: 635, size: 13, kind: 'corridor', minZoom: 1.15, domain: '雪线' },
  { id: 'ins_cor_lm', text: '龙眠海峡', x: 2775, y: 1085, size: 13, kind: 'corridor', minZoom: 1.25, domain: '龙眠海峡' },
  { id: 'ins_haz_sm', text: '蚀灵死漠', x: 915, y: 855, size: 14, kind: 'hazard', minZoom: 1.4, domain: '西庚' },
  { id: 'ins_sub_kl', text: '昆仑冰脊', x: 1315, y: 782, size: 13, kind: 'subregion', minZoom: 1.5, domain: '神州' },
  { id: 'ins_sub_ty', text: '太岳群山', x: 1620, y: 742, size: 13, kind: 'subregion', minZoom: 1.5, domain: '神州' },
  { id: 'ins_sub_sw', text: '塞外牧场', x: 1635, y: 710, size: 13, kind: 'subregion', minZoom: 1.65, domain: '神州' },
  { id: 'ins_sub_gz', text: '关中河谷', x: 1418, y: 852, size: 13, kind: 'subregion', minZoom: 1.65, domain: '神州' },
  { id: 'ins_sub_zy', text: '中原天河平原', x: 1665, y: 995, size: 13, kind: 'subregion', minZoom: 1.65, domain: '神州' },
  { id: 'ins_sub_jn', text: '江南泽国', x: 1865, y: 1135, size: 13, kind: 'subregion', minZoom: 1.65, domain: '神州' },
  { id: 'ins_sub_ws', text: '十万巫山', x: 1375, y: 1170, size: 13, kind: 'subregion', minZoom: 1.5, domain: '神州' },
  { id: 'ins_sub_tj', text: '天脊雪岭', x: 565, y: 745, size: 13, kind: 'subregion', minZoom: 1.5, domain: '西庚' },
  { id: 'ins_sub_qd', text: '千岛琉璃湾', x: 1815, y: 1435, size: 13, kind: 'subregion', minZoom: 1.45, domain: '南炎' },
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
    x: 1730,
    y: 132,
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
    x: 288,
    y: 812,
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
    x: 2385,
    y: 955,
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
    x: 2248,
    y: 1618,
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
    x: 1318,
    y: 1205,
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
    x: 575,
    y: 525,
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
    x: 2640,
    y: 1520,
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
    x: 1265,
    y: 755,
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
    x: 1345,
    y: 718,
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
    x: 1555,
    y: 695,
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
    x: 1645,
    y: 778,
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
    x: 1585,
    y: 878,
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
    x: 1495,
    y: 945,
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
    x: 1735,
    y: 935,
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
    x: 1855,
    y: 1005,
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
    x: 1938,
    y: 882,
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
    x: 1265,
    y: 1155,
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
    x: 1015,
    y: 865,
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
    x: 745,
    y: 825,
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
    x: 625,
    y: 785,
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
    x: 615,
    y: 605,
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
    x: 505,
    y: 845,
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
    x: 905,
    y: 925,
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
    x: 782,
    y: 702,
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
    x: 1465,
    y: 1295,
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
    x: 1756,
    y: 1462,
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
    x: 1862,
    y: 1492,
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
    x: 2112,
    y: 1564,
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
    x: 2216,
    y: 1582,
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
    x: 2145,
    y: 1225,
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
    x: 2475,
    y: 1015,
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
    x: 2498,
    y: 942,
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
    x: 2545,
    y: 1125,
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
    x: 2355,
    y: 1195,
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
    x: 2615,
    y: 1035,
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
    x: 2885,
    y: 1125,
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
    x: 1955,
    y: 548,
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
    x: 1835,
    y: 522,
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
    x: 1695,
    y: 350,
    danger: 64,
    desc: '北冥北岸永夜冰封古陆腹地，半年长昼玄冰映照天幕道痕、半年永夜极光横空，唯有苦修孤身涉冰原静悟。',
    aliases: ['长昼雪原'],
  },

  // ---- LOD 3：四大走廊海峡关津小驿、禁地内阶与五域风物细部（45处） ----
  // 雪线与极北归墟 (10)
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
    x: 1595,
    y: 672,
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
    x: 1665,
    y: 615,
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
    x: 1742,
    y: 562,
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
    x: 1732,
    y: 254,
    danger: 74,
    desc: '永夜冰封古陆最北端崩断绝壁，踏出此崖即入死灰天光笼罩的永夜海域。',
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
    x: 1728,
    y: 206,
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
    x: 1662,
    y: 146,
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
    x: 1724,
    y: 166,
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
    x: 1796,
    y: 124,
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
    x: 1515,
    y: 333,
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
    x: 1468,
    y: 367,
    danger: 76,
    desc: '北冥渊底宏大幽蓝冰窟，窟心太素灵池泛起金辉与星河倒影，乘黄瑞兽梦杳泠于玄茧中沉眠万载。',
    companionNames: ['梦杳泠'],
    aliases: ['封星冰窟'],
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
    x: 1148,
    y: 868,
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
    x: 1082,
    y: 855,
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
    x: 1095,
    y: 912,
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
    x: 1178,
    y: 1055,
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
    x: 2042,
    y: 968,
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
    x: 2128,
    y: 956,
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
    x: 2215,
    y: 948,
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
    x: 2175,
    y: 985,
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
    x: 2715,
    y: 1110,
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
    x: 2772,
    y: 1135,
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
    x: 2786,
    y: 1035,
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
    x: 2818,
    y: 1175,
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
    x: 332,
    y: 792,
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
    x: 315,
    y: 846,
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
    x: 274,
    y: 856,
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
    x: 266,
    y: 778,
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
    x: 222,
    y: 808,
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
    x: 2436,
    y: 992,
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
    x: 2402,
    y: 974,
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
    x: 2368,
    y: 938,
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
    x: 2354,
    y: 968,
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
    x: 2338,
    y: 932,
    danger: 94,
    desc: '建木排浊最深根源，生死界限彻底扭曲，孕育枯荣道果与远古树魔。',
  },
  // 九曲天河与五域风物细部 (13)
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
    x: 1812,
    y: 982,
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
    x: 1412,
    y: 942,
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
    x: 1356,
    y: 1126,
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
    x: 1228,
    y: 786,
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
    x: 1455,
    y: 868,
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
    x: 1915,
    y: 1102,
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
    x: 1528,
    y: 1326,
    danger: 22,
    desc: '南炎赤霞高原日出温汤圣泉，泉露能涤火毒、固阳元，由丹阳离火宫世代护持。',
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
    x: 1398,
    y: 1358,
    danger: 16,
    desc: '南炎北段膏腴红土高原层叠云上灵田，盛产赤壤灵芝与炎阳灵稻。',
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
    x: 1978,
    y: 1532,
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
    glyph: 'island' as never as MapGlyphId, // replaced below with 'herb_hut'
    seal: '雾',
    tone: 'jade',
    x: 2492,
    y: 1436,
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
    x: 2456,
    y: 1086,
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
    x: 564,
    y: 722,
    danger: 54,
    desc: '西庚天脊雪岭主脉深处的庚金矿洞，白帝刀城与西洲铸器宗师历代采炼星陨铁之所。',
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
    x: 1912,
    y: 586,
    danger: 24,
    desc: '寒玉京外海引航千灯法阵，破开北冥冰海浓雾与流冰暗礁，接引远航商船归港。',
  },
];

// Fix glyph on penglai_wudao explicitly to valid MapGlyphId
for (const poi of SURFACE_POIS) {
  if (poi.id === 'penglai_wudao') poi.glyph = 'herb_hut';
}

const SURFACE_WATER_CYCLE: VectorLayerSegment[] = [
  {
    id: 'wc_yang',
    label: '九曲天河阳水东润沧海',
    kind: 'water_yang',
    fromId: 'liusu_lingjing',
    toId: 'tongjin_senluo',
    waypoints: [
      [1265, 755],
      [1435, 905],
      [1645, 965],
      [1885, 1015],
      [2045, 1005],
      [2220, 1040],
    ],
    note: '前七曲横贯神州润养万城，七成澄澈阳水东出汇入四海。',
  },
  {
    id: 'wc_sink',
    label: '西南载命沉水滑入九泉幽界',
    kind: 'water_sink',
    fromId: 'yishui_fenliuya',
    toId: 'wushan_waterfall',
    waypoints: [
      [1435, 905],
      [1395, 1015],
      [1355, 1110],
      [1318, 1205],
    ],
    dashed: true,
    note: '三成载命沉水于西南天堑没入虚空裂隙，化作幽界万里忘川。',
  },
  {
    id: 'wc_drain',
    label: '诸海百川与黄泉排浊汇归墟',
    kind: 'water_drain',
    fromId: 'wushan_waterfall',
    toId: 'guixu',
    waypoints: [
      [1318, 1205],
      [1080, 1080],
      [1180, 560],
      [1520, 215],
      [1730, 132],
    ],
    dashed: true,
    note: '黄泉井底滤去魂怨的枯寂死水顺跨界冥脉远注朔北归墟，与八荒浊水同涤返清。',
  },
  {
    id: 'wc_return',
    label: '归墟甘渊先天真水逆哺流素',
    kind: 'water_return',
    fromId: 'guixu_ganyuan',
    toId: 'liusu_lingjing',
    waypoints: [
      [1796, 124],
      [1580, 210],
      [1365, 445],
      [1265, 755],
    ],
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
    waypoints: [[1585, 878], [1100, 710], [625, 785]],
    note: '巨型洲际星枢：耗上品灵石与虚空晶石，瞬息跨洲折跃。',
  },
  {
    id: 'arr_star_sz_ny',
    label: '大夏帝阙 ⇄ 丹阳离火宫（洲际星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'danyang_lihuo',
    waypoints: [[1585, 878], [1560, 1085], [1465, 1295]],
    note: '巨型洲际星枢：神州直跃南炎赤霞高原。',
  },
  {
    id: 'arr_star_sz_dc',
    label: '大夏帝阙 ⇄ 苍木龙吟阁（洲际星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'jianmu_longyin',
    waypoints: [[1585, 878], [2040, 825], [2475, 1015]],
    note: '巨型洲际星枢：神州跨越沧浪浅海直抵东苍建木。',
  },
  {
    id: 'arr_star_sz_bm',
    label: '大夏帝阙 ⇄ 寒玉京（北境主航星枢）',
    kind: 'array_star',
    fromId: 'daxia_dique',
    toId: 'hanyu_jing',
    waypoints: [[1585, 878], [1780, 690], [1955, 548]],
    note: '大夏与北冥寒玉京高阶跨洲折跃主线。',
  },
  // 关津官阵（中型）
  {
    id: 'arr_off_cj',
    label: '神州 ⇄ 折柳关（关津官阵）',
    kind: 'array_official',
    fromId: 'daxia_dique',
    toId: 'zheliuguan',
    waypoints: [[1585, 878], [1295, 868], [1015, 865]],
    note: '中型关津官阵：折跃约半个时辰，入阵须查验路引度牒与身家清白。',
  },
  {
    id: 'arr_off_cm',
    label: '通津都会 ⇄ 青藤关 ⇄ 眠龙拱门（关津官阵）',
    kind: 'array_official',
    fromId: 'tongjin_senluo',
    toId: 'mianlong_gongmen',
    waypoints: [[1855, 1005], [2215, 948], [2772, 1135]],
    note: '东苍与龙眠海峡要冲官阵，入东洋须验潮音玉牌。',
  },
  {
    id: 'arr_off_ny',
    label: '丹阳离火宫 ⇄ 千岛琉璃湾（关津官阵）',
    kind: 'array_official',
    fromId: 'danyang_lihuo',
    toId: 'liuliwan_yeshi',
    waypoints: [[1465, 1295], [1615, 1385], [1756, 1462]],
    note: '南炎高原至千岛暖洋官阵航线。',
  },
  // 荒墟暗桩（微型黑市潜渡）
  {
    id: 'arr_blk_1',
    label: '三岔口绿洲 ⇄ 沉沙古庭 ⇄ 通津地底诡市（荒墟暗桩）',
    kind: 'array_black',
    fromId: 'sanchakou_lvzhou',
    toId: 'tongjin_senluo',
    waypoints: [[905, 925], [1148, 868], [1480, 1065], [1855, 1005]],
    dashed: true,
    note: '微型荒墟暗桩：索价昂贵且落点偶有漂移，专供负罪修士与黑市走私潜渡避查。',
  },
  {
    id: 'arr_blk_2',
    label: '西南黑路 ⇄ 牵丝阁 ⇄ 烬天教（荒墟暗桩）',
    kind: 'array_black',
    fromId: 'nanyan_zousi_heilu',
    toId: 'hongshu_qiansi',
    waypoints: [[1178, 1055], [1685, 1350], [2112, 1564], [2355, 1195]],
    dashed: true,
    note: '绕过正道星枢与官阵稽查的魔道跨海暗桩网。',
  },
];

// ============================================================================
// 第一重 · 苍穹九霄（sky · 凌虚三至九万丈立体星海卷 3200 × 2000）
// ============================================================================

const SKY_PLATES: WorldLandPlate[] = [
  // 上霄：八至九万丈·琉璃界膜弧带
  makePlate('sky_upper_dome', '上霄·琉璃界膜', '天道裂隙', 'sky_upper', 301, [
    [320, 290],
    [1020, 165],
    [1600, 132],
    [2180, 165],
    [2880, 290],
    [2820, 520],
    [2120, 415],
    [1600, 388],
    [1080, 415],
    [380, 520],
  ]),
  // 中霄：五至八万丈·巡天星墟与太古战场弧带
  makePlate('sky_mid_starfield', '中霄·巡天星墟', '太古战场', 'sky_mid', 302, [
    [260, 740],
    [980, 620],
    [1600, 590],
    [2220, 620],
    [2940, 740],
    [2880, 1120],
    [2180, 1015],
    [1600, 985],
    [1020, 1015],
    [320, 1120],
  ]),
  // 下霄：三至五万丈·万里云洋与浮空古岛弧带
  makePlate('sky_lower_clouds', '下霄·万里云洋', '星陨废墟', 'sky_lower', 303, [
    [220, 1280],
    [960, 1180],
    [1600, 1150],
    [2240, 1180],
    [2980, 1280],
    [2920, 1740],
    [2160, 1660],
    [1600, 1640],
    [1040, 1660],
    [280, 1740],
  ]),
];

const SKY_PEAKS: MountainPeak[] = [
  ...buildRidgeChain([[520, 1460], [820, 1390], [1120, 1435]], 48, 0.65, 'mist', 61),
  ...buildRidgeChain([[2220, 1490], [2480, 1425], [2720, 1480]], 52, 0.7, 'crystal', 67),
  ...buildRidgeChain([[1240, 825], [1600, 775], [1960, 825]], 58, 0.62, 'crystal', 71),
];

const SKY_RIVERS: WorldRiver[] = [
  {
    id: 'sky_star_river',
    name: '中霄巡天星河',
    startWidth: 4.5,
    endWidth: 11.5,
    style: 'celestial',
    waypoints: [
      [360, 930],
      [920, 835],
      [1580, 805],
      [2260, 845],
      [2840, 945],
    ],
  },
  {
    id: 'sky_whale_current',
    name: '下霄雷鲸高空风帆航道',
    startWidth: 2.5,
    endWidth: 6.5,
    style: 'celestial',
    waypoints: [
      [1120, 1540],
      [1640, 1470],
      [2160, 1490],
      [2560, 1575],
    ],
  },
];

const SKY_FEATURES: WorldSpecialFeature[] = [
  {
    id: 'tianyuan_scar',
    kind: 'rift',
    x: 820,
    y: 1365,
    points: [
      [440, 1265],
      [790, 1365],
      [1140, 1455],
    ],
    label: '天渊三万里苍穹伤痕',
  },
  { id: 'sky_void_hole', kind: 'void_hole', x: 1605, y: 785, radius: 68, label: '太古战场中心死寂黑孔' },
  {
    id: 'tiandao_rift_fx',
    kind: 'rift',
    x: 1620,
    y: 255,
    points: [
      [1360, 235],
      [1620, 255],
      [1880, 228],
    ],
    label: '天道裂隙金色法则断纹',
  },
  {
    id: 'gangfeng_barrier',
    kind: 'barrier',
    x: 1600,
    y: 1730,
    points: [
      [260, 1755],
      [1020, 1690],
      [1600, 1675],
      [2180, 1690],
      [2940, 1755],
    ],
    label: '九天罡风层屏障',
  },
];

const SKY_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_sky_up', text: '上 霄 · 琉 璃 界 膜', sub: '凌虚八至九万丈', x: 1600, y: 315, size: 22, kind: 'stratum', domain: '天道裂隙' },
  { id: 'ins_sky_mid', text: '中 霄 · 巡 天 星 墟', sub: '凌虚五至八万丈', x: 1600, y: 905, size: 24, kind: 'stratum', domain: '太古战场' },
  { id: 'ins_sky_low', text: '下 霄 · 万 里 云 洋', sub: '凌虚三至五万丈', x: 1600, y: 1580, size: 24, kind: 'stratum', domain: '星陨废墟' },
  { id: 'ins_sky_wind', text: '九 天 罡 风 雷 海', x: 1600, y: 1815, size: 17, kind: 'hazard', domain: '天渊' },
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
    x: 785,
    y: 1365,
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
    x: 1215,
    y: 1390,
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
    x: 1605,
    y: 785,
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
    x: 1620,
    y: 255,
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
    x: 1715,
    y: 1410,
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
    x: 2495,
    y: 1525,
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
    x: 1035,
    y: 825,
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
    x: 2045,
    y: 795,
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
    x: 2375,
    y: 875,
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
    x: 2215,
    y: 318,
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
    x: 925,
    y: 1685,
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
    x: 685,
    y: 1445,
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
    x: 635,
    y: 1325,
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
    x: 515,
    y: 1278,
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
    x: 2045,
    y: 1475,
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
    x: 1605,
    y: 668,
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
    waypoints: [[785, 1365], [1160, 820], [1620, 255]],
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
    waypoints: [[925, 1685], [785, 1365], [1035, 825], [1605, 668], [1620, 255]],
    dashed: true,
    note: '登天逆阶路径：穿罡风入下霄，借朔日天渊涟漪登中霄，入寂静黑孔达上霄。',
  },
];

// ============================================================================
// 第三重 · 九渊地脉（subterranean · 万丈岩层下三重物理地底卷 3200 × 2000）
// ============================================================================

const SUBTERRANEAN_PLATES: WorldLandPlate[] = [
  // 浅渊·暗河灵窟（地下千至三千丈）
  makePlate('sub_shallow_band', '浅渊·暗河灵窟', '无尽炎渊', 'sub_shallow', 401, [
    [280, 260],
    [1220, 210],
    [2240, 225],
    [2920, 290],
    [2860, 665],
    [2060, 620],
    [1180, 645],
    [340, 675],
  ]),
  // 中渊·沉陆遗墟（地下三千至万丈）
  makePlate('sub_mid_band', '中渊·沉陆遗墟', '无尽炎渊', 'sub_mid', 402, [
    [260, 815],
    [1120, 775],
    [2140, 795],
    [2940, 845],
    [2880, 1265],
    [2080, 1235],
    [1160, 1250],
    [320, 1275],
  ]),
  // 深渊·地壳裂海（万丈以下）
  makePlate('sub_deep_band', '深渊·地壳裂海', '无尽炎渊', 'sub_deep', 403, [
    [300, 1385],
    [1260, 1365],
    [2080, 1390],
    [2040, 1790],
    [1180, 1815],
    [340, 1775],
  ]),
  // 无尽炎渊·地心火狱（东南直潜五重焰层）
  makePlate('sub_yanyuan_core', '无尽炎渊·地心火狱', '无尽炎渊', 'sub_lava', 404, [
    [2140, 1350],
    [2890, 1385],
    [2920, 1835],
    [2180, 1855],
    [2105, 1605],
  ]),
];

const SUBTERRANEAN_PEAKS: MountainPeak[] = [
  ...buildRidgeChain([[420, 560], [920, 520], [1480, 545], [2140, 525]], 64, 0.56, 'crystal', 81),
  ...buildRidgeChain([[520, 1140], [1180, 1095], [1860, 1135], [2540, 1105]], 68, 0.62, 'default', 83),
  ...buildRidgeChain([[2240, 1465], [2540, 1525], [2780, 1615]], 54, 0.68, 'fire', 89),
];

const SUBTERRANEAN_RIVERS: WorldRiver[] = [
  {
    id: 'sub_dark_river',
    name: '浅渊百川潜流暗河',
    startWidth: 2.5,
    endWidth: 7.5,
    style: 'subterranean',
    waypoints: [
      [380, 445],
      [940, 490],
      [1520, 435],
      [2120, 495],
      [2760, 440],
    ],
  },
  {
    id: 'sub_lava_sea',
    name: '深渊地壳岩浆暗海',
    startWidth: 6.0,
    endWidth: 16.0,
    style: 'lava',
    waypoints: [
      [460, 1620],
      [1120, 1585],
      [1760, 1635],
      [2260, 1615],
      [2640, 1720],
    ],
  },
];

const SUBTERRANEAN_FEATURES: WorldSpecialFeature[] = [
  { id: 'sub_yanyuan_vortex', kind: 'lava_sea', x: 2560, y: 1645, radius: 220, label: '无尽炎渊五重焚蚀火狱' },
  {
    id: 'sub_crust_rift',
    kind: 'rift',
    x: 1320,
    y: 1580,
    points: [
      [560, 1540],
      [1280, 1580],
      [1960, 1615],
    ],
    label: '地煞罡风裂谷',
  },
  { id: 'sub_isolation_barrier', kind: 'barrier', x: 1600, y: 1905, points: [[260, 1905], [2940, 1905]], label: '物理岩层止境（与九泉幽界阴阳隔离，掘地莫及）' },
];

const SUBTERRANEAN_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_sub_1', text: '浅 渊 · 暗 河 灵 窟', sub: '地下千至三千丈', x: 1600, y: 345, size: 24, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_2', text: '中 渊 · 沉 陆 遗 墟', sub: '地下三千至万丈', x: 1600, y: 925, size: 24, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_3', text: '深 渊 · 地 壳 裂 海', sub: '万丈以下熔岩暗海', x: 1180, y: 1505, size: 23, kind: 'stratum', domain: '无尽炎渊' },
  { id: 'ins_sub_4', text: '无 尽 炎 渊', sub: '五重概念焚蚀地心火狱', x: 2520, y: 1465, size: 22, kind: 'hazard', domain: '无尽炎渊' },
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
    x: 960,
    y: 445,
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
    x: 1420,
    y: 1035,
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
    x: 1180,
    y: 1615,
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
    x: 2545,
    y: 1635,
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
    x: 1855,
    y: 465,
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
    x: 845,
    y: 1025,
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
    x: 1960,
    y: 1045,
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
    x: 2445,
    y: 995,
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
    x: 565,
    y: 1095,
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
    x: 2495,
    y: 425,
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
    x: 2245,
    y: 1525,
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
    x: 2375,
    y: 1595,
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
    x: 2495,
    y: 1665,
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
    x: 2635,
    y: 1715,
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
    x: 2785,
    y: 1765,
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
    waypoints: [[960, 445], [1420, 465], [1855, 465], [2495, 425]],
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
    waypoints: [[1855, 465], [1905, 760], [1960, 1045]],
    dashed: true,
    note: '隐匿于浅渊诡市与中渊地窟之间的黑市潜渡暗桩。',
  },
];

// ============================================================================
// 第四重 · 九泉幽界（underworld · 太古阴司坍缩无日冥界卷 3200 × 2000）
// ============================================================================

const UNDERWORLD_PLATES: WorldLandPlate[] = [
  // 左上浅滩阴阳缝隙岸
  makePlate('uw_rift_shore', '浅滩阴阳缝隙', '黄泉古迹', 'underworld_rift', 501, [
    [240, 265],
    [980, 225],
    [1180, 465],
    [1040, 745],
    [420, 790],
    [215, 540],
  ]),
  // 中部忘川两岸：枉死残城与阴司旧衙岸带
  makePlate('uw_west_bank', '忘川西岸·枉死残城', '黄泉古迹', 'underworld_bank', 502, [
    [340, 960],
    [1120, 920],
    [1260, 1280],
    [1080, 1680],
    [410, 1715],
    [255, 1340],
  ]),
  // 东侧冥界核心：黄泉古迹（唤名花原 -> 望乡台 -> 轮回井 -> 太素寒泉与万丈石门）
  makePlate('uw_huangquan_core', '黄泉古迹·九曲冥渡', '黄泉古迹', 'underworld_core', 503, [
    [1540, 520],
    [2260, 445],
    [2890, 620],
    [2960, 1240],
    [2680, 1690],
    [1920, 1745],
    [1520, 1380],
    [1640, 940],
  ]),
];

const UNDERWORLD_PEAKS: MountainPeak[] = [
  ...buildRidgeChain([[1620, 660], [1920, 580], [2240, 610]], 58, 0.62, 'mist', 91),
  ...buildRidgeChain([[2540, 780], [2760, 960], [2820, 1280]], 62, 0.72, 'mist', 97),
  ...buildRidgeChain([[460, 1080], [640, 1240], [540, 1480]], 65, 0.56, 'mist', 101),
];

const UNDERWORLD_RIVERS: WorldRiver[] = [
  {
    id: 'uw_wangchuan',
    name: '万里忘川冥海',
    startWidth: 16.0,
    endWidth: 38.0,
    style: 'underworld',
    waypoints: [
      [560, 220],
      [960, 495],
      [1360, 785],
      [1440, 1120],
      [1385, 1485],
      [1520, 1865],
    ],
  },
  {
    id: 'uw_drain_vein',
    name: '井底跨界排浊冥脉（远注朔北归墟）',
    startWidth: 4.5,
    endWidth: 9.0,
    style: 'underworld',
    waypoints: [
      [2545, 1365],
      [2720, 1525],
      [2880, 1685],
      [3040, 1825],
    ],
  },
];

const UNDERWORLD_FEATURES: WorldSpecialFeature[] = [
  { id: 'uw_flower_miasma', kind: 'miasma', x: 1815, y: 845, radius: 135, label: '唤名花原血色彼岸花海' },
  { id: 'uw_wells_vortex', kind: 'vortex', x: 2495, y: 1265, radius: 95, label: '九口倒悬轮回井岁序罡风' },
  {
    id: 'uw_entry_rift',
    kind: 'rift',
    x: 560,
    y: 260,
    points: [
      [430, 210],
      [560, 260],
      [690, 310],
    ],
    label: '巫山天河沉水虚瀑切入口',
  },
];

const UNDERWORLD_INSCRIPTIONS: RegionInscription[] = [
  { id: 'ins_uw_rift', text: '浅 滩 · 阴 阳 缝 隙', sub: '掘穿九渊莫及 · 唯借虚瀑荒渡滑入', x: 645, y: 465, size: 19, kind: 'stratum', domain: '黄泉古迹' },
  { id: 'ins_uw_river', text: '万 里 忘 川 冥 海', sub: '天河载命沉水倾落化铅汞重水', x: 1360, y: 1280, size: 22, kind: 'sea', domain: '黄泉古迹' },
  { id: 'ins_uw_city', text: '枉 死 残 城', x: 760, y: 1345, size: 20, kind: 'subregion', domain: '黄泉古迹' },
  { id: 'ins_uw_core', text: '黄 泉 古 迹', sub: '太古阴司坍缩核心 · 大梦纱幔双相', x: 2260, y: 745, size: 26, kind: 'continent', domain: '黄泉古迹' },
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
    x: 560,
    y: 345,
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
    x: 1375,
    y: 1025,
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
    x: 2045,
    y: 1065,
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
    x: 2795,
    y: 1125,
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
    x: 845,
    y: 545,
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
    x: 745,
    y: 1215,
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
    x: 965,
    y: 1465,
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
    x: 1815,
    y: 845,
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
    x: 1965,
    y: 1125,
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
    x: 2585,
    y: 1065,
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
    x: 2155,
    y: 1185,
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
    x: 2445,
    y: 1255,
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
    x: 2335,
    y: 1385,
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
    x: 2745,
    y: 1545,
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
    x: 685,
    y: 665,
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
    waypoints: [[560, 345], [1375, 1025], [1965, 1125], [2445, 1255], [2745, 1545]],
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
    waypoints: [[560, 345], [845, 545], [1375, 1025], [1965, 1125]],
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
    defaultCamera: { cx: 1600, cy: 1020, zoom: 1.0 },
    plates: SKY_PLATES,
    peaks: SKY_PEAKS,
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
    subtitle: '西北高昂 · 东南碎展 · 两连两断五洲九海卷',
    altitudeNote: '已知仅占浩瀚山海三成，外围尽是海图断绝之未知重洋',
    accessHint: '五洲双陆居中，北冥南岸暖湾与北岸永夜古陆隔冰海相望，归墟独立坐落永夜海域尽头。',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    defaultCamera: { cx: 1620, cy: 960, zoom: 0.96 },
    plates: SURFACE_PLATES,
    peaks: SURFACE_PEAKS,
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
    defaultCamera: { cx: 1600, cy: 1040, zoom: 1.0 },
    plates: SUBTERRANEAN_PLATES,
    peaks: SUBTERRANEAN_PEAKS,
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
    defaultCamera: { cx: 1640, cy: 1020, zoom: 1.0 },
    plates: UNDERWORLD_PLATES,
    peaks: UNDERWORLD_PEAKS,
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
  const pool = extraPois ? [...(plane ? getPlaneAtlas(plane).pois : ALL_WORLD_POIS), ...extraPois] : plane ? getPlaneAtlas(plane).pois : ALL_WORLD_POIS;
  const q = normalizePoiLookupKey(query);
  if (!q) return undefined;

  // Exact match first, then substring match preferring shorter/more specific match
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
  // Map sea / border domains to their nearest relevant plate or fallback to central plate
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

function placeDeterministicallyInsidePlate(name: string, plate: WorldLandPlate): Point2D {
  const { minX, maxX, minY, maxY } = plate.bbox;
  const spanX = Math.max(20, maxX - minX);
  const spanY = Math.max(20, maxY - minY);
  const padX = Math.min(spanX * 0.14, 48);
  const padY = Math.min(spanY * 0.14, 42);

  // Up to 24 deterministic FNV-1a rejection samples inside the polygon
  for (let attempt = 0; attempt < 24; attempt++) {
    const ux = fnv1aUnit(name, 101 + attempt * 7);
    const uy = fnv1aUnit(name, 307 + attempt * 11);
    const x = minX + padX + ux * Math.max(8, spanX - padX * 2);
    const y = minY + padY + uy * Math.max(8, spanY - padY * 2);
    if (pointInPolygon(x, y, plate.polygon)) {
      return [Math.round(x), Math.round(y)];
    }
  }

  // Fallback to polygon vertex centroid (guaranteed near interior)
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

  // 先标记所有已包含静态 WorldPoi 匹配成员的局部连通簇（避免同城街巷/洞府内室被拆散撒满全洲）
  const staticAnchoredComponents = new Set<Set<string>>();
  for (const comp of new Set(componentByNode.values())) {
    for (const member of comp) {
      if (findWorldPoiByName(member)) {
        staticAnchoredComponents.add(comp);
        break;
      }
    }
  }

  // 若当前落点所属未知连通簇尚未被静态地标覆盖，优先将当前落点作为该簇唯一代表排在前面
  const orderedNames = Object.keys(locationLib).sort((a, b) => {
    if (a === currentRegion) return -1;
    if (b === currentRegion) return 1;
    return a.localeCompare(b, 'zh-Hans-CN');
  });

  for (const rawName of orderedNames) {
    const entry = locationLib[rawName];
    const name = String(rawName ?? '').trim();
    if (!name || !entry) continue;
    // Skip if already represented in static POIs across any plane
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
    const [x, y] = placeDeterministicallyInsidePlate(name, plate);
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
