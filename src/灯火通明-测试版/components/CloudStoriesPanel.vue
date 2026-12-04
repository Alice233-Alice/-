<template>
  <div class="cloud-stories" aria-label="云端故事">
    <header class="cloud-toolbar">
      <p>翻阅云端藏书奇谭，挑一篇亲历其间，或在工坊中自拟五维剧本发布共享。</p>
      <div class="cloud-actions">
        <button type="button" class="toolbar-btn" :disabled="loading" @click="refresh">
          <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': loading }"></i>
          {{ loading ? '正在读取……' : '刷新故事库' }}
        </button>
        <button type="button" class="toolbar-btn accent-btn" :aria-expanded="managing" @click="managing = !managing">
          <i class="fa-solid fa-pen-nib"></i>{{ managing ? '收起故事工坊' : '故事管理工坊' }}
        </button>
      </div>
    </header>
    <CloudStoryManager v-if="managing" @close="managing = false" @published="receivePublished" />
    <p v-if="error" class="cloud-error" role="alert">{{ error }}</p>
    <p v-if="loading" class="cloud-note" role="status">正在翻阅云端藏书……</p>
    <p v-else-if="loaded && !library.stories.length" class="cloud-note">藏书阁暂时留白，日后再来看看，或点开上方工坊自行编撰。</p>
    <div v-if="library.stories.length" class="cloud-grid">
      <article v-for="story in library.stories" :key="story.id" class="cloud-story">
        <div class="story-slip-top">
          <span class="story-genres">{{ story.genres.join(' · ') }}</span>
          <div class="story-badges">
            <span class="story-length-badge">{{ story.length }}</span>
            <span v-if="story.kernel" class="story-kernel-badge">五维剧本</span>
          </div>
        </div>
        <h3>{{ story.name }}</h3>
        <p v-if="story.companionHint" class="story-companion-hint">
          <i class="fa-solid fa-user-group"></i><span>同行相性：{{ story.companionHint }}</span>
        </p>
        <p class="story-lead">{{ story.lead }}</p>
        <p class="story-goal"><span>远望所求</span>{{ story.goal }}</p>
        <p class="story-step"><span>起手动作</span>{{ story.step }}</p>
        <footer class="story-footer">
          <small v-if="savedStory(story)" class="story-saved">
            <i class="fa-solid fa-bookmark"></i>已存入行旅 · {{ savedStory(story)?.状态 }}
          </small>
          <button
            type="button"
            class="story-launch"
            :disabled="journeys.disabled"
            @click="journeys.chooseStory(story)"
          >
            {{ savedStory(story) ? '翻开此篇' : '由此启程' }}<i class="fa-solid fa-angle-right"></i>
          </button>
        </footer>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onScopeDispose, ref, watch } from 'vue';
import CloudStoryManager from './CloudStoryManager.vue';
import {
  cloudJourneyId,
  emptyStoryLibrary,
  loadPublicStories,
  type CloudStory,
  type StoryLibrary,
} from '../cloud-stories';
import { useJourneyStore } from '../stores/journey-store';

const journeys = useJourneyStore();
const library = ref(emptyStoryLibrary());
const loading = ref(false);
const loaded = ref(false);
const error = ref('');
const managing = ref(Boolean(journeys.pendingWorkshopDraft));
let controller: AbortController | undefined;

watch(
  () => journeys.pendingWorkshopDraft,
  draft => {
    if (draft) managing.value = true;
  },
  { immediate: true },
);

const savedStory = (story: CloudStory) => journeys.archive.旅程[cloudJourneyId(story.id)];
const refresh = async () => {
  controller?.abort();
  const current = new AbortController();
  controller = current;
  loading.value = true;
  error.value = '';
  try {
    const result = await loadPublicStories(current.signal);
    if (current.signal.aborted) return;
    library.value = result;
    loaded.value = true;
  } catch (cause) {
    if (!current.signal.aborted) error.value = cause instanceof Error ? cause.message : '故事暂时未载入，请重试。';
  } finally {
    if (controller === current) loading.value = false;
  }
};
const receivePublished = (next: StoryLibrary) => {
  controller?.abort();
  library.value = next;
  loaded.value = true;
  loading.value = false;
  error.value = '';
};
onMounted(refresh);
onScopeDispose(() => controller?.abort());
</script>

