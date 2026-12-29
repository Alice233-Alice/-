import type { SchemaType } from '../schema';
import { synthesizeOpeningState } from './state-synthesizer';
import type { ComposedOpeningOutput, OpeningDraft, SynthesizedOpeningResult } from './types';

export const CUSTOM_OPENING_BRACKET_TITLE = '【开局一·自定义】';

const LAST_VALID_STAT_DATA_KEY = '__踏月寻仙_last_valid_stat_data';
const LAST_VALID_STAT_DATA_MESSAGE_ID_KEY = '__踏月寻仙_last_valid_stat_data_message_id';
const READING_POSITION_STORAGE_PREFIX = 'denghuolanshan:reading-position:';

export interface ApplyOpeningToFloorInput {
  draft: OpeningDraft;
  narrative: string;
  output?: Partial<Pick<ComposedOpeningOutput, 'situation' | 'opportunities' | 'visualCards'>>;
  synthesized?: SynthesizedOpeningResult;
  clearLaterMessages?: boolean;
  refreshStore?: () => void | Promise<void>;
}

export interface ApplyOpeningToFloorResult {
  applied: boolean;
  messageId: number;
  swipeId: number;
  appendedSwipe: boolean;
  messageContent: string;
  statData: SchemaType;
  mvuSynced: boolean;
  warnings: string[];
}

function deepClone<T>(value: T): T {
  const g = globalThis as Record<string, any>;
  if (typeof g.klona === 'function') return g.klona(value);
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // fallback to JSON clone
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function extractFirstLineBracketTitle(rawText: unknown): string {
  if (typeof rawText !== 'string') return '';
  const firstLine = rawText
    .replace(/[\u200B-\u200D\uFEFF]/gu, '')
    .split(/\r?\n/u)
    .map(line => line.trim())
    .find(Boolean);
  if (!firstLine) return '';
  const unwrapped = firstLine
    .replace(/^(?:\*{1,3}|_{1,3}|<b>|<strong>)\s*/iu, '')
    .replace(/\s*(?:\*{1,3}|_{1,3}|<\/b>|<\/strong>)$/iu, '');
  const match = unwrapped.match(/^(?:【(.+?)】|\[(.+?)\])/u);
  return (match?.[1] ?? match?.[2] ?? '').trim();
}

export function isCustomOpeningMessage(rawText: unknown): boolean {
  return extractFirstLineBracketTitle(rawText) === '开局一·自定义';
}

export function hasCustomOpeningNarrative(rawText: unknown): boolean {
  if (!isCustomOpeningMessage(rawText) || typeof rawText !== 'string') return false;
  const cleaned = rawText
    .replace(/[\u200B-\u200D\uFEFF]/gu, '')
    .replace(
      /^\s*(?:\*{1,3}|_{1,3}|<b>|<strong>)?\s*(?:【开局一·自定义】|\[开局一·自定义\])\s*(?:\*{1,3}|_{1,3}|<\/b>|<\/strong>)?/iu,
      '',
    )
    .replace(/<!--[\s\S]*?-->/gu, '')
    .replace(/<initvar\b[^>]*>[\s\S]*?<\/initvar>/giu, '')
    .replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/giu, '')
    .replace(/<visual_cards\b[^>]*>[\s\S]*?<\/visual_cards>/giu, '')
    .replace(/<pseudo_layer\b[^>]*>[\s\S]*?<\/pseudo_layer>/giu, '')
    .replace(/<StatusPlaceHolderImpl\b[^>]*>[\s\S]*?<\/StatusPlaceHolderImpl>/giu, '')
    .replace(/<StatusPlaceHolderImpl[^>]*\/?>/giu, '')
    .replace(/<\/?content\b[^>]*>/giu, '')
    .trim();
  return cleaned.length > 0;
}

export function findCustomOpeningSwipeId(swipes: readonly string[]): number {
  if (!Array.isArray(swipes) || swipes.length === 0) return -1;
  return swipes.findIndex(swipe => isCustomOpeningMessage(swipe));
}

