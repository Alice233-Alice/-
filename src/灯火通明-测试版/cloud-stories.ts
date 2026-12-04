import { z } from 'zod';

export const STORY_REPOSITORY = {
  owner: 'Alice233-Alice',
  repo: 'denghuo-stories',
  branch: 'main',
  path: 'library.json',
} as const;
export const STORY_LIBRARY_LIMIT = 1_000_000;
export const CLOUD_JOURNEY_PREFIX = '行旅_预设_';
export const STORY_LENGTHS = ['小插曲', '短篇', '长篇'] as const;

export const StoryNpcLedgerSchema = z.object({
  人物: z.string().trim().min(1).max(32),
  算盘: z.string().trim().min(1).max(160),
  软肋与筹码: z.string().trim().min(1).max(160),
});
export type StoryNpcLedger = z.output<typeof StoryNpcLedgerSchema>;

export const StoryActsSchema = z.object({
  初探: z.string().trim().min(1).max(650),
  变生: z.string().trim().min(1).max(750),
  收官: z.string().trim().min(1).max(750),
});
export type StoryActs = z.output<typeof StoryActsSchema>;

export const StoryOutcomeContractSchema = z.object({
  方向: z.string().trim().min(1).max(40),
  条件与代价: z.string().trim().min(1).max(200),
  变动结果: z.string().trim().min(1).max(260),
});
export type StoryOutcomeContract = z.output<typeof StoryOutcomeContractSchema>;

export const StoryKernelSchema = z.object({
  戏核: z.string().trim().min(1).max(320),
  位格与同行戏位: z.string().trim().min(1).max(320),
  人物算盘: z.array(StoryNpcLedgerSchema).min(1).max(4),
  三幕脉络: StoryActsSchema,
  落幕契约: z.array(StoryOutcomeContractSchema).min(2).max(4),
  前置余响: z.array(z.string().trim().min(1).max(40)).max(4).optional(),
});
export type StoryKernel = z.output<typeof StoryKernelSchema>;

export function emptyStoryKernel(): StoryKernel {
  return {
    戏核: '',
    位格与同行戏位: '',
    人物算盘: [
      { 人物: '', 算盘: '', 软肋与筹码: '' },
      { 人物: '', 算盘: '', 软肋与筹码: '' },
    ],
    三幕脉络: {
      初探: '',
      变生: '',
      收官: '',
    },
    落幕契约: [
      { 方向: '', 条件与代价: '', 变动结果: '' },
      { 方向: '', 条件与代价: '', 变动结果: '' },
    ],
  };
}

export const CloudStorySchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/),
  revision: z.number().int().positive(),
  name: z.string().trim().min(1).max(24),
  genres: z.array(z.string().trim().min(1).max(20)).min(1).max(8),
  length: z.enum(STORY_LENGTHS),
  lead: z.string().trim().min(1).max(220),
  goal: z.string().trim().min(1).max(160),
  step: z.string().trim().min(1).max(220),
  blueprint: z.string().trim().min(1),
  companionHint: z.string().trim().max(120).optional(),
  kernel: StoryKernelSchema.optional(),
});
export type CloudStory = z.output<typeof CloudStorySchema>;
export type StoryDraft = Omit<CloudStory, 'genres'> & { genresText: string; mode?: 'kernel' | 'free' };

export const StoryLibrarySchema = z
  .object({
    formatVersion: z.union([z.literal(1), z.literal(2)]),
    stories: z.array(CloudStorySchema),
  })
  .refine(value => new Set(value.stories.map(story => story.id)).size === value.stories.length, {
    message: '故事 ID 重复',
  });
export type StoryLibrary = z.output<typeof StoryLibrarySchema>;
export interface EditableStoryLibrary {
  library: StoryLibrary;
  sha: string | null;
}

const repositoryPath = STORY_REPOSITORY.owner + '/' + STORY_REPOSITORY.repo;
export const STORY_REPOSITORY_URL = 'https://github.com/' + repositoryPath;
const apiUrl = 'https://api.github.com/repos/' + repositoryPath;
const fileUrl = apiUrl + '/contents/' + STORY_REPOSITORY.path;
export const STORY_LIBRARY_URL =
  'https://raw.githubusercontent.com/' + repositoryPath + '/' + STORY_REPOSITORY.branch + '/' + STORY_REPOSITORY.path;

export function emptyStoryLibrary(): StoryLibrary {
  return { formatVersion: 1, stories: [] };
}