<style scoped lang="scss">
.cloud-stories {
  margin-top: 16px;
  min-width: 0;
}
.cloud-toolbar,
.cloud-actions,
.story-slip-top,
.story-badges,
.story-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
}
.cloud-toolbar {
  justify-content: space-between;
  padding: 12px 14px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--surface-inset) 52%, transparent);
}
.cloud-toolbar p,
.cloud-note {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.85;
}
.toolbar-btn,
.story-launch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 13px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    color 0.16s ease;
}
.accent-btn,
.story-launch {
  border-color: color-mix(in srgb, var(--gold) 42%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 6%, transparent);
  color: var(--gold);
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button:hover:not(:disabled) {
  background: var(--button-hover);
  border-color: color-mix(in srgb, var(--gold) 55%, var(--line-strong));
}
button:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
}
.cloud-note,
.cloud-error {
  margin-top: 14px;
  line-height: 1.9;
}
.cloud-error {
  color: var(--semantic-danger);
  font-size: 13px;
}
.cloud-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}
.cloud-story {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
  padding: 18px 16px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    radial-gradient(circle at 96% 6%, color-mix(in srgb, var(--gold) 10%, transparent), transparent 46%),
    linear-gradient(155deg, color-mix(in srgb, var(--gold) 5%, transparent), transparent 55%),
    var(--choice-surface, color-mix(in srgb, var(--surface-inset) 65%, transparent));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 50%, transparent);
  overflow-wrap: anywhere;
}
.story-slip-top {
  justify-content: space-between;
}
.story-genres {
  color: var(--gold-soft);
  font-size: 11.5px;
  letter-spacing: 0.08em;
}
.story-length-badge,
.story-kernel-badge {
  padding: 2px 8px;
  border-radius: var(--radius-pill, 999px);
  font-size: 11px;
  line-height: 1.45;
}
.story-length-badge {
  border: 1px solid color-mix(in srgb, var(--gold) 30%, var(--line-subtle));
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  color: var(--gold);
}
.story-kernel-badge {
  border: 1px solid color-mix(in srgb, var(--jade) 32%, var(--line-subtle));
  background: color-mix(in srgb, var(--jade) 8%, transparent);
  color: var(--jade);
}
.cloud-story h3,
.cloud-story p {
  margin: 0;
}
.cloud-story h3 {
  padding-bottom: 9px;
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 18%, var(--line-subtle));
  color: var(--text-primary);
  font:
    600 17px 'Noto Serif SC',
    STSong,
    serif;
  letter-spacing: 0.04em;
  line-height: 1.55;
}
.story-companion-hint {
  display: inline-flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 10px;
  border: 1px solid color-mix(in srgb, var(--jade) 28%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--jade) 7%, transparent);
  color: var(--jade);
  font-size: 12px;
  line-height: 1.65;
}
.story-companion-hint i {
  margin-top: 3px;
  flex-shrink: 0;
}
.story-lead,
.story-step {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.85;
}
.story-goal {
  padding: 9px 11px;
  border-left: 2px solid color-mix(in srgb, var(--gold) 52%, transparent);
  border-radius: 0 var(--radius-sm, 6px) var(--radius-sm, 6px) 0;
  background: color-mix(in srgb, var(--gold) 7%, transparent);
  color: var(--text-primary);
  font-size: 13px;
  line-height: 1.8;
}
.story-goal > span,
.story-step > span {
  margin-right: 8px;
  color: var(--gold-soft);
  font-size: 11.5px;
  letter-spacing: 0.06em;
}
.story-footer {
  margin-top: auto;
  padding-top: 8px;
  justify-content: space-between;
}
.story-saved {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--jade-soft, var(--text-secondary));
  font-size: 11.5px;
}
.story-launch {
  margin-left: auto;
}
@media (max-width: 680px) {
  .cloud-grid {
    grid-template-columns: 1fr;
  }
}
@media (pointer: coarse) {
  .toolbar-btn,
  .story-launch {
    min-height: 44px;
  }
}
</style>
