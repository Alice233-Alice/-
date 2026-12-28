<template>
  <section class="panel map-panel" aria-label="山海堪舆卷">
    <header class="map-toolbar">
      <div class="scale-switch" role="tablist" aria-label="堪舆尺度切换">
        <button
          type="button"
          role="tab"
          :aria-selected="scale === 'local'"
          :class="{ active: scale === 'local' }"
          @click="scale = 'local'"
        >
          <i class="fa-solid fa-mountain-sun"></i>局部风物
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="scale === 'world'"
          :class="{ active: scale === 'world' }"
          @click="switchToWorld()"
        >
          <i class="fa-solid fa-earth-asia"></i>四重山海
        </button>
      </div>

      <div class="toolbar-status">
        <span class="status-pill">
          <i class="fa-solid fa-location-dot"></i>
          {{ localScene.currentDomain }} · {{ localScene.currentRegion }}
        </span>
      </div>

      <div class="scroll-style-bar" role="group" aria-label="古卷设色与灯火控制">
        <div class="preset-switch" role="radiogroup" aria-label="古卷设色切换">
          <button
            v-for="opt in SCROLL_PRESET_OPTIONS"
            :key="opt.id"
            type="button"
            role="radio"
            class="preset-btn"
            :aria-checked="scrollPreset === opt.id"
            :class="{ active: scrollPreset === opt.id }"
            :title="opt.hint"
            @click="scrollPreset = opt.id"
          >
            {{ opt.label }}
          </button>
        </div>
        <button
          type="button"
          class="light-toggle-btn"
          :class="{ active: showLights }"
          :aria-pressed="showLights"
          title="显隐宫阙坊市与火山灯火点睛微光"
          @click="showLights = !showLights"
        >
          <i class="fa-solid fa-fire-flame-curved"></i>
          <span>灯火点睛</span>
        </button>
      </div>

      <div class="toolbar-actions">
        <button type="button" class="tool-btn" title="回中定位此刻所在" @click="locateCurrent()">
          <i class="fa-solid fa-crosshairs"></i><span>定位当前</span>
        </button>
        <button type="button" class="tool-btn" @click="$emit('back-affairs')">
          <i class="fa-solid fa-compass"></i><span>返回行事</span>
        </button>
        <button v-if="!detached" type="button" class="tool-btn is-reading" @click="$emit('back-reading')">
          <i :class="readingMode === 'scroll' ? 'fa-solid fa-scroll' : 'fa-solid fa-book-open'"></i>
          <span>{{ readingMode === 'scroll' ? '返回历程' : '返回正文' }}</span>
        </button>
      </div>
    </header>

    <div class="map-workspace">
      <div class="canvas-pane">
        <div class="canvas-frame">
          <LocalDioramaCanvas
            v-if="scale === 'local'"
            ref="localCanvasRef"
            :scene="localScene"
            :intelligence-map="localIntelMap"
            :selected-node-id="selectedLocalNodeId"
            :scroll-preset="scrollPreset"
            :show-lights="showLights"
            mode="expanded"
            @select-node="selectedLocalNodeId = $event"
            @quick-travel="handleLocalQuickTravel"
            @open-macro-exit="handleMacroExit"
          />
          <WorldAtlasCanvas
            v-else
            ref="worldCanvasRef"
            :plane="activePlane"
            :current-plane="currentPlane"
            :current-poi-id="currentWorldPoiId"
            :pois="activePlanePois"
            :intelligence-map="worldIntel.byPoiId"
            :selected-poi-id="selectedWorldPoiId"
            :scroll-preset="scrollPreset"
            :show-lights="showLights"
            :show-water-cycle="showWaterCycle"
            :show-transit-arrays="showTransitArrays"
            :show-faction-territories="showFactionTerritories"
            @update:plane="handlePlaneChange"
            @update:show-water-cycle="showWaterCycle = $event"
            @update:show-transit-arrays="showTransitArrays = $event"
            @update:show-faction-territories="showFactionTerritories = $event"
            @update:show-lights="showLights = $event"
            @select-poi="selectedWorldPoiId = $event"
            @drill-local="scale = 'local'"
          />
        </div>
      </div>

      <div class="inspector-pane">
        <MapInspector
          :local-node="scale === 'local' ? selectedLocalNode : null"
          :world-poi="scale === 'world' ? selectedWorldPoi : null"
          :intelligence="activeInspectorIntel"
          :decision="activeDecision"
          :disabled="affairs.interactionDisabled"
          @perform-action="handlePerformAction"
          @open-journey-preset="handleJourneyPreset"
          @open-task="handleOpenTask"
          @open-event="handleOpenEvent"
          @open-companion="handleOpenCompanion"
          @switch-plane="handlePlaneChange"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import {
  MACRO_DOMAIN_NAMES,
  isSpecificMapDomain,
  resolveCosmosPlane,
  type CosmosPlane,
} from '../../灯火阑珊/map-system';
import { useActionPreferences } from '../action-preferences';
import type { ScrollStylePreset } from '../map/cartography-brushes';
import { synthesizeLocalDiorama } from '../map/local-diorama';
import {
  buildLocalIntelligenceMap,
  buildTravelDecision,
  buildWorldIntelligenceMap,
  type MapJourneyPresetPayload,
} from '../map/map-intelligence';
import {
  findWorldPoiByName,
  mergeDynamicWorldLocations,
  type WorldPoi,
} from '../map/world-geography';
import { useDataStore, usePseudoLayerStore } from '../store';
import { useAffairsStore } from '../stores/affairs-store';
import { useJourneyStore } from '../stores/journey-store';
import type { ReadingMode } from '../stores/theme-store';
import LocalDioramaCanvas from './LocalDioramaCanvas.vue';
import MapInspector from './MapInspector.vue';
import WorldAtlasCanvas from './WorldAtlasCanvas.vue';

