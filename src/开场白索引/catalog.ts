import { CHARACTER_IMAGE_POOLS } from '../灯火通明-测试版/character-assets/index';
import type { CharacterImagePool, DualSoulImagePool } from '../灯火通明-测试版/character-assets/types';
import { parseMessageContent } from '../灯火通明-测试版/message-content';
import { COMPANION_ALIASES_BY_CANONICAL, COMPANION_CANONICAL_NAMES } from '../灯火阑珊-变量结构/companion-aliases';
import { REALM_NAMES, REALM_STAGES } from '../灯火阑珊/schema/constants';
import { getRealmColor, getRootColor } from '../灯火阑珊/schema/utils';

export type OpeningKind = 'guide' | 'custom' | 'heroine';

export interface ProtagonistPresetSummary {
  level: number | null;
  realmLabel: string;
  realmColor: string;
  spiritRoot: string;
  shortSpiritRoot: string;
  rootColor: string;
  physique: string;
  shortPhysique: string;
  sect: string;
  shortSect: string;
  origin: string;
  location: string;
  eraTime: string;
  technique: string;
  weapon: string;
  opportunityCount: number;
  opportunities: string[];
  currentSituation: string;
}

export interface HeroineOpeningRelation {
  favor: number | null;
  relation: string;
  realmLabel: string;
}

export interface GreetingOpeningEntry {
  index: number;
  kind: OpeningKind;
  openingLabel: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  preview: string;
  narrative: string;
  rawContent: string;
  searchText: string;
  heroineName: string | null;
  secondaryHeroines: string[];
  quote: string;
  quoteSpeaker: string;
  protagonist: ProtagonistPresetSummary | null;
  heroineInitial: HeroineOpeningRelation | null;
}

export interface DualSoulPortraits {
  虞汐: { front: string[]; back: string[] };
  虞颜: { front: string[]; back: string[] };
}

export interface HeroineProfile {
  name: string;
  epithet: string;
  tagline: string;
  tags: string[];
  realm: string;
  realmColor: string;
  spiritRoot: string;
  physique: string;
  affiliation: string;
  weapon: string;
  ageDesc: string;
  appearanceNote: string;
  temperamentNote: string;
  frontImages: string[];
  backImages: string[];
  dualSoulPortraits?: DualSoulPortraits;
  defaultQuote: string;
  openings: GreetingOpeningEntry[];
}

export interface GreetingCatalog {
  characterName: string;
  worldbookName: string;
  guideNote: string;
  guideOpening: GreetingOpeningEntry | null;
  customOpenings: GreetingOpeningEntry[];
  openings: GreetingOpeningEntry[];
  selectableOpenings: GreetingOpeningEntry[];
  heroines: HeroineProfile[];
}

interface StaticHeroineFallback {
  epithet: string;
  tagline: string;
  tags: string[];
  realm: string;
  spiritRoot: string;
  physique: string;
  affiliation: string;
  weapon: string;
  defaultQuote: string;
}

const HEROINE_ORDER = [
  '白清弦',
  '虞汐颜',
  '许听雨',
  '南宫云裳',
  '晚棠',
  '梦杳泠',
  '阮忘忧',
  '朔璃鸢',
  '朔望舒',
  '安迟迟',
  '羽岚',
  '沈倩宁',
  '婵织烟',
  '君凤仪',
] as const;