function hasV2StoryFeatures(library: StoryLibrary): boolean {
  return library.stories.some(story => Boolean(story.kernel || story.companionHint));
}

function checkSize(text: string): void {
  if (new TextEncoder().encode(text).byteLength > STORY_LIBRARY_LIMIT) {
    throw new Error('故事库超过 1 MB，请缩减文稿后再发布。编辑内容已保留。');
  }
}

export function parseStoryLibrary(text: string): StoryLibrary {
  checkSize(text);
  let value: unknown;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/u, ''));
  } catch {
    throw new Error('故事库文件未形成有效的 JSON，请检查文稿格式。');
  }
  const result = StoryLibrarySchema.safeParse(value);
  if (!result.success) throw new Error('故事库资料不完整、格式版本不受支持或故事 ID 重复，请联系作者修正文稿。');
  return result.data;
}

export function serializeStoryLibrary(library: StoryLibrary): string {
  const result = StoryLibrarySchema.safeParse(library);
  if (!result.success || (result.data.formatVersion === 2 && !hasV2StoryFeatures(result.data))) {
    throw new Error('请检查故事名称、题材、篇幅、简介、目标、入手方式及幕后蓝图。');
  }
  const text = JSON.stringify(result.data, null, 2) + '\n';
  checkSize(text);
  return text;
}

function headers(token: string): Record<string, string> {
  if (!token.trim()) throw new Error('请先填写故事仓库的发布凭证。');
  return {
    Accept: 'application/vnd.github+json',
    Authorization: 'Bearer ' + token.trim(),
    'X-GitHub-Api-Version': '2026-03-10',
  };
}

async function request(
  url: string,
  options: RequestInit,
  signal: AbortSignal | undefined,
  fetcher: typeof fetch,
): Promise<Response> {
  if (signal?.aborted) throw new DOMException('操作已取消', 'AbortError');
  const signals = [AbortSignal.timeout(20_000)];
  if (signal) signals.push(signal);
  try {
    return await fetcher(url, { ...options, signal: AbortSignal.any(signals) });
  } catch {
    if (signal?.aborted) throw new DOMException('操作已取消', 'AbortError');
    throw new Error('故事库连接失败或等待超时，请检查网络后重试。编辑内容已保留。');
  }
}

function checkResponse(response: Response): void {
  if (response.ok) return;
  if (response.status === 409 || response.status === 422) {
    throw new Error('云端版本已有变化或提交被拒绝。文稿已保留，请重新载入云端版本、核对后再发布。');
  }
  if (response.headers.get('x-ratelimit-remaining') === '0') {
    throw new Error('故事库读取次数暂时达到限额，请稍后重试。');
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error('发布凭证无效、已过期或缺少仓库 Contents 写入权限，请检查授权。');
  }
  if (response.status === 404) throw new Error('故事仓库尚未建立或地址无法访问，请检查故事仓库配置。');
  throw new Error('故事库请求未成功，请稍后重试。编辑内容已保留。');
}

/** 玩家只读取公开文稿，凭证仅用于作者操作。 */
export async function loadPublicStories(signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<StoryLibrary> {
  const response = await request(STORY_LIBRARY_URL, { cache: 'no-store', credentials: 'omit' }, signal, fetcher);
  if (response.status === 404) throw new Error('云端故事库尚未发布，请稍后刷新。');
  checkResponse(response);
  return parseStoryLibrary(await response.text());
}

export function encodeStoryFile(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  }
  return btoa(binary);
}

function decodeStoryFile(content: string): string {
  const binary = atob(content.replace(/\s/gu, ''));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}

export async function loadEditableStories(
  token: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<EditableStoryLibrary> {
  const authHeaders = headers(token);
  const repo = await request(apiUrl, { headers: authHeaders, cache: 'no-store', credentials: 'omit' }, signal, fetcher);
  checkResponse(repo);
  const metadata = (await repo.json()) as { private?: boolean };
  if (metadata.private !== false) throw new Error('请使用公开故事仓库，让玩家能够免登录读取已发布文稿。');
  const response = await request(
    fileUrl + '?ref=' + STORY_REPOSITORY.branch,
    { headers: authHeaders, cache: 'no-store', credentials: 'omit' },
    signal,
    fetcher,
  );
  // 已验证仓库存在；空仓库首次发布时可以创建 library.json。
  if (response.status === 404) return { library: emptyStoryLibrary(), sha: null };
  checkResponse(response);
  const file = (await response.json()) as { sha?: string; encoding?: string; content?: string; size?: number };
  if (file.size !== undefined && file.size > STORY_LIBRARY_LIMIT) {
    throw new Error('故事库超过 1 MB，请缩减文稿后再发布。编辑内容已保留。');
  }
  if (!file.sha || file.encoding !== 'base64' || typeof file.content !== 'string') {
    throw new Error('故事库文件无法读取，请检查文件格式及 1 MB 大小限制。');
  }
  try {
    return { library: parseStoryLibrary(decodeStoryFile(file.content)), sha: file.sha };
  } catch (cause) {
    if (cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof DOMException)) throw cause;
    throw new Error('故事库文件编码无效，请使用 UTF-8 文稿。', { cause });
  }
}

