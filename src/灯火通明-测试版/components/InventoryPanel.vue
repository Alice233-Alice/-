<template>
  <div
    ref="inventoryRoot"
    class="panel inventory-panel"
    :data-theme-style="themeStyle"
    :data-theme="themeStore.currentThemeId"
    :class="{ 'reduce-motion': themeStore.preferences.reduceMotion }"
  >
    <section v-for="section in sections" :key="section.key" class="inventory-section">
      <div class="section-header">
        <div class="section-title"><i :class="section.icon"></i> {{ section.title }}</div>
        <span class="section-rule" aria-hidden="true"></span>
        <span class="section-count">{{ section.items.length }} 件</span>
      </div>
      <div v-if="section.items.length" class="items-list">
        <div
          v-for="item in section.items"
          :key="item.uid"
          class="item-strip"
          :data-item-name="item.name"
          tabindex="-1"
          :class="`tier-${item.tier}`"
        >
          <RarityOrnament :tier="item.tier" :theme-style="themeStyle" kind="frame" />
          <RarityOrnament
            :tier="item.tier"
            :theme-style="themeStyle"
            kind="corner"
            :placement="section.key !== 'treasure' || item.count > 1 ? 'bottom-right' : 'top-right'"
          />
          <div class="item-emblem" aria-hidden="true">
            <i :class="item.icon"></i>
          </div>
          <div class="item-body">
            <div class="item-topline">
              <div class="item-title-group">
                <span class="item-name">{{ item.name }}</span
                ><span class="item-rank">
                  <RarityOrnament :tier="item.tier" :theme-style="themeStyle" kind="sigil" />
                  <span>{{ item.rankLabel }}</span>
                </span>
              </div>
              <span v-if="section.key !== 'treasure' || item.count > 1" class="item-count">×{{ item.count }}</span>
            </div>
            <div class="item-desc">{{ item.description }}</div>
          </div>
        </div>
      </div>
      <div v-else class="empty-hint">空空如也</div>
    </section>
    <section class="inventory-section" data-item-name="灵石" tabindex="-1">
      <details class="spirit-stone-valuation">
        <summary class="section-header spirit-stone-summary" :title="'折算说明：' + stoneRateText">
          <span class="section-title"><i class="fa-solid fa-coins" aria-hidden="true"></i> 灵石</span>
          <span class="section-rule" aria-hidden="true"></span>
          <span class="spirit-stone-tag">
            <span class="spirit-stone-valuation-label">折合下品</span>
            <strong>{{ formatNumber(getSpiritStoneTotal(store.本尊.灵石)) }}</strong>
            <svg class="spirit-stone-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </span>
        </summary>
        <div class="spirit-stone-conversion">
          <p class="spirit-stone-rate">
            <template v-for="(rate, index) in stoneRates" :key="rate.grade">
              <span v-if="index" class="spirit-stone-equals">＝</span>
              <span>{{ formatNumber(rate.count) }} {{ rate.grade }}</span>
            </template>
          </p>
          <p class="spirit-stone-note">四品按实际枚数分别持有，百进制用于估值，兑换随剧情结算。</p>
        </div>
      </details>
      <div class="spirit-stone-grid">
        <div
          v-for="grade in SPIRIT_STONE_GRADES"
          :key="grade"
          class="spirit-stone-balance"
          :class="{ 'is-empty': store.本尊.灵石[grade] === 0 }"
          :data-grade="grade"
          :data-item-name="grade"
          tabindex="-1"
        >
          <div class="spirit-stone-caption">
            <span class="spirit-stone-emblem" aria-hidden="true">
              <svg viewBox="0 0 28 28" focusable="false">
                <path class="crystal-face" d="m14 3 10 8-10 14L4 11Z" />
                <path class="crystal-facets" d="M4 11h20M14 3l-5 8 5 14 5-14Z" />
              </svg>
            </span>
            <span class="spirit-stone-name">{{ grade }}</span>
          </div>
          <div class="spirit-stone-value">
            <span class="spirit-stone-count">{{ formatNumber(store.本尊.灵石[grade]) }}</span>
            <span class="spirit-stone-unit">枚</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useDataStore } from '../store';
import { useThemeStore } from '../stores/theme-store';
import { getSpiritStoneTotal, SPIRIT_STONE_GRADES, SPIRIT_STONE_WEIGHTS } from '../schema';
import { focusStageElement } from '../affairs';
import { resolveRarityTier, resolveThemeRarityStyle, type RarityTier } from '../rarity';
import RarityOrnament from './RarityOrnament.vue';

const props = defineProps<{ focusName?: string; focusNonce?: number }>();
const inventoryRoot = ref<HTMLElement>();

