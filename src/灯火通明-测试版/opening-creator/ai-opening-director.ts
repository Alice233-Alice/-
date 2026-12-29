import {
  collectJourneyWorldbookBindings,
  filterJourneyWorldbooks,
  loadJourneyWorldbooks,
  type JourneyWorldbook,
} from '../journey-context';
import type { OpportunityType, SchemaType } from '../schema';
import { synthesizeOpeningState } from './state-synthesizer';
import type {
  ComposedOpeningOutput,
  OpeningDraft,
  OpeningOpportunityDraft,
  OpeningPitchCard,
  SynthesizedOpeningResult,
} from './types';

export interface AiDirectorCallOptions {
  generationId?: string;
  onStreamText?: (partialText: string) => void;
  worldbooks?: unknown[];
  currentState?: SchemaType | null;
  generateRawFn?: (config: any) => Promise<string>;
  stopGenerationFn?: (id: string) => Promise<boolean> | boolean;
}

const VALID_OPP_TYPES = new Set<OpportunityType>(['探索', '交涉', '战斗', '修炼', '整备', '亲密']);
const STYLE_RULES =
  '文风典雅凝练，具象写景与动作细节；对话一律使用中文双引号“……”，严禁出现破折号与直角引号，禁止空洞说教与生硬否定转折套话。';

function isValidWorldbook(item: unknown): item is JourneyWorldbook {
  return Boolean(item && typeof item === 'object' && typeof (item as JourneyWorldbook).name === 'string' && Array.isArray((item as JourneyWorldbook).entries));
}

async function resolveWorldbooks(options?: AiDirectorCallOptions): Promise<JourneyWorldbook[]> {
  if (Array.isArray(options?.worldbooks)) {
    return options.worldbooks.filter(isValidWorldbook);
  }
  try {
    const g = globalThis as Record<string, any>;
    if (typeof g.getWorldbook !== 'function') return [];
    const globalBooks = typeof g.getGlobalWorldbookNames === 'function' ? g.getGlobalWorldbookNames() : [];
    const charBooks = typeof g.getCharWorldbookNames === 'function' ? g.getCharWorldbookNames('current') : { primary: null, additional: [] };
    const chatBook = typeof g.getChatWorldbookName === 'function' ? g.getChatWorldbookName('current') : null;
    const bindings = collectJourneyWorldbookBindings(globalBooks ?? [], charBooks ?? { primary: null, additional: [] }, chatBook ?? null);
    if (!bindings.length) return [];
    const substitute = typeof g.substitudeMacros === 'function' ? (t: string) => String(g.substitudeMacros(t)) : (t: string) => t;
    return await loadJourneyWorldbooks(bindings, name => g.getWorldbook(name), substitute);
  } catch {
    return [];
  }
}

async function buildWorldbookContext(draft: OpeningDraft, synth: SynthesizedOpeningResult, options?: AiDirectorCallOptions): Promise<string> {
  const rawBooks = await resolveWorldbooks(options);
  if (!rawBooks.length) return '';
  const preference = [
    synth.resolvedBirthplace.name,
    synth.resolvedBirthplace.domain,
    synth.resolvedIdentity.sectName,
    synth.resolvedIdentity.name,
    synth.resolvedStormEye?.name ?? '',
    draft.wishNote,
  ]
    .filter(Boolean)
    .join(' ');
  const { worldbooks } = filterJourneyWorldbooks(rawBooks, {
    state: options?.currentState ?? synth.statData,
    preference,
    selectedCompanions: draft.heroineName ? [draft.heroineName] : [],
  });
  return worldbooks
    .filter(book => book.entries.length > 0)
    .map(book =>
      book.entries
        .slice(0, 6)
        .map(entry => `[${entry.name}]\n${entry.content.slice(0, 600)}`)
        .join('\n\n'),
    )
    .join('\n\n')
    .slice(0, 4800);
}

