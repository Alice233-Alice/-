<template>
  <div
    class="rarity-strip-host"
    :data-theme-style="resolvedThemeStyle"
    :data-theme="themeStore.currentThemeId"
    :class="{ 'reduce-motion': themeStore.preferences.reduceMotion }"
  >
    <component
      :is="tag"
      v-bind="$attrs"
      class="rarity-strip"
      :class="[`tier-${tier}`, `size-${size}`]"
    >
      <RarityOrnament :tier="tier" :theme-style="resolvedThemeStyle" kind="frame" />
      <RarityOrnament :tier="tier" :theme-style="resolvedThemeStyle" kind="corner" :placement="cornerPlacement" />
      <div class="rarity-emblem" aria-hidden="true">
        <i :class="icon"></i>
      </div>

      <div class="rarity-body">
        <div class="rarity-topline">
          <div class="rarity-title-group">
            <span class="rarity-name">{{ name }}</span>
            <slot name="title-badge" />
            <span v-if="rankPosition === 'inline'" class="rarity-rank">
              <RarityOrnament :tier="tier" :theme-style="resolvedThemeStyle" kind="sigil" />
              <span>{{ rankLabel }}</span>
            </span>
          </div>

          <span v-if="rankPosition === 'end'" class="rarity-rank">
            <RarityOrnament :tier="tier" :theme-style="resolvedThemeStyle" kind="sigil" />
            <span>{{ rankLabel }}</span>
          </span>
          <slot name="topline-end" />
        </div>

        <div class="rarity-desc">{{ description }}</div>
        <slot name="footer" />
      </div>
    </component>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { resolveThemeRarityStyle, type RarityTier, type ThemeRarityStyle } from '../rarity';
import { useThemeStore } from '../stores/theme-store';
import RarityOrnament from './RarityOrnament.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    name: string;
    description: string;
    rankLabel: string;
    tier: RarityTier;
    icon: string;
    tag?: 'div' | 'article';
    size?: 'compact' | 'regular';
    rankPosition?: 'inline' | 'end';
    cornerPlacement?: 'top-right' | 'bottom-right';
    themeStyle?: ThemeRarityStyle;
  }>(),
  {
    tag: 'article',
    size: 'regular',
    rankPosition: 'end',
    cornerPlacement: 'bottom-right',
    themeStyle: undefined,
  },
);

const themeStore = useThemeStore();
const resolvedThemeStyle = computed(() => props.themeStyle ?? resolveThemeRarityStyle(themeStore.currentThemeId));
</script>

<style lang="scss" scoped>
@use '../rarity-card' as rarity;

.rarity-strip-host {
  display: contents;

  @include rarity.rarity-card-system('.rarity-strip', '.rarity-emblem', '.rarity-rank', '.rarity-name');

  &[data-theme-style] .rarity-strip:focus-visible {
    box-shadow: 0 0 0 2px var(--gold);
  }

  &[data-theme='shanhai'],
  &[data-theme='peachPudding'] {
    .rarity-desc {
      color: color-mix(in srgb, var(--text-primary) 88%, var(--text-secondary));
    }
  }

  &[data-theme-style='classic'] {
    .rarity-desc {
      font-family: 'Noto Serif SC', 'Noto Sans SC', serif;
      font-weight: 500;
    }
  }
}

.rarity-strip {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  align-items: start;
  gap: 13px;
  padding: 14px 16px;

  &.size-compact {
    grid-template-columns: 34px minmax(0, 1fr);
    gap: 12px;
    padding: 12px 15px;

    .rarity-emblem {
      width: 34px;
      height: 34px;
      font-size: 13px;
    }

    .rarity-body {
      gap: 5px;
    }

    .rarity-name {
      font-size: 16px;
      letter-spacing: 0.025em;
    }

    .rarity-rank {
      padding: 1px 8px;
      font-size: 10.5px;
      letter-spacing: 0.06em;
    }

    .rarity-desc {
      font-size: 13.4px;
      line-height: 1.72;
    }
  }
}

.rarity-emblem {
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

.rarity-body {
  position: relative;
  z-index: 2;
  min-width: 0;
  display: grid;
  gap: 7px;
}

.rarity-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.rarity-title-group {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.rarity-name {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.03em;
  color: var(--text-primary);
}

.rarity-rank {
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

.rarity-desc {
  margin: 0;
  font-family: 'Noto Sans SC', 'MiSans', 'PingFang SC', 'Microsoft YaHei UI', sans-serif;
  font-size: 13.6px;
  font-weight: 450;
  line-height: 1.74;
  color: color-mix(in srgb, var(--text-primary) 80%, var(--text-secondary));
}

@media screen and (max-width: 480px) {
  .rarity-strip {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 10px;
    padding: 11px 12px;

    &.tier-immortal {
      padding-left: 15px;
    }

    &.size-compact {
      grid-template-columns: 30px minmax(0, 1fr);
      gap: 9px;
      padding: 10px 12px;

      &.tier-immortal {
        padding-left: 15px;
      }

      .rarity-emblem {
        width: 30px;
        height: 30px;
        font-size: 11.5px;
      }

      .rarity-name {
        font-size: 14.5px;
      }

      .rarity-desc {
        font-size: 12.4px;
      }
    }
  }

  .rarity-emblem {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }

  .rarity-name {
    font-size: 15px;
  }

  .rarity-desc {
    font-size: 12.5px;
  }
}
</style>
