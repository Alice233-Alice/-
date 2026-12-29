<template>
  <div
    v-if="visible"
    class="atlas-picker-backdrop"
    role="presentation"
    @click.self="emit('close')"
  >
    <section
      class="atlas-picker-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="展卷皇舆选点"
    >
      <!-- 顶部古籍卷眉栏 -->
      <header class="picker-header">
        <div class="picker-title-group">
          <span class="picker-seal">舆</span>
          <div class="picker-title-copy">
            <h2>展卷皇舆选点</h2>
            <p>{{ activePlaneTitle }} · 点选四界八角宋版书签，择定入世落脚之所</p>
          </div>
        </div>

        <div class="picker-header-controls">
          <div class="scroll-preset-strip" role="radiogroup" aria-label="古卷设色">
            <button
              v-for="opt in SCROLL_PRESET_OPTIONS"
              :key="opt.id"
              type="button"
              role="radio"
              class="preset-chip"
              :aria-checked="scrollPreset === opt.id"
              :class="{ active: scrollPreset === opt.id }"
              @click="scrollPreset = opt.id"
            >
              {{ opt.label }}
            </button>
          </div>

          <button
            type="button"
            class="picker-close-btn"
            title="收卷返回"
            aria-label="收卷返回"
            @click="emit('close')"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </header>

      <!-- 主体双栏：左皇舆画卷，右古籍选点签卡 -->
      <div class="picker-body">
        <div class="picker-canvas-column">
          <div class="picker-canvas-frame">
            <WorldAtlasCanvas
              ref="worldCanvasRef"
              :plane="activePlane"
              :current-plane="initialPlane || activePlane"
              :current-poi-id="initialPoiId || ''"
              :pois="activePlanePois"
              :intelligence-map="pickerIntelMap"
              :selected-poi-id="selectedPoiId"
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
              @select-poi="handleSelectPoi"
              @drill-local="confirmPick"
            />
          </div>

          <div class="canvas-footnote">
            <span><i class="fa-solid fa-hand"></i> 拖拽漫游四海，滚轮缩放展开宗门关津</span>
            <span v-if="selectedPoi">
              当前指点：<strong>{{ selectedPoi.name }}</strong>（{{ selectedPoi.domain }}）
            </span>
          </div>
        </div>

        <aside class="picker-inspector-column">
          <!-- 地标速查栏 -->
          <div class="poi-finder-box">
            <div class="finder-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input
                v-model.trim="searchQuery"
                type="text"
                placeholder="速查本界地标、洲域或宗门……"
                aria-label="速查本界地标"
              />
              <button
                v-if="searchQuery"
                type="button"
                class="finder-clear"
                aria-label="清空搜索"
                @click="searchQuery = ''"
              >
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div class="domain-chip-row">
              <button
                type="button"
                class="domain-chip"
                :class="{ active: domainFilter === 'ALL' }"
                @click="domainFilter = 'ALL'"
              >
                全界（{{ activePlanePois.length }}）
              </button>
              <button
                v-for="domain in availableDomains"
                :key="domain"
                type="button"
                class="domain-chip"
                :class="{ active: domainFilter === domain }"
                @click="domainFilter = domain"
              >
                {{ domain }}
              </button>
            </div>

            <div v-if="showPoiQuickList" class="poi-quick-list">
              <button
                v-for="poi in filteredPois"
                :key="poi.id"
                type="button"
                class="poi-quick-item"
                :class="{ active: poi.id === selectedPoiId, 'has-spec': Boolean(findBirthplaceByPoiId(poi.id, activePlane)) }"
                @click="focusPoiFromList(poi)"
              >
                <span class="quick-seal" :class="`tone-${poi.tone}`">{{ poi.seal }}</span>
                <span class="quick-name">{{ poi.shortName }}</span>
                <span class="quick-meta">{{ poi.rankLabel }}</span>
              </button>
              <div v-if="filteredPois.length === 0" class="poi-empty-tip">本界暂无匹配地标</div>
            </div>
            <button
              v-else
              type="button"
              class="expand-list-btn"
              @click="listExpanded = true"
            >
              <i class="fa-solid fa-list-ul"></i>
              <span>展开本界名录（{{ filteredPois.length }} 处地标）</span>
            </button>
            <button
              v-if="listExpanded && !searchQuery && domainFilter === 'ALL'"
              type="button"
              class="expand-list-btn is-collapse"
              @click="listExpanded = false"
            >
              <i class="fa-solid fa-chevron-up"></i>
              <span>收起地标名录</span>
            </button>
          </div>

          <!-- 选中地标古籍签卡 -->
          <div v-if="selectedPoi" class="poi-dossier-card">
            <div class="dossier-head">
              <span class="dossier-seal" :class="`tone-${selectedPoi.tone}`">{{ selectedPoi.seal }}</span>
              <div class="dossier-head-copy">
                <h3>{{ selectedPoi.name }}</h3>
                <div class="dossier-badges">
                  <span class="meta-badge">{{ selectedPoi.rankLabel }}</span>
                  <span class="meta-badge">{{ selectedPoi.domain }}</span>
                  <span class="meta-badge is-danger" :style="{ '--badge-color': dangerColor }">
                    险 {{ selectedPoi.danger }}
                  </span>
                </div>
              </div>
            </div>

            <p class="dossier-desc">{{ selectedPoi.desc }}</p>

            <!-- 建档落点归属说明 -->
            <div class="birthplace-match-box" :class="{ 'is-custom-pin': !directBirthplace }">
              <div class="match-row">
                <span class="match-tag">
                  {{ directBirthplace ? '建档主落点' : '次级地标落子' }}
                </span>
                <strong v-if="resolvedBirthplace">
                  {{ directBirthplace ? resolvedBirthplace.sceneTitle : `依附 ${resolvedBirthplace.shortName} 域脉` }}
                </strong>
              </div>
              <p v-if="resolvedBirthplace" class="match-summary">
                {{
                  directBirthplace
                    ? resolvedBirthplace.summary
                    : `将以 ${selectedPoi.name} 为开篇落足地，并沿用 ${resolvedBirthplace.shortName} 所在域脉的舆图与门庭脉络。`
                }}
              </p>
              <div v-if="selectedPoi.resources?.length" class="resource-chips">
                <span v-for="res in selectedPoi.resources.slice(0, 5)" :key="res" class="resource-chip">
                  {{ res }}
                </span>
              </div>
            </div>

            <!-- 当地原生可选身份 -->
            <div v-if="nativeIdentities.length > 0" class="dossier-section">
              <div class="dossier-section-title">
                <span>当地原生门庭身份</span>
                <small>可选连带切换</small>
              </div>
              <div class="identity-chip-list">
                <button
                  type="button"
                  class="identity-pick-chip"
                  :class="{ active: pickedIdentityId === null }"
                  @click="pickedIdentityId = null"
                >
                  仅改落脚点
                </button>
                <button
                  v-for="ident in nativeIdentities"
                  :key="ident.id"
                  type="button"
                  class="identity-pick-chip"
                  :class="{ active: pickedIdentityId === ident.id }"
                  :title="ident.summary"
                  @click="pickedIdentityId = ident.id"
                >
                  <span class="camp-dot" :class="`camp-${ident.camp}`">{{ ident.camp }}</span>
                  <span>{{ ident.name }}</span>
                </button>
              </div>
            </div>

            <!-- 当地渊源红颜 -->
            <div v-if="localHeroines.length > 0" class="dossier-section">
              <div class="dossier-section-title">
                <span>主场渊源红颜</span>
                <small>落子此域易逢其人</small>
              </div>
              <div class="heroine-mini-list">
                <div v-for="heroine in localHeroines" :key="heroine.name" class="heroine-mini-card">
                  <img
                    v-if="heroinePortrait(heroine.name)"
                    :src="heroinePortrait(heroine.name)"
                    :alt="heroine.name"
                    class="heroine-mini-avatar"
                    loading="lazy"
                  />
                  <div class="heroine-mini-copy">
                    <strong>{{ heroine.name }}</strong>
                    <small>{{ heroine.title }} · {{ heroine.realmLabel }}</small>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <footer class="picker-footer">
            <button type="button" class="btn-cancel" @click="emit('close')">收卷取消</button>
            <button
              type="button"
              class="btn-confirm"
              :disabled="!selectedPoi || !resolvedBirthplace"
              @click="confirmPick"
            >
              <i class="fa-solid fa-location-crosshairs"></i>
              <span>落子此地</span>
            </button>
          </footer>
        </aside>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { resolveCompanionPortrait } from '../character-assets';
