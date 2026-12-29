<template>
  <section
    class="story-reader"
    :class="{ streaming: isStoryGenerating, 'creator-embedded': showEmbeddedCreator }"
    :data-reader-message-id="storyMessageId"
  >
    <div v-if="showEmbeddedCreator" class="embedded-creator-stage">
      <OpeningCreatorWorkbench
        :can-return-to-story="hasStampedCustomNarrative"
        :embedded="true"
        @applied="handleCreatorApplied"
        @close-to-story="forceReopenCreator = false"
        @open-expert="emit('open-preset')"
      />
    </div>

    <template v-else>
    <div class="turn-context-bar">
      <template v-if="userPrompt">
        <button
          type="button"
          class="turn-prompt-trigger"
          :aria-expanded="contextPanel === 'prompt'"
          title="查看本回完整起念"
          @click="toggleContext('prompt')"
        >
          <i class="fa-solid fa-feather-pointed"></i>
          <span class="turn-context-label">本回起念</span>
          <span class="turn-prompt-preview">{{ userPromptPreview }}</span>
        </button>
        <button
          v-if="!isStoryGenerating && pseudo.storyFloorUserMessageId >= 0 && storyMessageId >= 0"
          type="button"
          class="turn-prompt-edit"
          title="修改本回输入"
          :disabled="!pseudo.canEditUserMessage || editingInput"
          @click="startInputEdit"
        >
          <i class="fa-solid fa-pen"></i><span>{{ editingInput ? '编辑中' : '修改' }}</span>
        </button>
      </template>
      <div v-else class="turn-intro-badge">
        <i class="fa-solid fa-scroll"></i>
        <span>第 {{ storyOrdinal }} 回 · 序章开篇</span>
      </div>

      <div class="turn-bar-actions">
        <button
          v-if="canReopenCreator"
          type="button"
          class="turn-reopen-creator-btn"
          title="重新展开山海入世命册微调开局一"
          @click="forceReopenCreator = true"
        >
          <span class="reopen-spark" aria-hidden="true">✦</span>
          <span>重展命册</span>
        </button>
        <button
          type="button"
          class="turn-reroll-btn"
          title="重新推演本回正文"
          :disabled="!pseudo.canReroll"
          @click="pseudo.reroll()"
        >
          <i class="fa-solid fa-rotate-right"></i>
          <span>重演</span>
        </button>
        <button
          type="button"
          class="turn-raw-btn"
          title="查看与编辑本回原文"
          :disabled="!pseudo.canEditMessage"
          @click="emit('open-editor')"
        >
          <i class="fa-solid fa-pen-to-square"></i>
          <span>原文</span>
        </button>
      </div>
    </div>

    <InlineInputEditor
      v-if="editingInput && pseudo.storyFloorUserMessageId >= 0 && storyMessageId >= 0"
      :content="userPrompt"
      :user-message-id="pseudo.storyFloorUserMessageId"
      :assistant-message-id="storyMessageId"
      variant="bar"
      @cancel="finishInputEdit"
      @saved="finishInputEdit"
    />

    <button
      v-if="contextPanel === 'prompt'"
      type="button"
      class="context-scrim"
      aria-label="关闭回合脉络"
      @click="contextPanel = null"
    ></button>
    <section v-if="contextPanel === 'prompt'" class="context-popover" role="dialog" aria-label="本回起念">
      <header class="context-popover-header">
        <span>
          <i class="fa-solid fa-feather-pointed"></i>
          本回起念
        </span>
        <button type="button" title="关闭" aria-label="关闭" @click="contextPanel = null">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </header>
      <!-- 酒馆格式化接口已完成与原生楼层相同的 HTML 处理。 -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="context-popover-copy" v-html="userPromptHtml"></div>
    </section>

    <div class="story-layout" :class="{ 'with-portrait': showPortrait }">
      <ScenePortraitRail v-if="showPortrait" class="story-portrait" />

      <div class="story-scroll-shell">
        <div
          ref="scrollRef"
          class="story-scroll"
          :data-following="isFollowingStream"
          tabindex="0"
          @scroll="handleStreamScroll"
          @wheel.passive="handleStreamWheel"
          @keydown="handleStreamKeydown"
          @touchstart.passive="handleStoryTouchStart"
          @touchmove.passive="handleStreamTouchMove"
          @touchend.passive="handleStreamTouchEnd"
          @touchcancel.passive="handleStreamTouchEnd"
          @pointerdown.passive="handleStoryPointerDown"
          @pointerup.passive="handleStreamPointerUp"
          @pointercancel.passive="handleStreamPointerUp"
        >
          <div class="story-sheet">
            <div v-if="isStoryGenerating && !pseudo.streamText && !pseudo.liveReasoning" class="story-waiting">
              <i class="fa-solid fa-feather-pointed"></i>
              <span>气机正在汇聚，等待第一缕回响……</span>
            </div>
            <StoryTurnBody
              v-else
              variant="page"
              :view="turnView"
              :message-id="storyMessageId"
              :reasoning-open="contextPanel === 'reasoning'"
              :variable-open="contextPanel === 'variable'"
              :reasoning-streaming="liveReasoningStreaming"
              :reasoning-duration-text="reasoningTime"
              :reasoning-editable="!isStoryGenerating && pseudo.storyFloorReasoningEditable"
              :recovery-raw-message="currentRawMessage"
              :recovery-notice="pseudo.storyFloorNotice"
              :show-inline-affairs="!isStoryGenerating"
              @toggle-reasoning="toggleContext('reasoning')"
              @toggle-variable="toggleContext('variable')"
            />
          </div>
        </div>
        <button
          v-if="isStoryGenerating && !isFollowingStream"
          type="button"
          class="resume-stream-follow"
          title="回到最新生成内容"
          @click="resumeStreamFollow(!appearance.preferences.reduceMotion)"
        >
          <i class="fa-solid fa-arrow-down"></i>
          <span>跟随最新</span>
        </button>
      </div>
    </div>

    <div v-if="isStoryGenerating" class="stream-status">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>{{ generationLabel }}</span>
    </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { formatDurationSeconds } from '../action-text';
