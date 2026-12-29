import { resolveRarityTier, type RarityTier } from '../rarity';
import {
  OPENING_BIRTHPLACES,
  OPENING_HEROINE_CUTS,
  OPENING_HEROINE_LINKS,
  OPENING_IDENTITIES,
  OPENING_IMMORTAL_ROOTS,
  OPENING_KARMIC_RELICS,
  OPENING_MARTIAL_PATHS,
  OPENING_REALM_TIERS,
  OPENING_SCENARIO_PRESETS,
  OPENING_STORM_EYES,
  OPENING_TRAITS,
} from './catalog-data';
import type {
  CosmosPlane,
  OpeningBirthplaceSpec,
  OpeningHeroineCutId,
  OpeningHeroineCutSpec,
  OpeningHeroineLinkSpec,
  OpeningIdentityGroup,
  OpeningIdentitySpec,
  OpeningImmortalRootSpec,
  OpeningKarmicRelicSpec,
  OpeningLocationType,
  OpeningMartialPathSpec,
  OpeningPathCategory,
  OpeningRealmTierSpec,
  OpeningScenarioPresetSpec,
  OpeningStormEyeSpec,
  OpeningTraitSpec,
} from './types';

export interface SplitParenTextResult {
  main: string;
  sub: string;
}

/**
 * 将含括号附注的根骨/体魄/功法词条优雅拆分为主词与小注，供无截断双行排版。
 */
export function splitParenText(raw: unknown): SplitParenTextResult {
  const text = String(raw ?? '').trim();
  if (!text) return { main: '', sub: '' };

  const match = text.match(/^(.+?)\s*(?:（([^）]+)）|\(([^)]+)\))\s*$/u);
  if (match) {
    const main = match[1].trim();
    const sub = (match[2] ?? match[3] ?? '').trim();
    if (main) return { main, sub };
  }

  return { main: text, sub: '' };
}

export interface PlaneVisualMeta {
  id: CosmosPlane;
  label: string;
  seal: string;
  icon: string;
  subtitle: string;
}

export const PLANE_VISUAL_META: Readonly<Record<CosmosPlane, PlaneVisualMeta>> = {
  surface: {
    id: 'surface',
    label: '山海表界',
    seal: '表',
    icon: 'fa-solid fa-mountain-sun',
    subtitle: '五域四海与三十宗门烟火地脉',
  },
  sky: {
    id: 'sky',
    label: '苍穹九霄',
    seal: '霄',
    icon: 'fa-solid fa-cloud-sun',
    subtitle: '浮岛云洋与巡天星墟断阙',
  },
  subterranean: {
    id: 'subterranean',
    label: '九渊地脉',
    seal: '渊',
    icon: 'fa-solid fa-dungeon',
    subtitle: '地下暗河诡市与沉陆古仙城',
  },
  underworld: {
    id: 'underworld',
    label: '九泉幽界',
    seal: '冥',
    icon: 'fa-solid fa-moon',
    subtitle: '忘川断桥画舫与黄泉古迹',
  },
};

export function getPlaneVisualMeta(plane: unknown): PlaneVisualMeta {
  if (typeof plane === 'string' && plane in PLANE_VISUAL_META) {
    return PLANE_VISUAL_META[plane as CosmosPlane];
  }
  return PLANE_VISUAL_META.surface;
}

export interface ScenarioVisualMeta {
  id: string;
  seal: string;
  icon: string;
  tier: RarityTier;
  shortTag: string;
  accentTone: 'gold' | 'jade' | 'crimson' | 'info' | 'relation';
}

export const SCENARIO_VISUAL_META_MAP: Readonly<Record<string, ScenarioVisualMeta>> = {
  preset_chunming_frost: {
    id: 'preset_chunming_frost',
    seal: '霜账',
    icon: 'fa-solid fa-fan',
    tier: 'heaven',
    shortTag: '纯凡庙堂 · 君凤仪',
    accentTone: 'crimson',
  },
  preset_banxian_jade: {
    id: 'preset_banxian_jade',
    seal: '双鱼',
    icon: 'fa-solid fa-yin-yang',
    tier: 'earth',
    shortTag: '微末仙途 · 虞汐颜',
    accentTone: 'jade',
  },
  preset_baoxue_sword: {
    id: 'preset_baoxue_sword',
    seal: '听剑',
    icon: 'fa-solid fa-khanda',
    tier: 'heaven',
    shortTag: '剑宗寒松 · 白清弦',
    accentTone: 'info',
  },
  preset_daxia_phoenix: {
    id: 'preset_daxia_phoenix',
    seal: '悬壶',
    icon: 'fa-solid fa-mortar-pestle',
    tier: 'earth',
    shortTag: '布衣医士 · 南宫云裳',
    accentTone: 'gold',
  },
  preset_chuiyao_escape: {
    id: 'preset_chuiyao_escape',
    seal: '月影',
    icon: 'fa-solid fa-moon',
    tier: 'mystic',
    shortTag: '大漠刀风 · 朔璃鸢',
    accentTone: 'relation',
  },
  preset_fuyun_bow: {
    id: 'preset_fuyun_bow',
    seal: '晨露',
    icon: 'fa-solid fa-wind',
    tier: 'earth',
    shortTag: '东苍飞舟 · 安迟迟',
    accentTone: 'jade',
  },
  preset_chixiao_thunder: {
    id: 'preset_chixiao_thunder',
    seal: '淬雷',
    icon: 'fa-solid fa-bolt',
    tier: 'earth',
    shortTag: '雷海战意 · 沈倩宁',
    accentTone: 'crimson',
  },
  preset_beiming_bell: {
    id: 'preset_beiming_bell',
    seal: '铜铃',
    icon: 'fa-solid fa-bell',
    tier: 'heaven',
    shortTag: '北冥极光 · 梦杳泠',
    accentTone: 'info',
  },
  preset_wangchuan_dream: {
    id: 'preset_wangchuan_dream',
    seal: '幽帆',
    icon: 'fa-solid fa-ferry',
    tier: 'heaven',
    shortTag: '九泉典忆 · 晚棠',
    accentTone: 'relation',
  },
  preset_jiehui_ash: {
    id: 'preset_jiehui_ash',
    seal: '劫灰',
    icon: 'fa-solid fa-fire-flame-curved',
    tier: 'immortal',
    shortTag: '孤客重修 · 自由沙盒',
    accentTone: 'gold',
  },
};

