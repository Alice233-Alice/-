<template>
  <section
    v-if="journeys.current"
    class="journey-trail"
    :class="{ 'trail-settled': journeys.current.状态 === '已落幕' }"
    aria-label="当前行旅"
  >
    <button type="button" class="trail-heading" @click="affairs.navigate('journey', journeys.currentId)">
      <span class="trail-title">
        <i :class="journeys.current.状态 === '已落幕' ? 'fa-solid fa-stamp' : 'fa-solid fa-book-open'"></i>
        <span>{{ journeys.current.名称 }}</span>
      </span>
      <span class="trail-meta">
        <span v-if="journeys.current.状态 === '已落幕'" class="trail-seal">
          {{ journeys.current.落幕题名 || '卷终' }}
        </span>
        <span v-else class="trail-act">{{ journeys.current.当前幕次 || '初探' }}</span>
        <span v-for="name in journeys.current.同行人" :key="name" class="trail-companion">{{ name }}</span>
        <small>{{ journeys.current.状态 }}</small>
      </span>
      <i class="fa-solid fa-angle-right trail-arrow"></i>
    </button>
    <p v-if="journeys.current.状态 === '已落幕'" class="trail-copy trail-echo">
      {{ journeys.current.落幕余响 || '此行已有归处，沿途所得留在手札中。' }}
    </p>
    <p v-else-if="journeys.current.状态 === '暂歇'" class="trail-copy">此行暂歇，牵挂与所得留在手札中。</p>
    <p v-else-if="journeys.current.局势风向" class="trail-copy trail-wind">
      <i class="fa-solid fa-wind"></i>{{ journeys.current.局势风向 }}
    </p>
    <p v-else-if="['待启程', '进行中'].includes(journeys.current.状态) && journeys.current.下一步" class="trail-copy">
      {{ journeys.current.下一步 }}
    </p>
  </section>
  <section v-else class="journey-trail trail-portal" aria-label="主动寻途">
    <button
      type="button"
      class="trail-heading"
      @click="
        journeys.panelOpen = true;
        affairs.navigate('journey', '');
      "
    >
      <span class="trail-title">
        <span class="trail-lantern-mark" aria-hidden="true"><i class="fa-solid fa-compass"></i></span>
        <span>山河引灯 · 寻一段远途</span>
      </span>
      <small class="trail-subtitle">即刻问路择程，或翻阅云端藏书奇谭</small>
      <i class="fa-solid fa-angle-right trail-arrow"></i>
    </button>
  </section>
</template>

<script setup lang="ts">
import { useJourneyStore } from '../stores/journey-store';
import { useAffairsStore } from '../stores/affairs-store';

const journeys = useJourneyStore();
const affairs = useAffairsStore();
</script>

<style scoped lang="scss">
.journey-trail {
  position: relative;
  overflow: hidden;
  margin: 18px auto;
  padding: 11px 15px;
  border: 1px solid color-mix(in srgb, var(--gold) 28%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    radial-gradient(circle at 96% 12%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 46%),
    linear-gradient(108deg, color-mix(in srgb, var(--gold) 8%, transparent), transparent 62%),
    var(--choice-surface, var(--surface-inset));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--gold) 10%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease;
  min-width: 0;
  overflow-wrap: anywhere;

  &:hover {
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-strong));
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--gold) 18%, transparent),
      inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 64%, transparent);
  }
}
.trail-portal {
  border-color: color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
  background:
    radial-gradient(circle at 92% 18%, color-mix(in srgb, var(--gold) 18%, transparent), transparent 52%),
    linear-gradient(112deg, color-mix(in srgb, var(--gold) 10%, transparent), transparent 64%),
    var(--choice-surface, var(--surface-inset));
}
.trail-settled {
  border-color: color-mix(in srgb, var(--crimson) 34%, var(--gold) 24%);
}
.trail-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--gold);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: start;
  cursor: pointer;
}
.trail-heading:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
}
.trail-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  letter-spacing: 0.04em;
}
.trail-lantern-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-pill, 999px);
  border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent);
  background: color-mix(in srgb, var(--gold) 14%, transparent);
  font-size: 11px;
}
.trail-meta {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.trail-act,
.trail-seal,
.trail-companion {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: var(--radius-pill, 999px);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.5;
}
.trail-act {
  border: 1px solid color-mix(in srgb, var(--gold) 36%, transparent);
  background: color-mix(in srgb, var(--gold) 12%, transparent);
  color: var(--gold);
}
.trail-seal {
  border: 1px solid color-mix(in srgb, var(--crimson) 48%, transparent);
  background: color-mix(in srgb, var(--crimson) 14%, transparent);
  color: color-mix(in srgb, var(--crimson) 70%, var(--text-primary));
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
}
.trail-companion {
  border: 1px solid color-mix(in srgb, var(--jade) 36%, transparent);
  background: color-mix(in srgb, var(--jade) 10%, transparent);
  color: var(--jade);
}
.trail-meta > small,
.trail-subtitle {
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 400;
}
.trail-arrow {
  margin-left: auto;
  opacity: 0.72;
}
.trail-copy {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.75;
}
.trail-wind {
  color: color-mix(in srgb, var(--semantic-warning, var(--gold)) 72%, var(--text-primary));
}
.trail-wind i {
  margin-right: 6px;
  color: var(--semantic-warning, var(--gold));
}
.trail-echo {
  color: var(--text-accent, var(--text-primary));
  font-style: italic;
}
</style>
