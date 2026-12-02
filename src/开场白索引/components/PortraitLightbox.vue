<template>
  <Transition name="lightbox-fade">
    <div
      v-if="store.lightboxOpen && store.activeHeroine && store.currentPortraitUrl"
      class="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="立绘全屏鉴赏"
      @click.self="store.lightboxOpen = false"
    >
      <header class="lightbox-topbar">
        <div class="lightbox-title">
          <strong>{{ store.activeHeroine.name }}</strong>
          <span>
            {{ store.portraitFlipped ? '背面立绘' : '正面立绘' }} · {{ displayIndex }}/{{ poolLength }}
          </span>
        </div>
        <div class="lightbox-controls">
          <template v-if="store.activeHeroine.dualSoulPortraits">
            <button
              type="button"
              :class="{ active: store.activeDualSoul === '虞汐' }"
              @click="store.setDualSoul('虞汐')"
            >
              虞汐
            </button>
            <button
              type="button"
              :class="{ active: store.activeDualSoul === '虞颜' }"
              @click="store.setDualSoul('虞颜')"
            >
              虞颜
            </button>
          </template>
          <button type="button" :disabled="poolLength <= 1" @click="store.stepPortrait(-1)">
            <i class="fa-solid fa-chevron-left"></i> 上一张
          </button>
          <button type="button" :disabled="poolLength <= 1" @click="store.stepPortrait('random')">
            <i class="fa-solid fa-shuffle"></i> 随机
          </button>
          <button type="button" :disabled="poolLength <= 1" @click="store.stepPortrait(1)">
            下一张 <i class="fa-solid fa-chevron-right"></i>
          </button>
          <button type="button" :class="{ active: store.portraitFlipped }" @click="store.togglePortraitFlip()">
            <i class="fa-solid fa-rotate"></i> {{ store.portraitFlipped ? '切回正面' : '查看背面' }}
          </button>
          <button type="button" class="close-btn" aria-label="关闭大图" @click="store.lightboxOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </header>

      <div class="lightbox-stage" @click.self="store.lightboxOpen = false">
        <img :key="store.currentPortraitUrl" :src="store.currentPortraitUrl" :alt="store.activeHeroine.name" />
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useGreetingIndexStore } from '../store';

const store = useGreetingIndexStore();
const poolLength = computed(() => store.currentPortraitPool.length);
const displayIndex = computed(() => {
  const len = poolLength.value;
  if (len === 0) return 0;
  return ((store.portraitIndex % len) + len) % len + 1;
});
</script>

<style lang="scss" scoped>
.lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  background: rgba(3, 7, 12, 0.92);
  backdrop-filter: blur(12px);
}

.lightbox-topbar {
  flex-shrink: 0;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: #f4efe6;
}

.lightbox-title {
  display: flex;
  align-items: baseline;
  gap: 10px;

  strong {
    font-size: 16px;
    color: #fff8eb;
  }
  span {
    font-size: 12px;
    color: rgba(244, 239, 230, 0.72);
  }
}

.lightbox-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  button {
    min-height: 32px;
    padding: 0 11px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 7px;
    color: #eee8dc;
    background: rgba(255, 255, 255, 0.07);
    font-size: 12px;
    cursor: pointer;

    &:hover:not(:disabled) {
      border-color: rgba(235, 196, 122, 0.65);
      color: #ffe2a8;
    }
    &.active {
      border-color: rgba(235, 196, 122, 0.8);
      color: #ffe2a8;
      background: rgba(227, 185, 111, 0.2);
    }
    &:disabled {
      opacity: 0.35;
      cursor: default;
    }
  }
  .close-btn {
    width: 34px;
    padding: 0;
    justify-content: center;
  }
}

.lightbox-stage {
  flex: 1 1 auto;
  min-height: 0;
  padding: 16px;
  display: grid;
  place-items: center;
  overflow: hidden;

  img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 10px;
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.7);
  }
}

.lightbox-fade-enter-active,
.lightbox-fade-leave-active {
  transition: opacity 0.16s ease;
}
.lightbox-fade-enter-from,
.lightbox-fade-leave-to {
  opacity: 0;
}

@media screen and (max-width: 680px) {
  .lightbox-topbar {
    position: relative;
    padding: max(10px, env(safe-area-inset-top)) 12px 10px;
    gap: 8px;
  }

  .lightbox-title {
    width: 100%;
    min-width: 0;
    min-height: 34px;
    padding-right: 42px;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;

    strong {
      font-size: 15px;
    }

    span {
      font-size: 11.5px;
    }
  }

  .lightbox-controls {
    width: 100%;
    gap: 5px;

    button {
      min-height: 34px;
      padding: 0 9px;
      font-size: 11.5px;
      white-space: nowrap;
    }

    .close-btn {
      position: absolute;
      top: max(10px, env(safe-area-inset-top));
      right: 12px;
      width: 34px;
      height: 34px;
      padding: 0;
    }
  }

  .lightbox-stage {
    padding: 10px 10px max(14px, env(safe-area-inset-bottom));
  }
}
</style>
