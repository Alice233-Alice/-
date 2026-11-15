<template>
  <aside v-if="card" class="portrait-rail" :data-ornament="ornamentKind" aria-label="当前在场角色">
    <div class="portrait-rail-ornament is-top" aria-hidden="true">
      <svg v-if="ornamentKind === 'peach'" viewBox="0 0 240 28" fill="none">
        <path d="M14 15 Q66 9 102 15" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.55" />
        <path d="M226 15 Q174 9 138 15" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.55" />
        <circle cx="92" cy="14.5" r="2" class="ornament-jade" />
        <circle cx="148" cy="14.5" r="2" class="ornament-jade" />
        <path
          d="M120 5.5 l2.6 6.4 l6.4 2.6 l-6.4 2.6 l-2.6 6.4 l-2.6 -6.4 l-6.4 -2.6 l6.4 -2.6 z"
          class="ornament-accent"
        />
        <circle cx="74" cy="13.5" r="1.4" fill="currentColor" opacity="0.45" />
        <circle cx="166" cy="13.5" r="1.4" fill="currentColor" opacity="0.45" />
      </svg>
      <svg v-else-if="ornamentKind === 'velvet'" viewBox="0 0 240 28" fill="none">
        <line x1="12" y1="14" x2="94" y2="14" stroke="url(#velvetLineTop)" stroke-width="1" />
        <line x1="146" y1="14" x2="228" y2="14" stroke="url(#velvetLineTopR)" stroke-width="1" />
        <polygon points="120,4 129,14 120,24 111,14" stroke="currentColor" stroke-width="1" opacity="0.72" />
        <circle cx="120" cy="14" r="11" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2.5 3.5" opacity="0.5" />
        <path d="M120 8 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 z" class="ornament-accent" />
        <rect x="99" y="12" width="4" height="4" transform="rotate(45 101 14)" class="ornament-jade" />
        <rect x="137" y="12" width="4" height="4" transform="rotate(45 139 14)" class="ornament-jade" />
        <defs>
          <linearGradient id="velvetLineTop" x1="12" y1="14" x2="94" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.65" />
          </linearGradient>
          <linearGradient id="velvetLineTopR" x1="228" y1="14" x2="146" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.65" />
          </linearGradient>
        </defs>
      </svg>
      <svg v-else-if="ornamentKind === 'starrail'" viewBox="0 0 240 28" fill="none">
        <path d="M16 18 Q72 8 104 14" stroke="currentColor" stroke-width="1" opacity="0.52" />
        <path d="M224 18 Q168 8 136 14" stroke="currentColor" stroke-width="1" opacity="0.52" />
        <ellipse cx="120" cy="14" rx="22" ry="7.5" stroke="currentColor" stroke-width="0.85" stroke-dasharray="3 4" opacity="0.58" />
        <path d="M120 4.5 l2.4 7.1 l7.1 2.4 l-7.1 2.4 l-2.4 7.1 l-2.4 -7.1 l-7.1 -2.4 l7.1 -2.4 z" class="ornament-accent" />
        <circle cx="84" cy="12" r="1.8" class="ornament-jade" />
        <circle cx="156" cy="12" r="1.8" class="ornament-jade" />
        <circle cx="52" cy="14.5" r="1.3" fill="currentColor" opacity="0.5" />
        <circle cx="188" cy="14.5" r="1.3" fill="currentColor" opacity="0.5" />
      </svg>
      <svg v-else viewBox="0 0 240 28" fill="none">
        <line x1="16" y1="14" x2="98" y2="14" stroke="currentColor" stroke-width="0.9" opacity="0.42" />
        <line x1="142" y1="14" x2="224" y2="14" stroke="currentColor" stroke-width="0.9" opacity="0.42" />
        <polygon points="120,6 128,14 120,22 112,14" stroke="currentColor" stroke-width="1" opacity="0.68" />
        <polygon points="120,10 124,14 120,18 116,14" class="ornament-accent" />
        <circle cx="104" cy="14" r="1.6" class="ornament-jade" />
        <circle cx="136" cy="14" r="1.6" class="ornament-jade" />
      </svg>
    </div>

    <div class="portrait-ensemble">
      <nav v-if="data.galleryCards.length > 1" class="portrait-tabs">
        <button
          v-for="(item, index) in data.galleryCards"
          :key="`${item.name}-${index}`"
          type="button"
          :class="{ active: selectedIndex === index }"
          @click="selectedIndex = index"
        >
          {{ item.frontName || item.name }}
        </button>
      </nav>

      <div
        class="portrait-stage"
        :class="{ 'is-landscape': isLandscapePortrait }"
        :style="stageAspectStyle"
      >
        <div
          class="portrait-backdrop-echo"
          :style="{ backgroundImage: visibleImage ? `url('${visibleImage}')` : 'none' }"
          aria-hidden="true"
        ></div>
        <button type="button" class="portrait-flip-surface" title="点击翻转立绘正背面" @click="toggleFlip">
          <Transition name="portrait-shift" mode="out-in">
            <img :key="visibleImage" :src="visibleImage" :alt="displayName" @load="updatePortraitAspectRatio" />
          </Transition>
        </button>
        <span class="portrait-side-tag">
          <i class="fa-solid" :class="card.isFlipped ? 'fa-heart-pulse' : 'fa-eye'"></i>
          {{ card.isFlipped ? '心声背面' : '在场立绘' }}
        </span>
        <div class="portrait-floating-tools" role="group" aria-label="立绘快捷工具">
          <button v-if="visibleCandidates.length > 1" type="button" title="随机更换立绘" @click.stop="browse('random')">
            <i class="fa-solid fa-shuffle"></i>
          </button>
          <button type="button" title="翻转正背面" :class="{ active: card.isFlipped }" @click.stop="toggleFlip">
            <i class="fa-solid fa-rotate"></i>
          </button>
          <button type="button" title="查看大图" @click.stop="galleryUi.openPreview(selectedIndex)">
            <i class="fa-solid fa-expand"></i>
          </button>
        </div>
        <span class="portrait-caption">
          <small>{{ card.isFlipped ? '心中所念' : '此刻在场' }}</small>
          <strong>{{ displayName }}</strong>
        </span>
      </div>

      <div class="portrait-persona-card">
        <div class="persona-tags">
          <span class="persona-relation">{{ companionRelation }}</span>
          <span v-if="companionRealm" class="persona-realm">{{ companionRealm }}</span>
          <span v-if="companionFavor !== null" class="persona-favor" :title="`好感度 ${companionFavor}`">
            <i class="fa-solid fa-heart"></i> {{ companionFavor }}
          </span>
        </div>
        <div v-if="companionFavor !== null" class="persona-favor-track" aria-hidden="true">
          <span :style="{ width: `${favorFillPercent}%` }"></span>
        </div>
        <p class="persona-mood" :title="personaMoodText">
          <i class="fa-solid fa-feather-pointed"></i>
          <span>{{ personaMoodText }}</span>
        </p>
        <p v-if="companionPromise" class="persona-promise" :title="`未了约定：${companionPromise}`">
          <i class="fa-solid fa-link"></i>
          <span>{{ companionPromise }}</span>
        </p>
      </div>

      <div class="portrait-controls">
        <button
          type="button"
          class="talk-primary-btn"
          :title="`与${displayName}交谈`"
          :disabled="!pseudo.isStoryHistoryLatest || pseudo.isGenerating"
          @click="startDialogue"
        >
          <i class="fa-solid fa-comment-dots"></i>
          <span>与她交谈</span>
        </button>
        <button
          v-if="companionRecord"
          type="button"
          class="companion-jump-btn"
          :title="`查看${displayName}红尘详卷`"
          :aria-label="`查看${displayName}红尘详卷`"
          @click="openCompanionDetail"
        >
          <i class="fa-solid fa-book-bookmark"></i>
        </button>
        <div v-if="visibleCandidates.length > 1" class="scroll-tool-group" role="group" aria-label="切换立绘">
          <button type="button" title="上一张立绘" @click="browse(-1)">
            <i class="fa-solid fa-chevron-left"></i>
          </button>
          <span class="candidate-counter">{{ currentCandidateIndex }}/{{ visibleCandidates.length }}</span>
          <button type="button" title="下一张立绘" @click="browse(1)">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <div class="portrait-rail-ornament is-bottom" aria-hidden="true">
      <svg v-if="ornamentKind === 'peach'" viewBox="0 0 240 28" fill="none">
        <path d="M18 13 Q68 19 102 13" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.55" />
        <path d="M222 13 Q172 19 138 13" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.55" />
        <path
          d="M114 13 C114 9.2, 118.8 8.4, 120 11.6 C121.2 8.4, 126 9.2, 126 13 C126 16.8, 120 19.8, 120 19.8 C120 19.8, 114 16.8, 114 13 Z"
          class="ornament-accent"
        />
        <path d="M90 15 C94 10.5, 100 11.5, 101 16.2 C96.5 18.5, 91.5 18.2, 90 15 Z" class="ornament-jade" />
        <path d="M150 15 C146 10.5, 140 11.5, 139 16.2 C143.5 18.5, 148.5 18.2, 150 15 Z" class="ornament-jade" />
      </svg>
      <svg v-else-if="ornamentKind === 'velvet'" viewBox="0 0 240 28" fill="none">
        <line x1="18" y1="14" x2="96" y2="14" stroke="url(#velvetLineBot)" stroke-width="1" />
        <line x1="144" y1="14" x2="222" y2="14" stroke="url(#velvetLineBotR)" stroke-width="1" />
        <polygon points="120,5 128,14 120,23 112,14" stroke="currentColor" stroke-width="1" opacity="0.7" />
        <path d="M120 9 l1.8 3.6 l3.6 1.8 l-3.6 1.8 l-1.8 3.6 l-1.8 -3.6 l-3.6 -1.8 l3.6 -1.8 z" class="ornament-jade" />
        <circle cx="102" cy="14" r="1.7" class="ornament-accent" />
        <circle cx="138" cy="14" r="1.7" class="ornament-accent" />
        <defs>
          <linearGradient id="velvetLineBot" x1="18" y1="14" x2="96" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.6" />
          </linearGradient>
          <linearGradient id="velvetLineBotR" x1="222" y1="14" x2="144" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.6" />
          </linearGradient>
        </defs>
      </svg>
      <svg v-else-if="ornamentKind === 'starrail'" viewBox="0 0 240 28" fill="none">
        <path d="M18 10 Q72 20 104 14" stroke="currentColor" stroke-width="1" opacity="0.5" />
        <path d="M222 10 Q168 20 136 14" stroke="currentColor" stroke-width="1" opacity="0.5" />
        <path d="M120 6 l2.2 6 l6 2.2 l-6 2.2 l-2.2 6 l-2.2 -6 l-6 -2.2 l6 -2.2 z" class="ornament-jade" />
        <circle cx="94" cy="15" r="1.8" class="ornament-accent" />
        <circle cx="146" cy="15" r="1.8" class="ornament-accent" />
        <circle cx="64" cy="13" r="1.3" fill="currentColor" opacity="0.48" />
        <circle cx="176" cy="13" r="1.3" fill="currentColor" opacity="0.48" />
      </svg>
      <svg v-else viewBox="0 0 240 28" fill="none">
        <line x1="20" y1="14" x2="98" y2="14" stroke="currentColor" stroke-width="0.9" opacity="0.4" />
        <line x1="142" y1="14" x2="220" y2="14" stroke="currentColor" stroke-width="0.9" opacity="0.4" />
        <polygon points="120,7 127,14 120,21 113,14" stroke="currentColor" stroke-width="0.95" opacity="0.62" />
        <circle cx="120" cy="14" r="2" class="ornament-accent" />
        <circle cx="105" cy="14" r="1.4" class="ornament-jade" />
        <circle cx="135" cy="14" r="1.4" class="ornament-jade" />
      </svg>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useDataStore, useGalleryUiStore, usePseudoLayerStore, useThemeStore } from '../store';
