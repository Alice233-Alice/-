import type { MapPalette } from './cartography-brushes';

export type LandmarkGlyphId =
  // 城郭市井系（6式）
  | 'palace'
  | 'watergate'
  | 'market'
  | 'tower'
  | 'bridge'
  | 'tavern'
  // 山水行旅系（6式）
  | 'boat'
  | 'dock'
  | 'peak_stage'
  | 'plank_road'
  | 'pass_fort'
  | 'oasis'
  // 仙宗洞府系（6式）
  | 'sect_gate'
  | 'cave_abode'
  | 'scripture_pavilion'
  | 'herb_hut'
  | 'transit_array'
  | 'portal_stele'
  // 秘境奇观禁地系（6式）
  | 'giant_tree'
  | 'vortex'
  | 'sword_tomb'
  | 'spirit_well'
  | 'volcano_forge'
  | 'crystal_palace';

export type MapGlyphId = LandmarkGlyphId;

export const LANDMARK_GLYPH_IDS: readonly LandmarkGlyphId[] = [
  'palace',
  'watergate',
  'market',
  'tower',
  'bridge',
  'tavern',
  'boat',
  'dock',
  'peak_stage',
  'plank_road',
  'pass_fort',
  'oasis',
  'sect_gate',
  'cave_abode',
  'scripture_pavilion',
  'herb_hut',
  'transit_array',
  'portal_stele',
  'giant_tree',
  'vortex',
  'sword_tomb',
  'spirit_well',
  'volcano_forge',
  'crystal_palace',
] as const;

export interface DrawLandmarkGlyphOptions {
  scale?: number;
  selected?: boolean;
  current?: boolean;
  hostile?: boolean;
  hasTask?: boolean;
  hasCompanion?: boolean;
  muted?: boolean;
  invScale?: number;
}

type AccentTone = 'gold' | 'crimson' | 'jade' | 'rose';

interface GlyphCircle {
  cx: number;
  cy: number;
  r: number;
  tone: AccentTone;
  strokeOnly?: boolean;
}

interface GlyphRecipe {
  /** Primary Chinese ink linework in [-9.5, 9.5] coordinate box */
  stroke: string;
  /** Optional secondary accent filled silhouette (double-color overprint) */
  accentFill?: string;
  /** Optional secondary accent linework */
  accentStroke?: string;
  accentTone?: AccentTone;
  /** Optional glowing/enamel circles (lanterns, moon, well-heart, star-core) */
  circles?: ReadonlyArray<GlyphCircle>;
}

interface CachedGlyphPaths {
  stroke: Path2D;
  accentFill?: Path2D;
  accentStroke?: Path2D;
}

// ============================================================================
// 1. 24-Style Two-Color Overprint Miniature Architectural & Wonder Recipes
//    (All coordinates live in [-9.5, 9.5] inside the r=13 jade medallion disc)
// ============================================================================

