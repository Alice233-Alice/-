import {
  COSMOS_PLANE_LABELS,
  resolveCosmosPlane,
  resolveMapAnchor,
  type CosmosPlane,
} from '../../灯火阑珊/map-system';
import { DEFAULT_CHARACTER_LIB } from '../../灯火阑珊/schema/characters';
import { DEFAULT_FACTIONS } from '../../灯火阑珊/schema/world';
import type { JourneyLength } from '../../灯火阑珊/schema/journeys';
import { inferTaskReferences } from '../affairs';
import { inferLayerFromTrack } from '../region-utils';
import type { SchemaType } from '../schema';
import type { LocalDioramaNode, LocalDioramaScene } from './local-diorama';
import {
  ALL_WORLD_POIS,
  findWorldPoiByName,
  matchesPoiName,
  type WorldPoi,
} from './world-geography';

export interface MapTaskBeacon {
  id: string;
  name: string;
  type: string;
  target: string;
  progress: string;
  nextStep: string;
  isTracked: boolean;
}

export interface MapWorldEventBeacon {
  id: string;
  summary: string;
  stage: string;
  place: string;
  nextStep: string;
  impact: string;
}

export interface MapCompanionPresence {
  name: string;
  kind: 'present' | 'stationed' | 'promise' | 'home_sect';
  relation: string;
  detail: string;
}

export interface MapFactionPresence {
  name: string;
  alignment: '正' | '魔' | '中';
  power: string;
  scale: string;
  reputationValue: number | null;
  reputationRelation: string;
  isHostile: boolean;
}

export interface MapNodeIntelligence {
  nodeId: string;
  tasks: MapTaskBeacon[];
  hasTrackedTask: boolean;
  worldEvents: MapWorldEventBeacon[];
  companions: MapCompanionPresence[];
  factions: MapFactionPresence[];
  hostileAlert: boolean;
  hostileReasons: string[];
  domainTaskCount: number;
  domainEventCount: number;
}

export interface TravelActionOption {
  id: 'walk' | 'stealth' | 'scout' | 'route_chain' | 'inquire_way';
  label: string;
  title: string;
  prompt: string;
  emphasis: 'primary' | 'stealth' | 'secondary';
  recommended?: boolean;
}

export interface MapJourneyPresetPayload {
  tone?: string;
  scope: JourneyLength;
  companions: string[];
  preference: string;
}

export interface TravelDecision {
  targetId: string;
  targetName: string;
  targetDomain: string;
  targetPlane: CosmosPlane;
  distanceTier: 'current' | 'hop1' | 'local_chain' | 'cross_region';
  danger: number;
  riskLevel: '安稳' | '低险' | '中险' | '高危' | '绝地';
  riskWarnings: string[];
  severeInjuryWarning: string | null;
  shortestPath: string[];
  actions: TravelActionOption[];
  realmTravelScale: string;
  transitArrayNote: string | null;
  officialCheckWarning: string | null;
  planeEntryHint: string | null;
  journeyPreset: MapJourneyPresetPayload | null;
}

export type MapIntelligenceStateInput = Pick<SchemaType, '本尊' | '世界地图' | '地点库'> &
  Partial<
    Pick<
      SchemaType,
      '任务列表' | '世界图志' | '红颜' | '红颜角色库' | '宗门势力库' | '声望系统' | '当前处境' | '$地图锚点'
    >
  >;

const HOSTILE_RELATION_PATTERN = /缉|捕|仇|敌|追杀|死敌|通缉|锁城|悬赏/u;
const HEAVY_BURDEN_PATTERN = /重创|濒危|枯竭|吃紧|重伤|残破|枯涸/u;

function normalizeKey(value: string): string {
  return String(value ?? '')
    .trim()
    .replace(/[\s·•\-—_：:／/|（）()]/gu, '');
}

