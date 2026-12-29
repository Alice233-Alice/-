<template>
  <header
    class="stage-header"
    :class="[`reading-${readingMode}`, { 'native-status-header': detached, 'status-summary-bar': isStatusSummary }]"
  >
    <button
      v-if="isStatusSummary"
      class="status-summary"
      type="button"
      :title="summaryTitle"
      @click="$emit('toggle-status')"
    >
      <strong>{{ pseudo.messageId }}层</strong>
      <span class="summary-realm">{{ data.本尊.境界描述 }}</span>
      <span class="summary-location"><i class="fa-solid fa-location-dot"></i>{{ compactLocation }}</span>
      <span :title="worldTimeTooltip"><i :class="timeIconClass"></i>{{ dayNightLabel }}</span>
      <span :style="{ color: dangerColor }">险{{ dangerValue }}</span>
    </button>

    <div v-else class="turn-cluster">
      <img class="crane-mark" src="https://pub-4d14ab94aa29488b977bc5be9f2a06ef.r2.dev/picgo/仙鹤.png" alt="" />
      <div class="turn-copy">
        <span class="turn-kicker">灯火阑珊</span>
        <div class="turn-title-row">
          <strong :title="stageTitle">{{ stageTitle }}</strong>
          <small v-if="!detached && pseudo.view.tokenCount !== undefined" class="turn-token-count" title="本层回复 Token">
            {{ pseudo.view.tokenCount }}t
          </small>
        </div>
      </div>

      <div v-if="!detached && readingMode === 'paged'" class="turn-navigation">
        <button
          type="button"
          :disabled="history.previousMessageId === undefined || pseudo.isGenerating"
          title="上一回"
          @click="pseudo.navigate('previous', historyKind)"
        >
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <span>{{ history.index || 1 }} / {{ history.total || 1 }}</span>
        <button
          type="button"
          :disabled="history.nextMessageId === undefined || pseudo.isGenerating"
          title="下一回"
          @click="pseudo.navigate('next', historyKind)"
        >
          <i class="fa-solid fa-chevron-right"></i>
        </button>
        <button
          v-if="!history.isLatest"
          type="button"
          title="返回最新正文"
          @click="pseudo.returnHistoryLatest('story')"
        >
          <i class="fa-solid fa-forward-step"></i>
        </button>
      </div>

      <div v-if="!detached" class="reading-mode-switch" role="group" aria-label="阅读模式">
        <button
          type="button"
          :class="{ active: readingMode === 'paged' }"
          title="翻页阅读"
          @click="$emit('set-reading-mode', 'paged')"
        >
          <i class="fa-solid fa-book-open"></i><span>翻页</span>
        </button>
        <button
          type="button"
          :class="{ active: readingMode === 'scroll' }"
          title="长卷阅读"
          @click="$emit('set-reading-mode', 'scroll')"
        >
          <i class="fa-solid fa-scroll"></i><span>长卷</span>
        </button>
      </div>
    </div>

    <div v-if="!isStatusSummary" class="scene-hud">
      <button
        class="scene-location"
        :class="{ 'is-map-open': activeView === 'map' }"
        type="button"
        :title="
          activeView === 'map'
            ? `当前位置：${currentLocation}（点击回中定位此刻所在）`
            : `当前位置：${currentLocation}（点击展开山海堪舆卷）`
        "
        @click="$emit('open-map')"
      >
        <span class="scene-kicker">此刻所在</span>
        <strong class="scene-location-full">
          <i class="fa-solid fa-location-dot"></i>
          <template v-if="showParent"><span>{{ parentRegion }}</span><b>·</b></template>
          {{ currentLocation }}
          <i class="fa-solid fa-angle-right location-jump-hint" aria-hidden="true"></i>
        </strong>
        <strong class="scene-location-compact" :title="currentLocation">
          <i class="fa-solid fa-location-dot"></i><span>{{ compactLocation }}</span>
        </strong>
      </button>
      <span class="world-time-pill" :title="worldTimeTooltip">
        <i :class="timeIconClass"></i>
        <span>{{ eraLabel }}·第{{ data.世界时钟.年份 }}年·{{ dayNightLabel }}</span>
      </span>
    </div>

    <div class="stage-utilities">
      <div v-if="!isStatusSummary" class="hud-badges">
        <span class="danger-badge" :style="{ '--danger-color': dangerColor }">险 {{ dangerValue }}</span>
        <span
          class="heaven-posture-badge"
          :class="[`sense-${data.难度感应}`, `tier-${data.难度档位}`]"
          tabindex="0"
          :aria-label="`天道态势：${data.难度感应} · ${data.难度档位}`"
        >
          <span class="posture-sense">{{ data.难度感应 }}</span>
          <b aria-hidden="true">·</b>
          <span class="posture-tier">{{ data.难度档位 }}</span>
          <i v-if="data.难度趋势 === 'up'" class="fa-solid fa-arrow-trend-up posture-trend is-up"></i>
          <i v-else-if="data.难度趋势 === 'down'" class="fa-solid fa-arrow-trend-down posture-trend is-down"></i>
          <span class="posture-tooltip" role="tooltip">
            <strong>天道态势 · {{ data.难度感应 }}（{{ data.难度档位 }}）</strong>
            <span>{{ data.难度警告 }}</span>
          </span>
        </span>
      </div>

      <button
        v-if="detached"
        class="utility-pill stage-enter-pill"
        type="button"
        title="开启伪同层舞台模式"
        :disabled="modeBusy"
        @click="pseudo.setDetached(false)"
      >
        <i class="fa-solid fa-layer-group"></i><span class="pill-label">伪同层</span>
      </button>

      <button
        v-if="isOpeningFloor"
        class="utility-pill opening-pick-pill"
        type="button"
        title="展开红颜画卷与开场白选定"
        @click="$emit('open-greeting-index')"
      >
        <i class="fa-solid fa-book-bookmark"></i><span class="pill-label">选开局</span>
      </button>

      <button
        v-if="isOpeningFloor"
        class="utility-pill opening-creator-pill"
        type="button"
        title="开启山海入世命册，自定义出身道途与开局一"
        @click="$emit('open-creator')"
      >
        <i class="fa-solid fa-scroll"></i><span class="pill-label">入世命册</span>
      </button>

      <button
        v-if="!isStatusSummary"
        class="utility-pill appearance-pill"
        type="button"
        title="外观与排版设置"
        @click="$emit('open-settings')"
      >
        <i class="fa-solid fa-palette"></i><span class="pill-label">外观</span>
      </button>

      <div ref="toolMenuGroup" class="tool-menu-group">
        <button
          class="utility-pill tool-menu-trigger"
          :class="{ active: toolsOpen }"
          type="button"
          title="局设与舞台选项"
          aria-haspopup="menu"
          :aria-expanded="toolsOpen"
          @click.stop="toolsOpen = !toolsOpen"
        >
          <i class="fa-solid fa-sliders"></i>
          <span v-if="!isStatusSummary" class="pill-label">局设</span>
          <i class="fa-solid fa-chevron-down trigger-caret" :class="{ open: toolsOpen }"></i>
        </button>

        <Transition name="tool-popover">
          <div v-if="toolsOpen" class="tool-popover" role="menu" aria-label="局设与舞台控制">
            <div v-if="!detached" class="compact-only-modes">
              <button
                type="button"
                role="menuitemradio"
                class="popover-item"
                :class="{ active: readingMode === 'paged' }"
                @click="runMenu(() => $emit('set-reading-mode', 'paged'))"
              >
                <span class="item-icon"><i class="fa-solid fa-book-open"></i></span>
                <span class="item-copy"><strong>翻页阅读</strong><small>按回合逐页品读</small></span>
              </button>
              <button
                type="button"
                role="menuitemradio"
                class="popover-item"
                :class="{ active: readingMode === 'scroll' }"
                @click="runMenu(() => $emit('set-reading-mode', 'scroll'))"
              >
                <span class="item-icon"><i class="fa-solid fa-scroll"></i></span>
                <span class="item-copy"><strong>长卷阅读</strong><small>上下连贯浏览历程</small></span>
              </button>
              <span class="popover-divider" role="separator"></span>
            </div>

            <button type="button" role="menuitem" class="popover-item" @click="runMenu(() => $emit('open-greeting-index'))">
              <span class="item-icon"><i class="fa-solid fa-book-bookmark"></i></span>
              <span class="item-copy"><strong>开场白索引</strong><small>红颜画卷与切换开局</small></span>
            </button>

            <button type="button" role="menuitem" class="popover-item" @click="runMenu(() => $emit('open-creator'))">
              <span class="item-icon"><i class="fa-solid fa-scroll"></i></span>
              <span class="item-copy"><strong>山海入世命册</strong><small>四折择命与司命生成开局一</small></span>
            </button>

            <button type="button" role="menuitem" class="popover-item" @click="runMenu(() => $emit('open-preset'))">
              <span class="item-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
              <span class="item-copy"><strong>开局预设</strong><small>查看命格、灵根与初始设定</small></span>
            </button>

            <button type="button" role="menuitem" class="popover-item compact-only-appearance" @click="runMenu(() => $emit('open-settings'))">
              <span class="item-icon"><i class="fa-solid fa-palette"></i></span>
              <span class="item-copy"><strong>外观设置</strong><small>切换主题风格与阅读字号</small></span>
            </button>

            <template v-if="!detached && readingMode === 'paged'">
              <span class="popover-divider" role="separator"></span>
              <button type="button" role="menuitem" class="popover-item" :disabled="!pseudo.canReroll" @click="runMenu(() => pseudo.reroll())">
                <span class="item-icon"><i class="fa-solid fa-rotate-right"></i></span>
                <span class="item-copy"><strong>重生成本回</strong><small>重新推演当前回合回应</small></span>
              </button>
              <button v-if="activeView !== 'story'" type="button" role="menuitem" class="popover-item" :disabled="!pseudo.canEditMessage" @click="runMenu(() => $emit('open-editor'))">
                <span class="item-icon"><i class="fa-solid fa-pen-to-square"></i></span>
                <span class="item-copy"><strong>编辑楼层原文</strong><small>查看与修改原始消息</small></span>
              </button>
              <button type="button" role="menuitem" class="popover-item is-danger" :disabled="!pseudo.canDelete" @click="runMenu(() => (deleteDialogOpen = true))">
                <span class="item-icon"><i class="fa-solid fa-trash-can"></i></span>
                <span class="item-copy"><strong>删除本回</strong><small>移除最新一轮起念与回应</small></span>
              </button>
            </template>

            <span class="popover-divider" role="separator"></span>

            <button
              v-if="!detached"
              type="button"
              role="menuitemcheckbox"
              class="popover-item"
              :aria-checked="!pseudo.view.nativeInputCollapsed"
              @click="pseudo.toggleNativeInput()"
            >
              <span class="item-icon"><i class="fa-solid fa-keyboard"></i></span>
              <span class="item-copy"><strong>酒馆输入栏</strong><small>在底部显示原生输入框</small></span>
              <i class="fa-solid mode-switch-icon" :class="pseudo.view.nativeInputCollapsed ? 'fa-toggle-off' : 'fa-toggle-on is-on'"></i>
            </button>

            <button
              type="button"
              role="menuitemcheckbox"
              class="popover-item"
              :aria-checked="!detached"
              :disabled="modeBusy"
              @click="runMenu(() => pseudo.setDetached(!detached))"
            >
              <span class="item-icon"><i class="fa-solid fa-layer-group"></i></span>
              <span class="item-copy">
                <strong>伪同层舞台</strong>
                <small>{{ detached ? '开启正文与状态同席视图' : '关闭后退回原生楼层' }}</small>
              </span>
              <i class="fa-solid mode-switch-icon" :class="detached ? 'fa-toggle-off' : 'fa-toggle-on is-on'"></i>
            </button>
          </div>
        </Transition>
      </div>

      <button
        v-if="detached"
        class="utility-pill icon-only-pill"
        type="button"
        :title="statusCollapsed ? '展开状态栏' : '收起状态栏'"
        @click="$emit('toggle-status')"
      >
        <i class="fa-solid" :class="statusCollapsed ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
      </button>

      <button
        v-else
        class="utility-pill immersion-pill"
        :class="{ active: immersive }"
        type="button"
        :title="immersive ? '退出沉浸阅读' : '进入沉浸阅读'"
        @click="$emit('toggle-immersive')"
      >
        <i class="fa-solid" :class="immersive ? 'fa-compress' : 'fa-expand'"></i>
        <span class="immersion-label">{{ immersive ? '退出' : '沉浸' }}</span>
      </button>
    </div>
  </header>

  <div v-if="deleteDialogOpen" class="delete-dialog-backdrop" role="presentation" @click.self="deleteDialogOpen = false">
    <section class="delete-dialog" role="alertdialog" aria-modal="true">
      <span class="delete-dialog-mark"><i class="fa-solid fa-trash-can"></i></span>
      <div class="delete-dialog-copy">
        <h2>删除本回剧情？</h2>
        <p>将同时删除本回起念与正文，避免留下无法看见的用户楼层。此操作无法恢复。</p>
      </div>
      <div class="delete-dialog-actions">
        <button type="button" :disabled="pseudo.isDeleting" @click="deleteDialogOpen = false">取消</button>
        <button type="button" class="confirm-delete" :disabled="pseudo.isDeleting" @click="pseudo.canDelete && pseudo.deleteCurrent()">
          <i class="fa-solid" :class="pseudo.isDeleting ? 'fa-circle-notch fa-spin' : 'fa-trash-can'"></i>
          {{ pseudo.isDeleting ? '正在删除' : '确认删除' }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useDataStore, usePseudoLayerStore } from '../store';