import { useAffairsStore } from '../stores/affairs-store';
import type { GalleryBrowseDirection } from '../stores/gallery-ui-store';

const data = useDataStore();
const galleryUi = useGalleryUiStore();
const pseudo = usePseudoLayerStore();
const themeStore = useThemeStore();
const affairs = useAffairsStore();
const selectedIndex = ref(0);
const naturalRatio = ref<number | null>(null);
const updatePortraitAspectRatio = (event: Event) => {
  const image = event.target as HTMLImageElement;
  if (image.naturalWidth > 0 && image.naturalHeight > 0) {
    naturalRatio.value = image.naturalWidth / image.naturalHeight;
  }
};
const isLandscapePortrait = computed(() => (naturalRatio.value ?? 0.75) >= 0.96);
const stageAspectStyle = computed(() => {
  if (isLandscapePortrait.value && naturalRatio.value) {
    return { aspectRatio: String(Number(naturalRatio.value.toFixed(4))) };
  }
  return { aspectRatio: '5 / 7' };
});
const ornamentKind = computed(() => {
  const id = themeStore.currentThemeId;
  if (id === 'peachPudding') return 'peach';
  if (id === 'velvetOpera') return 'velvet';
  if (id === 'starrailGlass') return 'starrail';
  return 'classic';
});
const card = computed(() => data.galleryCards[selectedIndex.value] ?? data.galleryCards[0] ?? null);
const visibleImage = computed(() => {
  const value = card.value;
  if (!value) return '';
  return value.isFlipped ? value.back : value.front;
});
const displayName = computed(() => {
  const value = card.value;
  if (!value) return '';
  return value.isFlipped ? value.backName || value.name : value.frontName || value.name;
});
const visibleCandidates = computed(() => {
  const value = card.value;
  if (!value) return [];
  return value.isFlipped ? value.backCandidates : value.frontCandidates;
});
const currentCandidateIndex = computed(() => {
  const idx = visibleCandidates.value.indexOf(visibleImage.value);
  return idx >= 0 ? idx + 1 : 1;
});
const canonicalName = computed(() => {
  const value = card.value;
  if (!value) return '';
  return ['虞汐', '虞颜', '虞汐颜'].includes(value.name) ? '虞汐颜' : value.name;
});
const companionRecord = computed(() => {
  const name = canonicalName.value;
  if (!name) return null;
  return ((data.红颜 as Record<string, any>)?.[name] as Record<string, any> | undefined) ?? null;
});
const companionRelation = computed(() => String(companionRecord.value?.关系 || '在场同行').trim());
const companionRealm = computed(() => String(companionRecord.value?.境界描述 || '').trim());
const companionFavor = computed<number | null>(() => {
  const raw = companionRecord.value?.好感度;
  const num = Number(raw);
  return Number.isFinite(num) ? Math.round(num) : null;
});
const favorFillPercent = computed(() => {
  if (companionFavor.value === null) return 0;
  return Math.max(6, Math.min(100, companionFavor.value));
});
const companionPromise = computed(() => String(companionRecord.value?.关系上下文?.未了约定 ?? '').trim());
const personaMoodText = computed(() => {
  const value = card.value;
  if (value?.isFlipped && value.backText?.trim()) {
    return `「${value.backText.trim()}」`;
  }
  const emotion = String(companionRecord.value?.关系上下文?.当前情绪 ?? '').trim();
  if (emotion) return emotion;
  if (value?.backText?.trim()) return `「${value.backText.trim()}」`;
  return '眸光流转，静观此间事态。';
});

