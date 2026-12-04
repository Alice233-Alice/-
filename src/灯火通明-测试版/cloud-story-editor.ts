import { onScopeDispose, ref } from 'vue';
import {
  CloudStorySchema,
  emptyStoryKernel,
  emptyStoryLibrary,
  formatKernelAsMarkdown,
  loadEditableStories,
  parseStructuredManuscript,
  publishStoryLibrary,
  STORY_LIBRARY_LIMIT,
  StoryKernelSchema,
  type CloudStory,
  type StoryDraft,
  type StoryKernel,
  type StoryLibrary,
} from './cloud-stories';

export type { StoryDraft } from './cloud-stories';

function cloneKernel(kernel: StoryKernel): StoryKernel {
  return {
    戏核: kernel.戏核,
    位格与同行戏位: kernel.位格与同行戏位,
    人物算盘: kernel.人物算盘.map(item => ({ ...item })),
    三幕脉络: { ...kernel.三幕脉络 },
    落幕契约: kernel.落幕契约.map(item => ({ ...item })),
    ...(kernel.前置余响 ? { 前置余响: [...kernel.前置余响] } : {}),
  };
}

export function newStoryDraft(mode: 'kernel' | 'free' = 'free'): StoryDraft {
  return {
    id: 'story_' + crypto.randomUUID().replaceAll('-', ''),
    revision: 0,
    name: '',
    genresText: '',
    length: '短篇',
    lead: '',
    goal: '',
    step: '',
    blueprint: '',
    companionHint: '',
    mode,
    ...(mode === 'kernel' ? { kernel: emptyStoryKernel() } : {}),
  };
}