function textMatchesPlace(text: string, placeName: string, aliases: readonly string[] = []): boolean {
  const normText = normalizeKey(text);
  if (!normText) return false;
  const candidates = [placeName, ...aliases].map(normalizeKey).filter(c => c.length > 1);
  return candidates.some(c => normText.includes(c) || c.includes(normText));
}

function isReputationHostile(value: number | null, relation: string): boolean {
  if (value !== null && value <= -20) return true;
  return HOSTILE_RELATION_PATTERN.test(relation);
}

function getMergedFactions(state: MapIntelligenceStateInput) {
  return {
    ...DEFAULT_FACTIONS,
    ...(state.宗门势力库 ?? {}),
  };
}

function getMergedCharacterLib(state: MapIntelligenceStateInput) {
  return {
    ...DEFAULT_CHARACTER_LIB,
    ...(state.红颜角色库 ?? {}),
  };
}

function collectKnownPlaceNames(state: MapIntelligenceStateInput, extraNames: readonly string[]): string[] {
  const names = new Set<string>(extraNames);
  for (const name of Object.keys(state.世界地图 ?? {})) names.add(name);
  for (const name of Object.keys(state.地点库 ?? {})) names.add(name);
  for (const poi of ALL_WORLD_POIS) {
    names.add(poi.name);
    names.add(poi.shortName);
    for (const alias of poi.aliases ?? []) names.add(alias);
  }
  return Array.from(names).filter(n => n.trim().length > 1);
}

function resolveTrackedTaskId(state: MapIntelligenceStateInput, preferredTaskId = ''): string {
  const tasks = state.任务列表 ?? {};
  if (preferredTaskId && tasks[preferredTaskId] && (!tasks[preferredTaskId].状态 || tasks[preferredTaskId].状态 === '进行中')) {
    return preferredTaskId;
  }
  const active = Object.entries(tasks).filter(([, t]) => !t.状态 || t.状态 === '进行中');
  return active.find(([, t]) => t.类型 === '主线')?.[0] ?? active[0]?.[0] ?? '';
}

function collectReputationMatchesForPlace(
  state: MapIntelligenceStateInput,
  placeName: string,
  placeDesc: string,
  factionNames: readonly string[],
): { factions: MapFactionPresence[]; hostileReasons: string[] } {
  const allFactions = getMergedFactions(state);
  const repMap = state.声望系统 ?? {};
  const matchedFactionSet = new Set<string>(factionNames);
  const placeCorpus = `${placeName} ${placeDesc}`;

  for (const [fName, fInfo] of Object.entries(allFactions)) {
    if (matchedFactionSet.has(fName)) continue;
    const fPlace = String(fInfo?.地 ?? '');
    if (
      (fName.length > 1 && placeCorpus.includes(fName)) ||
      (fPlace.length > 1 && textMatchesPlace(fPlace, placeName))
    ) {
      matchedFactionSet.add(fName);
    }
  }

  // 同时扫描声望系统中的动态势力（如 白榆王朝·内霜台 / 澄江台门阀）
  const matchedDynamicRepNames: string[] = [];
  const placeSegments = placeName
    .split(/[·•\-—_：:]/u)
    .map(s => s.trim())
    .filter(s => s.length >= 2);
  for (const repName of Object.keys(repMap)) {
    if (matchedFactionSet.has(repName)) continue;
    const repSegments = repName
      .split(/[·•\-—_：:]/u)
      .map(s => s.trim())
      .filter(s => s.length >= 2);
    const matched =
      placeCorpus.includes(repName) ||
      repSegments.some(seg => placeCorpus.includes(seg)) ||
      placeSegments.some(seg => repName.includes(seg));
    if (matched) {
      matchedDynamicRepNames.push(repName);
    }
  }

  const factions: MapFactionPresence[] = [];
  const hostileReasons: string[] = [];

  for (const fName of matchedFactionSet) {
    const info = allFactions[fName as keyof typeof allFactions];
    // 查找直接或分段匹配的声望记录
    const repEntry =
      repMap[fName] ??
      Object.entries(repMap).find(([rName]) => rName.includes(fName) || fName.includes(rName))?.[1];
    const repVal = repEntry ? Number(repEntry.值) : null;
    const repRel = repEntry ? String(repEntry.关系 ?? '') : '';
    const hostile = isReputationHostile(repVal, repRel);
    if (hostile) {
      hostileReasons.push(`${fName}${repVal !== null ? `(${repVal})` : ''}${repRel ? ` · ${repRel}` : ''}`);
    }
    factions.push({
      name: fName,
      alignment: info?.营 ?? '中',
      power: info?.力 ?? '未知',
      scale: info?.模 ?? '小',
      reputationValue: repVal,
      reputationRelation: repRel,
      isHostile: hostile,
    });
  }

  for (const repName of matchedDynamicRepNames) {
    const repEntry = repMap[repName];
    if (!repEntry) continue;
    const repVal = Number(repEntry.值);
    const repRel = String(repEntry.关系 ?? '');
    const hostile = isReputationHostile(repVal, repRel);
    if (hostile) {
      hostileReasons.push(`${repName}(${repVal})${repRel ? ` · ${repRel}` : ''}`);
    }
    factions.push({
      name: repName,
      alignment: '中',
      power: '势域势力',
      scale: '特',
      reputationValue: repVal,
      reputationRelation: repRel,
      isHostile: hostile,
    });
  }

  return { factions, hostileReasons };
}