import type { ReadingMode } from '../stores/theme-store';

const props = defineProps<{
  activeView: string;
  immersive: boolean;
  parentRegion: string;
  dangerColor: string;
  readingMode: ReadingMode;
  detached: boolean;
  statusCollapsed: boolean;
}>();
defineEmits<{
  (event: 'open-map'): void;
  (event: 'open-greeting-index'): void;
  (event: 'open-creator'): void;
  (event: 'open-preset'): void;
  (event: 'open-settings'): void;
  (event: 'open-editor'): void;
  (event: 'toggle-immersive'): void;
  (event: 'toggle-status'): void;
  (event: 'set-reading-mode', mode: ReadingMode): void;
}>();

const data = useDataStore();
const pseudo = usePseudoLayerStore();
const isStatusSummary = computed(() => props.detached && props.statusCollapsed);
const dangerValue = computed(() => data.本尊.行踪.危险度 ?? 10);
const modeBusy = computed(() => pseudo.isGenerating || pseudo.isDeleting || pseudo.isUpdatingMessage);
const deleteDialogOpen = ref(false);
const toolsOpen = ref(false);
const toolMenuGroup = ref<HTMLElement | null>(null);
const readCurrentLastFloorId = () => {
  try {
    const id = getLastMessageId();
    return typeof id === 'number' && Number.isFinite(id) ? id : -1;
  } catch {
    return -1;
  }
};
const lastFloorId = ref<number>(readCurrentLastFloorId());
const syncLastFloorId = () => {
  lastFloorId.value = readCurrentLastFloorId();
};
const isOpeningFloor = computed(() => {
  if (props.detached) return lastFloorId.value === 0 && pseudo.messageId === 0;
  if (pseudo.view.latestMessageId >= 0) return pseudo.view.latestMessageId === 0;
  return lastFloorId.value === 0;
});

