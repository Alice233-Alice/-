import {
  COSMOS_PLANE_LABELS,
  GENERIC_MAP_LAYERS,
  MACRO_DOMAIN_NAMES,
  MAP_ANCHOR_ALIASES,
  SPECIFIC_MAP_DOMAINS,
  isGenericMapLayer,
  isSpecificMapDomain,
  resolveCosmosPlane,
  type CosmosPlane,
  type ResolveCosmosPlaneInput,
} from '../灯火阑珊/map-system';

export { COSMOS_PLANE_LABELS, MACRO_DOMAIN_NAMES, resolveCosmosPlane };
export type { CosmosPlane, ResolveCosmosPlaneInput };

const GENERIC_LAYERS = GENERIC_MAP_LAYERS;
const SPECIFIC_DOMAINS = SPECIFIC_MAP_DOMAINS;

const DOMAIN_KEYWORDS: Record<string, string[]> = {
  神州: [
    '神州',
    '中州',
    '中原',
    '春明京',
    '大夏帝阙',
    '大夏仙朝',
    '通津都会',
    '万象森罗坊',
    '流素灵境',
    '抱雪峰',
    '忘机剑庐',
    '长明仙宫',
    '鸣玉山',
    '问道峰',
    '太虚蜃楼',
    '哭肉山',
    '九曲天河',
    '十万巫山',
  ],
  东苍: ['东苍', '东荒', '建木', '苍木龙吟阁', '浮云朝露阁', '晴岚花谷', '云梦药宫', '红树迷泽', '牵丝阁', '遗誓林'],
  南炎: ['南炎', '南疆', '赤霞高原', '丹阳离火宫', '千岛琉璃湾', '流霞夜市', '铸日崖', '烬天教', '劫灰神祠', '汤谷灵泉'],
  西庚: [
    '西庚',
    '西漠',
    '垂曜殿',
    '琼轮垂曜宫',
    '白帝刀城',
    '白虎天堑',
    '天脊雪岭',
    '蚀灵死漠',
    '坠星焦原',
    '青冥天羽氏',
    '云栖浮石境',
    '惊秋剑宗',
    '沉沙古庭',
  ],
  北冥: ['北冥', '北域', '寒玉京', '珊瑚海市', '泣珠幻海庭', '长昼雪原', '封星冰窟', '北冥渊', '雪痕冰原', '永夜冰封古陆'],
  四海: ['四海', '外海'],
  潮音海: ['潮音海'],
  龙眠海: ['龙眠海', '云泽国', '水晶王城'],
  蓬莱幻海: ['蓬莱幻海'],
  北冥冰海: ['北冥冰海'],
  无尽洋: ['无尽洋'],
  天泣洋: ['天泣洋'],
  永夜海域: ['永夜海域', '归墟之海'],
  天渊: ['天渊', '九天罡风层', '浮空星辰冢', '古战残骨带', '渊核断口'],
  星陨废墟: ['星陨废墟', '下霄', '万里云洋'],
  太古战场: ['太古战场', '九天遗迹', '中霄', '巡天星墟', '古天庭断阙', '登仙台'],
  天道裂隙: ['天道裂隙', '上霄', '琉璃界膜'],
  归墟: ['归墟', '甘渊骊宫', '少昊弃琴谷'],
  碎金渊: ['碎金渊', '万剑冢', '残剑滩', '断刃崖', '万剑深渊'],
  黄泉古迹: [
    '黄泉古迹',
    '黄泉',
    '忘川',
    '望乡台',
    '唤名花原',
    '轮回井',
    '太素寒泉',
    '彼岸提灯人',
    '无间轮回道',
    '忘川风月楼',
    '九泉幽界',
  ],
  无尽炎渊: ['无尽炎渊', '炎渊', '九渊地脉', '地心火狱', '千机诡市', '暗河灵窟', '沉陆遗墟', '地壳裂海'],
  雷暴海: ['雷暴海', '赤霄阁', '浮空雷磁崖'],
  龙眠海峡: ['龙眠海峡', '红树水巷', '眠龙拱门', '眠龙渊', '叹喟坟场'],
  苍茫古径: ['苍茫古径', '老槐海驿', '断桥碑林', '青藤关'],
  赤金走廊: ['赤金走廊', '折柳关', '三岔口绿洲', '碎金峡谷', '赤焰裂谷'],
  雪线: ['雪线', '融雪驿', '冰年轮原野', '蓝焰灯塔'],
  神木枯冢: ['神木枯冢', '万古枯荣渊', '枯骨外林', '畸变藤狱', '枯荣死核'],
  倒悬天墟: ['倒悬天墟', '五行逆反界'],
};