const SCENARIO_BY_ID = new Map<string, OpeningScenarioPresetSpec>(
  OPENING_SCENARIO_PRESETS.map(item => [item.id, item]),
);

export function getScenarioVisualMeta(presetOrId: OpeningScenarioPresetSpec | string): ScenarioVisualMeta {
  const id = typeof presetOrId === 'string' ? presetOrId : presetOrId.id;
  const matched = SCENARIO_VISUAL_META_MAP[id];
  if (matched) return matched;
  const spec = typeof presetOrId === 'string' ? SCENARIO_BY_ID.get(presetOrId) : presetOrId;
  const cleanName = (spec?.name ?? '山海').replace(/[^一-龥]/gu, '');
  return {
    id: id || 'scenario_unknown',
    seal: cleanName.slice(0, 2) || '奇局',
    icon: 'fa-solid fa-scroll',
    tier: 'mystic',
    shortTag: spec?.tagline?.split('·')[0]?.trim() || '山海奇局',
    accentTone: 'gold',
  };
}

export interface BirthplaceVisualMeta {
  seal: string;
  icon: string;
  tier: RarityTier;
  planeLabel: string;
  typeLabel: string;
  tone: 'gold' | 'jade' | 'crimson' | 'info';
}

const LOCATION_TYPE_META: Readonly<
  Record<OpeningLocationType, { seal: string; icon: string; tone: BirthplaceVisualMeta['tone'] }>
> = {
  宗门: { seal: '宗', icon: 'fa-solid fa-torii-gate', tone: 'gold' },
  城镇: { seal: '城', icon: 'fa-solid fa-city', tone: 'jade' },
  秘境: { seal: '秘', icon: 'fa-solid fa-gem', tone: 'info' },
  禁地: { seal: '禁', icon: 'fa-solid fa-skull-crossbones', tone: 'crimson' },
  遗迹: { seal: '遗', icon: 'fa-solid fa-landmark', tone: 'gold' },
  地形: { seal: '岳', icon: 'fa-solid fa-mountain', tone: 'jade' },
};

const BIRTHPLACE_CATEGORY_SEAL: Readonly<
  Record<OpeningBirthplaceSpec['category'], { seal: string; icon: string }>
> = {
  sect: { seal: '宗', icon: 'fa-solid fa-torii-gate' },
  mortal_realm: { seal: '朝', icon: 'fa-solid fa-landmark-dome' },
  martial_hall: { seal: '武', icon: 'fa-solid fa-shield-halved' },
  cross_plane: { seal: '界', icon: 'fa-solid fa-compass' },
  landmark: { seal: '胜', icon: 'fa-solid fa-mountain-sun' },
};

const BIRTHPLACE_BY_ID = new Map<string, OpeningBirthplaceSpec>(
  OPENING_BIRTHPLACES.map(item => [item.id, item]),
);

function dangerToTier(danger: number): RarityTier {
  if (danger >= 82) return 'immortal';
  if (danger >= 65) return 'heaven';
  if (danger >= 45) return 'earth';
  if (danger >= 26) return 'mystic';
  if (danger >= 15) return 'yellow';
  return 'mortal';
}

export function getBirthplaceVisualMeta(bpOrId: OpeningBirthplaceSpec | string | null | undefined): BirthplaceVisualMeta {
  const bp = typeof bpOrId === 'string' ? BIRTHPLACE_BY_ID.get(bpOrId) : bpOrId;
  if (!bp) {
    return {
      seal: '地',
      icon: 'fa-solid fa-location-dot',
      tier: 'yellow',
      planeLabel: '山海表界',
      typeLabel: '地形',
      tone: 'gold',
    };
  }

  const planeMeta = getPlaneVisualMeta(bp.plane);
  const typeMeta = LOCATION_TYPE_META[bp.locationType] ?? LOCATION_TYPE_META.地形;
  const catMeta = BIRTHPLACE_CATEGORY_SEAL[bp.category];

  let seal = catMeta?.seal ?? typeMeta.seal;
  let icon = catMeta?.icon ?? typeMeta.icon;
  if (bp.plane === 'underworld') {
    seal = '冥';
    icon = 'fa-solid fa-moon';
  } else if (bp.plane === 'sky') {
    seal = '霄';
    icon = 'fa-solid fa-cloud-sun';
  } else if (bp.plane === 'subterranean') {
    seal = '渊';
    icon = 'fa-solid fa-dungeon';
  } else if (bp.category === 'landmark') {
    seal = typeMeta.seal;
    icon = typeMeta.icon;
  }

  return {
    seal,
    icon,
    tier: dangerToTier(bp.danger),
    planeLabel: planeMeta.label,
    typeLabel: bp.locationType,
    tone: bp.danger >= 65 ? 'crimson' : bp.supportsMortal ? 'jade' : typeMeta.tone,
  };
}

