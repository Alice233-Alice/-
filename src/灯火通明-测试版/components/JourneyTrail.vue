<template>
  <section v-if="journeys.current" class="journey-trail" aria-label="当前行旅">
    <button type="button" class="trail-heading" @click="affairs.navigate('journey', journeys.currentId)">
      <i class="fa-solid fa-book-open"></i><span>{{ journeys.current.名称 }}</span
      ><small>{{ journeys.current.篇章 }} · {{ journeys.current.状态 }}</small
      ><i class="fa-solid fa-angle-right"></i>
    </button>
    <p v-if="['待启程', '进行中'].includes(journeys.current.状态) && journeys.current.下一步">
      {{ journeys.current.下一步 }}
    </p>
    <p v-else-if="journeys.current.状态 === '暂歇'">此行暂歇，牵挂与所得留在手札中。</p>
    <p v-else-if="journeys.current.状态 === '已落幕'">此行已有归处，沿途所得留在手札中。</p>
  </section>
  <section v-else class="journey-trail" aria-label="主动寻途">
    <button
      type="button"
      class="trail-heading"
      @click="
        journeys.panelOpen = true;
        affairs.navigate('journey', '');
      "
    >
      <i class="fa-solid fa-compass"></i><span>寻一段远途</span><small>看看眼前之外，还有什么值得追寻</small
      ><i class="fa-solid fa-angle-right"></i>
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
  margin: 18px auto;
  padding: 9px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 22%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(105deg, color-mix(in srgb, var(--gold) 7%, transparent), transparent 62%),
    var(--choice-surface, var(--surface-inset));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 48%, transparent);
  transition: border-color 0.16s ease, background 0.16s ease;

  &:hover {
    border-color: var(--line-strong);
    background:
      linear-gradient(105deg, color-mix(in srgb, var(--gold) 12%, transparent), transparent 68%),
      color-mix(in srgb, var(--gold) 5%, var(--choice-surface, var(--surface-inset)));
  }
}
.trail-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--gold);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-align: start;
  cursor: pointer;
}
.trail-heading > small {
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 400;
}
.trail-heading > i:last-child {
  margin-left: auto;
  opacity: 0.7;
}
p {
  margin: 5px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}
</style>