const GLYPH_RECIPES: Record<LandmarkGlyphId, GlyphRecipe> = {
  // ---------------- 城郭市井系（6式） ----------------
  palace: {
    // 重檐歇山飞翘皇阙：须弥台基 + 柱廊 + 下层飞檐翼角 + 上层重檐歇山 + 宝顶 + 朱金宫门
    stroke:
      'M -8.6 6.2 L 8.6 6.2 M -7.2 6.2 L -7.2 4.6 L 7.2 4.6 L 7.2 6.2 ' +
      'M -6 4.6 L -6 0.8 L 6 0.8 L 6 4.6 ' +
      'M -9.4 0.4 Q -5 1.8 0 -2.4 Q 5 1.8 9.4 0.4 ' +
      'M -4.2 -1.2 L -4.2 -3.4 M 4.2 -1.2 L 4.2 -3.4 ' +
      'M -7.2 -3.6 Q -3.6 -2.2 0 -7.2 Q 3.6 -2.2 7.2 -3.6 ' +
      'M 0 -8.8 L 0 -7.2',
    accentFill: 'M -1.6 4.6 L -1.6 2.1 L 1.6 2.1 L 1.6 4.6 Z',
    accentStroke: 'M -3.2 -5.4 Q 0 -6.6 3.2 -5.4',
    accentTone: 'gold',
  },

  watergate: {
    // 双墩飞檐水门与千斤铁水闸：八字石墩 + 飞檐箭楼 + 拱券水门 + 落锁铁栅 + 水波
    stroke:
      'M -8.4 5.8 L -6.6 -1.6 L 6.6 -1.6 L 8.4 5.8 ' +
      'M -9.2 -2 Q -4.6 -3.6 0 -7.6 Q 4.6 -3.6 9.2 -2 ' +
      'M -3.8 5.8 L -3.8 3 Q -3.8 -0.2 0 -0.2 Q 3.8 -0.2 3.8 3 L 3.8 5.8 ' +
      'M -1.8 0.4 L -1.8 5.8 M 0 -0.2 L 0 5.8 M 1.8 0.4 L 1.8 5.8 ' +
      'M -6.2 7.2 Q 0 6.2 6.2 7.2',
    accentStroke: 'M -3.8 2.4 L 3.8 2.4 M -4.2 -3.4 L 4.2 -3.4',
    accentTone: 'gold',
  },

  market: {
    // 挑灯瓦市牌坊与暖红小灯笼：高低双柱牌楼 + 飞檐匾额 + 悬挑灯杆 + 暖红灯笼
    stroke:
      'M -5.8 6.6 L -5.8 -5.4 M 4 6.6 L 4 -5.4 ' +
      'M -8.8 -3.4 Q -0.9 -7.2 7 -3.4 ' +
      'M -7.2 -0.6 L 5.4 -0.6 M -5.8 -2.8 L 4 -2.8 ' +
      'M 4 -2.6 L 7.6 -2.6 L 7.6 -1.2 ' +
      'M -7.4 6.6 L 5.6 6.6',
    accentFill: 'M -2.8 -2.6 L 1 -2.6 L 1 -0.8 L -2.8 -0.8 Z',
    accentTone: 'gold',
    circles: [{ cx: 7.6, cy: 0.7, r: 2.0, tone: 'crimson' }],
  },

  tower: {
    // 束腰高台风宪剑阁：台基 + 束腰楼身 + 重檐翘角 + 中轴镇剑线
    stroke:
      'M -7.8 6.4 L -6 1.6 L 6 1.6 L 7.8 6.4 M -8.4 6.4 L 8.4 6.4 ' +
      'M -4.6 1.6 L -4.6 -3.2 L 4.6 -3.2 L 4.6 1.6 ' +
      'M -7.4 -3.2 Q -3.4 -4.4 0 -8.2 Q 3.4 -4.4 7.4 -3.2 ' +
      'M -6.2 1.6 Q 0 0.2 6.2 1.6 ' +
      'M 0 -9.0 L 0 4.8',
    accentFill: 'M -1.4 -0.8 L 0 -2.4 L 1.4 -0.8 L 0 0.8 Z',
    accentTone: 'gold',
  },

  bridge: {
    // 石拱古桥 / 残魂断桥：飞拱石桥 + 望柱栏杆 + 桥下双层水纹 + 桥头明灯
    stroke:
      'M -9.0 3.8 Q 0 -4.8 9.0 3.8 ' +
      'M -8.4 5.2 Q 0 -1.6 8.4 5.2 ' +
      'M -6.8 1.2 L -6.8 -1.4 M -3.2 -1.4 L -3.2 -3.4 M 3.2 -1.4 L 3.2 -3.4 M 6.8 1.2 L 6.8 -1.4 ' +
      'M -7.4 6.8 Q -3.2 5.8 0 6.8 Q 3.2 7.8 7.4 6.6',
    accentStroke: 'M -4.2 8.0 Q 0 7.2 4.2 8.0',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -4.2, r: 1.35, tone: 'gold' }],
  },

  tavern: {
    // 酒旗茶肆楼阁：临水二层轩阁 + 飞檐 + 斜挑酒旗 + 暖灯窗棂
    stroke:
      'M -7.8 6.2 L 4.8 6.2 M -6.2 6.2 L -6.2 0.2 L 3.4 0.2 L 3.4 6.2 ' +
      'M -7.8 0.2 Q -1.4 -2.2 4.8 0.2 ' +
      'M -5.4 -0.4 L -5.4 -3.6 L 2.6 -3.6 L 2.6 -0.4 ' +
      'M -7.0 -3.6 Q -1.4 -7.4 4.2 -3.6 ' +
      'M 3.2 -2.4 L 8.2 -5.4',
    accentFill: 'M 6.0 -4.1 L 8.6 -5.0 L 8.2 -0.6 L 5.8 -1.4 Z',
    accentTone: 'crimson',
    circles: [{ cx: -1.4, cy: 3.1, r: 1.4, tone: 'gold' }],
  },

  // ---------------- 山水行旅系（6式） ----------------
  boat: {
    // 翘首竹篾乌篷舟、豆灯与岸苇
    stroke:
      'M -9.0 1.6 Q -1.8 6.2 8.6 0.6 Q 1.8 2.6 -9.0 1.6 ' +
      'M -4.6 2.1 Q 0 -4.2 4.4 1.8 ' +
      'M -1.5 -0.8 L -1.5 2.1 M 1.4 -0.7 L 1.4 2.0 ' +
      'M -7.6 5.6 Q -8.8 -0.8 -6.0 -5.8 ' +
      'M -6.2 7.0 Q 0 6.2 6.2 7.0',
    accentStroke: 'M -6.0 -5.8 Q -4.6 -4.6 -5.2 -3.0',
    accentTone: 'gold',
    circles: [{ cx: 5.9, cy: -1.3, r: 1.55, tone: 'gold' }],
  },

  dock: {
    // 青石古渡垂柳码头：石阶渡头 + 栓舟桩 + 垂柳拂岸 + 水波
    stroke:
      'M -8.8 3.2 L 3.6 3.2 L 3.6 5.4 L -8.8 5.4 ' +
      'M -1.0 3.2 L -1.0 5.4 M 1.4 3.2 L 1.4 0.8 ' +
      'M -7.8 3.2 Q -7.2 -3.8 -2.8 -6.6 ' +
      'M -4.8 -5.4 Q -2.2 -3.2 -2.6 0.4 M -2.8 -6.6 Q 0.4 -4.2 0.2 -0.6 ' +
      'M -4.5 7.2 Q 1.5 6.0 8.2 7.2',
    accentStroke: 'M 2.6 5.2 Q 5.6 4.4 8.6 5.2',
    accentTone: 'jade',
    circles: [{ cx: 1.4, cy: 0.4, r: 1.4, tone: 'gold' }],
  },

  peak_stage: {
    // 临崖观月石台 / 演武坪：峭壁台基 + 悬崖石栏 + 云气 + 冰轮明月
    stroke:
      'M -8.6 6.2 L -4.6 -2.4 L 4.6 -2.4 L 8.6 6.2 ' +
      'M -6.2 -2.4 L 6.2 -2.4 ' +
      'M -5.4 -2.4 L -5.4 -4.2 M 0 -2.4 L 0 -4.2 M 5.4 -2.4 L 5.4 -4.2 M -5.4 -4.2 L 5.4 -4.2 ' +
      'M -4.0 1.4 Q -1.2 4.0 2.0 1.8',
    accentStroke: 'M -7.6 5.2 Q -2.5 3.6 2.5 5.4 Q 6.2 6.4 8.6 4.8',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -7.1, r: 1.85, tone: 'gold' }],
  },

  plank_road: {
    // 跨礁古栈道 / 飞虹索桥：双岸岩墩 + 飞虹悬索 + 栈道木板
    stroke:
      'M -9.2 6.4 L -6.8 -3.6 L -5.2 -3.6 L -4.4 6.4 ' +
      'M 4.4 6.4 L 5.2 -3.6 L 6.8 -3.6 L 9.2 6.4 ' +
      'M -6.0 -2.4 Q 0 2.2 6.0 -2.4 ' +
      'M -5.4 0.8 Q 0 4.4 5.4 0.8 ' +
      'M -3.0 -0.8 L -3.0 2.0 M 0 0.1 L 0 2.8 M 3.0 -0.8 L 3.0 2.0',
    accentStroke: 'M -5.2 2.4 Q 0 5.4 5.2 2.4',
    accentTone: 'gold',
    circles: [
      { cx: -6.0, cy: -4.8, r: 1.15, tone: 'gold' },
      { cx: 6.0, cy: -4.8, r: 1.15, tone: 'gold' },
    ],
  },

  pass_fort: {
    // 塞外烽燧雄关城楼：垛口关墙 + 拱门 + 烽燧高墩 + 狼烟
    stroke:
      'M -8.8 6.2 L -8.8 0.2 L -6.8 0.2 L -6.8 1.6 L -4.8 1.6 L -4.8 0.2 L -2.6 0.2 L -2.6 1.6 L -0.4 1.6 L -0.4 0.2 L 1.6 0.2 L 1.6 6.2 Z ' +
      'M -5.4 6.2 L -5.4 3.4 Q -3.6 1.8 -1.8 3.4 L -1.8 6.2 ' +
      'M 2.4 6.2 L 3.4 -3.4 L 7.4 -3.4 L 8.4 6.2 Z ' +
      'M 2.8 -3.4 L 8.0 -3.4',
    accentStroke: 'M 5.4 -4.2 Q 7.4 -6.0 5.6 -7.6 Q 4.2 -8.6 6.4 -9.2',
    accentTone: 'crimson',
    circles: [{ cx: 5.4, cy: -4.4, r: 1.25, tone: 'gold' }],
  },

  oasis: {
    // 沙海月牙泉驼驿：双叠沙丘 + 弯月清泉 + 孤树绿影
    stroke:
      'M -9.2 1.4 Q -4.2 -4.8 0.8 -0.6 Q 5.0 -4.0 9.2 1.4 ' +
      'M -6.4 4.8 Q -1.2 7.6 5.6 5.2 Q 1.0 5.6 -2.6 3.6 Q -5.0 2.4 -6.4 4.8 ' +
      'M 3.6 3.6 Q 4.4 -1.2 6.0 -4.8 ' +
      'M 6.0 -4.8 Q 3.4 -5.4 2.4 -3.6 M 6.0 -4.8 Q 8.2 -5.2 8.8 -3.2',
    accentFill: 'M -5.4 4.7 Q -1.0 7.0 4.6 5.2 Q 0.4 5.4 -2.8 3.8 Z',
    accentTone: 'jade',
    circles: [{ cx: -4.4, cy: -5.6, r: 1.5, tone: 'gold' }],
  },

  // ---------------- 仙宗洞府系（6式） ----------------
  sect_gate: {
    // 云巅三门牌楼仙山门：主副三门仙坊 + 飞翘重檐 + 石阶 + 云霭
    stroke:
      'M -7.2 6.0 L -7.2 -1.2 M -2.6 6.0 L -2.6 -5.2 M 2.6 6.0 L 2.6 -5.2 M 7.2 6.0 L 7.2 -1.2 ' +
      'M -9.0 -0.8 Q -5.0 -3.2 -2.6 -1.6 M 2.6 -1.6 Q 5.0 -3.2 9.0 -0.8 ' +
      'M -5.4 -4.8 Q 0 -8.8 5.4 -4.8 M -2.6 -2.6 L 2.6 -2.6 ' +
      'M -3.4 6.8 L 3.4 6.8',
    accentFill: 'M -1.8 -4.4 L 1.8 -4.4 L 1.8 -2.8 L -1.8 -2.8 Z',
    accentStroke: 'M -8.6 6.4 Q -5.0 5.0 -2.4 6.2 M 2.4 6.2 Q 5.0 5.0 8.6 6.4',
    accentTone: 'gold',
  },

  cave_abode: {
    // 清修聚灵石室洞府：嶙峋岩廓 + 洞府拱门 + 聚灵仙光
    stroke:
      'M -8.6 6.2 Q -8.2 -1.8 -4.4 -5.6 Q 0 -8.4 4.6 -5.4 Q 8.4 -1.6 8.6 6.2 Z ' +
      'M -3.6 6.2 L -3.6 1.4 Q -3.6 -2.2 0 -2.2 Q 3.6 -2.2 3.6 1.4 L 3.6 6.2 ' +
      'M -5.4 -3.2 Q -2.8 -5.0 -1.2 -4.2 M 2.4 -4.2 Q 4.8 -4.6 6.2 -2.4',
    accentStroke: 'M -2.2 3.2 Q 0 1.4 2.2 3.2',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: 1.4, r: 1.7, tone: 'jade' }],
  },

  scripture_pavilion: {
    // 重阁藏经剑楼：三层重檐宝阁 + 宝刹剑尖
    stroke:
      'M -6.8 6.4 L 6.8 6.4 M -5.4 6.4 L -5.4 2.6 L 5.4 2.6 L 5.4 6.4 ' +
      'M -7.6 2.6 Q 0 0.2 7.6 2.6 ' +
      'M -4.2 1.8 L -4.2 -1.4 L 4.2 -1.4 L 4.2 1.8 ' +
      'M -6.4 -1.4 Q 0 -3.8 6.4 -1.4 ' +
      'M -3.0 -2.2 L -3.0 -4.8 L 3.0 -4.8 L 3.0 -2.2 ' +
      'M -5.2 -4.8 Q 0 -7.6 5.2 -4.8 ' +
      'M 0 -9.2 L 0 -6.4',
    accentStroke: 'M -1.6 6.4 L -1.6 3.8 L 1.6 3.8 L 1.6 6.4',
    accentTone: 'gold',
    circles: [{ cx: 0, cy: -8.6, r: 1.0, tone: 'gold' }],
  },

  herb_hut: {
    // 竹篱茅舍药庐与轻烟：人字茅庐 + 竹篱笆 + 药炉袅袅青烟
    stroke:
      'M -8.2 0.8 Q -3.8 -1.2 0 -6.0 Q 3.8 -1.2 8.2 0.8 ' +
      'M -5.2 0.4 L -5.2 6.0 L 5.2 6.0 L 5.2 0.4 ' +
      'M -1.4 6.0 L -1.4 2.8 L 1.4 2.8 L 1.4 6.0 ' +
      'M -8.8 3.2 L -5.2 3.2 M -7.4 1.8 L -7.4 6.0 M -8.8 5.2 L -5.2 5.2',
    accentStroke: 'M 3.6 -3.2 Q 6.0 -5.2 4.2 -7.2 Q 3.0 -8.4 5.0 -9.0',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -2.2, r: 1.1, tone: 'gold' }],
  },

  transit_array: {
    // 旋转双环九野星枢阵盘：同心星轨 + 四正四隅阵纹 + 金枢星核
    stroke:
      'M 0 -8.2 L 8.2 0 L 0 8.2 L -8.2 0 Z ' +
      'M -5.6 -5.6 L 5.6 -5.6 L 5.6 5.6 L -5.6 5.6 Z ' +
      'M 0 -8.8 L 0 -4.0 M 0 4.0 L 0 8.8 M -8.8 0 L -4.0 0 M 4.0 0 L 8.8 0',
    accentStroke: 'M -4.0 -4.0 L 4.0 4.0 M 4.0 -4.0 L -4.0 4.0',
    accentTone: 'gold',
    circles: [
      { cx: 0, cy: 0, r: 6.4, tone: 'gold', strokeOnly: true },
      { cx: 0, cy: 0, r: 2.0, tone: 'gold' },
    ],
  },

  portal_stele: {
    // 出境云海指路界碑：莲座石碑 + 碑首铭槽 + 缠绕流云 + 指路星芒
    stroke:
      'M -5.8 6.4 L 5.8 6.4 M -4.4 6.4 L -4.4 4.6 L 4.4 4.6 L 4.4 6.4 ' +
      'M -3.0 4.6 L -3.0 -4.4 Q 0 -6.4 3.0 -4.4 L 3.0 4.6 ' +
      'M 0 -3.2 L 0 3.2 ' +
      'M -8.0 3.8 Q -5.6 2.2 -3.2 3.8 M 3.2 3.2 Q 5.8 1.6 8.2 3.4',
    accentStroke: 'M -1.6 -1.6 L 1.6 -1.6 M -1.4 0.8 L 1.4 0.8',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -7.8, r: 1.35, tone: 'gold' }],
  },

  // ---------------- 秘境奇观禁地系（6式） ----------------
  giant_tree: {
    // 虬根参天太古建木巨冠：盘虬古根 + 参天巨干 + 层叠云冠 + 灵露点睛
    stroke:
      'M -6.8 6.8 Q -2.2 5.4 -1.6 1.6 L -1.6 -1.8 ' +
      'M 6.8 6.8 Q 2.2 5.4 1.6 1.6 L 1.6 -1.8 ' +
      'M -2.2 6.8 Q 0 4.8 2.2 6.8 ' +
      'M -6.6 -1.4 Q -8.8 -4.4 -4.8 -6.2 Q -2.6 -9.0 0 -8.4 Q 2.8 -9.0 4.8 -6.2 Q 8.8 -4.4 6.6 -1.4 Q 3.6 -0.2 0 -1.0 Q -3.6 -0.2 -6.6 -1.4 Z',
    accentFill: 'M -4.2 -3.2 Q 0 -6.8 4.2 -3.2 Q 0 -2.0 -4.2 -3.2 Z',
    accentTone: 'jade',
    circles: [
      { cx: -4.2, cy: -4.2, r: 1.0, tone: 'gold' },
      { cx: 4.0, cy: -4.4, r: 1.0, tone: 'gold' },
    ],
  },

  vortex: {
    // 归墟三重螺旋深海海眼：三重漩涡水臂 + 深渊眼核
    stroke:
      'M 0 0 Q 2.4 -1.2 3.8 0.4 Q 5.6 2.6 2.2 5.2 Q -2.8 7.2 -7.4 3.4 ' +
      'M 0 0 Q -2.6 1.2 -4.0 -0.6 Q -5.8 -3.0 -2.0 -5.4 Q 3.2 -7.2 7.6 -3.2 ' +
      'M 0 0 Q -0.6 -2.8 2.0 -4.0 Q 5.6 -5.0 7.8 0.8',
    accentStroke: 'M -6.4 5.4 Q 0 8.2 6.8 4.6 M -6.8 -4.6 Q 0 -8.2 6.4 -5.4',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: 0, r: 1.85, tone: 'crimson' }],
  },

  sword_tomb: {
    // 碎金渊斜插古剑群冢：裂石剑丘 + 居中镇墓巨剑 + 两侧残剑斜插
    stroke:
      'M -8.4 6.4 Q 0 3.8 8.4 6.4 ' +
      'M 0 -8.4 L 0 5.2 M -3.2 -4.4 L 3.2 -4.4 M 0 -8.4 L -1.2 -6.4 M 0 -8.4 L 1.2 -6.4 ' +
      'M -5.8 -4.6 L -3.6 5.2 M -7.2 -2.0 L -3.8 -2.8 ' +
      'M 6.0 -4.2 L 3.8 5.2 M 3.8 -2.4 L 7.2 -1.6',
    accentStroke: 'M -1.4 -6.8 L 0 -8.6 L 1.4 -6.8',
    accentTone: 'crimson',
    circles: [{ cx: 0, cy: -4.4, r: 1.2, tone: 'gold' }],
  },

  spirit_well: {
    // 太素寒泉 / 封星冰池 / 倒悬轮回井：透视石井灵池 + 水莲波纹 + 悬浮星冠
    stroke:
      'M -7.8 2.2 Q -7.8 -1.8 0 -1.8 Q 7.8 -1.8 7.8 2.2 Q 7.8 6.2 0 6.2 Q -7.8 6.2 -7.8 2.2 Z ' +
      'M -5.4 2.4 Q -5.4 0.2 0 0.2 Q 5.4 0.2 5.4 2.4 Q 5.4 4.6 0 4.6 Q -5.4 4.6 -5.4 2.4 Z ' +
      'M -4.2 -4.4 Q 0 -8.6 4.2 -4.4 M 0 -8.6 L 0 -3.2',
    accentFill: 'M -2.6 2.4 Q 0 0.8 2.6 2.4 Q 0 4.0 -2.6 2.4 Z',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -5.6, r: 1.35, tone: 'gold' }],
  },

  volcano_forge: {
    // 铸日熔岩火口铸炉：峭拔火山口 + 熔岩裂脉 + 腾跃火星烟气
    stroke:
      'M -8.8 6.4 L -3.6 -2.6 L -1.4 -1.6 L 1.4 -1.6 L 3.6 -2.6 L 8.8 6.4 Z ' +
      'M -5.2 2.4 L -1.8 0.4 L 0 2.6 L 2.2 0.2 L 5.4 2.6 ' +
      'M -1.8 -3.6 Q -3.4 -6.0 -1.4 -8.2 M 1.8 -3.6 Q 3.6 -5.8 1.6 -8.0',
    accentFill: 'M -3.2 -2.4 L 0 -0.2 L 3.2 -2.4 L 1.4 -1.6 L -1.4 -1.6 Z',
    accentTone: 'crimson',
    circles: [
      { cx: 0, cy: -5.2, r: 1.5, tone: 'crimson' },
      { cx: 0, cy: -8.0, r: 1.0, tone: 'gold' },
    ],
  },

  crystal_palace: {
    // 海底珊瑚水晶龙阙 / 钟乳晶窟：棱面晶簇双阙 + 穹顶龙宫 + 珊瑚枝
    stroke:
      'M -8.0 6.2 L 8.0 6.2 ' +
      'M -6.6 6.2 L -5.4 -2.8 L -3.6 0.4 L -3.6 6.2 ' +
      'M 6.6 6.2 L 5.4 -2.8 L 3.6 0.4 L 3.6 6.2 ' +
      'M -3.6 1.2 Q 0 -7.6 3.6 1.2 ' +
      'M 0 -7.8 L 0 6.2 ' +
      'M -8.6 3.4 L -6.4 4.8 M 8.6 3.4 L 6.4 4.8',
    accentFill: 'M 0 -5.6 L 2.2 0.8 L 0 2.8 L -2.2 0.8 Z',
    accentTone: 'jade',
    circles: [{ cx: 0, cy: -7.8, r: 1.25, tone: 'gold' }],
  },
};

