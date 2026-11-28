<template>
  <div class="panel gallery-panel">
    <div v-if="store.hasGalleryCards" class="gallery-container">
      <div
        v-for="(card, index) in store.galleryCards"
        :key="index"
        class="gallery-card"
        :class="{ flipped: card.isFlipped }"
        @click="store.toggleCardFlip(index)"
      >
        <div class="card-inner">
          <!-- 正面 -->
          <div class="card-face card-front">
            <Transition name="portrait-fade">
              <img
                v-if="card.front && !failedUrls.has(card.front)"
                :key="card.front"
                :src="card.front"
                :alt="card.frontName || card.name"
                @error="failedUrls.add(card.front)"
              />
              <div v-else key="front-fallback" class="portrait-fallback">
                <i class="fa-solid fa-scroll" aria-hidden="true"></i>
                <span>立绘暂未载入</span>
              </div>
            </Transition>
            <div class="card-name-bar">{{ card.frontName || card.name }}</div>
          </div>
          <!-- 背面 -->
          <div class="card-face card-back">
            <div class="back-content">
              <Transition name="portrait-fade">
                <img
                  v-if="card.back && !failedUrls.has(card.back)"
                  :key="card.back"
                  :src="card.back"
                  :alt="card.backName || card.name"
                  class="back-image"
                  @error="failedUrls.add(card.back)"
                />
                <div v-else key="back-fallback" class="portrait-fallback is-back">
                  <i class="fa-solid fa-scroll" aria-hidden="true"></i>
                  <span>立绘暂未载入</span>
                </div>
              </Transition>
              <div class="back-info-panel">
                <div class="back-name">{{ card.backName || card.name }}</div>
                <div class="back-text">「{{ card.backText }}」</div>
              </div>
            </div>
          </div>
        </div>
        <div class="card-image-controls" @click.stop>
          <template v-if="getVisiblePool(card).length > 1">
            <button type="button" aria-label="上一张立绘" title="上一张" @click="browseCard(index, -1)">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button type="button" aria-label="随机更换立绘" title="随机更换" @click="browseCard(index, 'random')">
              <i class="fa-solid fa-shuffle"></i>
            </button>
            <button type="button" aria-label="下一张立绘" title="下一张" @click="browseCard(index, 1)">
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </template>
          <button type="button" aria-label="翻转正背面" title="翻转正背面" @click="store.toggleCardFlip(index)">
            <i class="fa-solid fa-rotate"></i>
          </button>
          <button type="button" aria-label="放大查看立绘" title="查看大图" @click="openPreview(index)">
            <i class="fa-solid fa-magnifying-glass-plus"></i>
          </button>
        </div>
      </div>
    </div>
    <div v-else class="empty-hint">当前场景暂无角色卡片</div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore, useGalleryUiStore } from '../store';

const store = useDataStore();
const galleryUi = useGalleryUiStore();

type GalleryCard = (typeof store.galleryCards)[number];
type BrowseDirection = -1 | 1 | 'random';
const failedUrls = reactive(new Set<string>());

const getVisiblePool = (card: GalleryCard) => {
  return card.isFlipped ? card.backCandidates : card.frontCandidates;
};

const browseCard = (index: number, direction: BrowseDirection) => {
  const card = store.galleryCards[index];
  if (card) failedUrls.delete(card.isFlipped ? card.back : card.front);
  void store.changeGalleryCardImage(index, direction);
};

const openPreview = (index: number) => {
  galleryUi.openPreview(index);
};
</script>