import type { CosmosPlane, ScrollStylePreset } from '../map/cartography-brushes';
import type { MapNodeIntelligence } from '../map/map-intelligence';
import { getPlaneAtlas, type WorldPoi } from '../map/world-geography';
import {
  findBirthplaceById,
  findBirthplaceByPoiId,
  getIdentitiesForBirthplace,
  OPENING_BIRTHPLACES,
  OPENING_HEROINE_LINKS,
  OPENING_STORM_EYES,
  type OpeningBirthplaceSpec,
  type OpeningHeroineLinkSpec,
  type OpeningIdentitySpec,
  type OpeningPathCategory,
} from '../opening-creator';
import { getDangerColor } from '../schema';
import WorldAtlasCanvas from './WorldAtlasCanvas.vue';

export interface OpeningAtlasPickResult {
  plane: CosmosPlane;
  birthplaceId: string;
  customPoiId?: string;
  customLocationName?: string;
  identityId?: string;
}

const props = withDefaults(
  defineProps<{
    visible: boolean;
    initialPlane?: CosmosPlane;
    initialBirthplaceId?: string;
    initialPoiId?: string;
    currentPathCategory?: OpeningPathCategory;
  }>(),
  {
    initialPlane: 'surface',
    initialBirthplaceId: '',
    initialPoiId: '',
    currentPathCategory: 'immortal',
  },
);

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'confirm', payload: OpeningAtlasPickResult): void;
}>();

