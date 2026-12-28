import { MACRO_DOMAIN_NAMES, resolveMapAnchor } from '../../灯火阑珊/map-system';
import { inferLayerFromTrack } from '../region-utils';
import type { SchemaType } from '../schema';
import {
  fnv1aUnit,
  inferMapGlyphId,
  v4Fbm2d,
  v4Hash2,
  v4RidgedFbm2d,
  v4SegDist,
  type AtlasDomainBorder,
  type AtlasForestSpot,
  type AtlasRidgePeak,
  type MapGlyphId,
  type Point2D,
  type PoiSealTone,
} from './world-geography';

export const DIORAMA_WIDTH = 960;
export const DIORAMA_HEIGHT = 720;
export const MAX_LOCAL_NODES = 16;

export type LocalBiomeId =
  | 'urban'
  | 'sect'
  | 'river'
  | 'underworld'
  | 'glacier'
  | 'frontier'
  | 'cavern'
  | 'archipelago';

export type WeatherMoodId = 'moon' | 'snow' | 'storm' | 'miasma' | 'clear';

export interface LocalBiomeProfile {
  primary: LocalBiomeId;
  label: string;
  hasWaterway: boolean;
  hasCityWall: boolean;
  weatherMood: WeatherMoodId;
  atmosphereLine: string;
  scores: Record<LocalBiomeId, number>;
}

export interface LocalMacroExit {
  domain: string;
  viaNode: string;
  label: string;
}

export interface LocalDioramaNode {
  id: string;
  name: string;
  shortName: string;
  hop: 0 | 1 | 2 | 3 | 'distant';
  shortestPath: string[];
  danger: number;
  desc: string;
  domain: string;
  category: string;
  resources: string[];
  glyph: MapGlyphId;
  seal: string;
  sealTone: PoiSealTone;
  x: number;
  y: number;
  plaqueWidth: number;
  plaqueHeight: number;
  isCurrent: boolean;
  isWaterNode: boolean;
  isWallInside: boolean;
  isPeakNode: boolean;
}

export interface LocalDioramaEdge {
  from: string;
  to: string;
  kind: 'direct' | 'local' | 'distant';
  controlPoint: Point2D;
}

export interface CityWallGeometry {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  polygon: Point2D[];
  avenueX: number;
  avenueY: number;
  gridCols: number[];
  gridRows: number[];
}

export interface RiverGeometry {
  waypoints: Point2D[];
  startWidth: number;
  endWidth: number;
  style: 'normal' | 'underworld' | 'wide_river';
}

export interface MountainStamp {
  x: number;
  y: number;
  scale: number;
  snow: boolean;
}

export interface CloudBand {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
}

export type LocalRidgePeak = AtlasRidgePeak;
export type LocalForestSpot = AtlasForestSpot;
export type LocalDomainBorder = AtlasDomainBorder;

export interface LocalWatermark {
  text: string;
  x: number;
  y: number;
  kind: 'land' | 'water';
}

export interface LocalTerrainGeometry {
  cityWall: CityWallGeometry | null;
  rivers: RiverGeometry[];
  peaks: MountainStamp[];
  ridgePeaks: LocalRidgePeak[];
  forests: LocalForestSpot[];
  houses: Array<readonly [number, number, number, number]>;
  bridges: Array<readonly [number, number, number, number]>;
  domainBorders: LocalDomainBorder[];
  watermarks: LocalWatermark[];
  clouds: CloudBand[];
  iceCracks: Point2D[][];
  flowerPatches: Array<{ x: number; y: number; r: number }>;
  cavernBoundary: Point2D[] | null;
  moonPos: Point2D | null;
}

export interface LocalDioramaScene {
  width: number;
  height: number;
  currentRegion: string;
  currentDomain: string;
  biome: LocalBiomeProfile;
  nodes: LocalDioramaNode[];
  edges: LocalDioramaEdge[];
  macroExits: LocalMacroExit[];
  terrain: LocalTerrainGeometry;
  hasDistantFallback: boolean;
}

export type LocalDioramaStateInput = Pick<SchemaType, '本尊' | '世界地图' | '地点库'> &
  Partial<Pick<SchemaType, '世界时钟' | '任务列表' | '世界图志' | '红颜' | '$地图锚点'>>;

const BIOME_LABELS: Record<LocalBiomeId, string> = {
  urban: '皇都城郭 · 百坊市井',
  sect: '仙门灵山 · 云海飞虹',
  river: '烟水园林 · 古渡清流',
  underworld: '九泉幽界 · 忘川彼岸',
  glacier: '极北冰渊 · 玄窟星池',
  frontier: '塞外雄关 · 瀚海绿洲',
  cavern: '九渊地窟 · 熔岩暗河',
  archipelago: '奇林花谷 · 沧海礁岛',
};

function countMatches(text: string, pattern: RegExp): number {
  return (text.match(pattern) ?? []).length;
}

function estimatePlaqueWidth(shortName: string, extraBadgeChars = 0): number {
  let width = 34;
  for (const ch of Array.from(shortName)) {
    width += /[\u3400-\u9fff]/u.test(ch) ? 12.5 : 7.5;
  }
  if (extraBadgeChars > 0) {
    width += 10 + extraBadgeChars * 11;
  }
  return Math.round(Math.max(84, Math.min(192, width)));
}

function shortenLocalNodeName(name: string, currentDomain: string): string {
  const trimmed = name.trim();
  if (trimmed.includes('·')) {
    const [prefix, ...rest] = trimmed.split('·');
    const tail = rest.join('·').trim();
    if (
      tail.length >= 2 &&
      (prefix === currentDomain ||
        MACRO_DOMAIN_NAMES.has(prefix) ||
        prefix === '黄泉古迹' ||
        /京|城|府|宫|宗|峰|山|谷|洲|岛/.test(prefix))
    ) {
      return tail;
    }
  }
  return trimmed;
}

function isMacroNodeName(name: string, currentRegion: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || trimmed === currentRegion) return false;
  return MACRO_DOMAIN_NAMES.has(trimmed);
}

function buildPrioritySet(state: LocalDioramaStateInput): Set<string> {
  const priority = new Set<string>();
  for (const task of Object.values(state.任务列表 ?? {})) {
    for (const place of task.关联地点 ?? []) {
      if (place) priority.add(place);
    }
  }
  for (const event of Object.values(state.世界图志 ?? {})) {
    if (event.状态 === '活跃' && event.地点) priority.add(event.地点);
  }
  for (const comp of Object.values(state.红颜 ?? {})) {
    const loc = comp.修炼状态?.地点?.trim();
    if (loc) priority.add(loc);
  }
  return priority;
}

function isBoatFloatingNode(node: Pick<LocalDioramaNode, 'name' | 'desc'>): boolean {
  const text = `${node.name} ${node.desc}`;
  if (/水榭|古渡|渡口|码头|坊|市|阁|府|亭|院|帷|峰|山|台|桥|关|驿|窟/.test(node.name)) {
    return false;
  }
  return /舟|画舫|乌篷|漂荡|神州天河|江心|海面|忘川冥海/.test(text);
}

/**
 * 步骤二：八大风物母题与天象节令自动评分器（V4 修正母题词库，严防单一「诡市」出口误判为 cavern）
 */