/**
 * 聚合局部风物图全部节点的情报（任务 / 世闻 / 红颜 / 宗门声望敌对预警）
 */
export function buildLocalIntelligenceMap(
  scene: LocalDioramaScene,
  state: MapIntelligenceStateInput,
  trackedTaskId = '',
): Record<string, MapNodeIntelligence> {
  const effectiveTrackedId = resolveTrackedTaskId(state, trackedTaskId);
  const knownPeople = Object.keys({ ...getMergedCharacterLib(state), ...(state.红颜 ?? {}) });
  const knownPlaces = collectKnownPlaceNames(
    state,
    scene.nodes.map(n => n.name),
  );
  const knownItems: string[] = [];

  const result: Record<string, MapNodeIntelligence> = {};

  for (const node of scene.nodes) {
    const tasks: MapTaskBeacon[] = [];
    for (const [id, task] of Object.entries(state.任务列表 ?? {})) {
      if (task.状态 && task.状态 !== '进行中') continue;
      const refs = inferTaskReferences(task, { people: knownPeople, places: knownPlaces, items: knownItems });
      const matched = refs.places.some(p => textMatchesPlace(p, node.name, [node.shortName]));
      if (matched) {
        tasks.push({
          id,
          name: task.名称 || id,
          type: task.类型 || '支线',
          target: task.目标 || '',
          progress: task.进度 || '',
          nextStep: task.下一步 || '',
          isTracked: id === effectiveTrackedId,
        });
      }
    }

    const worldEvents: MapWorldEventBeacon[] = [];
    for (const [id, ev] of Object.entries(state.世界图志 ?? {})) {
      if (ev.状态 !== '活跃') continue;
      const evPlace = ev.地点 ?? '';
      const evCorpus = `${evPlace} ${ev.事件 ?? ''} ${ev.最近变化 ?? ''} ${ev.下一步 ?? ''}`;
      if (textMatchesPlace(evPlace, node.name, [node.shortName]) || (node.shortName.length >= 2 && evCorpus.includes(node.shortName))) {
        worldEvents.push({
          id,
          summary: ev.事件 || id,
          stage: ev.阶段 || '征兆',
          place: evPlace || node.name,
          nextStep: ev.下一步 || ev.最近变化 || '',
          impact: ev.影响等级 || '微澜',
        });
      }
    }

    const companions: MapCompanionPresence[] = [];
    const seenCompanions = new Set<string>();
    const currentSituation = String(state.当前处境 ?? '');
    for (const [name, comp] of Object.entries(state.红颜 ?? {})) {
      const stationedAt = String(comp?.修炼状态?.地点 ?? '').trim();
      if (stationedAt && textMatchesPlace(stationedAt, node.name, [node.shortName])) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'stationed',
          relation: comp.关系 || '相识',
          detail: `当前驻守于此（${comp.修炼状态?.方式 || comp.修炼状态?.阶段 || '静修'}）`,
        });
        continue;
      }
      if (node.hop === 0 && !stationedAt && currentSituation.includes(name)) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'present',
          relation: comp.关系 || '同行',
          detail: '此刻同在此处',
        });
        continue;
      }
      const promise = String(comp?.关系上下文?.未了约定 ?? '').trim();
      if (promise && (promise.includes(node.name) || (node.shortName.length >= 2 && promise.includes(node.shortName)))) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'promise',
          relation: comp.关系 || '故人',
          detail: `故人有约：${promise}`,
        });
      }
    }

    const { factions, hostileReasons } = collectReputationMatchesForPlace(state, node.name, node.desc, []);

    result[node.id] = {
      nodeId: node.id,
      tasks,
      hasTrackedTask: tasks.some(t => t.isTracked),
      worldEvents,
      companions,
      factions,
      hostileAlert: hostileReasons.length > 0,
      hostileReasons,
      domainTaskCount: tasks.length,
      domainEventCount: worldEvents.length,
    };
  }

  return result;
}

