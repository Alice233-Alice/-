<template>
  <div class="panel skills-panel">
    <header class="skills-masthead">
      <div class="masthead-title">
        <h2>
          <i :class="isMortal ? 'fa-solid fa-khanda' : 'fa-solid fa-hand-sparkles'"></i>
          {{ isMortal ? '武学技艺' : '道法神通' }}
        </h2>
        <span
          v-if="mainCultivationArt"
          class="main-art-chip"
          :title="`${isMortal ? '主修武学' : '主修功法'}：${mainCultivationArt}`"
        >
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
      <RarityStripCard
        v-for="item in filteredSkills"
        :key="item.key"
        class="skill-strip"
        :class="`rank-tier-${item.rankTier}`"
        :name="item.name"
        :description="item.description"
        :rank-label="item.rankLabel"
        :tier="item.rankTier"
        :icon="getSkillIcon(item.typeLabel, item.name)"
      >
        <template #title-badge>
          <span class="skill-type">{{ formatSkillTypeLabel(item.typeLabel) }}</span>
        </template>
        <template #footer>
          <div
            class="skill-meta"
            :class="{
              'is-perfected': item.proficiencyLevel === 5,
              'is-transcendent': item.proficiencyLevel >= 6,
            }"
          >
            <span class="skill-proficiency">
              <small>火候</small>
              <i
                v-if="item.proficiencyLevel >= 6"
                class="fa-solid fa-star transcendent-sigil"
                aria-hidden="true"
              ></i>
              <span class="proficiency-label">{{ item.proficiency }}</span>
            </span>
            <span class="proficiency-pips" aria-hidden="true">
              <i v-for="step in 6" :key="step" class="pip" :class="{ filled: step <= item.proficiencyLevel }"></i>
            </span>
          </div>
        </template>
      </RarityStripCard>
    </div>

    <div v-else class="empty-hint">
      <i class="fa-solid fa-wind"></i>
      <span>{{ isMortal ? '尚未习得任何武学招式' : '尚未领悟任何神通术法' }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDataStore } from '../store';
import { resolveRarityTier, type RarityTier } from '../rarity';
import RarityStripCard from './RarityStripCard.vue';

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
const activeFilter = ref<SkillCategory>('all');
const isMortal = computed(() => store.本尊.等级 <= 0);

function formatSkillTypeLabel(typeLabel: '功法' | '神通' | '秘术'): string {
  if (!isMortal.value) return typeLabel;
  if (typeLabel === '神通') return '绝学';
  if (typeLabel === '功法') return '心法';
  return '武技';
}

const PROFICIENCY_LEVELS: Record<string, number> = {
  入门: 1,
  初窥: 1,
  熟练: 2,
  小成: 2,
  初成: 2,
  精通: 3,
  中成: 3,
  融会: 3,
  大成: 4,
  炉火纯青: 4,
  宗师: 4,
  圆满: 5,
  大圆满: 5,
  完美: 5,
  化境: 6,
  返璞归真: 6,
  出神入化: 6,
};

const PROFICIENCY_MATCH_ENTRIES = Object.entries(PROFICIENCY_LEVELS).sort(
  ([labelA, levelA], [labelB, levelB]) => levelB - levelA || labelB.length - labelA.length,
);

function resolveProficiencyLevel(raw: string): number {
  const clean = raw.trim();
  if (PROFICIENCY_LEVELS[clean]) return PROFICIENCY_LEVELS[clean];
  for (const [label, level] of PROFICIENCY_MATCH_ENTRIES) {
    if (clean.includes(label)) return level;
  }
  return 1;
}

function getSkillIcon(typeLabel: '功法' | '神通' | '秘术', name: string): string {
  if (typeLabel === '功法') return 'fa-solid fa-book-journal-whills';
  if (/刀|剑|斩|锋|刃|刺|枪|戟/u.test(name)) return 'fa-solid fa-khanda';
  if (/步|身|踏|轻|纵|跃|影/u.test(name)) return 'fa-solid fa-wind';
  if (/拳|掌|指|爪|劲|骨/u.test(name)) return 'fa-solid fa-hand-fist';
  if (typeLabel === '秘术') return isMortal.value ? 'fa-solid fa-scroll' : 'fa-solid fa-dharmachakra';
  if (/木|春|生|叶|青|林|藤/u.test(name)) return 'fa-solid fa-seedling';
  if (/雷|霆|电|劫/u.test(name)) return 'fa-solid fa-bolt';
  if (/火|炎|焚|阳|日/u.test(name)) return 'fa-solid fa-fire-flame-curved';
  if (/水|冰|霜|雪|海|潮|雨/u.test(name)) return 'fa-solid fa-snowflake';
  if (/盾|障|守|御|钟|甲/u.test(name)) return 'fa-solid fa-shield-halved';
  if (/瞳|目|神|魂|识|幻/u.test(name)) return 'fa-solid fa-eye';
  return isMortal.value ? 'fa-solid fa-khanda' : 'fa-solid fa-hand-sparkles';
}

