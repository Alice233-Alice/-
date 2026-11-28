<template>
  <details class="branch-choice-panel" open>
    <summary>
      <span class="choice-heading">
        <span class="choice-kicker" aria-hidden="true">✣</span>
        <span>抉择时刻</span>
      </span>
      <span class="choice-summary-actions">
        <button
          type="button"
          class="choice-mode-pill"
          :class="{ 'is-direct': submitMode === 'direct' }"
          :aria-pressed="submitMode === 'direct'"
          :title="modeToggleTitle"
          @click.stop.prevent="toggleSubmitMode"
        >
          <i
            :class="submitMode === 'direct' ? 'fa-solid fa-paper-plane' : 'fa-solid fa-pen-nib'"
            aria-hidden="true"
          ></i>
          <span>{{ submitMode === 'direct' ? '直接推演' : '填入起念' }}</span>
        </button>
        <i class="fa-solid fa-chevron-up choice-chevron" aria-hidden="true"></i>
      </span>
    </summary>

    <div class="choice-list" role="list" aria-label="剧情选项">
      <button
        v-for="choice in choices"
        :key="choice.letter"
        type="button"
        class="choice-item"
        :class="{ 'is-selected': selectedLetter === choice.letter }"
        :disabled="!canChoose"
        :title="
          canChoose
            ? submitMode === 'direct'
              ? `选择 ${choice.letter} 并直接发起推演`
              : `选择 ${choice.letter} 并填入起念栏`
            : unavailableHint
        "
        @click="choose(choice.letter, choice.text)"
      >
        <strong>{{ choice.letter }}</strong>
        <span>{{ choice.text }}</span>
        <i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>
      </button>
    </div>
    <p v-if="!canChoose" class="choice-hint">{{ unavailableHint }}</p>
  </details>
</template>

<script setup lang="ts">
import { useActionPreferences } from '../action-preferences';
import type { BranchChoice } from '../message-content';
import { usePseudoLayerStore } from '../store';

const props = defineProps<{ choices: BranchChoice[] }>();

const pseudo = usePseudoLayerStore();
const { submitMode, setSubmitMode } = useActionPreferences();
const selectedLetter = ref('');

const canChoose = computed(() => !pseudo.isGenerating && pseudo.isStoryHistoryLatest);
const unavailableHint = computed(() => {
  if (pseudo.isGenerating) return '正在生成，待本回落定后再作选择。';
  return '请先回到最新正文，再作出新的选择。';
});
const modeToggleTitle = computed(() =>
  submitMode.value === 'direct'
    ? '当前点选选项后直接发起推演，点击切换为先填入起念栏'
    : '当前点选选项后填入底部起念栏，点击切换为直接推演',
);

const toggleSubmitMode = () => {
  setSubmitMode(submitMode.value === 'direct' ? 'confirm' : 'direct');
};

const choose = (letter: string, text: string) => {
  if (!canChoose.value) return;
  const picked = text.trim();
  if (!picked) return;
  selectedLetter.value = letter;

  if (submitMode.value === 'direct') {
    pseudo.performAction(`选择 ${letter}`, picked, true);
    return;
  }

  const existing = pseudo.draftPrompt.trim();
  const prompt =
    existing === picked || existing.endsWith(picked)
      ? existing
      : [existing, picked].filter(Boolean).join('\n');
  pseudo.selectDraft(`选择 ${letter}`, prompt);
};

watch(
  () => props.choices,
  () => {
    selectedLetter.value = '';
  },
);
</script>

<style lang="scss" scoped>
.branch-choice-panel {
  margin: 26px auto 10px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--line-strong) 72%, transparent);
  border-radius: var(--radius-md, 10px);
  color: var(--text-primary);
  background:
    radial-gradient(circle at 72% 4%, color-mix(in srgb, var(--gold) 10%, transparent), transparent 26%),
    var(--choice-surface);
  box-shadow:
    var(--card-shadow, 0 12px 32px rgba(0, 0, 0, 0.28)),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
}

.branch-choice-panel > summary {
  min-height: 46px;
  padding: 6px 16px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid var(--line-subtle);
  color: var(--text-accent);
  cursor: pointer;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  list-style: none;
  user-select: none;
}

.branch-choice-panel > summary::-webkit-details-marker {
  display: none;
}

.choice-heading {
  grid-column: 2;
  justify-self: center;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  white-space: nowrap;
}

.choice-summary-actions {
  grid-column: 3;
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.choice-mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 25px;
  padding: 2px 10px;
  border: 1px solid color-mix(in srgb, var(--line-strong) 56%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--paper-highlight) 12%, var(--choice-surface));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 38%, transparent);
  cursor: pointer;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  line-height: 1.2;
  white-space: nowrap;
  transition:
    color 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.choice-mode-pill > i {
  font-size: 10px;
  color: var(--gold-soft);
  transition: color 0.16s ease;
}