export interface MapFocusRequest {
  targetId?: string;
  preferScale?: 'local' | 'world';
  nonce: number;
}

const props = withDefaults(
  defineProps<{
    focusRequest?: MapFocusRequest | null;
    detached?: boolean;
    readingMode?: ReadingMode;
  }>(),
  {
    focusRequest: null,
    detached: false,
    readingMode: 'paged',
  },
);

const emit = defineEmits<{
  (event: 'back-affairs'): void;
  (event: 'back-reading'): void;
  (event: 'open-journey-section'): void;
}>();

const data = useDataStore();
const pseudo = usePseudoLayerStore();
const affairs = useAffairsStore();
const journeys = useJourneyStore();
const { submitMode } = useActionPreferences();

const localCanvasRef = ref<InstanceType<typeof LocalDioramaCanvas> | null>(null);
const worldCanvasRef = ref<InstanceType<typeof WorldAtlasCanvas> | null>(null);

const SCROLL_PRESET_OPTIONS: ReadonlyArray<{ id: ScrollStylePreset; label: string; hint: string }> = [
  { id: 'auto', label: '跟随主题', hint: '自动适配当前酒馆界面主题设色' },
  { id: 'silk', label: '古卷熟绢', hint: '宣纸熟绢淡彩墨线皇舆风格' },
  { id: 'lacquer', label: '玄漆泥金', hint: '黑漆描金沉郁典雅夜卷风格' },
  { id: 'qinglv', label: '千里青绿', hint: '石青石绿矿物山水青绿长卷风格' },
];

const scale = ref<'local' | 'world'>('local');
const scrollPreset = ref<ScrollStylePreset>('auto');
const showLights = ref(true);
const showWaterCycle = ref(true);
const showTransitArrays = ref(true);
const showFactionTerritories = ref(false);

const mapStateSnapshot = computed(() => ({
  本尊: data.本尊,
  世界地图: data.世界地图,
  地点库: data.地点库,
  世界时钟: data.世界时钟,
  任务列表: data.任务列表,
  世界图志: data.世界图志,
  红颜: data.红颜,
  红颜角色库: data.红颜角色库,
  宗门势力库: data.宗门势力库,
  声望系统: data.声望系统,
  当前处境: data.当前处境,
  $地图锚点: data.$地图锚点,
}));

