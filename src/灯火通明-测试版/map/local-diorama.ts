import { MACRO_DOMAIN_NAMES, resolveMapAnchor } from '../../灯火阑珊/map-system';
import { inferLayerFromTrack } from '../region-utils';
import type { SchemaType } from '../schema';
import { fnv1aUnit, inferMapGlyphId, type MapGlyphId, type Point2D, type PoiSealTone } from './world-geography';

export const DIORAMA_WIDTH = 880;
export const DIORAMA_HEIGHT = 380;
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

export interface LocalTerrainGeometry {
  cityWall: CityWallGeometry | null;
  rivers: RiverGeometry[];
  peaks: MountainStamp[];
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
  river: '万顷江天 · 古渡孤峰',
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
  let width = 34; // 左侧篆刻小方印 + 左右 padding
  for (const ch of Array.from(shortName)) {
    width += /[\u3400-\u9fff]/u.test(ch) ? 12.5 : 7.5;
  }
  if (extraBadgeChars > 0) {
    width += 10 + extraBadgeChars * 11;
  }
  return Math.round(Math.max(82, Math.min(188, width)));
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

/**
 * 步骤二：八大风物母题与天象节令自动评分器
 */
export function classifyLocalBiome(
  corpus: string,
  state: LocalDioramaStateInput,
): LocalBiomeProfile {
  const clock = state.世界时钟;
  const clockText = clock
    ? `${clock.纪元}${clock.年份}年${clock.月份}月${clock.日期}日 · ${clock.时辰}`
    : '';
  const fullText = `${corpus} ${state.本尊?.行踪?.环境描述 ?? ''} ${clockText}`;

  const scores: Record<LocalBiomeId, number> = {
    urban: countMatches(fullText, /京|百坊|皇城|黑市|瓦市|街|巷|府|衙|都堂|宵禁|城西|西城|城南|城北|坊市|宫阙/gu) * 2.3,
    sect: countMatches(fullText, /剑庐|仙宫|宗门|抱雪峰|峰|洞府|演武场|藏剑阁|藏经阁|观月台|外院|内室|山门|宗|道场/gu) * 2.2,
    river: countMatches(fullText, /天河|大江|古渡|水天|漂荡|扁舟|乌篷|湖泽|水寨|漕渠|渡口|水门|望北津/gu) * 2.1,
    underworld: countMatches(fullText, /黄泉|忘川|幽界|阴世|冥|奈何|断桥|望乡|轮回井|唤名花原|彼岸|太素寒泉|枉死/gu) * 3.1,
    glacier: countMatches(fullText, /冰窟|冰渊|雪原|冰原|玄冰|极寒|冻土|雾凇|寒玉|北冥渊|雪痕|封星冰窟/gu) * 2.8,
    frontier: countMatches(fullText, /走廊|死漠|戈壁|绿洲|沙|塞外|雄关|峡谷|折柳关|荒漠|驼队|裂谷/gu) * 2.4,
    cavern: countMatches(fullText, /地底|溶洞|矿窟|暗河|古墓|地宫|炎渊|火狱|岩浆|地窟|九渊|诡市|虫巢/gu) * 2.5,
    archipelago: countMatches(fullText, /建木|花谷|药宫|林海|红树|群岛|珊瑚|海市|礁|千岛|琉璃湾|蓬莱|雾岛/gu) * 2.4,
  };

  // 若未命中其他强特征且当前在河/津/舟中，确保 river 胜出
  const ranked = (Object.entries(scores) as Array<[LocalBiomeId, number]>).sort((a, b) => b[1] - a[1]);
  const primary: LocalBiomeId = ranked[0][1] > 0 ? ranked[0][0] : 'sect';

  const hasWaterway =
    primary === 'river' ||
    primary === 'underworld' ||
    scores.river >= 3.5 ||
    /河|渠|津|渡|桥|泉|池|湾|暗河/.test(corpus);

  const hasCityWall =
    primary === 'urban' ||
    (scores.urban >= 6 && /京|百坊|皇城|城门|水门|西府|都堂/.test(corpus));

  let weatherMood: WeatherMoodId = 'clear';
  if (/雷暴|狂雷|暴雨|狂雨|骤雨/.test(fullText)) {
    weatherMood = 'storm';
  } else if (/冥雾|灰瘴|死气|彼岸|黄泉|毒瘴|迷雾/.test(fullText) || primary === 'underworld') {
    weatherMood = 'miasma';
  } else if (/暴雪|大雪|腊月|极寒|飞雪|冰凌|霜雪/.test(fullText) || (clock?.月份 === 12 && /雪|寒|冰/.test(fullText)) || primary === 'glacier') {
    weatherMood = 'snow';
  } else if (/中秋|观月|皓月|明月|冰轮|星月/.test(fullText) || (clock?.月份 === 8 && clock?.日期 === 15)) {
    weatherMood = 'moon';
  }

  let label = BIOME_LABELS[primary];
  if (primary === 'urban' && hasWaterway) {
    label = '皇都城郭 · 漕渠水脉';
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
 * 步骤一至四：节点驱动·自适应局部风物反向生长总入口（100% 确定性幂等，零 Math.random）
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

  // 合并可用通道与世界地图双向 connections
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

  // 若局部节点总数 <= 2，从地点库抽取同属当前大域且有特色/任务/红颜的最多 4 个已知远景参考节点（hop: 'distant'）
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

  // 汇总语料执行步骤二母题识别
  const corpus = allLocalIds
    .map(id => {
      const m = worldMap[id];
      const l = locationLib[id];
      return `${id} ${m?.desc ?? ''} ${l?.类 ?? ''} ${l?.特 ?? ''} ${l?.域 ?? ''}`;
    })
    .join(' ');
  const biome = classifyLocalBiome(corpus, state);

  // ---- 步骤三：三维空间语法锚定 + 32 轮各向异性牌匾包围盒排斥弛豫 ----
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
      (isCurrent ? track?.环境描述 : '') || mapEntry?.desc || (libEntry?.特 && libEntry.特 !== '未记录' ? libEntry.特 : '') || `${currentDomain}一带局部区域。`;
    const category = libEntry?.类 ?? '地形';
    const shortName = shortenLocalNodeName(id, currentDomain);
    const fullText = `${id} ${desc} ${category}`;

    const isWaterNode = /河|渠|津|渡|桥|泉|池|水|湾|湖|泽/.test(id) || (biome.primary === 'river' && /舟|江|河/.test(fullText));
    const isWallInside =
      biome.hasCityWall &&
      /百坊|皇城|内霜台|澄江台|西府|都堂|宫|殿|内城|皇阙/.test(id) &&
      !/废|郊|渠|外|津|渡|码头|黑市/.test(id);
    const isPeakNode = /峰|巅|崖|观月台|望乡台|演武|山脊|绝顶|高台/.test(fullText);

    // 语义初始锚点 (安全画框 x ∈ [110, 770], y ∈ [62, 306])
    let tx: number;
    let ty: number;

    if (hop === 'distant') {
      // 远景补景节点沿着画卷边缘外圈铺开
      const dIdx = distantIds.indexOf(id);
      const edgeAnchors: Point2D[] = [
        [152, 78],
        [726, 82],
        [724, 296],
        [156, 298],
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
      tx = 132 + orderScore * 124;
      ty = 104 + (orderScore % 2 === 0 ? -16 : 42) + (orderScore >= 4 ? 44 : 0);
    } else if (biome.primary === 'glacier') {
      const depthScore =
        /雪原|冰原|山口|灯塔/.test(id) ? 0
        : /冰崖|冰渊|北冥渊|裂隙/.test(id) ? 1
        : /冰窟|灵池|玄茧|核心/.test(id) ? 2
        : (hop === 0 ? 2 : hop === 1 ? 1 : 0);
      tx = 188 + depthScore * 246 + (fnv1aUnit(id, 3) - 0.5) * 44;
      ty = 94 + depthScore * 86 + (fnv1aUnit(id, 7) - 0.5) * 32;
    } else if (biome.primary === 'cavern') {
      const depthScore =
        /入口|浅渊|诡市|暗河|矿/.test(id) ? 0
        : /中渊|遗墟|皇陵|仙城|虫巢/.test(id) ? 1
        : 2;
      tx = 176 + depthScore * 252 + (fnv1aUnit(id, 5) - 0.5) * 56;
      ty = 96 + depthScore * 84 + (fnv1aUnit(id, 9) - 0.5) * 38;
    } else if (biome.primary === 'sect') {
      const elevScore =
        /剑庐|山门|外庐|山麓/.test(id) ? 0
        : /演武|藏剑|藏经|灵田/.test(id) ? 1
        : /峰|主殿|广场/.test(id) ? 1.65
        : /洞府$/.test(id) ? 2.55
        : /外院|内室|静室/.test(id) ? 3.35
        : 3.75;
      tx = 138 + elevScore * 162;
      ty = 286 - elevScore * 52 + (fnv1aUnit(id, 3) - 0.5) * 76;
      if (/演武/.test(id)) {
        tx = 308;
        ty = 282;
      } else if (/藏剑|藏经/.test(id)) {
        tx = 296;
        ty = 118;
      } else if (/观月/.test(id)) {
        tx = 736;
        ty = 78;
      } else if (/内室|静室/.test(id)) {
        tx = 738;
        ty = 236;
      } else if (/外院/.test(id)) {
        tx = 612;
        ty = 112;
      }
    } else if (biome.hasCityWall) {
      tx = isWallInside ? 598 : 242;
      ty = 192 + (fnv1aUnit(id, 13) - 0.5) * 80;
      if (/北|望北|北门/.test(id)) {
        tx = 422;
        ty = 72;
      }
      if (/南|城南/.test(id)) {
        tx = 322;
        ty = 298;
      }
      if (/城西|废漕渠|西郊/.test(id)) {
        tx = 164;
        ty = 222;
      }
      if (/西城|黑市|瓦市/.test(id)) {
        tx = 336;
        ty = 166;
      }
      if (/百坊|中枢|正殿|广场/.test(id)) {
        tx = 548;
        ty = 196;
      }
      if (/西府|内霜台/.test(id)) {
        tx = 716;
        ty = 104;
      }
      if (/东|澄江|东城/.test(id)) {
        tx = 728;
        ty = 276;
      }
    } else {
      // 通用方位词与拓扑跳数语义排布（含 river / frontier / archipelago）
      tx = 440 + (fnv1aUnit(id, 11) - 0.5) * 340;
      ty = 190 + (fnv1aUnit(id, 17) - 0.5) * 164;
      if (/北|朔|望北/.test(id)) ty = 74;
      else if (/南/.test(id)) ty = 298;
      if (/西|城西|西城/.test(id)) tx = 218;
      else if (/东|东城|澄江/.test(id)) tx = 668;
      if (/河|舟|江/.test(id)) {
        tx = 412;
        ty = 198;
      } else if (/渡|港|码头/.test(id)) {
        tx = 228;
        ty = 252;
      } else if (/峰|山|台/.test(id)) {
        tx = 664;
        ty = 96;
      } else if (/官道|古道|关|驿/.test(id)) {
        tx = 542;
        ty = 286;
      } else if (isCurrent && index === 0 && allLocalIds.length <= 3) {
        tx = 440;
        ty = 190;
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

  // 32 轮各向异性牌匾包围盒排斥弛豫（确保任意两节点的图标+牌匾包围盒零重叠碰撞）
  const PAD_X = 96;
  const PAD_TOP = 54;
  const PAD_BOTTOM = 68;
  const MIN_Y_GAP = 60;

  for (let iter = 0; iter < 32; iter++) {
    for (let i = 0; i < rawNodes.length; i++) {
      for (let j = i + 1; j < rawNodes.length; j++) {
        const a = rawNodes[i];
        const b = rawNodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const requiredX = Math.max(132, (a.plaqueWidth + b.plaqueWidth) * 0.5 + 24);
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

          // 优先沿更接近分离的轴推开，并辅以双轴柔和分离
          if (overlapX / requiredX < overlapY / requiredY) {
            const pushX = overlapX * 0.54 * signX;
            const pushY = overlapY * 0.14 * signY;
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
      const halfW = Math.max(PAD_X, n.plaqueWidth * 0.5 + 14);
      n.x = Math.max(halfW, Math.min(DIORAMA_WIDTH - halfW, n.x));
      n.y = Math.max(PAD_TOP, Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, n.y));
    }
  }

  // 最终确定性扫尾：若仍有极罕见残余碰撞，执行局部垂直/水平硬解耦
  for (let pass = 0; pass < 12; pass++) {
    let anyCollision = false;
    for (let i = 0; i < rawNodes.length; i++) {
      for (let j = i + 1; j < rawNodes.length; j++) {
        const a = rawNodes[i];
        const b = rawNodes[j];
        const reqX = (a.plaqueWidth + b.plaqueWidth) * 0.5 + 12;
        const reqY = 52;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < reqX && Math.abs(dy) < reqY) {
          anyCollision = true;
          const pushY = (reqY - Math.abs(dy)) * 0.55 + 2;
          if (dy >= 0) {
            a.y = Math.max(PAD_TOP, a.y - pushY);
            b.y = Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, b.y + pushY);
          } else {
            a.y = Math.min(DIORAMA_HEIGHT - PAD_BOTTOM, a.y + pushY);
            b.y = Math.max(PAD_TOP, b.y - pushY);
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
      const arcLift = biome.primary === 'sect' ? 20 : 12;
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
        controlPoint: [Math.round((currentNode.x + dNode.x) * 0.5), Math.round((currentNode.y + dNode.y) * 0.5 - 16)],
      });
    }
  }

  // ---- 步骤四：地形顺着节点「反向贴合生长」（Terrain-Snapping Synthesis） ----
  const terrain = synthesizeLocalTerrain(rawNodes, biome);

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

function synthesizeLocalTerrain(nodes: readonly LocalDioramaNode[], biome: LocalBiomeProfile): LocalTerrainGeometry {
  // 1. 城垣与百坊棋盘包络
  let cityWall: CityWallGeometry | null = null;
  const wallNodes = nodes.filter(n => n.isWallInside);
  if (biome.hasCityWall && wallNodes.length > 0) {
    const minX = Math.max(240, Math.min(...wallNodes.map(n => n.x)) - 96);
    const maxX = Math.min(DIORAMA_WIDTH - 24, Math.max(...wallNodes.map(n => n.x)) + 88);
    const minY = Math.max(22, Math.min(...wallNodes.map(n => n.y)) - 50);
    const maxY = Math.min(DIORAMA_HEIGHT - 26, Math.max(...wallNodes.map(n => n.y)) + 52);

    const gridCols: number[] = [];
    for (let gx = minX + 48; gx < maxX - 30; gx += 52) gridCols.push(Math.round(gx));
    const gridRows: number[] = [];
    for (let gy = minY + 18; gy < maxY - 28; gy += 44) gridRows.push(Math.round(gy));

    cityWall = {
      minX: Math.round(minX),
      minY: Math.round(minY),
      maxX: Math.round(maxX),
      maxY: Math.round(maxY),
      polygon: [
        [Math.round(minX + 24), Math.round(minY)],
        [Math.round(maxX), Math.round(minY)],
        [Math.round(maxX), Math.round(maxY)],
        [Math.round(minX + 28), Math.round(maxY)],
        [Math.round(minX), Math.round((minY + maxY) * 0.5)],
      ],
      avenueX: Math.round((minX + maxX) * 0.52),
      avenueY: Math.round((minY + maxY) * 0.5),
      gridCols,
      gridRows,
    };
  }

  // 2. 穿引涉水节点的蜿蜒水脉
  const rivers: RiverGeometry[] = [];
  const waterNodes = nodes.filter(n => n.isWaterNode).sort((a, b) => a.x - b.x);
  if (biome.primary === 'river') {
    const midY = waterNodes.length > 0 ? waterNodes.reduce((sum, n) => sum + n.y, 0) / waterNodes.length : 206;
    rivers.push({
      startWidth: 46,
      endWidth: 72,
      style: 'wide_river',
      waypoints: [
        [24, Math.round(midY + 18)],
        [235, Math.round(midY + 10)],
        [430, Math.round(midY - 8)],
        [645, Math.round(midY - 12)],
        [DIORAMA_WIDTH - 24, Math.round(midY + 4)],
      ],
    });
  } else if (biome.primary === 'underworld') {
    const bridge = nodes.find(n => /桥|忘川/.test(n.id)) ?? nodes[Math.floor(nodes.length * 0.5)] ?? nodes[0];
    if (bridge) {
      rivers.push({
        startWidth: 11,
        endWidth: 32,
        style: 'underworld',
        waypoints: [
          [124, 34],
          [Math.round(bridge.x - 56), Math.round(Math.max(58, bridge.y - 68))],
          [Math.round(bridge.x - 16), Math.round(bridge.y - 26)],
          [Math.round(bridge.x), Math.round(bridge.y)],
          [Math.round(bridge.x + 28), Math.round(Math.min(DIORAMA_HEIGHT - 36, bridge.y + 84))],
          [Math.round(Math.min(DIORAMA_WIDTH - 40, bridge.x + 68)), DIORAMA_HEIGHT - 18],
        ],
      });
    }
  } else if (waterNodes.length >= 2) {
    const first = waterNodes[0];
    const last = waterNodes[waterNodes.length - 1];
    rivers.push({
      startWidth: 5.5,
      endWidth: 9.5,
      style: 'normal',
      waypoints: [
        [Math.max(18, Math.round(first.x - 108)), Math.min(DIORAMA_HEIGHT - 24, Math.round(first.y + 72))],
        ...waterNodes.map(n => [Math.round(n.x), Math.round(n.y)] as Point2D),
        [Math.min(DIORAMA_WIDTH - 18, Math.round(last.x + 68)), Math.max(18, Math.round(last.y - 46))],
      ],
    });
  } else if (waterNodes.length === 1 && biome.hasWaterway) {
    const w = waterNodes[0];
    rivers.push({
      startWidth: 5.5,
      endWidth: 9.0,
      style: 'normal',
      waypoints: [
        [Math.max(20, Math.round(w.x - 140)), Math.min(DIORAMA_HEIGHT - 28, Math.round(w.y + 52))],
        [Math.round(w.x), Math.round(w.y)],
        [Math.min(DIORAMA_WIDTH - 20, Math.round(w.x + 150)), Math.max(24, Math.round(w.y - 48))],
      ],
    });
  }

  // 3. 层峦、云带、冰裂、彼岸花斑与岩窟边界
  const peaks: MountainStamp[] = [];
  const clouds: CloudBand[] = [];
  const iceCracks: Point2D[][] = [];
  const flowerPatches: Array<{ x: number; y: number; r: number }> = [];
  let cavernBoundary: Point2D[] | null = null;

  if (biome.primary === 'sect' || biome.primary === 'glacier' || biome.primary === 'frontier') {
    for (let c = 0; c < 3; c++) {
      clouds.push({
        x: 245 + c * 215,
        y: 306 - c * 60,
        rx: 190,
        ry: 34,
        rotation: -0.12,
      });
    }
    for (const n of nodes) {
      peaks.push({
        x: Math.round(n.x + 8),
        y: Math.round(n.y - 6),
        scale: n.isPeakNode ? 1.25 : 0.88,
        snow: biome.primary === 'glacier' || /雪|冰|寒/.test(n.id),
      });
    }
    if (biome.primary === 'glacier') {
      iceCracks.push(
        [
          [104, 152],
          [336, 224],
          [568, 314],
        ],
        [
          [274, 58],
          [442, 182],
          [698, 232],
        ],
      );
    }
  } else {
    if (cityWall) {
      peaks.push({ x: 96, y: 84, scale: 0.95, snow: biome.weatherMood === 'snow' });
      peaks.push({ x: 146, y: 66, scale: 0.78, snow: biome.weatherMood === 'snow' });
    }
    for (const n of nodes) {
      if (n.isPeakNode) {
        peaks.push({ x: Math.round(n.x), y: Math.round(n.y - 8), scale: 1.25, snow: biome.weatherMood === 'snow' });
      }
    }
  }

  if (biome.primary === 'underworld') {
    const flowerNode = nodes.find(n => /花|原/.test(n.id)) ?? nodes[0];
    if (flowerNode) {
      for (let f = 0; f < 24; f++) {
        flowerPatches.push({
          x: Math.round(flowerNode.x + (fnv1aUnit(`flx:${f}`, 1) - 0.5) * 124),
          y: Math.round(flowerNode.y + (fnv1aUnit(`fly:${f}`, 2) - 0.5) * 70),
          r: 1.8 + (f % 3) * 0.6,
        });
      }
    }
  }

  if (biome.primary === 'cavern' && nodes.length > 0) {
    const minX = Math.max(26, Math.min(...nodes.map(n => n.x)) - 84);
    const maxX = Math.min(DIORAMA_WIDTH - 26, Math.max(...nodes.map(n => n.x)) + 84);
    const minY = Math.max(24, Math.min(...nodes.map(n => n.y)) - 48);
    const maxY = Math.min(DIORAMA_HEIGHT - 24, Math.max(...nodes.map(n => n.y)) + 48);
    cavernBoundary = [
      [Math.round(minX + 28), Math.round(minY)],
      [Math.round((minX + maxX) * 0.5), Math.round(minY - 8)],
      [Math.round(maxX - 24), Math.round(minY + 6)],
      [Math.round(maxX + 10), Math.round((minY + maxY) * 0.5)],
      [Math.round(maxX - 18), Math.round(maxY)],
      [Math.round((minX + maxX) * 0.48), Math.round(maxY + 8)],
      [Math.round(minX + 16), Math.round(maxY - 6)],
      [Math.round(minX - 8), Math.round((minY + maxY) * 0.48)],
    ];
  }

  const moonPos: Point2D | null = biome.weatherMood === 'moon' ? [756, 70] : null;

  return {
    cityWall,
    rivers,
    peaks,
    clouds,
    iceCracks,
    flowerPatches,
    cavernBoundary,
    moonPos,
  };
}