/**
 * 聚合宏观山海图（任意界域）全部 POI 的情报，含红颜常驻道场与大域任务/世闻汇总计数
 */
export function buildWorldIntelligenceMap(
  pois: readonly WorldPoi[],
  state: MapIntelligenceStateInput,
  trackedTaskId = '',
): {
  byPoiId: Record<string, MapNodeIntelligence>;
  domainTaskCounts: Record<string, number>;
  domainEventCounts: Record<string, number>;
} {
  const effectiveTrackedId = resolveTrackedTaskId(state, trackedTaskId);
  const charLib = getMergedCharacterLib(state);
  const knownPeople = Object.keys({ ...charLib, ...(state.红颜 ?? {}) });
  const knownPlaces = collectKnownPlaceNames(
    state,
    pois.flatMap(p => [p.name, p.shortName, ...(p.aliases ?? [])]),
  );

  // 先统计各大域的任务与世闻总数
  const domainTaskCounts: Record<string, number> = {};
  const domainEventCounts: Record<string, number> = {};

  const parsedTasks = Object.entries(state.任务列表 ?? {})
    .filter(([, t]) => !t.状态 || t.状态 === '进行中')
    .map(([id, task]) => {
      const refs = inferTaskReferences(task, { people: knownPeople, places: knownPlaces, items: [] });
      const domains = new Set<string>();
      for (const place of refs.places) {
        const anchor = resolveMapAnchor({
          currentRegion: place,
          anchors: state.$地图锚点,
          locationLib: state.地点库,
          worldMap: state.世界地图,
        });
        if (anchor) domains.add(anchor);
      }
      for (const d of domains) {
        domainTaskCounts[d] = (domainTaskCounts[d] ?? 0) + 1;
      }
      return { id, task, refs, domains };
    });

  const parsedEvents = Object.entries(state.世界图志 ?? {})
    .filter(([, ev]) => ev.状态 === '活跃')
    .map(([id, ev]) => {
      const evPlace = ev.地点 ?? '';
      const anchor = resolveMapAnchor({
        currentRegion: evPlace,
        environmentDesc: ev.事件,
        anchors: state.$地图锚点,
        locationLib: state.地点库,
        worldMap: state.世界地图,
      });
      if (anchor) {
        domainEventCounts[anchor] = (domainEventCounts[anchor] ?? 0) + 1;
      }
      return { id, ev, anchor };
    });

  const byPoiId: Record<string, MapNodeIntelligence> = {};

  for (const poi of pois) {
    const tasks: MapTaskBeacon[] = [];
    for (const item of parsedTasks) {
      const directMatch = item.refs.places.some(p => matchesPoiName(poi, p));
      if (directMatch) {
        tasks.push({
          id: item.id,
          name: item.task.名称 || item.id,
          type: item.task.类型 || '支线',
          target: item.task.目标 || '',
          progress: item.task.进度 || '',
          nextStep: item.task.下一步 || '',
          isTracked: item.id === effectiveTrackedId,
        });
      }
    }

    const worldEvents: MapWorldEventBeacon[] = [];
    for (const item of parsedEvents) {
      const evPlace = item.ev.地点 ?? '';
      const evCorpus = `${evPlace} ${item.ev.事件 ?? ''}`;
      if (matchesPoiName(poi, evPlace) || matchesPoiName(poi, evCorpus)) {
        worldEvents.push({
          id: item.id,
          summary: item.ev.事件 || item.id,
          stage: item.ev.阶段 || '征兆',
          place: evPlace || poi.name,
          nextStep: item.ev.下一步 || item.ev.最近变化 || '',
          impact: item.ev.影响等级 || '微澜',
        });
      }
    }

    const companions: MapCompanionPresence[] = [];
    const seenCompanions = new Set<string>();

    // 1. 已结识红颜驻守或未了约定
    for (const [name, comp] of Object.entries(state.红颜 ?? {})) {
      const stationedAt = String(comp?.修炼状态?.地点 ?? '').trim();
      if (stationedAt && matchesPoiName(poi, stationedAt)) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'stationed',
          relation: comp.关系 || '相识',
          detail: `驻守于此（${stationedAt}）`,
        });
        continue;
      }
      const promise = String(comp?.关系上下文?.未了约定 ?? '').trim();
      if (promise && (matchesPoiName(poi, promise) || promise.includes(poi.shortName))) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'promise',
          relation: comp.关系 || '故人',
          detail: `故人有约：${promise}`,
        });
      }
    }

    // 2. 宏观常驻宗门/道场红颜（来自红颜角色库.属 与 POI companionNames）
    for (const name of poi.companionNames ?? []) {
      if (seenCompanions.has(name)) continue;
      const lib = charLib[name as keyof typeof charLib];
      const dynamicComp = state.红颜?.[name];
      seenCompanions.add(name);
      companions.push({
        name,
        kind: 'home_sect',
        relation: dynamicComp?.关系 || '道场常驻',
        detail: lib?.属 ? `常驻道场 · ${lib.属}` : '常驻道场',
      });
    }
    for (const [name, lib] of Object.entries(charLib)) {
      if (seenCompanions.has(name)) continue;
      const home = String(lib?.属 ?? '');
      if (home && matchesPoiName(poi, home)) {
        seenCompanions.add(name);
        companions.push({
          name,
          kind: 'home_sect',
          relation: state.红颜?.[name]?.关系 || '道场常驻',
          detail: `常驻道场 · ${home}`,
        });
      }
    }

    const { factions, hostileReasons } = collectReputationMatchesForPlace(
      state,
      poi.name,
      poi.desc,
      poi.factionNames ?? [],
    );

    byPoiId[poi.id] = {
      nodeId: poi.id,
      tasks,
      hasTrackedTask: tasks.some(t => t.isTracked),
      worldEvents,
      companions,
      factions,
      hostileAlert: hostileReasons.length > 0,
      hostileReasons,
      domainTaskCount: domainTaskCounts[poi.domain] ?? tasks.length,
      domainEventCount: domainEventCounts[poi.domain] ?? worldEvents.length,
    };
  }

  return { byPoiId, domainTaskCounts, domainEventCounts };
}