const browse = (direction: GalleryBrowseDirection) => {
  void data.changeGalleryCardImage(selectedIndex.value, direction);
};
const toggleFlip = () => data.toggleCardFlip(selectedIndex.value);
const startDialogue = () => {
  const value = card.value;
  const targetName = displayName.value.trim();
  if (!value || !targetName) return;
  pseudo.beginDialogue({ targetName, canonicalName: canonicalName.value, channel: 'present' });
};
const openCompanionDetail = () => {
  if (!canonicalName.value) return;
  affairs.navigate('person', canonicalName.value);
};

watch(
  [() => pseudo.messageId, () => data.galleryCards.length],
  () => {
    if (!data.galleryCards[selectedIndex.value]) selectedIndex.value = 0;
  },
);
watch(visibleImage, () => {
  naturalRatio.value = null;
});
</script>

<style lang="scss" scoped>
.portrait-rail {
  position: relative;
  box-sizing: border-box;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 10px 16px;
  overflow: hidden;
  border-left: 1px solid color-mix(in srgb, var(--line-subtle) 65%, transparent);
  background: var(--portrait-material), color-mix(in srgb, var(--stage-veil) 64%, transparent);
  box-shadow: inset 12px 0 28px color-mix(in srgb, var(--stage-shadow) 10%, transparent);

  &::before {
    content: '';
    position: absolute;
    inset: 10px 10px;
    border-radius: var(--radius-lg, 14px);
    border: 1px solid color-mix(in srgb, var(--line-subtle) 36%, transparent);
    pointer-events: none;
    opacity: 0.55;
  }

  &[data-ornament='peach']::before {
    border-style: dashed;
    border-color: color-mix(in srgb, var(--gold) 24%, var(--line-subtle));
    opacity: 0.68;
  }

  &[data-ornament='starrail']::before {
    border-color: color-mix(in srgb, var(--jade) 24%, var(--line-subtle));
    background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--jade) 7%, transparent), transparent 46%);
  }

  &[data-ornament='velvet']::before {
    border-color: color-mix(in srgb, var(--gold) 22%, var(--line-subtle));
    background: radial-gradient(circle at 50% 100%, color-mix(in srgb, var(--accent-color) 8%, transparent), transparent 48%);
  }
}