// ============================================================================
// 2. Lazy Path2D Cache + Pure Canvas Fallback (Zero Top-Level Browser Globals)
// ============================================================================

const path2dCache = new Map<LandmarkGlyphId, CachedGlyphPaths>();

function getLazyCachedPaths(id: LandmarkGlyphId): CachedGlyphPaths | null {
  if (typeof Path2D === 'undefined') return null;
  const existing = path2dCache.get(id);
  if (existing) return existing;
  const recipe = GLYPH_RECIPES[id];
  const created: CachedGlyphPaths = {
    stroke: new Path2D(recipe.stroke),
    accentFill: recipe.accentFill ? new Path2D(recipe.accentFill) : undefined,
    accentStroke: recipe.accentStroke ? new Path2D(recipe.accentStroke) : undefined,
  };
  path2dCache.set(id, created);
  return created;
}

/**
 * Fallback SVG path executor (supports absolute M/L/Q/C/Z) so drawing works
 * seamlessly even in Node/SSR canvas shims that do not implement Path2D.
 */
function traceMiniSvgPath(ctx: CanvasRenderingContext2D, d: string): void {
  const tokens = d.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g);
  if (!tokens) return;
  ctx.beginPath();
  let i = 0;
  let cmd = '';
  while (i < tokens.length) {
    const tk = tokens[i];
    if (tk === 'M' || tk === 'L' || tk === 'Q' || tk === 'C' || tk === 'Z') {
      cmd = tk;
      i++;
      if (cmd === 'Z') {
        ctx.closePath();
      }
      continue;
    }
    if (cmd === 'M') {
      ctx.moveTo(Number(tokens[i]), Number(tokens[i + 1]));
      i += 2;
      cmd = 'L';
    } else if (cmd === 'L') {
      ctx.lineTo(Number(tokens[i]), Number(tokens[i + 1]));
      i += 2;
    } else if (cmd === 'Q') {
      ctx.quadraticCurveTo(
        Number(tokens[i]),
        Number(tokens[i + 1]),
        Number(tokens[i + 2]),
        Number(tokens[i + 3]),
      );
      i += 4;
    } else if (cmd === 'C') {
      ctx.bezierCurveTo(
        Number(tokens[i]),
        Number(tokens[i + 1]),
        Number(tokens[i + 2]),
        Number(tokens[i + 3]),
        Number(tokens[i + 4]),
        Number(tokens[i + 5]),
      );
      i += 6;
    } else {
      i++;
    }
  }
}