const localScene = computed(() => synthesizeLocalDiorama(mapStateSnapshot.value));
const localIntelMap = computed(() =>
  buildLocalIntelligenceMap(localScene.value, mapStateSnapshot.value, affairs.trackedTaskId),
);

const currentPlane = computed<CosmosPlane>(() =>
  resolveCosmosPlane({
    region: localScene.value.currentRegion,
    domain: localScene.value.currentDomain,
    layer: data.本尊.行踪.所属层级,
    desc: data.本尊.行踪.环境描述,
  }),
);

const activePlane = ref<CosmosPlane>(currentPlane.value);
const activePlanePois = computed<WorldPoi[]>(() =>
  mergeDynamicWorldLocations(activePlane.value, mapStateSnapshot.value),
);

const currentPlanePois = computed<WorldPoi[]>(() =>
  mergeDynamicWorldLocations(currentPlane.value, mapStateSnapshot.value),
);

const currentWorldPoiId = computed(() => {
  const byRegion = findWorldPoiByName(localScene.value.currentRegion, currentPlane.value, currentPlanePois.value);
  if (byRegion) return byRegion.id;
  const byDomain = findWorldPoiByName(localScene.value.currentDomain, currentPlane.value, currentPlanePois.value);
  if (byDomain) return byDomain.id;
  const byDomainPoi = currentPlanePois.value.find(poi => poi.domain === localScene.value.currentDomain);
  return byDomainPoi?.id ?? currentPlanePois.value[0]?.id ?? '';
});

const worldIntel = computed(() =>
  buildWorldIntelligenceMap(activePlanePois.value, mapStateSnapshot.value, affairs.trackedTaskId),
);

const selectedLocalNodeId = ref(localScene.value.currentRegion);
const selectedWorldPoiId = ref(currentWorldPoiId.value);

watch(
  () => localScene.value.currentRegion,
  region => {
    if (!localScene.value.nodes.some(n => n.id === selectedLocalNodeId.value)) {
      selectedLocalNodeId.value = region;
    }
  },
);

watch(
  activePlanePois,
  pois => {
    if (!pois.some(p => p.id === selectedWorldPoiId.value)) {
      selectedWorldPoiId.value =
        (activePlane.value === currentPlane.value && currentWorldPoiId.value) || pois[0]?.id || '';
    }
  },
  { immediate: true },
);

const selectedLocalNode = computed(
  () => localScene.value.nodes.find(n => n.id === selectedLocalNodeId.value) ?? localScene.value.nodes[0] ?? null,
);
const selectedWorldPoi = computed(
  () => activePlanePois.value.find(p => p.id === selectedWorldPoiId.value) ?? activePlanePois.value[0] ?? null,
);

const activeInspectorIntel = computed(() => {
  if (scale.value === 'local') {
    return selectedLocalNode.value ? localIntelMap.value[selectedLocalNode.value.id] ?? null : null;
  }
  return selectedWorldPoi.value ? worldIntel.value.byPoiId[selectedWorldPoi.value.id] ?? null : null;
});

const activeDecision = computed(() => {
  if (scale.value === 'local' && selectedLocalNode.value) {
    return buildTravelDecision(
      {
        kind: 'local',
        node: selectedLocalNode.value,
        intelligence: activeInspectorIntel.value ?? undefined,
      },
      mapStateSnapshot.value,
    );
  }
  if (scale.value === 'world' && selectedWorldPoi.value) {
    return buildTravelDecision(
      {
        kind: 'world',
        poi: selectedWorldPoi.value,
        intelligence: activeInspectorIntel.value ?? undefined,
      },
      mapStateSnapshot.value,
    );
  }
  return null;
});