.portrait-rail > * {
  position: relative;
  z-index: 1;
}

.portrait-rail-ornament {
  flex: 1 1 18px;
  min-height: 0;
  max-height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: color-mix(in srgb, var(--gold) 68%, var(--line-strong));
  pointer-events: none;
  overflow: hidden;
  transition: opacity 0.2s ease;

  svg {
    width: min(100%, 236px);
    height: 24px;
    flex-shrink: 0;
  }

  .ornament-accent {
    fill: var(--gold);
    opacity: 0.78;
  }

  .ornament-jade {
    fill: var(--jade);
    opacity: 0.68;
  }
}

.portrait-ensemble {
  flex: 0 1 auto;
  min-width: 0;
  min-height: 0;
  margin-block: auto;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.portrait-tabs {
  flex: none;
  display: flex;
  gap: 5px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  button {
    flex-shrink: 0;
    padding: 4px 10px;
    border: 1px solid var(--line-subtle);
    border-radius: 999px;
    color: var(--text-secondary);
    background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
    font-size: 11px;
    cursor: pointer;
    transition: all 0.18s ease;

    &.active {
      border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
      color: var(--gold);
      background: var(--button-active);
    }
  }
}

.portrait-stage {
  position: relative;
  width: 100%;
  flex: 0 1 auto;
  min-width: 0;
  min-height: 180px;
  max-height: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--gold) 32%, var(--line-subtle));
  border-radius: var(--radius-lg, 12px);
  background: var(--surface-inset);
  box-shadow:
    var(--card-shadow, 0 12px 30px rgba(0, 0, 0, 0.36)),
    inset 0 1px 0 color-mix(in srgb, var(--text-primary) 8%, transparent);

  .portrait-flip-surface {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    display: block;
  }

  img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
    object-position: center 14%;
  }

  &.is-landscape img {
    object-fit: contain;
    object-position: center;
  }

  &:hover .portrait-floating-tools {
    opacity: 1;
    transform: translateY(0);
  }
}