import { buildStoryTurnView, cleanUserActionPreview } from '../composables/use-story-turn-view';
import { useStreamFollow } from '../composables/use-stream-follow';
import { formatMessageHtml, stripStructuredBlocks } from '../message-content';
import { hasCustomOpeningNarrative, isCustomOpeningMessage } from '../opening-creator';
import { restoreReadingPosition, type ReadingPosition } from '../reading-position';
import { useDataStore, usePseudoLayerStore, useThemeStore } from '../store';
import InlineInputEditor from './InlineInputEditor.vue';
import OpeningCreatorWorkbench from './OpeningCreatorWorkbench.vue';
import ScenePortraitRail from './ScenePortraitRail.vue';
import StoryTurnBody from './StoryTurnBody.vue';

let lastConsumedCreatorNonce = 0;

const props = defineProps<{
  immersive?: boolean;
  mobileLayout?: boolean;
  initialPosition?: ReadingPosition | null;
  creatorOpenNonce?: number;
}>();
const emit = defineEmits<{
  (event: 'open-editor'): void;
  (event: 'opening-applied'): void;
  (event: 'open-preset'): void;
}>();
let pendingInitialPosition = props.initialPosition?.view === 'story' ? props.initialPosition : null;
const pseudo = usePseudoLayerStore();
const data = useDataStore();
const appearance = useThemeStore();
const scrollRef = ref<HTMLElement>();
const {
  isFollowing: isFollowingStream,
  isUserInteracting: isInteractingWithStory,
  handleScroll: handleStreamScroll,
  handleWheel: handleStreamWheel,
  handleKeydown: handleStreamKeydown,
  handleTouchStart: handleStreamTouchStart,
  handleTouchMove: handleStreamTouchMove,
  handleTouchEnd: handleStreamTouchEnd,
  handlePointerDown: handleStreamPointerDown,
  handlePointerUp: handleStreamPointerUp,
  queueFollow: queueStreamFollow,
  resumeFollowing: resumeStreamFollow,
  pauseFollowing: pauseStreamFollow,
} = useStreamFollow(scrollRef);
type ContextPanel = 'prompt' | 'reasoning' | 'variable';

const contextPanel = ref<ContextPanel | null>(null);
const editingInput = ref(false);
const storyOrdinal = computed(() => pseudo.view.histories?.story.index || pseudo.view.index || 1);
const showPortrait = computed(
  () => !props.immersive && !props.mobileLayout && appearance.preferences.showPortraitRail && data.hasGalleryCards,
);