const SCROLL_PRESET_OPTIONS: ReadonlyArray<{ id: ScrollStylePreset; label: string }> = [
  { id: 'auto', label: '跟随主题' },
  { id: 'silk', label: '熟绢' },
  { id: 'lacquer', label: '玄漆' },
  { id: 'qinglv', label: '青绿' },
];

const PLANE_TITLE_MAP: Record<CosmosPlane, string> = {
  sky: '苍穹九霄',
  surface: '山海表界',
  subterranean: '九渊地脉',
  underworld: '九泉幽界',
};

const worldCanvasRef = ref<InstanceType<typeof WorldAtlasCanvas> | null>(null);
const activePlane = ref<CosmosPlane>(props.initialPlane);
const selectedPoiId = ref<string>(props.initialPoiId || '');
const scrollPreset = ref<ScrollStylePreset>('auto');
const showLights = ref(true);
const showWaterCycle = ref(true);
const showTransitArrays = ref(true);
const showFactionTerritories = ref(false);
const searchQuery = ref('');
const domainFilter = ref('ALL');
const listExpanded = ref(false);
const pickedIdentityId = ref<string | null>(null);

const activePlaneAtlas = computed(() => getPlaneAtlas(activePlane.value));
const activePlaneTitle = computed(() => PLANE_TITLE_MAP[activePlane.value] ?? activePlaneAtlas.value.title);
const activePlanePois = computed<WorldPoi[]>(() => activePlaneAtlas.value.pois);

const availableDomains = computed<string[]>(() => {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const poi of activePlanePois.value) {
    if (!seen.has(poi.domain)) {
      seen.add(poi.domain);
      list.push(poi.domain);
    }
  }
  return list;
});