const STATIC_HEROINE_FALLBACKS: Record<string, StaticHeroineFallback> = {
  白清弦: {
    epithet: '清弦剑仙 · 忘机剑尊',
    tagline: '清冷师尊，剑道通神，外冷内炽，护短克制，师徒禁忌。',
    tags: ['清冷师尊', '剑道通神', '先天剑骨', '护短严师'],
    realm: '渡劫中期',
    spiritRoot: '天金灵根',
    physique: '先天剑骨',
    affiliation: '神州朔北 · 忘机剑庐抱雪峰',
    weapon: '天下神兵【戮天剑】',
    defaultQuote: '心若冰清，天塌不惊。既入抱雪峰门墙，为师自会为你护持长生道途。',
  },
  虞汐颜: {
    epithet: '阴阳双鱼佩 · 一体双魂',
    tagline: '双鱼佩化灵，一体双魂；汐温软治愈，颜幽冷腹黑，皆唯你是从。',
    tags: ['一体双魂', '贴身器灵', '温软治愈', '幽冷护主'],
    realm: '金丹大圆满',
    spiritRoot: '水之变异 · 阴阳灵根',
    physique: '阴阳双鱼体',
    affiliation: '贴身佩玉 · 随身相伴',
    weapon: '阴阳双鱼佩（本体）',
    defaultQuote: '仙途漫漫，阴阳相依，往后无论顺逆风雷，我们姐妹都会陪在你身边。',
  },
  许听雨: {
    epithet: '归墟听潮 · 万水之宗',
    tagline: '归墟神女，高位温柔，守望万载，近情时羞怯笨拙。',
    tags: ['归墟神女', '高位温柔', '万水之宗', '初识烟火'],
    realm: '渡劫大圆满',
    spiritRoot: '先天太素水本源',
    physique: '归墟甘渊神体',
    affiliation: '北冥归墟 · 甘渊骊宫',
    weapon: '先天灵宝【沧海遗珠】',
    defaultQuote: '沧海万载不过听潮起落，唯独人间灯火与你，教我驻足难忘。',
  },
  南宫云裳: {
    epithet: '栖霞仙子 · 悬壶神医',
    tagline: '神凰公主，外幼内长，温柔絮叨，极会照料与护短。',
    tags: ['神凰公主', '外幼内长', '悬壶济世', '温柔护短'],
    realm: '元婴大圆满',
    spiritRoot: '火属天灵根',
    physique: '先天神凰道体',
    affiliation: '大夏皇室 · 栖霞游医',
    weapon: '栖梧簪 · 紫金药葫',
    defaultQuote: '年纪不大毛病不少，过来坐稳了，待本医仙先替你把脉驱寒。',
  },
  晚棠: {
    epithet: '黄泉摆渡人 · 净世幽莲',
    tagline: '黄泉幽莲，空灵悲悯，梦游摆渡，你是其破梦锚点。',
    tags: ['黄泉幽莲', '空灵梦游', '引魂摆渡', '破梦锚点'],
    realm: '金丹初期',
    spiritRoot: '先天幽冥灵根',
    physique: '大梦净世体',
    affiliation: '幽界黄泉 · 冥河渡口',
    weapon: '伴生古螺【引魂铃】',
    defaultQuote: '黄泉无岁月，唯闻引魂铃响；公子且贴近梦纱走慢些，莫忘了归途。',
  },
  梦杳泠: {
    epithet: '太古乘黄 · 末代遗孤',
    tagline: '瑞兽少女，末代乘黄，懵懂纯稚，把你当唯一族群。',
    tags: ['瑞兽少女', '末代乘黄', '懵懂纯稚', '视若唯一'],
    realm: '炼虚后期',
    spiritRoot: '瑞兽异根 · 乘黄本源',
    physique: '乘黄圣体',
    affiliation: '太古白民之国遗孤',
    weapon: '额心源纹 · 阿娘铜铃',
    defaultQuote: '源血暖暖的，不是坏人……泠泠分你白石子，借草席边角睡一小会儿好不好？',
  },
  阮忘忧: {
    epithet: '因果仙王 · 百世寻君',
    tagline: '因果仙王，百世寻你，清冷顺从，暗中护道挡劫。',
    tags: ['因果仙王', '百世寻君', '清冷顺从', '暗中护道'],
    realm: '仙王极境（敛息凡尘）',
    spiritRoot: '因果大道本源',
    physique: '万法不侵仙躯',
    affiliation: '超然仙界 · 随君驻世',
    weapon: '言出法随 · 因果之锚',
    defaultQuote: '纵历百世烟雨，因果尽头也唯你一人；公子尽管前行，风雷自有忘忧相护。',
  },
  朔璃鸢: {
    epithet: '穿云飞鸢 · 琼轮千金',
    tagline: '落跑千金，底层散修，直率天真，活在当下，与你共同成长、生死相托。',
    tags: ['落跑千金', '直率鲜活', '桂魄玲珑', '并肩同游'],
    realm: '练气大圆满',
    spiritRoot: '异变风灵根',
    physique: '桂魄玲珑体',
    affiliation: '西庚散修（琼轮垂曜宫千金）',
    weapon: '《碎星落月弓》',
    defaultQuote: '几枚铜板换半只叫花鸡，再换一段同闯天涯的交情，这买卖你不亏吧！',
  },
  朔望舒: {
    epithet: '琼月女帝 · 琼轮宫主',
    tagline: '琼月女帝，琼轮宫主，琼月双相，盛姿雍容，洞彻虚妄，两相舒卷自成天地。',
    tags: ['琼月女帝', '大乘绝巅', '雍容莫测', '正魔知音'],
    realm: '大乘大圆满',
    spiritRoot: '先天太阴纯阴本源',
    physique: '琼月双相天体',
    affiliation: '西庚金域 · 琼轮垂曜宫',
    weapon: '本命灵宝【琼轮月冕】',
    defaultQuote: '两千载寒月独悬，难得今夜秋水无尘，且与本座同饮此杯人间酒。',
  },
  安迟迟: {
    epithet: '朝露仙子 · 掌籍师姐',
    tagline: '朝露仙子，浮云挽风弓，九天罡风，外清内温，善解人意羞怯迁就。',
    tags: ['掌籍师姐', '外清内温', '九天罡风', '善解人意'],
    realm: '元婴大圆满',
    spiritRoot: '九天罡风天灵根',
    physique: '天生风骨玉髓',
    affiliation: '东苍 · 浮云朝露阁朝露峰',
    weapon: '浮云挽风弓',
    defaultQuote: '师尊云游未归，朝露峰风急，修行若有滞涩之处，随时来晴岚竹阁寻师姐便是。',
  },
  羽岚: {
    epithet: '天渊圣羽 · 云栖圣女',
    tagline: '天渊圣羽，高岭强族，灵渊逆转，五域巡游，褪羽之约候君风。',
    tags: ['青冥天羽', '青羽云雀', '端庄温润', '衣下红绳'],
    realm: '金丹初期',
    spiritRoot: '虚空异属 · 虚灵根',
    physique: '天渊青羽云雀血脉',
    affiliation: '西庚雪岭 · 青冥天羽氏',
    weapon: '瞳中空间道纹 · 本命青羽',
    defaultQuote: '雪岭风寒，多谢公子烹茶相邀；天渊潮信将起，今夜且容羽岚伴席勘图。',
  },
  沈倩宁: {
    epithet: '赤血狂刃 · 赤霄魔姬',
    tagline: '赤霄阁魔女，天生赤雷真血神体，持万钧朱刃，快意纵性，甘为君刃。',
    tags: ['赤霄魔姬', '甜险莫测', '万钧重刃', '唯君止喧'],
    realm: '筑基大圆满（极境）',
    spiritRoot: '赤雷血灵根',
    physique: '赤雷真血神体',
    affiliation: '雷暴海 · 赤霄阁',
    weapon: '万钧本命【赤血重刃】',
    defaultQuote: '我这柄神血大剑平日谁碰都要炸雷，偏偏一挨近你便乖顺低鸣——你心口里到底藏了什么？',
  },
  婵织烟: {
    epithet: '浮玉殿主 · 暮烟设局',
    tagline: '琼轮垂曜宫浮玉殿主，映情道体，外严内媚，揽情机入剑芒之雅痞庄家。',
    tags: ['浮玉殿主', '外严内媚', '温言设套', '雅痞庄家'],
    realm: '炼虚中期',
    spiritRoot: '浮玉冰灵根',
    physique: '映情道体',
    affiliation: '听月水榭（琼轮垂曜宫第七殿）',
    weapon: '本命法剑【秋水断】',
    defaultQuote: '外头正主送上门，案上宫主恰查账，公子且说说，今夜这局咱们该怎么唱？',
  },
  君凤仪: {
    epithet: '未央帝姬 · 霜台掌司',
    tagline: '白榆王朝未央帝姬，领内霜台制衡皇相，无灵根凡躯修钧衡审骨至内景圆满，理政乾断宽厚，私交行宽口矜。',
    tags: ['未央帝姬', '内霜台主', '审骨武骨', '行宽口矜'],
    realm: '凡武·内景真罡圆满',
    spiritRoot: '无先天灵根（血肉凡躯）',
    physique: '清隽上乘武骨',
    affiliation: '白榆王朝 · 西府内霜台',
    weapon: '千锻古剑【雲榆】· 白玉铁脊折扇',
    defaultQuote: '莽夫斗力，行家审骨。折扇之距便是规矩，先把案角那盅热汤饮尽，再把心神放回卷宗正事上。',
  },
};