.portrait-backdrop-echo {
  position: absolute;
  inset: -10px;
  z-index: 0;
  background-position: center;
  background-size: cover;
  filter: blur(12px) saturate(0.86) brightness(0.56);
  opacity: 0.58;
  pointer-events: none;
}

.portrait-side-tag {
  position: absolute;
  z-index: 2;
  top: 10px;
  left: 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 36%, var(--line-subtle));
  border-radius: 999px;
  color: var(--text-primary);
  background: color-mix(in srgb, var(--choice-surface) 90%, var(--surface-raised));
  font-size: 9px;
  letter-spacing: 0.06em;
  pointer-events: none;

  i {
    color: var(--gold);
  }
}

.portrait-floating-tools {
  position: absolute;
  z-index: 3;
  top: 9px;
  right: 9px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border: 1px solid color-mix(in srgb, var(--line-strong) 48%, var(--line-subtle));
  border-radius: 999px;
  background: color-mix(in srgb, var(--choice-surface) 88%, var(--surface-raised));
  opacity: 0.84;
  transform: translateY(-1px);
  transition: all 0.18s ease;

  button {
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: var(--text-primary);
    background: transparent;
    font-size: 10px;
    cursor: pointer;
    transition: all 0.15s ease;

    &:hover,
    &.active {
      color: var(--gold);
      background: var(--button-hover);
    }
  }
}

.portrait-caption {
  position: absolute;
  z-index: 2;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 40px 14px 11px;
  color: var(--text-primary);
  background: var(--portrait-scrim);
  text-align: left;
  pointer-events: none;

  small {
    color: var(--gold);
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.08em;
  }
  strong {
    font-family: 'Songti SC', 'STSong', serif;
    font-size: 18px;
    letter-spacing: 0.06em;
  }
}