const historyKind = 'story' as const;
const history = computed(() => pseudo.view.histories.story);

const stageTitle = computed(() => {
  if (props.detached) return `第 ${pseudo.messageId} 层 · ${data.本尊.境界描述}`;
  if (props.readingMode === 'scroll' && props.activeView === 'timeline') return `历程 · ${pseudo.view.total || 1} 段`;
  return `第 ${pseudo.view.histories.story.index || pseudo.view.index || 1} 回`;
});

const currentLocation = computed(() => String(data.本尊.行踪.当前区域 || '').trim() || '未知之地');
const compactLocation = computed(() => currentLocation.value.split(/[·•›/]/).map(s => s.trim()).filter(Boolean).at(-1) ?? currentLocation.value);
const showParent = computed(() => {
  const parent = props.parentRegion.trim();
  return Boolean(parent && parent !== currentLocation.value && !currentLocation.value.startsWith(`${parent}·`));
});
const eraLabel = computed(() => {
  const era = String(data.世界时钟.纪元 || '').trim();
  return era === '末法时代' ? '盛法时代' : era || '盛法时代';
});
const dayNightLabel = computed(() => {
  const s = String(data.世界时钟.时辰 || '');
  if (!s || /[夜晚子丑寅卯酉戌亥]/u.test(s)) return '夜';
  if (/[日昼辰巳午未申]/u.test(s)) return '昼';
  return s;
});
const timeIconClass = computed(() => (dayNightLabel.value === '昼' ? 'fa-solid fa-sun is-day' : 'fa-solid fa-moon is-night'));
const worldTimeTooltip = computed(() => {
  const c = data.世界时钟;
  return `${eraLabel.value} · 第${c.年份}年${c.月份 ? `${c.月份}月` : ''}${c.日期 ? `${c.日期}日` : ''} · ${c.时辰 || dayNightLabel.value}`;
});
const summaryTitle = computed(
  () => `第 ${pseudo.messageId} 层 · ${data.本尊.境界描述} · ${currentLocation.value} · ${worldTimeTooltip.value} · 险${dangerValue.value}（展开状态栏）`,
);