interface IndexSummaryItem {
  openingLabel: string;
  heroineName: string;
  subtitle: string;
  summary: string;
}

function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function stripUserMacro(text: string): string {
  return text.replace(/\{\{user\}\}|<user>/gi, '你');
}

function sanitizeLegacyHeroineText(heroineName: string | null, text: string): string {
  if (heroineName !== '白清弦' || !text) return text;
  return text
    .replace(/琴剑双绝|琴剑双修/g, '剑道通神')
    .replace(/以琴音剑意/g, '以天金剑气')
    .replace(/清弦琴剑/g, '戮天剑');
}

function compactTraitLabel(text: string, maxLen = 12): string {
  const stripped = text.replace(/\s*[（(][^）)]*[）)]/g, '').trim() || text.trim();
  return stripped.length > maxLen ? stripped.slice(0, maxLen) + '…' : stripped;
}

function levelToRealmText(level: number | null | undefined): string {
  if (typeof level !== 'number' || !Number.isFinite(level)) return '';
  if (level <= 0) return '凡人';
  const clamped = Math.max(1, Math.min(48, Math.floor(level)));
  const major = REALM_NAMES[Math.floor((clamped - 1) / 4)] ?? '未知';
  const minor = REALM_STAGES[(clamped - 1) % 4] ?? '';
  return major + minor;
}

function inferColorFromRealmText(realmText: string): string {
  for (let i = 0; i < REALM_NAMES.length; i += 1) {
    if (realmText.includes(REALM_NAMES[i])) {
      return getRealmColor(i * 4 + 1);
    }
  }
  return '#d9b56d';
}

function canonicalizeHeroineName(rawName: string): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) return null;
  if (trimmed in COMPANION_CANONICAL_NAMES) return COMPANION_CANONICAL_NAMES[trimmed];
  if (trimmed in STATIC_HEROINE_FALLBACKS || trimmed in CHARACTER_IMAGE_POOLS) return trimmed;
  for (const name of HEROINE_ORDER) {
    if (trimmed.includes(name)) return name;
    const aliases = COMPANION_ALIASES_BY_CANONICAL[name] ?? [];
    if (aliases.some(alias => trimmed.includes(alias))) return name;
  }
  return null;
}

function isRegularPool(pool: unknown): pool is CharacterImagePool {
  if (!pool || typeof pool !== 'object') return false;
  const candidate = pool as Partial<CharacterImagePool>;
  return Array.isArray(candidate.front) && Array.isArray(candidate.back);
}

function resolveHeroineImages(name: string, customPortraits: Record<string, { front?: string; back?: string }>): {
  frontImages: string[];
  backImages: string[];
  dualSoulPortraits?: DualSoulPortraits;
} {
  const custom = customPortraits[name];
  if (custom && (custom.front || custom.back)) {
    const front = custom.front ? [custom.front] : custom.back ? [custom.back] : [];
    const back = custom.back ? [custom.back] : front;
    if (front.length > 0) return { frontImages: front, backImages: back };
  }

  const pool = CHARACTER_IMAGE_POOLS[name];
  if (!pool) return { frontImages: [], backImages: [] };
  if (isRegularPool(pool)) {
    return {
      frontImages: [...pool.front],
      backImages: pool.back.length > 0 ? [...pool.back] : [...pool.front],
    };
  }

  const dual = pool as DualSoulImagePool;
  const yuxiFront = [...(dual.虞汐_front ?? [])];
  const yuxiBack = [...(dual.虞汐_back ?? [])];
  const yuyanFront = [...(dual.虞颜_front ?? [])];
  const yuyanBack = [...(dual.虞颜_back ?? [])];
  return {
    frontImages: [...yuxiFront, ...yuyanFront],
    backImages: [...yuyanBack, ...yuxiBack],
    dualSoulPortraits: {
      虞汐: { front: yuxiFront, back: yuxiBack.length > 0 ? yuxiBack : yuxiFront },
      虞颜: { front: yuyanFront, back: yuyanBack.length > 0 ? yuyanBack : yuyanFront },
    },
  };
}

