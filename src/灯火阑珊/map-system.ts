export const GENERIC_MAP_LAYERS = ['天层', '地层', '下层'] as const;

export const LAND_MAP_DOMAINS = ['神州', '东苍', '南炎', '西庚', '北冥'] as const;

/**
 * 海域在地图定位中与五大地域同级；“四海”仅保留为旧数据和总称入口。
 */
export const SEA_MAP_DOMAINS = [
  '四海',
  '潮音海',
  '龙眠海',
  '蓬莱幻海',
  '北冥冰海',
  '无尽洋',
  '天泣洋',
  '永夜海域',
  '雷暴海',
] as const;

export const BORDER_MAP_DOMAINS = ['苍茫古径', '赤金走廊', '雪线', '龙眠海峡'] as const;
export const CELESTIAL_MAP_DOMAINS = ['天渊', '星陨废墟', '太古战场', '天道裂隙'] as const;
export const ABYSS_MAP_DOMAINS = ['归墟', '碎金渊', '黄泉古迹', '无尽炎渊', '神木枯冢'] as const;
export const SPECIAL_MAP_DOMAINS = ['倒悬天墟'] as const;

export const SPECIFIC_MAP_DOMAINS = [
  ...LAND_MAP_DOMAINS,
  ...SEA_MAP_DOMAINS,
  ...BORDER_MAP_DOMAINS,
  ...CELESTIAL_MAP_DOMAINS,
  ...ABYSS_MAP_DOMAINS,
  ...SPECIAL_MAP_DOMAINS,
] as const;

/** 地点库“域”允许使用的完整标准值。 */
export const LOCATION_DOMAIN_VALUES = [...GENERIC_MAP_LAYERS, ...SPECIFIC_MAP_DOMAINS] as const;

export const MAP_ANCHOR_ALIASES: Record<string, string> = {
  中州: '神州',
  中原: '神州',
  东荒: '东苍',
  南疆: '南炎',
  西漠: '西庚',
  北域: '北冥',
  外海: '四海',
  归墟之海: '永夜海域',
  万剑冢: '碎金渊',
  '碎金渊·万剑冢': '碎金渊',
  下霄: '星陨废墟',
  '星陨废墟（下霄）': '星陨废墟',
  中霄: '太古战场',
  九天遗迹: '太古战场',
  '太古战场·九天遗迹（中霄）': '太古战场',
  上霄: '天道裂隙',
  '天道裂隙（上霄）': '天道裂隙',
  '九霄天界（上中下霄）': '九霄',
  九霄天界: '九霄',
  苍穹九霄: '九霄',
  九渊地脉: '无尽炎渊',
  九泉幽界: '黄泉古迹',
  幽界: '黄泉古迹',
  忘川: '黄泉古迹',
  '倒悬天墟·五行逆反界': '倒悬天墟',
};

/** 四重乾坤立体界域：苍穹九霄 / 山海表界 / 九渊地脉 / 九泉幽界 */
export type CosmosPlane = 'sky' | 'surface' | 'subterranean' | 'underworld';

export const COSMOS_PLANE_LABELS: Record<CosmosPlane, string> = {
  sky: '苍穹九霄',
  surface: '山海表界',
  subterranean: '九渊地脉',
  underworld: '九泉幽界',
};

/** 宏观大域与重洋名录：用于局域风物图自动剥离宏观出口，避免混入局部坊巷/房间拓扑。 */
export const MACRO_DOMAIN_NAMES: ReadonlySet<string> = new Set([
  ...GENERIC_MAP_LAYERS,
  ...LAND_MAP_DOMAINS,
  ...SEA_MAP_DOMAINS,
  '九霄',
  '苍穹九霄',
  '九霄天界',
  '山海表界',
  '九渊地脉',
  '九泉幽界',
  '幽界',
  '下霄',
  '中霄',
  '上霄',
]);

export interface ResolveCosmosPlaneInput {
  domain?: string;
  layer?: string;
  region?: string;
  desc?: string;
}