.portrait-persona-card {
  flex: none;
  padding: 10px 12px;
  display: grid;
  gap: 7px;
  border: 1px solid var(--paper-border);
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(120deg, color-mix(in srgb, var(--gold) 7%, transparent), transparent 60%),
    var(--choice-surface);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 55%, transparent);
}

.persona-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 10px;
}

.persona-relation {
  padding: 2px 7px;
  border: 1px solid color-mix(in srgb, var(--semantic-relation) 36%, var(--line-subtle));
  border-radius: 999px;
  color: var(--semantic-relation);
  background: color-mix(in srgb, var(--semantic-relation) 10%, transparent);
  font-weight: 600;
}

.persona-realm {
  padding: 2px 7px;
  border-radius: 999px;
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 10%, transparent);
}

.persona-favor {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--gold);
  font-weight: 600;
  font-variant-numeric: tabular-nums;

  i {
    color: var(--semantic-relation);
    font-size: 9px;
  }
}

.persona-favor-track {
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--progress-bg) 88%, transparent);

  > span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--gold), var(--semantic-relation));
    transition: width 0.28s ease;
  }
}

.persona-mood {
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.55;

  i {
    flex: none;
    color: var(--gold-soft);
    font-size: 9px;
  }
  span {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
}

.persona-promise {
  margin: 0;
  padding-top: 6px;
  border-top: 1px dashed color-mix(in srgb, var(--line-subtle) 78%, transparent);
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: color-mix(in srgb, var(--text-accent) 88%, var(--text-secondary));
  font-size: 10.5px;
  line-height: 1.48;

  i {
    flex: none;
    color: var(--jade);
    font-size: 9px;
  }

  span {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
}

.portrait-controls {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.talk-primary-btn {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid color-mix(in srgb, var(--jade) 48%, var(--line-strong));
  border-radius: 999px;
  color: var(--jade);
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--jade) 16%, transparent), transparent 75%),
    color-mix(in srgb, var(--surface-inset) 88%, transparent);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-active);
  }
  &:disabled {
    opacity: 0.36;
    cursor: not-allowed;
  }
}

.companion-jump-btn {
  flex: none;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--semantic-relation) 34%, var(--line-subtle));
  border-radius: 50%;
  color: var(--semantic-relation);
  background: color-mix(in srgb, var(--surface-inset) 86%, transparent);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--button-hover);
  }
}

.scroll-tool-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface-inset) 84%, transparent);

  .candidate-counter {
    min-width: 28px;
    color: var(--text-secondary);
    font-size: 10px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  button {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 50%;
    color: var(--text-secondary);
    background: transparent;
    font-size: 11px;
    cursor: pointer;
    transition: all 0.16s ease;

    &:hover,
    &.active {
      color: var(--gold);
      background: var(--button-hover);
    }
  }
}

.portrait-shift-enter-active, .portrait-shift-leave-active { transition: opacity 0.16s ease; }
.portrait-shift-enter-from, .portrait-shift-leave-to { opacity: 0; }

@media screen and (max-height: 680px) and (min-width: 761px) {
  .portrait-rail-ornament {
    display: none;
  }
  .persona-promise {
    display: none;
  }
}

@media screen and (max-width: 760px) {
  .portrait-rail {
    height: 184px;
    display: block;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line-subtle);
    border-left: 0;

    &::before {
      display: none;
    }
  }

  .portrait-rail-ornament {
    display: none;
  }

  .portrait-ensemble {
    height: 100%;
    margin-block: 0;
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 6px 10px;
  }

  .portrait-tabs {
    grid-column: 2;
    grid-row: 1;
    align-content: start;
  }
  .portrait-stage {
    grid-column: 1;
    grid-row: 1 / 4;
    height: 100%;
    min-height: 0;
    aspect-ratio: auto !important;
  }
  .portrait-persona-card {
    grid-column: 2;
    grid-row: 2;
    padding: 6px 8px;
    overflow: hidden;
  }
  .persona-favor-track,
  .persona-promise {
    display: none;
  }
  .portrait-controls {
    grid-column: 2;
    grid-row: 3;
    justify-content: flex-start;
  }
  .portrait-caption {
    padding: 30px 9px 8px;
  }
  .portrait-caption strong {
    font-size: 14px;
  }
}
</style>