function buildMortalGuardPrompt(draft: OpeningDraft, synth: SynthesizedOpeningResult): string {
  if (synth.statData.本尊.等级 > 0) {
    return `当前主角为修仙道途（${synth.statData.本尊.境界描述}），可自然写及灵气、功法、符阵与法器运转，但仍须克制境界分寸，切忌越阶无度。`;
  }
  if (draft.pathCategory === 'mortal_martial') {
    return '【仙凡边界守卫】主角为凡尘武人（零阶凡躯），严禁出现御剑飞行、灵气吐纳、法诀神通或储物法器；打斗与日常须紧扣冷兵器、劲力拳脚、内息气血、江湖规矩与人间烟火。';
  }
  return '【仙凡边界守卫】主角为红尘纯凡（零阶凡躯），严禁出现御剑飞行、灵气吐纳、修仙法术或神识探查；叙事须落脚于朝堂市井、书契账簿、冷暖风雪与人情机变。';
}

function buildDraftDossier(draft: OpeningDraft, synth: SynthesizedOpeningResult): string {
  const hero = synth.statData.本尊;
  const clock = synth.statData.世界时钟;
  const lines = [
    `时辰：${clock.纪元}${clock.年份}年${clock.月份}月${clock.日期}日 ${clock.时辰}`,
    `地点：${hero.行踪.当前区域}（${synth.resolvedBirthplace.domain}，邻近${hero.行踪.可用通道.join('、')}）`,
    `环境：${hero.行踪.环境描述}`,
    `主角：${hero.身份.姓名}，${hero.已活岁月}岁，${hero.身份.宗门}，${hero.身份.出身}`,
    `底子：等级${hero.等级}（${hero.境界描述}），灵根${hero.灵根}，体质${hero.体质}，功法${hero.功法}，兵器${hero.本命兵器}`,
  ];
  if (synth.resolvedRelic) lines.push(`随身因果物：${synth.resolvedRelic.name}（${synth.resolvedRelic.anomaly}）`);
  if (synth.resolvedStormEye) lines.push(`局势风眼：${synth.resolvedStormEye.name}（${synth.resolvedStormEye.summary}）`);
  if (synth.resolvedHeroine) {
    const comp = synth.statData.红颜[synth.resolvedHeroine.name];
    lines.push(`同行/初逢红颜：${synth.resolvedHeroine.name}（${synth.resolvedHeroine.title}，关系：${comp?.关系 ?? '初识'}，情绪：${comp?.关系上下文?.当前情绪 ?? '审慎'}）`);
  }
  if (draft.wishNote.trim()) lines.push(`玩家所愿：${draft.wishNote.trim()}`);
  return lines.join('\n');
}