// 优先拦截易因含“冥 / 渊 / 中渊 / 窟”被误判的表界实域与沧海禁地
const SURFACE_GUARD_PATTERN =
  /北冥冰海|北冥渊|北冥|封星冰窟|雪痕冰原|永夜海域|永夜冰封古陆|寒玉京|珊瑚海市|长昼雪原|甘渊骊宫|少昊弃琴谷|外渊混沌涡流|外渊·混沌涡流|中渊·少昊弃琴谷|内渊·甘渊骊宫|归墟|碎金渊|万剑冢|残剑滩|断刃崖|万剑深渊|先天金髓|眠龙渊|眠龙拱门|青冥天羽|神木枯冢|万古枯荣渊|坠星焦原|天渊投影|巫山天堑虚瀑|巫山虚瀑|无尽炎渊裂口|苍茫古径|赤金走廊|龙眠海峡|潮音海|龙眠海|蓬莱幻海|无尽洋|天泣洋|雷暴海|茫茫赤洋|冰渊/u;

const SKY_PLANE_PATTERN =
  /苍穹九霄|九霄天界|九霄|上霄|中霄|下霄|天渊|星陨废墟|太古战场|九天遗迹|天道裂隙|琉璃界膜|九天罡风|万里云洋|巡天星墟|古天庭断阙|荒废登仙台|浮空星辰冢|古战残骨带|渊核断口|雷鲸洄游|死寂黑孔/u;

const UNDERWORLD_PLANE_PATTERN =
  /九泉幽界|九泉|幽界|阴世|冥界|黄泉|忘川|奈何|望乡台|望乡|轮回井|轮回道|轮回石门|唤名花原|太素寒泉|彼岸提灯|彼岸花原|彼岸|枉死残城|阴司旧衙|阴阳缝隙|忘川风月楼|亘古石门|跨界排浊冥脉/u;

const SUBTERRANEAN_PLANE_PATTERN =
  /九渊地脉|九渊|地底|浅渊|中渊·沉陆|深渊·地壳|暗河灵窟|沉陆遗墟|地壳裂海|无尽炎渊|炎渊|地心火狱|千机诡市|地下暗河|暗河|溶洞|地窟|矿窟|岩浆暗海|地煞罡风|盲眼异族|噬灵虫巢|覆灭古皇陵|沉陆古仙城|赤焰层|白焰层|青焰层|黑焰层|虚无火核/u;

const SURFACE_CONTINENT_PATTERN = /神州|东苍|南炎|西庚|四海|雪线|倒悬天墟|流素灵境|九曲天河|十万巫山/u;

const classifyCosmosText = (source: string): CosmosPlane | null => {
  if (!source) return null;
  if (SURFACE_GUARD_PATTERN.test(source)) return 'surface';
  if (SKY_PLANE_PATTERN.test(source)) return 'sky';
  if (UNDERWORLD_PLANE_PATTERN.test(source)) return 'underworld';
  if (SUBTERRANEAN_PLANE_PATTERN.test(source)) return 'subterranean';
  if (SURFACE_CONTINENT_PATTERN.test(source)) return 'surface';
  return null;
};

/**
 * 解析四重乾坤界域归属（苍穹九霄 / 山海表界 / 九渊地脉 / 九泉幽界）。
 * 严格防误判：北冥、北冥渊、封星冰窟、归墟（含外渊/中渊/内渊）、碎金渊、眠龙渊等均归表界 `'surface'`。
 */