const runMenu = (fn: () => void) => {
  toolsOpen.value = false;
  fn();
};

onClickOutside(toolMenuGroup, () => {
  toolsOpen.value = false;
});
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') toolsOpen.value = false;
});
watch(
  () => pseudo.canDelete,
  canDelete => {
    if (!canDelete && !pseudo.isDeleting) deleteDialogOpen.value = false;
  },
);
watch(
  () => [pseudo.view.revision, pseudo.view.latestMessageId, pseudo.messageId],
  () => syncLastFloorId(),
);
const floorEventStops = [
  eventOn(tavern_events.MESSAGE_RECEIVED, syncLastFloorId).stop,
  eventOn(tavern_events.MESSAGE_SENT, syncLastFloorId).stop,
  eventOn(tavern_events.MESSAGE_DELETED, syncLastFloorId).stop,
  eventOn(tavern_events.MESSAGE_SWIPED, syncLastFloorId).stop,
  eventOn(tavern_events.CHAT_CHANGED, syncLastFloorId).stop,
];
onUnmounted(() => {
  floorEventStops.forEach(stop => stop());
});
</script>

<style lang="scss" scoped>
.stage-header {
  position: relative;
  min-height: 58px;
  display: grid;
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr) max-content;
  align-items: center;
  gap: 14px;
  padding: 6px 14px;
  border-bottom: 1px solid var(--line-subtle);
  background: var(--header-bg);
  box-shadow:
    0 4px 18px color-mix(in srgb, var(--stage-shadow) 28%, transparent),
    inset 0 -1px 0 color-mix(in srgb, var(--paper-highlight) 38%, transparent);
  overflow: visible;
  z-index: 15;

  &::after {
    content: '';
    position: absolute;
    right: 50%;
    bottom: -1px;
    width: 80px;
    height: 2px;
    transform: translateX(50%);
    background: linear-gradient(90deg, transparent, var(--gold), transparent);
    opacity: 0.5;
    pointer-events: none;
  }
}