export async function publishStoryLibrary(
  next: StoryLibrary,
  sha: string | null,
  token: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<{ sha: string; commitUrl: string }> {
  const content = encodeStoryFile(serializeStoryLibrary(next));
  const response = await request(
    fileUrl,
    {
      method: 'PUT',
      credentials: 'omit',
      headers: { ...headers(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Publish cloud story library',
        content,
        branch: STORY_REPOSITORY.branch,
        ...(sha ? { sha } : {}),
      }),
    },
    signal,
    fetcher,
  );
  checkResponse(response);
  const result = (await response.json()) as { content?: { sha?: string }; commit?: { html_url?: string } };
  if (!result.content?.sha) throw new Error('提交结果尚未确认，文稿已保留，请重新载入云端版本核对。');
  const commitUrl = result.commit?.html_url;
  return {
    sha: result.content.sha,
    commitUrl: commitUrl?.startsWith(STORY_REPOSITORY_URL + '/commit/') ? commitUrl : STORY_REPOSITORY_URL,
  };
}

export function cloudJourneyId(storyId: string): string {
  return CLOUD_JOURNEY_PREFIX + storyId;
}

function stripMarkdownDecorators(text: string): string {
  return text
    .trim()
    .replace(/^\*{1,2}(.+?)\*{1,2}$/u, '$1')
    .replace(/^`(.+?)`$/u, '$1')
    .replace(/^[【「《]+|[】」》]+$/gu, '')
    .trim();
}

function parseNpcEntries(section: string): StoryNpcLedger[] {
  const results: StoryNpcLedger[] = [];
  const lines = section.split(/\r?\n/u);
  let current: { 人物: string; 算盘: string; 软肋与筹码: string } | null = null;

  const flush = () => {
    if (!current) return;
    const item = {
      人物: stripMarkdownDecorators(current.人物),
      算盘: current.算盘.trim(),
      软肋与筹码: current.软肋与筹码.trim(),
    };
    if (item.人物 && item.算盘 && item.软肋与筹码) results.push(item);
    current = null;
  };

  const extractInline = (body: string) => {
    const abacusMatch = body.match(/算盘\s*[：:]\s*([\s\S]*?)(?=(?:[｜|；;]\s*)?(?:软肋与筹码|软肋|筹码)\s*[：:]|$)/u);
    const weaknessMatch = body.match(/(?:软肋与筹码|软肋|筹码)\s*[：:]\s*([\s\S]+)$/u);
    return {
      算盘: abacusMatch?.[1]?.replace(/[｜|；;\s]+$/u, '').trim() ?? '',
      软肋与筹码: weaknessMatch?.[1]?.trim() ?? '',
    };
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const subHeading = line.match(/^#{2,4}\s+(.+)$/u);
    if (subHeading) {
      flush();
      current = { 人物: stripMarkdownDecorators(subHeading[1]), 算盘: '', 软肋与筹码: '' };
      continue;
    }

    const fieldOnly = line.match(/^(?:[-*+]\s*)?(?:\*{1,2})?(算盘|软肋与筹码|软肋|筹码)(?:\*{1,2})?\s*[：:]\s*(.+)$/u);
    if (fieldOnly && current) {
      if (fieldOnly[1] === '算盘') {
        const inline = extractInline(line.replace(/^(?:[-*+]\s*)?/u, ''));
        current.算盘 = inline.算盘 || fieldOnly[2].trim();
        if (inline.软肋与筹码) current.软肋与筹码 = inline.软肋与筹码;
      } else {
        current.软肋与筹码 = fieldOnly[2].trim();
      }
      continue;
    }

    const bullet = line.match(/^(?:[-*+]|\d+[.、)])\s+(.+)$/u);
    if (bullet) {
      const text = bullet[1].trim();
      const pipeParts = text.split(/\s*[｜|]\s*/u);
      if (pipeParts.length >= 2 && /算盘\s*[：:]/u.test(text)) {
        flush();
        const inline = extractInline(pipeParts.slice(1).join('｜'));
        current = { 人物: stripMarkdownDecorators(pipeParts[0]), ...inline };
        flush();
        continue;
      }
      const colonMatch = text.match(/^([^：:]+?)\s*[：:]\s*(.*)$/u);
      if (colonMatch) {
        const rest = colonMatch[2].trim();
        if (/算盘\s*[：:]/u.test(rest)) {
          flush();
          const inline = extractInline(rest);
          current = { 人物: stripMarkdownDecorators(colonMatch[1]), ...inline };
          flush();
          continue;
        }
        flush();
        current = { 人物: stripMarkdownDecorators(colonMatch[1]), 算盘: '', 软肋与筹码: '' };
        if (rest) current.算盘 = rest;
        continue;
      }
      flush();
      current = { 人物: stripMarkdownDecorators(text), 算盘: '', 软肋与筹码: '' };
    }
  }
  flush();
  return results;
}

function parseOutcomeEntries(section: string): StoryOutcomeContract[] {
  const results: StoryOutcomeContract[] = [];
  const lines = section.split(/\r?\n/u);
  let current: { 方向: string; 条件与代价: string; 变动结果: string } | null = null;

  const flush = () => {
    if (!current) return;
    const item = {
      方向: stripMarkdownDecorators(current.方向),
      条件与代价: current.条件与代价.trim(),
      变动结果: current.变动结果.trim(),
    };
    if (item.方向 && item.条件与代价 && item.变动结果) results.push(item);
    current = null;
  };

  const extractInline = (body: string) => {
    const condMatch = body.match(
      /(?:条件与代价|条件|代价)\s*[：:]\s*([\s\S]*?)(?=(?:[｜|；;]\s*)?(?:变动结果|结局变动|结果|落幕变动)\s*[：:]|$)/u,
    );
    const resMatch = body.match(/(?:变动结果|结局变动|结果|落幕变动)\s*[：:]\s*([\s\S]+)$/u);
    return {
      条件与代价: condMatch?.[1]?.replace(/[｜|；;\s]+$/u, '').trim() ?? '',
      变动结果: resMatch?.[1]?.trim() ?? '',
    };
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const subHeading = line.match(/^#{2,4}\s+(.+)$/u);
    if (subHeading) {
      flush();
      current = { 方向: stripMarkdownDecorators(subHeading[1]), 条件与代价: '', 变动结果: '' };
      continue;
    }

    const fieldOnly = line.match(
      /^(?:[-*+]\s*)?(?:\*{1,2})?(条件与代价|条件|代价|变动结果|结局变动|结果|落幕变动)(?:\*{1,2})?\s*[：:]\s*(.+)$/u,
    );
    if (fieldOnly && current) {
      if (fieldOnly[1] === '条件与代价' || fieldOnly[1] === '条件' || fieldOnly[1] === '代价') {
        const inline = extractInline(line.replace(/^(?:[-*+]\s*)?/u, ''));
        current.条件与代价 = inline.条件与代价 || fieldOnly[2].trim();
        if (inline.变动结果) current.变动结果 = inline.变动结果;
      } else {
        current.变动结果 = fieldOnly[2].trim();
      }
      continue;
    }

    const bullet = line.match(/^(?:[-*+]|\d+[.、)])\s+(.+)$/u);
    if (bullet) {
      const text = bullet[1].trim();
      const pipeParts = text.split(/\s*[｜|]\s*/u);
      if (pipeParts.length >= 2 && /(?:条件与代价|条件)\s*[：:]/u.test(text)) {
        flush();
        const inline = extractInline(pipeParts.slice(1).join('｜'));
        current = { 方向: stripMarkdownDecorators(pipeParts[0]), ...inline };
        flush();
        continue;
      }
      const colonMatch = text.match(/^([^：:]+?)\s*[：:]\s*(.*)$/u);
      if (colonMatch) {
        const rest = colonMatch[2].trim();
        if (/(?:条件与代价|条件)\s*[：:]/u.test(rest)) {
          flush();
          const inline = extractInline(rest);
          current = { 方向: stripMarkdownDecorators(colonMatch[1]), ...inline };
          flush();
          continue;
        }
        flush();
        current = { 方向: stripMarkdownDecorators(colonMatch[1]), 条件与代价: '', 变动结果: '' };
        if (rest) current.条件与代价 = rest;
        continue;
      }
      flush();
      current = { 方向: stripMarkdownDecorators(text), 条件与代价: '', 变动结果: '' };
    }
  }
  flush();
  return results;
}

function parseThreeActs(section: string): Partial<StoryActs> {
  const acts: Partial<StoryActs> = {};
  let currentAct: keyof StoryActs | null = null;
  const buffers: Record<keyof StoryActs, string[]> = { 初探: [], 变生: [], 收官: [] };

  for (const rawLine of section.split(/\r?\n/u)) {
    const heading = rawLine.trim().match(/^#{2,4}\s+(.+)$/u);
    if (heading) {
      const title = heading[1].trim();
      if (/初探/u.test(title)) {
        currentAct = '初探';
        continue;
      }
      if (/变生/u.test(title)) {
        currentAct = '变生';
        continue;
      }
      if (/收官/u.test(title)) {
        currentAct = '收官';
        continue;
      }
    }
    if (currentAct) buffers[currentAct].push(rawLine);
  }

  for (const key of ['初探', '变生', '收官'] as const) {
    const text = buffers[key].join('\n').trim();
    if (text) acts[key] = text;
  }
  return acts;
}

export function formatKernelAsMarkdown(kernel: StoryKernel): string {
  const parsed = StoryKernelSchema.parse(kernel);
  const parts = [
    `# 戏核\n${parsed.戏核}`,
    `# 位格与同行戏位\n${parsed.位格与同行戏位}`,
    `# 人物算盘\n${parsed.人物算盘
      .map(item => `- ${item.人物}｜算盘：${item.算盘}｜软肋与筹码：${item.软肋与筹码}`)
      .join('\n')}`,
    `# 三幕脉络\n## 初探\n${parsed.三幕脉络.初探}\n\n## 变生\n${parsed.三幕脉络.变生}\n\n## 收官\n${parsed.三幕脉络.收官}`,
    `# 落幕契约\n${parsed.落幕契约
      .map(item => `- ${item.方向}｜条件与代价：${item.条件与代价}｜变动结果：${item.变动结果}`)
      .join('\n')}`,
  ];
  if (parsed.前置余响?.length) {
    parts.push(`# 前置余响\n${parsed.前置余响.map(item => `- ${item}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

export function parseStructuredManuscript(
  markdown: string,
): Partial<{ kernel: StoryKernel; lead: string; goal: string; step: string; companionHint: string }> {
  const normalized = markdown.replace(/^\uFEFF/u, '').trim();
  if (!normalized) return {};

  type SectionKey =
    | '戏核'
    | '位格与同行戏位'
    | '人物算盘'
    | '三幕脉络'
    | '落幕契约'
    | '前置余响'
    | 'lead'
    | 'goal'
    | 'step'
    | 'companionHint';

  const classifyHeading = (title: string): SectionKey | null => {
    const clean = stripMarkdownDecorators(title).replace(/\s+/gu, '');
    if (/^(?:核心)?戏核(?:矛盾)?$/u.test(clean)) return '戏核';
    if (/^(?:位格与同行戏位|同行戏位|位格与同行)$/u.test(clean)) return '位格与同行戏位';
    if (/^(?:人物算盘|人物账本|关键人物)$/u.test(clean)) return '人物算盘';
    if (/^(?:三幕脉络|三幕结构|剧情脉络)$/u.test(clean)) return '三幕脉络';
    if (/^(?:落幕契约|结局契约|落幕方向)$/u.test(clean)) return '落幕契约';
    if (/^前置余响$/u.test(clean)) return '前置余响';
    if (/^(?:此行)?缘起$/u.test(clean)) return 'lead';
    if (/^(?:远望|此行)?所求$/u.test(clean)) return 'goal';
    if (/^(?:入手方式|入手第一步|入手|起手)$/u.test(clean)) return 'step';
    if (/^(?:同行建议|同行提示|推荐同行)$/u.test(clean)) return 'companionHint';
    return null;
  };

  const sections: Partial<Record<SectionKey, string[]>> = {};
  let currentKey: SectionKey | null = null;
  for (const rawLine of normalized.split(/\r?\n/u)) {
    const heading = rawLine.trim().match(/^#\s+(.+)$/u);
    if (heading) {
      currentKey = classifyHeading(heading[1]);
      if (currentKey && !sections[currentKey]) sections[currentKey] = [];
      continue;
    }
    if (currentKey) {
      sections[currentKey]!.push(rawLine);
    }
  }

  const readSection = (key: SectionKey) => sections[key]?.join('\n').trim() ?? '';
  const result: Partial<{ kernel: StoryKernel; lead: string; goal: string; step: string; companionHint: string }> = {};

  const lead = readSection('lead');
  const goal = readSection('goal');
  const step = readSection('step');
  const companionHint = readSection('companionHint');
  if (lead) result.lead = lead;
  if (goal) result.goal = goal;
  if (step) result.step = step;
  if (companionHint) result.companionHint = companionHint;

  const core = readSection('戏核');
  const standing = readSection('位格与同行戏位');
  const npcs = parseNpcEntries(readSection('人物算盘'));
  const acts = parseThreeActs(readSection('三幕脉络'));
  const outcomes = parseOutcomeEntries(readSection('落幕契约'));
  const echoesRaw = readSection('前置余响');
  const echoes = echoesRaw
    ? echoesRaw
        .split(/\r?\n/u)
        .map(line => line.trim().replace(/^(?:[-*+]|\d+[.、)])\s+/u, '').trim())
        .filter(Boolean)
    : undefined;

  const candidate = {
    戏核: core,
    位格与同行戏位: standing,
    人物算盘: npcs,
    三幕脉络: {
      初探: acts.初探 ?? '',
      变生: acts.变生 ?? '',
      收官: acts.收官 ?? '',
    },
    落幕契约: outcomes,
    ...(echoes?.length ? { 前置余响: echoes } : {}),
  };

  const parsedKernel = StoryKernelSchema.safeParse(candidate);
  if (parsedKernel.success) {
    result.kernel = parsedKernel.data;
  }

  return result;
}

const SnapshotSchema = z.object({
  format: z.union([z.literal('dhl-authored-story-v1'), z.literal('dhl-authored-story-v2')]),
  repository: z.string(),
  story: CloudStorySchema,
});

const KernelSnapshotSchema = z.object({
  format: z.literal('dhl-journey-kernel-v2'),
  meta: z
    .object({
      name: z.string().optional(),
      tone: z.string().optional(),
      length: z.string().optional(),
      companions: z.array(z.string()).optional(),
    })
    .optional(),
  kernel: StoryKernelSchema,
});

export function createStorySnapshot(story: CloudStory): string {
  const parsed = CloudStorySchema.parse(story);
  return JSON.stringify({
    format: 'dhl-authored-story-v1',
    repository: STORY_REPOSITORY_URL,
    story: parsed,
  });
}

export function readStorySnapshot(plan: string | undefined): CloudStory | undefined {
  if (!plan?.includes('"dhl-authored-story-v')) return undefined;
  try {
    const result = SnapshotSchema.safeParse(JSON.parse(plan));
    return result.success ? result.data.story : undefined;
  } catch {
    return undefined;
  }
}

export function createKernelSnapshot(
  kernel: StoryKernel,
  meta?: { name?: string; tone?: string; length?: string; companions?: string[] },
): string {
  const parsed = StoryKernelSchema.parse(kernel);
  const cleanMeta = meta
    ? {
        ...(meta.name ? { name: meta.name } : {}),
        ...(meta.tone ? { tone: meta.tone } : {}),
        ...(meta.length ? { length: meta.length } : {}),
        ...(meta.companions?.length ? { companions: [...meta.companions] } : {}),
      }
    : undefined;
  return JSON.stringify({
    format: 'dhl-journey-kernel-v2',
    ...(cleanMeta && Object.keys(cleanMeta).length ? { meta: cleanMeta } : {}),
    kernel: parsed,
  });
}

export function readKernelSnapshot(plan: string | undefined): StoryKernel | undefined {
  if (!plan?.trim()) return undefined;
  if (plan.includes('"dhl-journey-kernel-v2"')) {
    try {
      const parsed = KernelSnapshotSchema.safeParse(JSON.parse(plan));
      if (parsed.success) return parsed.data.kernel;
    } catch {
      // fall through
    }
  }
  const authored = readStorySnapshot(plan);
  if (authored?.kernel) return authored.kernel;
  if (authored?.blueprint) return parseStructuredManuscript(authored.blueprint).kernel;
  return undefined;
}
