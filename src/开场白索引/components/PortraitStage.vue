<template>
  <div v-if="heroine" class="heroine-showcase-column">
    <div class="portrait-card-stage" :class="{ 'is-flipped': store.portraitFlipped }">
      <div
        v-if="store.currentPortraitUrl"
        class="portrait-ambient-echo"
        :style="{ backgroundImage: `url('${store.currentPortraitUrl}')` }"
      ></div>

      <div v-if="heroine.dualSoulPortraits" class="dual-soul-switch" role="group" aria-label="一体双魂切换">
        <button
          type="button"
          :class="{ active: store.activeDualSoul === '虞汐' }"
          @click.stop="store.setDualSoul('虞汐')"
        >
          虞汐 · 温软
        </button>
        <button
          type="button"
          :class="{ active: store.activeDualSoul === '虞颜' }"
          @click.stop="store.setDualSoul('虞颜')"
        >
          虞颜 · 幽冷
        </button>
      </div>

      <span class="portrait-side-pill">
        {{ store.portraitFlipped ? '心语背面' : '仙姿正面' }}
        <template v-if="poolLength > 0"> · {{ displayIndex }}/{{ poolLength }}</template>
      </span>

      <div class="portrait-frame-box" @click="store.togglePortraitFlip()">
        <img
          v-if="store.currentPortraitUrl"
          :key="store.currentPortraitUrl"
          :src="store.currentPortraitUrl"
          :alt="`${heroine.name}立绘`"
          class="portrait-main-img"
        />
        <div v-else class="portrait-fallback">
          <span>{{ heroine.name.slice(0, 1) }}</span>
          <small>暂无立绘资源</small>
        </div>

        <div class="portrait-bottom-gradient">
          <div class="portrait-title-row">
            <h3>{{ displayHeroineTitle }}</h3>
            <span class="realm-pill" :style="{ '--realm-color': heroine.realmColor }">{{ heroine.realm }}</span>
          </div>
          <p v-if="store.portraitFlipped" class="portrait-back-quote">「{{ heroine.defaultQuote }}」</p>
          <p v-else class="portrait-epithet">{{ heroine.epithet }}</p>
        </div>
      </div>

      <div class="portrait-toolbar" @click.stop>
        <button
          type="button"
          title="上一张立绘"
          aria-label="上一张立绘"
          :disabled="poolLength <= 1"
          @click="store.stepPortrait(-1)"
        >
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button
          type="button"
          title="随机更换立绘"
          aria-label="随机更换立绘"
          :disabled="poolLength <= 1"
          @click="store.stepPortrait('random')"
        >
          <i class="fa-solid fa-shuffle"></i>
          <span>换装</span>
        </button>
        <button
          type="button"
          title="下一张立绘"
          aria-label="下一张立绘"
          :disabled="poolLength <= 1"
          @click="store.stepPortrait(1)"
        >
          <i class="fa-solid fa-chevron-right"></i>
        </button>
        <span class="toolbar-divider"></span>
        <button
          type="button"
          :class="{ active: store.portraitFlipped }"
          title="翻转正背面"
          aria-label="翻转正背面"
          @click="store.togglePortraitFlip()"
        >
          <i class="fa-solid fa-rotate"></i>
          <span>{{ store.portraitFlipped ? '正面' : '背面' }}</span>
        </button>
        <button
          type="button"
          title="全屏鉴赏大图"
          aria-label="全屏鉴赏大图"
          :disabled="!store.currentPortraitUrl"
          @click="store.lightboxOpen = true"
        >
          <i class="fa-solid fa-magnifying-glass-plus"></i>
        </button>
      </div>
    </div>

    <section class="heroine-lore-card" aria-label="红颜玉历档案">
      <div class="persona-tags">
        <span v-for="tag in heroine.tags" :key="tag" class="persona-tag">{{ tag }}</span>
      </div>

      <p class="heroine-tagline">{{ heroine.tagline }}</p>

      <dl class="jade-ledger-grid">
        <div>
          <dt><i class="fa-solid fa-seedling"></i>先天根骨</dt>
          <dd :title="heroine.spiritRoot">{{ heroine.spiritRoot }}</dd>
        </div>
        <div>
          <dt><i class="fa-solid fa-yin-yang"></i>特殊道体</dt>
          <dd :title="heroine.physique">{{ heroine.physique }}</dd>
        </div>
        <div>
          <dt><i class="fa-solid fa-mountain-sun"></i>宗属居地</dt>
          <dd :title="heroine.affiliation">{{ heroine.affiliation }}</dd>
        </div>
        <div>
          <dt><i class="fa-solid fa-wand-sparkles"></i>本命道器</dt>
          <dd :title="heroine.weapon">{{ heroine.weapon }}</dd>
        </div>
      </dl>

      <details v-if="heroine.appearanceNote || heroine.temperamentNote" class="lore-more-details">
        <summary>
          <span><i class="fa-solid fa-feather-pointed"></i> 仙姿与风骨小传</span>
          <i class="fa-solid fa-chevron-down summary-caret"></i>
        </summary>
        <div class="lore-more-body">
          <p v-if="heroine.appearanceNote"><strong>【仙姿】</strong>{{ heroine.appearanceNote }}</p>
          <p v-if="heroine.temperamentNote"><strong>【性情】</strong>{{ heroine.temperamentNote }}</p>
        </div>
      </details>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { HeroineProfile } from '../catalog';