interface ParsedInventoryItem {
  uid: string;
  name: string;
  description: string;
  rankLabel: string;
  count: number;
  tier: RarityTier;
  icon: string;
}

const store = useDataStore();
const themeStore = useThemeStore();
const themeStyle = computed(() => resolveThemeRarityStyle(themeStore.currentThemeId));
const stoneRates = [...SPIRIT_STONE_GRADES].reverse().map(grade => ({
  grade,
  count: SPIRIT_STONE_WEIGHTS.极品灵石 / SPIRIT_STONE_WEIGHTS[grade],
}));
const stoneRateText = stoneRates.map(rate => `${formatNumber(rate.count)} ${rate.grade}`).join(' = ');

function resolveItemIcon(name: string, category: 'treasure' | 'ring' | 'misc'): string {
  if (/符|箓|咒/u.test(name)) return 'fa-solid fa-scroll';
  if (/丹|药|液|露|散|膏|酒|茶|果|髓/u.test(name)) return 'fa-solid fa-flask';
  if (/图|卷|简|册|书|经|谱|诀|贴/u.test(name)) return 'fa-solid fa-map';
  if (/印|玺|令|牌|章/u.test(name)) return 'fa-solid fa-stamp';
  if (/剑|刀|刃|枪|戟|锥|针|刺/u.test(name)) return 'fa-solid fa-khanda';
  if (/杖|木|竹|枝|藤|叶|花|莲|松|草/u.test(name)) return 'fa-solid fa-seedling';
  if (/镜|珠|玉|石|晶|佩|环|镯|簪/u.test(name)) return 'fa-solid fa-gem';
  if (/钟|鼎|炉|塔|瓶|壶|钵|匣|盒/u.test(name)) return 'fa-solid fa-gopuram';
  if (category === 'treasure') return 'fa-solid fa-wand-sparkles';
  if (category === 'misc') return 'fa-solid fa-feather-pointed';
  return 'fa-solid fa-dice-d6';
}

function extractSectionItems(
  record: Record<string, any> | undefined,
  category: 'treasure' | 'ring' | 'misc',
): ParsedInventoryItem[] {
  if (!record) return [];
  return Object.entries(record)
    .filter(([key]) => Boolean(key && String(key).trim()))
    .map(([key, raw]) => {
      const name = String(raw?.名称 || key).trim();
      const description = String(raw?.描述 || '暂无描述').trim();
      const rankRaw = String(raw?.品阶 || '凡').trim();
      const count = Math.max(1, Number(raw?.数量 ?? 1) || 1);
      return {
        uid: `${category}:${key}`,
        name,
        description,
        rankLabel: rankRaw || '凡',
        count,
        tier: resolveRarityTier(rankRaw, { fallbackTier: category === 'treasure' ? 'mystic' : 'mortal' }),
        icon: resolveItemIcon(name, category),
      };
    });
}

const sections = computed(() => [
  { key: 'treasure', title: '法宝', icon: 'fa-solid fa-gem', items: extractSectionItems(store.本尊.法宝, 'treasure') },
  { key: 'ring', title: '储物戒', icon: 'fa-solid fa-ring', items: extractSectionItems(store.本尊.背包, 'ring') },
  {
    key: 'misc',
    title: '杂物袋',
    icon: 'fa-solid fa-bag-shopping',
    items: extractSectionItems(store.本尊.杂物袋, 'misc'),
  },
]);
watch(
  [() => props.focusName, () => props.focusNonce],
  async () => {
    if (!props.focusName) return;
    await nextTick();
    focusStageElement(
      Array.from(inventoryRoot.value?.querySelectorAll<HTMLElement>('[data-item-name]') ?? []).find(
        element => element.dataset.itemName === props.focusName,
      ),
    );
  },
  { immediate: true, flush: 'post' },
);

function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(Number(value) || 0);
}
</script>

<style lang="scss" scoped>
@use '../rarity-card' as rarity;

