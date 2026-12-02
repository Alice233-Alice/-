<template>
  <div class="story-turn-body" :class="`variant-${variant}`">
    <div v-if="view.reasoningText && !view.usesOwnDisclosure" class="turn-context turn-context-before-prose">
      <button
        type="button"
        class="reasoning-shell"
        :class="{ active: reasoningOpen }"
        :aria-expanded="reasoningOpen"
        title="展开灵台观照"
        @click="emit('toggle-reasoning')"
      >
        <span class="reasoning-shell-glyph"><i class="fa-solid fa-fire-flame-curved"></i></span>
        <span class="reasoning-shell-title">
          <strong>灵台观照</strong>
          <small>一念入定 · 照见推演脉络</small>
        </span>
        <span class="reasoning-shell-ornament" aria-hidden="true"><i></i><b>◇</b><i></i></span>
        <span v-if="reasoningStreaming" class="reasoning-shell-state">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          观照流转中<span v-if="reasoningDurationText"> · {{ reasoningDurationText }}</span>
        </span>
        <span v-else class="reasoning-shell-state">观照已成</span>
        <i class="fa-solid fa-chevron-down reasoning-shell-chevron"></i>
      </button>
    </div>

    <section
      v-if="view.reasoningText && (reasoningOpen || view.usesOwnDisclosure)"
      class="context-detail reasoning-detail reasoning-detail-before-prose"
    >
      <ReasoningDisplay
        :text="view.reasoningText"
        :raw-message="view.rawMessage"
        :message-id="messageId"
        :open-preset-disclosure="!view.usesOwnDisclosure"
        :streaming="reasoningStreaming"
        :editable="reasoningEditable"
      />
    </section>

    <RenderedMessageHtml
      v-if="view.storyHtml"
      :class="[variant === 'page' ? 'story-copy' : 'story-prose', { 'reroll-live-copy': view.rerolling }]"
      :html="view.storyHtml"
      :message-id="messageId"
    />
    <div
      v-else-if="waiting"
      class="live-waiting"
      :class="{ 'reroll-waiting': view.rerolling, 'reasoning-active': Boolean(view.reasoningText) }"
    >
      <i class="fa-solid fa-feather-pointed"></i>
      <span>{{ waitingText }}</span>
    </div>

    <StoryNotesPanel v-if="view.commentary || view.summary" :commentary="view.commentary" :summary="view.summary" />

    <GenerationRecoveryPanel
      v-if="view.showRecovery"
      :message-id="messageId"
      :raw-message="recoveryRawMessage ?? view.rawMessage"
      :notice="recoveryNotice"
    />

    <BranchChoicePanel v-if="view.choices.length" :choices="view.choices" />

    <template v-if="showInlineAffairs">
      <JourneyTrail />
      <AffairsActions inline />
    </template>

    <div v-if="view.diagnostics" class="turn-context turn-variable-context">
      <button
        type="button"
        class="variable-shell"
        :class="{ active: variableOpen, invalid: view.diagnostics.parseError }"
        :aria-expanded="variableOpen"
        title="查看本回天道推演"
        @click="emit('toggle-variable')"
      >
        <span class="variable-shell-glyph"><i class="fa-solid fa-code-branch"></i></span>
        <span class="variable-shell-title">
          <strong>天道推演</strong>
          <small>因果流转 · 变数落定</small>
        </span>
        <span v-if="!variableOpen && view.summaryPills.length" class="variable-shell-pills">
          <em v-for="pill in view.summaryPills" :key="pill" class="variable-pill">{{ pill }}</em>
        </span>
        <span class="variable-shell-count">{{ view.statusLabel }}</span>
        <i class="fa-solid fa-chevron-down variable-shell-chevron"></i>
      </button>
    </div>

    <section v-if="variableOpen && view.diagnostics" class="context-detail variable-detail">
      <VariableDiagnosticsPanel :diagnostics="view.diagnostics" :dense="variant === 'timeline'" />
    </section>

    <section v-if="dialogueThreads.length" class="interlude-thread-list">
      <span v-if="variant === 'page'" class="interlude-heading"><i class="fa-solid fa-bookmark"></i> 此回幕间</span>
      <button
        v-for="thread in dialogueThreads"
        :key="thread.sessionId"
        type="button"
        class="interlude-thread-trigger"
        @click="emit('open-dialogue', thread)"
      >
        <span class="interlude-icon">
          <i class="fa-solid" :class="thread.channel === 'transmission' ? 'fa-feather-pointed' : 'fa-comments'"></i>
        </span>
        <span class="interlude-copy">
          <small>{{ thread.channel === 'transmission' ? '远程传讯' : '当面交谈' }}</small>
          <strong>与{{ thread.targetName }}交谈 · {{ thread.turnCount }}轮</strong>
        </span>
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { StoryTurnView } from '../composables/use-story-turn-view';
import type { PseudoLayerDialogueThread } from '../pseudo-layer-protocol';
import AffairsActions from './AffairsActions.vue';
import BranchChoicePanel from './BranchChoicePanel.vue';
import GenerationRecoveryPanel from './GenerationRecoveryPanel.vue';
import JourneyTrail from './JourneyTrail.vue';
import ReasoningDisplay from './ReasoningDisplay.vue';
import RenderedMessageHtml from './RenderedMessageHtml.vue';
import StoryNotesPanel from './StoryNotesPanel.vue';
import VariableDiagnosticsPanel from './VariableDiagnosticsPanel.vue';

