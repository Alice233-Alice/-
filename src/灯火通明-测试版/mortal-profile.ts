export type MortalMartialTier = '武胆通神' | '内景真罡' | '淬骨开脉' | '习武凡躯' | '凡俗之躯';

export interface MortalProfileInput {
  等级?: number | null;
  修为?: number | null;
  灵根?: string | null;
  体质?: string | null;
  功法?: string | null;
  根基描述?: string | null;
  神通列表?: Record<string, unknown> | null;
}

export interface MortalMartialProfile {
  isMortal: boolean;
  hasLatentSpiritRoot: boolean;
  isMartial: boolean;
  tier: MortalMartialTier;
  eyebrow: string;
  discCaption: string;
  discTitle: string;
  discSubTag: string;
  companionRealmLabel: string;
  nextMartialGate: string;
  realmTone: string;
  mortalRootTone: string | null;
}

const NO_SPIRIT_ROOT_PRIMARY_PATTERN = /^(?:无|无灵根|无先天灵根|凡|凡躯|凡胎|凡骨|绝灵|未显|未知|未测)$/u;
const NO_SPIRIT_ROOT_FULL_PATTERN = /无(?:先天)?灵根|绝灵|难驻.*灵气|无灵根纯凡/u;
const PROSPECTIVE_CLAUSE_PATTERN =
  /(?:初窥|初触|半步|略窥|隐触|摸到|窥见|欲冲|欲破|尝试冲击|尚未踏入|未入|未破)[^，。；、）)\n]*/gu;