const findPoiAcrossAllPlanes = (query: string): WorldPoi | undefined => {
  const planes: CosmosPlane[] = [currentPlane.value, 'surface', 'sky', 'subterranean', 'underworld'];
  const visited = new Set<CosmosPlane>();
  for (const plane of planes) {
    if (visited.has(plane)) continue;
    visited.add(plane);
    const merged = mergeDynamicWorldLocations(plane, mapStateSnapshot.value);
    const exact = findWorldPoiByName(query, plane, merged);
    if (exact) return exact;
    const byDomain = merged.find(poi => poi.domain === query);
    if (byDomain) return byDomain;
  }
  return undefined;
};

const switchToWorld = async (targetPoiId?: string, plane?: CosmosPlane, minZoom?: number) => {
  if (plane) activePlane.value = plane;
  scale.value = 'world';
  if (targetPoiId) {
    selectedWorldPoiId.value = targetPoiId;
  }
  await nextTick();
  if (targetPoiId) {
    worldCanvasRef.value?.flyToPoi(targetPoiId, minZoom ?? 2.2);
  }
};

const handlePlaneChange = async (plane: CosmosPlane) => {
  activePlane.value = plane;
  await nextTick();
  const nextPois = activePlanePois.value;
  selectedWorldPoiId.value =
    (plane === currentPlane.value && currentWorldPoiId.value) || nextPois[0]?.id || '';
  worldCanvasRef.value?.resetOverview();
};

const locateCurrent = async () => {
  if (scale.value === 'local') {
    selectedLocalNodeId.value = localScene.value.currentRegion;
    await nextTick();
    localCanvasRef.value?.resetCamera();
    localCanvasRef.value?.focusNode(localScene.value.currentRegion);
    return;
  }
  activePlane.value = currentPlane.value;
  selectedWorldPoiId.value = currentWorldPoiId.value;
  await nextTick();
  worldCanvasRef.value?.flyToCurrent();
};

const applyFocusRequest = async (req: MapFocusRequest | null | undefined) => {
  if (!req) return;
  const targetId = String(req.targetId ?? '').trim();

  if (!targetId) {
    if (req.preferScale === 'world') {
      activePlane.value = currentPlane.value;
      scale.value = 'world';
      selectedWorldPoiId.value = currentWorldPoiId.value;
      await nextTick();
      worldCanvasRef.value?.resetOverview();
    } else {
      scale.value = 'local';
      selectedLocalNodeId.value = localScene.value.currentRegion;
      await nextTick();
      localCanvasRef.value?.resetCamera();
    }
    return;
  }

  // 若显式要求 world，或目标是宏观大域，或在局部拓扑中找不到但存在于四重山海 POI 中 -> 切四重山海并飞行聚焦
  const localMatch = localScene.value.nodes.find(
    n => n.id === targetId || n.shortName === targetId || n.name === targetId,
  );
  const isMacroTarget = MACRO_DOMAIN_NAMES.has(targetId) || isSpecificMapDomain(targetId);

  if (req.preferScale !== 'world' && localMatch && !isMacroTarget) {
    scale.value = 'local';
    selectedLocalNodeId.value = localMatch.id;
    await nextTick();
    localCanvasRef.value?.focusNode(localMatch.id);
    return;
  }

  const worldPoi = findPoiAcrossAllPlanes(targetId);
  if (worldPoi) {
    const targetZoom = worldPoi.lod === 3 ? 3.2 : worldPoi.lod === 2 ? 2.2 : 1.5;
    await switchToWorld(worldPoi.id, worldPoi.plane, targetZoom);
    return;
  }

  if (localMatch) {
    scale.value = 'local';
    selectedLocalNodeId.value = localMatch.id;
    await nextTick();
    localCanvasRef.value?.focusNode(localMatch.id);
    return;
  }

  const fallbackPlane = resolveCosmosPlane(targetId);
  await switchToWorld(undefined, fallbackPlane);
};

watch(
  () => props.focusRequest,
  req => {
    void applyFocusRequest(req);
  },
  { immediate: true },
);