const filteredPois = computed<WorldPoi[]>(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return activePlanePois.value.filter(poi => {
    if (domainFilter.value !== 'ALL' && poi.domain !== domainFilter.value) return false;
    if (!q) return true;
    return (
      poi.name.toLowerCase().includes(q) ||
      poi.shortName.toLowerCase().includes(q) ||
      poi.domain.toLowerCase().includes(q) ||
      poi.rankLabel.toLowerCase().includes(q) ||
      (poi.aliases ?? []).some(alias => alias.toLowerCase().includes(q))
    );
  });
});

const showPoiQuickList = computed(() => listExpanded.value || Boolean(searchQuery.value) || domainFilter.value !== 'ALL');

// 构造轻量情报映射：让皇舆书签直接浮现主场红颜名与风眼计数
const pickerIntelMap = computed<Record<string, MapNodeIntelligence>>(() => {
  const map: Record<string, MapNodeIntelligence> = {};
  for (const poi of activePlanePois.value) {
    const companions = OPENING_HEROINE_LINKS.filter(h => h.homePoiId === poi.id).map(h => ({
      name: h.name,
      kind: 'home_sect' as const,
      relation: h.title,
      detail: h.summary,
    }));
    const worldEvents = OPENING_STORM_EYES.filter(ev => ev.poiId === poi.id).map(ev => ({
      id: ev.eventId,
      summary: ev.summary,
      stage: ev.stage,
      place: ev.locationLabel,
      nextStep: ev.questGoalHint,
      impact: ev.impact,
    }));
    if (companions.length === 0 && worldEvents.length === 0) continue;
    map[poi.id] = {
      nodeId: poi.id,
      tasks: [],
      hasTrackedTask: false,
      worldEvents,
      companions,
      factions: [],
      hostileAlert: false,
      hostileReasons: [],
      domainTaskCount: 0,
      domainEventCount: 0,
    };
  }
  return map;
});

const selectedPoi = computed<WorldPoi | null>(
  () => activePlanePois.value.find(poi => poi.id === selectedPoiId.value) ?? activePlanePois.value[0] ?? null,
);

const directBirthplace = computed<OpeningBirthplaceSpec | undefined>(() => {
  if (!selectedPoi.value) return undefined;
  return findBirthplaceByPoiId(selectedPoi.value.id, activePlane.value);
});

const resolvedBirthplace = computed<OpeningBirthplaceSpec | undefined>(() => {
  if (directBirthplace.value) return directBirthplace.value;
  if (!selectedPoi.value) return OPENING_BIRTHPLACES[0];
  const poi = selectedPoi.value;
  return (
    OPENING_BIRTHPLACES.find(bp => bp.plane === poi.plane && bp.domain === poi.domain) ??
    OPENING_BIRTHPLACES.find(bp => bp.plane === poi.plane) ??
    OPENING_BIRTHPLACES[0]
  );
});

const nativeIdentities = computed<OpeningIdentitySpec[]>(() => {
  if (!resolvedBirthplace.value) return [];
  const list = getIdentitiesForBirthplace(resolvedBirthplace.value.id, selectedPoi.value?.id);
  return list.slice(0, 8);
});

const localHeroines = computed<OpeningHeroineLinkSpec[]>(() => {
  if (!selectedPoi.value) return [];
  const poi = selectedPoi.value;
  const recommended = new Set(resolvedBirthplace.value?.recommendedHeroines ?? []);
  const exact = OPENING_HEROINE_LINKS.filter(h => h.homePoiId === poi.id || recommended.has(h.name));
  if (exact.length > 0) return exact.slice(0, 4);
  return OPENING_HEROINE_LINKS.filter(h => h.homeDomain === poi.domain).slice(0, 3);
});

const dangerColor = computed(() => getDangerColor(selectedPoi.value?.danger ?? 10));

const heroinePortrait = (name: string): string => resolveCompanionPortrait({ targetName: name });