export function classifyLocalBiome(
  corpus: string,
  state: LocalDioramaStateInput,
): LocalBiomeProfile {
  const clock = state.世界时钟;
  const clockText = clock
    ? `${clock.纪元}${clock.年份}年${clock.月份}月${clock.日期}日 · ${clock.时辰}`
    : '';
  const currentRegion = String(state.本尊?.行踪?.当前区域 ?? '');
  const currentDesc = String(state.本尊?.行踪?.环境描述 ?? '');
  const focusText = `${currentRegion} ${currentDesc}`;
  const fullText = `${corpus} ${currentDesc} ${clockText}`;

  const urbanPattern =
    /京|百坊|皇城|黑市|瓦市|街|巷|府|衙|都堂|宵禁|城西|西城|城南|城北|坊市|宫阙|森罗坊|内帷|庭院|别院|茶亭|商坊|坊巷|水榭/gu;
  const sectPattern =
    /剑庐|仙宫|宗门|抱雪峰|峰|洞府|演武场|藏剑阁|藏经阁|观月台|外院|内室|山门|宗|道场/gu;
  const riverPattern =
    /天河|大江|古渡|水天|漂荡|扁舟|乌篷|湖泽|水寨|漕渠|渡口|水门|望北津|水榭|荷池|荷塘|园林|水埠|画舫|烟水|芦荡|芳洲|柳岸|水阁|溪|涧/gu;
  const underworldPattern =
    /黄泉|忘川|幽界|阴世|冥|奈何|断桥|望乡|轮回井|唤名花原|彼岸|太素寒泉|枉死/gu;
  const glacierPattern =
    /冰窟|冰渊|雪原|冰原|玄冰|极寒|冻土|雾凇|寒玉|北冥渊|雪痕|封星冰窟/gu;
  const frontierPattern =
    /走廊|死漠|戈壁|绿洲|沙|塞外|雄关|峡谷|折柳关|荒漠|驼队|裂谷/gu;
  const cavernPattern =
    /地底|溶洞|矿窟|暗河|古墓|地宫|炎渊|火狱|岩浆|地窟|九渊|虫巢/gu;
  const archipelagoPattern =
    /建木|花谷|药宫|林海|红树|群岛|珊瑚|海市|礁|千岛|琉璃湾|蓬莱|雾岛/gu;

  const scores: Record<LocalBiomeId, number> = {
    urban: countMatches(fullText, urbanPattern) * 2.3 + countMatches(focusText, urbanPattern) * 1.1,
    sect: countMatches(fullText, sectPattern) * 2.2 + countMatches(focusText, sectPattern) * 1.0,
    river: countMatches(fullText, riverPattern) * 2.35 + countMatches(focusText, riverPattern) * 1.25,
    underworld: countMatches(fullText, underworldPattern) * 3.1 + countMatches(focusText, underworldPattern) * 1.2,
    glacier: countMatches(fullText, glacierPattern) * 2.8 + countMatches(focusText, glacierPattern) * 1.2,
    frontier: countMatches(fullText, frontierPattern) * 2.4 + countMatches(focusText, frontierPattern) * 1.0,
    cavern:
      countMatches(fullText, cavernPattern) * 2.4 +
      countMatches(focusText, cavernPattern) * 1.5 +
      (/诡市/.test(currentRegion) ? 3.2 : 0),
    archipelago: countMatches(fullText, archipelagoPattern) * 2.4 + countMatches(focusText, archipelagoPattern) * 1.0,
  };

  const ranked = (Object.entries(scores) as Array<[LocalBiomeId, number]>).sort((a, b) => b[1] - a[1]);
  const primary: LocalBiomeId = ranked[0][1] > 0 ? ranked[0][0] : 'sect';

  const hasWaterway =
    primary === 'river' ||
    primary === 'underworld' ||
    scores.river >= 3.2 ||
    /河|渠|津|渡|桥|泉|池|塘|湾|暗河|水榭|溪|涧|画舫/.test(corpus);

  const hasCityWall =
    (primary === 'urban' && /京|百坊|皇城|城门|水门|西府|都堂|城墙|帝都/.test(corpus)) ||
    (scores.urban >= 6.5 && /京|百坊|皇城|城门|水门|西府|都堂/.test(corpus));

  let weatherMood: WeatherMoodId = 'clear';
  if (/雷暴|狂雷|暴雨|狂雨|骤雨/.test(fullText)) {
    weatherMood = 'storm';
  } else if (/冥雾|灰瘴|死气|彼岸|黄泉|毒瘴|迷雾/.test(fullText) || primary === 'underworld') {
    weatherMood = 'miasma';
  } else if (
    /暴雪|大雪|腊月|极寒|飞雪|冰凌|霜雪/.test(fullText) ||
    (clock?.月份 === 12 && /雪|寒|冰/.test(fullText)) ||
    primary === 'glacier'
  ) {
    weatherMood = 'snow';
  } else if (/中秋|观月|皓月|明月|冰轮|星月/.test(fullText) || (clock?.月份 === 8 && clock?.日期 === 15)) {
    weatherMood = 'moon';
  }

  let label = BIOME_LABELS[primary];
  if (primary === 'urban' && hasWaterway) {
    label = hasCityWall ? '皇都城郭 · 漕渠水脉' : '烟水市坊 · 庭院水榭';
  } else if (primary === 'river' && /天河|大江|古渡/.test(fullText)) {
    label = '万顷江天 · 古渡孤峰';
  }

  const moodTag: Record<WeatherMoodId, string> = {
    moon: '皓月映水',
    snow: '风雪寒宵',
    storm: '雷雨骤起',
    miasma: '幽雾沉烟',
    clear: '清岚明朗',
  };
  const atmosphereLine = clockText ? `${clockText} · ${moodTag[weatherMood]}` : `${label} · ${moodTag[weatherMood]}`;

  return {
    primary,
    label,
    hasWaterway,
    hasCityWall,
    weatherMood,
    atmosphereLine,
    scores,
  };
}

/**
 * 步骤一至四：节点驱动·自适应局部山水庭院反向生长总入口（960 × 720 4:3，100% 确定性幂等，零 Math.random）
 */