async function invokeGenerateRaw(
  orderedPrompts: Array<{ role: 'system' | 'user'; content: string }>,
  options: AiDirectorCallOptions | undefined,
  shouldStream: boolean,
): Promise<string> {
  const g = globalThis as Record<string, any>;
  const fn = options?.generateRawFn ?? (typeof g.generateRaw === 'function' ? g.generateRaw : null);
  if (!fn) throw new Error('generateRaw 不可用');

  const generationId = options?.generationId || `opening_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let stopStream: (() => void) | null = null;
  if (shouldStream && options?.onStreamText && typeof g.eventOn === 'function' && g.iframe_events?.STREAM_TOKEN_RECEIVED_FULLY) {
    const handle = g.eventOn(g.iframe_events.STREAM_TOKEN_RECEIVED_FULLY, (fullText: string, id: string) => {
      if (!id || id === generationId) options.onStreamText?.(String(fullText ?? ''));
    });
    stopStream = typeof handle?.stop === 'function' ? handle.stop : null;
  }

  try {
    const result = await fn({
      generation_id: generationId,
      should_stream: shouldStream,
      should_silence: true,
      max_chat_history: 0,
      overrides: { chat_history: { prompts: [], with_depth_entries: false } },
      ordered_prompts: orderedPrompts,
    });
    const text = String(result ?? '').trim();
    if (shouldStream && text) options?.onStreamText?.(text);
    return text;
  } finally {
    stopStream?.();
  }
}

function buildFallbackPitches(synth: SynthesizedOpeningResult): OpeningPitchCard[] {
  const place = synth.statData.本尊.行踪.当前区域;
  const storm = synth.resolvedStormEye?.name ?? '暗潮初起';
  const relic = synth.resolvedRelic?.name ?? '旧日信物';
  const heroine = synth.resolvedHeroine?.name;
  const mortal = synth.statData.本尊.等级 === 0;

  return [
    {
      id: 'pitch_storm',
      title: `${storm}·雨夜试锋`,
      omenTag: '风眼逼近',
      hook: `${place}灯火将歇，${storm}的头一道风声顺着夜风压至门前。你握紧随身${relic}，在众人尚未察觉前先窥见异动端倪，须在天明前决断是顺势探查还是隐迹避锋。`,
      tone: '冷峻悬疑',
      focusHint: `紧扣${storm}与${place}地利展开第一幕变局`,
    },
    {
      id: 'pitch_bond',
      title: heroine ? `${heroine}·一诺惊鸿` : `${synth.resolvedBirthplace.shortName}·旧识传书`,
      omenTag: heroine ? '红颜初逢' : '尘缘牵丝',
      hook: heroine
        ? `在${place}的一场偶遇里，你与${heroine}因${relic}短暂并肩。她眸光审慎却未立刻亮明底牌，三言两语间把眼下局势与一桩未了约定轻轻推到你案前。`
        : `${place}深处递来一封未署真名的密信，字迹直指你的出身旧案与${relic}来历，送信人约你在邻近去处一叙，真假难辨。`,
      tone: '雅致牵绊',
      focusHint: heroine ? `突出与${heroine}的试探交锋与细微神态` : '以人物机锋引出暗线脉络',
    },
    {
      id: 'pitch_quiet',
      title: mortal ? '长街夜话·潜鳞待时' : '青灯静室·道心初定',
      omenTag: '静水深流',
      hook: `${place}暂得片刻安宁，你借一盏孤灯检点身世底细、${relic}与近处退路。看似寻常的夜色下，街巷与邻域的消息正悄然汇拢，正适合从容布下第一步棋。`,
      tone: '沉静写意',
      focusHint: mortal ? '侧重人间烟火与筹谋整备' : '侧重清修气韵与远方风声',
    },
  ];
}

function parsePitchCards(raw: string, fallback: OpeningPitchCard[]): OpeningPitchCard[] {
  const cleaned = raw.replace(/```(?:json)?/giu, '').replace(/```/gu, '').trim();
  const match = cleaned.match(/\[[\s\S]*\]|\{[\s\S]*\}/u);
  if (!match) return fallback;
  try {
    const parsed = JSON.parse(match[0]);
    const list: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.pitches) ? parsed.pitches : [];
    const normalized: OpeningPitchCard[] = list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .slice(0, 3)
      .map((item: Record<string, unknown>, idx: number): OpeningPitchCard => ({
        id: String(item.id ?? `pitch_${idx + 1}`).trim() || `pitch_${idx + 1}`,
        title: String(item.title ?? fallback[idx]?.title ?? `命签${idx + 1}`).trim(),
        omenTag: String(item.omenTag ?? fallback[idx]?.omenTag ?? '命定切口').trim(),
        hook: String(item.hook ?? fallback[idx]?.hook ?? '').trim(),
        tone: String(item.tone ?? fallback[idx]?.tone ?? '古雅沉稳').trim(),
        focusHint: String(item.focusHint ?? fallback[idx]?.focusHint ?? '').trim(),
      }))
      .filter((card: OpeningPitchCard) => card.title.length > 0 && card.hook.length >= 16);
    while (normalized.length < 3) {
      normalized.push(fallback[normalized.length]);
    }
    return normalized;
  } catch {
    return fallback;
  }
}

function parseComposedResponse(
  raw: string,
  synth: SynthesizedOpeningResult,
  mode: 'fast' | 'slow',
): ComposedOpeningOutput | null {
  const contentMatch = raw.match(/<content>([\s\S]*?)<\/content>/iu);
  const sitMatch = raw.match(/<situation>([\s\S]*?)<\/situation>/iu);
  const oppMatch = raw.match(/<opportunities>([\s\S]*?)<\/opportunities>/iu);

  const stripped = raw
    .replace(/<situation>[\s\S]*?<\/situation>/giu, '')
    .replace(/<opportunities>[\s\S]*?<\/opportunities>/giu, '')
    .replace(/<\/?content>/giu, '')
    .trim();
  const narrative = (contentMatch?.[1] ?? stripped).trim();
  if (narrative.length < 40) return null;

  const situation = Array.from((sitMatch?.[1] ?? synth.statData.当前处境).replace(/\s+/gu, ' ').trim()).slice(0, 64).join('');
  let opportunities: OpeningOpportunityDraft[] = synth.statData.$可参与机遇.map(item => ({
    标题: item.标题,
    行动: item.行动,
    类型: item.类型,
    叙事类型: item.叙事类型,
    事件性质: item.事件性质,
    关联事件ID: item.关联事件ID,
    提示: item.提示,
  }));

  if (oppMatch?.[1]) {
    try {
      const parsed = JSON.parse(oppMatch[1].replace(/```(?:json)?|```/giu, '').trim());
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed
          .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && String((item as any).行动 ?? '').trim()))
          .slice(0, 3)
          .map(item => {
            const rawType = String(item.类型 ?? '探索').trim() as OpportunityType;
            return {
              标题: String(item.标题 ?? '').trim() || undefined,
              行动: String(item.行动).trim(),
              类型: VALID_OPP_TYPES.has(rawType) ? rawType : '探索',
              叙事类型: '当前行动' as const,
              事件性质: '无事件' as const,
              提示: String(item.提示 ?? '').trim() || undefined,
            };
          });
        if (valid.length > 0) opportunities = valid;
      }
    } catch {
      // keep synthesized opportunities
    }
  }

  return {
    mode,
    narrative,
    situation,
    opportunities,
    visualCards: synth.visualCards,
    usedFallback: false,
    rawResponse: raw,
  };
}

function buildFallbackNarrative(synth: SynthesizedOpeningResult, pitch?: OpeningPitchCard): string {
  const hero = synth.statData.本尊;
  const clock = synth.statData.世界时钟;
  const place = hero.行踪.当前区域;
  const [n1, n2] = hero.行踪.可用通道;
  const isMortal = hero.等级 === 0;
  const relicLine = synth.resolvedRelic
    ? `怀中那件${synth.resolvedRelic.name}触手微凉，${synth.resolvedRelic.appearance}，隐约透出${synth.resolvedRelic.anomaly}的异样。`
    : '行囊收拾得利落妥帖，几样随身器物各安其位。';
  const stormLine = synth.resolvedStormEye
    ? `远处风声渐紧，关于${synth.resolvedStormEye.name}的消息早已传遍邻近街陌：${synth.resolvedStormEye.recentChange}`
    : `邻近的${n1 ?? '外围'}与${n2 ?? '旧道'}人声渐息，山川烟岚间透着几分山雨欲来的沉静。`;
  const heroineLine = synth.resolvedHeroine
    ? `廊下微光一晃，${synth.resolvedHeroine.name}自暗影处缓步现身。她神色沉静，目光先落在你手边器物上，随即轻声开口：“夜深露重，既在此处相遇，倒不如先说明彼此来意。”`
    : '案头残灯轻摇，窗外更鼓疏落，一切端倪正待你亲自推门查明。';
  const pitchLine = pitch ? `${pitch.hook}` : `${hero.身份.姓名}身为${synth.resolvedIdentity.name}，于${clock.纪元}${clock.年份}年${clock.月份}月${clock.日期}日${clock.时辰}落脚${place}。`;
  const combatSense = isMortal
    ? '你缓缓吐出一口浊气，指节扣紧随身物件，耳畔尽是风声、更声与人间烟火气。'
    : `你静心运转${hero.功法}，灵息顺经脉周转一匝，周遭灵机顿时清晰可辨。`;

  return [
    `${place}上空云色低垂，${hero.行踪.环境描述}`,
    pitchLine,
    `${relicLine}${combatSense}`,
    stormLine,
    heroineLine,
    `前路分作几支：可往${n1 ?? '近处'}探查端倪，也可先理顺眼前人事再作图谋。灯火微明，这一程新局便自此刻落子。`,
  ].join('\n\n');
}

export async function rollOpeningPitches(
  draft: OpeningDraft,
  options?: AiDirectorCallOptions,
): Promise<OpeningPitchCard[]> {
  const synth = synthesizeOpeningState(draft);
  const fallback = buildFallbackPitches(synth);
  const worldContext = await buildWorldbookContext(draft, synth, options);

  const systemContent = [
    '你是“灯火阑珊”世界的司命推演官，负责为玩家的自定义开局构思三条截然不同的开篇切口签。',
    buildMortalGuardPrompt(draft, synth),
    STYLE_RULES,
    '只输出严格 JSON 数组，包含 3 个对象，每项字段为 id、title、omenTag、hook（约100至130字）、tone、focusHint。不要输出额外解释文字。',
    worldContext ? `参考世界观节选：\n${worldContext}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userContent = `请依据以下开局命籍，推演 3 张互不重复的开篇切口签：\n${buildDraftDossier(draft, synth)}`;

  try {
    const raw = await invokeGenerateRaw(
      [
        { role: 'system', content: systemContent },
        { role: 'user', content: userContent },
      ],
      options,
      false,
    );
    return parsePitchCards(raw, fallback);
  } catch {
    return fallback;
  }
}