const syncInitialSelection = async () => {
  const initialBp = props.initialBirthplaceId ? findBirthplaceById(props.initialBirthplaceId) : undefined;
  const targetPlane = props.initialPlane || initialBp?.plane || 'surface';
  activePlane.value = targetPlane;
  domainFilter.value = 'ALL';
  searchQuery.value = '';
  listExpanded.value = false;
  pickedIdentityId.value = null;

  const pois = getPlaneAtlas(targetPlane).pois;
  const preferredPoiId = props.initialPoiId || initialBp?.poiId || '';
  const match = pois.find(p => p.id === preferredPoiId) ?? pois[0];
  selectedPoiId.value = match?.id ?? '';

  await nextTick();
  if (selectedPoiId.value) {
    worldCanvasRef.value?.flyToPoi(selectedPoiId.value, 1.55);
  } else {
    worldCanvasRef.value?.resetOverview();
  }
};

watch(
  () => props.visible,
  visible => {
    if (visible) {
      void syncInitialSelection();
    }
  },
  { immediate: true },
);

const handlePlaneChange = async (plane: CosmosPlane) => {
  activePlane.value = plane;
  domainFilter.value = 'ALL';
  searchQuery.value = '';
  pickedIdentityId.value = null;
  await nextTick();
  const nextPois = activePlanePois.value;
  selectedPoiId.value = nextPois[0]?.id ?? '';
  worldCanvasRef.value?.resetOverview();
};

const handleSelectPoi = (poiId: string) => {
  selectedPoiId.value = poiId;
  pickedIdentityId.value = null;
};

const focusPoiFromList = async (poi: WorldPoi) => {
  selectedPoiId.value = poi.id;
  pickedIdentityId.value = null;
  await nextTick();
  worldCanvasRef.value?.flyToPoi(poi.id, poi.lod === 3 ? 2.4 : 1.75);
};

const confirmPick = () => {
  if (!selectedPoi.value || !resolvedBirthplace.value) return;
  const isCustomSecondary = !directBirthplace.value;
  emit('confirm', {
    plane: activePlane.value,
    birthplaceId: resolvedBirthplace.value.id,
    ...(isCustomSecondary
      ? {
          customPoiId: selectedPoi.value.id,
          customLocationName: selectedPoi.value.name,
        }
      : {}),
    ...(pickedIdentityId.value ? { identityId: pickedIdentityId.value } : {}),
  });
  emit('close');
};
</script>

<style lang="scss" scoped>
.atlas-picker-backdrop {
  position: fixed;
  inset: 0;
  z-index: 950;
  box-sizing: border-box;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--stage-shadow) 76%, transparent);
  backdrop-filter: blur(6px);
  overflow: hidden;
}

.atlas-picker-dialog {
  box-sizing: border-box;
  width: min(1140px, 100%);
  height: min(100%, 760px);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg, 12px);
  background: color-mix(in srgb, var(--surface-raised) 98%, transparent);
  color: var(--text-primary);
  box-shadow:
    0 24px 64px var(--stage-shadow),
    inset 0 1px 0 var(--paper-highlight);
}

.picker-header {
  flex: none;
  padding: 12px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid var(--line-subtle);
  background: var(--header-bg);
}

.picker-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.picker-seal {
  width: 30px;
  height: 30px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--crimson) 70%, var(--gold));
  border-radius: 4px;
  background: color-mix(in srgb, var(--crimson) 85%, #7a1c1c);
  color: #fff8ee;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-size: 15px;
  font-weight: 700;
}

.picker-title-copy {
  min-width: 0;

  h2 {
    margin: 0;
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 16px;
    font-weight: 700;
    color: var(--gold);
    line-height: 1.25;
  }

  p {
    margin: 2px 0 0;
    font-size: 11.5px;
    color: var(--text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.picker-header-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.scroll-preset-strip {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: color-mix(in srgb, var(--surface-inset) 76%, transparent);
}

.preset-chip {
  padding: 3px 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 11px;
  cursor: pointer;

  &.active {
    background: var(--button-active);
    border-color: color-mix(in srgb, var(--gold) 52%, var(--line-subtle));
    color: var(--gold);
    font-weight: 700;
  }
}

.picker-close-btn {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line-subtle);
  border-radius: 50%;
  background: var(--surface-inset);
  color: var(--text-secondary);
  cursor: pointer;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.picker-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.48fr) minmax(290px, 355px);
  overflow: hidden;
}

.picker-canvas-column {
  min-width: 0;
  min-height: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: color-mix(in srgb, var(--surface-inset) 64%, transparent);
  border-right: 1px solid var(--line-subtle);
  overflow-y: auto;
}

.picker-canvas-frame {
  width: 100%;
  flex: 1 1 auto;
  aspect-ratio: 4 / 3;
  min-height: 240px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-md, 10px);
  overflow: hidden;
  position: relative;
  background: var(--surface-inset);
}