.inventory-panel {
  display: flex;
  flex-direction: column;
  gap: 22px;
  color: var(--text-primary);

  @include rarity.rarity-card-system('.item-strip', '.item-emblem', '.item-rank', '.item-name');

  &[data-theme-style] .item-strip:focus-visible {
    box-shadow: 0 0 0 2px var(--gold);
  }

  &[data-theme='shanhai'],
  &[data-theme='peachPudding'] {
    .item-desc {
      color: color-mix(in srgb, var(--text-primary) 88%, var(--text-secondary));
    }
  }

  &[data-theme-style='classic'] {
    .item-desc {
      font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
      font-weight: 500;
    }
  }

  &[data-theme-style='peach'] .spirit-stone-balance:not(.is-empty) {
    border-radius: 14px;
    outline: 1px dashed color-mix(in srgb, var(--stone-color) 30%, transparent);
    outline-offset: -5px;

    .spirit-stone-emblem {
      border-radius: 9px;
      border-color: rgba(255, 255, 255, 0.9);
      background: color-mix(in srgb, var(--stone-color) 13%, #fff);
      box-shadow:
        inset 0 2px 0 rgba(255, 255, 255, 0.9),
        0 2px 6px color-mix(in srgb, var(--stone-color) 18%, transparent);
    }
  }

  &[data-theme-style='starrail'] .spirit-stone-balance:not(.is-empty) {
    background:
      linear-gradient(
        125deg,
        color-mix(in srgb, var(--stone-color) 14%, transparent),
        transparent 46%,
        rgba(214, 246, 255, 0.08) 72%,
        transparent
      ),
      var(--choice-surface, var(--surface-inset));
    box-shadow:
      0 10px 24px rgba(4, 8, 24, 0.36),
      inset 0 1px 0 rgba(214, 246, 255, 0.24),
      inset 0 0 18px color-mix(in srgb, var(--stone-color) 10%, transparent);

    .spirit-stone-emblem {
      border-color: color-mix(in srgb, var(--stone-color) 48%, rgba(214, 246, 255, 0.4));
      box-shadow:
        0 0 12px color-mix(in srgb, var(--stone-color) 28%, transparent),
        inset 0 1px 0 rgba(255, 255, 255, 0.36);
    }
  }
}

.inventory-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.section-title {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  font:
    700 17px 'Noto Serif SC',
    'Songti SC',
    STSong,
    serif;
  letter-spacing: 0.05em;
  color: var(--text-accent);

  i {
    color: var(--gold);
    font-size: 14px;
  }
}

.section-rule {
  flex: 1;
  min-width: 24px;
  height: 1px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--gold) 28%, var(--line-subtle)), transparent);
}

.section-count {
  flex: none;
  padding: 2px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 68%, transparent);
  color: var(--text-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.spirit-stone-valuation {
  min-width: 0;
}

.spirit-stone-summary {
  padding: 2px 0;
  border-radius: var(--radius-sm, 8px);
  list-style: none;
  cursor: pointer;

  &::-webkit-details-marker {
    display: none;
  }

  &:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 4px;
  }

  .section-title {
    flex: none;
  }
}

.spirit-stone-tag {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
  padding: 4px 12px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background:
    linear-gradient(120deg, color-mix(in srgb, var(--gold) 10%, transparent), transparent),
    color-mix(in srgb, var(--choice-surface) 88%, transparent);
  color: var(--gold);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  transition: border-color 160ms ease;

  strong {
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
}

.spirit-stone-valuation-label {
  white-space: nowrap;
}

.spirit-stone-chevron {
  flex: none;
  width: 12px;
  height: 12px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 160ms ease;
}

.spirit-stone-valuation[open] {
  .spirit-stone-tag {
    border-color: color-mix(in srgb, var(--gold) 55%, transparent);
  }

  .spirit-stone-chevron {
    transform: rotate(180deg);
  }
}

.spirit-stone-conversion {
  margin-top: 10px;
  padding: 11px 14px;
  border: 1px solid color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(100deg, color-mix(in srgb, var(--gold) 6%, transparent), transparent),
    var(--choice-surface);
}

.spirit-stone-rate {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 7px;
  margin: 0;
  color: var(--text-primary);
  font-size: 12px;
  line-height: 1.7;

  > span:not(.spirit-stone-equals) {
    white-space: nowrap;
  }
}

.spirit-stone-equals {
  color: var(--gold);
}

.spirit-stone-note {
  margin: 5px 0 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.7;
}

.spirit-stone-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.spirit-stone-balance {
  --stone-color: var(--jade-soft);
  --stone-tint: 8%;
  --stone-rim: 34%;

  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 17px;
  min-width: 0;
  padding: 13px 14px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--stone-color) var(--stone-rim), var(--line-subtle));
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(145deg, color-mix(in srgb, var(--stone-color) var(--stone-tint), transparent), transparent 62%),
    var(--choice-surface, var(--surface-inset));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 52%, transparent);
  transition:
    border-color 180ms ease,
    transform 180ms ease,
    box-shadow 180ms ease;

  &::before,
  &::after {
    position: absolute;
    z-index: -1;
    pointer-events: none;
    content: '';
  }

  &::before {
    right: -21px;
    bottom: -39px;
    width: 100px;
    aspect-ratio: 1;
    border: 1px solid color-mix(in srgb, var(--stone-color) 14%, transparent);
    background: linear-gradient(40deg, color-mix(in srgb, var(--stone-color) 3%, transparent), transparent 70%);
    transform: rotate(34deg);
  }

  &::after {
    top: 5px;
    left: 5px;
    width: 8px;
    height: 8px;
    border-top: 1px solid color-mix(in srgb, var(--stone-color) 40%, transparent);
    border-left: 1px solid color-mix(in srgb, var(--stone-color) 40%, transparent);
  }

  &[data-grade='中品灵石'] {
    --stone-color: var(--tier-mystic, var(--semantic-info));
  }

  &[data-grade='上品灵石'] {
    --stone-color: var(--tier-earth, #b88cff);
  }

  &[data-grade='极品灵石'] {
    --stone-color: var(--tier-heaven, var(--gold));
  }

  &.is-empty {
    --stone-tint: 3%;
    --stone-rim: 17%;

    box-shadow: none;

    &::before,
    &::after {
      opacity: 0.45;
    }

    .spirit-stone-emblem {
      background: color-mix(in srgb, var(--stone-color) 4%, transparent);
    }

    .spirit-stone-name,
    .spirit-stone-count {
      color: var(--text-secondary);
    }

    .spirit-stone-count {
      text-shadow: none;
    }
  }

  &:focus {
    outline: 2px solid var(--stone-color);
    outline-offset: 3px;
  }
}