export interface IdentityGroupVisualMeta {
  id: OpeningIdentityGroup;
  label: string;
  seal: string;
  icon: string;
}

export const IDENTITY_GROUP_VISUAL_META: Readonly<Record<OpeningIdentityGroup, IdentityGroupVisualMeta>> = {
  sect_thirty: { id: 'sect_thirty', label: '三十宗门', seal: '宗', icon: 'fa-solid fa-torii-gate' },
  mortal_polity: { id: 'mortal_polity', label: '五域凡俗', seal: '朝', icon: 'fa-solid fa-crown' },
  martial_order: { id: 'martial_order', label: '武林门庭', seal: '武', icon: 'fa-solid fa-khanda' },
  cross_plane_native: { id: 'cross_plane_native', label: '跨界奇身', seal: '奇', icon: 'fa-solid fa-compass' },
};

export interface CampVisualMeta {
  camp: OpeningIdentitySpec['camp'];
  label: string;
  seal: string;
  icon: string;
  tone: 'jade' | 'crimson' | 'gold' | 'info';
}

export const CAMP_VISUAL_META: Readonly<Record<OpeningIdentitySpec['camp'], CampVisualMeta>> = {
  正: { camp: '正', label: '正道门庭', seal: '正', icon: 'fa-solid fa-sun', tone: 'jade' },
  魔: { camp: '魔', label: '魔门诡道', seal: '魔', icon: 'fa-solid fa-fire-flame-curved', tone: 'crimson' },
  中: { camp: '中', label: '中立隐脉', seal: '中', icon: 'fa-solid fa-scale-balanced', tone: 'info' },
  俗: { camp: '俗', label: '凡俗江湖', seal: '俗', icon: 'fa-solid fa-landmark', tone: 'gold' },
};

export interface IdentityVisualMeta {
  seal: string;
  icon: string;
  tier: RarityTier;
  campLabel: string;
  campTone: CampVisualMeta['tone'];
  groupLabel: string;
}

const IDENTITY_BY_ID = new Map<string, OpeningIdentitySpec>(
  OPENING_IDENTITIES.map(item => [item.id, item]),
);

export function getIdentityVisualMeta(identityOrId: OpeningIdentitySpec | string | null | undefined): IdentityVisualMeta {
  const item = typeof identityOrId === 'string' ? IDENTITY_BY_ID.get(identityOrId) : identityOrId;
  if (!item) {
    return {
      seal: '客',
      icon: 'fa-solid fa-id-badge',
      tier: 'yellow',
      campLabel: '山海散客',
      campTone: 'gold',
      groupLabel: '出身门庭',
    };
  }
  const campMeta = CAMP_VISUAL_META[item.camp] ?? CAMP_VISUAL_META.俗;
  const groupMeta = IDENTITY_GROUP_VISUAL_META[item.group] ?? IDENTITY_GROUP_VISUAL_META.mortal_polity;
  const tier: RarityTier =
    item.group === 'cross_plane_native'
      ? 'heaven'
      : item.group === 'sect_thirty'
        ? Math.abs(item.reputationValue) >= 30
          ? 'earth'
          : 'mystic'
        : item.group === 'martial_order'
          ? 'mystic'
          : 'yellow';

  return {
    seal: campMeta.seal,
    icon: groupMeta.icon,
    tier,
    campLabel: campMeta.label,
    campTone: campMeta.tone,
    groupLabel: groupMeta.label,
  };
}

export interface PathVisualMeta {
  id: OpeningPathCategory;
  label: string;
  motto: string;
  seal: string;
  glyph: string;
  icon: string;
  tier: RarityTier;
  summary: string;
}

export const PATH_VISUAL_META: Readonly<Record<OpeningPathCategory, PathVisualMeta>> = {
  immortal: {
    id: 'immortal',
    label: '仙途求道',
    motto: '餐霞吐纳 · 叩问长生',
    seal: '仙',
    glyph: '☯',
    icon: 'fa-solid fa-yin-yang',
    tier: 'heaven',
    summary: '灵根吐纳天地灵机，结丹成婴叩问长生大道。',
  },
  mortal_martial: {
    id: 'mortal_martial',
    label: '凡武争锋',
    motto: '零阶武骨 · 以武破钧',
    seal: '武',
    glyph: '⚔',
    icon: 'fa-solid fa-khanda',
    tier: 'earth',
    summary: '血肉凡躯打熬筋骨真罡，沙场江湖以武破万法。',
  },
  pure_mortal: {
    id: 'pure_mortal',
    label: '红尘凡躯',
    motto: '布衣执棋 · 烟火立身',
    seal: '凡',
    glyph: '🪶',
    icon: 'fa-solid fa-feather-pointed',
    tier: 'mystic',
    summary: '无灵根无武艺，凭书契智谋、仁术人情立身山海。',
  },
};

export function getPathVisualMeta(pathCategory: unknown): PathVisualMeta {
  if (typeof pathCategory === 'string' && pathCategory in PATH_VISUAL_META) {
    return PATH_VISUAL_META[pathCategory as OpeningPathCategory];
  }
  return PATH_VISUAL_META.immortal;
}