.canvas-footnote {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--text-secondary);

  strong {
    color: var(--gold);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  }
}

.picker-inspector-column {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: color-mix(in srgb, var(--surface) 92%, transparent);
}

.poi-finder-box {
  flex: none;
  padding: 12px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-bottom: 1px solid var(--line-subtle);
}

.finder-input-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 10px;
  height: 32px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: var(--surface-inset);

  i {
    color: var(--text-secondary);
    font-size: 11px;
  }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 12px;

    &:focus {
      outline: none;
    }
  }
}

.finder-clear {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 2px;
}

.domain-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.domain-chip {
  padding: 2px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;

  &.active {
    border-color: color-mix(in srgb, var(--gold) 58%, var(--line-subtle));
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
    color: var(--gold);
    font-weight: 600;
  }
}

.expand-list-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px dashed var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;

  &:hover {
    border-color: var(--gold);
    color: var(--gold);
  }
}

.poi-quick-list {
  max-height: 148px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 2px;
}

.poi-quick-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: 6px;
  background: var(--surface-inset);
  color: var(--text-primary);
  font-size: 12px;
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: var(--line-strong);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 14%, var(--surface-inset));
  }

  .quick-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  }

  .quick-meta {
    flex: none;
    font-size: 10px;
    color: var(--text-secondary);
  }
}

.quick-seal,
.dossier-seal {
  display: inline-grid;
  place-items: center;
  border-radius: 3px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-weight: 700;
  color: #fff9ef;
  flex: none;

  &.tone-jade {
    background: var(--jade);
  }
  &.tone-gold {
    background: var(--gold);
    color: #20140a;
  }
  &.tone-crimson {
    background: var(--crimson);
  }
  &.tone-rose {
    background: var(--semantic-relation);
  }
  &.tone-violet {
    background: var(--tier-earth);
  }
}

.quick-seal {
  width: 18px;
  height: 18px;
  font-size: 10px;
}

.poi-empty-tip {
  padding: 12px;
  text-align: center;
  font-size: 12px;
  color: var(--text-secondary);
}

.poi-dossier-card {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dossier-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.dossier-seal {
  width: 34px;
  height: 34px;
  font-size: 16px;
}

.dossier-head-copy {
  flex: 1;
  min-width: 0;

  h3 {
    margin: 0 0 5px;
    font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
    font-size: 16px;
    font-weight: 700;
    color: var(--gold);
  }
}

.dossier-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.meta-badge {
  padding: 2px 7px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-pill, 999px);
  background: var(--surface-inset);
  color: var(--text-secondary);
  font-size: 10.5px;

  &.is-danger {
    border-color: color-mix(in srgb, var(--badge-color) 55%, var(--line-subtle));
    color: var(--badge-color);
  }
}

.dossier-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.72;
  color: var(--text-primary);
}

.birthplace-match-box {
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--jade) 42%, var(--line-subtle));
  border-radius: var(--radius-sm, 8px);
  background: color-mix(in srgb, var(--jade) 8%, var(--paper-surface));
  display: flex;
  flex-direction: column;
  gap: 6px;

  &.is-custom-pin {
    border-color: color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
    background: color-mix(in srgb, var(--gold) 8%, var(--paper-surface));
  }
}

.match-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;

  strong {
    font-size: 12.5px;
    color: var(--text-accent);
  }
}