/**
 * 严格对齐《[地图] 九野通衢·寰宇阵枢.yaml》的全境界跨洲跋涉时标
 */
export function describeRealmTravelScale(levelRaw: number): string {
  const level = Math.max(0, Math.floor(Number(levelRaw) || 0));
  if (level <= 4) {
    return '万里山海阻绝，凡俗舟车穷尽一生难渡重洋；跨洲须寻仙都【洲际星枢】、要冲【关津官阵】或鬼市【荒墟暗桩】。';
  }
  if (level <= 8) {
    return '筑基期御使飞舟横渡一洲或大洋需阅尽寒暑（半年至经年），宜借【九野阵枢】折跃节省光阴。';
  }
  if (level <= 12) {
    return '金丹期遁光飞舟横渡一洲或大洋约需一二月，若赶时辰可借仙都星枢或关津官阵。';
  }
  if (level <= 16) {
    return '元婴期横渡山海约需旬日至月余（已达多数生命禁地最低涉足门槛）。';
  }
  if (level <= 24) {
    return '化神/炼虚期撕裂长空横渡一洲或大洋约需数日。';
  }
  if (level <= 32) {
    return '合体/大乘期一步千里，横渡一洲或大洋仅需数个时辰至一日。';
  }
  return '渡劫期及以上缩地成寸，跨洲越海瞬息可至。';
}