.turn-cluster,
.turn-navigation,
.reading-mode-switch,
.stage-utilities {
  display: flex;
  align-items: center;
}

.turn-cluster {
  min-width: 0;
  gap: 9px;
}

.crane-mark {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px var(--stage-shadow));
}

.turn-copy {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.turn-kicker {
  color: var(--gold-soft);
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 10px;
  letter-spacing: 0.06em;
  line-height: 1.1;
}

.turn-title-row {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;

  strong {
    max-width: 152px;
    overflow: hidden;
    color: var(--text-primary);
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.turn-token-count {
  flex: none;
  padding: 1px 6px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--surface-inset) 65%, transparent);
  font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  line-height: 1.35;
}

.turn-navigation {
  flex: 0 0 auto;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 66%, transparent);

  button {
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: var(--text-secondary);
    background: transparent;
    cursor: pointer;
    transition: all 0.16s ease;

    &:hover:not(:disabled) {
      color: var(--gold);
      background: var(--button-hover);
    }
    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
  }

  span {
    min-width: 34px;
    color: var(--text-secondary);
    font-size: 10px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
}

.reading-mode-switch {
  flex: 0 0 auto;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 68%, transparent);

  button {
    height: 25px;
    padding: 0 9px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 0;
    border-radius: var(--radius-pill, 999px);
    color: var(--text-secondary);
    background: transparent;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.16s ease;

    i {
      font-size: 10px;
    }
    &:hover {
      color: var(--text-primary);
    }
    &.active {
      color: var(--gold);
      background: var(--button-active);
      box-shadow: 0 1px 6px color-mix(in srgb, var(--stage-shadow) 22%, transparent);
    }
  }
}

