<template>
  <article class="opening-detail-card" :class="{ 'is-current': isCurrent, 'is-busy': isBusy }">
    <header class="opening-card-head">
      <div class="opening-title-group">
        <span class="opening-index-badge">#{{ opening.index }} · {{ opening.openingLabel }}</span>
        <span v-if="isCurrent" class="current-badge"><i class="fa-solid fa-circle-check"></i> 当前所在开局</span>
      </div>
      <h3 class="opening-subtitle">{{ opening.subtitle || opening.title }}</h3>
    </header>

    <p class="opening-synopsis">{{ opening.summary || opening.preview }}</p>

    <div v-if="opening.protagonist" class="protagonist-fate-box">
      <div class="fate-box-label"><i class="fa-solid fa-compass-drafting"></i> 本尊初始命格</div>
      <div class="fate-chips">
        <span class="fate-chip">
          <b class="chip-dot" :style="{ background: opening.protagonist.realmColor }"></b>
          境界：{{ opening.protagonist.realmLabel }}
        </span>
        <span
          v-if="opening.protagonist.spiritRoot && opening.protagonist.spiritRoot !== '待定'"
          class="fate-chip"
          :title="opening.protagonist.spiritRoot"
        >
          灵根：{{ opening.protagonist.shortSpiritRoot }}
        </span>
        <span
          v-if="opening.protagonist.physique && opening.protagonist.physique !== '待定'"
          class="fate-chip"
          :title="opening.protagonist.physique"
        >
          体质：{{ opening.protagonist.shortPhysique }}
        </span>
        <span
          v-if="opening.protagonist.sect && opening.protagonist.sect !== '待定'"
          class="fate-chip"
          :title="opening.protagonist.sect"
        >
          身份：{{ opening.protagonist.shortSect }}
        </span>
        <span v-if="opening.protagonist.location" class="fate-chip">
          <i class="fa-solid fa-location-dot"></i> {{ opening.protagonist.location }}
        </span>
        <span v-if="opening.heroineInitial?.relation" class="fate-chip relation-chip">
          初识关系：{{ opening.heroineInitial.relation }}
          <template v-if="opening.heroineInitial.favor !== null">（好感 {{ opening.heroineInitial.favor }}）</template>
        </span>
      </div>
    </div>

    <blockquote v-if="opening.quote" class="opening-quote-block">
      <i class="fa-solid fa-quote-left quote-icon" aria-hidden="true"></i>
      <p>{{ opening.quote }}</p>
    </blockquote>

    <footer class="opening-card-actions">
      <button type="button" class="secondary-btn" @click="$emit('preview', opening)">
        <i class="fa-solid fa-book-open"></i>
        <span>预览完整序章</span>
      </button>
      <button
        type="button"
        class="primary-switch-btn"
        :class="{ 'is-current': isCurrent }"
        :disabled="disabled"
        @click="$emit('select', opening)"
      >
        <i
          class="fa-solid"
          :class="isBusy ? 'fa-circle-notch fa-spin' : isCurrent ? 'fa-check' : 'fa-wand-magic-sparkles'"
        ></i>
        <span>{{ isBusy ? '正在切换序章…' : isCurrent && laterCount === 0 ? '当前正在此开局' : '选定此开局' }}</span>
      </button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import type { GreetingOpeningEntry } from '../catalog';

defineProps<{
  opening: GreetingOpeningEntry;
  isCurrent: boolean;
  isBusy: boolean;
  disabled: boolean;
  laterCount: number;
}>();

defineEmits<{
  (event: 'preview', opening: GreetingOpeningEntry): void;
  (event: 'select', opening: GreetingOpeningEntry): void;
}>();
</script>

