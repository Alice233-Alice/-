<template>
  <div
    class="panel skills-panel"
    :data-theme-style="themeStyle"
    :data-theme="themeStore.currentThemeId"
    :class="{ 'reduce-motion': themeStore.preferences.reduceMotion }"
  >
    <header class="skills-masthead">
      <div class="masthead-title">
        <h2><i class="fa-solid fa-hand-sparkles"></i>道法神通</h2>
        <span v-if="mainCultivationArt" class="main-art-chip" :title="`主修功法：${mainCultivationArt}`">
          <i class="fa-solid fa-scroll"></i>主修 · {{ mainCultivationArt }}
        </span>
      </div>
      <div v-if="allSkills.length > 0" class="masthead-stats">
        <template v-if="hasMultipleTypes">
          <button
            v-for="tab in filterTabs"
            :key="tab.value"
            type="button"
            class="filter-pill"
            :class="{ active: activeFilter === tab.value }"
            @click="activeFilter = tab.value"
          >
            {{ tab.label }} <span>{{ tab.count }}</span>
          </button>
        </template>
        <span v-else class="total-pill">共习得 {{ allSkills.length }} 门</span>
      </div>
    </header>

    <div v-if="allSkills.length > 0" class="skills-list">
      <article
        v-for="item in filteredSkills"
        :key="item.key"
        class="skill-strip"
        :class="`rank-tier-${item.rankTier}`"
      >
        <RarityOrnament :tier="item.rankTier" :theme-style="themeStyle" kind="frame" />
        <RarityOrnament :tier="item.rankTier" :theme-style="themeStyle" kind="corner" placement="bottom-right" />
        <div class="skill-emblem" aria-hidden="true">
          <i :class="getSkillIcon(item.typeLabel, item.name)"></i>
        </div>

        <div class="skill-body">
          <div class="skill-header">
            <div class="skill-title-group">
              <span class="skill-name">{{ item.name }}</span>
              <span class="skill-type">{{ item.typeLabel }}</span>
            </div>
            <span class="skill-rank">
              <RarityOrnament :tier="item.rankTier" :theme-style="themeStyle" kind="sigil" />
              <span>{{ item.rankLabel }}</span>
            </span>
          </div>

          <div class="skill-desc">{{ item.description }}</div>

          <div class="skill-meta">
            <span class="skill-proficiency">
              <small>火候</small>{{ item.proficiency }}
            </span>
            <span class="proficiency-pips" aria-hidden="true">
              <i v-for="step in 5" :key="step" class="pip" :class="{ filled: step <= item.proficiencyLevel }"></i>
            </span>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty-hint">
      <i class="fa-solid fa-wind"></i>
      <span>尚未领悟任何神通术法</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDataStore } from '../store';
import { useThemeStore } from '../stores/theme-store';
import { resolveRarityTier, resolveThemeRarityStyle, type RarityTier } from '../rarity';
import RarityOrnament from './RarityOrnament.vue';

type SkillCategory = 'all' | '功法' | '神通' | '秘术';

interface ParsedSkillItem {
  key: string;
  name: string;
  description: string;
  typeLabel: '功法' | '神通' | '秘术';
  rankLabel: string;
  rankTier: RarityTier;
  proficiency: string;
  proficiencyLevel: number;
}

const store = useDataStore();
const themeStore = useThemeStore();
const themeStyle = computed(() => resolveThemeRarityStyle(themeStore.currentThemeId));
const activeFilter = ref<SkillCategory>('all');

const PROFICIENCY_LEVELS: Record<string, number> = {
  入门: 1,
  初窥: 1,
  熟练: 2,
  小成: 2,
  精通: 3,
  融会: 3,
  大成: 4,
  炉火纯青: 4,
  圆满: 5,
  大圆满: 5,
  化境: 5,
  返璞归真: 5,
};

function resolveProficiencyLevel(raw: string): number {
  const clean = raw.trim();
  if (PROFICIENCY_LEVELS[clean]) return PROFICIENCY_LEVELS[clean];
  for (const [label, level] of Object.entries(PROFICIENCY_LEVELS)) {
    if (clean.includes(label)) return level;
  }
  return 1;
}