function resolveAccentColor(tone: AccentTone | undefined, palette: MapPalette): string {
  if (tone === 'crimson') return palette.iconCrimson;
  if (tone === 'jade') return palette.iconJade;
  if (tone === 'rose') return palette.iconRose;
  return palette.iconGold;
}

// ============================================================================
// 3. Semantic Glyph Matcher & Renderer
// ============================================================================

export function matchLandmarkGlyph(name: string, category?: string, desc?: string): LandmarkGlyphId {
  const title = name.trim();
  const body = `${title} ${category ?? ''} ${desc ?? ''}`;

  // 1. Iconic wonders & forbidden lands
  if (/归墟|海眼|漩涡|涡流|混沌涡|深海眼/.test(title)) return 'vortex';
  if (/万剑|剑冢|碎金渊|残剑|断刃/.test(title)) return 'sword_tomb';
  if (/铸日|火山|炎渊|火狱|熔岩|劫灰|火口|炼炉|铸炉/.test(title)) return 'volcano_forge';
  if (/寒泉|轮回井|灵池|封星|神泉|灵井|冰池|汤谷|古井|井/.test(title)) return 'spirit_well';
  if (/水晶|珊瑚|龙城|龙王|骊宫|晶窟|晶宫|钟乳/.test(title)) return 'crystal_palace';
  if (/建木|神木|枯冢|遗誓林|古树|林海/.test(title)) return 'giant_tree';

  // 2. Specific architectural types by title
  if (/星枢|阵枢|传送阵|绝天古阵|官阵|暗桩|法阵/.test(title)) return 'transit_array';
  if (/界碑|出境|碑林|禁碑|镇魂碑|石碑/.test(title)) return 'portal_stele';
  if (/藏经|藏剑|书楼|经阁|秘阁/.test(title)) return 'scripture_pavilion';
  if (/药庐|药宫|草庐|药圃|药谷|花谷|花原/.test(title)) return 'herb_hut';
  if (/水门|望北津|水闸|尾闾|虚瀑|天堑|拱门/.test(title)) return 'watergate';
  if (/断桥|石桥|奈何|拱桥|桥/.test(title)) return 'bridge';
  if (/酒楼|茶肆|酒肆|客栈|风月楼|茶馆|酒馆/.test(title)) return 'tavern';
  if (/黑市|夜市|瓦市|诡市|海市|坊市|森罗坊|市集|商坊|市/.test(title)) return 'market';
  if (/帝阙|皇城|皇宫|王城|帝都|春明京|朱雀百坊|百坊|寒玉京|京/.test(title)) return 'palace';
  if (/绿洲|死漠|沙海|戈壁|驼驿|沉沙|月牙泉/.test(title)) return 'oasis';
  if (/雄关|折柳关|青藤关|烽燧|边关|关城|关隘|关/.test(title)) return 'pass_fort';
  if (/栈道|古径|索桥|峡谷|官道|古道|水巷|廊/.test(title)) return 'plank_road';
  if (/洞府|内室|静室|石室|闭关|灵窟|冰窟|地宫|古墓|窟/.test(title)) return 'cave_abode';
  if (/观月台|望乡台|演武|登仙台|孤峰|抱雪峰|问道峰|鸣玉山|雪岭|绝巅|冰崖|断崖|雪原|冰原|焦原|峰|岭|崖|山/.test(title)) {
    return 'peak_stage';
  }
  if (/仙宫|剑庐|仙门|山门|宗门|外院|祠|宗|教/.test(title)) return 'sect_gate';
  if (/内霜台|都堂|垂曜殿|刀城|剑阁|灯塔|高台|殿|阁|塔|府|衙|台/.test(title)) return 'tower';
  if (/古渡|渡口|码头|不冻港|海驿|融雪驿|港|渡|驿/.test(title)) return 'dock';
  if (/乌篷|扁舟|小舟|画舫|漕渠|天河|忘川|暗河|裂海|江|河|湖|舟|船|渠|湾/.test(title)) return 'boat';

  // 3. Secondary description / category inference
  if (/漩涡|海眼/.test(body)) return 'vortex';
  if (/剑冢|万剑/.test(body)) return 'sword_tomb';
  if (/熔岩|岩浆|火山/.test(body)) return 'volcano_forge';
  if (/水晶|珊瑚|溶洞/.test(body)) return 'crystal_palace';
  if (/寒泉|灵泉|古井|冰池/.test(body)) return 'spirit_well';
  if (/建木|巨木|古木/.test(body)) return 'giant_tree';
  if (/传送阵|阵枢/.test(body)) return 'transit_array';
  if (/药庐|药行|医馆|彼岸花/.test(body)) return 'herb_hut';
  if (/断桥|石桥/.test(body)) return 'bridge';
  if (/酒旗|茶肆|画舫/.test(body)) return 'tavern';
  if (/黑市|夜市|坊市/.test(body)) return 'market';
  if (/乌篷|扁舟|漕渠|河道/.test(body)) return 'boat';
  if (/渡口|码头|港/.test(body)) return 'dock';
  if (/洞府|静室|地窖/.test(body)) return 'cave_abode';

  if (category === '宗门') return 'sect_gate';
  if (category === '城镇') return 'market';
  if (category === '禁地') return 'vortex';
  if (category === '遗迹') return 'portal_stele';
  return 'peak_stage';
}