/** 每个管理窗口独享会话；关闭或卸载窗口时清除凭证并丢弃迟到结果。 */
export function useCloudStoryEditor(onPublished: (library: StoryLibrary) => void, fetcher: typeof fetch = fetch) {
  const token = ref('');
  const editMode = ref<'kernel' | 'free'>('free');
  const draft = ref<StoryDraft>(newStoryDraft());
  const library = ref(emptyStoryLibrary());
  const sha = ref<string | null>(null);
  const loaded = ref(false);
  const busy = ref(false);
  const error = ref('');
  const notice = ref('');
  const commitUrl = ref('');
  const removalId = ref('');
  const preview = ref(false);
  let disposed = false;
  let controller: AbortController | undefined;

  const ensureDraftKernel = (): StoryKernel => {
    if (!draft.value.kernel) {
      draft.value.kernel = emptyStoryKernel();
    }
    return draft.value.kernel;
  };

  const run = async <T>(operation: (signal: AbortSignal) => Promise<T>, receive: (result: T) => void) => {
    if (busy.value || disposed) return false;
    const current = new AbortController();
    controller = current;
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
      const result = await operation(current.signal);
      if (disposed || current.signal.aborted) return false;
      receive(result);
      return true;
    } catch (cause) {
      if (!disposed && !current.signal.aborted) {
        error.value = cause instanceof Error ? cause.message : '操作未完成，编辑内容已保留，请重试。';
      }
      return false;
    } finally {
      if (!disposed) busy.value = false;
      if (controller === current) controller = undefined;
    }
  };

  const load = () =>
    run(
      signal => loadEditableStories(token.value, signal, fetcher),
      result => {
        library.value = result.library;
        sha.value = result.sha;
        loaded.value = true;
        removalId.value = '';
        notice.value = '云端版本已载入。当前编辑内容继续保留，可在下方选择文稿进行核对。';
      },
    );

  const edit = (story: CloudStory) => {
    if (busy.value) return;
    const { genres, kernel, companionHint, ...fields } = story;
    const mode: 'kernel' | 'free' = kernel ? 'kernel' : 'free';
    editMode.value = mode;
    draft.value = {
      ...fields,
      genresText: genres.join('、'),
      companionHint: companionHint ?? '',
      mode,
      ...(kernel ? { kernel: cloneKernel(kernel) } : {}),
    };
    removalId.value = '';
    preview.value = false;
    error.value = '';
    notice.value = '';
  };

  const create = () => {
    if (busy.value) return;
    draft.value = newStoryDraft(editMode.value);
    removalId.value = '';
    preview.value = false;
    error.value = '';
    notice.value = '';
  };

  const applyExternalDraft = (incoming: StoryDraft) => {
    if (busy.value) return;
    const mode: 'kernel' | 'free' = incoming.mode ?? (incoming.kernel ? 'kernel' : 'free');
    editMode.value = mode;
    draft.value = {
      ...incoming,
      companionHint: incoming.companionHint ?? '',
      mode,
      ...(incoming.kernel ? { kernel: cloneKernel(incoming.kernel) } : {}),
    };
    if (mode === 'kernel') ensureDraftKernel();
    removalId.value = '';
    preview.value = false;
    error.value = '';
    notice.value = '已从寻途提案载入草稿，可继续润色并载入云端版本后发布。';
  };

  const publish = async () => {
    if (!loaded.value) {
      error.value = '请先载入云端版本，再发布文稿。';
      return false;
    }
    let validatedKernel: StoryKernel | undefined;
    let blueprintText = draft.value.blueprint;
    if (editMode.value === 'kernel') {
      const kernelParsed = StoryKernelSchema.safeParse(draft.value.kernel);
      if (!kernelParsed.success) {
        error.value = '请补全五维剧本内核（戏核、位格与同行戏位、人物算盘、三幕脉络及落幕契约），并检查各栏字数。';
        return false;
      }
      validatedKernel = kernelParsed.data;
      if (!blueprintText.trim()) {
        blueprintText = formatKernelAsMarkdown(validatedKernel);
        draft.value.blueprint = blueprintText;
      }
    }
    const previous = library.value.stories.find(story => story.id === draft.value.id);
    const companionHint = draft.value.companionHint?.trim() || undefined;
    const parsed = CloudStorySchema.safeParse({
      id: draft.value.id,
      name: draft.value.name,
      length: draft.value.length,
      lead: draft.value.lead,
      goal: draft.value.goal,
      step: draft.value.step,
      blueprint: blueprintText,
      ...(companionHint ? { companionHint } : {}),
      ...(validatedKernel ? { kernel: validatedKernel } : {}),
      genres: draft.value.genresText
        .split(/[、,，]/u)
        .map(text => text.trim())
        .filter(Boolean),
      revision: Math.max(previous?.revision ?? 0, draft.value.revision) + 1,
    });
    if (!parsed.success) {
      error.value = '请填写名称、题材、简介、目标、入手方式及幕后蓝图，并检查各栏字数。';
      return false;
    }
    const story = parsed.data;
    const nextStories = [...library.value.stories.filter(item => item.id !== story.id), story];
    const next: StoryLibrary = {
      formatVersion: 1,
      stories: nextStories,
    };
    return run(
      signal => publishStoryLibrary(next, sha.value, token.value, signal, fetcher),
      result => {
        library.value = next;
        sha.value = result.sha;
        draft.value.revision = story.revision;
        commitUrl.value = result.commitUrl;
        notice.value = '故事已发布。玩家可刷新故事库查看，公开读取地址的缓存更新可能稍有延迟。';
        onPublished(next);
      },
    );
  };

  const withdraw = (id: string) => {
    if (!loaded.value || removalId.value !== id || !library.value.stories.some(story => story.id === id)) {
      return Promise.resolve(false);
    }
    const remaining = library.value.stories.filter(story => story.id !== id);
    const next: StoryLibrary = {
      formatVersion: 1,
      stories: remaining,
    };
    return run(
      signal => publishStoryLibrary(next, sha.value, token.value, signal, fetcher),
      result => {
        library.value = next;
        sha.value = result.sha;
        commitUrl.value = result.commitUrl;
        removalId.value = '';
        notice.value = '故事已下架，玩家已经保存的行旅继续保留。';
        onPublished(next);
      },
    );
  };

  const importManuscript = async (file: File) => {
    if (busy.value || disposed) return;
    error.value = '';
    if (!/\.(?:md|txt)$/iu.test(file.name)) {
      error.value = '请选择 Markdown 或 TXT 文稿。';
      return;
    }
    if (file.size > STORY_LIBRARY_LIMIT) {
      error.value = '文稿超过 1 MB，请缩减后重新导入。当前编辑内容已保留。';
      return;
    }
    try {
      const text = (await file.text()).replace(/^\uFEFF/u, '').trim();
      if (disposed) return;
      if (!text) throw new Error('文稿内容为空，请检查文件。');
      draft.value.blueprint = text;
      const structured = parseStructuredManuscript(text);
      if (structured.lead && !draft.value.lead.trim()) draft.value.lead = structured.lead;
      if (structured.goal && !draft.value.goal.trim()) draft.value.goal = structured.goal;
      if (structured.step && !draft.value.step.trim()) draft.value.step = structured.step;
      if (structured.companionHint && !draft.value.companionHint?.trim()) {
        draft.value.companionHint = structured.companionHint;
      }
      if (structured.kernel) {
        draft.value.kernel = cloneKernel(structured.kernel);
        draft.value.mode = 'kernel';
        editMode.value = 'kernel';
        notice.value = '已导入文稿并自动拆解为五维剧本内核，请补全展示资料并预览后发布。';
      } else {
        notice.value = '幕后文稿已导入，请补全展示资料并预览后发布。';
      }
    } catch (cause) {
      if (!disposed) error.value = cause instanceof Error ? cause.message : '文稿读取失败，请重新选择文件。';
    }
  };

  const close = () => {
    disposed = true;
    token.value = '';
    controller?.abort();
    controller = undefined;
    busy.value = false;
  };
  onScopeDispose(close);

  return {
    token,
    editMode,
    draft,
    library,
    loaded,
    busy,
    error,
    notice,
    commitUrl,
    removalId,
    preview,
    ensureDraftKernel,
    applyExternalDraft,
    load,
    edit,
    create,
    publish,
    withdraw,
    importManuscript,
    close,
  };
}