function cleanNarrativeBody(raw: string): string {
  return String(raw ?? '')
    .replace(/^(?:【开局一·自定义】|\[开局一·自定义\])\s*/u, '')
    .replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/giu, '')
    .replace(/<visual_cards\b[^>]*>[\s\S]*?<\/visual_cards>/giu, '')
    .replace(/<pseudo_layer\b[^>]*>[\s\S]*?<\/pseudo_layer>/giu, '')
    .replace(/<StatusPlaceHolderImpl\b[^>]*>[\s\S]*?<\/StatusPlaceHolderImpl>/giu, '')
    .replace(/<StatusPlaceHolderImpl[^>]*\/?>/giu, '')
    .replace(/^\s*<content>\s*/iu, '')
    .replace(/\s*<\/content>\s*$/iu, '')
    .trim();
}

function composeCustomOpeningMessage(narrative: string, synthesized: SynthesizedOpeningResult): string {
  const body = cleanNarrativeBody(narrative) || '夜色未尽，灯火初明，一段新的尘缘正待落笔。';
  const sections = [CUSTOM_OPENING_BRACKET_TITLE, `<content>\n${body}\n</content>`];
  if (synthesized.visualCardsBlock.trim()) {
    sections.push(synthesized.visualCardsBlock.trim());
  }
  sections.push(synthesized.updateVariableBlock.trim());
  return sections.join('\n\n');
}

function buildManualOverrideSignature(targetId: number | 'latest', content: string): string {
  return `${String(targetId)}::${content.length}::${content.slice(0, 120)}`;
}

function clearStaleChatSnapshots(): void {
  const g = globalThis as Record<string, any>;
  try {
    if (typeof g.getVariables === 'function' && typeof g.replaceVariables === 'function') {
      const chatVars = deepClone(g.getVariables({ type: 'chat' }) ?? {});
      let changed = false;
      if (LAST_VALID_STAT_DATA_KEY in chatVars) {
        delete chatVars[LAST_VALID_STAT_DATA_KEY];
        changed = true;
      }
      if (LAST_VALID_STAT_DATA_MESSAGE_ID_KEY in chatVars) {
        delete chatVars[LAST_VALID_STAT_DATA_MESSAGE_ID_KEY];
        changed = true;
      }
      if (changed) {
        g.replaceVariables(chatVars, { type: 'chat' });
      }
    }
  } catch {
    // ignore snapshot cleanup failures
  }

  try {
    const chatId = String(g.SillyTavern?.getCurrentChatId?.() ?? '');
    const storage = g.window?.parent?.sessionStorage ?? g.window?.sessionStorage;
    if (chatId && storage) {
      storage.removeItem(`${READING_POSITION_STORAGE_PREFIX}${chatId}`);
    }
  } catch {
    // ignore storage access errors
  }
}

function readFloorZeroMessage(): { swipes: string[]; swipesData: Array<Record<string, any>> } | null {
  const g = globalThis as Record<string, any>;
  if (typeof g.getChatMessages !== 'function') return null;
  try {
    const list = g.getChatMessages(0, { include_swipes: true });
    const first = Array.isArray(list) ? list[0] : null;
    if (!first) return null;
    const swipes = Array.isArray(first.swipes)
      ? first.swipes.map((item: unknown) => String(item ?? ''))
      : typeof first.message === 'string'
        ? [first.message]
        : [];
    const swipesData = Array.isArray(first.swipes_data) ? deepClone(first.swipes_data) : [];
    return { swipes, swipesData };
  } catch {
    return null;
  }
}