const ADJACENT_STAGE_PATTERN =
  /^(?:之?境|层次|阶段)?[\s·•—\-（(]{0,2}(大圆满|初期|初成|入门|小成|中期|中成|后期|大成|圆满|巅峰|化境)/u;
const EMPTY_ART_PATTERN = /^(?:无|未知|暂无|未习得)$/u;
const MARTIAL_HINT_PATTERN = /凡武|武道|武骨|武夫|武人|劲骨|内息|内劲|气血|桩功|刀客|剑客/u;

interface MartialTierSpec {
  tier: Exclude<MortalMartialTier, '习武凡躯' | '凡俗之躯'>;
  shortPrefix: string;
  pattern: RegExp;
  realmTone: string;
  nextMartialGate: string;
}

const MARTIAL_TIER_SPECS: readonly MartialTierSpec[] = [
  {
    tier: '武胆通神',
    shortPrefix: '武胆',
    pattern: /武胆(?:通神)?|百步见神|武意镇魄|借势止戈/gu,
    realmTone: '#d8ad56',
    nextMartialGate: '武道极境',
  },
  {
    tier: '内景真罡',
    shortPrefix: '内景',
    pattern: /内景(?:真罡)?|真罡|五脏起炉|凝罡分流|敛息归真/gu,
    realmTone: '#d47a4a',
    nextMartialGate: '武胆通神（生死障）',
  },
  {
    tier: '淬骨开脉',
    shortPrefix: '淬骨',
    pattern: /淬骨(?:开脉)?|开脉|通筋整劲|密骨透甲|换血如汞/gu,
    realmTone: '#c49563',
    nextMartialGate: '内景真罡（燃炉关）',
  },
];

function stripProspectiveClauses(text?: string | null): string {
  return String(text ?? '')
    .replace(PROSPECTIVE_CLAUSE_PATTERN, '')
    .trim();
}

function normalizeStageLabel(stage: string): string {
  return stage === '大圆满' ? '圆满' : stage;
}

function matchMartialTier(
  cleanedText: string,
): { spec: MartialTierSpec; discTitle: string } | null {
  if (!cleanedText) return null;

  for (const spec of MARTIAL_TIER_SPECS) {
    const matcher = new RegExp(spec.pattern.source, spec.pattern.flags);
    let matched = false;
    let stage: string | null = null;

    for (const hit of cleanedText.matchAll(matcher)) {
      matched = true;
      const tail = cleanedText.slice((hit.index ?? 0) + hit[0].length);
      const stageHit = ADJACENT_STAGE_PATTERN.exec(tail);
      if (stageHit?.[1]) {
        stage = normalizeStageLabel(stageHit[1]);
        break;
      }
    }

    if (matched) {
      return {
        spec,
        discTitle: stage ? `${spec.shortPrefix}${stage}` : spec.tier,
      };
    }
  }

  return null;
}

export function hasLatentSpiritRoot(rootText?: string | null): boolean {
  const raw = String(rootText ?? '').trim();
  const primary = raw.split(/[（(]/u)[0].trim();
  if (!primary || NO_SPIRIT_ROOT_PRIMARY_PATTERN.test(primary)) {
    return false;
  }
  if (NO_SPIRIT_ROOT_FULL_PATTERN.test(raw)) {
    return false;
  }
  return true;
}

export function resolveMortalMartialProfile(input: MortalProfileInput): MortalMartialProfile {
  const hasLatent = hasLatentSpiritRoot(input.灵根);
  const level = Number(input.等级 ?? 1);
  if (!Number.isFinite(level) || level > 0) {
    return {
      isMortal: false,
      hasLatentSpiritRoot: hasLatent,
      isMartial: false,
      tier: '凡俗之躯',
      eyebrow: '本尊道基',
      discCaption: '当前境界',
      discTitle: '',
      discSubTag: '',
      companionRealmLabel: '',
      nextMartialGate: '',
      realmTone: '',
      mortalRootTone: null,
    };
  }

  const mortalRootTone = !hasLatent ? '#b8a48c' : null;
  const cleanBody = stripProspectiveClauses(input.体质);
  const cleanFoundation = stripProspectiveClauses(input.根基描述);
  const cleanedText = [cleanBody, cleanFoundation].filter(Boolean).join('，');

  let tier: MortalMartialTier;
  let isMartial: boolean;
  let discTitle: string;
  let nextMartialGate: string;
  let realmTone: string;

  const tierMatch = matchMartialTier(cleanedText);
  if (tierMatch) {
    tier = tierMatch.spec.tier;
    isMartial = true;
    discTitle = tierMatch.discTitle;
    nextMartialGate = tierMatch.spec.nextMartialGate;
    realmTone = tierMatch.spec.realmTone;
  } else {
    const artPrimary = String(input.功法 ?? '').split(/[（(]/u)[0].trim();
    const hasArt = Boolean(artPrimary) && !EMPTY_ART_PATTERN.test(artPrimary);
    const hasSkills = Boolean(
      input.神通列表 && typeof input.神通列表 === 'object' && Object.keys(input.神通列表).length > 0,
    );
    const cultivation = Number(input.修为 ?? 0);
    const hasMortalProgress = !hasLatent && Number.isFinite(cultivation) && cultivation > 0;

    if (hasArt || hasSkills || MARTIAL_HINT_PATTERN.test(cleanedText) || hasMortalProgress) {
      tier = '习武凡躯';
      isMartial = true;
      discTitle = '凡俗武人';
      nextMartialGate = '淬骨开脉';
      realmTone = '#b08d6a';
    } else {
      tier = '凡俗之躯';
      isMartial = false;
      discTitle = '凡人';
      nextMartialGate = '淬骨开脉';
      realmTone = '#9a8f80';
    }
  }

  const eyebrow = isMartial ? '凡尘武躯' : '红尘凡躯';
  const discCaption = isMartial ? '凡尘武道' : '凡俗身份';
  const discSubTag = discTitle !== '凡人' ? '凡躯' : '';
  const companionRealmLabel = discTitle !== '凡人' ? `凡人 · ${discTitle}` : '凡人';

  return {
    isMortal: true,
    hasLatentSpiritRoot: hasLatent,
    isMartial,
    tier,
    eyebrow,
    discCaption,
    discTitle,
    discSubTag,
    companionRealmLabel,
    nextMartialGate,
    realmTone,
    mortalRootTone,
  };
}