export interface RootVisualMeta {
  seal: string;
  icon: string;
  tier: RarityTier;
  shortLabel: string;
  gradeLabel: string;
}

const IMMORTAL_ROOT_VISUAL_MAP: Readonly<Record<string, Omit<RootVisualMeta, 'gradeLabel'>>> = {
  root_five_mixed: { seal: '杂', icon: 'fa-solid fa-circle-nodes', tier: 'yellow', shortLabel: '五行杂根' },
  root_three_earth: { seal: '岳', icon: 'fa-solid fa-mountain', tier: 'yellow', shortLabel: '厚土三根' },
  root_dual_wood_water: { seal: '泽', icon: 'fa-solid fa-seedling', tier: 'mystic', shortLabel: '木水双根' },
  root_dual_gold_fire: { seal: '锋', icon: 'fa-solid fa-fire', tier: 'mystic', shortLabel: '金火双根' },
  root_single_water: { seal: '渊', icon: 'fa-solid fa-water', tier: 'earth', shortLabel: '太素单水' },
  root_single_gold: { seal: '剑', icon: 'fa-solid fa-khanda', tier: 'earth', shortLabel: '太白单金' },
  root_variant_wind: { seal: '风', icon: 'fa-solid fa-wind', tier: 'heaven', shortLabel: '罡风异根' },
  root_variant_thunder: { seal: '雷', icon: 'fa-solid fa-bolt', tier: 'heaven', shortLabel: '赤霄狂雷' },
  root_variant_ice: { seal: '霜', icon: 'fa-solid fa-snowflake', tier: 'heaven', shortLabel: '玄冥寒冰' },
  root_heaven_sword: { seal: '天', icon: 'fa-solid fa-star', tier: 'immortal', shortLabel: '天金剑骨' },
};

const ROOT_GRADE_TIER: Readonly<Record<OpeningImmortalRootSpec['grade'], RarityTier>> = {
  杂: 'yellow',
  双: 'mystic',
  单: 'earth',
  异: 'heaven',
  天: 'immortal',
};

const ROOT_BY_ID = new Map<string, OpeningImmortalRootSpec>(
  OPENING_IMMORTAL_ROOTS.map(item => [item.id, item]),
);

export function getImmortalRootVisualMeta(rootOrId: OpeningImmortalRootSpec | string | null | undefined): RootVisualMeta {
  const id = typeof rootOrId === 'string' ? rootOrId : rootOrId?.id ?? '';
  const spec = typeof rootOrId === 'string' ? ROOT_BY_ID.get(rootOrId) : rootOrId;
  const matched = IMMORTAL_ROOT_VISUAL_MAP[id];
  if (matched) {
    return {
      ...matched,
      gradeLabel: spec ? `${spec.grade}灵根` : '灵根',
    };
  }
  const grade = spec?.grade ?? '杂';
  return {
    seal: grade,
    icon: 'fa-solid fa-yin-yang',
    tier: ROOT_GRADE_TIER[grade] ?? 'yellow',
    shortLabel: spec?.name?.slice(0, 4) || '先天灵根',
    gradeLabel: `${grade}灵根`,
  };
}

export interface MartialPathVisualMeta {
  seal: string;
  icon: string;
  tier: RarityTier;
  shortLabel: string;
}

const MARTIAL_PATH_VISUAL_MAP: Readonly<Record<string, MartialPathVisualMeta>> = {
  mar_balu: { seal: '霸', icon: 'fa-solid fa-shield-halved', tier: 'earth', shortLabel: '霸炉横练' },
  mar_junheng: { seal: '衡', icon: 'fa-solid fa-scale-balanced', tier: 'earth', shortLabel: '钧衡审骨' },
  mar_zhuanbing: { seal: '锋', icon: 'fa-solid fa-khanda', tier: 'heaven', shortLabel: '专兵养意' },
  mar_tingfeng: { seal: '影', icon: 'fa-solid fa-user-ninja', tier: 'mystic', shortLabel: '听风诡刺' },
  mar_yiwu: { seal: '针', icon: 'fa-solid fa-kit-medical', tier: 'mystic', shortLabel: '医武军阵' },
};

const MARTIAL_BY_ID = new Map<string, OpeningMartialPathSpec>(
  OPENING_MARTIAL_PATHS.map(item => [item.id, item]),
);

export function getMartialPathVisualMeta(pathOrId: OpeningMartialPathSpec | string | null | undefined): MartialPathVisualMeta {
  const id = typeof pathOrId === 'string' ? pathOrId : pathOrId?.id ?? '';
  const matched = MARTIAL_PATH_VISUAL_MAP[id];
  if (matched) return matched;
  const spec = typeof pathOrId === 'string' ? MARTIAL_BY_ID.get(pathOrId) : pathOrId;
  const tier: RarityTier =
    spec?.tier === '武胆通神' ? 'heaven' : spec?.tier === '内景真罡' ? 'earth' : 'mystic';
  return {
    seal: '武',
    icon: 'fa-solid fa-hand-fist',
    tier,
    shortLabel: spec?.name?.slice(0, 4) || '凡武路数',
  };
}

export interface RealmTierVisualMeta {
  seal: string;
  icon: string;
  tier: RarityTier;
  shortLabel: string;
}

const REALM_TIER_BY_ID = new Map<string, OpeningRealmTierSpec>(
  OPENING_REALM_TIERS.map(item => [item.id, item]),
);