withDefaults(
  defineProps<{
    view: StoryTurnView;
    messageId: number;
    variant?: 'page' | 'timeline';
    reasoningOpen?: boolean;
    variableOpen?: boolean;
    reasoningStreaming?: boolean;
    reasoningDurationText?: string;
    reasoningEditable?: boolean;
    waiting?: boolean;
    waitingText?: string;
    recoveryRawMessage?: string;
    recoveryNotice?: string;
    showInlineAffairs?: boolean;
    dialogueThreads?: PseudoLayerDialogueThread[];
  }>(),
  {
    variant: 'timeline',
    reasoningOpen: false,
    variableOpen: false,
    reasoningStreaming: false,
    reasoningDurationText: '',
    reasoningEditable: false,
    waiting: false,
    waitingText: '',
    recoveryRawMessage: undefined,
    recoveryNotice: undefined,
    showInlineAffairs: false,
    dialogueThreads: () => [],
  },
);

const emit = defineEmits<{
  (event: 'toggle-reasoning'): void;
  (event: 'toggle-variable'): void;
  (event: 'open-dialogue', thread: PseudoLayerDialogueThread): void;
}>();
</script>

<style lang="scss" scoped>
.story-turn-body {
  min-width: 0;

  :deep(.affairs-actions.inline) {
    width: 100%;
    max-width: 100%;
  }
}

.story-copy {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: var(--reading-font-size);
  line-height: var(--reading-line-height);
  text-align: justify;
  text-wrap: pretty;
  text-shadow: 0 1px 1px color-mix(in srgb, var(--stage-shadow) 16%, transparent);

  :deep(p) {
    margin: 0 0 1.2em;
  }

  :deep(q) {
    color: var(--text-accent);
    quotes: none;
  }

  :deep(q::before),
  :deep(q::after) {
    content: none;
  }

  :deep(blockquote) {
    margin: 20px 0;
    padding: 4px 0 4px 16px;
    border-left: 2px solid var(--gold);
    color: var(--text-accent);
    background: transparent;
  }

  :deep(em) {
    color: var(--gold-soft);
  }
}

.story-prose {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  color: var(--text-primary);
  font-family: 'Songti SC', 'STSong', 'Noto Serif SC', serif;
  font-size: var(--reading-font-size);
  line-height: var(--reading-line-height);
  overflow-wrap: anywhere;

  :deep(p) {
    margin: 0 0 1.15em;
    text-indent: 2em;
  }
}

.live-waiting {
  width: min(100%, var(--reading-measure));
  margin: 16px auto;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-secondary);
  text-align: center;

  i {
    color: var(--gold);
  }

  &.reroll-waiting {
    min-height: clamp(150px, 28vh, 260px);
  }

  &.reroll-waiting.reasoning-active {
    min-height: 56px;
    margin-top: 0;
  }
}

.turn-context {
  min-width: 0;
  container-type: inline-size;
  margin-top: 24px;
  padding-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  border-top: 1px solid var(--line-subtle);
}

.variant-page .turn-variable-context {
  margin-top: clamp(28px, 5vh, 52px);
  padding-top: 14px;
}

.turn-context-before-prose {
  margin-top: 0;
  margin-bottom: clamp(18px, 2.6vw, 28px);
  padding-top: 0;
  border-top: 0;
}

.variant-page .turn-context-before-prose {
  margin-bottom: clamp(24px, 4vh, 42px);
}

.reasoning-detail-before-prose {
  margin-bottom: clamp(20px, 2.8vw, 30px);
}

.variant-page .reasoning-detail-before-prose {
  margin-bottom: clamp(24px, 4vh, 42px);
}

.turn-context button {
  min-height: 29px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line-subtle);
  border-radius: 999px;
  color: var(--text-secondary);
  background: var(--surface-inset);
  font: inherit;
  font-size: 9px;
  cursor: pointer;
}