export function classifyDangerLevel(danger: number): TravelDecision['riskLevel'] {
  if (danger >= 90) return '绝地';
  if (danger >= 70) return '高危';
  if (danger >= 50) return '中险';
  if (danger >= 30) return '低险';
  return '安稳';
}

function getPlaneEntryHint(targetPlane: CosmosPlane, currentPlane: CosmosPlane): string | null {
  if (targetPlane === currentPlane) return null;
  if (targetPlane === 'underworld') {
    return '【跨界入幽界】掘穿九渊地脉亦莫能及；须寻神州西南巫山天河沉水虚瀑，或借阳世古祠荒渡阴阳缝隙滑入。';
  }
  if (targetPlane === 'subterranean') {
    return '【跨界潜九渊】地底岩层与磁煞大幅压制神识，入渊必携引路罗盘与定脉灵灯，谨防塌方与毒瘴倒灌。';
  }
  if (targetPlane === 'sky') {
    return '【跨界登九霄】须穿透九天罡风层方可登临下霄万里云洋；逆登中霄须借朔日天渊空间涟漪，登临上霄唯入战场中心死寂黑孔。';
  }
  return '【返归山海表界】须循界域裂口、归途渡口或九野阵枢折返五洲九海表界。';
}

function hasAnyGlobalHostileReputation(state: MapIntelligenceStateInput): string[] {
  const reasons: string[] = [];
  for (const [name, entry] of Object.entries(state.声望系统 ?? {})) {
    const val = Number(entry?.值 ?? 0);
    const rel = String(entry?.关系 ?? '');
    if (isReputationHostile(val, rel)) {
      reasons.push(`${name}(${val}${rel ? `·${rel}` : ''})`);
    }
  }
  return reasons;
}

export type TravelTarget =
  | { kind: 'local'; node: LocalDioramaNode; intelligence?: MapNodeIntelligence }
  | { kind: 'world'; poi: WorldPoi; intelligence?: MapNodeIntelligence };

/**
 * 综合风险、三级距离行止起念与《九野通衢》跨洲路途推演器
 */