export function getRealmTierVisualMeta(tierOrId: OpeningRealmTierSpec | string | null | undefined): RealmTierVisualMeta {
  const spec = typeof tierOrId === 'string' ? REALM_TIER_BY_ID.get(tierOrId) : tierOrId;
  if (!spec) {
    return { seal: '阶', icon: 'fa-solid fa-circle-dot', tier: 'mortal', shortLabel: '初始阶位' };
  }
  const shortLabel = spec.label.replace(/^凡武·/u, '');
  if (spec.pathCategory === 'pure_mortal') {
    return { seal: '凡', icon: 'fa-solid fa-feather-pointed', tier: 'mortal', shortLabel };
  }
  if (spec.pathCategory === 'mortal_martial') {
    const tier: RarityTier =
      spec.martialTier === '武胆通神'
        ? 'heaven'
        : spec.martialTier === '内景真罡'
          ? 'earth'
          : spec.martialTier === '淬骨开脉'
            ? 'mystic'
            : 'yellow';
    return { seal: '武', icon: 'fa-solid fa-khanda', tier, shortLabel };
  }
  const tier: RarityTier =
    spec.level >= 13
      ? 'immortal'
      : spec.level >= 9
        ? 'heaven'
        : spec.level >= 5
          ? 'earth'
          : spec.level >= 3
            ? 'mystic'
            : 'yellow';
  return { seal: '道', icon: 'fa-solid fa-yin-yang', tier, shortLabel };
}

export interface TraitVisualMeta {
  icon: string;
  seal: string;
  shortName: string;
  tier: RarityTier;
  kind: 'dao_seed' | 'dao_scar';
}

export const TRAIT_VISUAL_META_MAP: Readonly<Record<string, TraitVisualMeta>> = {
  // 12 项翠玉道种
  seed_clear_heart: { icon: 'fa-solid fa-gem', seal: '澄', shortName: '澄明剑心', tier: 'earth', kind: 'dao_seed' },
  seed_merchant_eye: { icon: 'fa-solid fa-scale-balanced', seal: '秤', shortName: '金秤辨真', tier: 'mystic', kind: 'dao_seed' },
  seed_night_ear: { icon: 'fa-solid fa-ear-listen', seal: '风', shortName: '市井听风', tier: 'mystic', kind: 'dao_seed' },
  seed_iron_nerve: { icon: 'fa-solid fa-shield-halved', seal: '胆', shortName: '孤胆不折', tier: 'earth', kind: 'dao_seed' },
  seed_herb_nose: { icon: 'fa-solid fa-leaf', seal: '草', shortName: '百草识毒', tier: 'mystic', kind: 'dao_seed' },
  seed_artisan_hand: { icon: 'fa-solid fa-hammer', seal: '工', shortName: '天工巧手', tier: 'mystic', kind: 'dao_seed' },
  seed_water_kin: { icon: 'fa-solid fa-water', seal: '水', shortName: '水性通幽', tier: 'mystic', kind: 'dao_seed' },
  seed_oath_weight: { icon: 'fa-solid fa-handshake', seal: '诺', shortName: '一诺千钧', tier: 'earth', kind: 'dao_seed' },
  seed_old_book: { icon: 'fa-solid fa-book-open', seal: '卷', shortName: '残卷旧学', tier: 'mystic', kind: 'dao_seed' },
  seed_beast_calm: { icon: 'fa-solid fa-paw', seal: '灵', shortName: '百兽亲和', tier: 'yellow', kind: 'dao_seed' },
  seed_hearth_warm: { icon: 'fa-solid fa-mug-hot', seal: '暖', shortName: '烟火暖意', tier: 'earth', kind: 'dao_seed' },
  seed_fate_glint: { icon: 'fa-solid fa-star', seal: '机', shortName: '逢凶一线', tier: 'heaven', kind: 'dao_seed' },

  // 12 项朱砂道伤
  scar_old_wound: { icon: 'fa-solid fa-cloud-rain', seal: '创', shortName: '旧创逢雨', tier: 'yellow', kind: 'dao_scar' },
  scar_wanted_shadow: { icon: 'fa-solid fa-crosshairs', seal: '缉', shortName: '暗桩悬赏', tier: 'mystic', kind: 'dao_scar' },
  scar_heavy_debt: { icon: 'fa-solid fa-coins', seal: '债', shortName: '森罗旧债', tier: 'yellow', kind: 'dao_scar' },
  scar_meridian_crack: { icon: 'fa-solid fa-heart-crack', seal: '裂', shortName: '经脉细裂', tier: 'earth', kind: 'dao_scar' },
  scar_blood_burn: { icon: 'fa-solid fa-fire-flame-simple', seal: '燥', shortName: '燥血白鬓', tier: 'mystic', kind: 'dao_scar' },
  scar_missing_memory: { icon: 'fa-solid fa-smog', seal: '忘', shortName: '忘川缺忆', tier: 'earth', kind: 'dao_scar' },
  scar_cold_poison: { icon: 'fa-solid fa-snowflake', seal: '煞', shortName: '北冥寒煞', tier: 'earth', kind: 'dao_scar' },
  scar_fire_mania: { icon: 'fa-solid fa-fire', seal: '炎', shortName: '炎渊残火', tier: 'earth', kind: 'dao_scar' },
  scar_broken_oath: { icon: 'fa-solid fa-link-slash', seal: '誓', shortName: '未了旧誓', tier: 'mystic', kind: 'dao_scar' },
  scar_spirit_dull: { icon: 'fa-solid fa-eye-slash', seal: '识', shortName: '神识浅伤', tier: 'earth', kind: 'dao_scar' },
  scar_mortal_taboo: { icon: 'fa-solid fa-gavel', seal: '禁', shortName: '禁武官司', tier: 'mystic', kind: 'dao_scar' },
  scar_karmic_eye: { icon: 'fa-solid fa-eye', seal: '劫', shortName: '因果招眼', tier: 'heaven', kind: 'dao_scar' },
};