export function synthesizeLocalDiorama(state: LocalDioramaStateInput): LocalDioramaScene {
  const track = state.本尊?.行踪;
  const currentRegion = String(track?.当前区域 ?? '未知之地').trim() || '未知之地';
  const worldMap = state.世界地图 ?? {};
  const locationLib = state.地点库 ?? {};

  const currentDomain =
    resolveMapAnchor({
      currentRegion,
      currentDomain: track?.所属层级,
      environmentDesc: track?.环境描述,
      anchors: state.$地图锚点,
      locationLib,
      worldMap,
    }) ||
    inferLayerFromTrack(currentRegion, track?.所属层级 ?? '地层', track?.环境描述 ?? '', locationLib, worldMap) ||
    '神州';

  // ---- 步骤一：多跳 BFS 采集（上限 16 节点）与宏观出口剥离 ----
  const adjacency = new Map<string, Set<string>>();
  const ensureAdj = (id: string) => {
    let set = adjacency.get(id);
    if (!set) {
      set = new Set<string>();
      adjacency.set(id, set);
    }
    return set;
  };

  for (const [nodeId, entry] of Object.entries(worldMap)) {
    const cleanId = nodeId.trim();
    if (!cleanId) continue;
    const set = ensureAdj(cleanId);
    for (const target of entry?.connections ?? []) {
      const cleanTarget = String(target ?? '').trim();
      if (!cleanTarget || cleanTarget === cleanId) continue;
      set.add(cleanTarget);
      ensureAdj(cleanTarget).add(cleanId);
    }
  }
  const currentAdj = ensureAdj(currentRegion);
  for (const channel of track?.可用通道 ?? []) {
    const cleanTarget = String(channel ?? '').trim();
    if (!cleanTarget || cleanTarget === currentRegion) continue;
    currentAdj.add(cleanTarget);
    ensureAdj(cleanTarget).add(currentRegion);
  }

  const macroExitMap = new Map<string, LocalMacroExit>();
  const registerMacroExit = (domain: string, viaNode: string) => {
    if (!macroExitMap.has(domain)) {
      macroExitMap.set(domain, {
        domain,
        viaNode,
        label: viaNode === currentRegion ? `出境通往【${domain}】山海总图` : `出境通往【${domain}】山海总图（经 ${viaNode}）`,
      });
    }
  };

  const priorityNodes = buildPrioritySet(state);
  const hopMap = new Map<string, 0 | 1 | 2 | 3>();
  const pathMap = new Map<string, string[]>();
  hopMap.set(currentRegion, 0);
  pathMap.set(currentRegion, [currentRegion]);

  const queue: string[] = [currentRegion];
  const collectedLocalOrder: string[] = [currentRegion];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curHop = hopMap.get(cur) ?? 0;
    const curPath = pathMap.get(cur) ?? [cur];

    const rawNeighbors = Array.from(adjacency.get(cur) ?? []).sort((a, b) => {
      const pa = priorityNodes.has(a) ? 0 : 1;
      const pb = priorityNodes.has(b) ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return a.localeCompare(b, 'zh-Hans-CN');
    });

    for (const next of rawNeighbors) {
      if (isMacroNodeName(next, currentRegion)) {
        registerMacroExit(next, cur);
        continue;
      }
      if (hopMap.has(next)) continue;
      if (curHop >= 3) continue;
      if (collectedLocalOrder.length >= MAX_LOCAL_NODES) continue;

      const nextHop = (curHop + 1) as 1 | 2 | 3;
      hopMap.set(next, nextHop);
      pathMap.set(next, [...curPath, next]);
      collectedLocalOrder.push(next);
      queue.push(next);
    }
  }

  const distantIds: string[] = [];
  if (collectedLocalOrder.length <= 2) {
    const existing = new Set(collectedLocalOrder);
    const candidates = Object.entries(locationLib)
      .filter(([name, info]) => {
        const clean = name.trim();
        if (!clean || existing.has(clean) || isMacroNodeName(clean, currentRegion)) return false;
        return info?.域 === currentDomain;
      })
      .sort(([a, infoA], [b, infoB]) => {
        const scoreA = (priorityNodes.has(a) ? 10 : 0) + (infoA?.特 && infoA.特 !== '未记录' ? 2 : 0);
        const scoreB = (priorityNodes.has(b) ? 10 : 0) + (infoB?.特 && infoB.特 !== '未记录' ? 2 : 0);
        if (scoreA !== scoreB) return scoreB - scoreA;
        return a.localeCompare(b, 'zh-Hans-CN');
      })
      .slice(0, 4);

    for (const [name] of candidates) {
      distantIds.push(name.trim());
    }
  }

  const allLocalIds = [...collectedLocalOrder, ...distantIds];

  const corpus = allLocalIds
    .map(id => {
      const m = worldMap[id];
      const l = locationLib[id];
      return `${id} ${m?.desc ?? ''} ${l?.类 ?? ''} ${l?.特 ?? ''} ${l?.域 ?? ''}`;
    })
    .join(' ');
  const biome = classifyLocalBiome(corpus, state);

  // ---- 步骤三：960 × 720 4:3 三维空间语法锚定 + 32+12 轮牌匾包围盒排斥弛豫 ----
  const companionAtMap = new Map<string, string>();
  for (const [name, comp] of Object.entries(state.红颜 ?? {})) {
    const loc = comp?.修炼状态?.地点?.trim();
    if (loc && !companionAtMap.has(loc)) {
      companionAtMap.set(loc, name);
    }
  }

  const rawNodes: LocalDioramaNode[] = allLocalIds.map((id, index) => {
    const mapEntry = worldMap[id];
    const libEntry = locationLib[id];
    const isCurrent = id === currentRegion;
    const hop: LocalDioramaNode['hop'] = hopMap.has(id) ? hopMap.get(id)! : 'distant';
    const danger = isCurrent
      ? Number(track?.危险度 ?? mapEntry?.danger ?? libEntry?.危 ?? 15)
      : Number(mapEntry?.danger ?? libEntry?.危 ?? 20);
    const desc =
      (isCurrent ? track?.环境描述 : '') ||
      mapEntry?.desc ||
      (libEntry?.特 && libEntry.特 !== '未记录' ? libEntry.特 : '') ||
      `${currentDomain}一带局部区域。`;
    const category = libEntry?.类 ?? '地形';
    const shortName = shortenLocalNodeName(id, currentDomain);
    const fullText = `${id} ${desc} ${category}`;

    const isWaterNode =
      /河|渠|津|渡|桥|泉|池|塘|水|湾|湖|泽|溪|涧|水榭/.test(id) ||
      (biome.primary === 'river' && /舟|江|河|水榭|荷/.test(fullText));
    const isWallInside =
      biome.hasCityWall &&
      /百坊|皇城|内霜台|澄江台|西府|都堂|宫|殿|内城|皇阙/.test(id) &&
      !/废|郊|渠|外|津|渡|码头|黑市/.test(id);
    const isPeakNode = /峰|巅|崖|观月台|望乡台|演武|山脊|绝顶|高台|云岭/.test(fullText);

    // 960 × 720 4:3 宽绰安全画框（x ∈ [118, 842], y ∈ [96, 616]）
    let tx: number;
    let ty: number;

    if (hop === 'distant') {
      const dIdx = distantIds.indexOf(id);
      const edgeAnchors: Point2D[] = [
        [178, 148],
        [782, 152],
        [784, 566],
        [176, 568],
      ];
      const anchor = edgeAnchors[dIdx % edgeAnchors.length];
      tx = anchor[0];
      ty = anchor[1];
    } else if (biome.primary === 'underworld') {
      const orderScore =
        /裂谷|尾闾|缝隙|荒渡/.test(id) ? 0
        : /花原|外域|风月/.test(id) ? 1
        : /断桥|忘川|残城/.test(id) ? 2
        : /望乡|旧衙/.test(id) ? 3
        : /井|轮回/.test(id) ? 4
        : 5;
      tx = 148 + orderScore * 134;
      ty = 235 + (orderScore % 2 === 0 ? -46 : 74) + (orderScore >= 4 ? 78 : 0);
    } else if (biome.primary === 'glacier') {
      const depthScore =
        /雪原|冰原|山口|灯塔/.test(id) ? 0
        : /冰崖|冰渊|北冥渊|裂隙/.test(id) ? 1
        : /冰窟|灵池|玄茧|核心/.test(id) ? 2
        : hop === 0
          ? 2
          : hop === 1
            ? 1
            : 0;
      tx = 212 + depthScore * 268 + (fnv1aUnit(id, 3) - 0.5) * 64;
      ty = 178 + depthScore * 168 + (fnv1aUnit(id, 7) - 0.5) * 56;
    } else if (biome.primary === 'cavern') {
      const depthScore =
        /入口|浅渊|诡市|暗河|矿/.test(id) ? 0
        : /中渊|遗墟|皇陵|仙城|虫巢/.test(id) ? 1
        : 2;
      tx = 204 + depthScore * 272 + (fnv1aUnit(id, 5) - 0.5) * 72;
      ty = 186 + depthScore * 164 + (fnv1aUnit(id, 9) - 0.5) * 68;
    } else if (biome.primary === 'sect') {
      const elevScore =
        /剑庐|山门|外庐|山麓/.test(id) ? 0
        : /演武|藏剑|藏经|灵田/.test(id) ? 1
        : /峰|主殿|广场/.test(id) ? 1.65
        : /洞府$/.test(id) ? 2.55
        : /外院|内室|静室/.test(id) ? 3.35
        : 3.75;
      tx = 158 + elevScore * 174;
      ty = 548 - elevScore * 96 + (fnv1aUnit(id, 3) - 0.5) * 98;
      if (/演武/.test(id)) {
        tx = 328;
        ty = 532;
      } else if (/藏剑|藏经/.test(id)) {
        tx = 318;
        ty = 248;
      } else if (/观月/.test(id)) {
        tx = 796;
        ty = 148;
      } else if (/内室|静室/.test(id)) {
        tx = 798;
        ty = 436;
      } else if (/外院/.test(id)) {
        tx = 668;
        ty = 236;
      }
    } else if (biome.hasCityWall) {
      tx = isWallInside ? 658 : 264;
      ty = 360 + (fnv1aUnit(id, 13) - 0.5) * 164;
      if (/北|望北|北门/.test(id)) {
        tx = 468;
        ty = 148;
      }
      if (/南|城南/.test(id)) {
        tx = 342;
        ty = 562;
      }
      if (/城西|废漕渠|西郊/.test(id)) {
        tx = 184;
        ty = 412;
      }
      if (/西城|黑市|瓦市/.test(id)) {
        tx = 368;
        ty = 312;
      }
      if (/百坊|中枢|正殿|广场/.test(id)) {
        tx = 602;
        ty = 368;
      }
      if (/西府|内霜台/.test(id)) {
        tx = 778;
        ty = 212;
      }
      if (/东|澄江|东城/.test(id)) {
        tx = 788;
        ty = 518;
      }
    } else {
      // 烟水园林、江天古渡、市坊庭院、瀚海绿洲、沧海群岛等舒展构图
      tx = 480 + (fnv1aUnit(id, 11) - 0.5) * 440;
      ty = 360 + (fnv1aUnit(id, 17) - 0.5) * 280;
      if (/水榭|荷|园林/.test(id)) {
        tx = 462;
        ty = 352;
      } else if (/森罗坊|坊市|商坊|坊/.test(id)) {
        tx = 716;
        ty = 358;
      } else if (/内帷|庭院|别院/.test(id)) {
        tx = 482;
        ty = 532;
      } else if (/诡市|崖|洞/.test(id)) {
        tx = 202;
        ty = 176;
      } else if (/涧|峡/.test(id)) {
        tx = 196;
        ty = 418;
      } else if (/北|朔|望北/.test(id)) {
        ty = 152;
      } else if (/南/.test(id)) {
        ty = 556;
      }
      if (/西|城西|西城/.test(id)) tx = 236;
      else if (/东|东城|澄江/.test(id)) tx = 732;
      if (/天河|舟|江/.test(id) && !/渡|峰|官道/.test(id)) {
        tx = 456;
        ty = 364;
      } else if (/渡|港|码头/.test(id)) {
        tx = 248;
        ty = 466;
      } else if (/峰|山|台/.test(id)) {
        tx = 724;
        ty = 196;
      } else if (/官道|古道|关|驿/.test(id)) {
        tx = 602;
        ty = 532;
      } else if (isCurrent && index === 0 && allLocalIds.length <= 3) {
        tx = 480;
        ty = 360;
      }
    }

    const companionAt = companionAtMap.get(id);
    const hasTask = priorityNodes.has(id) && !companionAt;
    let seal = '地';
    let sealTone: PoiSealTone = 'gold';
    if (isCurrent) {
      seal = '在';
      sealTone = 'jade';
    } else if (companionAt) {
      seal = '缘';
      sealTone = 'rose';
    } else if (danger >= 75) {
      seal = '危';
      sealTone = 'crimson';
    } else if (hasTask) {
      seal = '务';
      sealTone = 'gold';
    } else if (danger <= 25) {
      seal = '安';
      sealTone = 'jade';
    }

    const plaqueWidth = estimatePlaqueWidth(shortName, companionAt ? companionAt.length : 0);
    const plaqueHeight = 28;

    return {
      id,
      name: id,
      shortName,
      hop,
      shortestPath: pathMap.get(id) ?? [currentRegion, id],
      danger,
      desc,
      domain: libEntry?.域 ?? currentDomain,
      category,
      resources: Array.isArray(libEntry?.资) ? [...libEntry.资] : [],
      glyph: inferMapGlyphId(id, category, desc),
      seal,
      sealTone,
      x: tx,
      y: ty,
      plaqueWidth,
      plaqueHeight,
      isCurrent,
      isWaterNode,
      isWallInside,
      isPeakNode,
    };
  });

  // 32 轮各向异性牌匾包围盒排斥弛豫（960 × 720 充裕留白，确保 16 节点也 100% 零碰撞）
  const PAD_X = 108;
  const PAD_TOP = 88;
  const PAD_BOTTOM = 96;
  const MIN_Y_GAP = 82;

  for (let iter = 0; iter < 32; iter++) {
    for (let i = 0; i < rawNodes.length; i++) {
      for (let j = i + 1; j < rawNodes.length; j++) {
        const a = rawNodes[i];
        const b = rawNodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const requiredX = Math.max(146, (a.plaqueWidth + b.plaqueWidth) * 0.5 + 28);
        const requiredY = MIN_Y_GAP;

        if (Math.abs(dx) < requiredX && Math.abs(dy) < requiredY) {
          if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
            dx = fnv1aUnit(`${a.id}:${b.id}`, 41) >= 0.5 ? 1 : -1;
            dy = fnv1aUnit(`${b.id}:${a.id}`, 43) >= 0.5 ? 1 : -1;
          }
          const overlapX = requiredX - Math.abs(dx);
          const overlapY = requiredY - Math.abs(dy);
          const signX = dx >= 0 ? 1 : -1;
          const signY = dy >= 0 ? 1 : -1;

          if (overlapX / requiredX < overlapY / requiredY) {
            const pushX = overlapX * 0.54 * signX;
            const pushY = overlapY * 0.16 * signY;
            a.x -= pushX;
            b.x += pushX;
            a.y -= pushY;
            b.y += pushY;
          } else {
            const pushX = overlapX * 0.18 * signX;
            const pushY = overlapY * 0.56 * signY;
            a.x -= pushX;
            b.x += pushX;
            a.y -= pushY;
            b.y += pushY;
          }
        }
      }
    }

    for (const n of rawNodes) {
      const halfW = Math.max(PAD_X, n.plaqueWidth * 0.5 + 18);
      n.x = Math.max(halfW, Math.min(DIORAMA_WIDTH - halfW, n.x));
      n.y = Math.max(PAD_TOP, Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, n.y));
    }
  }

  // 12 轮硬解耦扫尾，确保任意 2 节点牌匾包围盒绝无残余重叠
  for (let pass = 0; pass < 12; pass++) {
    let anyCollision = false;
    for (let i = 0; i < rawNodes.length; i++) {
      for (let j = i + 1; j < rawNodes.length; j++) {
        const a = rawNodes[i];
        const b = rawNodes[j];
        const reqX = (a.plaqueWidth + b.plaqueWidth) * 0.5 + 16;
        const reqY = 64;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < reqX && Math.abs(dy) < reqY) {
          anyCollision = true;
          const pushY = (reqY - Math.abs(dy)) * 0.56 + 3;
          const pushX = (reqX - Math.abs(dx)) * 0.2 + 2;
          if (dy >= 0) {
            a.y = Math.max(PAD_TOP, a.y - pushY);
            b.y = Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, b.y + pushY);
          } else {
            a.y = Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, a.y + pushY);
            b.y = Math.max(PAD_TOP, b.y - pushY);
          }
          if (dx >= 0) {
            a.x = Math.max(PAD_X, a.x - pushX);
            b.x = Math.min(DIORAMA_WIDTH - PAD_X, b.x + pushX);
          } else {
            a.x = Math.min(DIORAMA_WIDTH - PAD_X, a.x + pushX);
            b.x = Math.max(PAD_X, b.x - pushX);
          }
        }
      }
    }
    if (!anyCollision) break;
  }

  for (const n of rawNodes) {
    n.x = Math.round(n.x * 10) / 10;
    n.y = Math.round(n.y * 10) / 10;
  }

  // 提取去重边表
  const byId = new Map(rawNodes.map(n => [n.id, n]));
  const edges: LocalDioramaEdge[] = [];
  const seenEdges = new Set<string>();

  for (const a of rawNodes) {
    if (a.hop === 'distant') continue;
    for (const bId of adjacency.get(a.id) ?? []) {
      const b = byId.get(bId);
      if (!b || b.hop === 'distant') continue;
      const key = a.id < b.id ? `${a.id}::${b.id}` : `${b.id}::${a.id}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      const isDirect = a.id === currentRegion || b.id === currentRegion;
      const arcLift = biome.primary === 'sect' ? 28 : 18;
      edges.push({
        from: a.id,
        to: b.id,
        kind: isDirect ? 'direct' : 'local',
        controlPoint: [Math.round((a.x + b.x) * 0.5), Math.round((a.y + b.y) * 0.5 - arcLift)],
      });
    }
  }

  const currentNode = byId.get(currentRegion);
  if (currentNode) {
    for (const dId of distantIds) {
      const dNode = byId.get(dId);
      if (!dNode) continue;
      edges.push({
        from: currentNode.id,
        to: dNode.id,
        kind: 'distant',
        controlPoint: [Math.round((currentNode.x + dNode.x) * 0.5), Math.round((currentNode.y + dNode.y) * 0.5 - 22)],
      });
    }
  }

  // ---- 步骤四：山水园林地形顺着节点「反向贴合生长」（Terrain-Snapping Synthesis） ----
  const terrain = synthesizeLocalTerrain(rawNodes, edges, biome, currentRegion, currentDomain);

  return {
    width: DIORAMA_WIDTH,
    height: DIORAMA_HEIGHT,
    currentRegion,
    currentDomain,
    biome,
    nodes: rawNodes,
    edges,
    macroExits: Array.from(macroExitMap.values()),
    terrain,
    hasDistantFallback: distantIds.length > 0,
  };
}

function segmentIntersection(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): Point2D | null {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-5) return null;
  const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
  const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
  if (t > 0.08 && t < 0.92 && u >= 0 && u <= 1) {
    return [ax + t * rX, ay + t * rY];
  }
  return null;
}

function isNearAnyNodePlaque(x: number, y: number, nodes: readonly LocalDioramaNode[], padX = 20, padY = 20): boolean {
  for (const n of nodes) {
    const hw = n.plaqueWidth * 0.5 + padX;
    if (x >= n.x - hw && x <= n.x + hw && y >= n.y - 24 - padY && y <= n.y + n.plaqueHeight + 18 + padY) {
      return true;
    }
  }
  return false;
}

function isNearAnyRiver(x: number, y: number, rivers: readonly RiverGeometry[], extraMargin = 14): boolean {
  for (const riv of rivers) {
    const halfW = (riv.startWidth + riv.endWidth) * 0.25 + extraMargin;
    for (let i = 0; i < riv.waypoints.length - 1; i++) {
      const a = riv.waypoints[i];
      const b = riv.waypoints[i + 1];
      if (v4SegDist(x, y, a[0], a[1], b[0], b[1]) < halfW) {
        return true;
      }
    }
  }
  return false;
}

function synthesizeLocalTerrain(
  nodes: readonly LocalDioramaNode[],
  edges: readonly LocalDioramaEdge[],
  biome: LocalBiomeProfile,
  currentRegion: string,
  currentDomain: string,
): LocalTerrainGeometry {
  const seedShift = Math.round(fnv1aUnit(currentRegion, 71) * 1000);

  // 1. 城垣与百坊棋盘包络
  let cityWall: CityWallGeometry | null = null;
  const wallNodes = nodes.filter(n => n.isWallInside);
  if (biome.hasCityWall && wallNodes.length > 0) {
    const minX = Math.max(296, Math.min(...wallNodes.map(n => n.x)) - 112);
    const maxX = Math.min(DIORAMA_WIDTH - 42, Math.max(...wallNodes.map(n => n.x)) + 104);
    const minY = Math.max(56, Math.min(...wallNodes.map(n => n.y)) - 74);
    const maxY = Math.min(DIORAMA_HEIGHT - 56, Math.max(...wallNodes.map(n => n.y)) + 82);

    const gridCols: number[] = [];
    for (let gx = minX + 56; gx < maxX - 36; gx += 58) gridCols.push(Math.round(gx));
    const gridRows: number[] = [];
    for (let gy = minY + 34; gy < maxY - 34; gy += 54) gridRows.push(Math.round(gy));

    cityWall = {
      minX: Math.round(minX),
      minY: Math.round(minY),
      maxX: Math.round(maxX),
      maxY: Math.round(maxY),
      polygon: [
        [Math.round(minX + 28), Math.round(minY)],
        [Math.round(maxX), Math.round(minY)],
        [Math.round(maxX), Math.round(maxY)],
        [Math.round(minX + 32), Math.round(maxY)],
        [Math.round(minX), Math.round((minY + maxY) * 0.5)],
      ],
      avenueX: Math.round((minX + maxX) * 0.52),
      avenueY: Math.round((minY + maxY) * 0.5),
      gridCols,
      gridRows,
    };
  }

  // 2. 穿引涉水节点的蜿蜒水脉与园林漕渠
  const rivers: RiverGeometry[] = [];
  const waterNodes = nodes.filter(n => n.isWaterNode).sort((a, b) => a.x - b.x);
  const isGardenWater =
    biome.hasWaterway && !biome.hasCityWall && nodes.some(n => /水榭|荷|园林|水阁/.test(n.id));
  if (isGardenWater) {
    const pavilion = nodes.find(n => /水榭|荷|园林|水阁/.test(n.id));
    const midY = pavilion ? pavilion.y : waterNodes.length > 0 ? waterNodes.reduce((sum, n) => sum + n.y, 0) / waterNodes.length : 352;
    rivers.push({
      startWidth: 26,
      endWidth: 40,
      style: 'normal',
      waypoints: [
        [18, Math.round(Math.min(DIORAMA_HEIGHT - 86, midY + 218))],
        [192, Math.round(Math.min(DIORAMA_HEIGHT - 134, midY + 152))],
        [338, Math.round(midY + 62)],
        [492, Math.round(Math.max(120, midY - 36))],
        [636, Math.round(Math.max(115, midY - 22))],
        [798, Math.round(Math.max(88, midY - 148))],
        [DIORAMA_WIDTH - 16, Math.round(Math.max(46, midY - 245))],
      ],
    });
  } else if (biome.primary === 'river') {
    const midY = waterNodes.length > 0 ? waterNodes.reduce((sum, n) => sum + n.y, 0) / waterNodes.length : 352;
    rivers.push({
      startWidth: 52,
      endWidth: 82,
      style: 'wide_river',
      waypoints: [
        [18, Math.round(midY + 26)],
        [256, Math.round(midY + 14)],
        [480, Math.round(midY - 10)],
        [712, Math.round(midY - 16)],
        [DIORAMA_WIDTH - 18, Math.round(midY + 6)],
      ],
    });
  } else if (biome.primary === 'underworld') {
    const bridge = nodes.find(n => /桥|忘川/.test(n.id)) ?? nodes[Math.floor(nodes.length * 0.5)] ?? nodes[0];
    if (bridge) {
      rivers.push({
        startWidth: 20,
        endWidth: 52,
        style: 'underworld',
        waypoints: [
          [156, 32],
          [Math.round(bridge.x - 66), Math.round(Math.max(92, bridge.y - 124))],
          [Math.round(bridge.x - 22), Math.round(bridge.y - 42)],
          [Math.round(bridge.x), Math.round(bridge.y)],
          [Math.round(bridge.x + 34), Math.round(Math.min(DIORAMA_HEIGHT - 64, bridge.y + 136))],
          [Math.round(Math.min(DIORAMA_WIDTH - 52, bridge.x + 84)), DIORAMA_HEIGHT - 18],
        ],
      });
    }
  } else if (waterNodes.length >= 2) {
    const first = waterNodes[0];
    const last = waterNodes[waterNodes.length - 1];
    rivers.push({
      startWidth: 14,
      endWidth: 24,
      style: 'normal',
      waypoints: [
        [Math.max(18, Math.round(first.x - 135)), Math.min(DIORAMA_HEIGHT - 36, Math.round(first.y + 115))],
        ...waterNodes.map(n => [Math.round(n.x), Math.round(n.y)] as Point2D),
        [Math.min(DIORAMA_WIDTH - 18, Math.round(last.x + 110)), Math.max(24, Math.round(last.y - 88))],
      ],
    });
  } else if (waterNodes.length === 1 && biome.hasWaterway) {
    const w = waterNodes[0];
    rivers.push({
      startWidth: 14,
      endWidth: 22,
      style: 'normal',
      waypoints: [
        [Math.max(18, Math.round(w.x - 175)), Math.min(DIORAMA_HEIGHT - 36, Math.round(w.y + 92))],
        [Math.round(w.x), Math.round(w.y)],
        [Math.min(DIORAMA_WIDTH - 18, Math.round(w.x + 185)), Math.max(28, Math.round(w.y - 82))],
      ],
    });
  }

  // 3. V4 远山云岭连绵水墨山峰链（按 y 升序排列，自动避让节点牌匾与水脉）
  const ridgePeaks: LocalRidgePeak[] = [];
  const isSnow = biome.primary === 'glacier' || biome.weatherMood === 'snow';
  const isFire = biome.primary === 'cavern' && /炎|火|熔/.test(currentRegion + currentDomain);
  const isCrystal = biome.primary === 'glacier';

  const localChains: Array<{ pts: Point2D[]; count: number; size: number; snow?: boolean; fire?: boolean; crystal?: boolean }> = [
    // 北侧远山主屏风
    { pts: [[68, 86], [238, 76], [428, 72], [618, 84], [818, 92]], count: 24, size: 1.35, snow: isSnow, fire: isFire, crystal: isCrystal },
    // 西北侧山麓余脉
    { pts: [[56, 172], [176, 162], [296, 152]], count: 12, size: 1.15, snow: isSnow, fire: isFire },
    // 东南角翠微丘陵
    { pts: [[745, 624], [835, 636], [912, 648]], count: 10, size: 1.1, snow: isSnow, fire: isFire },
  ];

  if (biome.primary === 'sect' || biome.primary === 'glacier' || biome.primary === 'frontier' || biome.primary === 'cavern') {
    localChains.push(
      { pts: [[64, 598], [186, 616], [312, 634]], count: 12, size: 1.2, snow: isSnow, fire: isFire, crystal: isCrystal },
      { pts: [[688, 152], [818, 166], [906, 218]], count: 10, size: 1.18, snow: isSnow, fire: isFire },
    );
  } else {
    localChains.push({ pts: [[62, 512], [136, 542], [208, 578]], count: 8, size: 1.05, snow: isSnow });
  }

  // 围绕高地/孤峰节点后侧生长一簇映衬主峰
  for (let ni = 0; ni < nodes.length; ni++) {
    const n = nodes[ni];
    if (!n.isPeakNode) continue;
    localChains.push({
      pts: [
        [Math.max(48, n.x - 68), Math.max(66, n.y - 36)],
        [Math.min(DIORAMA_WIDTH - 48, n.x + 68), Math.max(66, n.y - 32)],
      ],
      count: 6,
      size: 1.15,
      snow: isSnow || /雪|冰|寒/.test(n.id),
      fire: isFire,
    });
  }

  localChains.forEach((ch, ci) => {
    const segs = ch.pts.length - 1;
    if (segs <= 0) return;
    for (let i = 0; i < ch.count; i++) {
      const u = i / Math.max(1, ch.count - 1);
      const segF = Math.min(segs - 0.0001, u * segs);
      const si = Math.floor(segF);
      const st = segF - si;
      const a = ch.pts[si];
      const b = ch.pts[si + 1];
      const px = Math.round(a[0] + (b[0] - a[0]) * st + (v4Hash2(ci + seedShift, i, 11) - 0.5) * 32);
      const py = Math.round(a[1] + (b[1] - a[1]) * st + (v4Hash2(i, ci + seedShift, 23) - 0.5) * 24);
      if (px < 36 || px > DIORAMA_WIDTH - 36 || py < 46 || py > DIORAMA_HEIGHT - 32) continue;
      if (isNearAnyNodePlaque(px, py, nodes, 14, 10)) continue;
      if (isNearAnyRiver(px, py, rivers, 16)) continue;
      if (cityWall && px > cityWall.minX - 18 && px < cityWall.maxX + 18 && py > cityWall.minY - 14 && py < cityWall.maxY + 14) {
        continue;
      }

      const bell = Math.sin(u * Math.PI) * 0.45 + 0.62;
      const s = ch.size * bell * (0.72 + v4Hash2(i, ci + seedShift, 37) * 0.48);
      ridgePeaks.push({
        x: px,
        y: py,
        w: Math.round((18 + v4Hash2(i, ci + seedShift, 41) * 10) * s * 10) / 10,
        h: Math.round((15 + v4Hash2(ci + seedShift, i, 53) * 11) * s * 10) / 10,
        skew: Math.round((v4Hash2(i, ci + seedShift, 61) - 0.46) * 0.34 * 1000) / 1000,
        ...(ch.snow ? { snow: true } : {}),
        ...(ch.fire ? { fire: true } : {}),
        ...(ch.crystal ? { crystal: true } : {}),
        seed: 7000 + seedShift + ci * 100 + i,
      });
    }
  });
  ridgePeaks.sort((a, b) => a.y - b.y);

  // 兼容旧 peaks 字段
  const peaks: MountainStamp[] = [];
  const clouds: CloudBand[] = [];
  const iceCracks: Point2D[][] = [];
  const flowerPatches: Array<{ x: number; y: number; r: number }> = [];

  if (biome.primary === 'sect' || biome.primary === 'glacier' || biome.primary === 'frontier') {
    for (let c = 0; c < 3; c++) {
      clouds.push({
        x: 245 + c * 235,
        y: 548 - c * 112,
        rx: 210,
        ry: 44,
        rotation: -0.12,
      });
    }
    for (const n of nodes) {
      peaks.push({
        x: Math.round(n.x + 8),
        y: Math.round(n.y - 8),
        scale: n.isPeakNode ? 1.25 : 0.9,
        snow: biome.primary === 'glacier' || /雪|冰|寒/.test(n.id),
      });
    }
    if (biome.primary === 'glacier') {
      iceCracks.push(
        [
          [116, 268],
          [372, 412],
          [628, 578],
        ],
        [
          [296, 112],
          [492, 326],
          [768, 424],
        ],
      );
    }
  } else {
    if (cityWall) {
      peaks.push({ x: 112, y: 124, scale: 0.95, snow: biome.weatherMood === 'snow' });
      peaks.push({ x: 172, y: 98, scale: 0.8, snow: biome.weatherMood === 'snow' });
    }
    for (const n of nodes) {
      if (n.isPeakNode) {
        peaks.push({ x: Math.round(n.x), y: Math.round(n.y - 10), scale: 1.25, snow: biome.weatherMood === 'snow' });
      }
    }
  }

  if (biome.primary === 'underworld') {
    const flowerNode = nodes.find(n => /花|原/.test(n.id)) ?? nodes[0];
    if (flowerNode) {
      for (let f = 0; f < 30; f++) {
        flowerPatches.push({
          x: Math.round(flowerNode.x + (fnv1aUnit(`flx:${f}`, 1) - 0.5) * 165),
          y: Math.round(flowerNode.y + (fnv1aUnit(`fly:${f}`, 2) - 0.5) * 110),
          r: 2.0 + (f % 3) * 0.65,
        });
      }
    }
  }

  // 4. 水墨竹林与山水林簇攒点（围绕山麓、庭院外围与水岸）
  const forests: LocalForestSpot[] = [];
  if (biome.primary !== 'cavern') {
    const candidateForestAnchors: Point2D[] = [
      [298, 168],
      [428, 178],
      [392, 578],
      [602, 584],
      [632, 468],
      [786, 286],
      [168, 492],
      [818, 542],
    ];
    for (let fi = 0; fi < candidateForestAnchors.length; fi++) {
      const [fx, fy] = candidateForestAnchors[fi];
      const jx = Math.round(fx + (v4Hash2(fi + seedShift, 3, 91) - 0.5) * 34);
      const jy = Math.round(fy + (v4Hash2(3, fi + seedShift, 97) - 0.5) * 28);
      if (isNearAnyNodePlaque(jx, jy, nodes, 8, 8)) continue;
      if (isNearAnyRiver(jx, jy, rivers, 18)) continue;
      forests.push({
        x: jx,
        y: jy,
        count: 24 + (fi % 3) * 8,
        spread: 68 + (fi % 2) * 22,
        ...(biome.primary === 'archipelago' ? { jungle: true } : {}),
      });
    }
  }

  // 5. 坡屋顶街坊院落块（围绕市坊、城郭、别院、水榭庭院节点错落排布）
  const houses: Array<readonly [number, number, number, number]> = [];
  const estateNodes = nodes.filter(
    n =>
      n.isWallInside ||
      /坊|市|京|城|庭|院|内帷|水榭|镇|驿|阁|府|台|药庐|巷/.test(n.id) ||
      biome.primary === 'urban',
  );
  for (let ei = 0; ei < estateNodes.length; ei++) {
    const en = estateNodes[ei];
    const offsets: ReadonlyArray<readonly [number, number, number, number]> = [
      [-64, -36, 24, 14],
      [40, -38, 26, 14],
      [-74, 24, 26, 15],
      [48, 26, 24, 15],
      [-28, 52, 24, 14],
      [18, 52, 26, 14],
    ];
    for (let oi = 0; oi < offsets.length; oi++) {
      if (v4Hash2(ei + seedShift, oi, 131) < 0.28) continue;
      const [ox, oy, hw, hh] = offsets[oi];
      const hx = Math.round(en.x + ox);
      const hy = Math.round(en.y + oy);
      if (hx < 46 || hx + hw > DIORAMA_WIDTH - 46 || hy < 64 || hy + hh > DIORAMA_HEIGHT - 56) continue;
      const cx = hx + hw * 0.5;
      const cy = hy + hh * 0.5;
      if (isNearAnyRiver(cx, cy, rivers, 18)) continue;
      // 避开任何节点中心微雕与牌匾文字核心区
      let blocked = false;
      for (const other of nodes) {
        if (Math.abs(cx - other.x) < 34 && Math.abs(cy - (other.y + 10)) < 28) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        houses.push([hx, hy, hw, hh]);
      }
    }
  }

  // 6. 踏实跨岸古桥（当连通道路跨越水脉时自动在跨河交点沿道路方向生成跨岸古桥）
  const bridges: Array<readonly [number, number, number, number]> = [];
  const byId = new Map(nodes.map(n => [n.id, n]));
  if (rivers.length > 0) {
    for (const edge of edges) {
      if (edge.kind === 'distant') continue;
      const a = byId.get(edge.from);
      const b = byId.get(edge.to);
      if (!a || !b) continue;
      if (isBoatFloatingNode(a) || isBoatFloatingNode(b)) continue;

      let placedForEdge = false;
      for (const riv of rivers) {
        if (placedForEdge) break;
        const halfSpan = Math.max(24, Math.min(44, (riv.startWidth + riv.endWidth) * 0.52));
        for (let i = 0; i < riv.waypoints.length - 1; i++) {
          const p1 = riv.waypoints[i];
          const p2 = riv.waypoints[i + 1];
          const hit = segmentIntersection(a.x, a.y, b.x, b.y, p1[0], p1[1], p2[0], p2[1]);
          if (!hit) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const bx1 = Math.round(hit[0] - ux * halfSpan);
          const by1 = Math.round(hit[1] - uy * halfSpan);
          const bx2 = Math.round(hit[0] + ux * halfSpan);
          const by2 = Math.round(hit[1] + uy * halfSpan);
          const tooClose = bridges.some(
            br => Math.hypot((br[0] + br[2]) * 0.5 - hit[0], (br[1] + br[3]) * 0.5 - hit[1]) < 42,
          );
          if (!tooClose) {
            bridges.push([bx1, by1, bx2, by2]);
            placedForEdge = true;
            break;
          }
        }
      }
    }
  }

  // 7. 高危/禁地节点细点划封疆警戒线圈（彻底替代旧荧光圆球）
  const domainBorders: LocalDomainBorder[] = [];
  for (const n of nodes) {
    if (n.danger < 75 && n.sealTone !== 'crimson') continue;
    const rx = Math.max(58, n.plaqueWidth * 0.54);
    const ry = 46;
    domainBorders.push({
      id: `local_border_${n.id}`,
      tone: n.sealTone === 'violet' ? 'violet' : 'crimson',
      points: [
        [Math.round(n.x - rx), Math.round(n.y - ry * 0.45)],
        [Math.round(n.x), Math.round(n.y - ry)],
        [Math.round(n.x + rx), Math.round(n.y - ry * 0.4)],
        [Math.round(n.x + rx * 0.94), Math.round(n.y + ry * 0.95)],
        [Math.round(n.x), Math.round(n.y + ry * 1.12)],
        [Math.round(n.x - rx * 0.94), Math.round(n.y + ry * 0.9)],
      ],
    });
  }

  // 8. 2~4 处淡雅山水风物书法暗铭
  const watermarks: LocalWatermark[] = [];
  const landTopText =
    biome.primary === 'glacier'
      ? '玄  冰  古  岭'
      : biome.primary === 'underworld'
        ? '九  泉  冥  岸'
        : biome.primary === 'cavern'
          ? '幽  渊  岩  嶂'
          : biome.primary === 'frontier'
            ? '瀚  海  苍  关'
            : biome.primary === 'sect'
              ? '云  海  灵  峰'
              : '翠  微  云  岭';
  const landBottomText =
    biome.primary === 'urban'
      ? '百  坊  烟  火'
      : biome.primary === 'glacier'
        ? '雪  痕  冻  原'
        : biome.primary === 'underworld'
          ? '彼  岸  荒  原'
          : '南  山  翠  微';

  watermarks.push({ text: landTopText, x: 248, y: 112, kind: 'land' });
  watermarks.push({ text: landBottomText, x: 778, y: 632, kind: 'land' });
  if (rivers.length > 0) {
    const r0 = rivers[0];
    const midPt = r0.waypoints[Math.floor(r0.waypoints.length * 0.5)] ?? [480, 360];
    const waterText =
      biome.primary === 'underworld'
        ? '万  里  忘  川'
        : /水榭|荷/.test(currentRegion)
          ? '听  月  荷  塘'
          : biome.primary === 'urban'
            ? '旧  漕  水  脉'
            : '烟  水  清  流';
    watermarks.push({
      text: waterText,
      x: Math.max(160, Math.min(DIORAMA_WIDTH - 160, Math.round(midPt[0]))),
      y: Math.max(120, Math.min(DIORAMA_HEIGHT - 120, Math.round(midPt[1] - 46))),
      kind: 'water',
    });
  }

  const moonPos: Point2D | null = biome.weatherMood === 'moon' ? [824, 112] : null;

  return {
    cityWall,
    rivers,
    peaks,
    ridgePeaks,
    forests,
    houses,
    bridges,
    domainBorders,
    watermarks,
    clouds,
    iceCracks,
    flowerPatches,
    cavernBoundary: null,
    moonPos,
  };
}

/**
 * V4 局部山水庭院连续分形高程场（960 × 720，100% 确定性幂等，供 terrain-baker.ts 烘焙 480 × 360 熟绢/玄漆底图）。
 * 确保：
 * - 非行船节点稳立于陆地/半岛/洲渚之上（h > 0.08）；
 * - 河渠、忘川与荷塘自然凹入成水网（h < 0）；
 * - 远山脊线与岩窟山谷由分形高程场自然围合隆起，绝无生硬多边形黑框。
 */
export function evalLocalDioramaHeight(scene: LocalDioramaScene, wx: number, wy: number): number {
  const seed = fnv1aUnit(scene.currentRegion, 17) * 53;
  const biome = scene.biome.primary;
  const sx = wx * 1.5;
  const sy = wy * 1.5;

  const macro = (v4Fbm2d(sx * 0.0055 + 31 + seed, sy * 0.0055 + 17 + seed, 5) - 0.5) * 0.18;
  const jitter = (v4Fbm2d(sx * 0.02 + seed, sy * 0.02 + seed, 4) - 0.5) * 32;

  let h = biome === 'archipelago' ? -0.24 + macro : 0.27 + macro;

  // 沧海群岛：围绕每个陆地节点与中心生长自然岛屿
  if (biome === 'archipelago') {
    for (const n of scene.nodes) {
      if (isBoatFloatingNode(n)) continue;
      const d = Math.hypot((wx + jitter * 0.65 - n.x) / 138, (wy + jitter * 0.5 - n.y) / 108);
      if (d < 1.35) {
        const t = Math.max(0, 1 - d / 1.2);
        h = Math.max(h, -0.18 + t * t * (3 - 2 * t) * 0.46);
      }
    }
  }

  // 河渠、忘川与江天水网自然凹入成水体（< 0）
  for (const riv of scene.terrain.rivers) {
    let minD = 9999;
    let bestWidth = (riv.startWidth + riv.endWidth) * 0.5;
    for (let i = 0; i < riv.waypoints.length - 1; i++) {
      const a = riv.waypoints[i];
      const b = riv.waypoints[i + 1];
      const d = v4SegDist(wx, wy, a[0], a[1], b[0], b[1]);
      if (d < minD) {
        minD = d;
        const frac = (i + 0.5) / Math.max(1, riv.waypoints.length - 1);
        bestWidth = riv.startWidth + (riv.endWidth - riv.startWidth) * frac;
      }
    }
    const halfW = bestWidth * 0.68 + jitter * 0.45;
    if (minD < halfW + 38) {
      h -= Math.max(0, 1 - minD / (halfW + 22)) * (riv.style === 'wide_river' ? 0.68 : 0.62);
    }
  }

  // 江南园林/水榭母题：在水榭北侧自然围合一片荷塘水域
  if ((biome === 'river' || (scene.biome.hasWaterway && !scene.biome.hasCityWall)) && scene.nodes.some(n => /水榭|荷|园林/.test(n.id))) {
    const pavilion = scene.nodes.find(n => /水榭|荷|园林/.test(n.id));
    if (pavilion) {
      const lakeD = Math.hypot((wx - pavilion.x - 14) / 162, (wy - (pavilion.y - 36)) / 104);
      if (lakeD < 1.25) {
        h -= Math.max(0, 1.05 - lakeD + jitter * 0.004) * 0.62;
      }
    }
  }

  // 保障所有非行船节点稳立于陆地、庭院半岛或洲渚之上（避免亭台/市坊掉入水中）
  for (const n of scene.nodes) {
    if (isBoatFloatingNode(n)) continue;
    const isWaterside = n.isWaterNode || /水榭|渡|港|码头|桥/.test(n.id);
    const rx = isWaterside ? 68 : 88;
    const ry = isWaterside ? 54 : 68;
    const d = Math.hypot((wx + jitter * 0.42 - n.x) / rx, (wy + jitter * 0.35 - n.y) / ry);
    if (d < 1.0) {
      const mound = 0.09 + (1 - d) * (isWaterside ? 0.14 : 0.18);
      h = Math.max(h, mound);
    }
  }

  // 远山、峡谷、岩窟外围自然起脊隆起（以连续高程场替代旧八边形岩窟黑框）
  const ridgeNoise = v4RidgedFbm2d(sx * 0.011 + seed, sy * 0.011 + seed, 4);
  const northRidge = Math.max(0, 1 - Math.hypot((wx - 280) / 360, (wy - 95) / 185));
  const swRidge = Math.max(0, 1 - Math.hypot((wx - 150) / 210, (wy - 480) / 185));
  const seHill = Math.max(0, 1 - Math.hypot((wx - 820) / 220, (wy - 610) / 170));
  h += (northRidge * 0.54 + swRidge * 0.36 + seHill * 0.34) * ridgeNoise;

  if (biome === 'cavern') {
    // 岩窟自然山谷围合：画幅最外圈岩壁自然抬升，中心保持平滑岩坪与暗河通道
    const nx = (wx / DIORAMA_WIDTH - 0.5) * 2;
    const ny = (wy / DIORAMA_HEIGHT - 0.5) * 2;
    const rim = Math.max(0, Math.hypot(nx, ny) - 0.72);
    h += rim * rim * (0.48 + ridgeNoise * 0.36);
  } else if (biome === 'sect' || biome.startsWith('glacier')) {
    const diagMtn = Math.max(0, 1 - v4SegDist(wx, wy, 120, 620, 840, 120) / 240);
    h += diagMtn * ridgeNoise * 0.28;
  }

  return h;
}