const storyMessageId = computed(() =>
  pseudo.storyFloorMessageId >= 0 ? pseudo.storyFloorMessageId : pseudo.view.selectedMessageId,
);
const isStoryGenerating = computed(() => pseudo.isGenerating);
const floorSyncNonce = ref(0);
const forceReopenCreator = ref(false);

const readFloorZeroFallback = (): string => {
  try {
    const g = globalThis as Record<string, any>;
    return String(g.getChatMessages?.(0)?.[0]?.message ?? '');
  } catch {
    return '';
  }
};

const latestFloorId = computed(() => {
  void floorSyncNonce.value;
  void pseudo.view.revision;
  if (pseudo.view.latestMessageId >= 0) return pseudo.view.latestMessageId;
  try {
    const g = globalThis as Record<string, any>;
    const id = Number(g.getLastMessageId?.());
    return Number.isFinite(id) ? id : -1;
  } catch {
    return -1;
  }
});

const floorZeroRawMessage = computed(() => {
  void floorSyncNonce.value;
  void pseudo.view.revision;
  void props.creatorOpenNonce;
  if (storyMessageId.value > 0) return '';
  return pseudo.storyFloorMessage || readFloorZeroFallback();
});

const isOnlyFloorZero = computed(() => latestFloorId.value <= 0);
const isCustomOpeningFloor = computed(
  () => storyMessageId.value <= 0 && isCustomOpeningMessage(floorZeroRawMessage.value),
);
const hasStampedCustomNarrative = computed(
  () => isCustomOpeningFloor.value && hasCustomOpeningNarrative(floorZeroRawMessage.value),
);
const showEmbeddedCreator = computed(() => {
  if (isStoryGenerating.value) return false;
  if (!isCustomOpeningFloor.value) return false;
  if (!hasStampedCustomNarrative.value) return true;
  return forceReopenCreator.value && isOnlyFloorZero.value;
});
const canReopenCreator = computed(
  () =>
    !showEmbeddedCreator.value &&
    !isStoryGenerating.value &&
    isCustomOpeningFloor.value &&
    hasStampedCustomNarrative.value &&
    isOnlyFloorZero.value,
);

const handleCreatorApplied = () => {
  forceReopenCreator.value = false;
  floorSyncNonce.value += 1;
  emit('opening-applied');
};

const displayedStreamText = ref('');
let pendingStreamText = '';
let streamRenderTimer: number | undefined;
let lastStreamRenderAt = 0;

const streamRenderInterval = (length: number) => {
  if (length >= 8000) return 360;
  if (length >= 2000) return 260;
  return 180;
};

const cancelStreamRender = () => {
  if (streamRenderTimer === undefined) return;
  window.clearTimeout(streamRenderTimer);
  streamRenderTimer = undefined;
};

const commitPendingStream = () => {
  streamRenderTimer = undefined;
  if (!isStoryGenerating.value || isInteractingWithStory.value) return;
  if (displayedStreamText.value === pendingStreamText) return;
  displayedStreamText.value = pendingStreamText;
  lastStreamRenderAt = performance.now();
  queueStreamFollow();
};

const scheduleStreamRender = (immediate = false) => {
  if (!isStoryGenerating.value || isInteractingWithStory.value) return;
  if (displayedStreamText.value === pendingStreamText) return;
  if (immediate) {
    cancelStreamRender();
    commitPendingStream();
    return;
  }
  if (streamRenderTimer !== undefined) return;
  const interval = streamRenderInterval(pendingStreamText.length);
  const elapsed = performance.now() - lastStreamRenderAt;
  streamRenderTimer = window.setTimeout(commitPendingStream, Math.max(0, interval - elapsed));
};

const handleStoryTouchStart = (event: TouchEvent) => {
  cancelStreamRender();
  handleStreamTouchStart(event);
};

const handleStoryPointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'touch' || event.pointerType === 'pen') cancelStreamRender();
  handleStreamPointerDown(event);
};

