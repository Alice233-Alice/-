<template>
  <div
    class="cultivation-status"
    :data-theme="themeStore.currentThemeId"
    :data-view="activeView"
    :class="{
      immersive: isImmersive,
      'mobile-layout': isMobileViewport,
      'reduce-motion': themeStore.preferences.reduceMotion,
      'light-theme': themeStore.currentTheme.mode === 'light',
      'pseudo-stage-fit': isPseudoStage,
      'detached-status': isDetachedMode,
      'status-collapsed': isDetachedMode && isStatusCollapsed,
      'scroll-reading': readingMode === 'scroll',
    }"
    :style="themeStyles"
  >
    <div class="stage-backdrop"></div>
    <div class="frame-overlay"></div>

    <StageHeader
      :active-view="activeView"
      :immersive="isImmersive"
      :parent-region="parentRegion"
      :danger-color="dangerColor"
      :reading-mode="readingMode"
      :detached="isDetachedMode"
      :status-collapsed="isStatusCollapsed"
      @toggle-status="toggleStatusCollapsed"
      @open-map="openMapFromHeader"
      @open-greeting-index="openGreetingIndex"
      @open-preset="openPresetPanel"
      @open-settings="openReadingSettings"
      @open-editor="openCurrentEditor"
      @toggle-immersive="toggleImmersive"
      @set-reading-mode="setReadingMode"
    />

    <main v-if="!isDetachedMode || !isStatusCollapsed" class="stage-main">
      <div
        ref="modeViewport"
        class="stage-viewport"
        :class="{ 'reading-mode': readingViewActive }"
        @scroll="rememberScroll"
      >
        <TimelineReader
          v-if="!isDetachedMode && readingMode === 'scroll'"
          v-show="activeView === 'timeline'"
          :active="activeView === 'timeline'"
          :anchor-message-id="timelineAnchorMessageId"
          :initial-position="reloadedReading"
          :immersive="isImmersive"
          :mobile-layout="isMobileViewport"
          :creator-open-nonce="creatorOpenNonce"
          @active-entry="timelineActiveMessageId = $event"
          @edit-message="openTimelineEditor"
          @opening-applied="handleOpeningApplied"
          @open-preset="openPresetPanel"
        />
        <PseudoStoryReader
          v-if="activeView === 'story'"
          :immersive="isImmersive"
          :mobile-layout="isMobileViewport"
          :initial-position="reloadedReading"
          :creator-open-nonce="creatorOpenNonce"
          @open-editor="openCurrentEditor"
          @opening-applied="handleOpeningApplied"
          @open-preset="openPresetPanel"
        />
        <div v-else-if="activeView === 'creator' && isDetachedMode" class="panel detached-creator-panel">
          <OpeningCreatorWorkbench
            :can-return-to-story="false"
            :embedded="true"
            @applied="handleOpeningApplied"
            @close-to-story="openView('gallery')"
            @open-expert="openPresetPanel"
          />
        </div>
        <PresetPanel v-else-if="activeView === 'preset'" />
        <CultivationPanel v-else-if="activeView === 'cultivation'" />
        <SkillsPanel v-else-if="activeView === 'skills'" />
        <InventoryPanel v-else-if="activeView === 'inventory'" />
        <CompanionsPanel v-else-if="activeView === 'companions'" />
        <AffairsPanel v-else-if="activeView === 'affairs'" @open-map="openMapView" />
        <MapPanel
          v-else-if="activeView === 'map'"
          :focus-request="mapFocusRequest"
          :detached="isDetachedMode"
          :reading-mode="readingMode"
          @back-affairs="openView('affairs')"
          @back-reading="returnFromMapToReading"
          @open-journey-section="openView('affairs')"
        />
        <div v-else-if="activeView === 'tribulation'" class="panel tribulation-panel">
          <TribulationPanel v-if="combatStageMode === 'tribulation'" />
          <BattlePanel v-else-if="combatStageMode === 'battle'" />
          <PeacePanel v-else />
        </div>
        <GalleryPanel v-else-if="activeView === 'gallery'" />
      </div>
    </main>

    <div v-if="!isImmersive && (!isDetachedMode || !isStatusCollapsed)" class="stage-navigation">
      <TabNav v-model:active-tab="activeView" :tabs="tabs" />
    </div>
    <PseudoCommandDock
      v-if="!isDetachedMode"
      :active-view="activeView"
      :mobile-layout="isMobileViewport"
      :immersive="isImmersive"
      :reading-mode="readingMode"
    />

    <ReadingSettingsPanel
      v-if="showReadingSettings"
      :visible="showReadingSettings"
      :viewport-mode="viewportMode"
      @close="showReadingSettings = false"
    />
    <RawMessageEditor
      v-if="!isDetachedMode && showRawMessageEditor"
      :visible="showRawMessageEditor"
      :target-message-id="editorTarget?.messageId"
      :target-label="editorTarget?.label"
      @close="closeRawEditor"
    />
    <GalleryPreviewDialog v-if="!isDetachedMode || !isStatusCollapsed" />
  </div>
</template>