.turn-context button.reasoning-shell {
  position: relative;
  width: min(100%, 1120px);
  max-width: 100%;
  min-height: 44px;
  margin-inline: auto;
  padding: 5px 14px 5px 6px;
  gap: 11px;
  overflow: hidden;
  border-color: color-mix(in srgb, var(--jade) 32%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  color: var(--text-accent);
  background: linear-gradient(110deg, color-mix(in srgb, var(--jade) 8%, var(--surface-raised)), var(--surface-inset));

  &:hover {
    color: var(--text-primary);
    background: color-mix(in srgb, var(--button-hover) 74%, transparent);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--line-strong));
    color: var(--gold);
    background:
      radial-gradient(circle at 14% 0%, color-mix(in srgb, var(--gold) 20%, transparent), transparent 48%),
      linear-gradient(110deg, color-mix(in srgb, var(--button-active) 88%, transparent), var(--surface-inset));
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--gold) 11%, transparent),
      0 0 20px color-mix(in srgb, var(--accent-glow) 32%, transparent);
  }
}

.reasoning-shell-glyph {
  position: relative;
  width: 32px;
  height: 32px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--jade) 40%, transparent);
  border-radius: 50%;
  color: var(--jade);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
}

.reasoning-shell.active .reasoning-shell-glyph {
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 54%, transparent);
  box-shadow: 0 0 15px color-mix(in srgb, var(--accent-glow) 38%, transparent);
}

.reasoning-shell-title {
  min-width: 116px;
  display: grid;
  gap: 1px;
  text-align: left;

  strong {
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-weight: 600;
    font-size: 12px;
    letter-spacing: 0.14em;
  }

  small {
    color: color-mix(in srgb, var(--text-secondary) 82%, transparent);
    font-size: 8px;
    font-weight: 400;
    letter-spacing: 0.08em;
    white-space: nowrap;
  }
}

.reasoning-shell-ornament {
  min-width: 40px;
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  color: color-mix(in srgb, var(--gold) 50%, transparent);

  i {
    height: 1px;
    flex: 1;
    background: linear-gradient(
      90deg,
      transparent,
      color-mix(in srgb, var(--jade) 34%, transparent),
      color-mix(in srgb, var(--gold) 42%, transparent)
    );

    &:last-child {
      background: linear-gradient(
        90deg,
        color-mix(in srgb, var(--gold) 42%, transparent),
        color-mix(in srgb, var(--jade) 34%, transparent),
        transparent
      );
    }
  }

  b {
    font-size: 9px;
    font-weight: 400;
  }
}

.reasoning-shell-state {
  min-width: 70px;
  padding-left: 11px;
  border-left: 1px solid color-mix(in srgb, var(--gold) 26%, transparent);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--jade);
  font-size: 9px;
  letter-spacing: 0.08em;
  text-align: left;
  white-space: nowrap;
}

.reasoning-shell-chevron {
  color: var(--text-secondary);
  font-size: 8px;
  transition: transform 0.2s ease;
}

.reasoning-shell.active .reasoning-shell-chevron {
  color: var(--gold-soft);
  transform: rotate(180deg);
}

.turn-context button.variable-shell {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  display: grid;
  grid-template-columns: auto max-content minmax(0, 1fr) auto auto;
  grid-template-areas: 'glyph title pills count chevron';
  min-height: 40px;
  padding: 4px 12px 4px 5px;
  gap: 9px;
  overflow: hidden;
  border-color: color-mix(in srgb, var(--jade) 28%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  color: var(--text-accent);
  background: linear-gradient(
    112deg,
    color-mix(in srgb, var(--jade) 8%, var(--surface-raised)),
    color-mix(in srgb, var(--surface-inset) 92%, transparent)
  );

  &:hover {
    border-color: var(--line-strong);
    background: color-mix(in srgb, var(--button-hover) 74%, var(--surface-inset));
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 54%, var(--line-strong));
    color: var(--gold);
    background:
      radial-gradient(circle at 12% 50%, color-mix(in srgb, var(--gold) 18%, transparent), transparent 34%),
      linear-gradient(112deg, color-mix(in srgb, var(--button-active) 88%, transparent), var(--surface-inset));
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--gold) 12%, transparent),
      0 0 20px color-mix(in srgb, var(--accent-glow) 28%, transparent);
  }

  &.invalid {
    color: var(--semantic-danger);
    border-color: color-mix(in srgb, var(--semantic-danger) 52%, var(--line-subtle));
  }
}

.variable-shell-glyph {
  grid-area: glyph;
  position: relative;
  width: 30px;
  height: 30px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--jade) 38%, transparent);
  border-radius: 50%;
  color: var(--jade);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
}

.variable-shell.active .variable-shell-glyph {
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 52%, transparent);
  box-shadow:
    inset 0 0 0 3px color-mix(in srgb, var(--gold) 6%, transparent),
    0 0 15px color-mix(in srgb, var(--accent-glow) 34%, transparent);
}