const TRAIT_BY_ID = new Map<string, OpeningTraitSpec>(OPENING_TRAITS.map(item => [item.id, item]));

export function getTraitVisualMeta(traitOrId: OpeningTraitSpec | string | null | undefined): TraitVisualMeta {
  const id = typeof traitOrId === 'string' ? traitOrId : traitOrId?.id ?? '';
  const matched = TRAIT_VISUAL_META_MAP[id];
  if (matched) return matched;
  const spec = typeof traitOrId === 'string' ? TRAIT_BY_ID.get(traitOrId) : traitOrId;
  const kind = spec?.kind ?? 'dao_seed';
  const clean = (spec?.name ?? (kind === 'dao_seed' ? '先天道种' : '宿命道伤')).replace(/[^一-龥]/gu, '');
  return {
    icon: kind === 'dao_seed' ? 'fa-solid fa-spa' : 'fa-solid fa-bolt',
    seal: clean.slice(0, 1) || (kind === 'dao_seed' ? '种' : '伤'),
    shortName: clean.slice(0, 4) || (kind === 'dao_seed' ? '先天道种' : '宿命道伤'),
    tier: 'mystic',
    kind,
  };
}

export interface RelicVisualMeta {
  icon: string;
  seal: string;
  tier: RarityTier;
  rankLabel: string;
  shortName: string;
}

export const EMPTY_RELIC_VISUAL_META: RelicVisualMeta = {
  icon: 'fa-solid fa-wind',
  seal: '空袖',
  tier: 'mortal',
  rankLabel: '无奇物',
  shortName: '空袖入世',
};

export const RELIC_VISUAL_META_MAP: Readonly<Record<string, RelicVisualMeta>> = {
  relic_double_fish: {
    icon: 'fa-solid fa-yin-yang',
    seal: '双鱼',
    tier: 'heaven',
    rankLabel: '奇物',
    shortName: '阴阳双鱼佩',
  },
  relic_frost_tally: {
    icon: 'fa-solid fa-stamp',
    seal: '勘合',
    tier: 'yellow',
    rankLabel: '凡品信物',
    shortName: '西府青铜符',
  },
  relic_broken_sword: {
    icon: 'fa-solid fa-khanda',
    seal: '断剑',
    tier: 'earth',
    rankLabel: '残损灵器',
    shortName: '抱雪三寸剑',
  },
  relic_ganyuan_pearl: {
    icon: 'fa-solid fa-droplet',
    seal: '泪珠',
    tier: 'earth',
    rankLabel: '灵材奇珍',
    shortName: '沧海泪珠',
  },
  relic_styx_ticket: {
    icon: 'fa-solid fa-scroll',
    seal: '当票',
    tier: 'mystic',
    rankLabel: '幽界凭契',
    shortName: '忘川鎏金票',
  },
  relic_copper_bell: {
    icon: 'fa-solid fa-bell',
    seal: '铜铃',
    tier: 'earth',
    rankLabel: '古国遗物',
    shortName: '白民古铜铃',
  },
  relic_moon_shard: {
    icon: 'fa-solid fa-moon',
    seal: '月轮',
    tier: 'mystic',
    rankLabel: '残损法器',
    shortName: '琼月银轮片',
  },
  relic_thunder_box: {
    icon: 'fa-solid fa-box-archive',
    seal: '雷匣',
    tier: 'earth',
    rankLabel: '封印奇匣',
    shortName: '封雷赤玉匣',
  },
};

const RELIC_BY_ID = new Map<string, OpeningKarmicRelicSpec>(
  OPENING_KARMIC_RELICS.map(item => [item.id, item]),
);

export function getRelicVisualMeta(relicOrId: OpeningKarmicRelicSpec | string | null | undefined): RelicVisualMeta {
  if (!relicOrId) return EMPTY_RELIC_VISUAL_META;
  const id = typeof relicOrId === 'string' ? relicOrId : relicOrId.id;
  const matched = RELIC_VISUAL_META_MAP[id];
  if (matched) return matched;
  const spec = typeof relicOrId === 'string' ? RELIC_BY_ID.get(relicOrId) : relicOrId;
  if (!spec) return EMPTY_RELIC_VISUAL_META;
  const clean = spec.name.replace(/[^一-龥]/gu, '');
  return {
    icon: 'fa-solid fa-gem',
    seal: clean.slice(0, 2) || '秘物',
    tier: resolveRarityTier(spec.rank, { fallbackTier: 'mystic' }),
    rankLabel: spec.rank || '奇物',
    shortName: spec.name.slice(0, 6),
  };
}

export interface StormEyeVisualMeta {
  icon: string;
  seal: string;
  tier: RarityTier;
  shortTag: string;
}