const currentRawMessage = computed(() =>
  isStoryGenerating.value ? displayedStreamText.value : pseudo.storyFloorMessage,
);
const turnView = computed(() =>
  buildStoryTurnView({
    rawMessage: currentRawMessage.value,
    messageId: storyMessageId.value,
    nativeReasoning: isStoryGenerating.value ? pseudo.liveReasoning : pseudo.storyFloorReasoning,
    reasoningEditable: pseudo.storyFloorReasoningEditable,
    reasoningAppearance: appearance.preferences.reasoningAppearance,
    generationNotice: pseudo.storyFloorNotice,
    streaming: isStoryGenerating.value,
  }),
);
const storyHtml = computed(() => turnView.value.storyHtml);

watch(
  [storyHtml, storyMessageId],
  () => {
    const saved = pendingInitialPosition;
    if (!saved || !storyHtml.value || saved.messageId !== storyMessageId.value) return;
    void nextTick(() => {
      const element = scrollRef.value;
      if (!element || !pendingInitialPosition) return;
      if (saved.following) resumeStreamFollow(false);
      else {
        pauseStreamFollow();
        if (!restoreReadingPosition(element, saved)) element.scrollTop = saved.top;
      }
      pendingInitialPosition = null;
    });
  },
  { immediate: true },
);

const userPrompt = computed(() =>
  (isStoryGenerating.value ? pseudo.turnUserMessage : pseudo.storyFloorUserMessage).trim(),
);
const userPromptPreview = computed(() => cleanUserActionPreview(userPrompt.value, true));
const userPromptHtml = computed(() => formatMessageHtml(stripStructuredBlocks(userPrompt.value), storyMessageId.value));
const liveReasoningStreaming = computed(
  () =>
    isStoryGenerating.value &&
    (pseudo.liveReasoningState === 'thinking' || turnView.value.inlineReasoningIncomplete),
);
const reasoningTime = computed(() => {
  const duration = isStoryGenerating.value ? pseudo.reasoningDuration : pseudo.storyFloorReasoningDuration;
  return duration ? formatDurationSeconds(duration) : '';
});

const toggleContext = (panel: ContextPanel) => {
  contextPanel.value = contextPanel.value === panel ? null : panel;
};

const startInputEdit = () => {
  if (pseudo.storyFloorUserMessageId < 0 || storyMessageId.value < 0) return;
  contextPanel.value = null;
  editingInput.value = true;
};
const finishInputEdit = () => {
  editingInput.value = false;
};

const closeContextOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    contextPanel.value = null;
  }
};
const generationLabel = computed(() => pseudo.generationLabel);

watch(
  () => pseudo.liveReasoning,
  () => {
    if (isStoryGenerating.value) queueStreamFollow();
  },
);

watch(
  () => pseudo.streamText,
  text => {
    pendingStreamText = text;
    if (isStoryGenerating.value) scheduleStreamRender(!displayedStreamText.value);
  },
);

watch(isInteractingWithStory, interacting => {
  if (interacting) {
    cancelStreamRender();
    return;
  }
  scheduleStreamRender(true);
});

watch(
  () => pseudo.generationState,
  (next, previous) => {
    if (previous === 'idle' && next !== 'idle') {
      pendingStreamText = '';
      displayedStreamText.value = '';
      lastStreamRenderAt = 0;
      if (contextPanel.value === 'reasoning') contextPanel.value = null;
      if (next === 'preparing' || next === 'generating') resumeStreamFollow(false);
    }
    if (next === 'idle') {
      cancelStreamRender();
      pendingStreamText = '';
      displayedStreamText.value = '';
    }
  },
);

watch(
  () => pseudo.view.selectedMessageId,
  () => {
    contextPanel.value = null;
    editingInput.value = false;
  },
);
watch(
  () => turnView.value.usesOwnDisclosure,
  usesOwnDisclosure => {
    if (usesOwnDisclosure && contextPanel.value === 'reasoning') contextPanel.value = null;
  },
);

watch(
  () => [isCustomOpeningFloor.value, isOnlyFloorZero.value] as const,
  ([isCustom, isFloorZero]) => {
    if (!isCustom || !isFloorZero) {
      forceReopenCreator.value = false;
    }
  },
);

