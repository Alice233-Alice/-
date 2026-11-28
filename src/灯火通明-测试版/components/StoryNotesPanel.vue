<template>
  <section v-if="hasNotes" class="story-notes-panel" aria-label="卷末批注与纪要">
    <article v-if="normalizedCommentary" class="story-commentary-card" aria-label="灵犀私语">
      <header class="commentary-header">
        <span class="commentary-icon" aria-hidden="true">
          <i class="fa-solid fa-feather-pointed"></i>
        </span>
        <strong class="commentary-title">灵犀私语</strong>
        <span class="commentary-badge">卷末絮语</span>
      </header>
      <p class="commentary-body">{{ normalizedCommentary }}</p>
    </article>

    <details v-if="summaryEntries.length > 0" class="story-summary-panel">
      <summary class="story-summary-trigger">
        <span class="summary-heading">
          <span class="summary-icon" aria-hidden="true">
            <i class="fa-solid fa-scroll"></i>
          </span>
          <strong class="summary-title">本回纪要</strong>
          <span class="summary-hint">脉络提要</span>
        </span>
        <span class="summary-trailing">
          <span class="summary-count">{{ summaryEntries.length }} 条</span>
          <i class="fa-solid fa-chevron-down summary-chevron" aria-hidden="true"></i>
        </span>
      </summary>

      <div class="story-summary-body">
        <template v-for="(entry, index) in summaryEntries" :key="`${entry.kind}-${index}`">
          <div v-if="entry.kind === 'tagged'" class="summary-tagged-row">
            <span class="summary-tag">{{ entry.label }}</span>
            <span class="summary-row-text">{{ entry.text }}</span>
          </div>
          <p v-else class="summary-plain-line">{{ entry.text }}</p>
        </template>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
type SummaryEntry =
  | { kind: 'tagged'; label: string; text: string }
  | { kind: 'plain'; text: string };

const SUMMARY_TAG_LINE_PATTERN = /^\s*(?:[-*•]\s*)?【([^】]+)】[：:]\s*(.+)$/;

const props = defineProps<{
  commentary?: string;
  summary?: string;
}>();

const normalizedCommentary = computed(() => props.commentary?.trim() ?? '');
const normalizedSummary = computed(() => props.summary?.trim() ?? '');

const summaryEntries = computed<SummaryEntry[]>(() => {
  if (!normalizedSummary.value) return [];
  const entries: SummaryEntry[] = [];
  for (const rawLine of normalizedSummary.value.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(SUMMARY_TAG_LINE_PATTERN);
    if (match) {
      const label = match[1].trim();
      const text = match[2].trim();
      if (label && text) {
        entries.push({ kind: 'tagged', label, text });
        continue;
      }
    }
    entries.push({ kind: 'plain', text: line });
  }
  return entries;
});

const hasNotes = computed(() => Boolean(normalizedCommentary.value) || summaryEntries.value.length > 0);
</script>

<style lang="scss" scoped>
.story-notes-panel {
  margin: 18px auto 12px;
  display: grid;
  gap: 12px;
  min-width: 0;
  color: var(--text-primary);
}

.story-commentary-card {
  position: relative;
  min-width: 0;
  overflow: hidden;
  padding: 13px 16px 14px 19px;
  border: 1px solid color-mix(in srgb, var(--line-strong) 56%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    radial-gradient(circle at 92% 12%, color-mix(in srgb, var(--jade) 10%, transparent), transparent 34%),
    linear-gradient(
      148deg,
      color-mix(in srgb, var(--choice-surface) 92%, transparent),
      color-mix(in srgb, var(--surface-inset, var(--choice-surface)) 84%, transparent)
    );
  box-shadow:
    var(--card-shadow, 0 10px 26px rgba(0, 0, 0, 0.22)),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 48%, transparent);
}

