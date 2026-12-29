import { isSpecificMapDomain, normalizeMapAnchor } from '../../灯火阑珊/map-system';
import {
  CURRENT_CULTIVATION_VERSION,
  CURRENT_SCHEMA_VERSION,
  DEFAULT_CHARACTER_LIB,
  Schema,
} from '../schema';
import {
  OPENING_BIRTHPLACES,
  OPENING_DAO_SCARS,
  OPENING_DAO_SEEDS,
  OPENING_HEROINE_CUTS,
  OPENING_HEROINE_LINKS,
  OPENING_IDENTITIES,
  OPENING_IMMORTAL_ROOTS,
  OPENING_KARMIC_RELICS,
  OPENING_MARTIAL_PATHS,
  OPENING_REALM_TIERS,
  OPENING_STORM_EYES,
  findBirthplaceById,
  findIdentityById,
} from './catalog-data';
import type {
  ComposedOpeningOutput,
  OpeningBirthplaceSpec,
  OpeningDraft,
  OpeningHeroineCutSpec,
  OpeningHeroineLinkSpec,
  OpeningIdentitySpec,
  OpeningKarmicRelicSpec,
  OpeningOpportunityDraft,
  OpeningStormEyeSpec,
  OpeningVisualCardSpec,
  SynthesizedOpeningResult,
} from './types';

const YAML_SAFE_KEY_RE = /^[\p{L}\p{N}_$·-]+$/u;
const YAML_RESERVED_KEYS = new Set(['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n']);

function formatYamlKey(key: string): string {
  if (key && !key.startsWith('-') && YAML_SAFE_KEY_RE.test(key) && !YAML_RESERVED_KEYS.has(key.toLowerCase())) {
    return key;
  }
  return JSON.stringify(key);
}