watch(
  () => props.creatorOpenNonce,
  next => {
    if (!next || next === lastConsumedCreatorNonce) return;
    lastConsumedCreatorNonce = next;
    floorSyncNonce.value += 1;
    if (isCustomOpeningFloor.value && isOnlyFloorZero.value) {
      forceReopenCreator.value = true;
      return;
    }
    void nextTick(() => {
      floorSyncNonce.value += 1;
      if (isCustomOpeningFloor.value && isOnlyFloorZero.value) {
        forceReopenCreator.value = true;
      }
    });
  },
  { immediate: true },
);

const floorSyncStops: Array<() => void> = [];
if (typeof eventOn === 'function' && typeof tavern_events !== 'undefined') {
  const bumpFloorSync = () => {
    floorSyncNonce.value += 1;
  };
  for (const ev of [
    tavern_events.MESSAGE_SWIPED,
    tavern_events.MESSAGE_UPDATED,
    tavern_events.MESSAGE_DELETED,
    tavern_events.MESSAGE_RECEIVED,
    tavern_events.CHAT_CHANGED,
  ]) {
    if (ev) floorSyncStops.push(eventOn(ev, bumpFloorSync).stop);
  }
}

onMounted(() => window.addEventListener('keydown', closeContextOnEscape));
onBeforeUnmount(() => {
  cancelStreamRender();
  floorSyncStops.splice(0).forEach(stop => stop());
  window.removeEventListener('keydown', closeContextOnEscape);
});

defineExpose({ scrollElement: scrollRef });
</script>

<style lang="scss" scoped>
.story-reader {
  position: relative;
  min-width: 0;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  isolation: isolate;
  background: var(--reading-veil);
}

.story-reader::before {
  content: '';
  position: absolute;
  z-index: 0;
  inset: 0;
  background: var(--reading-material);
  opacity: 0.72;
  pointer-events: none;
}

.story-reader > * {
  position: relative;
  z-index: 1;
}

.embedded-creator-stage {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.turn-context-bar {
  flex-shrink: 0;
  min-width: 0;
  min-height: 38px;
  display: flex;
  align-items: stretch;
  border-bottom: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--choice-surface) 84%, transparent);
}

.turn-intro-badge {
  flex: 1;
  min-width: 0;
  padding: 0 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 11.5px;

  i {
    color: var(--gold-soft);
  }
}

.turn-bar-actions {
  flex: none;
  margin-left: auto;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.turn-reopen-creator-btn,
.turn-reroll-btn,
.turn-raw-btn {
  height: 26px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-raised) 70%, transparent);
  font: inherit;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.15s ease;

  i {
    color: var(--gold-soft);
    font-size: 10px;
  }

  &:hover:not(:disabled) {
    border-color: var(--line-strong);
    color: var(--gold);
    background: var(--button-hover);

    i {
      color: var(--gold);
    }
  }

  &:disabled {
    opacity: 0.34;
    cursor: not-allowed;
  }
}

.turn-reopen-creator-btn {
  border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 13%, var(--surface-raised));
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-weight: 600;

  .reopen-spark {
    color: var(--gold);
    font-size: 11px;
    line-height: 1;
  }

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-hover);
  }
}

.turn-prompt-trigger {
  flex: 1;
  min-width: 0;
  min-height: 36px;
  padding: 7px 14px 7px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 0;
  color: var(--text-secondary);
  background: transparent;
  font: inherit;
  font-size: 11px;
  text-align: left;
  cursor: pointer;

  > i {
    flex: none;
    color: var(--jade);
  }

  &:hover,
  &[aria-expanded='true'] {
    color: var(--text-primary);
    background: color-mix(in srgb, var(--button-hover) 74%, transparent);
  }
}

.turn-context-label {
  flex: none;
  color: var(--text-accent);
}

.turn-prompt-preview {
  min-width: 0;
  overflow: hidden;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.turn-prompt-edit {
  min-width: 70px;
  padding: 0 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 0;
  border-left: 1px solid var(--line-subtle);
  color: var(--gold-soft);
  background: transparent;
  font-size: 10px;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: var(--gold);
    background: var(--button-hover);
  }

  &:disabled {
    opacity: 0.34;
    cursor: not-allowed;
  }
}

.context-scrim {
  position: absolute !important;
  z-index: 4 !important;
  inset: 36px 0 0;
  width: 100%;
  border: 0;
  background: color-mix(in srgb, var(--stage-shadow) 28%, transparent);
  cursor: default;
}

