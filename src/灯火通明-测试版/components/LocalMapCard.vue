<template>
  <section class="local-map-card" data-affairs-section="location" tabindex="-1" aria-label="当前落点与局部风物堪舆">
    <header class="card-header">
      <div class="location-summary">
        <div class="summary-kicker">
          <span>当前落点</span>
          <b>·</b>
          <span class="domain-tag">{{ scene.currentDomain }}</span>
          <span class="danger-chip" :style="{ '--danger-color': dangerColor }">险 {{ currentDanger }}</span>
        </div>
        <h2 class="location-title">{{ scene.currentRegion }}</h2>
      </div>

      <div class="header-actions">
        <div class="view-toggle" role="group" aria-label="落点展示切换">
          <button
            type="button"
            :class="{ active: viewMode === 'diorama' }"
            @click="viewMode = 'diorama'"
          >
            <i class="fa-solid fa-mountain-sun"></i>风物卷
          </button>
          <button
            type="button"
            :class="{ active: viewMode === 'brief' }"
            @click="viewMode = 'brief'"
          >
            <i class="fa-solid fa-list-ul"></i>简表
          </button>
        </div>

        <button
          type="button"
          class="atlas-launch-btn"
          title="展开全幅山海堪舆卷（四重乾坤总图与局域详览）"
          @click="emitOpenMap({ preferScale: 'world' })"
        >
          <i class="fa-solid fa-map"></i>展卷山海
        </button>
      </div>
    </header>

    <div v-if="viewMode === 'diorama'" class="diorama-stage">
      <LocalDioramaCanvas
        :scene="scene"
        :intelligence-map="intelligenceMap"
        :selected-node-id="selectedNodeId"
        mode="compact"
        @select-node="handleSelectNode"
        @quick-travel="handleQuickTravel"
        @open-macro-exit="handleMacroExit"
      />
    </div>

    <p class="env-quote">
      <i class="fa-solid fa-quote-left"></i>
      <span>{{ data.本尊.行踪.环境描述 || '此地情形，还待细看。' }}</span>
      <i class="fa-solid fa-quote-right"></i>
    </p>

    <MapInspector
      v-if="selectedNode && selectedNode.id !== scene.currentRegion"
      compact
      :local-node="selectedNode"
      :intelligence="selectedIntel"
      :decision="selectedDecision"
      :disabled="affairs.interactionDisabled"
      @perform-action="handlePerformAction"
      @open-journey-preset="handleJourneyPreset"
      @open-world="emitOpenMap({ targetId: selectedNode.id, preferScale: 'local' })"
    />

    <div class="routes-bar">
      <span class="routes-label">
        <i class="fa-solid fa-compass"></i>{{ isMortal ? '可达去处' : '灵脉通路' }}
      </span>
      <div class="routes-chips">
        <button
          v-for="connection in directConnections"
          :key="connection"
          type="button"
          class="route-chip"
          :class="{
            active: selectedNodeId === connection,
            hostile: Boolean(intelligenceMap[connection]?.hostileAlert),
          }"
          :disabled="affairs.interactionDisabled"
          :title="
            submitMode === 'direct'
              ? `直接动身前往「${connection}」`
              : `将前往「${connection}」的行动填入行动栏`
          "
          @click="travelToConnection(connection)"
        >
          <i class="fa-solid fa-location-dot"></i>
          <span>{{ connection }}</span>
        </button>
        <span v-if="!directConnections.length" class="empty-routes">去路尚待探明</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useActionPreferences } from '../action-preferences';
import { synthesizeLocalDiorama } from '../map/local-diorama';
import {
  buildLocalIntelligenceMap,
  buildTravelDecision,
  type MapJourneyPresetPayload,
} from '../map/map-intelligence';
import { normalizeRegionName } from '../region-utils';
import { getDangerColor } from '../schema';
import { useDataStore, usePseudoLayerStore } from '../store';
import { useAffairsStore } from '../stores/affairs-store';
import { useJourneyStore } from '../stores/journey-store';
import LocalDioramaCanvas from './LocalDioramaCanvas.vue';
import MapInspector from './MapInspector.vue';

export interface OpenMapPayload {
  targetId?: string;
  preferScale?: 'local' | 'world';
}

const emit = defineEmits<{
  (event: 'open-map', payload?: OpenMapPayload): void;
}>();

const data = useDataStore();
const pseudo = usePseudoLayerStore();
const affairs = useAffairsStore();
const journeys = useJourneyStore();
const { submitMode } = useActionPreferences();

const viewMode = ref<'diorama' | 'brief'>('diorama');
const isMortal = computed(() => data.本尊.等级 <= 0);
const currentDanger = computed(() => data.本尊.行踪.危险度 ?? 10);
const dangerColor = computed(() => getDangerColor(currentDanger.value));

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

const scene = computed(() => synthesizeLocalDiorama(mapStateSnapshot.value));
const intelligenceMap = computed(() =>
  buildLocalIntelligenceMap(scene.value, mapStateSnapshot.value, affairs.trackedTaskId),
);

const selectedNodeId = ref(scene.value.currentRegion);
watch(
  () => scene.value.currentRegion,
  region => {
    selectedNodeId.value = region;
  },
);

