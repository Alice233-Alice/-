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
  /** Toggle warm lantern/hearth glow accents on architectural & volcanic landmarks (default true) */
  showLights?: boolean;
}

const LIGHT_EMITTING_GLYPHS = new Set<LandmarkGlyphId>([
  'palace',
  'watergate',
  'market',
  'tower',
  'tavern',
  'boat',
  'dock',
  'pass_fort',
  'sect_gate',
  'scripture_pavilion',
  'herb_hut',
  'transit_array',
  'volcano_forge',
  'crystal_palace',
]);

// ============================================================================
// 1. Semantic Glyph Matcher (100% SSR / Node Safe)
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
  if (/内霜台|都堂|垂曜殿|刀城|剑阁|灯塔|高台|水榭|殿|阁|塔|府|衙|台/.test(title)) return 'tower';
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

// ============================================================================
// 2. V4 Grounded 24-Style Miniature Architectural & Wonder Vignettes
//    (Zero coin-medallion disc! Seated directly on silk/lacquer landscape)
// ============================================================================

interface MiniatureColors {
  ink: string;
  roof: string;
  wall: string;
  rock: string;
  water: string;
  accent: string;
  gold: string;
  jade: string;
  isDark: boolean;
}

function drawSweptRoof(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  fill: string,
  stroke: string,
): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, baseY);
  ctx.quadraticCurveTo(cx, baseY - height, cx + halfW, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawMiniatureVignette(ctx: CanvasRenderingContext2D, glyph: LandmarkGlyphId, c: MiniatureColors): void {
  ctx.lineWidth = 0.92;
  ctx.strokeStyle = c.ink;

  switch (glyph) {
    // ---------------- 城郭市井系（6式） ----------------
    case 'palace': {
      // 重檐歇山飞翘皇阙：须弥台基 + 朱漆上殿 + 双层飞檐深色屋顶 + 鎏金宝顶
      ctx.fillStyle = c.wall;
      ctx.fillRect(-9.2, -0.4, 18.4, 5.2);
      ctx.strokeRect(-9.2, -0.4, 18.4, 5.2);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-6.0, -5.6, 12.0, 5.2);
      ctx.strokeRect(-6.0, -5.6, 12.0, 5.2);
      drawSweptRoof(ctx, 0, -5.0, 11.6, 5.8, c.roof, c.ink);
      drawSweptRoof(ctx, 0, -9.8, 8.2, 5.4, c.roof, c.ink);
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -13.6, 1.15, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'watergate': {
      // 双墩飞檐水门与千斤铁闸：左右石墩 + 拱券水门 + 铁栅 + 飞檐箭楼 + 水波
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(-8.8, 5.0);
      ctx.lineTo(-7.2, -3.4);
      ctx.lineTo(7.2, -3.4);
      ctx.lineTo(8.8, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.isDark ? '#141d22' : '#586f72';
      ctx.beginPath();
      ctx.moveTo(-3.6, 5.0);
      ctx.lineTo(-3.6, 1.4);
      ctx.quadraticCurveTo(0, -2.0, 3.6, 1.4);
      ctx.lineTo(3.6, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Iron portcullis bars
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-1.4, 0.2);
      ctx.lineTo(-1.4, 4.8);
      ctx.moveTo(1.4, 0.2);
      ctx.lineTo(1.4, 4.8);
      ctx.moveTo(-3.4, 2.2);
      ctx.lineTo(3.4, 2.2);
      ctx.stroke();
      ctx.lineWidth = 0.92;
      drawSweptRoof(ctx, 0, -3.4, 10.6, 6.0, c.roof, c.ink);
      ctx.strokeStyle = c.water;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-6.2, 6.2);
      ctx.quadraticCurveTo(0, 5.2, 6.2, 6.2);
      ctx.stroke();
      return;
    }

    case 'market': {
      // 错落街坊瓦市与悬灯牌楼：高低双屋实体墙 + 坡顶深檐 + 鎏金牌匾 + 朱红灯笼
      ctx.fillStyle = c.wall;
      ctx.fillRect(-9.6, -2.8, 10.0, 7.6);
      ctx.strokeRect(-9.6, -2.8, 10.0, 7.6);
      ctx.fillRect(0.4, -6.4, 9.2, 11.2);
      ctx.strokeRect(0.4, -6.4, 9.2, 11.2);
      drawSweptRoof(ctx, -4.6, -2.8, 7.0, 5.2, c.roof, c.ink);
      drawSweptRoof(ctx, 5.0, -6.4, 6.6, 5.6, c.roof, c.ink);
      ctx.fillStyle = c.gold;
      ctx.fillRect(-6.8, -0.8, 4.2, 1.8);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(9.8, -2.4, 1.65, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'tower': {
      // 束腰高台楼阁 / 听月水榭：石台基 + 束腰双层楼身 + 重檐翘角 + 宝刹
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(-8.2, 5.2);
      ctx.lineTo(-6.4, 1.4);
      ctx.lineTo(6.4, 1.4);
      ctx.lineTo(8.2, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-5.0, -3.4, 10.0, 4.8);
      ctx.strokeRect(-5.0, -3.4, 10.0, 4.8);
      drawSweptRoof(ctx, 0, 1.4, 8.2, 3.6, c.roof, c.ink);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-3.6, -7.2, 7.2, 3.8);
      ctx.strokeRect(-3.6, -7.2, 7.2, 3.8);
      drawSweptRoof(ctx, 0, -7.2, 7.4, 5.2, c.roof, c.ink);
      ctx.beginPath();
      ctx.moveTo(0, -13.2);
      ctx.lineTo(0, -9.8);
      ctx.stroke();
      return;
    }

    case 'bridge': {
      // 踏实飞拱石桥 + 望柱栏杆 + 桥下水纹
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(-10.2, 4.4);
      ctx.quadraticCurveTo(0, -5.2, 10.2, 4.4);
      ctx.lineTo(8.2, 5.2);
      ctx.quadraticCurveTo(0, -1.6, -8.2, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6.6, 1.2);
      ctx.lineTo(-6.6, -0.8);
      ctx.moveTo(-3.0, -1.0);
      ctx.lineTo(-3.0, -2.8);
      ctx.moveTo(3.0, -1.0);
      ctx.lineTo(3.0, -2.8);
      ctx.moveTo(6.6, 1.2);
      ctx.lineTo(6.6, -0.8);
      ctx.stroke();
      ctx.strokeStyle = c.water;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-7.6, 6.2);
      ctx.quadraticCurveTo(-3.2, 5.2, 0, 6.2);
      ctx.quadraticCurveTo(3.2, 7.2, 7.6, 6.0);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -3.4, 1.25, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'tavern': {
      // 临水茶肆酒楼 + 斜挑朱红酒旗
      ctx.fillStyle = c.wall;
      ctx.fillRect(-7.6, -1.0, 11.4, 5.8);
      ctx.strokeRect(-7.6, -1.0, 11.4, 5.8);
      drawSweptRoof(ctx, -1.9, -1.0, 7.6, 4.0, c.roof, c.ink);
      ctx.fillStyle = c.wall;
      ctx.fillRect(-5.8, -5.6, 7.8, 4.2);
      ctx.strokeRect(-5.8, -5.6, 7.8, 4.2);
      drawSweptRoof(ctx, -1.9, -5.6, 6.4, 4.4, c.roof, c.ink);
      // Diagonal wine pennant pole & crimson flag
      ctx.beginPath();
      ctx.moveTo(3.4, -3.2);
      ctx.lineTo(9.4, -7.2);
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(6.4, -5.2);
      ctx.lineTo(9.2, -6.6);
      ctx.lineTo(8.8, -1.4);
      ctx.lineTo(6.2, -2.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    // ---------------- 山水行旅系（6式） ----------------
    case 'boat': {
      // 翘首竹篾乌篷舟、船头豆灯与水波
      ctx.fillStyle = c.roof;
      ctx.beginPath();
      ctx.moveTo(-4.8, 1.8);
      ctx.quadraticCurveTo(0, -5.2, 4.8, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(-10.2, 1.2);
      ctx.quadraticCurveTo(-1.8, 6.2, 9.6, 0.2);
      ctx.quadraticCurveTo(1.8, 2.6, -10.2, 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(6.8, -1.4, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.water;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-7.2, 6.2);
      ctx.quadraticCurveTo(0, 5.2, 7.2, 6.2);
      ctx.stroke();
      return;
    }

    case 'dock': {
      // 青石古渡码头 + 垂柳 + 泊灯桩
      ctx.fillStyle = c.wall;
      ctx.fillRect(-9.2, 1.8, 12.6, 3.2);
      ctx.strokeRect(-9.2, 1.8, 12.6, 3.2);
      ctx.beginPath();
      ctx.moveTo(1.6, 1.8);
      ctx.lineTo(1.6, -1.8);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(1.6, -2.4, 1.35, 0, Math.PI * 2);
      ctx.fill();
      // Drooping willow
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-7.4, 1.8);
      ctx.quadraticCurveTo(-6.8, -5.4, -2.2, -8.2);
      ctx.stroke();
      ctx.strokeStyle = c.jade;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-4.8, -6.6);
      ctx.quadraticCurveTo(-2.4, -4.2, -2.8, -0.4);
      ctx.moveTo(-2.2, -8.2);
      ctx.quadraticCurveTo(0.8, -5.2, 0.4, -1.2);
      ctx.stroke();
      ctx.strokeStyle = c.water;
      ctx.beginPath();
      ctx.moveTo(-4.4, 6.2);
      ctx.quadraticCurveTo(2.4, 5.2, 8.8, 6.2);
      ctx.stroke();
      return;
    }

    case 'peak_stage': {
      // 临崖峭壁观月石台 / 孤峰双崖
      ctx.fillStyle = c.rock;
      ctx.beginPath();
      ctx.moveTo(-10.2, 5.2);
      ctx.lineTo(-5.2, -5.2);
      ctx.lineTo(5.2, -5.2);
      ctx.lineTo(10.2, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Stone terrace balustrade
      ctx.beginPath();
      ctx.moveTo(-6.2, -5.2);
      ctx.lineTo(6.2, -5.2);
      ctx.moveTo(-4.6, -5.2);
      ctx.lineTo(-4.6, -7.2);
      ctx.moveTo(0, -5.2);
      ctx.lineTo(0, -7.2);
      ctx.moveTo(4.6, -5.2);
      ctx.lineTo(4.6, -7.2);
      ctx.moveTo(-4.6, -7.2);
      ctx.lineTo(4.6, -7.2);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -11.0, 2.0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'plank_road': {
      // 双崖飞瀑 / 跨涧悬索古栈道（匹配 V4 双崖飞瀑神韵）
      ctx.fillStyle = c.rock;
      ctx.beginPath();
      ctx.moveTo(-10.4, 5.0);
      ctx.lineTo(-6.0, -9.8);
      ctx.lineTo(-2.2, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2.2, 5.0);
      ctx.lineTo(6.2, -10.6);
      ctx.lineTo(10.4, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Suspended bridge cables & planks
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-5.6, -3.2);
      ctx.quadraticCurveTo(0, 0.8, 5.8, -3.2);
      ctx.moveTo(-4.8, -0.4);
      ctx.quadraticCurveTo(0, 2.6, 5.0, -0.4);
      ctx.stroke();
      // Waterfall thread in gorge
      ctx.strokeStyle = c.water;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -5.2);
      ctx.lineTo(0, 5.0);
      ctx.stroke();
      return;
    }

    case 'pass_fort': {
      // 塞外烽燧雄关城墙 + 垛口 + 高墩狼烟
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(-9.2, 5.0);
      ctx.lineTo(-9.2, -1.2);
      ctx.lineTo(-6.8, -1.2);
      ctx.lineTo(-6.8, 0.4);
      ctx.lineTo(-4.4, 0.4);
      ctx.lineTo(-4.4, -1.2);
      ctx.lineTo(-2.0, -1.2);
      ctx.lineTo(-2.0, 0.4);
      ctx.lineTo(0.4, 0.4);
      ctx.lineTo(0.4, -1.2);
      ctx.lineTo(2.4, -1.2);
      ctx.lineTo(2.4, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Arch gate
      ctx.fillStyle = c.roof;
      ctx.beginPath();
      ctx.moveTo(-5.2, 5.0);
      ctx.lineTo(-5.2, 2.2);
      ctx.quadraticCurveTo(-3.4, 0.8, -1.6, 2.2);
      ctx.lineTo(-1.6, 5.0);
      ctx.closePath();
      ctx.fill();
      // Beacon watchtower
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.moveTo(2.8, 5.0);
      ctx.lineTo(3.8, -5.8);
      ctx.lineTo(7.8, -5.8);
      ctx.lineTo(8.8, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rising smoke curl
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(5.8, -6.6);
      ctx.quadraticCurveTo(7.8, -8.8, 5.8, -10.8);
      ctx.quadraticCurveTo(4.6, -12.0, 6.8, -12.8);
      ctx.stroke();
      return;
    }

    case 'oasis': {
      // 沙海双丘 + 月牙清泉 + 孤树
      ctx.fillStyle = c.rock;
      ctx.beginPath();
      ctx.moveTo(-10.2, 3.2);
      ctx.quadraticCurveTo(-4.6, -4.4, 0.6, 0.4);
      ctx.quadraticCurveTo(5.2, -3.4, 10.2, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.jade;
      ctx.beginPath();
      ctx.moveTo(-5.8, 4.4);
      ctx.quadraticCurveTo(-0.8, 6.8, 5.2, 4.8);
      ctx.quadraticCurveTo(0.8, 5.0, -2.4, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(3.8, 3.4);
      ctx.quadraticCurveTo(4.6, -2.0, 6.2, -6.2);
      ctx.moveTo(6.2, -6.2);
      ctx.quadraticCurveTo(3.6, -6.8, 2.4, -4.8);
      ctx.moveTo(6.2, -6.2);
      ctx.quadraticCurveTo(8.4, -6.6, 9.2, -4.4);
      ctx.stroke();
      return;
    }

    // ---------------- 仙宗洞府系（6式） ----------------
    case 'sect_gate': {
      // 三门牌楼仙山门：四柱 + 主副重檐 + 朱金匾额
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-7.6, 5.0);
      ctx.lineTo(-7.6, -2.4);
      ctx.moveTo(-2.8, 5.0);
      ctx.lineTo(-2.8, -6.8);
      ctx.moveTo(2.8, 5.0);
      ctx.lineTo(2.8, -6.8);
      ctx.moveTo(7.6, 5.0);
      ctx.lineTo(7.6, -2.4);
      ctx.stroke();
      ctx.lineWidth = 0.9;
      drawSweptRoof(ctx, -5.6, -2.0, 4.2, 3.0, c.roof, c.ink);
      drawSweptRoof(ctx, 5.6, -2.0, 4.2, 3.0, c.roof, c.ink);
      drawSweptRoof(ctx, 0, -6.4, 6.6, 4.8, c.roof, c.ink);
      ctx.fillStyle = c.gold;
      ctx.fillRect(-2.2, -5.6, 4.4, 2.0);
      ctx.strokeRect(-2.2, -5.6, 4.4, 2.0);
      return;
    }

    case 'cave_abode': {
      // 嶙峋石室洞府 + 拱门 + 聚灵玉光
      ctx.fillStyle = c.rock;
      ctx.beginPath();
      ctx.moveTo(-9.4, 5.0);
      ctx.quadraticCurveTo(-8.8, -3.4, -4.4, -7.2);
      ctx.quadraticCurveTo(0, -10.2, 4.6, -7.0);
      ctx.quadraticCurveTo(8.8, -3.2, 9.4, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.isDark ? '#141b1e' : '#3d342b';
      ctx.beginPath();
      ctx.moveTo(-3.6, 5.0);
      ctx.lineTo(-3.6, 0.6);
      ctx.quadraticCurveTo(0, -3.2, 3.6, 0.6);
      ctx.lineTo(3.6, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.jade;
      ctx.beginPath();
      ctx.arc(0, 1.4, 1.65, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'scripture_pavilion': {
      // 三层重檐藏经剑阁
      ctx.fillStyle = c.wall;
      ctx.fillRect(-6.0, 1.2, 12.0, 3.8);
      ctx.strokeRect(-6.0, 1.2, 12.0, 3.8);
      drawSweptRoof(ctx, 0, 1.2, 8.8, 3.4, c.roof, c.ink);
      ctx.fillStyle = c.wall;
      ctx.fillRect(-4.4, -3.0, 8.8, 3.4);
      ctx.strokeRect(-4.4, -3.0, 8.8, 3.4);
      drawSweptRoof(ctx, 0, -3.0, 7.2, 3.6, c.roof, c.ink);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-3.0, -7.0, 6.0, 3.2);
      ctx.strokeRect(-3.0, -7.0, 6.0, 3.2);
      drawSweptRoof(ctx, 0, -7.0, 5.8, 4.4, c.roof, c.ink);
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -11.4, 1.1, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'herb_hut': {
      // 竹篱茅舍药庐 + 袅袅药烟
      ctx.fillStyle = c.wall;
      ctx.fillRect(-5.6, -1.2, 11.2, 6.2);
      ctx.strokeRect(-5.6, -1.2, 11.2, 6.2);
      drawSweptRoof(ctx, 0, -1.0, 8.6, 6.6, c.roof, c.ink);
      // Doorway
      ctx.fillStyle = c.accent;
      ctx.fillRect(-1.4, 1.6, 2.8, 3.4);
      // Bamboo fence on left
      ctx.beginPath();
      ctx.moveTo(-9.4, 2.2);
      ctx.lineTo(-5.6, 2.2);
      ctx.moveTo(-9.4, 4.2);
      ctx.lineTo(-5.6, 4.2);
      ctx.moveTo(-7.8, 1.0);
      ctx.lineTo(-7.8, 5.0);
      ctx.stroke();
      // Herbal smoke
      ctx.strokeStyle = c.jade;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(4.0, -4.8);
      ctx.quadraticCurveTo(6.2, -7.0, 4.4, -9.2);
      ctx.quadraticCurveTo(3.2, -10.6, 5.2, -11.4);
      ctx.stroke();
      return;
    }

    case 'transit_array': {
      // 透视地面星枢传送阵盘 + 悬浮星核
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.ellipse(0, 2.2, 10.2, 4.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 2.2, 6.4, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-10.2, 2.2);
      ctx.lineTo(10.2, 2.2);
      ctx.moveTo(0, -2.0);
      ctx.lineTo(0, 6.4);
      ctx.moveTo(0, -10.2);
      ctx.lineTo(0, 2.2);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.moveTo(0, -10.8);
      ctx.lineTo(2.4, -6.2);
      ctx.lineTo(0, -1.8);
      ctx.lineTo(-2.4, -6.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    case 'portal_stele': {
      // 莲座石碑界碑 + 铭文 + 云气 + 顶星
      ctx.fillStyle = c.wall;
      ctx.fillRect(-5.6, 3.0, 11.2, 2.2);
      ctx.strokeRect(-5.6, 3.0, 11.2, 2.2);
      ctx.beginPath();
      ctx.moveTo(-3.2, 3.0);
      ctx.lineTo(-3.2, -7.2);
      ctx.quadraticCurveTo(0, -9.6, 3.2, -7.2);
      ctx.lineTo(3.2, 3.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = c.jade;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.lineTo(0, 1.4);
      ctx.moveTo(-1.6, -3.6);
      ctx.lineTo(1.6, -3.6);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -10.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // ---------------- 秘境奇观禁地系（6式） ----------------
    case 'giant_tree': {
      // 虬根神木 / 枯冢古木（V4 dead_tree 笔法）
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-5.6, 5.2);
      ctx.quadraticCurveTo(-1.3, 0.8, -0.5, -8.8);
      ctx.moveTo(5.6, 5.2);
      ctx.quadraticCurveTo(1.3, 0.8, 0.5, -8.8);
      ctx.stroke();
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, -5.2);
      ctx.quadraticCurveTo(-5.4, -8.6, -9.8, -12.0);
      ctx.moveTo(-5.4, -8.6);
      ctx.lineTo(-7.4, -14.0);
      ctx.moveTo(0, -6.6);
      ctx.quadraticCurveTo(5.4, -9.6, 9.8, -13.0);
      ctx.moveTo(5.0, -9.6);
      ctx.lineTo(6.8, -15.0);
      ctx.moveTo(0, -8.6);
      ctx.lineTo(-1.8, -16.0);
      ctx.moveTo(0, -11.4);
      ctx.lineTo(2.8, -15.4);
      ctx.stroke();
      return;
    }

    case 'vortex': {
      // 归墟三重无底海眼旋涡（V4 abyss 笔法）
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 0.98;
      for (let r = 3.2; r <= 9.8; r += 3.2) {
        ctx.beginPath();
        ctx.arc(0, 0.8, r, r * 0.4, r * 0.4 + 4.1);
        ctx.stroke();
      }
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(0, 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'sword_tomb': {
      // 碎金渊万剑冢：斜插三柄太古残剑（V4 sword_abyss 笔法）
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -13.0);
      ctx.lineTo(0, 5.0);
      ctx.moveTo(-4.0, -8.0);
      ctx.lineTo(4.0, -8.0);
      ctx.moveTo(-7.0, -8.0);
      ctx.lineTo(-4.0, 5.0);
      ctx.moveTo(7.0, -8.0);
      ctx.lineTo(4.0, 5.0);
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(0, -8.0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'spirit_well': {
      // 太素寒泉 / 封星灵池：透视石栏灵池 + 碧水心 + 浮莲星辉
      ctx.fillStyle = c.wall;
      ctx.beginPath();
      ctx.ellipse(0, 2.4, 8.6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.jade;
      ctx.beginPath();
      ctx.ellipse(0, 2.4, 5.6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(0, -8.6);
      ctx.lineTo(0, -2.6);
      ctx.moveTo(-3.6, -4.6);
      ctx.quadraticCurveTo(0, -8.4, 3.6, -4.6);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -5.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'volcano_forge': {
      // 铸日熔岩火山口（V4 caldera 笔法）
      ctx.fillStyle = c.rock;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-11.0, 5.0);
      ctx.lineTo(-4.0, -6.5);
      ctx.lineTo(0, -4.2);
      ctx.lineTo(4.0, -6.5);
      ctx.lineTo(11.0, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, -4.2);
      ctx.lineTo(-2.2, 3.0);
      ctx.moveTo(0, -4.2);
      ctx.lineTo(2.8, 3.5);
      ctx.stroke();
      return;
    }

    case 'crystal_palace': {
      // 珊瑚水晶龙阙：晶簇双峰 + 穹顶龙宫 + 金顶珠
      ctx.fillStyle = c.isDark ? '#2a4d5c' : '#cde0e2';
      ctx.beginPath();
      ctx.moveTo(-7.8, 5.0);
      ctx.lineTo(-5.8, -4.8);
      ctx.lineTo(-3.2, -1.2);
      ctx.lineTo(0, -10.8);
      ctx.lineTo(3.2, -1.2);
      ctx.lineTo(5.8, -4.8);
      ctx.lineTo(7.8, 5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.jade;
      ctx.beginPath();
      ctx.moveTo(0, -6.8);
      ctx.lineTo(2.2, 0.8);
      ctx.lineTo(0, 3.2);
      ctx.lineTo(-2.2, 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, -11.4, 1.25, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
  }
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
  const showLights = options.showLights ?? true;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (options.muted) {
    ctx.globalAlpha *= 0.68;
  }

  // 1. Soft ground shadow ellipse (no circular coin disc!)
  ctx.fillStyle = palette.isDark ? 'rgba(0, 0, 0, 0.46)' : 'rgba(60, 44, 28, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 5.0, 11.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Refined ground compass ellipse ring when selected / current / hostile
  if (isSelected || isCurrent || isHostile) {
    const ringColor = isSelected
      ? palette.plaqueActive
      : isHostile && !isCurrent
        ? palette.sealRed
        : palette.iconJade;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = isSelected ? 1.2 : 1.0;
    if (isHostile && !isSelected) {
      ctx.setLineDash([3.0, 2.2]);
    }
    ctx.beginPath();
    ctx.ellipse(0, 5.0, 15.8, 5.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 tiny cardinal tick marks on ground ellipse
    ctx.beginPath();
    ctx.moveTo(-17.4, 5.0);
    ctx.lineTo(-14.6, 5.0);
    ctx.moveTo(14.6, 5.0);
    ctx.lineTo(17.4, 5.0);
    ctx.moveTo(0, -1.2);
    ctx.lineTo(0, 0.6);
    ctx.moveTo(0, 9.6);
    ctx.lineTo(0, 11.4);
    ctx.stroke();
  }

  // 3. Miniature architectural / wonder vignette grounded directly on terrain
  drawMiniatureVignette(ctx, glyph, {
    ink: palette.mtnInk,
    roof: palette.isDark ? '#243432' : '#424944',
    wall: palette.isDark ? '#4a3c34' : '#efe3c8',
    rock: palette.mtnBody,
    water: palette.isDark ? '#b8d8dc' : '#5e7e82',
    accent: palette.sealRed,
    gold: palette.iconGold,
    jade: palette.iconJade,
    isDark: palette.isDark,
  });

  // 4. Restrained warm lantern / caldera hearth glow (when showLights is enabled)
  if (showLights && LIGHT_EMITTING_GLYPHS.has(glyph)) {
    const g = ctx.createRadialGradient(0, -2.0, 0.3, 0, -2.0, 8.5);
    g.addColorStop(0, 'rgba(255, 218, 132, 0.88)');
    g.addColorStop(0.5, 'rgba(232, 128, 44, 0.32)');
    g.addColorStop(1, 'rgba(232, 128, 44, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -2.0, 8.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Optional subtle canvas-level task/companion pips
  if (options.hasTask) {
    ctx.fillStyle = palette.iconGold;
    ctx.beginPath();
    ctx.arc(10.5, -10.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.mtnInk;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  if (options.hasCompanion) {
    ctx.fillStyle = palette.iconRose;
    ctx.beginPath();
    ctx.arc(-10.5, -10.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.mtnInk;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  ctx.restore();
}