.scene-hud {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.scene-location {
  min-width: 0;
  max-width: 100%;
  display: grid;
  justify-items: center;
  gap: 1px;
  padding: 4px 12px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  color: var(--text-primary);
  background: transparent;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover,
  &.is-map-open {
    border-color: color-mix(in srgb, var(--jade) 46%, var(--line-subtle));
    background: color-mix(in srgb, var(--jade) 10%, var(--surface-inset));

    .location-jump-hint {
      opacity: 0.9;
      transform: translateX(2px);
    }
  }

  strong {
    max-width: 100%;
    overflow: hidden;
    color: var(--gold);
    font-family: 'Songti SC', 'STSong', serif;
    font-size: 15px;
    text-overflow: ellipsis;
    white-space: nowrap;

    i:first-child {
      margin-right: 5px;
      color: var(--jade);
    }
    span {
      color: var(--text-accent);
      font-weight: 400;
    }
    b {
      padding: 0 5px;
      color: var(--text-secondary);
      font-weight: 400;
    }
  }
}

.scene-kicker {
  color: var(--text-secondary);
  font-size: 9px;
  letter-spacing: 0.08em;
}

.location-jump-hint {
  margin-left: 5px;
  color: var(--text-secondary);
  font-size: 10px;
  opacity: 0.45;
  transition: all 0.16s ease;
}

.scene-location-compact {
  display: none;
}

.world-time-pill {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-inset) 66%, transparent);
  font-size: 11px;
  white-space: nowrap;

  i.is-night {
    color: var(--gold);
  }
  i.is-day {
    color: var(--semantic-warning);
  }
}

.stage-utilities {
  min-width: 0;
  justify-content: flex-end;
  gap: 6px;
}

.hud-badges {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-right: 2px;
}

.danger-badge {
  padding: 4px 8px;
  border: 1px solid color-mix(in srgb, var(--danger-color) 52%, transparent);
  border-radius: var(--radius-pill, 999px);
  color: var(--danger-color);
  background: color-mix(in srgb, var(--danger-color) 10%, transparent);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

.heaven-posture-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  font-size: 10px;
  white-space: nowrap;
  cursor: help;

  b {
    color: var(--text-secondary);
    font-weight: 400;
  }
  &.sense-顺遂 .posture-sense {
    color: var(--semantic-success);
  }
  &.sense-受挫 .posture-sense {
    color: var(--semantic-warning);
  }
  &.tier-低压 .posture-tier {
    color: var(--jade);
  }
  &.tier-常态 .posture-tier {
    color: var(--text-secondary);
  }
  &.tier-高压 .posture-tier {
    color: var(--gold);
  }
  &.tier-极压 .posture-tier {
    color: var(--semantic-danger);
  }
  .posture-trend {
    font-size: 9px;
    &.is-up {
      color: var(--semantic-danger);
    }
    &.is-down {
      color: var(--jade);
    }
  }
  .posture-tooltip {
    position: absolute;
    z-index: 45;
    top: calc(100% + 8px);
    right: 0;
    width: max-content;
    max-width: 240px;
    padding: 8px 11px;
    display: grid;
    gap: 3px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm, 8px);
    color: var(--text-primary);
    background: color-mix(in srgb, var(--surface-raised) 97%, transparent);
    box-shadow: 0 12px 28px var(--stage-shadow);
    font-size: 10px;
    line-height: 1.5;
    white-space: normal;
    overflow-wrap: anywhere;
    opacity: 0;
    pointer-events: none;
    transform: translateY(-3px);
    transition: all 0.16s ease;

    strong {
      color: var(--gold);
      font-size: 11px;
    }
    span {
      color: var(--text-secondary);
    }
  }
  &:hover .posture-tooltip,
  &:focus-visible .posture-tooltip {
    opacity: 1;
    transform: translateY(0);
  }
}

.utility-pill {
  box-sizing: border-box;
  flex: 0 0 auto;
  height: 29px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  color: var(--text-accent);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.16s ease;

  i {
    color: var(--gold);
    font-size: 11px;
  }
  .trigger-caret {
    color: var(--text-secondary);
    font-size: 9px;
    transition: transform 0.18s ease;
    &.open {
      transform: rotate(180deg);
      color: var(--gold);
    }
  }
  &:hover:not(:disabled),
  &.active {
    border-color: var(--line-strong);
    color: var(--gold);
    background: var(--button-hover);
  }
  &.active {
    background: var(--button-active);
  }
  &:disabled {
    opacity: 0.34;
    cursor: not-allowed;
  }
}