export function buildTravelDecision(
  target: TravelTarget,
  state: MapIntelligenceStateInput,
): TravelDecision {
  const protagonist = state.本尊;
  const currentRegion = String(protagonist?.行踪?.当前区域 ?? '未知之地').trim() || '未知之地';
  const currentDomain =
    resolveMapAnchor({
      currentRegion,
      currentDomain: protagonist?.行踪?.所属层级,
      environmentDesc: protagonist?.行踪?.环境描述,
      anchors: state.$地图锚点,
      locationLib: state.地点库,
      worldMap: state.世界地图,
    }) ||
    inferLayerFromTrack(
      currentRegion,
      protagonist?.行踪?.所属层级 ?? '地层',
      protagonist?.行踪?.环境描述 ?? '',
      state.地点库,
      state.世界地图,
    ) ||
    '神州';
  const currentPlane = resolveCosmosPlane({
    region: currentRegion,
    domain: currentDomain,
    layer: protagonist?.行踪?.所属层级,
    desc: protagonist?.行踪?.环境描述,
  });

  const targetId = target.kind === 'local' ? target.node.id : target.poi.id;
  const targetName = target.kind === 'local' ? target.node.name : target.poi.name;
  const targetDomain = target.kind === 'local' ? target.node.domain : target.poi.domain;
  const targetDanger = target.kind === 'local' ? target.node.danger : target.poi.danger;
  const targetPlane: CosmosPlane =
    target.kind === 'world'
      ? target.poi.plane
      : resolveCosmosPlane({ region: target.node.name, domain: target.node.domain, desc: target.node.desc });
  const intel = target.intelligence;

  const riskLevel = classifyDangerLevel(targetDanger);
  const riskWarnings: string[] = [];

  if (intel?.hostileAlert) {
    riskWarnings.push(`敌对缉捕预警：${intel.hostileReasons.join('、')}`);
  }

  const burden = protagonist?.战斗状态?.负荷;
  const bodyBurden = String(burden?.肉身 ?? '无恙');
  const qiBurden = String(burden?.真元 ?? '充盈');
  const hasHeavyBurden = HEAVY_BURDEN_PATTERN.test(bodyBurden) || HEAVY_BURDEN_PATTERN.test(qiBurden);
  let severeInjuryWarning: string | null = null;
  if (hasHeavyBurden && (targetDanger >= 50 || intel?.hostileAlert)) {
    severeInjuryWarning = `重创慎往：当前肉身「${bodyBurden}」/ 真元「${qiBurden}」，冒然前往高危之地极易陷险。`;
    riskWarnings.push(severeInjuryWarning);
  }

  const level = Number(protagonist?.等级 ?? 1);
  if (targetDanger >= 85 && level < 13) {
    riskWarnings.push('绝域威压：此地多为元婴以上生命禁地，低阶修士轻入十死无生。');
  }

  const realmTravelScale = describeRealmTravelScale(level);
  const planeEntryHint = getPlaneEntryHint(targetPlane, currentPlane);

  const globalHostiles = hasAnyGlobalHostileReputation(state);
  const officialCheckWarning =
    globalHostiles.length > 0 || intel?.hostileAlert
      ? '身负悬赏或敌对缉捕入【关津官阵】恐遭锁阵围捕，宜易容伪牒或寻地下【荒墟暗桩】潜渡。'
      : null;

  // 在场同行红颜（供随心寻途预填；若已有明确非当前驻守地点，不因当前处境文本误判在场）
  const currentSituation = String(state.当前处境 ?? '');
  const presentCompanions = Object.keys(state.红颜 ?? {})
    .filter(name => {
      const stationedAt = String(state.红颜?.[name]?.修炼状态?.地点 ?? '').trim();
      if (stationedAt) return textMatchesPlace(stationedAt, currentRegion);
      return currentSituation.includes(name);
    })
    .slice(0, 2);

  // 判断距离等级并生成行动闭环
  let distanceTier: TravelDecision['distanceTier'];
  let shortestPath: string[] = [currentRegion, targetName];
  const actions: TravelActionOption[] = [];
  let transitArrayNote: string | null = null;
  let journeyPreset: MapJourneyPresetPayload | null = null;

  if (target.kind === 'local') {
    const hop = target.node.hop;
    shortestPath = target.node.shortestPath;
    if (hop === 0) {
      distanceTier = 'current';
    } else if (hop === 1) {
      distanceTier = 'hop1';
      const preferStealth = targetDanger >= 50 || Boolean(intel?.hostileAlert) || Boolean(severeInjuryWarning);
      actions.push(
        {
          id: 'walk',
          label: '循路前往',
          title: `前往 · ${targetName}`,
          prompt: `离开${currentRegion}，沿通路动身前往${targetName}。`,
          emphasis: preferStealth ? 'secondary' : 'primary',
          recommended: !preferStealth,
        },
        {
          id: 'stealth',
          label: '敛息潜往',
          title: `潜往 · ${targetName}`,
          prompt: `自${currentRegion}收敛气息行迹，借环境掩护避开耳目暗哨，谨慎潜往${targetName}探看虚实。`,
          emphasis: 'stealth',
          recommended: preferStealth,
        },
        {
          id: 'scout',
          label: '隔途打探',
          title: `打探 · ${targetName}`,
          prompt: `暂留${currentRegion}未贸然动身，先留意观察或向周遭打探${targetName}眼下的防卫与动静。`,
          emphasis: 'secondary',
        },
      );
    } else if (hop === 2 || hop === 3) {
      distanceTier = 'local_chain';
      const viaNodes = shortestPath.slice(1, -1);
      const viaText = viaNodes.length > 0 ? viaNodes.join('、') : currentRegion;
      actions.push(
        {
          id: 'route_chain',
          label: '循线起念前往',
          title: `取道前往 · ${targetName}`,
          prompt: `由${currentRegion}出发，拟取道${viaText}，设法前往${targetName}。`,
          emphasis: 'primary',
          recommended: true,
        },
        {
          id: 'scout',
          label: '沿途打探风声',
          title: `打探 · ${targetName}`,
          prompt: `暂留${currentRegion}，先打探经由${viaText}前往${targetName}沿途的关卡、防卫与风声。`,
          emphasis: 'secondary',
        },
      );
    } else {
      distanceTier = 'cross_region';
    }
  } else {
    // World POI: check whether it matches current region directly
    const matchedCurrentPoi = findWorldPoiByName(currentRegion, currentPlane);
    if (matchedCurrentPoi?.id === target.poi.id || target.poi.name === currentRegion) {
      distanceTier = 'current';
    } else {
      distanceTier = 'cross_region';
    }
  }

  if (distanceTier === 'cross_region') {
    transitArrayNote =
      targetPlane === 'surface'
        ? '跨洲可借五大仙都【洲际星枢】（瞬息折跃）、走廊海港【关津官阵】（查验路引，约半个时辰）或鬼市【荒墟暗桩】（免查但落点偶有漂移）。'
        : `目标位于【${COSMOS_PLANE_LABELS[targetPlane]}】，常规表界星枢不可直达，须循专有跨界门径或绝天古阵。`;

    actions.push({
      id: 'inquire_way',
      label: '打听赴此门径',
      title: `问津 · ${targetName}`,
      prompt: `在${currentRegion}一带打听前往「${targetName}」（${targetDomain}）的舆图海路、阵枢门径与沿途忌讳。`,
      emphasis: 'secondary',
    });

    const toneHint =
      targetDanger >= 80 ? '探险'
      : intel?.companions.length ? '重逢'
      : '游历';

    journeyPreset = {
      tone: toneHint,
      scope: targetPlane !== currentPlane ? '长篇' : '短篇',
      companions: presentCompanions,
      preference: `欲寻机缘前往「${targetName}」（${targetDomain}·${COSMOS_PLANE_LABELS[targetPlane]}）一带游历探访，查探当地风物与机缘动向。`,
    };
  }

  return {
    targetId,
    targetName,
    targetDomain,
    targetPlane,
    distanceTier,
    danger: targetDanger,
    riskLevel,
    riskWarnings,
    severeInjuryWarning,
    shortestPath,
    actions,
    realmTravelScale,
    transitArrayNote,
    officialCheckWarning,
    planeEntryHint,
    journeyPreset,
  };
}