<style lang="scss" scoped>
.gallery-panel {
  width: 100%;
  height: 100%;
  min-height: 0 !important;
  padding: 16px !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  container-type: size;

  .gallery-container {
    width: 100%;
    min-height: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: row;
    align-items: safe center;
    justify-content: safe center;
    gap: 20px;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 16px 0 10px;
    max-width: 100%;

    &::-webkit-scrollbar {
      height: 8px;
    }

    &::-webkit-scrollbar-track {
      background: var(--bg-secondary);
      border-radius: 4px;
    }

    &::-webkit-scrollbar-thumb {
      background: var(--button-bg);
      border-radius: 4px;

      &:hover {
        background: var(--button-hover);
      }
    }
  }

  .gallery-card {
    --gallery-portrait-width: clamp(150px, min(48cqw, calc((100cqh - 48px) * 0.6667)), 540px);
    --gallery-control-rail-width: 43px;

    flex-shrink: 0;
    width: auto;
    perspective: 1000px;
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    cursor: pointer;
  }

  .gallery-card::before {
    content: '';
    width: var(--gallery-control-rail-width);
    flex: 0 0 var(--gallery-control-rail-width);
    pointer-events: none;
  }

  .card-inner {
    position: relative;
    width: var(--gallery-portrait-width);
    flex: 0 0 var(--gallery-portrait-width);
    aspect-ratio: 2 / 3;
    transition: transform 0.6s ease;
    transform-style: preserve-3d;
    border-radius: var(--radius-md, 10px);
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5);
  }

  .gallery-card.flipped .card-inner {
    transform: rotateY(180deg);
  }

  .card-image-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    margin-left: 8px;
    padding: 3px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 8px);
    background: var(--surface-inset);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28);
    opacity: 0.76;
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
    backdrop-filter: blur(6px);
    cursor: default;

    button {
      width: 28px;
      height: 28px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: var(--text-accent);
      cursor: pointer;
      transition:
        color 0.16s ease,
        background 0.16s ease;

      &:hover,
      &:focus-visible {
        color: var(--text-primary);
        background: var(--button-hover);
        outline: none;
      }
    }
  }

  .gallery-card:hover .card-image-controls,
  .gallery-card:focus-within .card-image-controls {
    opacity: 1;
    transform: translateX(1px);
  }

  .card-face {
    position: absolute;
    width: 100%;
    height: 100%;
    backface-visibility: hidden;
    border-radius: var(--radius-md, 10px);
    overflow: hidden;
    border: 2px solid var(--border-color);
  }

  .card-front {
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .card-name-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 12px;
      background: linear-gradient(to top, rgba(0, 0, 0, 0.85), transparent);
      color: #fff;
      font-size: 16px;
      font-weight: bold;
      text-align: center;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
    }
  }

  .card-back {
    transform: rotateY(180deg);
    background: var(--reading-surface);

    .back-content {
      width: 100%;
      height: 100%;
      position: relative;

      .back-image {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .back-info-panel {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        padding: 20px 16px;
        background: linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.7) 50%, transparent 100%);
        text-align: center;

        .back-name {
          font-size: 18px;
          font-weight: bold;
          color: var(--jade);
          margin-bottom: 8px;
          text-shadow:
            0 0 15px rgba(100, 150, 255, 0.6),
            0 2px 4px rgba(0, 0, 0, 0.8);
        }

        .back-text {
          font-size: 14px;
          color: var(--text-accent);
          line-height: 1.6;
          font-style: italic;
          text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
        }
      }
    }
  }

  .portrait-fallback {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 16px 12px 48px;
    color: var(--text-accent);
    font-size: 12px;
    letter-spacing: 0.1em;
    background:
      radial-gradient(circle at 50% 36%, color-mix(in srgb, var(--gold) 15%, transparent), transparent 62%),
      linear-gradient(180deg, var(--surface-raised), var(--surface-inset));

    &.is-back { padding-bottom: 84px; }
    i { font-size: 20px; color: var(--gold); opacity: 0.85; }
  }

  .empty-hint {
    text-align: center;
    padding: 20px;
    color: var(--text-secondary);
    font-style: italic;
  }
}

.portrait-fade-enter-active,
.portrait-fade-leave-active {
  transition: opacity 0.16s ease;
}

.portrait-fade-enter-from,
.portrait-fade-leave-to {
  opacity: 0;
}

// 窄容器与脱出模式适配
@container bright-stage (max-width: 520px) {
  .gallery-panel {
    padding: 8px !important;

    .gallery-container {
      gap: 12px;
      padding: 6px 0 4px;
    }

    .gallery-card {
      --gallery-portrait-width: min(100cqw, clamp(136px, min(80cqw, calc((100cqh - 56px) * 0.6667)), 310px));

      flex-direction: column;
    }

    .gallery-card::before {
      display: none;
    }

    .card-front .card-name-bar {
      padding: 10px;
      font-size: 14px;
    }

    .card-back .back-content .back-info-panel {
      padding: 16px 12px;

      .back-name { font-size: 15px; }
      .back-text { font-size: 12px; }
    }

    .card-image-controls {
      flex-direction: row;
      margin-top: 6px;
      margin-left: 0;

      button {
        width: 26px;
        height: 26px;
      }
    }

    .gallery-card:hover .card-image-controls,
    .gallery-card:focus-within .card-image-controls {
      transform: translateY(1px);
    }
  }
}

@container bright-stage (max-width: 360px) {
  .gallery-panel {
    padding: 6px !important;

    .gallery-container { gap: 10px; padding: 4px 0; }
    .gallery-card { --gallery-portrait-width: min(100cqw, clamp(136px, min(84cqw, calc((100cqh - 52px) * 0.6667)), 280px)); }
    .card-front .card-name-bar { padding: 8px; font-size: 13px; }
    .card-image-controls { padding: 2px; button { width: 25px; height: 25px; font-size: 12px; } }
  }
}

@media (hover: none) {
  .gallery-panel .card-image-controls {
    opacity: 0.9;
  }
}
</style>