function getSkillIcon(typeLabel: '功法' | '神通' | '秘术', name: string): string {
  if (typeLabel === '功法') return 'fa-solid fa-book-journal-whills';
  if (typeLabel === '秘术') return 'fa-solid fa-dharmachakra';
  if (/剑|斩|锋/u.test(name)) return 'fa-solid fa-khanda';
  if (/木|春|生|叶|青|林|藤/u.test(name)) return 'fa-solid fa-seedling';
  if (/雷|霆|电|劫/u.test(name)) return 'fa-solid fa-bolt';
  if (/火|炎|焚|阳|日/u.test(name)) return 'fa-solid fa-fire-flame-curved';
  if (/水|冰|霜|雪|海|潮|雨/u.test(name)) return 'fa-solid fa-snowflake';
  if (/盾|障|守|御|钟|甲/u.test(name)) return 'fa-solid fa-shield-halved';
  if (/瞳|目|神|魂|识|幻/u.test(name)) return 'fa-solid fa-eye';
  return 'fa-solid fa-hand-sparkles';
}

const mainCultivationArt = computed(() => {
  const raw = String(store.本尊.功法 ?? '').trim();
  if (!raw || raw === '无' || raw === '未知') return '';
  return raw.split(/[（(]/)[0]?.trim() || '';
});

const allSkills = computed<ParsedSkillItem[]>(() => {
  const rawMap = store.本尊.神通列表 ?? {};
  return Object.entries(rawMap)
    .filter(([key]) => Boolean(key && String(key).trim()))
    .map(([key, skill]) => {
      const name = String(skill?.名称 || key).trim();
      const rankLabel = String(skill?.品阶 || '凡').trim() || '凡';
      const rawType = String(skill?.类型 || '神通').trim();
      const typeLabel: '功法' | '神通' | '秘术' = rawType === '功法' || rawType === '秘术' ? rawType : '神通';
      const proficiency = String(skill?.熟练度 || '入门').trim() || '入门';
      return {
        key: String(key),
        name,
        description: String(skill?.描述 || '暂无描述').trim(),
        typeLabel,
        rankLabel,
        rankTier: resolveRarityTier(rankLabel, { fallbackTier: 'mortal' }),
        proficiency,
        proficiencyLevel: resolveProficiencyLevel(proficiency),
      };
    });
});

const filterTabs = computed(() => {
  const counts = { 功法: 0, 神通: 0, 秘术: 0 };
  for (const s of allSkills.value) counts[s.typeLabel] += 1;
  const tabs: Array<{ value: SkillCategory; label: string; count: number }> = [
    { value: 'all', label: '全部', count: allSkills.value.length },
  ];
  for (const key of ['神通', '功法', '秘术'] as const) {
    if (counts[key] > 0) tabs.push({ value: key, label: key, count: counts[key] });
  }
  return tabs;
});

const hasMultipleTypes = computed(() => filterTabs.value.length > 2);
const filteredSkills = computed(() =>
  activeFilter.value === 'all' ? allSkills.value : allSkills.value.filter(s => s.typeLabel === activeFilter.value),
);
</script>

<style lang="scss" scoped>
@use '../rarity-card' as rarity;

.skills-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: var(--text-primary);

  @include rarity.rarity-card-system('.skill-strip', '.skill-emblem', '.skill-rank', '.skill-name');

  &[data-theme='shanhai'],
  &[data-theme='peachPudding'] {
    .skill-desc {
      color: color-mix(in srgb, var(--text-primary) 88%, var(--text-secondary));
    }
  }

  &[data-theme-style='classic'] {
    .skill-desc {
      font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
      font-weight: 500;
    }
  }
}

.skills-masthead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-subtle);
}

.masthead-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;

  h2 {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--text-accent);
    font:
      600 18px 'Noto Serif SC',
      'Songti SC',
      STSong,
      serif;
    letter-spacing: 0.06em;

    i {
      color: var(--gold);
      font-size: 15px;
    }
  }
}