const mainCultivationArt = computed(() => {
  const raw = store.本尊.功法.trim();
  if (!raw || raw === '无' || raw === '未知') return '';
  return raw.split(/[（(]/)[0]?.trim() || '';
});

const allSkills = computed<ParsedSkillItem[]>(() =>
  Object.entries(store.本尊.神通列表)
    .filter(([key]) => Boolean(key.trim()))
    .map(([key, skill]) => {
      const name = (skill.名称 || key).trim();
      const rankLabel = (skill.品阶 || '凡').trim() || '凡';
      const rawType = (skill.类型 || '神通').trim();
      const typeLabel: '功法' | '神通' | '秘术' = rawType === '功法' || rawType === '秘术' ? rawType : '神通';
      const proficiency = (skill.熟练度 || '入门').trim() || '入门';
      return {
        key,
        name,
        description: (skill.描述 || '暂无描述').trim(),
        typeLabel,
        rankLabel,
        rankTier: resolveRarityTier(rankLabel, { fallbackTier: 'mortal' }),
        proficiency,
        proficiencyLevel: resolveProficiencyLevel(proficiency),
      };
    }),
);

const filterTabs = computed(() => {
  const counts = { 功法: 0, 神通: 0, 秘术: 0 };
  for (const s of allSkills.value) counts[s.typeLabel] += 1;
  const tabs: Array<{ value: SkillCategory; label: string; count: number }> = [
    { value: 'all', label: '全部', count: allSkills.value.length },
  ];
  for (const key of ['神通', '功法', '秘术'] as const) {
    if (counts[key] > 0) tabs.push({ value: key, label: formatSkillTypeLabel(key), count: counts[key] });
  }
  return tabs;
});

const hasMultipleTypes = computed(() => filterTabs.value.length > 2);
const filteredSkills = computed(() =>
  activeFilter.value === 'all' ? allSkills.value : allSkills.value.filter(s => s.typeLabel === activeFilter.value),
);
</script>

<style lang="scss" scoped>
.skills-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: var(--text-primary);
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

.skill-type {
  padding: 1px 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-raised) 68%, transparent);
  font-size: 11.5px;
  font-weight: 600;
  color: color-mix(in srgb, var(--text-primary) 82%, var(--text-secondary));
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
  gap: 4px;

  .pip {
    width: 12px;
    height: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--line-subtle) 82%, transparent);
    transition: background 0.2s ease, box-shadow 0.2s ease;

    &.filled {
      background: var(--tier-color);
      box-shadow: 0 0 8px color-mix(in srgb, var(--tier-color) clamp(0%, calc(38% * var(--glow-scale, 1)), 100%), transparent);
    }
  }
}

.skill-meta.is-perfected {
  .skill-proficiency {
    border-color: color-mix(in srgb, var(--tier-color) 42%, var(--line-subtle));
    color: var(--text-primary);
  }
}

.skill-meta.is-transcendent {
  .skill-proficiency {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--jade));
    background: linear-gradient(
      115deg,
      color-mix(in srgb, var(--jade) 14%, var(--surface-raised)),
      color-mix(in srgb, var(--gold) 16%, var(--surface-raised))
    );
    box-shadow: 0 0 12px color-mix(in srgb, var(--gold) clamp(0%, calc(22% * var(--glow-scale, 1)), 100%), transparent);
  }

  .transcendent-sigil {
    font-size: 9.5px;
    color: var(--gold);
    filter: drop-shadow(0 0 5px color-mix(in srgb, var(--gold) 55%, transparent));
  }

  .proficiency-label {
    background: linear-gradient(90deg, var(--jade), var(--gold));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    font-weight: 700;
  }

  .proficiency-pips .pip.filled {
    background: linear-gradient(90deg, var(--jade), var(--gold));
    box-shadow: 0 0 10px color-mix(in srgb, var(--gold) clamp(0%, calc(46% * var(--glow-scale, 1)), 100%), transparent);
  }
}

:deep(.skill-strip:is(.tier-mortal, .tier-yellow)) .skill-meta:not(.is-transcendent) .proficiency-pips .pip.filled {
  box-shadow: none;
}

:deep(.skill-strip.tier-immortal) .skill-meta:not(.is-transcendent) .proficiency-pips .pip.filled {
  background: linear-gradient(90deg, var(--tier-immortal), var(--tier-heaven));
  box-shadow: 0 0 10px color-mix(in srgb, var(--tier-immortal) clamp(0%, calc(42% * var(--glow-scale, 1)), 100%), transparent);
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
}
</style>