.stage-enter-pill {
  border-color: color-mix(in srgb, var(--jade) 48%, var(--line-strong));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 12%, var(--surface-inset));
  i {
    color: var(--jade);
  }
}

.opening-pick-pill {
  border-color: color-mix(in srgb, var(--gold) 52%, var(--line-strong));
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 13%, var(--surface-inset));
  i {
    color: var(--gold);
  }
  &:hover:not(:disabled) {
    border-color: var(--gold);
    background: var(--button-hover);
  }
}

.opening-creator-pill {
  border-color: color-mix(in srgb, var(--jade) 52%, var(--line-strong));
  color: var(--jade);
  background: color-mix(in srgb, var(--jade) 13%, var(--surface-inset));
  i {
    color: var(--jade);
  }
  &:hover:not(:disabled) {
    border-color: var(--jade);
    background: var(--button-hover);
  }
}

.icon-only-pill {
  width: 29px;
  padding: 0;
}

.tool-menu-group {
  position: relative;
  flex: 0 0 auto;
}

.compact-only-modes,
.compact-only-appearance {
  display: none;
}

.tool-popover {
  box-sizing: border-box;
  position: absolute;
  z-index: 50;
  top: calc(100% + 9px);
  right: 0;
  width: min(224px, calc(100cqw - 16px));
  padding: 6px;
  display: grid;
  gap: 3px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-md, 12px);
  background: color-mix(in srgb, var(--surface-raised) 97%, transparent);
  backdrop-filter: var(--stage-blur, blur(14px));
  box-shadow:
    0 16px 40px color-mix(in srgb, var(--stage-shadow) 68%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent);
}

.popover-item {
  width: 100%;
  min-height: 40px;
  padding: 5px 8px;
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm, 8px);
  color: var(--text-primary);
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(:disabled) {
    background: var(--button-hover);
    border-color: color-mix(in srgb, var(--line-subtle) 80%, transparent);
  }
  &.active {
    border-color: color-mix(in srgb, var(--gold) 44%, var(--line-subtle));
    background: var(--button-active);
  }
  &.is-danger {
    .item-icon {
      color: var(--semantic-danger);
      background: color-mix(in srgb, var(--semantic-danger) 12%, transparent);
    }
    .item-copy strong {
      color: var(--semantic-danger);
    }
  }
  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
}

.item-icon {
  width: 27px;
  height: 27px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: var(--radius-sm, 7px);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 11%, var(--surface-inset));
  font-size: 12px;
}

.item-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 1px;

  strong {
    color: var(--text-primary);
    font-size: 12px;
    font-weight: 600;
  }
  small {
    overflow: hidden;
    color: var(--text-secondary);
    font-size: 10px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.mode-switch-icon {
  flex: none;
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 16px;
  &.is-on {
    color: var(--jade);
  }
}

.popover-divider {
  height: 1px;
  margin: 3px 6px;
  background: linear-gradient(90deg, transparent, var(--line-subtle), transparent);
}

.tool-popover-enter-active,
.tool-popover-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
  transform-origin: top right;
}
.tool-popover-enter-from,
.tool-popover-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.97);
}

.delete-dialog-backdrop {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 18px;
  background: color-mix(in srgb, var(--stage-shadow) 72%, transparent);
  backdrop-filter: blur(5px);
}
.delete-dialog {
  width: min(420px, 100%);
  padding: 20px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 42%, var(--line-strong));
  border-radius: var(--radius-md, 12px);
  color: var(--text-primary);
  background: color-mix(in srgb, var(--surface-raised) 97%, transparent);
  box-shadow: 0 24px 68px var(--stage-shadow);
}
.delete-dialog-mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--semantic-danger) 40%, transparent);
  border-radius: 50%;
  color: var(--semantic-danger);
  background: color-mix(in srgb, var(--semantic-danger) 10%, var(--surface-inset));
}
.delete-dialog-copy h2 {
  margin: 0 0 6px;
  color: var(--text-accent);
  font-size: 15px;
}
.delete-dialog-copy p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.7;
}
.delete-dialog-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 8px;

  button {
    min-height: 34px;
    padding: 0 14px;
    border: 1px solid var(--line-subtle);
    border-radius: var(--radius-sm, 8px);
    color: var(--text-secondary);
    background: var(--surface-inset);
    cursor: pointer;
  }
  .confirm-delete {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border-color: color-mix(in srgb, var(--semantic-danger) 46%, var(--line-subtle));
    color: var(--text-primary);
    background: color-mix(in srgb, var(--semantic-danger) 18%, var(--surface-inset));
    &:hover:not(:disabled) {
      color: #fff;
      background: var(--semantic-danger);
    }
  }
}