import { useGreetingIndexStore } from '../store';

const props = defineProps<{ heroine: HeroineProfile | null }>();
const store = useGreetingIndexStore();

const poolLength = computed(() => store.currentPortraitPool.length);
const displayIndex = computed(() => {
  const len = poolLength.value;
  if (len === 0) return 0;
  return ((store.portraitIndex % len) + len) % len + 1;
});

const displayHeroineTitle = computed(() => {
  if (!props.heroine) return '';
  if (props.heroine.dualSoulPortraits) {
    return `${props.heroine.name} · ${store.activeDualSoul}`;
  }
  return props.heroine.name;
});
</script>

<style lang="scss" scoped>
.heroine-showcase-column {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  padding-right: 2px;
}

.portrait-card-stage {
  position: relative;
  flex: 0 0 auto;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-md, 12px);
  background: var(--surface-inset);
  overflow: hidden;
  box-shadow: var(--card-shadow, 0 14px 34px rgba(0, 0, 0, 0.32));
}

.portrait-ambient-echo {
  position: absolute;
  inset: -18px;
  background-position: center 22%;
  background-size: cover;
  filter: blur(22px) saturate(1.08) brightness(0.55);
  opacity: 0.42;
  pointer-events: none;
}

.dual-soul-switch {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 4;
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface-raised) 86%, transparent);
  backdrop-filter: blur(8px);

  button {
    padding: 3px 9px;
    border: 0;
    border-radius: 999px;
    color: var(--text-secondary);
    background: transparent;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;

    &.active {
      color: var(--gold);
      background: var(--button-active);
    }
  }
}

.portrait-side-pill {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 4;
  padding: 3px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: 999px;
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  backdrop-filter: blur(8px);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.portrait-frame-box {
  position: relative;
  z-index: 2;
  width: 100%;
  height: clamp(275px, 44dvh, 396px);
  padding: 10px 14px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
}

.portrait-main-img {
  width: auto;
  max-width: 100%;
  height: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  object-position: center top;
  border-radius: 9px 9px 0 0;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  transition: transform 0.35s ease;
}

.portrait-frame-box:hover .portrait-main-img {
  transform: scale(1.02);
}

.portrait-fallback {
  display: grid;
  place-items: center;
  gap: 6px;
  color: var(--text-secondary);

  span {
    width: 64px;
    height: 64px;
    display: grid;
    place-items: center;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    color: var(--gold);
    font-size: 26px;
    font-weight: 700;
  }
  small {
    font-size: 11px;
  }
}

.portrait-bottom-gradient {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  padding: 28px 14px 11px;
  background: linear-gradient(180deg, transparent 0%, rgba(6, 12, 18, 0.78) 52%, rgba(4, 9, 14, 0.94) 100%);
  color: #f6f1e7;
}

.portrait-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #fff9ee;
  }
}