const handleLocalQuickTravel = (nodeId: string) => {
  selectedLocalNodeId.value = nodeId;
  const node = localScene.value.nodes.find(item => item.id === nodeId);
  if (!node || node.hop !== 1 || affairs.interactionDisabled) return;
  const current = localScene.value.currentRegion;
  const prompt = `离开${current}，沿通路动身前往${node.name}。`;
  pseudo.performAction(`前往·${node.name}`, prompt, submitMode.value === 'direct');
};

const handleMacroExit = (payload: { domain: string; viaNode: string }) => {
  const poi = findPoiAcrossAllPlanes(payload.domain);
  if (poi) {
    void switchToWorld(poi.id, poi.plane, 1.6);
  } else {
    void switchToWorld(undefined, resolveCosmosPlane(payload.domain));
  }
};

const handlePerformAction = (payload: { title: string; prompt: string }) => {
  if (affairs.interactionDisabled) return;
  pseudo.performAction(payload.title, payload.prompt, submitMode.value === 'direct');
};

const handleJourneyPreset = (preset: MapJourneyPresetPayload) => {
  journeys.openPortalPreset(preset);
  affairs.navigate('journey', '');
  emit('open-journey-section');
};

const handleOpenTask = (taskId: string) => {
  affairs.navigate('task', taskId);
};

const handleOpenEvent = (eventId: string) => {
  affairs.navigate('event', eventId);
};

const handleOpenCompanion = (name: string) => {
  affairs.navigate('person', name);
};
</script>

<style scoped lang="scss">
.map-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--text-primary);
}

.map-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line-subtle);
}

.map-toolbar .scale-switch {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 13px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill, 999px);
    background: transparent;
    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.16s ease;

    &:hover:not(.active) {
      color: var(--text-primary);
    }

    &.active {
      background: var(--button-active);
      color: var(--text-primary);
      border: 1px solid color-mix(in srgb, var(--gold) 55%, var(--line-strong));
      font-weight: 700;
      box-shadow: 0 1px 6px color-mix(in srgb, var(--stage-shadow) 20%, transparent);

      i {
        color: var(--gold);
      }
    }
  }
}

.toolbar-status {
  display: flex;
  align-items: center;
  min-width: 0;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 60%, transparent);
  color: var(--text-accent);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  i {
    color: var(--jade);
    font-size: 11px;
  }
}

.scroll-style-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.preset-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.preset-btn {
  padding: 3px 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;

  &:hover:not(.active) {
    color: var(--text-primary);
  }

  &.active {
    background: var(--button-active);
    border-color: color-mix(in srgb, var(--gold) 50%, var(--line-strong));
    color: var(--text-accent);
    font-weight: 700;
  }
}

.light-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--button-bg, transparent);
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;

  i {
    font-size: 10px;
  }

  &:hover {
    border-color: var(--gold);
    color: var(--text-accent);
  }

  &.active {
    border-color: color-mix(in srgb, var(--gold) 56%, var(--line-subtle));
    background: color-mix(in srgb, var(--gold) 14%, var(--button-bg, transparent));
    color: var(--gold);
    font-weight: 600;
  }
}

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--button-bg, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease;

  &:hover {
    border-color: var(--gold);
    color: var(--text-accent);
  }

  &.is-reading {
    border-color: color-mix(in srgb, var(--gold) 40%, var(--line-subtle));
    color: var(--gold);
  }
}

.map-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 14px;
  align-items: start;
  min-width: 0;
}

.canvas-pane,
.inspector-pane {
  min-width: 0;
}

.canvas-frame {
  width: 100%;
  max-width: 780px;
  margin-inline: auto;
  aspect-ratio: 4 / 3;
  min-height: 260px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-md, 10px);
  overflow: hidden;
  position: relative;
  background: var(--surface-inset);
}

@media (max-width: 860px) {
  .map-workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}

@container bright-stage (max-width: 760px) {
  .map-workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .canvas-frame {
    aspect-ratio: 4 / 3;
    min-height: 220px;
  }
}
</style>