export function drawLandmarkGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: LandmarkGlyphId,
  x: number,
  y: number,
  options: DrawLandmarkGlyphOptions = {},
  palette: MapPalette,
): void {
  const scale = (options.scale ?? 1) * (options.invScale ?? 1);
  const isSelected = Boolean(options.selected);
  const isCurrent = Boolean(options.current);
  const isHostile = Boolean(options.hostile);
  const recipe = GLYPH_RECIPES[glyph] ?? GLYPH_RECIPES.tower;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (options.muted) {
    ctx.globalAlpha *= 0.68;
  }

  // 1. Compass halo & hostile cinnabar alert ring
  if (isSelected || isCurrent || isHostile) {
    const haloRadius = isHostile ? 25 : 23.5;
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, haloRadius);
    if (isHostile && !isCurrent) {
      halo.addColorStop(0, palette.auraDanger);
    } else if (isCurrent) {
      halo.addColorStop(0, palette.auraSafe);
    } else {
      halo.addColorStop(0, palette.mode === 'light' ? 'rgba(186, 128, 48, 0.28)' : 'rgba(236, 186, 98, 0.34)');
    }
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed compass ring (cinnabar for hostile, jade for current, gold for selected)
    const ringRadius = isHostile && (isSelected || isCurrent) ? 18.2 : 16.5;
    ctx.strokeStyle = isHostile
      ? palette.iconCrimson
      : isCurrent
        ? palette.iconJade
        : palette.iconGold;
    ctx.lineWidth = isHostile ? 1.25 : 1.1;
    ctx.setLineDash([3.2, 2.5]);
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 subtle cardinal compass ticks
    ctx.beginPath();
    const tickIn = ringRadius - 1.2;
    const tickOut = ringRadius + 1.8;
    ctx.moveTo(0, -tickOut);
    ctx.lineTo(0, -tickIn);
    ctx.moveTo(0, tickIn);
    ctx.lineTo(0, tickOut);
    ctx.moveTo(-tickOut, 0);
    ctx.lineTo(-tickIn, 0);
    ctx.moveTo(tickIn, 0);
    ctx.lineTo(tickOut, 0);
    ctx.stroke();
  }

  // 2. Warm jade medallion disc (温润玉碟底座)
  ctx.fillStyle = palette.iconFill;
  ctx.strokeStyle = isSelected
    ? palette.plaqueActive
    : isCurrent
      ? palette.iconJade
      : isHostile
        ? palette.iconCrimson
        : palette.iconGold;
  ctx.lineWidth = isSelected || isCurrent || isHostile ? 1.55 : 1.15;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Delicate inner coin-seal hairline rim
  ctx.strokeStyle = palette.frameBorder;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(0, 0, 11.1, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Two-color overprint architectural/wonder miniature (主墨线勾勒 + 泥金/朱砂/青玉点睛)
  const cached = getLazyCachedPaths(glyph);
  const accentColor = resolveAccentColor(recipe.accentTone, palette);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Accent filled base layer (under primary ink)
  if (recipe.accentFill) {
    ctx.fillStyle = accentColor;
    if (cached?.accentFill) {
      ctx.fill(cached.accentFill);
    } else {
      traceMiniSvgPath(ctx, recipe.accentFill);
      ctx.fill();
    }
  }

  // Accent linework
  if (recipe.accentStroke) {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.05;
    if (cached?.accentStroke) {
      ctx.stroke(cached.accentStroke);
    } else {
      traceMiniSvgPath(ctx, recipe.accentStroke);
      ctx.stroke();
    }
  }

  // Primary Chinese ink linework
  ctx.strokeStyle = palette.iconStroke;
  ctx.lineWidth = 1.15;
  if (cached) {
    ctx.stroke(cached.stroke);
  } else {
    traceMiniSvgPath(ctx, recipe.stroke);
    ctx.stroke();
  }

  // Accent enamel dots/circles (lanterns, moon, well-core, star-core)
  if (recipe.circles) {
    for (let i = 0; i < recipe.circles.length; i++) {
      const c = recipe.circles[i];
      const col = resolveAccentColor(c.tone, palette);
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      if (c.strokeOnly) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.95;
        ctx.stroke();
      } else {
        ctx.fillStyle = col;
        ctx.fill();
      }
    }
  }

  // 4. Optional subtle rim badges for task/companion when drawn directly on canvas
  if (options.hasTask) {
    ctx.fillStyle = palette.iconGold;
    ctx.beginPath();
    ctx.arc(9.8, -9.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.iconFill;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  if (options.hasCompanion) {
    ctx.fillStyle = palette.iconRose;
    ctx.beginPath();
    ctx.arc(-9.8, -9.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.iconFill;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  ctx.restore();
}