const selectedNode = computed(
  () => scene.value.nodes.find(node => node.id === selectedNodeId.value) ?? null,
);
const selectedIntel = computed(() =>
  selectedNode.value ? intelligenceMap.value[selectedNode.value.id] ?? null : null,
);
const selectedDecision = computed(() =>
  selectedNode.value
    ? buildTravelDecision(
        {
          kind: 'local',
          node: selectedNode.value,
          intelligence: selectedIntel.value ?? undefined,
        },
        mapStateSnapshot.value,
      )
    : null,
);

const directConnections = computed(() =>
  data.本尊.行踪.可用通道?.length
    ? data.本尊.行踪.可用通道
    : (data.世界地图[normalizeRegionName(data.本尊.行踪.当前区域)]?.connections ?? []),
);

const emitOpenMap = (payload?: OpenMapPayload) => {
  emit('open-map', payload);
};

const handleSelectNode = (nodeId: string) => {
  selectedNodeId.value = nodeId;
};

const travelToConnection = (destination: string) => {
  const target = destination.trim();
  if (!target || affairs.interactionDisabled) return;
  const current = data.本尊.行踪.当前区域.trim();
  const prompt = isMortal.value
    ? current && current !== target
      ? `离开${current}，动身前往${target}。`
      : `整理行装，动身前往${target}。`
    : current && current !== target
      ? `离开${current}，沿灵脉通路动身前往${target}。`
      : `整理行装，沿灵脉通路动身前往${target}。`;
  pseudo.performAction(`前往·${target}`, prompt, submitMode.value === 'direct');
};

const handleQuickTravel = (nodeId: string) => {
  selectedNodeId.value = nodeId;
  const node = scene.value.nodes.find(item => item.id === nodeId);
  if (!node || node.hop !== 1) return;
  travelToConnection(node.name);
};

const handleMacroExit = (payload: { domain: string; viaNode: string }) => {
  emitOpenMap({ targetId: payload.domain, preferScale: 'world' });
};

const handlePerformAction = (payload: { title: string; prompt: string }) => {
  if (affairs.interactionDisabled) return;
  pseudo.performAction(payload.title, payload.prompt, submitMode.value === 'direct');
};

const handleJourneyPreset = (preset: MapJourneyPresetPayload) => {
  journeys.openPortalPreset(preset);
  affairs.navigate('journey', '');
};
</script>

<style scoped lang="scss">
.local-map-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0 0 22px;
  padding: 14px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md, 10px);
  background:
    linear-gradient(125deg, color-mix(in srgb, var(--jade) 6%, transparent), transparent 55%),
    var(--choice-surface, var(--surface-inset));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper-highlight) 46%, transparent);

  &:focus {
    outline: 2px solid var(--gold);
    outline-offset: 3px;
  }
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.location-summary {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.summary-kicker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 11px;

  b {
    opacity: 0.6;
  }
}

.domain-tag {
  color: var(--gold);
  font-weight: 500;
}

.danger-chip {
  padding: 1px 7px;
  border: 1px solid color-mix(in srgb, var(--danger-color) 46%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--danger-color) 10%, transparent);
  color: var(--danger-color);
  font-size: 10px;
  font-weight: 600;
}

.location-title {
  margin: 0;
  color: var(--text-accent);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 20px;
  line-height: 1.3;
  letter-spacing: 0.04em;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.view-toggle {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);

  button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border: 0;
    border-radius: var(--radius-pill, 999px);
    background: transparent;
    color: var(--text-secondary);
    font-size: 11px;
    cursor: pointer;

    &.active {
      background: var(--button-active);
      color: var(--gold);
      font-weight: 600;
    }
  }
}

.atlas-launch-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border: 1px solid color-mix(in srgb, var(--jade) 52%, transparent);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--jade) 14%, var(--button-bg, transparent));
  color: var(--jade);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;

  &:hover {
    border-color: var(--jade);
    background: color-mix(in srgb, var(--jade) 22%, var(--button-bg, transparent));
  }
}

.diorama-stage {
  width: 100%;
  max-width: 680px;
  margin-inline: auto;
  aspect-ratio: 4 / 3;
  min-height: 210px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  overflow: hidden;
  position: relative;
}

.env-quote {
  margin: 0;
  padding: 10px 14px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--surface-inset) 72%, transparent);
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.7;
  text-align: center;

  i {
    margin: 0 8px;
    color: var(--gold);
    opacity: 0.45;
    font-size: 11px;
  }
}

.routes-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}

.routes-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;

  i {
    color: var(--gold);
  }
}

.routes-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  flex: 1 1 200px;
  min-width: 0;
}

.route-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease;

  i {
    color: var(--gold);
    font-size: 10px;
  }

  &:hover:not(:disabled),
  &.active {
    border-color: var(--gold);
    color: var(--text-accent);
  }

  &.hostile {
    border-color: color-mix(in srgb, var(--semantic-danger) 50%, var(--line-subtle));
    i {
      color: var(--semantic-danger);
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
}

.empty-routes {
  color: var(--text-secondary);
  font-size: 12px;
}

@media (max-width: 640px) {
  .local-map-card {
    padding: 12px;
  }

  .diorama-stage {
    max-width: 100%;
    aspect-ratio: 4 / 3;
    min-height: 204px;
  }

  .location-title {
    font-size: 18px;
  }
}

@container bright-stage (max-width: 640px) {
  .diorama-stage {
    max-width: 100%;
    aspect-ratio: 4 / 3;
    min-height: 200px;
  }
}
</style>