<script setup lang="ts">
import AffairsPanel from './components/AffairsPanel.vue';
import BattlePanel from './components/BattlePanel.vue';
import { resolveCombatStageMode } from './components/combat-utils';
import CompanionsPanel from './components/CompanionsPanel.vue';
import CultivationPanel from './components/CultivationPanel.vue';
import GalleryPanel from './components/GalleryPanel.vue';
import GalleryPreviewDialog from './components/GalleryPreviewDialog.vue';
import InventoryPanel from './components/InventoryPanel.vue';
import MapPanel, { type MapFocusRequest } from './components/MapPanel.vue';
import type { OpenMapPayload } from './components/LocalMapCard.vue';
import OpeningCreatorWorkbench from './components/OpeningCreatorWorkbench.vue';
import PeacePanel from './components/PeacePanel.vue';
import PresetPanel from './components/PresetPanel.vue';
import PseudoCommandDock from './components/PseudoCommandDock.vue';
import PseudoStoryReader from './components/PseudoStoryReader.vue';
import RawMessageEditor from './components/RawMessageEditor.vue';
import ReadingSettingsPanel from './components/ReadingSettingsPanel.vue';
import SkillsPanel from './components/SkillsPanel.vue';
import StageHeader from './components/StageHeader.vue';
import TabNav from './components/TabNav.vue';
import TimelineReader from './components/TimelineReader.vue';
import TribulationPanel from './components/TribulationPanel.vue';
import duskInkArt from './assets/dusk-ink-landscape.svg?url';
import lanternArt from './assets/lantern-water-town.svg?url';
import peachPuddingArt from './assets/peach-pudding-doodle.svg?url';
import shanhaiArt from './assets/shanhai-scroll.svg?url';
import starrailGlassArt from './assets/starrail-glass-aurora.svg?url';
import velvetOperaArt from './assets/velvet-opera-rose.svg?url';
import { resolveMapAnchor } from '../灯火阑珊/map-system';
import { isGreetingIndexMessage, OPEN_CUSTOM_CREATOR_STORAGE_KEY } from '../开场白索引/protocol';
import { openStandaloneGreetingIndex } from './greeting-index-bridge';
import { resolveMortalMartialProfile } from './mortal-profile';
import { createMovingPanelFit } from './moving-panel-fit';
import { findCustomOpeningSwipeId, isCustomOpeningMessage } from './opening-creator';
import { loadReadingPosition, saveReadingPosition } from './reading-position';
import { inferLayerFromTrack } from './region-utils';
import { getDangerColor } from './schema';
import { useDataStore, usePseudoLayerStore, useThemeStore } from './store';
import type { ReadingMode } from './stores/theme-store';
import type { ThemeId } from './themes';
import { readingViewForMode } from './affairs';
import { useAffairsStore } from './stores/affairs-store';

export type StageView =
  | 'timeline'
  | 'story'
  | 'creator'
  | 'preset'
  | 'cultivation'
  | 'skills'
  | 'inventory'
  | 'companions'
  | 'tribulation'
  | 'gallery'
  | 'affairs'
  | 'map';

const store = useDataStore();
const pseudoLayerStore = usePseudoLayerStore();
const themeStore = useThemeStore();
const affairs = useAffairsStore();
const combatStageMode = computed(() => resolveCombatStageMode(store.本尊).mode);
const MOBILE_BREAKPOINT = 760;
const IMMERSIVE_STORAGE_KEYS = {
  mobile: 'denghuolanshan:pseudo-layer:mobile-immersive',
  desktop: 'denghuolanshan:pseudo-layer:desktop-immersive',
} as const;
type ViewportMode = keyof typeof IMMERSIVE_STORAGE_KEYS;
const getViewportMode = (): ViewportMode => (window.parent.innerWidth <= MOBILE_BREAKPOINT ? 'mobile' : 'desktop');
const readImmersivePreference = (mode: ViewportMode) => {
  const stored = localStorage.getItem(IMMERSIVE_STORAGE_KEYS[mode]);
  if (stored !== null) return stored === 'true';
  return mode === 'mobile';
};
const viewportMode = ref<ViewportMode>(getViewportMode());
const readingMode = computed<ReadingMode>(() => themeStore.readingModes[viewportMode.value]);
const VALID_STAGE_VIEWS = new Set<StageView>([
  'timeline',
  'story',
  'creator',
  'preset',
  'cultivation',
  'skills',
  'inventory',
  'companions',
  'tribulation',
  'gallery',
  'affairs',
  'map',
]);
const rawReloadedView = window.frameElement?.getAttribute('data-dhl-reload-view');
const reloadedView: StageView | null =
  rawReloadedView && VALID_STAGE_VIEWS.has(rawReloadedView as StageView)
    ? (rawReloadedView as StageView)
    : null;