.main-art-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border: 1px solid color-mix(in srgb, var(--jade) 32%, var(--line-subtle));
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 10%, var(--choice-surface));
  color: var(--jade);
  font-size: 11px;
  font-weight: 500;

  i {
    font-size: 10px;
  }
}

.masthead-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.total-pill {
  padding: 3px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 72%, transparent);
  color: var(--text-secondary);
  font-size: 11.5px;
}

.filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.16s ease;

  span {
    opacity: 0.78;
    font-variant-numeric: tabular-nums;
  }

  &:hover {
    color: var(--text-primary);
    border-color: var(--line-strong);
  }

  &.active {
    color: var(--gold);
    border-color: color-mix(in srgb, var(--gold) 48%, var(--line-strong));
    background: var(--button-active);
    font-weight: 600;
  }
}

.skills-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.skill-strip {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  align-items: start;
  gap: 13px;
  padding: 14px 16px;
}

.skill-emblem {
  position: relative;
  z-index: 2;
  width: 36px;
  height: 36px;
  margin-top: 1px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--tier-color) 34%, transparent);
  border-radius: var(--radius-sm, 8px);
  color: var(--tier-color);
  font-size: 14px;
}

.skill-body {
  position: relative;
  z-index: 2;
  min-width: 0;
  display: grid;
  gap: 7px;
}

.skill-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.skill-title-group {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.skill-name {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.03em;
  color: var(--text-primary);
}

.skill-type {
  padding: 1px 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 68%, transparent);
  font-size: 11.5px;
  font-weight: 600;
  color: color-mix(in srgb, var(--text-primary) 82%, var(--text-secondary));
}

.skill-rank {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  border: 1px solid color-mix(in srgb, var(--tier-color) 36%, transparent);
  border-radius: var(--radius-pill, 999px);
  font-size: 11px;
  font-weight: 600;
  color: var(--tier-color);
  background: color-mix(in srgb, var(--tier-color) 12%, transparent);
  letter-spacing: 0.04em;
}

.skill-desc {
  margin: 0;
  font-family: 'Noto Sans SC', 'MiSans', 'PingFang SC', 'Microsoft YaHei UI', sans-serif;
  font-size: 13.6px;
  font-weight: 450;
  line-height: 1.74;
  color: color-mix(in srgb, var(--text-primary) 80%, var(--text-secondary));
}

.skill-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 2px;
}

.skill-proficiency {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 66%, transparent);
  border: 1px solid color-mix(in srgb, var(--line-subtle) 80%, transparent);
  font-size: 11.5px;
  font-weight: 600;
  color: color-mix(in srgb, var(--text-primary) 82%, var(--text-secondary));

  small {
    color: var(--text-secondary);
    font-size: 10px;
  }
}

.proficiency-pips {
  display: inline-flex;
  align-items: center;
  gap: 5px;

  .pip {
    width: 14px;
    height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--line-subtle) 82%, transparent);
    transition: background 0.2s ease;

    &.filled {
      background: var(--tier-color);
      box-shadow: 0 0 8px color-mix(in srgb, var(--tier-color) 38%, transparent);
    }
  }
}

.skill-strip:is(.rank-tier-mortal, .rank-tier-yellow) .proficiency-pips .pip.filled {
  box-shadow: none;
}

.skill-strip.rank-tier-immortal .proficiency-pips .pip.filled {
  background: linear-gradient(90deg, var(--tier-immortal), var(--tier-heaven));
  box-shadow: 0 0 10px color-mix(in srgb, var(--tier-immortal) 42%, transparent);
}

.empty-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 36px 16px;
  border: 1px dashed var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--choice-surface) 55%, transparent);
  text-align: center;
  font-size: 12.5px;
  color: var(--text-secondary);

  i {
    color: var(--gold);
    font-size: 18px;
    opacity: 0.72;
  }
}

@media screen and (max-width: 480px) {
  .skills-list {
    gap: 10px;
  }

  .skill-strip {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 10px;
    padding: 11px 12px;
  }

  .skills-panel .skill-strip.rank-tier-immortal {
    padding-left: 15px;
  }

  .skill-emblem {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }

  .skill-name {
    font-size: 15px;
  }

  .skill-desc {
    font-size: 12.5px;
  }
}
</style>