function serializeYamlValue(value: unknown, indent: number): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '0';
  if (typeof value === 'string') {
    if (value.includes('\n')) {
      const lines = value.replace(/\r\n?/gu, '\n').split('\n');
      const pad = ' '.repeat(indent + 2);
      return `|-\n${lines.map(line => `${pad}${line}`).join('\n')}`;
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const pad = ' '.repeat(indent);
    const allPrimitive = value.every(
      item => item === null || ['string', 'number', 'boolean'].includes(typeof item) && !String(item).includes('\n'),
    );
    if (allPrimitive && value.length <= 6) {
      return `[${value.map(item => serializeYamlValue(item, 0)).join(', ')}]`;
    }
    return value
      .map(item => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const entries = Object.entries(item as Record<string, unknown>).filter(([, v]) => v !== undefined);
          if (!entries.length) return `${pad}- {}`;
          return entries
            .map(([k, v], idx) => {
              const prefix = idx === 0 ? `${pad}- ` : `${pad}  `;
              const rendered = serializeYamlValue(v, indent + 4);
              const isBlock = (typeof v === 'object' && v !== null && !isInlineCollection(v)) || (typeof v === 'string' && v.includes('\n'));
              if (typeof v === 'string' && v.includes('\n')) return `${prefix}${formatYamlKey(k)}: ${rendered}`;
              return isBlock ? `${prefix}${formatYamlKey(k)}:\n${rendered}` : `${prefix}${formatYamlKey(k)}: ${rendered}`;
            })
            .join('\n');
        }
        return `${pad}- ${serializeYamlValue(item, indent + 2)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return '{}';
  const pad = ' '.repeat(indent);
  return entries
    .map(([k, v]) => {
      const rendered = serializeYamlValue(v, indent + 2);
      if (typeof v === 'string' && v.includes('\n')) {
        return `${pad}${formatYamlKey(k)}: ${rendered}`;
      }
      if (typeof v === 'object' && v !== null && !isInlineCollection(v)) {
        return `${pad}${formatYamlKey(k)}:\n${rendered}`;
      }
      return `${pad}${formatYamlKey(k)}: ${rendered}`;
    })
    .join('\n');
}

function isInlineCollection(value: unknown): boolean {
  if (Array.isArray(value)) {
    if (value.length === 0) return true;
    return (
      value.length <= 6 &&
      value.every(
        item => item === null || (['string', 'number', 'boolean'].includes(typeof item) && !String(item).includes('\n')),
      )
    );
  }
  return Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).length === 0;
}

export function serializeInitvarYaml(data: Record<string, unknown>): string {
  return serializeYamlValue(data, 0);
}

function resolveAnchorDomain(birthplace: OpeningBirthplaceSpec): string {
  if (isSpecificMapDomain(birthplace.domain)) return birthplace.domain;
  const fromDomain = normalizeMapAnchor(birthplace.domain);
  if (fromDomain) return fromDomain;
  const fromName = normalizeMapAnchor(birthplace.name);
  if (fromName) return fromName;
  if (birthplace.plane === 'sky') return '星陨废墟';
  if (birthplace.plane === 'subterranean') return '无尽炎渊';
  if (birthplace.plane === 'underworld') return '黄泉古迹';
  return '神州';
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/gu, (_, key: string) => vars[key] ?? '');
}

function parseLibraryAge(ageText?: string): number {
  const raw = String(ageText ?? '');
  const nums = raw.match(/\d+/gu);
  if (nums && nums.length > 0) return Math.max(14, Number(nums[nums.length - 1]));
  if (raw.includes('廿五')) return 25;
  if (raw.includes('万载')) return 10000;
  return 22;
}

function buildArchiveText(params: {
  draft: OpeningDraft;
  birthplace: OpeningBirthplaceSpec;
  identity: OpeningIdentitySpec;
  startRegion: string;
  pathSummary: string;
  seedsText: string;
  scarsText: string;
  relic: OpeningKarmicRelicSpec | null;
  stormEye: OpeningStormEyeSpec | null;
  heroine: OpeningHeroineLinkSpec | null;
  cut: OpeningHeroineCutSpec | null;
}): string {
  const lines = [
    `身世门庭：${params.identity.name}，隶属${params.identity.sectName}，落脚${params.startRegion}。${params.identity.archiveHook}`,
    `道途根骨：${params.pathSummary}`,
  ];
  if (params.seedsText) lines.push(`天赋道种：${params.seedsText}`);
  if (params.scarsText) lines.push(`宿命道伤：${params.scarsText}`);
  if (params.relic) lines.push(`随身因果：${params.relic.name}（${params.relic.rank}），${params.relic.secretHook}`);
  if (params.stormEye) lines.push(`眼前风眼：${params.stormEye.name}，${params.stormEye.summary}`);
  if (params.heroine && params.cut) {
    lines.push(`红颜初缘：与${params.heroine.name}结下${params.cut.label}之缘，现为${params.cut.relation}。`);
  }
  if (params.draft.wishNote.trim()) lines.push(`此行所愿：${params.draft.wishNote.trim()}`);
  return lines.join('\n');
}

function buildDefaultOpportunities(params: {
  startRegion: string;
  neighborNames: [string, string];
  stormEye: OpeningStormEyeSpec | null;
  heroine: OpeningHeroineLinkSpec | null;
  isImmortal: boolean;
  isPureMortal: boolean;
}): OpeningOpportunityDraft[] {
  const [n1, n2] = params.neighborNames;
  const first: OpeningOpportunityDraft = params.stormEye
    ? {
        标题: `探查${params.stormEye.name}`,
        行动: `顺着${params.startRegion}传来的异动线索，先赴${n1}查探${params.stormEye.name}的虚实。`,
        类型: '探索',
        叙事类型: '回应事件',
        事件性质: '回应已发生事件',
        关联事件ID: params.stormEye.eventId,
        提示: '风眼渐紧，宜留后手',
      }
    : {
        标题: `探访${n1}`,
        行动: `离开${params.startRegion}，前往相邻的${n1}打探近况与地利。`,
        类型: '探索',
        叙事类型: '当前行动',
        事件性质: '无事件',
        提示: '可摸清周边情势',
      };

  const second: OpeningOpportunityDraft = params.heroine
    ? {
        标题: `与${params.heroine.name}对话`,
        行动: `试探${params.heroine.name}此行真实意图，顺势厘清彼此间的筹码与去路。`,
        类型: '交涉',
        叙事类型: '当前行动',
        事件性质: '无事件',
        提示: '言语分寸关乎初印象',
      }
    : {
        标题: `结交${n2}消息`,
        行动: `前往${n2}寻访熟悉本地脉络的旧识或掌柜，换取眼下紧要风声。`,
        类型: '交涉',
        叙事类型: '当前行动',
        事件性质: '无事件',
      };

  const third: OpeningOpportunityDraft = params.isImmortal
    ? {
        标题: '调息稳固道基',
        行动: `在${params.startRegion}暂择静室运转功法吐纳调息，理顺体内真元与随身器物。`,
        类型: '修炼',
        叙事类型: '平淡延续',
        事件性质: '无事件',
      }
    : params.isPureMortal
      ? {
          标题: '整点行囊账册',
          行动: `趁此刻无人惊扰，在${params.startRegion}清点随身银钱文书与退路，先稳住脚跟。`,
          类型: '整备',
          叙事类型: '平淡延续',
          事件性质: '无事件',
        }
      : {
          标题: '调匀气血内劲',
          行动: `在${params.startRegion}静立行桩舒缓筋骨气血，顺手查验兵刃锋口与伤药。`,
          类型: '修炼',
          叙事类型: '平淡延续',
          事件性质: '无事件',
        };

  return [first, second, third];
}

export function synthesizeOpeningState(
  draft: OpeningDraft,
  overrideOutput?: Partial<Pick<ComposedOpeningOutput, 'situation' | 'opportunities' | 'visualCards'>>,
): SynthesizedOpeningResult {
  const birthplace = findBirthplaceById(draft.birthplaceId) ?? OPENING_BIRTHPLACES[0];
  const identity = findIdentityById(draft.identityId) ?? OPENING_IDENTITIES[0];
  const realmTier = OPENING_REALM_TIERS.find(item => item.id === draft.realmTierId) ?? OPENING_REALM_TIERS[0];
  const immortalRoot = OPENING_IMMORTAL_ROOTS.find(item => item.id === draft.immortalRootId) ?? OPENING_IMMORTAL_ROOTS[0];
  const martialPath = OPENING_MARTIAL_PATHS.find(item => item.id === draft.martialPathId) ?? OPENING_MARTIAL_PATHS[0];
  const seeds = OPENING_DAO_SEEDS.filter(item => draft.daoSeedIds.includes(item.id));
  const scars = OPENING_DAO_SCARS.filter(item => draft.daoScarIds.includes(item.id));
  const relic = draft.relicId ? (OPENING_KARMIC_RELICS.find(item => item.id === draft.relicId) ?? null) : null;
  const stormEye = draft.stormEyeId ? (OPENING_STORM_EYES.find(item => item.id === draft.stormEyeId) ?? null) : null;
  const heroine = draft.heroineName ? (OPENING_HEROINE_LINKS.find(item => item.name === draft.heroineName) ?? null) : null;
  const cut = OPENING_HEROINE_CUTS.find(item => item.id === draft.heroineCutId) ?? OPENING_HEROINE_CUTS[0];

  const startRegion = draft.customLocationName?.trim() || birthplace.sceneTitle || birthplace.name;
  const [n1, n2] = birthplace.neighbors;
  const anchorDomain = resolveAnchorDomain(birthplace);
  const clock = { ...draft.clock };
  const timeStamp = `${clock.纪元}${clock.年份}年${clock.月份}月${clock.日期}日·${clock.时辰}`;

  const isImmortal = draft.pathCategory === 'immortal';
  const isPureMortal = draft.pathCategory === 'pure_mortal';
  const effectiveLevel =
    draft.mode === 'sandbox'
      ? Math.max(0, Math.floor(realmTier.level))
      : isImmortal
        ? Math.max(1, Math.floor(realmTier.level))
        : 0;

  const spiritRoot =
    draft.customSpiritRoot?.trim() ||
    (isImmortal ? immortalRoot.spiritRoot : isPureMortal ? '无先天灵根（凡骨难驻天地灵气）' : martialPath.spiritRoot);
  const physique =
    draft.customPhysique?.trim() ||
    (isImmortal ? immortalRoot.physique : isPureMortal ? '凡俗之躯' : martialPath.physique);
  const technique =
    draft.customTechnique?.trim() || (isImmortal ? immortalRoot.technique : isPureMortal ? '无' : martialPath.technique);
  const weapon =
    draft.customWeapon?.trim() || (isImmortal ? immortalRoot.weapon : isPureMortal ? '无' : martialPath.weapon);

  const starterSkill = isImmortal ? immortalRoot.starterSkill : isPureMortal ? null : martialPath.starterSkill;
  const skillMap = starterSkill
    ? { [starterSkill.名称]: { ...starterSkill, 领悟时间: 0 } }
    : {};

  const stoneDelta = [...seeds, ...scars].reduce((sum, trait) => sum + Number(trait.stoneDelta ?? 0), 0);
  const stones = {
    下品灵石: Math.max(0, Number(identity.initialStones.下品灵石 ?? 0) + stoneDelta),
    中品灵石: Math.max(0, Number(identity.initialStones.中品灵石 ?? 0)),
    上品灵石: Math.max(0, Number(identity.initialStones.上品灵石 ?? 0)),
    极品灵石: Math.max(0, Number(identity.initialStones.极品灵石 ?? 0)),
  };

  const burden = { 真元: '充盈', 神识: '澄明', 肉身: '无恙' };
  for (const scar of scars) {
    if (scar.burdenPatch?.真元) burden.真元 = scar.burdenPatch.真元;
    if (scar.burdenPatch?.神识) burden.神识 = scar.burdenPatch.神识;
    if (scar.burdenPatch?.肉身) burden.肉身 = scar.burdenPatch.肉身;
  }

  const containers: Record<'法宝' | '背包' | '杂物袋', Record<string, unknown>> = { 法宝: {}, 背包: {}, 杂物袋: {} };
  if (relic) {
    containers[relic.container][relic.name] = {
      名称: relic.name,
      描述: `${relic.appearance}。${relic.anomaly}`,
      品阶: relic.rank,
      数量: 1,
    };
  }

  const templateVars = {
    user: draft.protagonistName.trim() || '{{user}}',
    place: startRegion,
    heroine: heroine?.name ?? '',
    identity: identity.name,
  };

  const companions: Record<string, unknown> = {};
  const visualCards: OpeningVisualCardSpec[] = [];
  if (heroine && cut) {
    const lib = (DEFAULT_CHARACTER_LIB as Record<string, (typeof DEFAULT_CHARACTER_LIB)[keyof typeof DEFAULT_CHARACTER_LIB]>)[
      heroine.name
    ];
    const companionSkills = Object.fromEntries(
      (lib?.通 ?? []).map(name => [
        name,
        { 名称: name, 描述: `${heroine.name}惯用绝学`, 类型: '神通', 品阶: lib && lib.级 === 0 ? '凡' : '地', 熟练度: '精通', 领悟时间: 0 },
      ]),
    );
    companions[heroine.name] = {
      等级: lib?.级 ?? 10,
      修为: 0,
      灵根: lib?.根 ?? '未知',
      体质: lib?.质 ?? '未知',
      功法: lib?.法 ?? '无',
      本命兵器: lib?.器 ?? '无',
      神通列表: companionSkills,
      灵石: { 下品灵石: 120, 中品灵石: 0, 上品灵石: 0, 极品灵石: 0 },
      已活岁月: parseLibraryAge(lib?.龄),
      好感度: cut.favor,
      关系: cut.relation,
      关系上下文: {
        当前情绪: cut.mood,
        态度缘由: fillTemplate(cut.attitudeTemplate, templateVars),
        关系诉求: fillTemplate(cut.demandTemplate, templateVars),
        相处禁忌: fillTemplate(cut.tabooTemplate, templateVars),
        未了约定: fillTemplate(cut.promiseTemplate, templateVars),
      },
    };
    visualCards.push({
      name: heroine.name,
      img_code: heroine.imgCode,
      back_text: fillTemplate(heroine.backTextTemplate, templateVars),
    });
  }

  const finalVisualCards = overrideOutput?.visualCards?.length ? overrideOutput.visualCards : visualCards;
  const visualCardsBlock = finalVisualCards.length
    ? `<visual_cards>\n${JSON.stringify(finalVisualCards, null, 2)}\n</visual_cards>`
    : '';

  const worldEvents: Record<string, unknown> = {};
  if (stormEye) {
    worldEvents[stormEye.eventId] = {
      状态: '活跃',
      阶段: stormEye.stage,
      事件: `${stormEye.name}：${stormEye.summary}`,
      地点: stormEye.locationLabel,
      最近变化: stormEye.recentChange,
      可见影响: [...stormEye.visibleEffects],
      参与情况: '未介入',
      影响等级: stormEye.impact,
      更新时间: timeStamp,
      来源: '开局风眼',
      下一步: stormEye.questGoalHint,
    };
  }

  const questName = stormEye ? `初探${stormEye.name}` : relic ? `追索${relic.name}因果` : `${birthplace.shortName}立身之始`;
  const questGoal = stormEye
    ? stormEye.questGoalHint
    : relic
      ? `弄清随身所携${relic.name}的来历与暗藏隐秘。`
      : `在${startRegion}站稳脚跟，理顺眼前人事与去路。`;

  const pathSummary = isImmortal
    ? `${realmTier.label}，${spiritRoot}，${physique}，主修${technique}`
    : isPureMortal
      ? `红尘纯凡，${spiritRoot}，凭心智谋略与人情世故立身`
      : `凡尘武道${martialPath.name}（${martialPath.tier}），${physique}，主修${technique}`;

  const archiveText = buildArchiveText({
    draft,
    birthplace,
    identity,
    startRegion,
    pathSummary,
    seedsText: seeds.map(item => `${item.name}（${item.narrativeHook}）`).join('；'),
    scarsText: scars.map(item => `${item.name}（${item.narrativeHook}）`).join('；'),
    relic,
    stormEye,
    heroine,
    cut: heroine ? cut : null,
  });

  const defaultSituation = `${draft.protagonistName.trim() || '{{user}}'}身处${startRegion}${heroine ? `，正与${heroine.name}初逢` : ''}${stormEye ? `，${stormEye.name}暗涌将起` : '，静待择路启程'}。`;
  const situation = Array.from(String(overrideOutput?.situation?.trim() || defaultSituation).replace(/\s+/gu, ' ')).slice(0, 64).join('');

  const opportunities =
    overrideOutput?.opportunities && overrideOutput.opportunities.length > 0
      ? overrideOutput.opportunities
      : buildDefaultOpportunities({
          startRegion,
          neighborNames: [n1.name, n2.name],
          stormEye,
          heroine,
          isImmortal,
          isPureMortal,
        });

  const reputation: Record<string, unknown> = {};
  const repFaction = identity.sectName !== '散修' ? identity.sectName : birthplace.factionName;
  if (repFaction) {
    reputation[repFaction] = {
      值: identity.reputationValue,
      关系: identity.reputationLabel || '中立',
      更新时间: 0,
    };
  }

  const initvarObject: Record<string, unknown> = {
    世界时钟: clock,
    世界地图: {
      [startRegion]: {
        layer: birthplace.layer,
        danger: birthplace.danger,
        desc: birthplace.sceneDesc,
        connections: [n1.name, n2.name],
      },
      [n1.name]: {
        layer: n1.layer,
        danger: n1.danger,
        desc: n1.desc,
        connections: [startRegion, n2.name],
      },
      [n2.name]: {
        layer: n2.layer,
        danger: n2.danger,
        desc: n2.desc,
        connections: [startRegion, n1.name],
      },
    },
    世界图志: worldEvents,
    $地图锚点: {
      [startRegion]: anchorDomain,
      [n1.name]: anchorDomain,
      [n2.name]: anchorDomain,
    },
    地点库: {
      [startRegion]: {
        域: birthplace.domain,
        类: birthplace.locationType,
        危: birthplace.danger,
        特: birthplace.sceneDesc,
        资: [...birthplace.resources],
      },
      [n1.name]: {
        域: birthplace.domain,
        类: n1.locationType,
        危: n1.danger,
        特: n1.special || n1.desc,
        资: [...n1.resources],
      },
      [n2.name]: {
        域: birthplace.domain,
        类: n2.locationType,
        危: n2.danger,
        特: n2.special || n2.desc,
        资: [...n2.resources],
      },
    },
    本尊: {
      等级: effectiveLevel,
      修为: Math.max(0, Number(realmTier.cultivation ?? 0)),
      灵根: spiritRoot,
      体质: physique,
      功法: technique,
      本命兵器: weapon,
      神通列表: skillMap,
      灵石: stones,
      已活岁月: Math.max(12, Math.floor(draft.age || realmTier.age || 18)),
      修炼状态: {
        阶段: '常规',
        方式: isImmortal ? '吐纳调息' : isPureMortal ? '未修道法' : '打熬筋骨',
        地点: startRegion,
        根基描述: isImmortal
          ? `${spiritRoot}配${physique}，道基初定。`
          : isPureMortal
            ? '寻常凡俗之躯，唯凭机变与世故安身立命。'
            : martialPath.foundationDesc,
      },
      行踪: {
        当前区域: startRegion,
        所属层级: birthplace.layer,
        环境描述: birthplace.environmentDesc,
        危险度: birthplace.danger,
        可用通道: [n1.name, n2.name],
        导航信息: '',
      },
      身份: {
        姓名: draft.protagonistName.trim() || '{{user}}',
        宗门: identity.sectName,
        出身: identity.originTitle,
      },
      _档案: archiveText,
      法宝: containers.法宝,
      背包: containers.背包,
      杂物袋: containers.杂物袋,
      战斗状态: {
        正在战斗: false,
        阶段: '平静',
        交锋轮次: 0,
        负荷: burden,
      },
      当前敌人: {},
    },
    红颜: companions,
    任务列表: {
      [questName]: {
        名称: questName,
        类型: '主线',
        目标: questGoal,
        进度: '初抵此地，方启眉目',
        下一步: opportunities[0]?.行动 ?? questGoal,
        关联地点: [startRegion],
        ...(heroine ? { 关联人物: [heroine.name] } : {}),
        ...(stormEye ? { 关联事件ID: stormEye.eventId } : {}),
        状态: '进行中',
        创建时间: 0,
      },
    },
    声望系统: reputation,
    $可参与机遇: opportunities,
    当前处境: situation,
    _系统设置: {
      启用行动提示: true,
      修炼系统版本: CURRENT_CULTIVATION_VERSION,
      变量结构版本: CURRENT_SCHEMA_VERSION,
    },
  };

  const statData = Schema.parse(initvarObject);
  const initvarYaml = serializeInitvarYaml(initvarObject);
  const updateVariableBlock = `<UpdateVariable>\n<initvar>\n${initvarYaml}\n</initvar>\n</UpdateVariable>`;

  return {
    statData,
    initvarObject,
    initvarYaml,
    updateVariableBlock,
    archiveText,
    visualCards: finalVisualCards,
    visualCardsBlock,
    resolvedBirthplace: birthplace,
    resolvedIdentity: identity,
    resolvedHeroine: heroine,
    resolvedStormEye: stormEye,
    resolvedRelic: relic,
  };
}