.stage-header.status-summary-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  min-height: 40px;
  gap: 6px;
  padding: 4px 10px;

  &:has(.tool-popover) {
    margin-bottom: 240px;
  }
  .tool-menu-group {
    position: static;
  }
  .tool-popover {
    top: calc(100% + 6px);
    right: 8px;
  }
  .compact-only-appearance {
    display: flex;
  }
  .utility-pill {
    height: 27px;
    padding: 0 8px;
  }
}

.status-summary {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 3px 0;
  border: 0;
  color: var(--text-secondary);
  background: transparent;
  font: inherit;
  font-size: 11px;
  text-align: left;
  cursor: pointer;

  strong {
    color: var(--gold);
  }
  > * {
    flex-shrink: 0;
    white-space: nowrap;
  }
  i {
    margin-right: 3px;
  }
  .summary-realm {
    max-width: 85px;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--jade);
  }
  .summary-location {
    flex: 1 1 50px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

@container bright-stage (max-width: 1160px) {
  .immersion-pill .immersion-label {
    display: none;
  }
  .immersion-pill {
    width: 29px;
    padding: 0;
  }
}

@container bright-stage (max-width: 980px) {
  .reading-mode-switch {
    display: none;
  }
  .compact-only-modes {
    display: contents;
  }
}

@container bright-stage (max-width: 760px) {
  .stage-header {
    min-height: 54px;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
    gap: 6px;
    padding: 6px 8px;
    z-index: 40 !important;
  }
  .world-time-pill,
  .hud-badges,
  .crane-mark,
  .turn-copy,
  .scene-kicker,
  .scene-location-full,
  .appearance-pill,
  .turn-navigation span,
  .utility-pill .pill-label,
  .native-status-header .turn-cluster {
    display: none;
  }
  .compact-only-appearance {
    display: flex;
  }
  .scene-hud {
    grid-column: 2;
    min-width: 0;
    justify-content: center;
  }
  .scene-location {
    min-width: 0;
    padding: 4px 6px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .scene-location-compact {
    min-width: 0;
    max-width: 100%;
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 14px;
    span {
      min-width: 0;
      overflow: hidden;
      color: var(--gold);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  .stage-utilities {
    grid-column: 3;
    gap: 4px;
  }
  .utility-pill {
    height: 31px;
    min-width: 31px;
    padding: 0 7px;
  }
  .tool-menu-group {
    position: static;
  }
  .tool-popover {
    top: calc(100% + 6px);
    right: 8px;
  }
  .stage-header.native-status-header {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    :is(.scene-hud, .status-summary) {
      grid-column: 1;
      min-width: 0;
      justify-content: flex-start;
    }
    .scene-location {
      padding-inline: 4px;
      justify-content: flex-start;
    }
    .scene-location-compact i {
      flex-shrink: 0;
      margin-right: 0;
    }
    .stage-utilities {
      grid-column: 2;
      flex-shrink: 0;
    }
  }
  .stage-header.status-summary-bar {
    min-height: 44px;
    .status-summary > :not(.summary-location) {
      display: none;
    }
    .status-summary .summary-location {
      color: var(--gold);
      font-size: 13px;
      text-align: left;
    }
  }
}

@container bright-stage (max-width: 360px) {
  .stage-header.native-status-header {
    gap: 4px;
    padding: 5px 6px;
    .opening-pick-pill,
    .opening-creator-pill {
      display: none;
    }
    .stage-utilities {
      gap: 3px;
    }
    .utility-pill {
      height: 28px;
      min-width: 28px;
      padding: 0 5px;
    }
  }
}
</style>