export const CALM_STORM_VISUAL_META: StormEyeVisualMeta = {
  icon: 'fa-solid fa-feather',
  seal: '静水',
  tier: 'mortal',
  shortTag: '常态 · 寻常烟火',
};

export const STORM_EYE_VISUAL_META_MAP: Readonly<Record<string, StormEyeVisualMeta>> = {
  storm_chunming_stipend: {
    icon: 'fa-solid fa-landmark',
    seal: '冬饷',
    tier: 'mystic',
    shortTag: '神州 · 发展',
  },
  storm_yanyuan_tide: {
    icon: 'fa-solid fa-volcano',
    seal: '炎潮',
    tier: 'earth',
    shortTag: '南炎 · 征兆',
  },
  storm_kuzhong_miasma: {
    icon: 'fa-solid fa-biohazard',
    seal: '灰瘴',
    tier: 'mystic',
    shortTag: '东苍 · 可介入',
  },
  storm_zheliu_raid: {
    icon: 'fa-solid fa-horse-head',
    seal: '魔潮',
    tier: 'earth',
    shortTag: '赤金走廊 · 发展',
  },
  storm_beiming_star: {
    icon: 'fa-solid fa-snowflake',
    seal: '寒汐',
    tier: 'yellow',
    shortTag: '北冥 · 征兆',
  },
  storm_huangquan_well: {
    icon: 'fa-solid fa-moon',
    seal: '冥井',
    tier: 'heaven',
    shortTag: '幽界 · 可介入',
  },
};

const STORM_BY_ID = new Map<string, OpeningStormEyeSpec>(
  OPENING_STORM_EYES.map(item => [item.id, item]),
);

export function getStormEyeVisualMeta(stormOrId: OpeningStormEyeSpec | string | null | undefined): StormEyeVisualMeta {
  if (!stormOrId) return CALM_STORM_VISUAL_META;
  const id = typeof stormOrId === 'string' ? stormOrId : stormOrId.id;
  const matched = STORM_EYE_VISUAL_META_MAP[id];
  if (matched) return matched;
  const spec = typeof stormOrId === 'string' ? STORM_BY_ID.get(stormOrId) : stormOrId;
  if (!spec) return CALM_STORM_VISUAL_META;
  const clean = spec.name.replace(/[^一-龥]/gu, '');
  const tier: RarityTier = spec.impact === '显著' ? 'earth' : spec.impact === '轻变' ? 'mystic' : 'yellow';
  return {
    icon: 'fa-solid fa-wind',
    seal: clean.slice(0, 2) || '风眼',
    tier,
    shortTag: `${spec.domain} · ${spec.stage}`,
  };
}

export interface HeroineVisualMeta {
  name: string;
  seal: string;
  crest: string;
  accentColor: string;
  icon: string;
  tier: RarityTier;
  shortTag: string;
  homeBadge: string;
}

export const SOLO_HEROINE_VISUAL_META: HeroineVisualMeta = {
  name: '独行入世',
  seal: '孤客',
  crest: '孤',
  accentColor: '#9aa4b2',
  icon: 'fa-solid fa-person-walking',
  tier: 'mortal',
  shortTag: '自在孤客',
  homeBadge: '四海五域',
};

export const HEROINE_VISUAL_META_MAP: Readonly<Record<string, HeroineVisualMeta>> = {
  许听雨: {
    name: '许听雨',
    seal: '听雨',
    crest: '雨',
    accentColor: '#58b8d6',
    icon: 'fa-solid fa-umbrella',
    tier: 'immortal',
    shortTag: '归墟圣主',
    homeBadge: '归墟',
  },
  虞汐颜: {
    name: '虞汐颜',
    seal: '双鱼',
    crest: '鱼',
    accentColor: '#63ccb8',
    icon: 'fa-solid fa-yin-yang',
    tier: 'earth',
    shortTag: '双魂佩灵',
    homeBadge: '神州',
  },
  白清弦: {
    name: '白清弦',
    seal: '听剑',
    crest: '剑',
    accentColor: '#86b5e8',
    icon: 'fa-solid fa-khanda',
    tier: 'immortal',
    shortTag: '抱雪剑仙',
    homeBadge: '神州',
  },
  南宫云裳: {
    name: '南宫云裳',
    seal: '神凰',
    crest: '凰',
    accentColor: '#e8a25d',
    icon: 'fa-solid fa-mortar-pestle',
    tier: 'heaven',
    shortTag: '悬壶游医',
    homeBadge: '神州',
  },
  梦杳泠: {
    name: '梦杳泠',
    seal: '白民',
    crest: '铃',
    accentColor: '#98c7f0',
    icon: 'fa-solid fa-bell',
    tier: 'heaven',
    shortTag: '雪原瑞灵',
    homeBadge: '北冥',
  },
  羽岚: {
    name: '羽岚',
    seal: '青羽',
    crest: '羽',
    accentColor: '#5cc8a8',
    icon: 'fa-solid fa-feather-pointed',
    tier: 'earth',
    shortTag: '天羽行走',
    homeBadge: '西庚',
  },
  阮忘忧: {
    name: '阮忘忧',
    seal: '忘忧',
    crest: '茶',
    accentColor: '#e6c16c',
    icon: 'fa-solid fa-mug-hot',
    tier: 'immortal',
    shortTag: '红尘仙王',
    homeBadge: '神州',
  },
  晚棠: {
    name: '晚棠',
    seal: '幽莲',
    crest: '莲',
    accentColor: '#b38ef2',
    icon: 'fa-solid fa-moon',
    tier: 'heaven',
    shortTag: '渡梦莲灵',
    homeBadge: '黄泉古迹',
  },
  朔璃鸢: {
    name: '朔璃鸢',
    seal: '璃鸢',
    crest: '鸢',
    accentColor: '#e3779b',
    icon: 'fa-solid fa-wind',
    tier: 'mystic',
    shortTag: '离宗千金',
    homeBadge: '西庚',
  },
  朔望舒: {
    name: '朔望舒',
    seal: '琼月',
    crest: '月',
    accentColor: '#a66fe8',
    icon: 'fa-solid fa-crown',
    tier: 'immortal',
    shortTag: '垂曜女帝',
    homeBadge: '西庚',
  },
  安迟迟: {
    name: '安迟迟',
    seal: '朝露',
    crest: '露',
    accentColor: '#69cfa3',
    icon: 'fa-solid fa-leaf',
    tier: 'heaven',
    shortTag: '朝露真传',
    homeBadge: '东苍',
  },
  沈倩宁: {
    name: '沈倩宁',
    seal: '血雷',
    crest: '雷',
    accentColor: '#e05f68',
    icon: 'fa-solid fa-bolt',
    tier: 'earth',
    shortTag: '赤霄嫡传',
    homeBadge: '雷暴海',
  },
  婵织烟: {
    name: '婵织烟',
    seal: '浮玉',
    crest: '霜',
    accentColor: '#7eb7e6',
    icon: 'fa-solid fa-snowflake',
    tier: 'heaven',
    shortTag: '浮玉殿主',
    homeBadge: '西庚',
  },
  君凤仪: {
    name: '君凤仪',
    seal: '霜扇',
    crest: '凤',
    accentColor: '#e05374',
    icon: 'fa-solid fa-fan',
    tier: 'heaven',
    shortTag: '未央帝姬',
    homeBadge: '神州',
  },
};