.realm-pill {
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--realm-color, #e3b96f) 58%, rgba(255, 255, 255, 0.25));
  border-radius: 999px;
  color: color-mix(in srgb, var(--realm-color, #e3b96f) 85%, #ffffff);
  background: rgba(8, 16, 24, 0.68);
  font-size: 11px;
  font-weight: 600;
}

.portrait-epithet {
  margin: 4px 0 0;
  color: rgba(242, 232, 213, 0.86);
  font-size: 12px;
}

.portrait-back-quote {
  margin: 6px 0 0;
  color: #f9e8c8;
  font-size: 12px;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.portrait-toolbar {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 6px 8px;
  border-top: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface-raised) 94%, transparent);

  button {
    min-height: 30px;
    padding: 0 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 7px);
    color: var(--text-secondary);
    background: var(--surface-inset);
    font-size: 11px;
    cursor: pointer;
    transition: all 0.14s ease;

    &:hover:not(:disabled) {
      border-color: var(--line-strong);
      color: var(--gold);
      background: var(--button-hover);
    }
    &.active {
      border-color: color-mix(in srgb, var(--gold) 50%, var(--line-strong));
      color: var(--gold);
      background: var(--button-active);
    }
    &:disabled {
      opacity: 0.38;
      cursor: default;
    }
  }
}

.toolbar-divider {
  width: 1px;
  height: 16px;
  background: var(--line-subtle);
}

.heroine-lore-card {
  padding: 12px;
  display: grid;
  gap: 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 12px);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
}

.persona-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.persona-tag {
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--line-subtle));
  border-radius: 999px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 9%, var(--surface-inset));
  font-size: 11px;
}

.heroine-tagline {
  margin: 0;
  color: var(--text-primary);
  font-size: 12.5px;
  line-height: 1.68;
}

.jade-ledger-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;

  > div {
    min-width: 0;
    padding: 7px 9px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 8px);
    background: var(--surface-inset);
  }
  dt {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--text-secondary);
    font-size: 10px;

    i {
      color: var(--gold);
      font-size: 10px;
    }
  }
  dd {
    margin: 3px 0 0;
    overflow: hidden;
    color: var(--text-accent);
    font-size: 11.5px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.lore-more-details {
  border-top: 1px solid var(--line-subtle);
  padding-top: 8px;

  summary {
    list-style: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--text-secondary);
    font-size: 11.5px;
    cursor: pointer;
    user-select: none;

    &::-webkit-details-marker {
      display: none;
    }
    i {
      color: var(--gold);
    }
  }
  &[open] .summary-caret {
    transform: rotate(180deg);
  }
}

.lore-more-body {
  margin-top: 8px;
  display: grid;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11.5px;
  line-height: 1.65;

  p {
    margin: 0;
  }
  strong {
    color: var(--text-accent);
    font-weight: 600;
  }
}

@media screen and (max-width: 980px) {
  .heroine-showcase-column {
    flex: 0 0 auto;
    min-height: auto;
    overflow: visible;
    padding-right: 0;
  }
}

@media screen and (max-width: 760px) {
  .portrait-frame-box {
    height: clamp(236px, 38dvh, 316px);
    padding: 8px 10px 0;
  }

  .dual-soul-switch {
    top: 8px;
    left: 8px;

    button {
      padding: 2px 7px;
      font-size: 10.5px;
      white-space: nowrap;
    }
  }

  .portrait-side-pill {
    top: 8px;
    right: 8px;
    padding: 2px 7px;
    font-size: 9.5px;
    white-space: nowrap;
  }

  .portrait-title-row {
    h3 {
      min-width: 0;
    }
  }

  .realm-pill {
    flex-shrink: 0;
    white-space: nowrap;
  }

  .portrait-toolbar {
    padding: 6px 8px;
    gap: 4px;
    flex-wrap: nowrap;

    button {
      min-height: 34px;
      padding: 0 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
  }

  .toolbar-divider {
    flex-shrink: 0;
  }

  .jade-ledger-grid {
    dd {
      white-space: normal;
      text-overflow: clip;
      overflow-wrap: anywhere;
      line-height: 1.42;
    }
  }
}

@media screen and (max-width: 380px) {
  .jade-ledger-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
