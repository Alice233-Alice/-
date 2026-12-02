<template>
  <Transition name="reader-fade">
    <div
      v-if="opening"
      class="reader-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="开局序章全文预览"
      @click.self="$emit('close')"
    >
      <section class="reader-sheet">
        <header class="reader-header">
          <div class="reader-heading">
            <span class="reader-badge">#{{ opening.index }} · {{ opening.shortTitle }}</span>
            <h3>{{ opening.subtitle || opening.title }}</h3>
          </div>
          <div class="reader-nav-actions">
            <button
              type="button"
              class="icon-btn"
              title="上一篇开局"
              :disabled="!prevOpening"
              @click="prevOpening && $emit('navigate', prevOpening)"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button
              type="button"
              class="icon-btn"
              title="下一篇开局"
              :disabled="!nextOpening"
              @click="nextOpening && $emit('navigate', nextOpening)"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
            <button type="button" class="icon-btn" title="关闭预览" @click="$emit('close')">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </header>

        <div ref="scrollBody" class="reader-body">
          <div v-if="opening.protagonist" class="reader-meta-banner">
            <span><strong>初始境界：</strong>{{ opening.protagonist.realmLabel }}</span>
            <span><strong>灵根：</strong>{{ opening.protagonist.spiritRoot }}</span>
            <span><strong>体质：</strong>{{ opening.protagonist.physique }}</span>
            <span v-if="opening.protagonist.sect"><strong>宗门/身份：</strong>{{ opening.protagonist.sect }}</span>
            <span v-if="opening.protagonist.location"><strong>所在：</strong>{{ opening.protagonist.location }}</span>
            <span v-if="opening.protagonist.eraTime"><strong>时序：</strong>{{ opening.protagonist.eraTime }}</span>
          </div>

          <article class="reader-prose">
            <p v-for="(para, idx) in paragraphs" :key="idx">{{ para }}</p>
            <p v-if="paragraphs.length === 0" class="empty-prose">（此开局为自由定制模板，切入后可在「局设 → 开局预设」中自行撰写开场正文与命格属性。）</p>
          </article>

          <section v-if="opening.protagonist?.opportunities?.length" class="reader-opportunities">
            <h4><i class="fa-solid fa-sparkles"></i> 开局初始可选行动抉择</h4>
            <ul>
              <li v-for="(opp, idx) in opening.protagonist.opportunities" :key="idx">{{ opp }}</li>
            </ul>
          </section>
        </div>

        <footer class="reader-footer">
          <button type="button" class="secondary-btn" @click="$emit('close')">返回索引</button>
          <button
            type="button"
            class="primary-btn"
            :disabled="busy"
            @click="$emit('select', opening)"
          >
            <i class="fa-solid" :class="busy ? 'fa-circle-notch fa-spin' : isCurrent ? 'fa-check' : 'fa-wand-magic-sparkles'"></i>
            <span>{{ busy ? '正在切换…' : isCurrent ? '当前正在此开局（返回游玩）' : '以此开局启程' }}</span>
          </button>
        </footer>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import type { GreetingOpeningEntry } from '../catalog';

const props = defineProps<{
  opening: GreetingOpeningEntry | null;
  allOpenings: readonly GreetingOpeningEntry[];
  currentIndex: number | null;
  busy: boolean;
}>();

defineEmits<{
  (event: 'close'): void;
  (event: 'select', opening: GreetingOpeningEntry): void;
  (event: 'navigate', opening: GreetingOpeningEntry): void;
}>();

const scrollBody = ref<HTMLElement | null>(null);

const isCurrent = computed(() => Boolean(props.opening && props.currentIndex === props.opening.index));

const paragraphs = computed<string[]>(() => {
  if (!props.opening?.narrative) return [];
  return props.opening.narrative
    .split(/\r?\n+/)
    .map(line => line.trim())
    .filter(Boolean);
});

const currentPos = computed(() =>
  props.opening ? props.allOpenings.findIndex(item => item.index === props.opening?.index) : -1,
);
const prevOpening = computed(() => (currentPos.value > 0 ? props.allOpenings[currentPos.value - 1] : null));
const nextOpening = computed(() =>
  currentPos.value >= 0 && currentPos.value < props.allOpenings.length - 1
    ? props.allOpenings[currentPos.value + 1]
    : null,
);