const HEROINE_BY_NAME = new Map<string, OpeningHeroineLinkSpec>(
  OPENING_HEROINE_LINKS.map(item => [item.name, item]),
);

export function getHeroineVisualMeta(heroineOrName: OpeningHeroineLinkSpec | string | null | undefined): HeroineVisualMeta {
  if (!heroineOrName || heroineOrName === '独行入世') return SOLO_HEROINE_VISUAL_META;
  const name = typeof heroineOrName === 'string' ? heroineOrName.trim() : heroineOrName.name;
  const matched = HEROINE_VISUAL_META_MAP[name];
  if (matched) return matched;
  const spec = typeof heroineOrName === 'string' ? HEROINE_BY_NAME.get(name) : heroineOrName;
  const clean = (name || '故人').replace(/[^一-龥]/gu, '');
  return {
    name: name || '故人',
    seal: clean.slice(0, 2) || '红尘',
    crest: clean.slice(-1) || '缘',
    accentColor: '#d8a86a',
    icon: 'fa-solid fa-feather-pointed',
    tier: 'earth',
    shortTag: spec?.title?.split('·')[0]?.trim() || '红尘故人',
    homeBadge: spec?.homeDomain || '四海五域',
  };
}

export interface HeroineCutVisualMeta {
  icon: string;
  seal: string;
  tier: RarityTier;
  tone: 'jade' | 'gold' | 'crimson' | 'info';
}

export const HEROINE_CUT_VISUAL_META_MAP: Readonly<Record<OpeningHeroineCutId, HeroineCutVisualMeta>> = {
  debt_of_life: { icon: 'fa-solid fa-hand-holding-heart', seal: '救', tier: 'heaven', tone: 'jade' },
  shared_secret: { icon: 'fa-solid fa-user-secret', seal: '密', tier: 'earth', tone: 'gold' },
  mistaken_foe: { icon: 'fa-solid fa-khanda', seal: '锋', tier: 'mystic', tone: 'crimson' },
  transactional_pact: { icon: 'fa-solid fa-scale-balanced', seal: '契', tier: 'mystic', tone: 'gold' },
  same_roof: { icon: 'fa-solid fa-house-chimney', seal: '檐', tier: 'earth', tone: 'jade' },
  rainy_shelter: { icon: 'fa-solid fa-cloud-rain', seal: '雨', tier: 'earth', tone: 'info' },
  karmic_token: { icon: 'fa-solid fa-gem', seal: '物', tier: 'heaven', tone: 'gold' },
  destined_stranger: { icon: 'fa-solid fa-eye', seal: '惊', tier: 'yellow', tone: 'info' },
};

const CUT_BY_ID = new Map<string, OpeningHeroineCutSpec>(
  OPENING_HEROINE_CUTS.map(item => [item.id, item]),
);

export function getHeroineCutVisualMeta(cutOrId: OpeningHeroineCutSpec | OpeningHeroineCutId | string | null | undefined): HeroineCutVisualMeta {
  const id = typeof cutOrId === 'string' ? cutOrId : cutOrId?.id ?? '';
  if (id && id in HEROINE_CUT_VISUAL_META_MAP) {
    return HEROINE_CUT_VISUAL_META_MAP[id as OpeningHeroineCutId];
  }
  const spec = typeof cutOrId === 'string' ? CUT_BY_ID.get(cutOrId) : cutOrId;
  return {
    icon: 'fa-solid fa-link',
    seal: spec?.label?.slice(0, 1) || '缘',
    tier: 'mystic',
    tone: 'gold',
  };
}