.match-tag {
  padding: 1px 7px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--jade) 20%, var(--surface-inset));
  color: var(--jade);
  font-size: 10.5px;
  font-weight: 700;

  .is-custom-pin & {
    background: color-mix(in srgb, var(--gold) 20%, var(--surface-inset));
    color: var(--gold);
  }
}

.match-summary {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.resource-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.resource-chip {
  padding: 1px 6px;
  border: 1px solid var(--line-subtle);
  border-radius: 4px;
  background: var(--surface-inset);
  color: var(--text-secondary);
  font-size: 10.5px;
}

.dossier-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.dossier-section-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-accent);

  small {
    font-family: inherit;
    font-size: 10.5px;
    font-weight: 400;
    color: var(--text-secondary);
  }
}

.identity-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.identity-pick-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 6px);
  background: var(--surface-inset);
  color: var(--text-primary);
  font-size: 11.5px;
  cursor: pointer;

  &:hover {
    border-color: var(--line-strong);
  }

  &.active {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 16%, var(--surface-inset));
    color: var(--gold);
    font-weight: 600;
  }
}

.camp-dot {
  padding: 0 4px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 700;

  &.camp-正 {
    background: color-mix(in srgb, var(--jade) 22%, transparent);
    color: var(--jade);
  }
  &.camp-魔 {
    background: color-mix(in srgb, var(--crimson) 24%, transparent);
    color: var(--semantic-danger);
  }
  &.camp-中 {
    background: color-mix(in srgb, var(--gold) 22%, transparent);
    color: var(--gold);
  }
  &.camp-俗 {
    background: color-mix(in srgb, var(--text-secondary) 20%, transparent);
    color: var(--text-secondary);
  }
}

.heroine-mini-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 7px;
}

.heroine-mini-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-sm, 7px);
  background: var(--surface-inset);
}

.heroine-mini-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  object-position: top center;
  border: 1px solid color-mix(in srgb, var(--gold) 45%, var(--line-subtle));
  flex: none;
}

.heroine-mini-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;

  strong {
    font-size: 12px;
    color: var(--text-accent);
  }

  small {
    font-size: 10px;
    color: var(--text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.picker-footer {
  flex: none;
  padding: 10px 14px;
  display: flex;
  gap: 8px;
  border-top: 1px solid var(--line-subtle);
  background: color-mix(in srgb, var(--surface-raised) 94%, transparent);

  button {
    min-height: 36px;
    padding: 0 14px;
    border-radius: var(--radius-sm, 7px);
    font-family: 'Noto Serif SC', 'Songti SC', STSong, serif;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .btn-cancel {
    border: 1px solid var(--line-subtle);
    background: var(--button-bg);
    color: var(--text-secondary);

    &:hover {
      border-color: var(--line-strong);
      color: var(--text-primary);
    }
  }

  .btn-confirm {
    flex: 1;
    border: 1px solid color-mix(in srgb, var(--gold) 65%, var(--crimson));
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--crimson) 78%, var(--gold) 22%),
      color-mix(in srgb, var(--gold) 78%, var(--crimson) 22%)
    );
    color: #fffaf0;

    &:hover:not(:disabled) {
      filter: brightness(1.06);
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }
}

@media screen and (max-width: 860px) {
  .atlas-picker-backdrop {
    padding: 8px;
  }

  .picker-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    overflow-y: auto;
  }

  .picker-canvas-column {
    border-right: 0;
    border-bottom: 1px solid var(--line-subtle);
    overflow: visible;
    padding: 10px;
  }

  .picker-canvas-frame {
    min-height: 220px;
    max-width: 100%;
  }

  .picker-inspector-column {
    overflow: visible;
  }

  .poi-dossier-card {
    overflow: visible;
  }
}

@media screen and (max-width: 480px) {
  .picker-header {
    padding: 10px 12px;
  }

  .picker-title-copy p {
    display: none;
  }

  .scroll-preset-strip {
    display: none;
  }
}
</style>