function parseIndexGuideContent(rawText: string): { guideNote: string; summaries: IndexSummaryItem[] } {
  const cleaned = parseMessageContent(rawText).narrative;
  const lines = cleaned
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  const guideNotes: string[] = [];
  const summaries: IndexSummaryItem[] = [];
  let pendingHeader: { openingLabel: string; heroineName: string; subtitle: string } | null = null;

  for (const line of lines) {
    const plain = line.replace(/^\*+|\*+$/g, '').trim();
    if (!plain || plain === '索引页') continue;
    if (plain.startsWith('游玩须知') || plain.includes('请点击下方开场白索引')) {
      guideNotes.push(plain);
      continue;
    }

    const headerMatch = plain.match(/^(开局[一二三四五六七八九十百零\d]+)\s*[-·—]\s*([^:：]+?)\s*[:：]\s*(.+)$/u);
    if (headerMatch) {
      const rawHeroine = headerMatch[2].trim();
      pendingHeader = {
        openingLabel: headerMatch[1].trim(),
        heroineName: canonicalizeHeroineName(rawHeroine) ?? rawHeroine,
        subtitle: headerMatch[3].trim(),
      };
      continue;
    }

    if (pendingHeader) {
      const rawSummary = plain.replace(/^[“"「『]+|[”"」』]+$/g, '').trim();
      const summary = sanitizeLegacyHeroineText(pendingHeader.heroineName, stripUserMacro(rawSummary));
      summaries.push({
        ...pendingHeader,
        summary,
      });
      pendingHeader = null;
    }
  }

  return {
    guideNote: guideNotes.join(' · '),
    summaries,
  };
}

function parseVisualCardFromRaw(rawContent: string): { speaker: string; quote: string } {
  const regex = /<\s*visual_cards\b[^>]*>([\s\S]*?)<\s*\/\s*visual_cards\s*>/gi;
  let lastPayload = '';
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawContent)) !== null) {
    lastPayload = match[1] ?? '';
  }
  if (!lastPayload.trim()) return { speaker: '', quote: '' };

  try {
    const parsed = JSON.parse(lastPayload.trim()) as unknown;
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const first = list.find(item => item && typeof item === 'object') as Record<string, unknown> | undefined;
    if (first) {
      return {
        speaker: String(first.name ?? '').trim(),
        quote: stripUserMacro(String(first.back_text ?? '').trim()),
      };
    }
  } catch {
    const quoteMatch = lastPayload.match(/"back_text"\s*:\s*"([^"]+)"/);
    const nameMatch = lastPayload.match(/"name"\s*:\s*"([^"]+)"/);
    return {
      speaker: nameMatch?.[1]?.trim() ?? '',
      quote: stripUserMacro(quoteMatch?.[1]?.trim() ?? ''),
    };
  }

  return { speaker: '', quote: '' };
}