export const resolveCosmosPlane = (input: string | ResolveCosmosPlaneInput): CosmosPlane => {
  const normalized: ResolveCosmosPlaneInput =
    typeof input === 'string' ? { region: input, domain: input } : (input ?? {});
  const region = text(normalized.region);
  const domain = text(normalized.domain);
  const layer = text(normalized.layer);
  const desc = text(normalized.desc);

  if (region) {
    const byRegion = classifyCosmosText(region);
    if (byRegion) return byRegion;
  }

  if (domain && domain !== region) {
    const byDomain = classifyCosmosText(domain);
    if (byDomain) return byDomain;
  }

  const effectiveLayer = layer || (isGenericMapLayer(domain) ? domain : '');
  if (effectiveLayer === '天层') return 'sky';
  if (effectiveLayer === '下层') {
    const context = `${region} ${domain} ${desc}`;
    if (UNDERWORLD_PLANE_PATTERN.test(context)) return 'underworld';
    if (SUBTERRANEAN_PLANE_PATTERN.test(context)) return 'subterranean';
    if (/中渊|深渊|地脉|矿脉|熔岩|火狱|地宫|古墓/u.test(context) && !SURFACE_GUARD_PATTERN.test(context)) {
      return 'subterranean';
    }
    return 'underworld';
  }

  if (desc) {
    const byDesc = classifyCosmosText(desc);
    if (byDesc) return byDesc;
  }

  return 'surface';
};

const mapDomainSet = new Set<string>(SPECIFIC_MAP_DOMAINS);
const genericLayerSet = new Set<string>(GENERIC_MAP_LAYERS);
const searchableAnchors = [...SPECIFIC_MAP_DOMAINS].sort((left, right) => right.length - left.length);
const searchableAliases = Object.entries(MAP_ANCHOR_ALIASES).sort(([left], [right]) => right.length - left.length);

const text = (value: unknown): string => String(value ?? '').trim();

export const isSpecificMapDomain = (value: unknown): boolean => mapDomainSet.has(text(value));
export const isGenericMapLayer = (value: unknown): boolean => genericLayerSet.has(text(value));

export const normalizeMapAnchor = (value: unknown): string => {
  const normalized = text(value);
  if (!normalized) return '';
  if (mapDomainSet.has(normalized)) return normalized;
  if (MAP_ANCHOR_ALIASES[normalized]) return MAP_ANCHOR_ALIASES[normalized];

  for (const anchor of searchableAnchors) {
    if (normalized.includes(anchor)) return anchor;
  }
  for (const [alias, anchor] of searchableAliases) {
    if (normalized.includes(alias)) return anchor;
  }
  return '';
};

type LocationRecord = Record<string, { 域?: string; 特?: string }>;
type WorldMapRecord = Record<string, { layer?: string; desc?: string; connections?: string[] }>;

export interface ResolveMapAnchorInput {
  currentRegion: string;
  currentDomain?: string;
  environmentDesc?: string;
  anchors?: Record<string, string>;
  locationLib?: LocationRecord;
  worldMap?: WorldMapRecord;
}

const findRecordValue = <T>(record: Record<string, T> | undefined, region: string): T | undefined => {
  if (!record || !region) return undefined;
  if (record[region]) return record[region];

  const normalizedRegion = region.replace(/[\s·•\-—_：:／/|]/g, '');
  return Object.entries(record).find(([name]) => {
    const normalizedName = text(name).replace(/[\s·•\-—_：:／/|]/g, '');
    return normalizedName && (normalizedRegion.includes(normalizedName) || normalizedName.includes(normalizedRegion));
  })?.[1];
};

/**
 * 解析伪同层地图落点。优先级：显式锚点 > 当前地点就是地图域 > 地点库域 > 描述中的地图域 > 已推断地域。
 */
export const resolveMapAnchor = ({
  currentRegion,
  currentDomain = '',
  environmentDesc = '',
  anchors,
  locationLib,
  worldMap,
}: ResolveMapAnchorInput): string => {
  const region = text(currentRegion);
  const explicitAnchor = normalizeMapAnchor(anchors?.[region]);
  if (explicitAnchor) return explicitAnchor;

  const directRegion = normalizeMapAnchor(region);
  if (directRegion) return directRegion;

  const location = findRecordValue(locationLib, region);
  const locationDomain = normalizeMapAnchor(location?.域);
  if (locationDomain) return locationDomain;

  const mapEntry = findRecordValue(worldMap, region);
  const descriptiveAnchor = normalizeMapAnchor(
    [location?.特, mapEntry?.desc, ...(mapEntry?.connections ?? []), environmentDesc].filter(Boolean).join(' '),
  );
  if (descriptiveAnchor) return descriptiveAnchor;

  return normalizeMapAnchor(currentDomain);
};