.choice-mode-pill:hover,
.choice-mode-pill:focus-visible {
  outline: 0;
  border-color: var(--line-strong);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--gold) 12%, var(--choice-surface));
}

.choice-mode-pill:hover > i,
.choice-mode-pill:focus-visible > i {
  color: var(--gold);
}

.choice-mode-pill.is-direct {
  border-color: color-mix(in srgb, var(--jade) 54%, var(--line-strong));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 13%, var(--choice-surface));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 40%, transparent),
    0 0 10px color-mix(in srgb, var(--jade) 12%, transparent);
}

.choice-mode-pill.is-direct > i {
  color: var(--jade);
}

.choice-mode-pill.is-direct:hover,
.choice-mode-pill.is-direct:focus-visible {
  border-color: var(--jade);
  color: var(--text-primary);
  background: color-mix(in srgb, var(--jade) 20%, var(--choice-surface));
}

.choice-chevron {
  flex: none;
  color: var(--text-secondary);
  font-size: 10px;
  transition: transform 0.18s ease;
}

.branch-choice-panel:not([open]) > summary {
  border-bottom-color: transparent;
}

.branch-choice-panel:not([open]) > summary .choice-chevron {
  transform: rotate(180deg);
}

.choice-kicker {
  color: var(--gold-soft);
  font-size: 14px;
}

.choice-list {
  padding: 3px 14px 12px;
}

.choice-item {
  width: 100%;
  min-height: 54px;
  padding: 10px 12px;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) 20px;
  align-items: center;
  gap: 12px;
  border: 0;
  border-bottom: 1px dashed color-mix(in srgb, var(--line-subtle) 88%, transparent);
  border-radius: var(--radius-sm, 6px);
  color: var(--text-primary);
  background: transparent;
  cursor: pointer;
  font: inherit;
  text-align: left;
  transition:
    color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease,
    padding 0.16s ease;
}

.choice-item:last-child {
  border-bottom: 0;
}

.choice-item strong {
  display: grid;
  width: 27px;
  height: 27px;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 48%, var(--line-subtle));
  border-radius: 50%;
  color: var(--gold-soft);
  font-family: Georgia, serif;
  font-size: 12px;
  font-weight: 600;
  transition:
    border-color 0.16s ease,
    color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.choice-item span {
  min-width: 0;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.7;
  transition: color 0.16s ease;
}

.choice-item > i {
  color: transparent;
  font-size: 12px;
  transition:
    color 0.16s ease,
    transform 0.16s ease;
}

.choice-item.is-selected:not(:disabled) {
  background: linear-gradient(90deg, color-mix(in srgb, var(--gold) 12%, transparent), transparent 86%);
  box-shadow: inset 2px 0 0 color-mix(in srgb, var(--gold) 74%, var(--jade));
}

.choice-item.is-selected:not(:disabled) strong {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 14%, transparent);
}

.choice-item.is-selected:not(:disabled) span {
  color: var(--text-primary);
}

.choice-item.is-selected:not(:disabled) > i {
  color: var(--gold-soft);
}

.choice-item:hover:not(:disabled),
.choice-item:focus-visible:not(:disabled) {
  padding-right: 8px;
  padding-left: 16px;
  outline: 0;
  color: var(--text-primary);
  background: linear-gradient(90deg, color-mix(in srgb, var(--jade) 12%, transparent), transparent 84%);
}

.choice-item:hover:not(:disabled) strong,
.choice-item:focus-visible:not(:disabled) strong {
  border-color: var(--gold);
  color: var(--gold);
  box-shadow: 0 0 13px color-mix(in srgb, var(--accent-glow) 46%, transparent);
}

.choice-item:hover:not(:disabled) span,
.choice-item:focus-visible:not(:disabled) span {
  color: var(--text-primary);
}

.choice-item:hover:not(:disabled) > i,
.choice-item:focus-visible:not(:disabled) > i {
  color: var(--jade);
  transform: translateX(2px);
}

.choice-item:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.choice-hint {
  margin: 0;
  padding: 0 16px 12px;
  color: var(--text-secondary);
  font-size: 11px;
  text-align: center;
}

@media (max-width: 640px) {
  .branch-choice-panel {
    margin-top: 18px;
    border-radius: 7px;
  }

  .branch-choice-panel > summary {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    letter-spacing: 0.12em;
  }

  .choice-heading {
    gap: 6px;
  }

  .choice-summary-actions {
    gap: 7px;
  }

  .choice-mode-pill {
    min-height: 24px;
    padding: 2px 8px;
    font-size: 10px;
  }

  .choice-list {
    padding-right: 8px;
    padding-left: 8px;
  }

  .choice-item {
    grid-template-columns: 27px minmax(0, 1fr) 16px;
    gap: 9px;
    min-height: 50px;
    padding-right: 8px;
    padding-left: 8px;
  }

  .choice-item span {
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .branch-choice-panel *,
  .branch-choice-panel *::before,
  .branch-choice-panel *::after {
    transition-duration: 0.01ms !important;
  }
}
</style>