function parseInitVarFromRaw(rawContent: string, heroineName: string | null): {
  protagonist: ProtagonistPresetSummary | null;
  heroineInitial: HeroineOpeningRelation | null;
  mentionedHeroines: string[];
} {
  const initMatch = rawContent.match(/<initvar>([\s\S]*?)<\/initvar>/i);
  if (!initMatch?.[1]) {
    return { protagonist: null, heroineInitial: null, mentionedHeroines: [] };
  }

  try {
    const doc = YAML.parse(initMatch[1]) as Record<string, any> | null;
    if (!doc || typeof doc !== 'object') {
      return { protagonist: null, heroineInitial: null, mentionedHeroines: [] };
    }

    const self = (doc.本尊 ?? {}) as Record<string, any>;
    const track = (self.行踪 ?? {}) as Record<string, any>;
    const identity = (self.身份 ?? {}) as Record<string, any>;
    const clock = (doc.世界时钟 ?? {}) as Record<string, any>;
    const rawLevel = typeof self.等级 === 'number' ? self.等级 : Number(self.等级);
    const level = Number.isFinite(rawLevel) ? rawLevel : null;
    const realmLabel = String(self.境界描述 || '').trim() || levelToRealmText(level) || '待定';
    const spiritRoot = String(self.灵根 || '待定').trim();
    const physique = String(self.体质 || '待定').trim();
    const sect = String(identity.宗门 || '').trim();
    const origin = String(identity.出身 || '').trim();
    const location = String(track.当前区域 || '').trim();
    const technique = String(self.功法 || '').trim();
    const weapon = String(self.本命兵器 || '').trim();
    const era = String(clock.纪元 || '').replace('末法时代', '盛法时代').trim();
    const eraTime = [era, clock.年份 ? '第' + String(clock.年份) + '年' : '', String(clock.时辰 || '').trim()]
      .filter(Boolean)
      .join(' · ');

    const rawOpps = Array.isArray(doc['$可参与机遇']) ? doc['$可参与机遇'] : [];
    const opportunities = rawOpps
      .map((item: any) => stripUserMacro(String(item?.标题 || '').trim()))
      .filter(Boolean);
    const currentSituation = stripUserMacro(String(doc.当前处境 || '').trim());

    const companions = (doc.红颜 ?? {}) as Record<string, any>;
    const mentionedHeroines = Object.keys(companions)
      .map(key => canonicalizeHeroineName(key))
      .filter((name): name is string => Boolean(name));

    let heroineInitial: HeroineOpeningRelation | null = null;
    if (heroineName && companions[heroineName] && typeof companions[heroineName] === 'object') {
      const entry = companions[heroineName];
      const hLevel = typeof entry.等级 === 'number' ? entry.等级 : Number(entry.等级);
      const favor = typeof entry.好感度 === 'number' ? entry.好感度 : Number(entry.好感度);
      heroineInitial = {
        favor: Number.isFinite(favor) ? favor : null,
        relation: String(entry.关系 || '').trim(),
        realmLabel: String(entry.境界描述 || '').trim() || (Number.isFinite(hLevel) ? levelToRealmText(hLevel) : ''),
      };
    }

    return {
      protagonist: {
        level,
        realmLabel,
        realmColor: level !== null && level > 0 ? getRealmColor(level) : inferColorFromRealmText(realmLabel),
        spiritRoot,
        shortSpiritRoot: compactTraitLabel(spiritRoot, 12),
        rootColor: getRootColor(spiritRoot),
        physique,
        shortPhysique: compactTraitLabel(physique, 12),
        sect,
        shortSect: compactTraitLabel(sect, 12),
        origin,
        location,
        eraTime,
        technique,
        weapon,
        opportunityCount: opportunities.length,
        opportunities,
        currentSituation,
      },
      heroineInitial,
      mentionedHeroines,
    };
  } catch {
    // 若手写 initvar 存在局部缩进瑕疵，使用行级正则兜底提取本尊核心初始设定
    const raw = initMatch[1];
    const selfBlock = raw.split(/\n(?:红颜角色库|红颜|NPC图鉴|任务列表)\s*:/)[0] ?? raw;
    const pickField = (key: string): string => {
      const m = selfBlock.match(new RegExp('^\\s*' + key + '\\s*:\\s*["' + "'" + ']?([^"' + "'" + '\r\n#]+)["' + "'" + ']?', 'm'));
      return stripUserMacro(m?.[1]?.trim() ?? '');
    };
    const lvRaw = Number(pickField('等级'));
    const level = Number.isFinite(lvRaw) && pickField('等级') !== '' ? lvRaw : null;
    const realmLabel = pickField('境界描述') || levelToRealmText(level) || '待定';
    const spiritRoot = pickField('灵根') || '待定';
    const physique = pickField('体质') || '待定';
    const sect = pickField('宗门');
    const origin = pickField('出身');
    const location = pickField('当前区域');
    const currentSituation = (() => {
      const m = raw.match(/^\s*当前处境\s*:\s*["'`]?([^"'`\r\n]+)["'`]?/m);
      return stripUserMacro(m?.[1]?.trim() ?? '');
    })();
    return {
      protagonist: {
        level,
        realmLabel,
        realmColor: level !== null && level > 0 ? getRealmColor(level) : inferColorFromRealmText(realmLabel),
        spiritRoot,
        shortSpiritRoot: compactTraitLabel(spiritRoot, 12),
        rootColor: getRootColor(spiritRoot),
        physique,
        shortPhysique: compactTraitLabel(physique, 12),
        sect,
        shortSect: compactTraitLabel(sect, 12),
        origin,
        location,
        eraTime: '',
        technique: pickField('功法'),
        weapon: pickField('本命兵器'),
        opportunityCount: 0,
        opportunities: [],
        currentSituation,
      },
      heroineInitial: null,
      mentionedHeroines: [],
    };
  }
}

function computeTextOverlapScore(summaryText: string, bodyText: string): number {
  const cleanSummary = summaryText.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
  const cleanBody = bodyText.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
  if (!cleanSummary || !cleanBody) return 0;

  let hits = 0;
  const seen = new Set<string>();
  for (let i = 0; i <= cleanSummary.length - 2; i += 1) {
    const token = cleanSummary.slice(i, i + 2);
    if (seen.has(token)) continue;
    seen.add(token);
    if (cleanBody.includes(token)) hits += 1;
  }
  return hits;
}

function attachGuideSummaries(openings: GreetingOpeningEntry[], summaries: IndexSummaryItem[]): void {
  const usedSummaryIndices = new Set<number>();
  const byHeroine = new Map<string, GreetingOpeningEntry[]>();

  for (const opening of openings) {
    if (opening.kind !== 'heroine' || !opening.heroineName) continue;
    const group = byHeroine.get(opening.heroineName) ?? [];
    group.push(opening);
    byHeroine.set(opening.heroineName, group);
  }

  for (const [heroineName, heroineOpenings] of byHeroine.entries()) {
    const candidateIndices = summaries
      .map((item, idx) => ({ item, idx }))
      .filter(({ item, idx }) => !usedSummaryIndices.has(idx) && item.heroineName === heroineName);

    if (candidateIndices.length === 0) continue;
    if (heroineOpenings.length === 1 && candidateIndices.length === 1) {
      const matched = candidateIndices[0];
      usedSummaryIndices.add(matched.idx);
      heroineOpenings[0].subtitle = matched.item.subtitle;
      heroineOpenings[0].summary = matched.item.summary;
      continue;
    }

    const pairs: Array<{ opening: GreetingOpeningEntry; summaryIdx: number; item: IndexSummaryItem; score: number }> = [];
    for (const opening of heroineOpenings) {
      const bodyRef = opening.narrative + ' ' + (opening.protagonist?.currentSituation ?? '') + ' ' + (opening.protagonist?.location ?? '');
      for (const { item, idx } of candidateIndices) {
        const overlap = computeTextOverlapScore(item.subtitle + item.summary, bodyRef);
        const labelBonus = opening.openingLabel && opening.openingLabel === item.openingLabel ? 3 : 0;
        pairs.push({ opening, summaryIdx: idx, item, score: overlap * 2 + labelBonus });
      }
    }
    pairs.sort((a, b) => b.score - a.score);
    const assignedOpenings = new Set<number>();
    for (const pair of pairs) {
      if (assignedOpenings.has(pair.opening.index) || usedSummaryIndices.has(pair.summaryIdx)) continue;
      assignedOpenings.add(pair.opening.index);
      usedSummaryIndices.add(pair.summaryIdx);
      pair.opening.subtitle = pair.item.subtitle;
      pair.opening.summary = pair.item.summary;
    }
  }
}

interface ParsedWorldbookLore {
  tagline?: string;
  epithet?: string;
  realm?: string;
  spiritRoot?: string;
  physique?: string;
  affiliation?: string;
  weapon?: string;
  ageDesc?: string;
  appearanceNote?: string;
  temperamentNote?: string;
}

function cleanLoreValue(raw: string): string {
  return stripUserMacro(raw)
    .replace(/^[：:\s]+/, '')
    .replace(/（[^）]{18,}）/g, '')
    .replace(/\([^)]{18,}\)/g, '')
    .trim();
}

function extractSectionSnippet(content: string, sectionPattern: RegExp, maxLen = 110): string {
  const lines = content.split(/\r?\n/);
  let inSection = false;
  const collected: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;
    if (/^【.+?】/.test(line)) {
      if (inSection) break;
      if (sectionPattern.test(line)) {
        inSection = true;
      }
      continue;
    }
    if (!inSection) continue;
    const cleaned = stripUserMacro(line.replace(/^[-*•]\s*/, '').replace(/^[^：:]{1,10}[：:]\s*/, '')).trim();
    if (cleaned.length < 4 || cleaned.startsWith('⚠️')) continue;
    collected.push(cleaned);
    if (collected.join(' ').length >= maxLen) break;
  }

  const merged = collected.join(' ');
  return merged.length > maxLen ? merged.slice(0, maxLen).replace(/[，、；,.\s]+$/, '') + '……' : merged;
}

function parseRoleWorldbookEntry(content: string): ParsedWorldbookLore {
  const lore: ParsedWorldbookLore = {};
  const segments = content
    .split(/\r?\n/)
    .flatMap(line => line.split('｜'))
    .map(part => part.trim())
    .filter(Boolean);

  for (const seg of segments) {
    const match = seg.match(/^([^：:\s]{2,6})[：:]\s*(.+)$/);
    if (!match) continue;
    const key = match[1].trim();
    const value = cleanLoreValue(match[2]);
    if (!value) continue;

    if (!lore.epithet && /^(?:尊号|道号|小字与仙号|化名|小字|身份)$/.test(key)) {
      lore.epithet = value.split(/[（(；;。]/)[0].trim();
    } else if (!lore.realm && /^(?:修为|境界)$/.test(key)) {
      lore.realm = value.split(/[（(｜]/)[0].trim();
    } else if (!lore.spiritRoot && /^(?:灵根|根基|血脉)$/.test(key)) {
      lore.spiritRoot = value.split(/[（(；;。]/)[0].trim();
    } else if (!lore.physique && /^(?:道体|体质)$/.test(key)) {
      lore.physique = value.split(/[（(；;。]/)[0].trim();
    } else if (!lore.affiliation && /^(?:宗属|所属|居地|归属|尊位)$/.test(key)) {
      lore.affiliation = value.split(/[（(；;。]/)[0].trim();
    } else if (!lore.weapon && /^(?:本命|本命法宝|兵器|法宝)$/.test(key)) {
      lore.weapon = value.split(/[（(｜；;。]/)[0].trim();
    } else if (!lore.ageDesc && /^(?:寿数|年岁|寿元)$/.test(key)) {
      lore.ageDesc = value;
    }
  }

  lore.appearanceNote = extractSectionSnippet(content, /仙姿|芳姿|仪容|容色/, 108);
  lore.temperamentNote = extractSectionSnippet(content, /性情|性格|风骨/, 108);
  return lore;
}

async function loadWorldbookHeroineLore(): Promise<{ worldbookName: string; loreByHeroine: Map<string, ParsedWorldbookLore> }> {
  const loreByHeroine = new Map<string, ParsedWorldbookLore>();
  let primaryName = '';
  try {
    const wbNames = getCharWorldbookNames('current');
    primaryName = wbNames?.primary ?? '';
    const candidates = [wbNames?.primary, ...(wbNames?.additional ?? [])].filter((item): item is string => Boolean(item));
    if (candidates.length === 0) return { worldbookName: '', loreByHeroine };

    const entries = await getWorldbook(candidates[0]);
    for (const entry of entries) {
      const entryName = String(entry.name || '').trim();
      const content = String(entry.content || '');
      if (!content) continue;

      if (entryName.includes('红颜索引') || entryName.includes('红颜简介')) {
        for (const line of content.split(/\r?\n/)) {
          const m = line.trim().match(/^([^:：#\s]{2,6})\s*[:：]\s*(.+)$/);
          if (!m) continue;
          const canonical = canonicalizeHeroineName(m[1]);
          if (!canonical) continue;
          const prev = loreByHeroine.get(canonical) ?? {};
          prev.tagline = sanitizeLegacyHeroineText(canonical, stripUserMacro(m[2].trim()));
          loreByHeroine.set(canonical, prev);
        }
        continue;
      }

      const roleMatch = entryName.match(/^\[角色\]\s*(.+)$/);
      if (roleMatch && !/(?:陌生期|好感期|好奇期|亲近期|心动期|依赖期|确认期|深爱期)$/.test(entryName)) {
        const canonical = canonicalizeHeroineName(roleMatch[1]);
        if (!canonical) continue;
        const parsed = parseRoleWorldbookEntry(content);
        const prev = loreByHeroine.get(canonical) ?? {};
        loreByHeroine.set(canonical, { ...parsed, ...prev, tagline: prev.tagline ?? parsed.tagline });
      }
    }
  } catch (error) {
    console.warn('[开场白索引] 读取世界书红颜档案失败，将使用静态兜底资料', error);
  }

  return { worldbookName: primaryName, loreByHeroine };
}

function readCustomPortraitOverrides(): Record<string, { front?: string; back?: string }> {
  try {
    const vars = getVariables({ type: 'message', message_id: 0 });
    const customLib = _.get(vars, 'stat_data.红颜角色库', null) as Record<string, any> | null;
    if (!customLib || typeof customLib !== 'object') return {};
    const out: Record<string, { front?: string; back?: string }> = {};
    for (const [name, item] of Object.entries(customLib)) {
      const front = String(item?.自定义立绘?.front ?? '').trim();
      const back = String(item?.自定义立绘?.back ?? '').trim();
      if (front || back) out[name] = { front, back };
    }
    return out;
  } catch {
    return {};
  }
}

function extractNarrativePreview(narrative: string, firstLine: string | undefined): string {
  const body = firstLine && /^(?:【|\[|\*\*\*)/.test(firstLine) ? narrative.replace(firstLine, '') : narrative;
  return stripUserMacro(normalizeSpace(body))
    .replace(/\*\*/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .slice(0, 200);
}

let cachedKey = '';
let cachedCatalog: GreetingCatalog | null = null;

export async function loadGreetingCatalog(forceRefresh = false): Promise<GreetingCatalog> {
  const charData = getCharData('current');
  const characterName = String(charData?.name ?? '当前角色');
  const v2 = charData?.data as Partial<SillyTavern.v2CharData> | undefined;
  const alternates = Array.isArray(v2?.alternate_greetings) ? v2.alternate_greetings.map(item => String(item ?? '')) : [];
  const wbPrimary = (() => {
    try {
      return getCharWorldbookNames('current')?.primary ?? '';
    } catch {
      return '';
    }
  })();

  const signature = characterName + '::' + wbPrimary + '::' + String(alternates.length) + '::' + alternates.map(s => s.length).join(',');
  if (!forceRefresh && cachedCatalog && cachedKey === signature) {
    return cachedCatalog;
  }

  const { worldbookName, loreByHeroine } = await loadWorldbookHeroineLore();
  const customPortraits = readCustomPortraitOverrides();

  let guideNote = '';
  let guideSummaries: IndexSummaryItem[] = [];
  if (alternates[0] && /^\s*\*{2,}\s*索引页/.test(alternates[0])) {
    const parsedGuide = parseIndexGuideContent(alternates[0]);
    guideNote = parsedGuide.guideNote;
    guideSummaries = parsedGuide.summaries;
  }

  const openings: GreetingOpeningEntry[] = alternates.map((rawContent, offset) => {
    const index = offset + 1;
    const parsedMessage = parseMessageContent(rawContent);
    const narrative = stripUserMacro(parsedMessage.narrative.trim());
    const firstLine = rawContent
      .split(/\r?\n/)
      .map(line => line.trim())
      .find(Boolean);

    const isGuide = offset === 0 && Boolean(firstLine && /索引页/.test(firstLine));
    const bracketMatch = firstLine?.match(/^(?:\[(.+?)\]|【(.+?)】)/);
    const rawTitle = (bracketMatch?.[1] ?? bracketMatch?.[2] ?? normalizeSpace(firstLine ?? '').replace(/^\*+|\*+$/g, '').slice(0, 28)) || ('开场白 #' + String(index));

    const labelMatch = rawTitle.match(/^(开局[一二三四五六七八九十百零\d]+)\s*[-·—]\s*(.+)$/u);
    const openingLabel = isGuide ? '索引页' : labelMatch?.[1]?.trim() || ('序章 ' + String(index));
    const titleSuffix = labelMatch?.[2]?.trim() ?? '';

    const isCustom = !isGuide && (/自定义/.test(rawTitle) || /自定义/.test(titleSuffix));
    const cardQuote = parseVisualCardFromRaw(rawContent);
    const inferredHeroine =
      isGuide || isCustom
        ? null
        : canonicalizeHeroineName(titleSuffix) ?? canonicalizeHeroineName(cardQuote.speaker) ?? canonicalizeHeroineName(rawTitle);

    const kind: OpeningKind = isGuide ? 'guide' : isCustom ? 'custom' : 'heroine';
    const initInfo = parseInitVarFromRaw(rawContent, inferredHeroine);
    const secondaryHeroines = initInfo.mentionedHeroines.filter(name => name !== inferredHeroine);
    const preview = extractNarrativePreview(narrative, firstLine);
    const cleanBodyNarrative = firstLine && /^(?:【|\[|\*\*\*)/.test(firstLine)
      ? narrative.replace(stripUserMacro(firstLine), '').trim()
      : narrative;

    const defaultSummary = isGuide
      ? '角色卡内置导览页，汇总全部开局序章脉络与游玩文风提示。'
      : isCustom
        ? '自由设定本尊出身、境界、灵根与开场境遇，在「局设 → 开局预设」中随时定制专属仙途起点。'
        : initInfo.protagonist?.currentSituation || preview;

    const shortTitle = isGuide
      ? '开局导览索引页'
      : isCustom
        ? openingLabel + ' · 自由定制'
        : inferredHeroine
          ? openingLabel + ' · ' + inferredHeroine
          : rawTitle;

    return {
      index,
      kind,
      openingLabel,
      title: rawTitle,
      shortTitle,
      subtitle: isCustom ? '自定命格 · 万象由心' : isGuide ? '序章总目 · 游玩须知' : '',
      summary: defaultSummary,
      preview,
      narrative: cleanBodyNarrative,
      rawContent,
      searchText: [rawTitle, inferredHeroine ?? '', preview, initInfo.protagonist?.location ?? '', initInfo.protagonist?.sect ?? ''].join(' '),
      heroineName: inferredHeroine,
      secondaryHeroines,
      quote: cardQuote.quote,
      quoteSpeaker: cardQuote.speaker || (inferredHeroine ?? ''),
      protagonist: initInfo.protagonist,
      heroineInitial: initInfo.heroineInitial,
    };
  });

  attachGuideSummaries(openings, guideSummaries);
  for (const item of openings) {
    if (item.subtitle || item.summary) {
      item.searchText = [item.title, item.shortTitle, item.subtitle, item.summary, item.heroineName ?? '', item.protagonist?.location ?? '', item.protagonist?.sect ?? '', item.narrative.slice(0, 600)].join(' ');
    }
  }

  const discoveredNames = new Set<string>(HEROINE_ORDER);
  for (const key of Object.keys(CHARACTER_IMAGE_POOLS)) discoveredNames.add(key);
  for (const key of loreByHeroine.keys()) discoveredNames.add(key);
  for (const opening of openings) {
    if (opening.heroineName) discoveredNames.add(opening.heroineName);
  }

  const heroines: HeroineProfile[] = [...discoveredNames].map(name => {
    const fallback = STATIC_HEROINE_FALLBACKS[name];
    const lore = loreByHeroine.get(name);
    const heroineOpenings = openings.filter(item => item.kind === 'heroine' && item.heroineName === name);
    const images = resolveHeroineImages(name, customPortraits);
    const realm = lore?.realm || fallback?.realm || heroineOpenings[0]?.heroineInitial?.realmLabel || '境界未明';
    const tagline = lore?.tagline || fallback?.tagline || '红尘仙途之中静候相逢的佳人。';
    const derivedTags = fallback?.tags ?? tagline
      .split(/[，,；;。]/)
      .map(s => s.trim())
      .filter(s => s.length >= 2 && s.length <= 6)
      .slice(0, 4);

    return {
      name,
      epithet: lore?.epithet || fallback?.epithet || '红尘佳人',
      tagline,
      tags: derivedTags,
      realm,
      realmColor: inferColorFromRealmText(realm),
      spiritRoot: lore?.spiritRoot || fallback?.spiritRoot || '待探知',
      physique: lore?.physique || fallback?.physique || '待探知',
      affiliation: lore?.affiliation || fallback?.affiliation || '五域山海',
      weapon: lore?.weapon || fallback?.weapon || '随身法器',
      ageDesc: lore?.ageDesc || '',
      appearanceNote: lore?.appearanceNote || '',
      temperamentNote: lore?.temperamentNote || '',
      frontImages: images.frontImages,
      backImages: images.backImages,
      ...(images.dualSoulPortraits ? { dualSoulPortraits: images.dualSoulPortraits } : {}),
      defaultQuote: heroineOpenings.find(o => o.quote)?.quote || fallback?.defaultQuote || tagline,
      openings: heroineOpenings,
    };
  });

  // 将有专属开局的红颜排在前列，保持预设顺序稳定
  heroines.sort((a, b) => {
    const aHas = a.openings.length > 0 ? 1 : 0;
    const bHas = b.openings.length > 0 ? 1 : 0;
    if (aHas !== bHas) return bHas - aHas;
    const aOrder = HEROINE_ORDER.indexOf(a.name as (typeof HEROINE_ORDER)[number]);
    const bOrder = HEROINE_ORDER.indexOf(b.name as (typeof HEROINE_ORDER)[number]);
    if (aOrder >= 0 && bOrder >= 0) return aOrder - bOrder;
    if (aOrder >= 0) return -1;
    if (bOrder >= 0) return 1;
    return a.name.localeCompare(b.name, 'zh-Hans-CN');
  });

  const guideOpening = openings.find(item => item.kind === 'guide') ?? null;
  const customOpenings = openings.filter(item => item.kind === 'custom');
  const selectableOpenings = openings.filter(item => item.kind !== 'guide');

  cachedKey = signature;
  cachedCatalog = {
    characterName,
    worldbookName,
    guideNote,
    guideOpening,
    customOpenings,
    openings,
    selectableOpenings,
    heroines,
  };
  return cachedCatalog;
}