.variable-shell-title {
  grid-area: title;
  min-width: 0;
  display: grid;
  gap: 1px;
  text-align: left;

  strong {
    color: var(--text-primary);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    white-space: nowrap;
  }

  small {
    overflow: hidden;
    color: var(--text-secondary);
    font-size: 8px;
    font-weight: 400;
    letter-spacing: 0.06em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.variable-shell-pills {
  grid-area: pills;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.variable-pill {
  min-width: 0;
  max-width: 100%;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 34%, var(--line-subtle));
  border-radius: 999px;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 10%, var(--surface-inset));
  font-size: 10px;
  font-style: normal;
  font-weight: 550;
  overflow-wrap: anywhere;
  white-space: normal;
  text-align: left;
}

.variable-shell-count {
  grid-area: count;
  min-width: 42px;
  margin-left: auto;
  padding: 4px 7px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: 999px;
  color: var(--gold-soft);
  background: color-mix(in srgb, var(--surface-raised) 72%, transparent);
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.variable-shell-chevron {
  grid-area: chevron;
  flex: none;
  color: var(--text-secondary);
  font-size: 8px;
  transition: transform 0.2s ease;
}

.variable-shell.active .variable-shell-chevron {
  color: var(--gold-soft);
  transform: rotate(180deg);
}

.variable-shell.invalid .variable-shell-glyph,
.variable-shell.invalid .variable-shell-count {
  color: var(--semantic-danger);
  border-color: color-mix(in srgb, var(--semantic-danger) 42%, var(--line-subtle));
}

.context-detail {
  margin-top: 10px;
  padding: 13px 15px;
  border: 1px solid var(--line-subtle);
  border-radius: 6px;
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 84%, transparent);
  font-size: 11px;
  line-height: 1.72;
}

/* Rich presets and the built-in theme own their card surface; remove outer frame padding. */
.context-detail.reasoning-detail:has(
    .reasoning-presentation:is([data-presentation='preset'], [data-presentation='theme'])
  ) {
  padding: 0;
  border: 0;
  border-radius: 0;
  color: inherit;
  background: transparent;
}

.interlude-thread-list {
  width: 100%;
  margin: 20px auto 2px;
  display: grid;
  gap: 7px;
}

.interlude-heading {
  padding: 0 3px 3px;
  color: var(--gold-soft);
  font-size: 9px;
  letter-spacing: 0.12em;
}

.interlude-thread-trigger {
  width: 100%;
  min-height: 48px;
  padding: 7px 10px;
  display: grid;
  grid-template-columns: 31px minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  border: 1px solid color-mix(in srgb, var(--jade) 25%, var(--line-subtle));
  border-radius: 6px;
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--jade) 5%, var(--surface-inset));
  text-align: left;
  cursor: pointer;

  &:hover {
    color: var(--gold);
    border-color: var(--line-strong);
    background: var(--button-hover);
  }
}

.interlude-icon {
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line-subtle);
  border-radius: 50%;
  color: var(--jade);
  background: var(--surface-raised);
}

.interlude-copy {
  min-width: 0;
  display: grid;
  gap: 2px;

  small {
    color: var(--text-secondary);
    font-size: 8px;
  }

  strong {
    overflow: hidden;
    color: var(--text-accent);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media screen and (max-width: 760px) {
  .story-copy {
    font-size: max(var(--reading-font-size), 17px);
    text-align: left;
  }

  .story-prose {
    font-size: var(--reading-font-size);
    line-height: var(--reading-line-height);
  }

  .turn-context button.reasoning-shell {
    min-height: 44px;
    padding: 4px 9px 4px 4px;
    gap: 8px;
    border-radius: 7px;
  }

  .turn-context button.variable-shell {
    width: 100%;
    min-height: 43px;
    padding: 4px 8px 4px 4px;
    gap: 7px;
  }

  .variable-shell-glyph,
  .reasoning-shell-glyph {
    width: 32px;
    height: 32px;
  }

  .variable-shell-title small,
  .reasoning-shell-title small,
  .reasoning-shell-ornament {
    display: none;
  }

  .variable-shell-count {
    min-width: 38px;
    padding-inline: 6px;
  }

  .reasoning-shell-title {
    min-width: 90px;

    strong {
      font-size: 11px;
    }
  }

  .reasoning-shell-state {
    min-width: 58px;
    margin-left: auto;
    padding-left: 8px;
  }

  .context-detail.variable-detail {
    padding: 10px;
  }
}

@container (max-width: 620px) {
  .turn-context button.variable-shell {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-areas:
      'glyph title count chevron'
      'pills pills pills pills';
    padding: 8px;
    border-radius: var(--radius-md, 10px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .reasoning-shell-chevron,
  .variable-shell-chevron {
    transition: none;
  }
}
</style>