const reloadedReading = shallowRef(
  loadReadingPosition(window.frameElement as HTMLIFrameElement | null, String(SillyTavern.getCurrentChatId() ?? '')),
);
const activeView = ref<StageView>(reloadedView || 'gallery');
window.frameElement?.removeAttribute('data-dhl-reload-view');
const isImmersive = ref(readImmersivePreference(viewportMode.value));
const showReadingSettings = ref(false);
const showRawMessageEditor = ref(false);
const editorTarget = ref<{ messageId: number; label: string } | null>(null);
const timelineAnchorMessageId = ref(reloadedReading.value?.messageId ?? -1);
const timelineActiveMessageId = ref(-1);
const modeViewport = ref<HTMLElement>();
const scrollPositions = new Map<StageView, number>();
const hasEnteredStreaming = ref(false);
const readParentViewportHeight = () => Math.round(window.parent.visualViewport?.height ?? window.parent.innerHeight);
const readFrameInlineWidth = () => Math.round(window.innerWidth || document.documentElement.clientWidth || 0);
const parentViewportHeight = ref(readParentViewportHeight());
const appViewportWidth = ref(window.parent.innerWidth);
const frameInlineWidth = ref(readFrameInlineWidth());
const isMobileViewport = computed(() => viewportMode.value === 'mobile');
const isPseudoStage = computed(() => pseudoLayerStore.isPseudoStage);
const isDetachedMode = computed(() => pseudoLayerStore.isDetachedMode);
const statusPreferencePrefix = `denghuolanshan:status:${SillyTavern.getCurrentChatId()}:${pseudoLayerStore.messageId}`;
const readStatusCollapsedPreference = () => {
  const stored = localStorage.getItem(`${statusPreferencePrefix}:${viewportMode.value}`);
  if (stored !== null) return stored === 'true';
  if (!pseudoLayerStore.isNativeLatest) return true;
  return localStorage.getItem(`denghuolanshan:status:${viewportMode.value}:collapsed`) === 'true';
};
const isStatusCollapsed = ref(readStatusCollapsedPreference());
const toggleStatusCollapsed = () => {
  isStatusCollapsed.value = !isStatusCollapsed.value;
  localStorage.setItem(`${statusPreferencePrefix}:${viewportMode.value}`, String(isStatusCollapsed.value));
  if (pseudoLayerStore.isNativeLatest) {
    localStorage.setItem(`denghuolanshan:status:${viewportMode.value}:collapsed`, String(isStatusCollapsed.value));
  }
};
const openReadingSettings = () => {
  if (isDetachedMode.value && isStatusCollapsed.value) toggleStatusCollapsed();
  showReadingSettings.value = true;
};
const openGreetingIndex = () => {
  void openStandaloneGreetingIndex();
};
const creatorOpenNonce = ref(0);
const clearCustomCreatorStorageKey = () => {
  try {
    window.parent?.localStorage?.removeItem(OPEN_CUSTOM_CREATOR_STORAGE_KEY);
  } catch {
    // ignore cross-frame storage errors
  }
  try {
    window.localStorage?.removeItem(OPEN_CUSTOM_CREATOR_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};
const ensureCustomOpeningSwipeOnFloorZero = async () => {
  try {
    const g = globalThis as Record<string, any>;
    const lastId = Number(g.getLastMessageId?.());
    if (!Number.isFinite(lastId) || lastId > 0) return;
    const list = g.getChatMessages?.(0, { include_swipes: true });
    const floorZero = Array.isArray(list) ? list[0] : null;
    if (!floorZero || isCustomOpeningMessage(floorZero.message)) return;
    const swipes = Array.isArray(floorZero.swipes)
      ? floorZero.swipes.map((item: unknown) => String(item ?? ''))
      : [];
    const customSwipeId = findCustomOpeningSwipeId(swipes);
    if (customSwipeId < 0 || customSwipeId === floorZero.swipe_id) return;
    if (typeof g.setChatMessages === 'function') {
      await g.setChatMessages(
        [
          {
            message_id: 0,
            message: swipes[customSwipeId],
            swipe_id: customSwipeId,
          },
        ],
        { refresh: 'affected' },
      );
      if (typeof g.eventEmit === 'function' && g.tavern_events?.MESSAGE_SWIPED) {
        await g.eventEmit(g.tavern_events.MESSAGE_SWIPED, 0);
      }
    }
  } catch {
    // ignore swipe switch errors
  }
};
const openOpeningCreator = async () => {
  if (isDetachedMode.value && isStatusCollapsed.value) toggleStatusCollapsed();
  clearCustomCreatorStorageKey();
  await ensureCustomOpeningSwipeOnFloorZero();
  if (isDetachedMode.value) {
    openView('creator');
    return;
  }
  openView(readingViewForMode(readingMode.value));
  creatorOpenNonce.value += 1;
};
const openPresetPanel = () => {
  if (isDetachedMode.value && isStatusCollapsed.value) toggleStatusCollapsed();
  openView('preset');
};
const handleOpeningApplied = () => {
  if (isDetachedMode.value) {
    openView('gallery');
    return;
  }
  openView(readingViewForMode(readingMode.value));
};
const consumeCustomCreatorWakeupSignal = () => {
  let hasSignal = false;
  try {
    if (window.parent?.localStorage?.getItem(OPEN_CUSTOM_CREATOR_STORAGE_KEY)) {
      hasSignal = true;
    }
  } catch {
    // ignore cross-frame storage errors
  }
  if (!hasSignal) {
    try {
      if (window.localStorage?.getItem(OPEN_CUSTOM_CREATOR_STORAGE_KEY)) {
        hasSignal = true;
      }
    } catch {
      // ignore storage errors
    }
  }
  if (hasSignal) {
    void openOpeningCreator();
  }
};
const handleCreatorMessage = (event: MessageEvent) => {
  if (isGreetingIndexMessage(event.data) && event.data.type === 'enter-custom-creator') {
    void openOpeningCreator();
  }
};
const handleCreatorStorage = (event: StorageEvent) => {
  if (event.key === OPEN_CUSTOM_CREATOR_STORAGE_KEY && event.newValue) {
    consumeCustomCreatorWakeupSignal();
  }
};
watch([viewportMode, () => pseudoLayerStore.isNativeLatest], () => {
  isStatusCollapsed.value = readStatusCollapsedPreference();
});
watch(
  [isDetachedMode, isStatusCollapsed],
  ([detached, collapsed]) => {
    store.setGalleryPreloadEnabled(!detached || !collapsed);
  },
  { immediate: true },
);
const nativeStageHeight = ref<number | null>(null);
const movingPanelFit = createMovingPanelFit();
let parentPanelFitRequested = true;

type StageTab = { id: StageView; label: string; icon: string; badge?: number };

const mortalProfile = computed(() =>
  resolveMortalMartialProfile({
    ...store.本尊,
    根基描述: store.本尊.修炼状态.根基描述,
  }),
);

const utilityTabs = computed<Array<StageTab>>(() => {
  if (!mortalProfile.value.isMortal) {
    return [
      { id: 'gallery', label: '图鉴', icon: 'fa-solid fa-images' },
      { id: 'affairs', label: '行事', icon: 'fa-solid fa-compass' },
      { id: 'cultivation', label: '修炼', icon: 'fa-solid fa-yin-yang' },
      { id: 'skills', label: '神通', icon: 'fa-solid fa-hand-sparkles' },
      { id: 'companions', label: '红尘', icon: 'fa-solid fa-feather-pointed' },
      { id: 'inventory', label: '储物', icon: 'fa-solid fa-box-open' },
      { id: 'tribulation', label: '历劫', icon: 'fa-solid fa-bolt' },
    ];
  }

  const inBattle = combatStageMode.value === 'battle';
  return [
    { id: 'gallery', label: '图鉴', icon: 'fa-solid fa-images' },
    { id: 'affairs', label: '行事', icon: 'fa-solid fa-compass' },
    {
      id: 'cultivation',
      label: mortalProfile.value.isMartial ? '武道' : '修身',
      icon: 'fa-solid fa-fire-flame-curved',
    },
    { id: 'skills', label: '武学', icon: 'fa-solid fa-khanda' },
    { id: 'companions', label: '红尘', icon: 'fa-solid fa-feather-pointed' },
    { id: 'inventory', label: '行囊', icon: 'fa-solid fa-box-open' },
    {
      id: 'tribulation',
      label: inBattle ? '交锋' : '安危',
      icon: inBattle ? 'fa-solid fa-khanda' : 'fa-solid fa-heart-pulse',
    },
  ];
});
const tabs = computed<Array<StageTab>>(() => [
  ...(isDetachedMode.value
    ? []
    : readingMode.value === 'scroll'
      ? [{ id: 'timeline' as const, label: '历程', icon: 'fa-solid fa-scroll' }]
      : [{ id: 'story' as const, label: '正文', icon: 'fa-solid fa-book-open' }]),
  ...utilityTabs.value,
]);

const themeArtMap: Record<ThemeId, string> = {
  lantern: lanternArt,
  duskInk: duskInkArt,
  shanhai: shanhaiArt,
  peachPudding: peachPuddingArt,
  starrailGlass: starrailGlassArt,
  velvetOpera: velvetOperaArt,
};
const updateViewport = () => {
  const parentChat = window.parent.document.querySelector<HTMLElement>('#chat');
  const frame = window.frameElement;
  // Older controllers keep the stage in the selected native message instead
  // of the owned stage root. Fit that host to the actual chat space as well.
  const nativeHost = frame?.closest('#chat > .mes.dhl-pseudo-selected');
  if (parentChat && !isDetachedMode.value && (isPseudoStage.value || nativeHost)) {
    const parentWindow = window.parent;
    const visualViewport = parentWindow.visualViewport;
    movingPanelFit.sync(
      parentWindow.document.body.classList.contains('movingUI') ? parentChat.closest<HTMLElement>('#sheld') : null,
      (visualViewport?.offsetTop ?? 0) + (visualViewport?.height ?? parentWindow.innerHeight),
      parentPanelFitRequested,
    );
    parentPanelFitRequested = false;
  } else movingPanelFit.dispose();
  // 缩放时酒馆可能临时滚动外层聊天区，先归零，避免把滚动偏移计入舞台高度。
  if (parentChat && !isDetachedMode.value && (isPseudoStage.value || nativeHost)) parentChat.scrollTop = 0;
  const availableNativeHeight =
    nativeHost && parentChat ? parentChat.getBoundingClientRect().bottom - frame!.getBoundingClientRect().top : 0;
  nativeStageHeight.value = availableNativeHeight > 0 ? Math.floor(availableNativeHeight) : null;
  parentViewportHeight.value = readParentViewportHeight();
  appViewportWidth.value = window.parent.innerWidth;
  frameInlineWidth.value = readFrameInlineWidth();
  const nextMode = getViewportMode();
  if (nextMode !== viewportMode.value) {
    viewportMode.value = nextMode;
    isImmersive.value =
      !isDetachedMode.value && isReadingView(activeView.value) ? readImmersivePreference(nextMode) : false;
  }
};
let viewportUpdateFrame: number | null = null;
const scheduleViewportUpdate = () => {
  if (viewportUpdateFrame !== null) return;
  viewportUpdateFrame = window.parent.requestAnimationFrame(() => {
    viewportUpdateFrame = null;
    updateViewport();
  });
};
const handleParentViewportResize = () => {
  parentPanelFitRequested = true;
  scheduleViewportUpdate();
};
const parentChatResizeObserver = new ResizeObserver(scheduleViewportUpdate);
watch(
  [
    () => pseudoLayerStore.controllerReady,
    () => pseudoLayerStore.view.hostMessageId,
    () => pseudoLayerStore.view.nativeInputCollapsed,
    isDetachedMode,
  ],
  scheduleViewportUpdate,
);

const stageHeight = computed(() => {
  if (nativeStageHeight.value !== null) return nativeStageHeight.value;
  const mobile = appViewportWidth.value <= MOBILE_BREAKPOINT;
  const mobileOffset = pseudoLayerStore.view.nativeInputCollapsed ? 42 : 118;
  const availableHeight = parentViewportHeight.value - (mobile ? mobileOffset : 132);
  const defaultHeight = _.clamp(availableHeight, mobile ? 480 : 640, mobile ? 820 : 900);
  return Math.round(defaultHeight);
});

const statusPanelHeight = computed(() => {
  const baseHeight = Math.min(parentViewportHeight.value * 0.68, 560);
  const inlineWidth = frameInlineWidth.value;
  const isNarrowContainer = inlineWidth > 0 && inlineWidth <= 480;
  if (!isMobileViewport.value && !isNarrowContainer) {
    return Math.round(baseHeight + 24);
  }
  const viewportCap = Math.min(parentViewportHeight.value * 0.62, 480);
  const effectiveWidth = inlineWidth > 0 ? inlineWidth : Math.min(appViewportWidth.value, 360);
  const proportionalHeight = _.clamp(Math.round(effectiveWidth * 0.9 + 144), 350, 480);
  return Math.round(Math.max(260, Math.min(viewportCap, proportionalHeight)));
});

const themeStyles = computed(() => {
  const theme = themeStore.currentTheme;
  const colors = theme.colors;
  const tokens = theme.tokens;
  return {
    '--stage-height': `${stageHeight.value}px`,
    '--status-panel-height': `${statusPanelHeight.value}px`,
    '--radius-sm': tokens.radiusSm,
    '--radius-md': tokens.radiusMd,
    '--radius-lg': tokens.radiusLg,
    '--radius-pill': tokens.radiusPill,
    '--card-shadow': tokens.cardShadow,
    '--stage-blur': tokens.backdropBlur,
    '--bg-primary': colors.bgPrimary,
    '--bg-secondary': colors.bgSecondary,
    '--border-color': colors.border,
    '--border-active': colors.borderActive,
    '--text-primary': colors.textPrimary,
    '--text-secondary': colors.textSecondary,
    '--text-accent': colors.textAccent,
    '--story-dialogue-color': themeStore.currentDialogueColor,
    '--accent-color': colors.accent,
    '--accent-glow': colors.accentGlow,
    '--button-bg': colors.buttonBg,
    '--button-hover': colors.buttonHover,
    '--button-active': colors.buttonActive,
    '--progress-bg': colors.progressBg,
    '--header-bg': colors.headerBg,
    '--tab-bg': colors.tabBg,
    '--tab-active': colors.tabActive,
    '--footer-bg': colors.footerBg,
    '--stage-canvas': colors.canvas,
    '--surface': colors.surface,
    '--surface-raised': colors.surfaceRaised,
    '--surface-inset': colors.surfaceInset,
    '--reading-surface': colors.readingSurface,
    '--stage-veil': colors.stageVeil,
    '--reading-veil': colors.readingVeil,
    '--paper-surface': colors.paperSurface,
    '--paper-border': colors.paperBorder,
    '--paper-highlight': colors.paperHighlight,
    '--choice-surface': colors.choiceSurface,
    '--portrait-scrim': colors.portraitScrim,
    '--line-subtle': colors.lineSubtle,
    '--line-strong': colors.lineStrong,
    '--gold': colors.gold,
    '--gold-soft': colors.goldSoft,
    '--jade': colors.jade,
    '--jade-soft': colors.jadeSoft,
    '--crimson': colors.crimson,
    '--semantic-danger': colors.danger,
    '--semantic-success': colors.success,
    '--semantic-warning': colors.warning,
    '--semantic-info': colors.info,
    '--semantic-relation': colors.relation,
    '--tier-immortal': colors.tierImmortal,
    '--tier-heaven': colors.tierHeaven,
    '--tier-earth': colors.tierEarth,
    '--tier-mystic': colors.tierMystic,
    '--tier-yellow': colors.tierYellow,
    '--tier-mortal': colors.tierMortal,
    '--stage-shadow': colors.shadow,
    '--focus-ring': colors.focusRing,
    '--stage-material': theme.materials.stage,
    '--frame-material': theme.materials.frame,
    '--reading-material': theme.materials.reading,
    '--portrait-material': theme.materials.portrait,
    '--theme-art': `url("${themeArtMap[theme.id]}")`,
    '--reading-font-size': `${themeStore.preferences.fontSize}px`,
    '--reading-line-height': String(themeStore.preferences.lineHeight),
    '--reading-measure': `${themeStore.preferences.measureWidth}%`,
    '--glow-scale': String(themeStore.preferences.glowIntensity / 100),
  };
});

const inferredRegion = computed(
  () =>
    inferLayerFromTrack(
      store.本尊.行踪.当前区域.trim(),
      store.本尊.行踪.所属层级.trim(),
      store.本尊.行踪.环境描述,
      store.地点库,
      store.世界地图,
    ) || '',
);
const parentRegion = computed(
  () =>
    resolveMapAnchor({
      currentRegion: store.本尊.行踪.当前区域.trim(),
      currentDomain: inferredRegion.value,
      environmentDesc: store.本尊.行踪.环境描述,
      anchors: store.$地图锚点,
      locationLib: store.地点库,
      worldMap: store.世界地图,
    }) || inferredRegion.value,
);
const isReadingView = (view: StageView) => view === 'timeline' || view === 'story';
const dangerColor = computed(() => getDangerColor(store.本尊.行踪.危险度));
const readingViewActive = computed(() => isReadingView(activeView.value));

const setImmersivePreference = (value: boolean) => {
  isImmersive.value = value;
  localStorage.setItem(IMMERSIVE_STORAGE_KEYS[viewportMode.value], String(value));
};
const restoreReadingPreference = () => {
  isImmersive.value = readImmersivePreference(viewportMode.value);
};
const setReadingMode = (mode: ReadingMode) => {
  themeStore.setReadingMode(viewportMode.value, mode);
};
const openView = (view: StageView) => {
  if (isDetachedMode.value && isReadingView(view)) return;
  const target = readingMode.value === 'scroll' && view === 'story' ? ('timeline' as const) : view;
  if (isReadingView(target)) restoreReadingPreference();
  else isImmersive.value = false;
  activeView.value = target;
};
const mapFocusRequest = shallowRef<MapFocusRequest | null>(null);
const previousNonMapView = ref<StageView>('affairs');
let mapFocusNonce = 0;

const openMapView = (payload?: OpenMapPayload) => {
  if (isDetachedMode.value && isStatusCollapsed.value) toggleStatusCollapsed();
  if (activeView.value !== 'map') {
    previousNonMapView.value = activeView.value;
  }
  mapFocusRequest.value = {
    ...(payload?.targetId ? { targetId: payload.targetId } : {}),
    ...(payload?.preferScale ? { preferScale: payload.preferScale } : {}),
    nonce: ++mapFocusNonce,
  };
  openView('map');
};

const openMapFromHeader = () => {
  openMapView({ preferScale: 'local' });
};

const returnFromMapToReading = () => {
  if (isDetachedMode.value) {
    openView('affairs');
    return;
  }
  const target = isReadingView(previousNonMapView.value)
    ? previousNonMapView.value
    : readingViewForMode(readingMode.value);
  openView(target);
};

watch(
  () => affairs.navigation,
  target => {
    if (!target) return;
    if (target.kind === 'person') openView('companions');
    else if (target.kind === 'item') openView('inventory');
    else if (target.kind === 'place') openMapView({ targetId: target.id });
    else openView('affairs');
  },
);
watch(
  isDetachedMode,
  (detached, previous) => {
    if (detached) {
      isImmersive.value = false;
      showRawMessageEditor.value = false;
    }
    activeView.value =
      previous === undefined && !detached && reloadedView
        ? reloadedView
        : detached
          ? 'gallery'
          : readingViewForMode(readingMode.value);
    if (!detached) restoreReadingPreference();
  },
  { immediate: true },
);
const toggleImmersive = () => {
  if (!isImmersive.value && !isReadingView(activeView.value)) {
    activeView.value = readingMode.value === 'scroll' ? 'timeline' : 'story';
  }
  setImmersivePreference(!isImmersive.value);
};
const rememberScroll = () => {
  if (!isReadingView(activeView.value) && modeViewport.value) {
    scrollPositions.set(activeView.value, modeViewport.value.scrollTop);
  }
};
const openCurrentEditor = () => {
  editorTarget.value = null;
  showRawMessageEditor.value = true;
};
const openTimelineEditor = (messageId: number, label: string) => {
  editorTarget.value = { messageId, label };
  showRawMessageEditor.value = true;
};
const closeRawEditor = () => {
  showRawMessageEditor.value = false;
  editorTarget.value = null;
};

watch(activeView, (next, previous) => {
  if (isReadingView(previous)) {
    const position = saveReadingPosition(
      window.frameElement as HTMLIFrameElement | null,
      String(SillyTavern.getCurrentChatId() ?? ''),
    );
    if (position) reloadedReading.value = position;
  }
  if (!isReadingView(previous) && modeViewport.value) {
    scrollPositions.set(previous, modeViewport.value.scrollTop);
  }
  nextTick(() => {
    if (modeViewport.value) {
      modeViewport.value.scrollTop = isReadingView(next) ? 0 : (scrollPositions.get(next) ?? 0);
    }
  });
  if (!isDetachedMode.value && readingMode.value === 'paged' && next === 'story' && next !== previous) {
    pseudoLayerStore.selectHistory('story');
  }
});

watch(readingMode, (next, previous) => {
  if (isDetachedMode.value) return;
  if (next === previous) return;
  if (next === 'scroll') {
    const anchor =
      pseudoLayerStore.view.selectedMessageId >= 0
        ? pseudoLayerStore.view.selectedMessageId
        : pseudoLayerStore.view.latestMessageId;
    timelineAnchorMessageId.value = anchor;
    timelineActiveMessageId.value = anchor;
    if (activeView.value === 'story') activeView.value = 'timeline';
    return;
  }

  if (activeView.value !== 'timeline') return;
  const target =
    timelineActiveMessageId.value >= 0 ? timelineActiveMessageId.value : pseudoLayerStore.view.latestMessageId;
  pseudoLayerStore.selectTimelineEntry(target);
  activeView.value = 'story';
});

watch(
  () => pseudoLayerStore.generationState,
  (next, previous) => {
    if (isDetachedMode.value) return;
    if (previous === 'idle' && next !== 'idle') {
      hasEnteredStreaming.value = true;
      activeView.value = readingViewForMode(readingMode.value);
      restoreReadingPreference();
    }
    if (previous !== 'idle' && next === 'idle' && hasEnteredStreaming.value) {
      hasEnteredStreaming.value = false;
      if (pseudoLayerStore.isStoryHistoryLatest) {
        activeView.value = readingViewForMode(readingMode.value);
        restoreReadingPreference();
      }
    }
  },
);

watch(
  () => pseudoLayerStore.view.selectedMessageId,
  (messageId, previousMessageId) => {
    if (isDetachedMode.value) return;
    if (messageId < 0 || messageId === previousMessageId) return;
    if (readingMode.value === 'scroll') {
      if (isReadingView(activeView.value)) activeView.value = 'timeline';
      return;
    }
    if (isReadingView(activeView.value)) {
      activeView.value = 'story';
      restoreReadingPreference();
    }
  },
  { immediate: true },
);

watch(
  [
    () => pseudoLayerStore.view.hostMessageId,
    () => pseudoLayerStore.view.selectedMessageId,
    () => pseudoLayerStore.view.latestMessageId,
    () => pseudoLayerStore.view.latestStateMessageId,
    () => pseudoLayerStore.view.revision,
    readingMode,
    isDetachedMode,
  ],
  ([hostMessageId, selectedMessageId, latestMessageId, latestStateMessageId, , mode, detached]) => {
    if (detached) {
      store.viewMessage(pseudoLayerStore.messageId);
      return;
    }
    const targetMessageId = mode === 'scroll' ? latestMessageId : selectedMessageId;
    if (hostMessageId !== pseudoLayerStore.messageId || targetMessageId < 0) return;
    const stateMessageId =
      targetMessageId === latestMessageId && Number.isFinite(latestStateMessageId)
        ? Number(latestStateMessageId)
        : targetMessageId;
    if (stateMessageId !== targetMessageId) {
      store.viewMessage(stateMessageId, { preserveGallery: true });
      store.parseCurrentMessageCards(targetMessageId);
      return;
    }
    store.viewMessage(targetMessageId);
  },
  { immediate: true },
);

onMounted(() => {
  pseudoLayerStore.start();
  const parentChat = window.parent.document.querySelector('#chat');
  if (parentChat) parentChatResizeObserver.observe(parentChat);
  window.addEventListener('resize', scheduleViewportUpdate);
  window.addEventListener('message', handleCreatorMessage);
  window.addEventListener('storage', handleCreatorStorage);
  try {
    window.parent.addEventListener('storage', handleCreatorStorage);
  } catch {
    // ignore cross-frame listener errors
  }
  window.parent.addEventListener('resize', handleParentViewportResize);
  window.parent.visualViewport?.addEventListener('resize', handleParentViewportResize);
  scheduleViewportUpdate();
  consumeCustomCreatorWakeupSignal();
});
onBeforeUnmount(() => {
  saveReadingPosition(window.frameElement as HTMLIFrameElement | null, String(SillyTavern.getCurrentChatId() ?? ''));
  parentChatResizeObserver.disconnect();
  movingPanelFit.dispose();
  pseudoLayerStore.dispose();
  store.dispose();
  window.removeEventListener('resize', scheduleViewportUpdate);
  window.removeEventListener('message', handleCreatorMessage);
  window.removeEventListener('storage', handleCreatorStorage);
  try {
    window.parent.removeEventListener('storage', handleCreatorStorage);
  } catch {
    // ignore cross-frame listener errors
  }
  window.parent.removeEventListener('resize', handleParentViewportResize);
  window.parent.visualViewport?.removeEventListener('resize', handleParentViewportResize);
  if (viewportUpdateFrame !== null) window.parent.cancelAnimationFrame(viewportUpdateFrame);
});
</script>

<style lang="scss" scoped>
.cultivation-status {
  box-sizing: border-box;
  width: 100%;
  height: var(--stage-height);
  min-height: 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  position: relative;
  container: bright-stage / inline-size;
  overflow: hidden;
  overflow-x: hidden;
  border: 1px solid color-mix(in srgb, var(--line-strong) 72%, transparent);
  border-radius: var(--radius-lg, 12px);
  color: var(--text-primary);
  isolation: isolate;
  background: var(--stage-canvas);
  box-shadow: 0 20px 60px var(--stage-shadow);
  transition:
    height 0.22s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 13px;
}

.cultivation-status.pseudo-stage-fit {
  height: 100dvh;
}

.cultivation-status.detached-status {
  height: auto;
  max-width: 100%;
  box-shadow: 0 6px 22px var(--stage-shadow);

  @media screen and (min-width: 761px) {
    width: 94%;
  }

  .stage-main {
    flex: none;
    height: var(--status-panel-height);
    max-height: var(--status-panel-height);
  }
}

.stage-backdrop,
.frame-overlay {
  position: absolute;
  inset: 0;
  z-index: 0;
  contain: paint;
  pointer-events: none;
}

.stage-backdrop {
  background:
    var(--theme-art) center / cover no-repeat,
    var(--stage-material);
  transition: background 0.28s ease;
}
.frame-overlay {
  inset: 0;
  background: var(--frame-material);
  opacity: 0.45;
}

.cultivation-status > :where(.stage-header, .stage-main, .stage-navigation, .command-dock) {
  position: relative;
  z-index: 1;
}
.cultivation-status > :deep(.stage-header) {
  z-index: 40;
}
.stage-navigation {
  display: contents;
}
.stage-main {
  min-width: 0;
  min-height: 0;
  flex: 1;
  display: flex;
  overflow-x: hidden;
}
.stage-viewport {
  min-width: 0;
  min-height: 0;
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--stage-veil);
  scrollbar-color: var(--line-strong) transparent;
  scrollbar-width: thin;
  transition: background 0.25s ease;
}
.stage-viewport.reading-mode {
  overflow: hidden;
  background: transparent;
}
.stage-viewport > :deep(.panel) {
  box-sizing: border-box;
  width: 100%;
  max-width: 1180px;
  min-height: 100%;
  margin: 0 auto;
  padding: 24px 28px;
  background: transparent;
}
.stage-viewport > :deep(.panel > section),
.stage-viewport > :deep(.panel > div) {
  border-color: var(--line-subtle);
}
.stage-viewport > :deep(*:not(.story-reader, .panel)) {
  color-scheme: dark;
}
.light-theme .stage-viewport > :deep(*:not(.story-reader, .panel)) {
  color-scheme: light;
}
.stage-viewport > :deep(.gallery-panel) {
  max-width: none !important;
  height: 100%;
}
.stage-viewport > :deep(.map-panel) {
  max-width: 1320px;
  padding: 16px 20px;
}
.detached-creator-panel {
  max-width: 1180px;
  padding: 12px 14px !important;
}
.tribulation-panel {
  max-width: 1180px;
  margin: 0 auto;
  padding: 24px 28px !important;
}
@media screen and (max-width: 760px) {
  .stage-viewport > :deep(.panel),
  .tribulation-panel {
    padding: 14px 12px !important;
  }
}
@container bright-stage (max-width: 360px) {
  .stage-viewport > :deep(.panel),
  .tribulation-panel {
    padding: 10px 8px !important;
  }
}

.stage-viewport :deep(.section-title),
.stage-viewport :deep(.panel-title),
.stage-viewport :deep(.section-header),
.stage-viewport :deep(.panel-header) {
  color: var(--text-accent);
  border-color: var(--line-subtle);
}
.stage-viewport :deep(.section-title i),
.stage-viewport :deep(.panel-title i),
.stage-viewport :deep(.section-header i),
.stage-viewport :deep(.panel-header i) {
  color: var(--gold);
}
.stage-viewport :deep(.empty-hint),
.stage-viewport :deep(.empty-state),
.stage-viewport :deep(.no-data) {
  color: var(--text-secondary);
}
.stage-viewport :deep(.progress-bar),
.stage-viewport :deep(.progress-track) {
  background: var(--progress-bg);
}

.cultivation-status[data-view='cultivation'],
.cultivation-status[data-view='skills'] {
  --view-accent: var(--jade);
}
.cultivation-status[data-view='timeline'] {
  --view-accent: var(--gold);
}
.cultivation-status[data-view='inventory'] {
  --view-accent: var(--gold);
}
.cultivation-status[data-view='companions'],
.cultivation-status[data-view='gallery'] {
  --view-accent: var(--semantic-relation);
}
.cultivation-status[data-view='tribulation'] {
  --view-accent: var(--semantic-danger);
}
.cultivation-status[data-view='affairs'] {
  --view-accent: var(--semantic-info);
}
.cultivation-status[data-view='map'] {
  --view-accent: var(--jade);
}

.cultivation-status:not([data-view='story']):not([data-view='timeline'])
  .stage-viewport::before {
  content: '';
  position: sticky;
  top: 0;
  z-index: 8;
  display: block;
  width: 100%;
  height: 2px;
  margin-bottom: -2px;
  background: linear-gradient(90deg, transparent, var(--view-accent, var(--gold)) 22% 78%, transparent);
  opacity: 0.38;
  pointer-events: none;
}

.cultivation-status[data-theme='lantern'] .frame-overlay {
  opacity: 0.36;
}
.cultivation-status[data-theme='lantern'] :deep(.tab-btn.active) {
  border-color: color-mix(in srgb, var(--gold) 28%, transparent);
  box-shadow:
    inset 0 calc(8px * var(--glow-scale, 1)) calc(20px * var(--glow-scale, 1))
      color-mix(in srgb, var(--gold) calc(11% * var(--glow-scale, 1)), transparent),
    0 0 calc(14px * var(--glow-scale, 1)) color-mix(in srgb, var(--gold) calc(5% * var(--glow-scale, 1)), transparent);
}
.cultivation-status[data-theme='lantern'] :deep(.primary-command:not(.stop)) {
  box-shadow:
    inset 0 0 calc(14px * var(--glow-scale, 1))
      color-mix(in srgb, var(--gold) calc(10% * var(--glow-scale, 1)), transparent),
    0 0 calc(12px * var(--glow-scale, 1)) color-mix(in srgb, var(--gold) calc(6% * var(--glow-scale, 1)), transparent);
}
.cultivation-status[data-theme='duskInk'] .frame-overlay {
  opacity: 0.34;
}
.cultivation-status[data-theme='shanhai'] {
  border-color: color-mix(in srgb, var(--jade) 68%, #132d2d);
  box-shadow:
    0 18px 48px var(--stage-shadow),
    inset 0 0 0 1px color-mix(in srgb, var(--gold) 18%, transparent);
}
.cultivation-status[data-theme='shanhai'] :deep(.story-copy) {
  text-shadow: none;
}
.cultivation-status[data-theme='shanhai'] :deep(textarea::-webkit-scrollbar-button) {
  display: none;
}
.cultivation-status[data-theme='peachPudding'] {
  border-color: rgba(226, 146, 166, 0.56);
  box-shadow:
    0 16px 46px rgba(166, 110, 104, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}
.cultivation-status[data-theme='peachPudding'] :deep(.story-copy) {
  text-shadow: none;
}
.cultivation-status[data-theme='peachPudding'] :deep(.crane-mark) {
  filter: drop-shadow(0 2px 5px rgba(190, 120, 130, 0.24)) saturate(0.86);
}
.cultivation-status[data-theme='peachPudding'] :deep(.stage-header) {
  border-bottom-color: rgba(224, 146, 166, 0.34);
  box-shadow:
    0 4px 16px rgba(166, 110, 104, 0.1),
    inset 0 -1px 0 rgba(255, 255, 255, 0.72);
}
.cultivation-status[data-theme='peachPudding'] :deep(.tab-btn.active),
.cultivation-status[data-theme='peachPudding'] :deep(.reading-mode-switch button.active),
.cultivation-status[data-theme='peachPudding'] :deep(.primary-command:not(.stop)) {
  color: #5a3430;
  border-color: rgba(222, 132, 156, 0.52);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
}
.cultivation-status[data-theme='peachPudding'] :deep(.tab-btn.active i),
.cultivation-status[data-theme='peachPudding'] :deep(.primary-command:not(.stop) i) {
  color: var(--gold);
}
.cultivation-status[data-theme='peachPudding']
  :deep(
    :is(
      .spirit-stone-balance,
      .ledger-card,
      .foundation-item,
      .trib-surface,
      .portrait-persona-card
    )
  ) {
  box-shadow:
    0 8px 22px rgba(176, 114, 118, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}
.cultivation-status[data-theme='starrailGlass'] {
  border-color: rgba(114, 186, 248, 0.38);
  box-shadow:
    0 22px 60px rgba(4, 8, 22, 0.62),
    inset 0 1px 0 rgba(214, 246, 255, 0.16);
}
.cultivation-status[data-theme='starrailGlass'] :deep(.stage-header)::after {
  width: 148px;
  background: linear-gradient(90deg, transparent, var(--jade), #b49bff, var(--gold), transparent);
  opacity: 0.72;
}
.cultivation-status[data-theme='starrailGlass'] :deep(.stage-header),
.cultivation-status[data-theme='starrailGlass'] :deep(.tab-nav),
.cultivation-status[data-theme='starrailGlass'] :deep(.command-dock) {
  box-shadow: inset 0 1px 0 rgba(214, 246, 255, 0.1);
}
.cultivation-status[data-theme='starrailGlass'] :deep(.tab-btn.active) {
  border-color: rgba(92, 225, 230, 0.38);
  color: var(--jade);
  box-shadow: inset 0 1px 0 rgba(214, 246, 255, 0.16);
}
.cultivation-status[data-theme='starrailGlass'] :deep(.tab-btn.active)::after {
  background: linear-gradient(90deg, transparent, var(--jade) 20%, #b49bff 80%, transparent);
}
.cultivation-status[data-theme='starrailGlass']
  :deep(
    :is(
      .spirit-stone-balance,
      .action-card,
      .ledger-card,
      .foundation-item,
      .trib-surface,
      .portrait-persona-card
    )
  ) {
  backdrop-filter: blur(10px);
  box-shadow:
    0 12px 28px rgba(4, 8, 24, 0.38),
    inset 0 1px 0 rgba(214, 246, 255, 0.2),
    inset 0 0 calc(24px * var(--glow-scale, 1)) rgba(92, 225, 230, calc(0.04 * var(--glow-scale, 1)));
}
.cultivation-status[data-theme='velvetOpera'] {
  border-color: rgba(232, 74, 111, 0.4);
  box-shadow:
    0 22px 60px rgba(5, 2, 8, 0.68),
    inset 0 1px 0 rgba(237, 208, 157, 0.16);
}
.cultivation-status[data-theme='velvetOpera'] .frame-overlay {
  opacity: 0.4;
}
.cultivation-status[data-theme='velvetOpera'] :deep(.stage-header)::after {
  width: 152px;
  background: linear-gradient(90deg, transparent, var(--jade), var(--gold), var(--jade), transparent);
  opacity: 0.75;
}
.cultivation-status[data-theme='velvetOpera'] :deep(.tab-btn.active) {
  border-color: rgba(232, 74, 111, 0.44);
  box-shadow:
    inset 0 1px 0 rgba(237, 208, 157, 0.18),
    inset 0 calc(-8px * var(--glow-scale, 1)) calc(18px * var(--glow-scale, 1))
      rgba(232, 74, 111, calc(0.14 * var(--glow-scale, 1)));
}
.cultivation-status[data-theme='velvetOpera'] :deep(.primary-command:not(.stop)) {
  border-color: rgba(237, 208, 157, 0.48);
  box-shadow:
    inset 0 1px 0 rgba(237, 208, 157, 0.2),
    0 calc(4px * var(--glow-scale, 1)) calc(14px * var(--glow-scale, 1))
      rgba(232, 74, 111, calc(0.16 * var(--glow-scale, 1)));
}
.cultivation-status[data-theme='velvetOpera']
  :deep(
    :is(
      .spirit-stone-balance,
      .ledger-card,
      .foundation-item,
      .trib-surface,
      .portrait-persona-card
    )
  ) {
  box-shadow:
    0 12px 30px rgba(5, 2, 8, 0.42),
    inset 0 1px 0 rgba(237, 208, 157, 0.15);
}
.light-theme :deep(.portrait-backdrop-echo) {
  filter: blur(12px) saturate(0.92) brightness(0.98);
  opacity: 0.36;
}

.cultivation-status.immersive :deep(.stage-header) {
  border-bottom-color: var(--line-subtle);
}
.cultivation-status.reduce-motion,
.cultivation-status.reduce-motion :deep(*) {
  scroll-behavior: auto !important;
  animation: none !important;
  transition-duration: 0.01ms !important;
}

.cultivation-status.mobile-layout {
  transition: none;
}

.cultivation-status :deep(.story-copy .dhl-story-dialogue),
.cultivation-status :deep(.story-prose .dhl-story-dialogue) {
  color: var(--story-dialogue-color);
  font-family: inherit;
  font-weight: 600;
  letter-spacing: 0.015em;
}

.cultivation-status :deep(:is(.story-copy, .story-prose) .dhl-story-notice) {
  box-sizing: border-box;
  display: block;
  margin: 1.35em 0;
  padding: 0.8em 1em;
  border-block: 1px solid var(--line-subtle);
  border-inline-start: 2px solid color-mix(in srgb, var(--gold) 60%, var(--line-subtle));
  border-radius: 0 var(--radius-sm, 6px) var(--radius-sm, 6px) 0;
  background: linear-gradient(105deg, color-mix(in srgb, var(--gold) 8%, var(--choice-surface)), var(--choice-surface));
  color: var(--text-primary);
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  text-align: start;
  text-indent: 0;
  text-shadow: none;
  overflow-wrap: anywhere;
}

.cultivation-status :deep(.dhl-story-notice__heading) {
  display: flex;
  align-items: center;
  gap: 0.55em;
  margin-bottom: 0.3em;
  color: var(--gold);
  font-family: inherit;
  font-size: 0.86em;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.1em;
}

.cultivation-status :deep(.dhl-story-notice__mark) {
  flex: 0 0 auto;
  font-size: 0.95em;
  line-height: 1;
}

.cultivation-status :deep(.dhl-story-notice__body) {
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  letter-spacing: inherit;
}

:deep(button:focus-visible),
:deep(input:focus-visible),
:deep(textarea:focus-visible),
:deep(summary:focus-visible) {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px var(--focus-ring);
}

@media screen and (max-width: 760px) {
  .cultivation-status {
    border-radius: var(--radius-sm, 6px);
    font-size: 13px;
    box-shadow: 0 10px 30px var(--stage-shadow);
  }
}
</style>