export async function applyOpeningToFloorZero(
  input: ApplyOpeningToFloorInput,
): Promise<ApplyOpeningToFloorResult> {
  const g = globalThis as Record<string, any>;
  const warnings: string[] = [];
  const synthesized = input.synthesized ?? synthesizeOpeningState(input.draft, input.output);
  const fullMessage = composeCustomOpeningMessage(input.narrative, synthesized);

  const floorZero = readFloorZeroMessage();
  const existingSwipes = floorZero?.swipes ?? [];
  const existingSwipesData = floorZero?.swipesData ?? [];
  const matchedIndex = findCustomOpeningSwipeId(existingSwipes);
  const appendedSwipe = matchedIndex < 0;
  const swipeId = appendedSwipe ? existingSwipes.length : matchedIndex;

  const statDataWithOverride: SchemaType = deepClone(synthesized.statData);
  statDataWithOverride._系统设置 = {
    ...statDataWithOverride._系统设置,
    _临时状态手动覆盖签名: buildManualOverrideSignature(0, fullMessage),
  };

  const nextSwipes = [...existingSwipes];
  nextSwipes[swipeId] = fullMessage;

  const nextSwipesData = deepClone(existingSwipesData);
  while (nextSwipesData.length <= swipeId) {
    nextSwipesData.push({});
  }
  const existingSlotData =
    nextSwipesData[swipeId] && typeof nextSwipesData[swipeId] === 'object' ? nextSwipesData[swipeId] : {};
  nextSwipesData[swipeId] = {
    ...existingSlotData,
    initialized_lorebooks: existingSlotData.initialized_lorebooks ?? {},
    stat_data: deepClone(statDataWithOverride),
  };

  let deletedLater = false;
  if (input.clearLaterMessages && typeof g.getLastMessageId === 'function' && typeof g.deleteChatMessages === 'function') {
    const lastId = Number(g.getLastMessageId());
    if (Number.isInteger(lastId) && lastId > 0) {
      const ids = Array.from({ length: lastId }, (_, index) => index + 1);
      await g.deleteChatMessages(ids, { refresh: 'none' });
      deletedLater = true;
    }
  }

  clearStaleChatSnapshots();

  let applied = false;
  if (typeof g.setChatMessages === 'function') {
    await g.setChatMessages(
      [
        {
          message_id: 0,
          message: fullMessage,
          swipe_id: swipeId,
          swipes: nextSwipes,
          swipes_data: nextSwipesData,
        },
      ],
      { refresh: deletedLater ? 'all' : 'affected' },
    );
    applied = true;
  } else {
    warnings.push('当前运行环境缺少 setChatMessages，仅完成开局状态与文本装配。');
  }

  let mvuSynced = false;
  try {
    if (typeof g.waitGlobalInitialized === 'function' && g.Mvu) {
      await g.waitGlobalInitialized('Mvu');
    }
    if (g.Mvu && typeof g.Mvu.replaceMvuData === 'function') {
      for (const targetId of [0, 'latest'] as const) {
        const current =
          typeof g.Mvu.getMvuData === 'function'
            ? deepClone(g.Mvu.getMvuData({ type: 'message', message_id: targetId }) ?? {})
            : {};
        const targetStat: SchemaType = deepClone(synthesized.statData);
        targetStat._系统设置 = {
          ...targetStat._系统设置,
          _临时状态手动覆盖签名: buildManualOverrideSignature(targetId, fullMessage),
        };
        current.initialized_lorebooks ??= {};
        current.stat_data = targetStat;
        await g.Mvu.replaceMvuData(current, { type: 'message', message_id: targetId });
      }
      mvuSynced = true;
    }
  } catch (error) {
    warnings.push(`MVU 同步降级：${error instanceof Error ? error.message : String(error)}`);
  }

  if (typeof g.eventEmit === 'function' && g.tavern_events) {
    try {
      if (g.tavern_events.MESSAGE_SWIPED) await g.eventEmit(g.tavern_events.MESSAGE_SWIPED, 0);
      if (g.tavern_events.MESSAGE_UPDATED) await g.eventEmit(g.tavern_events.MESSAGE_UPDATED, 0);
    } catch {
      // ignore event emit errors
    }
  }

  if (input.refreshStore) {
    await input.refreshStore();
  }

  return {
    applied,
    messageId: 0,
    swipeId,
    appendedSwipe,
    messageContent: fullMessage,
    statData: statDataWithOverride,
    mvuSynced,
    warnings,
  };
}
