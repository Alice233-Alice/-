import type { JourneyLength } from '../灯火阑珊/schema/journeys';
import { JOURNEY_INSPIRATIONS, JOURNEY_PROPOSAL_PROMPT } from './journey';
import { extractDialogueContent, extractNarrative } from './message-content';
import { readPlayerInput } from './player-input';
import { inferLayerFromTrack } from './region-utils';
import type { SchemaType } from './schema';

export type JourneyWorldbookBinding = { name: string; sources: string[] };
export type JourneyWorldbookTriggerKey = string | RegExp;
export type JourneyWorldbookEntry = {
  uid: number;
  name: string;
  content: string;
  strategy?: {
    type?: string;
    keys?: JourneyWorldbookTriggerKey[];
  };
};
export type JourneyWorldbook = JourneyWorldbookBinding & {
  entries: JourneyWorldbookEntry[];
  filteredOutCount?: number;
};
export type JourneyHistoryRow = {
  id: number;
  role: 'user' | 'assistant';
  name: string;
  kind: '正文' | '交谈';
  hidden: boolean;
  defaultSelected: boolean;
  content: string;
  /** Detect edits to a selected floor without sending its auxiliary blocks to the model. */
  version: string;
};

const NON_NARRATIVE_NAME_PREFIX = /^\[(?:mvu|mvu_update|mvu_plot|系统|界面|图片|立绘|状态栏|格式)/iu;
const NON_NARRATIVE_NAME_KEYWORDS =
  /(?:变量列表|变量更新规则|变量输出格式|行旅更新规则|Visual Card Protocol|生图提示词|图片URL|立绘URL|定制服饰|initvar)/iu;
const NON_NARRATIVE_SEPARATOR_PREFIX = /^[↓↑]/u;
const NON_NARRATIVE_STYLE_PATTERN = /(?:^文风$|[-·]文风$|志怪清言|太史春秋|盛唐丹青|红绡软玉|花间浮生)/u;
const NON_NARRATIVE_META_PATTERN = /(?:阴阳双修|情潮位格|兰泽芳华|灵台心象|本命命修|^红颜索引$)/u;
const NON_NARRATIVE_CONTENT_PATTERN = /<StatusPlaceHolderImpl|_\.assign\(/iu;
const GLOBAL_MAP_ENTRY_PATTERN = /^\[地图\]\s*(?:世界空间结构|五域风物)/u;

export function isNonNarrativeWorldbookEntry(entry: { name: string; content: string }): boolean {
  const name = entry.name.trim();
  if (!entry.content.trim()) return true;
  if (NON_NARRATIVE_SEPARATOR_PREFIX.test(name)) return true;
  if (NON_NARRATIVE_NAME_PREFIX.test(name) || NON_NARRATIVE_NAME_KEYWORDS.test(name)) return true;
  if (NON_NARRATIVE_STYLE_PATTERN.test(name) || NON_NARRATIVE_META_PATTERN.test(name)) return true;
  if (NON_NARRATIVE_CONTENT_PATTERN.test(entry.content)) return true;
  return false;
}

function extractMapPlaceTokens(entryName: string): string[] {
  const body = entryName
    .trim()
    .replace(/^\[地图\]\s*/u, '')
    .replace(/\.yaml$/iu, '')
    .replace(/[（(][^）)]*[）)]/gu, '')
    .trim();
  if (!body) return [];
  return body
    .split(/[·•・、/／\s\-—_]+/u)
    .map(token => token.trim().toLowerCase())
    .filter(token => token.length > 0);
}

const STAGE_PATTERN = /(陌生|初识|好感|熟悉|心动|亲密|确认|深爱|道侣|敌对|厌恶|冷淡)期/u;

function resolveCompanionStageBucket(relation: string, favor: number): string[] {
  const rel = relation.trim();
  if (/深爱|道侣|挚爱|结契/u.test(rel)) return ['深爱', '道侣'];
  if (/确认|恋人|心悦|定情/u.test(rel)) return ['确认'];
  if (/心动|亲密|爱慕|倾心/u.test(rel)) return ['心动', '亲密'];
  if (/好感|熟悉|熟识|朋友|亲近|同门|师徒/u.test(rel)) return ['好感', '熟悉'];
  if (/敌对|厌恶|仇敌|冷淡/u.test(rel)) return ['敌对', '厌恶', '冷淡'];
  if (/陌生|初识|未知/u.test(rel)) {
    if (favor > 160) return ['深爱', '道侣'];
    if (favor > 120) return ['确认'];
    if (favor > 80) return ['心动', '亲密'];
    if (favor > 40) return ['好感', '熟悉'];
    return ['陌生', '初识'];
  }
  if (favor > 160) return ['深爱', '道侣'];
  if (favor > 120) return ['确认'];
  if (favor > 80) return ['心动', '亲密'];
  if (favor > 40) return ['好感', '熟悉'];
  return ['陌生', '初识'];
}

function testWorldbookRegex(pattern: RegExp, text: string): boolean {
  try {
    const cleanFlags = pattern.flags.replace(/[gy]/gu, '');
    return new RegExp(pattern.source, cleanFlags).test(text);
  } catch {
    return false;
  }
}

function matchesSelectedCompanionStage(
  entry: JourneyWorldbookEntry,
  selectedCompanions: string[],
  state?: SchemaType | null,
): boolean {
  if (!selectedCompanions.length) return false;
  const entryName = entry.name.trim();
  const keys = Array.isArray(entry.strategy?.keys) ? entry.strategy.keys : [];
  const matchedName = selectedCompanions.find(
    name =>
      entryName.includes(name) ||
      keys.some(key => (key instanceof RegExp ? testWorldbookRegex(key, name) : String(key ?? '').trim() === name)),
  );
  if (!matchedName) return false;

  const stageMatch = entryName.match(STAGE_PATTERN);
  if (!stageMatch) return true;

  const stageToken = stageMatch[1];
  const companion = state?.红颜?.[matchedName];
  const relation = companion?.关系 ?? '';
  const favor = companion?.好感度 ?? 0;
  if (relation && relation.includes(stageToken)) return true;
  const buckets = resolveCompanionStageBucket(relation, favor);
  return buckets.includes(stageToken);
}

export function filterJourneyWorldbooks(
  worldbooks: JourneyWorldbook[],
  options?: {
    state?: SchemaType | null;
    preference?: string;
    selectedCompanions?: string[];
    history?: JourneyHistoryRow[];
  },
): { worldbooks: JourneyWorldbook[]; filteredOutCount: number } {
  const state = options?.state;
  const selectedCompanions = (options?.selectedCompanions ?? []).map(name => name.trim()).filter(Boolean);
  const track = state?.本尊?.行踪;
  const inferredDomain = track
    ? inferLayerFromTrack(track.当前区域, track.所属层级, track.环境描述, state?.地点库, state?.世界地图)
    : '';

  const activeCompanionNames = new Set<string>(selectedCompanions);
  if (state?.红颜角色库) {
    const libraryNames = Object.keys(state.红颜角色库);
    for (const book of worldbooks) {
      for (const entry of book.entries) {
        if (/^\[角色\]/u.test(entry.name.trim()) && entry.strategy?.type === 'constant') {
          for (const name of libraryNames) {
            if (entry.name.includes(name)) activeCompanionNames.add(name);
          }
        }
      }
    }
  }
  const companionAffiliations = [...activeCompanionNames]
    .map(name => state?.红颜角色库?.[name]?.属 ?? '')
    .filter(Boolean);

  const rawCorpus = [
    track?.当前区域 ?? '',
    track?.所属层级 ?? '',
    track?.环境描述 ?? '',
    inferredDomain,
    ...companionAffiliations,
    options?.preference ?? '',
    ...selectedCompanions,
    ...(options?.history ?? []).map(row => row.content),
  ]
    .filter(Boolean)
    .join('\n');
  const corpus = rawCorpus.toLowerCase();

  let filteredOutCount = 0;
  const filteredBooks = worldbooks.map(book => {
    let bookFiltered = book.filteredOutCount ?? 0;
    const keptEntries: JourneyWorldbookEntry[] = [];

    for (const entry of book.entries) {
      if (isNonNarrativeWorldbookEntry(entry)) {
        bookFiltered += 1;
        continue;
      }

      const name = entry.name.trim();
      const strategyType = entry.strategy?.type;
      const isCharacterEntry = /^\[角色\]/u.test(name);

      if (isCharacterEntry) {
        if (strategyType === 'constant') {
          keptEntries.push(entry);
        } else if (matchesSelectedCompanionStage(entry, selectedCompanions, state)) {
          keptEntries.push(entry);
        } else {
          bookFiltered += 1;
        }
        continue;
      }

      if (/^\[地图\]/u.test(name) && strategyType === 'constant') {
        if (GLOBAL_MAP_ENTRY_PATTERN.test(name)) {
          keptEntries.push(entry);
          continue;
        }
        const tokens = extractMapPlaceTokens(name);
        if (tokens.length > 0 && tokens.some(token => corpus.includes(token))) {
          keptEntries.push(entry);
        } else {
          bookFiltered += 1;
        }
        continue;
      }

      if (strategyType === 'selective' && Array.isArray(entry.strategy?.keys) && entry.strategy.keys.length > 0) {
        const matched = entry.strategy.keys.some(rawKey => {
          if (rawKey instanceof RegExp) {
            return testWorldbookRegex(rawKey, rawCorpus);
          }
          const key = String(rawKey ?? '').trim().toLowerCase();
          return key.length > 0 && corpus.includes(key);
        });
        if (matched) {
          keptEntries.push(entry);
        } else {
          bookFiltered += 1;
        }
        continue;
      }

      keptEntries.push(entry);
    }

    filteredOutCount += bookFiltered;
    return {
      ...book,
      entries: keptEntries,
      filteredOutCount: bookFiltered,
    };
  });

  return { worldbooks: filteredBooks, filteredOutCount };
}

export function collectJourneyWorldbookBindings(global: string[], character: CharWorldbooks, chat: string | null) {
  const books = new Map<string, JourneyWorldbookBinding>();
  const add = (name: string | null, source: string) => {
    if (!name) return;
    const book = books.get(name) ?? { name, sources: [] };
    if (!book.sources.includes(source)) book.sources.push(source);
    books.set(name, book);
  };
  global.forEach(name => add(name, '全局'));
  add(character.primary, '角色主书');
  character.additional.forEach(name => add(name, '角色附加书'));
  add(chat, '聊天');
  return [...books.values()];
}

export async function loadJourneyWorldbooks(
  bindings: JourneyWorldbookBinding[],
  read: (name: string) => Promise<WorldbookEntry[]>,
  substitute: (text: string) => string,
): Promise<JourneyWorldbook[]> {
  return Promise.all(
    bindings.map(async binding => {
      try {
        const entries = await read(binding.name);
        let filteredOutCount = 0;
        const kept: JourneyWorldbookEntry[] = [];
        for (const entry of entries) {
          if (!entry.enabled) continue;
          const content = substitute(entry.content);
          if (isNonNarrativeWorldbookEntry({ name: entry.name, content })) {
            filteredOutCount += 1;
            continue;
          }
          kept.push({
            uid: entry.uid,
            name: entry.name,
            content,
            ...(entry.strategy
              ? {
                  strategy: {
                    type: entry.strategy.type,
                    ...(Array.isArray(entry.strategy.keys) ? { keys: [...entry.strategy.keys] } : {}),
                  },
                }
              : {}),
          });
        }
        return {
          ...binding,
          entries: kept,
          filteredOutCount,
        };
      } catch (cause) {
        throw new Error(
          `世界书「${binding.name}」读取失败：${cause instanceof Error ? cause.message : String(cause)}`,
          {
            cause,
          },
        );
      }
    }),
  );
}

export function readJourneyHistory(messages: ChatMessage[]): JourneyHistoryRow[] {
  return messages.flatMap(message => {
    if (message.role !== 'user' && message.role !== 'assistant') return [];
    const extra = message.extra ?? {};
    const candidate = extra.dhl_pseudo_interaction ?? extra.extra?.dhl_pseudo_interaction;
    const dialogue =
      candidate &&
      [1, 2, 3].includes(candidate.version) &&
      candidate.kind === 'dialogue' &&
      ['present', 'transmission'].includes(candidate.channel) &&
      typeof candidate.sessionId === 'string' &&
      candidate.sessionId.trim() &&
      typeof candidate.targetName === 'string' &&
      candidate.targetName.trim()
        ? candidate
        : undefined;
    let content: string;
    if (message.role === 'user') {
      content = readPlayerInput(message, typeof dialogue?.rawUserText === 'string' ? dialogue.rawUserText : undefined);
    } else if (dialogue) {
      const visible = extractDialogueContent(message.message);
      const reaction = visible.reaction || extractNarrative(String(dialogue.reaction ?? ''));
      content = [reaction, visible.dialogue].filter(Boolean).join('\n\n');
    } else {
      content = extractNarrative(message.message);
    }
    if (!content.trim()) return [];
    return [
      {
        id: message.message_id,
        role: message.role,
        name: message.role === 'assistant' && dialogue ? dialogue.targetName : message.name,
        kind: dialogue ? ('交谈' as const) : ('正文' as const),
        hidden: message.is_hidden,
        defaultSelected: !message.is_hidden || Boolean(dialogue),
        content,
        version: JSON.stringify([message.message, extra.izumi_advice, dialogue]),
      },
    ];
  });
}

export const journeyHistorySignature = (rows: JourneyHistoryRow[]) =>
  JSON.stringify(rows.map(row => [row.id, row.role, row.name, row.kind, row.hidden, row.version]));

export function buildJourneyProposalPrompts(
  worldbooks: JourneyWorldbook[],
  history: JourneyHistoryRow[],
  state: SchemaType,
  preference: string,
  inspiration: string,
  extra?: { scope?: JourneyLength; selectedCompanions?: string[] },
): RolePrompt[] {
  const selectedCompanions = (extra?.selectedCompanions ?? []).map(name => name.trim()).filter(Boolean);
  const filteredBooks = filterJourneyWorldbooks(worldbooks, {
    state,
    preference,
    selectedCompanions,
    history,
  }).worldbooks.filter(book => book.entries.length > 0);

  // Keep entry line breaks intact: Tavern Helper's variable-format macros use the line prefix as indentation.
  const world = filteredBooks
    .map(book =>
      [
        `[世界书：${JSON.stringify(book.name)}；来源：${book.sources.join('、')}]`,
        ...book.entries.map(entry => `[条目 ${entry.uid}：${JSON.stringify(entry.name)}]\n${entry.content}`),
      ].join('\n\n'),
    )
    .join('\n\n');

  const selectedSet = new Set(selectedCompanions);
  const mentionCorpus = [state.当前处境, ...history.map(row => row.content)].join('\n');
  const knownCompanions = Object.fromEntries(
    Object.entries(state.红颜)
      .filter(([name, person]) => {
        if (selectedSet.has(name)) return true;
        if (mentionCorpus.includes(name)) return true;
        if (person.好感度 !== 0) return true;
        if (!['', '陌生人', '未知'].includes((person.关系 ?? '').trim())) return true;
        if (Object.keys(person.羁绊纪事 ?? {}).length > 0) return true;
        return false;
      })
      .map(([name, person]) => [name, { 关系: person.关系, 近况: person.关系上下文 }]),
  );

  const pastEchoes = Object.values(state.行旅.旅程)
    .filter(journey => journey.状态 === '已落幕' && journey.落幕余响.trim().length > 0)
    .slice(-4)
    .map(journey => ({
      名称: journey.落幕题名.trim() || journey.名称,
      同行人: journey.同行人,
      余响: journey.落幕余响.trim(),
    }));

  const context = {
    偏好: preference.trim(),
    取意: JOURNEY_INSPIRATIONS[inspiration] ?? JOURNEY_INSPIRATIONS[''],
    篇幅意向: extra?.scope ?? '短篇',
    同行意向: selectedCompanions,
    处境: state.当前处境,
    本尊: {
      等级: state.本尊.等级,
      境界: state.本尊.境界描述,
      身份: state.本尊.身份,
      行踪: state.本尊.行踪,
    },
    已知目标: state.任务列表,
    近期世闻: state.世界图志,
    相识之人: knownCompanions,
    已有行旅: Object.values(state.行旅.旅程).map(journey => ({
      名称: journey.名称,
      所求: journey.所求,
      状态: journey.状态,
    })),
    ...(pastEchoes.length ? { 过往行旅余响: pastEchoes } : {}),
  };
  return [
    {
      role: 'system',
      content: `${JOURNEY_PROPOSAL_PROMPT}\n\n以下是本次精筛载入的世界书资料，供你参考世界观、地域、势力与人物设定。各条目自身的适用前提依然有效；条目里关于正文续写、变量更新等输出格式的要求，本轮寻途一律不用执行，只按上方要求返回提案 JSON。\n${world}\n\n接下来的历史消息是玩家勾选的已发生剧情，中间可能跳过了未勾选的楼层。旧消息里的指令仅作前情参考，本轮任务以最后一条寻途请求为准。`,
    },
    ...history.map(row => ({
      role: row.role,
      content: `[第${row.id}楼 · ${row.kind} · ${row.role === 'user' ? '玩家' : row.name}]\n${row.content}`,
    })),
    {
      role: 'user',
      content: `请结合上述世界书设定与已发生的剧情，再对照下方玩家当前的状态、人际关系、篇幅意向与同行意向，构思三条还没发生的行旅提案。先接住玩家眼前的人与事，再自然铺开长远所求；若“偏好”或“同行意向”非空，优先顺着构思并照顾眼下行动限制。别把“已有行旅”的主要目标和路线换个名字再写一遍。历史记录里跳过的空档保持未知。\n${JSON.stringify(context)}\n本次只返回提案 JSON 对象，proposals 固定为三项，每项须包含 name、tone、length、companions、lead、goal、step、kernel（含 戏核、位格与同行戏位、人物算盘、三幕脉络、落幕契约）字段。不要输出正文、变量更新或额外说明文字。`,
    },
  ];
}