export const ALL_KNOWN_REGIONS = [...GENERIC_LAYERS, ...SPECIFIC_DOMAINS] as readonly string[];
export const GENERIC_LAYERS_LIST = [...GENERIC_LAYERS] as readonly string[];
export const SPECIFIC_DOMAINS_LIST = [...SPECIFIC_DOMAINS] as readonly string[];

export const isSpecificDomain = (value: string): boolean => isSpecificMapDomain(value);
export const isGenericLayer = (value: string): boolean => isGenericMapLayer(value);

export const normalizeRegionName = (value: string): string => {
  const cleaned = String(value || '').trim();
  if (!cleaned) return '';

  const parts = cleaned
    .split(/[·•\-—_：:／/|]/)
    .map(s => s.trim())
    .filter(Boolean);

  if (parts.length >= 2 && ALL_KNOWN_REGIONS.includes(parts[0])) {
    return parts.slice(1).join('');
  }
  return cleaned;
};

export const extractDomainFromText = (text: string): string => {
  const source = String(text || '');
  if (!source) return '';

  for (const domain of [...SPECIFIC_DOMAINS].sort((left, right) => right.length - left.length)) {
    if (source.includes(domain)) return domain;
  }

  for (const [alias, domain] of Object.entries(MAP_ANCHOR_ALIASES).sort(
    ([left], [right]) => right.length - left.length,
  )) {
    if (source.includes(alias)) return domain;
  }

  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    if (keywords.some(k => source.includes(k))) return domain;
  }

  return '';
};

const inferDomainFromRecord = <TValue>(
  currentRegionRaw: string,
  currentRegion: string,
  record: Record<string, TValue> | undefined,
  getDomain: (value: TValue) => string | undefined,
): string => {
  if (!record) return '';

  const rawRegion = String(currentRegionRaw || '').trim();
  const candidates = Array.from(
    new Set(
      [rawRegion, currentRegion, normalizeRegionName(rawRegion), normalizeRegionName(currentRegion)].filter(Boolean),
    ),
  );

  for (const candidate of candidates) {
    const directMatch = record[candidate];
    const directDomain = directMatch ? String(getDomain(directMatch) || '').trim() : '';
    if (isSpecificDomain(directDomain) || isGenericLayer(directDomain)) {
      return directDomain;
    }
  }

  let bestMatch = '';
  let bestDomain = '';

  for (const [name, value] of Object.entries(record)) {
    const domain = String(getDomain(value) || '').trim();
    if (!isSpecificDomain(domain) && !isGenericLayer(domain)) continue;

    const normalizedName = normalizeRegionName(name);
    if (!normalizedName) continue;

    const matched = candidates.some(
      candidate => candidate.includes(normalizedName) || normalizedName.includes(candidate),
    );
    if (!matched) continue;

    if (normalizedName.length > bestMatch.length) {
      bestMatch = normalizedName;
      bestDomain = domain;
    }
  }

  return bestDomain;
};

export const inferLayerFromTrack = (
  currentRegionRaw: string,
  layerRaw: string,
  environmentDesc: string,
  locationLib?: Record<string, { 域?: string }>,
  worldMap?: Record<string, { layer?: string }>,
  previousLayer?: string,
): string => {
  const currentRegion = normalizeRegionName(currentRegionRaw);
  const layer = String(layerRaw || '').trim();
  const prev = String(previousLayer || '').trim();

  const inlineDomain = extractDomainFromText(String(currentRegionRaw || ''));
  if (inlineDomain) return inlineDomain;

  const locationDomain = inferDomainFromRecord(currentRegionRaw, currentRegion, locationLib, value =>
    String((value as { 域?: string })?.域 || ''),
  );
  if (isSpecificDomain(locationDomain)) return locationDomain;

  const mapDomain = inferDomainFromRecord(currentRegionRaw, currentRegion, worldMap, value =>
    String((value as { layer?: string })?.layer || ''),
  );
  if (isSpecificDomain(mapDomain)) return mapDomain;

  if (isSpecificDomain(layer)) return layer;

  if (isGenericLayer(layer)) {
    const fallbackDomain = extractDomainFromText(
      `${String(currentRegionRaw || '')} ${currentRegion} ${String(environmentDesc || '')}`,
    );
    if (fallbackDomain) return fallbackDomain;

    // 当前地点库/世界地图已经明确写了泛层级时，以当前记录为准，不能继承上一地点的旧地域。
    if (isGenericLayer(locationDomain)) return locationDomain;
    if (isGenericLayer(mapDomain)) return mapDomain;
    return layer;
  }

  if (isSpecificDomain(prev)) return prev;

  return layer;
};