<style lang="scss" scoped>
.opening-detail-card {
  padding: 15px 16px;
  display: grid;
  gap: 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 12px);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--gold) 5%, var(--surface)),
    color-mix(in srgb, var(--surface-inset) 88%, var(--surface))
  );
  transition: border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    border-color: var(--line-strong);
    box-shadow: 0 10px 26px color-mix(in srgb, var(--stage-shadow) 42%, transparent);
  }
  &.is-current {
    border-color: color-mix(in srgb, var(--jade) 56%, var(--line-strong));
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--jade) 10%, var(--surface)),
      color-mix(in srgb, var(--surface-inset) 86%, var(--surface))
    );
    box-shadow: inset 3px 0 0 var(--jade);
  }
}

.opening-card-head {
  display: grid;
  gap: 6px;
}

.opening-title-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.opening-index-badge {
  padding: 2px 9px;
  border: 1px solid color-mix(in srgb, var(--gold) 38%, var(--line-subtle));
  border-radius: 999px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--surface-inset));
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.current-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 14%, transparent);
  font-size: 11px;
  font-weight: 600;
}

.opening-subtitle {
  margin: 0;
  color: var(--text-accent);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.opening-synopsis {
  margin: 0;
  color: var(--text-primary);
  font-size: 13px;
  line-height: 1.75;
}

.protagonist-fate-box {
  padding: 9px 11px;
  display: grid;
  gap: 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 78%, transparent);
}

.fate-box-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;

  i {
    color: var(--gold);
  }
}

.fate-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.fate-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: 6px;
  color: var(--text-primary);
  background: var(--surface);
  font-size: 11.5px;

  i {
    color: var(--gold);
    font-size: 10px;
  }
}

.relation-chip {
  border-color: color-mix(in srgb, var(--semantic-relation, var(--jade)) 38%, var(--line-subtle));
  color: var(--text-accent);
}

.chip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.opening-quote-block {
  margin: 0;
  padding: 9px 12px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  border-left: 2px solid color-mix(in srgb, var(--gold) 65%, var(--line-strong));
  border-radius: 0 var(--radius-sm, 8px) var(--radius-sm, 8px) 0;
  background: color-mix(in srgb, var(--choice-surface) 84%, transparent);
  color: var(--story-dialogue-color, var(--jade));
  font-size: 12px;
  line-height: 1.68;

  .quote-icon {
    margin-top: 3px;
    opacity: 0.65;
    font-size: 11px;
    flex-shrink: 0;
  }
  p {
    margin: 0;
  }
}

.opening-card-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
}

.secondary-btn,
.primary-switch-btn {
  min-height: 35px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: var(--radius-sm, 8px);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.secondary-btn {
  border: 1px solid var(--line-subtle);
  color: var(--text-secondary);
  background: var(--surface-inset);

  &:hover {
    border-color: var(--line-strong);
    color: var(--text-primary);
    background: var(--button-hover);
  }
}

.primary-switch-btn {
  border: 1px solid color-mix(in srgb, var(--gold) 54%, var(--line-strong));
  color: var(--text-accent);
  background: var(--button-active);

  i {
    color: var(--gold);
  }
  &:hover:not(:disabled) {
    border-color: var(--gold);
    filter: brightness(1.07);
  }
  &.is-current {
    border-color: color-mix(in srgb, var(--jade) 50%, var(--line-strong));
    color: var(--jade);
    background: color-mix(in srgb, var(--jade) 14%, var(--surface-inset));
    i {
      color: var(--jade);
    }
  }
  &:disabled {
    opacity: 0.55;
    cursor: wait;
  }
}

@media screen and (max-width: 640px) {
  .opening-detail-card {
    padding: 12px 13px;
    gap: 10px;
  }

  .opening-card-head,
  .protagonist-fate-box,
  .opening-quote-block {
    min-width: 0;
  }

  .opening-subtitle {
    font-size: 15px;
    line-height: 1.38;
  }

  .opening-synopsis {
    font-size: 12.5px;
    line-height: 1.68;
  }

  .fate-chip {
    max-width: 100%;
    white-space: normal;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .opening-card-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
    gap: 8px;
  }

  .secondary-btn,
  .primary-switch-btn {
    width: 100%;
    min-height: 38px;
    padding: 0 10px;
    white-space: nowrap;
  }
}

@media screen and (max-width: 350px) {
  .opening-card-actions {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