.story-commentary-card::before {
  content: '';
  position: absolute;
  top: 11px;
  bottom: 11px;
  left: 0;
  width: 3px;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(180deg, var(--gold-soft), var(--jade));
  opacity: 0.9;
}

.commentary-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
}

.commentary-icon {
  display: grid;
  width: 24px;
  height: 24px;
  flex: none;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
  border-radius: 50%;
  color: var(--gold-soft);
  background: color-mix(in srgb, var(--gold) 9%, var(--surface-inset, var(--choice-surface)));
  font-size: 10.5px;
}

.commentary-title {
  color: var(--text-accent);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.commentary-badge {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--jade) 32%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--jade) 8%, transparent);
  font-size: 10px;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.commentary-body {
  margin: 0;
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 13px;
  line-height: 1.78;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.story-summary-panel {
  min-width: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--line-strong) 54%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(108deg, color-mix(in srgb, var(--gold) 7%, transparent), transparent 58%),
    var(--choice-surface);
  box-shadow:
    var(--card-shadow, 0 10px 26px rgba(0, 0, 0, 0.2)),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 46%, transparent);
}

.story-summary-trigger {
  min-height: 42px;
  padding: 8px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--text-accent);
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: background 0.16s ease, color 0.16s ease;
}

.story-summary-trigger::-webkit-details-marker {
  display: none;
}

.story-summary-trigger:hover {
  background: color-mix(in srgb, var(--gold) 7%, transparent);
}

.summary-heading {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.summary-icon {
  display: grid;
  width: 24px;
  height: 24px;
  flex: none;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--jade) 36%, var(--line-subtle));
  border-radius: 50%;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 9%, var(--surface-inset, var(--choice-surface)));
  font-size: 10.5px;
}

.summary-title {
  color: var(--text-accent);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

.summary-hint {
  color: var(--text-secondary);
  font-size: 11px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.summary-trailing {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: none;
}

.summary-count {
  padding: 1px 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  color: var(--gold-soft);
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.summary-chevron {
  color: var(--text-secondary);
  font-size: 10px;
  transition: transform 0.18s ease;
}

.story-summary-panel[open] .summary-chevron {
  transform: rotate(180deg);
}

.story-summary-body {
  display: grid;
  gap: 9px;
  padding: 12px 16px 14px;
  border-top: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface-inset, var(--choice-surface)) 54%, transparent);
}

.summary-tagged-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  gap: 10px;
}

.summary-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
  border-radius: var(--radius-sm, 6px);
  color: var(--gold);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--gold) 12%, transparent),
    color-mix(in srgb, var(--jade) 9%, transparent)
  );
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  line-height: 1.45;
  white-space: nowrap;
}

.summary-row-text {
  min-width: 0;
  color: var(--text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  line-height: 1.74;
  overflow-wrap: anywhere;
}

.summary-plain-line {
  margin: 0;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  line-height: 1.74;
  overflow-wrap: anywhere;
}

@media (max-width: 640px) {
  .story-notes-panel {
    margin-top: 14px;
    gap: 10px;
  }

  .story-commentary-card {
    padding: 11px 12px 12px 15px;
    border-radius: 7px;
  }

  .commentary-body {
    font-size: 12px;
    line-height: 1.74;
  }

  .story-summary-panel {
    border-radius: 7px;
  }

  .story-summary-trigger {
    padding: 7px 12px;
  }

  .summary-hint {
    display: none;
  }

  .story-summary-body {
    padding: 10px 12px 12px;
    gap: 8px;
  }

  .summary-tagged-row {
    gap: 8px;
  }

  .summary-tag {
    max-width: 100%;
    font-size: 10.5px;
    white-space: normal;
  }

  .summary-row-text,
  .summary-plain-line {
    font-size: 12px;
    line-height: 1.68;
  }
}

@media (prefers-reduced-motion: reduce) {
  .story-notes-panel *,
  .story-notes-panel *::before,
  .story-notes-panel *::after {
    transition-duration: 0.01ms !important;
  }
}
</style>