.spirit-stone-caption {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.spirit-stone-emblem {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid color-mix(in srgb, var(--stone-color) 21%, transparent);
  border-radius: 5px;
  background: color-mix(in srgb, var(--stone-color) 9%, transparent);
  color: var(--stone-color);

  svg {
    width: 18px;
    height: 18px;
    stroke: currentColor;
    stroke-width: 1.1;
    stroke-linejoin: round;
  }

  .crystal-face {
    fill: currentColor;
    fill-opacity: 0.12;
  }

  .crystal-facets {
    fill: none;
  }
}

.spirit-stone-name {
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
}

.spirit-stone-value {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.spirit-stone-count {
  min-width: 0;
  color: var(--stone-color);
  font-size: 25px;
  font-weight: 600;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 0 20px color-mix(in srgb, var(--stone-color) 18%, transparent);
  overflow-wrap: anywhere;
}

.spirit-stone-unit {
  flex: none;
  color: var(--text-secondary);
  font-size: 11px;
}

@media (hover: hover) {
  .spirit-stone-summary:hover .spirit-stone-tag {
    border-color: color-mix(in srgb, var(--gold) 55%, transparent);
  }

  .spirit-stone-balance:not(.is-empty):hover {
    border-color: color-mix(in srgb, var(--stone-color) 58%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--stone-color) 24%, transparent);
  }
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.item-strip {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  padding: 12px 15px;
}

.item-emblem {
  position: relative;
  z-index: 2;
  width: 34px;
  height: 34px;
  margin-top: 1px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--tier-color) 32%, transparent);
  border-radius: var(--radius-sm, 8px);
  color: var(--tier-color);
  font-size: 13px;
}

.item-body {
  position: relative;
  z-index: 2;
  min-width: 0;
  display: grid;
  gap: 5px;
}

.item-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.item-title-group {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.item-name {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.025em;
  color: var(--text-primary);
}

.item-rank {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border: 1px solid color-mix(in srgb, var(--tier-color) 34%, transparent);
  border-radius: var(--radius-pill, 999px);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--tier-color);
  background: color-mix(in srgb, var(--tier-color) 11%, transparent);
}

.item-count {
  flex: none;
  padding: 1px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 72%, transparent);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gold-soft);
  font-variant-numeric: tabular-nums;
}

.item-desc {
  font-family: 'Noto Sans SC', 'MiSans', 'PingFang SC', 'Microsoft YaHei UI', sans-serif;
  font-size: 13.4px;
  font-weight: 450;
  line-height: 1.72;
  color: color-mix(in srgb, var(--text-primary) 80%, var(--text-secondary));
}

.empty-hint {
  padding: 18px 14px;
  border: 1px dashed var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--choice-surface) 45%, transparent);
  text-align: center;
  font-size: 12px;
  color: var(--text-secondary);
  opacity: 0.78;
}

@media screen and (max-width: 480px) {
  .spirit-stone-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .spirit-stone-balance {
    gap: 14px;
  }

  .spirit-stone-count {
    font-size: 23px;
  }
  .inventory-panel {
    gap: 18px;
  }

  .item-strip {
    grid-template-columns: 30px minmax(0, 1fr);
    gap: 9px;
    padding: 10px 12px;
  }

  .inventory-panel .item-strip.tier-immortal {
    padding-left: 15px;
  }

  .item-emblem {
    width: 30px;
    height: 30px;
    font-size: 11.5px;
  }

  .item-name {
    font-size: 14.5px;
  }

  .item-desc {
    font-size: 12.4px;
  }
}
</style>