async function runCompose(
  draft: OpeningDraft,
  mode: 'fast' | 'slow',
  pitch: OpeningPitchCard | undefined,
  options?: AiDirectorCallOptions,
): Promise<ComposedOpeningOutput> {
  const synth = synthesizeOpeningState(draft);
  const worldContext = await buildWorldbookContext(draft, synth, options);
  const systemContent = [
    '你是“灯火阑珊”世界的开篇执笔司命，负责依据命籍撰写 1000 至 1200 字的古风开局正文，并给出匹配的一句话当前处境与 3 条可点击行动提案。',
    buildMortalGuardPrompt(draft, synth),
    STYLE_RULES,
    '请严格按以下标签输出：\n<content>\n正文（1000至1200字，结尾留出自然行动切口，不输出变量块）\n</content>\n<situation>不超过64字的一句话处境摘要</situation>\n<opportunities>[{"标题":"...","行动":"...","类型":"探索|交涉|战斗|修炼|整备|亲密","提示":"..."}]</opportunities>',
    worldContext ? `参考世界观节选：\n${worldContext}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userContent = [
    `开局命籍：\n${buildDraftDossier(draft, synth)}`,
    pitch ? `指定切口签：【${pitch.title}】${pitch.hook}\n风格提示：${pitch.tone}；聚焦：${pitch.focusHint}` : '模式：快意直出，请自选最具张力的一幕切入成篇。',
  ].join('\n\n');

  try {
    const raw = await invokeGenerateRaw(
      [
        { role: 'system', content: systemContent },
        { role: 'user', content: userContent },
      ],
      options,
      Boolean(options?.onStreamText),
    );
    const parsed = parseComposedResponse(raw, synth, mode);
    if (parsed) return parsed;
  } catch {
    // fall through to deterministic local composition
  }

  return {
    mode,
    narrative: buildFallbackNarrative(synth, pitch),
    situation: synth.statData.当前处境,
    opportunities: synth.statData.$可参与机遇.map(item => ({
      标题: item.标题,
      行动: item.行动,
      类型: item.类型,
      叙事类型: item.叙事类型,
      事件性质: item.事件性质,
      关联事件ID: item.关联事件ID,
      提示: item.提示,
    })),
    visualCards: synth.visualCards,
    usedFallback: true,
  };
}

export function composeOpeningFromPitch(
  draft: OpeningDraft,
  pitch: OpeningPitchCard,
  options?: AiDirectorCallOptions,
): Promise<ComposedOpeningOutput> {
  return runCompose(draft, 'slow', pitch, options);
}

export function composeFastOpening(
  draft: OpeningDraft,
  options?: AiDirectorCallOptions,
): Promise<ComposedOpeningOutput> {
  return runCompose(draft, 'fast', undefined, options);
}

export async function abortOpeningGeneration(
  generationId: string,
  options?: Pick<AiDirectorCallOptions, 'stopGenerationFn'>,
): Promise<boolean> {
  const id = String(generationId ?? '').trim();
  if (!id) return false;
  try {
    if (options?.stopGenerationFn) {
      return Boolean(await options.stopGenerationFn(id));
    }
    const g = globalThis as Record<string, any>;
    if (typeof g.stopGenerationById === 'function') {
      return Boolean(await g.stopGenerationById(id));
    }
    return false;
  } catch {
    return false;
  }
}