.context-popover {
  position: absolute !important;
  z-index: 5 !important;
  top: 46px;
  left: clamp(12px, 3vw, 36px);
  right: clamp(12px, 3vw, 36px);
  max-height: min(46%, 360px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: 6px;
  color: var(--text-primary);
  background: color-mix(in srgb, var(--surface-raised) 96%, transparent);
  box-shadow:
    0 18px 54px var(--stage-shadow),
    inset 0 0 0 1px var(--line-subtle);
}

.context-popover-header {
  min-height: 40px;
  flex: none;
  padding: 0 10px 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid var(--line-subtle);
  color: var(--text-accent);
  font-size: 12px;

  > span:first-child {
    display: flex;
    align-items: center;
    gap: 7px;

    i {
      color: var(--jade);
    }
  }

  button {
    width: 30px;
    height: 30px;
    margin-left: auto;
    border: 0;
    color: var(--text-secondary);
    background: transparent;
    cursor: pointer;

    &:hover {
      color: var(--text-primary);
    }
  }
}

.context-popover-copy {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  touch-action: pan-y pinch-zoom;
  -webkit-overflow-scrolling: touch;
  padding: 16px 18px 18px;
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
  line-height: 1.85;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;

  :deep(p) {
    margin: 0 0 0.9em;
  }

  :deep(p:last-child) {
    margin-bottom: 0;
  }
}

.story-layout {
  min-width: 0;
  min-height: 0;
  flex: 1;
  display: grid;
  grid-template-areas: 'copy';
  grid-template-columns: minmax(0, 1fr);

  &.with-portrait {
    grid-template-areas: 'copy portrait';
    grid-template-columns: minmax(0, 1fr) clamp(260px, 23vw, 360px);
  }
}

.story-scroll-shell {
  grid-area: copy;
  position: relative;
  min-width: 0;
  min-height: 0;
}

.story-scroll {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: clamp(20px, 3vw, 38px) clamp(22px, 4.6vw, 68px) 44px;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.story-sheet {
  box-sizing: border-box;
  width: min(100%, var(--reading-measure));
  margin: 0 auto;
  padding: clamp(22px, 3.6vw, 40px) clamp(24px, 4.2vw, 48px);
  border: 1px solid var(--paper-border);
  border-radius: var(--radius-lg, 12px);
  background: var(--paper-surface);
  box-shadow:
    var(--card-shadow, 0 14px 36px rgba(0, 0, 0, 0.22)),
    inset 0 1px 0 var(--paper-highlight);

  &:has(> .story-waiting) {
    min-height: min(100%, 280px);
    display: grid;
    place-items: center;
  }
}

.resume-stream-follow {
  position: absolute;
  right: 18px;
  bottom: 14px;
  z-index: 2;
  min-height: 32px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-raised) 94%, transparent);
  box-shadow: 0 10px 28px var(--stage-shadow);
  cursor: pointer;

  &:hover {
    color: var(--gold);
    background: var(--button-hover);
  }
}

.story-portrait {
  grid-area: portrait;
}

.story-waiting {
  min-height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-secondary);

  i {
    color: var(--gold);
  }
}

.stream-status {
  min-height: 30px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-top: 1px solid var(--line-subtle);
  color: var(--jade);
  background: color-mix(in srgb, var(--surface-inset) 82%, transparent);
  font-size: 11px;
}

@media screen and (max-width: 760px) {
  .story-scroll {
    padding: 0;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
  }

  .story-sheet {
    width: 100%;
    min-height: 100%;
    padding: 20px 16px 42px;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .embedded-creator-stage {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
}

.turn-context-bar {
    min-height: 40px;
  }

  .turn-prompt-trigger {
    min-height: 40px;
    padding-inline: 10px;
    gap: 6px;
    font-size: 12px;
  }

  .turn-prompt-edit {
    min-width: 40px;
    padding: 0 10px;

    span {
      display: none;
    }
  }

  .resume-stream-follow {
    right: 10px;
    bottom: 10px;
  }

  .context-popover {
    top: 42px;
    left: 8px;
    right: 8px;
    max-height: min(56%, 420px);
  }

  .context-popover-copy {
    padding: 14px;
    font-size: 12px;
  }
}
</style>