watch(
  () => props.opening?.index,
  () => {
    nextTick(() => scrollBody.value?.scrollTo({ top: 0 }));
  },
);
</script>

<style lang="scss" scoped>
.reader-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(4, 9, 15, 0.72);
  backdrop-filter: blur(8px);
}

.reader-sheet {
  width: min(820px, 100%);
  max-height: min(88dvh, 860px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg, 14px);
  color: var(--text-primary);
  background: var(--surface-raised);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.56);
}

.reader-header {
  flex-shrink: 0;
  padding: 13px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--line-subtle);
  background: var(--header-bg);
}

.reader-heading {
  min-width: 0;
  display: grid;
  gap: 4px;

  .reader-badge {
    color: var(--gold);
    font-size: 11px;
    font-weight: 600;
  }
  h3 {
    margin: 0;
    overflow: hidden;
    color: var(--text-accent);
    font-size: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.reader-nav-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  color: var(--text-secondary);
  background: var(--surface-inset);
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: var(--line-strong);
    color: var(--gold);
  }
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
}

.reader-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 22px;
  display: grid;
  align-content: start;
  gap: 16px;
  background: var(--paper-surface);
}

.reader-meta-banner {
  padding: 10px 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: var(--surface-inset);
  color: var(--text-secondary);
  font-size: 12px;

  strong {
    color: var(--gold);
    font-weight: 600;
  }
}

.reader-prose {
  display: grid;
  gap: 13px;
  color: var(--text-primary);
  font-size: 15px;
  line-height: 1.92;

  p {
    margin: 0;
    text-indent: 2em;
  }
  .empty-prose {
    text-indent: 0;
    color: var(--text-secondary);
  }
}

.reader-opportunities {
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--choice-surface) 88%, transparent);

  h4 {
    margin: 0 0 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--gold);
    font-size: 12.5px;
  }
  ul {
    margin: 0;
    padding-left: 18px;
    display: grid;
    gap: 5px;
    color: var(--text-primary);
    font-size: 12.5px;
    line-height: 1.6;
  }
}

.reader-footer {
  flex-shrink: 0;
  padding: 11px 16px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid var(--line-subtle);
  background: var(--footer-bg);
}

.secondary-btn,
.primary-btn {
  min-height: 36px;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border-radius: var(--radius-sm, 8px);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.secondary-btn {
  border: 1px solid var(--line-subtle);
  color: var(--text-secondary);
  background: var(--surface-inset);
}

.primary-btn {
  border: 1px solid color-mix(in srgb, var(--gold) 56%, var(--line-strong));
  color: var(--text-accent);
  background: var(--button-active);

  i {
    color: var(--gold);
  }
}

.reader-fade-enter-active,
.reader-fade-leave-active {
  transition: opacity 0.16s ease;
}
.reader-fade-enter-from,
.reader-fade-leave-to {
  opacity: 0;
}

@media screen and (max-width: 680px) {
  .reader-backdrop {
    padding: 0;
    align-items: flex-end;
  }

  .reader-sheet {
    width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    border-radius: 0;
    border-width: 0;
  }

  .reader-header {
    padding: max(10px, env(safe-area-inset-top)) 12px 10px;
    align-items: flex-start;
  }

  .reader-heading {
    h3 {
      white-space: normal;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      font-size: 14.5px;
      line-height: 1.35;
    }
  }

  .icon-btn {
    width: 34px;
    height: 34px;
  }

  .reader-body {
    -webkit-overflow-scrolling: touch;
    padding: 14px;
  }

  .reader-prose {
    font-size: 14px;
  }

  .reader-footer {
    padding: 10px 12px max(12px, env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.45fr);
    gap: 8px;
  }

  .secondary-btn,
  .primary-btn {
    width: 100%;
    justify-content: center;
    min-height: 38px;
    padding: 0 10px;
    font-size: 12px;
    white-space: nowrap;
  }
}

@media screen and (max-width: 350px) {
  .reader-footer {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
