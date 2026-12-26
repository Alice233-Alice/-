<template>
  <div
    ref="stageRef"
    class="atlas-stage"
    :class="{ 'is-dragging': isDragging }"
    :style="stageVars"
  >
    <canvas
      ref="canvasRef"
      class="atlas-canvas"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerCancel"
      @wheel="handleWheel"
    ></canvas>

    <!-- 顶部悬浮四重乾坤界域切换与舆图图层控制栏 -->
    <div class="atlas-topbar">
      <div class="plane-switcher" role="tablist" aria-label="四重乾坤界域切换">
        <button
          v-for="item in PLANE_TABS"
          :key="item.id"
          type="button"
          role="tab"
          class="plane-tab"
          :aria-selected="plane === item.id"
          :class="{ 'is-active': plane === item.id, 'is-current-plane': currentPlane === item.id }"
          :title="currentPlane === item.id ? `${item.label}（此刻所在界域）` : item.label"
          @click.stop="emit('update:plane', item.id)"
        >
          <span v-if="currentPlane === item.id" class="current-plane-dot" aria-hidden="true"></span>
          <span>{{ item.label }}</span>
        </button>
      </div>

      <div class="layer-toolbar">
        <button
          type="button"
          class="layer-toggle"
          :class="{ 'is-on': showWaterCycle }"
          title="显隐太素水环大循环脉络"
          @click.stop="emit('update:showWaterCycle', !showWaterCycle)"
        >
          太素水环
        </button>
        <button
          type="button"
          class="layer-toggle"
          :class="{ 'is-on': showTransitArrays }"
          title="显隐九野通衢三级阵枢航线"
          @click.stop="emit('update:showTransitArrays', !showTransitArrays)"
        >
          九野阵枢
        </button>
        <button
          type="button"
          class="layer-toggle"
          :class="{ 'is-on': showFactionTerritories }"
          title="显隐宗门与敌对势域晕染"
          @click.stop="emit('update:showFactionTerritories', !showFactionTerritories)"
        >
          宗门势域
        </button>
        <span class="lod-pill">{{ lodBadgeText }}</span>
      </div>
    </div>

    <!-- 顶层 Semantic Zoom LOD 1 -> 2 -> 3 宋版篆印题签层 -->
    <div class="pin-layer">
      <button
        v-for="pin in expandedPins"
        :key="pin.poi.id"
        type="button"
        class="atlas-pin"
        :class="{
          'is-selected': pin.isSelected,
          'is-current': pin.isCurrent,
          'is-hostile': pin.isHostile,
          [`lod-${pin.poi.lod}`]: true,
        }"
        :style="{
          left: `${pin.sx}px`,
          top: `${pin.sy + 14}px`,
          zIndex: pin.zIndex,
        }"
        :title="pin.tooltip"
        @click.stop="handlePinClick(pin.poi)"
      >
        <span class="pin-seal" :class="`tone-${pin.sealTone}`">{{ pin.sealChar }}</span>
        <span class="pin-name">{{ pin.poi.shortName }}</span>
        <span v-if="pin.companionName" class="pin-companion">{{ pin.companionName }}</span>
        <span v-if="pin.badgeCount > 0" class="pin-count" :class="{ 'is-tracked': pin.hasTrackedTask }">
          {{ pin.badgeCount }}
        </span>
      </button>
    </div>

    <!-- 左下角动态千里比例尺与界域准入提示 -->
    <div class="atlas-scale-dock">
      <div class="scale-ruler">
        <span class="scale-label">{{ scaleRuler.label }}</span>
        <div class="scale-bar" :style="{ width: `${scaleRuler.barPx}px` }"></div>
      </div>
      <span v-if="atlas.accessHint" class="plane-access-hint" :title="atlas.accessHint">
        {{ atlas.altitudeNote }} · {{ atlas.accessHint }}
      </span>
    </div>

    <!-- 右下角快捷定位与缩放控件组 -->
    <div class="atlas-controls">
      <div class="action-pill-group">
        <button type="button" class="atlas-action-btn" title="定位此刻所在界域与落点" @click.stop="flyToCurrent()">
          定位所在
        </button>
        <button type="button" class="atlas-action-btn is-primary" title="下钻查看当前局域风物画卷" @click.stop="emit('drill-local')">
          下钻局域
        </button>
      </div>
      <div class="zoom-stack" role="group" aria-label="山海缩放控制">
        <button type="button" class="zoom-btn" title="放大展开宗门与关津细部" @click.stop="zoomBy(1.34)">+</button>
        <button type="button" class="zoom-btn zoom-reset" title="回到界域全景" @click.stop="resetOverview()">全景</button>
        <button type="button" class="zoom-btn" title="缩小" @click.stop="zoomBy(1 / 1.34)">−</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, watch } from 'vue';
import {
  dampedInvScale,
  drawRouteTrack,
  drawSongMountainCluster,
  drawTaperedRiverRibbon,
  drawTerritoryAura,
  hash2d,
  resolveMapPalette,
  type CosmosPlane,
  type MapPalette,
} from '../map/cartography-brushes';
import { drawLandmarkGlyph } from '../map/landmark-glyphs';
import type { MapNodeIntelligence } from '../map/map-intelligence';
import { disposeTerrainCache, ensureBakedTerrain, type TerrainBakePlate } from '../map/terrain-baker';
import { getPlaneAtlas, type WorldPoi, type WorldSpecialFeature } from '../map/world-geography';
import { useThemeStore } from '../store';

const PLANE_TABS: ReadonlyArray<{ id: CosmosPlane; label: string }> = [
  { id: 'sky', label: '苍穹九霄' },
  { id: 'surface', label: '山海表界' },
  { id: 'subterranean', label: '九渊地脉' },
  { id: 'underworld', label: '九泉幽界' },
];

const props = withDefaults(
  defineProps<{
    plane: CosmosPlane;
    currentPlane: CosmosPlane;
    currentPoiId?: string;
    pois: WorldPoi[];
    intelligenceMap: Record<string, MapNodeIntelligence>;
    selectedPoiId: string;
    showWaterCycle?: boolean;
    showTransitArrays?: boolean;
    showFactionTerritories?: boolean;
  }>(),
  {
    currentPoiId: '',
    showWaterCycle: true,
    showTransitArrays: true,
    showFactionTerritories: false,
  },
);

const emit = defineEmits<{
  (event: 'update:plane', plane: CosmosPlane): void;
  (event: 'update:showWaterCycle', value: boolean): void;
  (event: 'update:showTransitArrays', value: boolean): void;
  (event: 'update:showFactionTerritories', value: boolean): void;
  (event: 'select-poi', poiId: string): void;
  (event: 'drill-local'): void;
}>();

const themeStore = useThemeStore();
const stageRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const atlas = computed(() => getPlaneAtlas(props.plane));
const palette = computed<MapPalette>(() =>
  resolveMapPalette(themeStore.currentTheme, { plane: props.plane }),
);

const bakePlates = computed<TerrainBakePlate[]>(() =>
  atlas.value.plates.map(p => ({
    id: p.id,
    biome: p.biome,
    poly: p.polygon,
  })),
);

const viewport = reactive({ width: 0, height: 0 });
const cam = reactive({
  cx: atlas.value.defaultCamera.cx,
  cy: atlas.value.defaultCamera.cy,
  zoom: atlas.value.defaultCamera.zoom,
});
const isDragging = ref(false);

let resizeObserver: ResizeObserver | null = null;
let drawFrameId = 0;
let animFrameId = 0;
let pointerDown = false;
let pointerMoved = false;
let lastPointerX = 0;
let lastPointerY = 0;
let pendingFlyTarget: { cx: number; cy: number; zoom: number } | null = null;

const stageVars = computed(() => {
  const pal = palette.value;
  return {
    '--atlas-bg-outer': pal.bgOuter,
    '--atlas-plaque-bg': pal.plaqueBg,
    '--atlas-plaque-border': pal.plaqueBorder,
    '--atlas-plaque-active': pal.plaqueActive,
    '--atlas-text-primary': pal.textPrimary,
    '--atlas-text-secondary': pal.textSecondary,
    '--atlas-gold': pal.iconGold,
    '--atlas-jade': pal.iconJade,
    '--atlas-crimson': pal.iconCrimson,
    '--atlas-rose': pal.iconRose,
  } as Record<string, string>;
});

const transformState = computed(() => {
  const w = Math.max(1, viewport.width);
  const h = Math.max(1, viewport.height);
  const fitScale = Math.min(w / Math.max(1, atlas.value.width - 150), h / Math.max(1, atlas.value.height - 160));
  const s = fitScale * cam.zoom;
  const ox = w * 0.5 - cam.cx * s;
  const oy = h * 0.5 - cam.cy * s;
  return { w, h, s, ox, oy, fitScale };
});

const lodBadgeText = computed(() => {
  const z = cam.zoom;
  const tier = z < 1.5 ? 'LOD1 · 寰宇大势' : z < 2.6 ? 'LOD2 · 诸洲宗门' : 'LOD3 · 关津古驿';
  return `${z.toFixed(1)}x · ${tier}`;
});

const scaleRuler = computed(() => {
  const { s } = transformState.value;
  const barPx = Math.round(Math.max(52, Math.min(108, 280 * s)));
  const rawLi = (barPx / Math.max(0.05, s)) * 18;
  const li = Math.max(500, Math.round(rawLi / 500) * 500);
  const label = li >= 10000 ? `约 ${(li / 10000).toFixed(1)} 万里` : li >= 5000 ? `约 ${Math.round(li / 1000)} 千里` : `约 ${li} 里`;
  return { barPx, label };
});

function shouldExpandPoi(poi: WorldPoi, intel: MapNodeIntelligence | undefined): boolean {
  if (poi.id === props.selectedPoiId) return true;
  if (props.currentPoiId && poi.id === props.currentPoiId) return true;
  if (poi.lod === 1) return true;
  if (intel?.hasTrackedTask) return true;
  if (poi.lod === 2 && cam.zoom >= 1.5) return true;
  if (poi.lod === 3 && cam.zoom >= 2.6) return true;
  return false;
}

interface ExpandedPin {
  poi: WorldPoi;
  sx: number;
  sy: number;
  isSelected: boolean;
  isCurrent: boolean;
  isHostile: boolean;
  sealChar: string;
  sealTone: string;
  companionName: string;
  badgeCount: number;
  hasTrackedTask: boolean;
  zIndex: number;
  tooltip: string;
}

const expandedPins = computed<ExpandedPin[]>(() => {
  if (viewport.width <= 0 || viewport.height <= 0) return [];
  const { w, h, s, ox, oy } = transformState.value;
  const candidates: Array<ExpandedPin & { priority: number; estW: number }> = [];

  for (const poi of props.pois) {
    if (poi.plane !== props.plane) continue;
    const intel = props.intelligenceMap[poi.id];
    if (!shouldExpandPoi(poi, intel)) continue;

    const sx = Math.round(poi.x * s + ox);
    const sy = Math.round(poi.y * s + oy);
    if (sx < -95 || sx > w + 95 || sy < -50 || sy > h + 50) continue;

    const isSelected = poi.id === props.selectedPoiId;
    const isCurrent = Boolean(props.currentPoiId && poi.id === props.currentPoiId);
    const isHostile = Boolean(intel?.hostileAlert);
    const sealChar = isCurrent ? '在' : isHostile ? '缉' : poi.seal;
    const sealTone = isCurrent ? 'jade' : isHostile ? 'crimson' : poi.tone;
    const companionName =
      intel?.companions.find(c => c.kind === 'present' || c.kind === 'stationed')?.name ??
      intel?.companions[0]?.name ??
      '';
    const badgeCount = (intel?.tasks.length ?? 0) + (intel?.worldEvents.length ?? 0) + (intel?.domainTaskCount ?? 0);
    const hasTrackedTask = Boolean(intel?.hasTrackedTask);
    const zIndex = isSelected ? 36 : isCurrent ? 32 : 24 - poi.lod * 2;
    const priority =
      (isSelected ? 1000 : 0) +
      (isCurrent ? 800 : 0) +
      (hasTrackedTask ? 600 : 0) +
      (poi.lod === 1 ? 400 : poi.lod === 2 ? 200 : 100) +
      (isHostile ? 40 : 0);
    const estW = Math.min(
      146,
      30 + poi.shortName.length * 11 + (companionName ? companionName.length * 10 + 12 : 0) + (badgeCount > 0 ? 18 : 0),
    );

    candidates.push({
      poi,
      sx,
      sy,
      isSelected,
      isCurrent,
      isHostile,
      sealChar,
      sealTone,
      companionName,
      badgeCount,
      hasTrackedTask,
      zIndex,
      tooltip: `${poi.name}（${poi.rankLabel} · ${poi.domain} · 险 ${poi.danger}）`,
      priority,
      estW,
    });
  }

  // Narrow-viewport (e.g. 390px mobile) screen-space plaque de-overlap filter
  if (w < 460 && candidates.length > 1) {
    candidates.sort((a, b) => b.priority - a.priority);
    const accepted: ExpandedPin[] = [];
    const boxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    for (const item of candidates) {
      const topY = item.sy + 12;
      const box = {
        x0: item.sx - item.estW * 0.5 - 4,
        y0: topY - 2,
        x1: item.sx + item.estW * 0.5 + 4,
        y1: topY + 24,
      };
      const overlaps = boxes.some(b => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));
      if (!overlaps || item.isSelected) {
        boxes.push(box);
        accepted.push(item);
      }
    }
    return accepted;
  }

  return candidates;
});

function drawSpecialFeature(
  ctx: CanvasRenderingContext2D,
  feat: WorldSpecialFeature,
  pal: MapPalette,
  s: number,
): void {
  const isLight = pal.mode === 'light';
  const r = feat.radius ?? 80;

  if (feat.kind === 'vortex') {
    ctx.save();
    ctx.translate(feat.x, feat.y);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
    grad.addColorStop(0, isLight ? 'rgba(42, 134, 152, 0.34)' : 'rgba(92, 206, 224, 0.36)');
    grad.addColorStop(0.55, pal.auraDanger);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.waterCycle;
    ctx.lineWidth = 1.25 / s;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let k = 0; k < 22; k++) {
        const ang = arm * 2.094 + k * 0.28;
        const rad = 5 + k * (r / 26);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.62;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (feat.kind === 'rift') {
    const pts = feat.points && feat.points.length >= 2 ? feat.points : [[feat.x - 16, feat.y - 54], [feat.x + 6, feat.y], [feat.x - 10, feat.y + 58]];
    ctx.save();
    ctx.strokeStyle = pal.auraDanger;
    ctx.lineWidth = 9 / s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();

    ctx.strokeStyle = pal.iconCrimson;
    ctx.lineWidth = 2.1 / s;
    ctx.stroke();
    ctx.restore();
  } else if (feat.kind === 'storm') {
    drawTerritoryAura(ctx, feat.x, feat.y, r, 'storm', pal);
  } else if (feat.kind === 'miasma') {
    drawTerritoryAura(ctx, feat.x, feat.y, r, 'miasma', pal);
  } else if (feat.kind === 'starfield') {
    drawTerritoryAura(ctx, feat.x, feat.y, r, 'sky', pal);
  } else if (feat.kind === 'floes') {
    ctx.save();
    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(210, 238, 246, 0.34)';
    const spanX = r * 1.9;
    const spanY = r * 0.42;
    for (let i = 0; i < 40; i++) {
      const fx = feat.x - spanX * 0.5 + hash2d(i, feat.x, 88) * spanX;
      const fy = feat.y - spanY * 0.5 + hash2d(i, feat.y, 99) * spanY;
      const fw = 6 + hash2d(i, 3, 77) * 12;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + fw, fy - 2);
      ctx.lineTo(fx + fw * 0.72, fy + 5.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (feat.kind === 'water_tracks') {
    ctx.save();
    ctx.strokeStyle = pal.waterCycle;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.05 / s;
    ctx.setLineDash([8 / s, 6 / s]);
    if (feat.points && feat.points.length >= 2) {
      const start = feat.points[0];
      const end = feat.points[feat.points.length - 1];
      for (const dx of [-52, 0, 52]) {
        ctx.beginPath();
        ctx.moveTo(start[0] + dx * 1.3, start[1]);
        ctx.quadraticCurveTo((start[0] + end[0]) * 0.5 + dx * 0.55, (start[1] + end[1]) * 0.5, end[0], end[1]);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  } else if (feat.kind === 'void_hole') {
    ctx.save();
    const g = ctx.createRadialGradient(feat.x, feat.y, r * 0.16, feat.x, feat.y, r);
    g.addColorStop(0, '#04050a');
    g.addColorStop(0.55, isLight ? 'rgba(42, 34, 62, 0.55)' : 'rgba(12, 10, 24, 0.85)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.iconGold;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.2 / s;
    ctx.setLineDash([5 / s, 4 / s]);
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (feat.kind === 'lava_sea') {
    ctx.save();
    const g = ctx.createRadialGradient(feat.x, feat.y, r * 0.1, feat.x, feat.y, r);
    g.addColorStop(0, pal.fireLight);
    g.addColorStop(0.65, pal.auraDanger);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.fireLight;
    ctx.lineWidth = 1.15 / s;
    for (const frac of [0.32, 0.58, 0.84]) {
      ctx.beginPath();
      ctx.arc(feat.x, feat.y, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (feat.kind === 'barrier' && feat.points && feat.points.length >= 2) {
    ctx.save();
    ctx.strokeStyle = pal.waterCycle;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2.4 / s;
    ctx.setLineDash([12 / s, 7 / s]);
    ctx.beginPath();
    feat.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function renderAtlas(): void {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const w = Math.floor(viewport.width);
  const h = Math.floor(viewport.height);
  if (w <= 0 || h <= 0) {
    releaseAllMemory();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.round(w * dpr));
  const targetH = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pal = palette.value;
  const curAtlas = atlas.value;
  const { s, ox, oy } = transformState.value;
  const invS = dampedInvScale(s);

  // Outer ocean/void backdrop
  ctx.fillStyle = `rgb(${pal.seaOuter[0]}, ${pal.seaOuter[1]}, ${pal.seaOuter[2]})`;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);

  // 1. Offscreen SDF terrain elevation & 4-ring dry-brush coastline ripple layer (640x400)
  const cacheKey = `${themeStore.currentThemeId}:${themeStore.currentTheme.mode}:${props.plane}`;
  const baked = ensureBakedTerrain({
    cacheKey,
    plane: props.plane,
    plates: bakePlates.value,
    palette: pal,
    worldWidth: curAtlas.width,
    worldHeight: curAtlas.height,
    bakeWidth: 640,
    bakeHeight: 400,
    aabbPadding: 120,
  });
  if (baked) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(baked, 0, 0, curAtlas.width, curAtlas.height);
  }

  // 2. Ten-thousand-li latitude/longitude grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.9 / s;
  for (let gx = 400; gx <= curAtlas.width - 400; gx += 300) {
    ctx.beginPath();
    ctx.moveTo(gx, 80);
    ctx.lineTo(gx, curAtlas.height - 80);
    ctx.stroke();
  }
  for (let gy = 200; gy <= curAtlas.height - 200; gy += 300) {
    ctx.beginPath();
    ctx.moveTo(120, gy);
    ctx.lineTo(curAtlas.width - 120, gy);
    ctx.stroke();
  }

  // 3. Razor-sharp vector coastlines / stratum borders
  ctx.strokeStyle = pal.coastInk;
  ctx.lineWidth = (pal.mode === 'light' ? 1.38 : 1.15) / s;
  ctx.lineJoin = 'round';
  for (const plate of curAtlas.plates) {
    if (plate.polygon.length < 3) continue;
    ctx.beginPath();
    for (let i = 0; i < plate.polygon.length; i++) {
      const [px, py] = plate.polygon[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 4. Special plane & forbidden-land wonders
  for (const feat of curAtlas.features) {
    drawSpecialFeature(ctx, feat, pal, s);
  }

  // 5. Optional faction & hostility territory auras
  if (props.showFactionTerritories) {
    for (const poi of props.pois) {
      if (poi.plane !== props.plane) continue;
      const intel = props.intelligenceMap[poi.id];
      const hasFaction = Boolean((poi.factionNames && poi.factionNames.length > 0) || (intel && intel.factions.length > 0));
      if (!hasFaction && !intel?.hostileAlert) continue;

      if (intel?.hostileAlert) {
        drawTerritoryAura(ctx, poi.x, poi.y, 128, 'hostile', pal);
      } else if (intel?.factions.some(f => f.alignment === '魔') || poi.tone === 'crimson') {
        drawTerritoryAura(ctx, poi.x, poi.y, 108, 'danger', pal);
      } else {
        drawTerritoryAura(ctx, poi.x, poi.y, 102, 'safe', pal);
      }
    }
  }

  // 6. Tapered calligraphic river network
  for (const riv of curAtlas.rivers) {
    const customFill =
      riv.style === 'lava'
        ? pal.fireLight
        : riv.style === 'underworld'
          ? pal.mode === 'light'
            ? 'rgba(98, 86, 124, 0.52)'
            : 'rgba(130, 106, 174, 0.54)'
          : undefined;
    drawTaperedRiverRibbon(ctx, riv.waypoints, riv.startWidth * 1.6, riv.endWidth * 1.6, pal, {
      segmentsPerSpan: 7,
      invScale: invS * 0.35,
      fillStyle: customFill,
    });
  }

  // 7. Optional Taisu Water Cycle layer
  if (props.showWaterCycle) {
    for (const seg of curAtlas.waterCycleLayer) {
      drawRouteTrack(ctx, seg.waypoints, 'water_cycle', pal, 1 / s, {
        alpha: seg.kind === 'water_drain' ? 0.5 : 0.72,
        showMilestones: seg.kind === 'water_return',
      });
    }
  }

  // 8. Optional Nine-Wilds 3-tier Transit Array layer
  if (props.showTransitArrays) {
    for (const seg of curAtlas.transitArrayLayer) {
      const style =
        seg.kind === 'array_star'
          ? 'star_hub'
          : seg.kind === 'array_black'
            ? 'shadow_array'
            : 'official_array';
      drawRouteTrack(ctx, seg.waypoints, style, pal, 1 / s, {
        showMilestones: seg.kind === 'array_star',
      });
    }
  }

  // 9. Viewport-culled Song-dynasty hundred-peak mountain chains
  const viewX0 = (0 - ox) / s - 70;
  const viewX1 = (w - ox) / s + 70;
  const viewY0 = (0 - oy) / s - 70;
  const viewY1 = (h - oy) / s + 70;
  const peakInvS = invS * 0.3;

  for (const pk of curAtlas.peaks) {
    if (pk.x < viewX0 || pk.x > viewX1 || pk.y < viewY0 || pk.y > viewY1) continue;
    drawSongMountainCluster(
      ctx,
      pk.x,
      pk.y,
      pk.scale,
      {
        snow: pk.variant === 'snow' || pk.variant === 'crystal',
        fire: pk.variant === 'fire',
        singlePeak: true,
        mist: false,
      },
      pal,
      peakInvS,
    );
  }

  ctx.restore();

  // 10. Screen-space calligraphic region & sea inscriptions (>= 12px, graceful fade on deep zoom)
  for (const ins of curAtlas.inscriptions) {
    if (ins.minZoom && cam.zoom < ins.minZoom) continue;
    const sx = ins.x * s + ox;
    const sy = ins.y * s + oy;
    if (sx < -140 || sx > w + 140 || sy < -50 || sy > h + 50) continue;

    let alpha = 1;
    if ((ins.kind === 'continent' || ins.kind === 'stratum') && cam.zoom > 2.6) {
      alpha = Math.max(0.22, 1 - (cam.zoom - 2.6) * 0.42);
    }
    const fontPx = Math.max(12, Math.min(34, Math.round(ins.size * Math.pow(cam.zoom, 0.34))));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${ins.kind === 'continent' || ins.kind === 'stratum' ? '700' : '500'} ${fontPx}px "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif`;
    ctx.fillStyle =
      ins.kind === 'continent' || ins.kind === 'stratum'
        ? pal.wmContinent
        : ins.kind === 'outer'
          ? pal.wmOuter
          : pal.wmSea;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ins.text, sx, sy);
    ctx.restore();
  }

  // 11. Screen-space POI glyphs (for expanded LOD POIs) & star-pin dots (for unexpanded distant POIs)
  for (const poi of props.pois) {
    if (poi.plane !== props.plane) continue;
    const sx = poi.x * s + ox;
    const sy = poi.y * s + oy;
    if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;

    const intel = props.intelligenceMap[poi.id];
    const expanded = shouldExpandPoi(poi, intel);
    const isSelected = poi.id === props.selectedPoiId;
    const isCurrent = Boolean(props.currentPoiId && poi.id === props.currentPoiId);

    if (expanded) {
      drawLandmarkGlyph(
        ctx,
        poi.glyph,
        sx,
        sy,
        {
          scale: poi.lod === 1 || isSelected || isCurrent ? 0.94 : 0.82,
          selected: isSelected,
          current: isCurrent,
          hostile: Boolean(intel?.hostileAlert),
          hasTask: Boolean(intel && (intel.tasks.length > 0 || intel.domainTaskCount > 0)),
          hasCompanion: Boolean(intel && intel.companions.length > 0),
        },
        pal,
      );
    } else {
      // Unexpanded distant star-pin needle dot (clickable to fly in and expand)
      const dotR = poi.lod === 2 ? 3.1 : 2.1;
      const dotColor =
        intel?.hostileAlert || poi.tone === 'crimson'
          ? pal.iconCrimson
          : poi.tone === 'jade'
            ? pal.iconJade
            : poi.tone === 'rose'
              ? pal.iconRose
              : pal.iconGold;

      ctx.save();
      if (intel && (intel.tasks.length > 0 || intel.companions.length > 0)) {
        ctx.fillStyle = dotColor;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR + 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = poi.lod === 2 ? 0.88 : 0.56;
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function scheduleRender(): void {
  const isHidden = typeof document !== 'undefined' && document.hidden;
  if (isHidden || (canvasRef.value && canvasRef.value.width === 0)) {
    if (drawFrameId) {
      cancelAnimationFrame(drawFrameId);
      drawFrameId = 0;
    }
    renderAtlas();
    return;
  }
  if (drawFrameId) return;
  drawFrameId = requestAnimationFrame(() => {
    drawFrameId = 0;
    renderAtlas();
  });
}

function cancelAnimations(): void {
  if (drawFrameId) {
    cancelAnimationFrame(drawFrameId);
    drawFrameId = 0;
  }
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
}

function releaseAllMemory(): void {
  cancelAnimations();
  const canvas = canvasRef.value;
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
  disposeTerrainCache();
}

function clampWorldCamera(cx: number, cy: number, zoom: number): { cx: number; cy: number; zoom: number } {
  const cur = atlas.value;
  return {
    cx: Math.max(80, Math.min(cur.width - 80, cx)),
    cy: Math.max(60, Math.min(cur.height - 60, cy)),
    zoom: Math.max(0.85, Math.min(5.5, zoom)),
  };
}

function flyTo(tx: number, ty: number, tz: number): void {
  const clamped = clampWorldCamera(tx, ty, tz);
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
  const isHidden = typeof document !== 'undefined' && document.hidden;
  if (themeStore.preferences.reduceMotion || isHidden) {
    cam.cx = clamped.cx;
    cam.cy = clamped.cy;
    cam.zoom = clamped.zoom;
    if (viewport.width > 0 && viewport.height > 0) {
      renderAtlas();
    }
    return;
  }
  const sx = cam.cx;
  const sy = cam.cy;
  const sz = cam.zoom;
  const t0 = performance.now();
  const duration = 360;

  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    const ease = 1 - Math.pow(1 - p, 3);
    cam.cx = sx + (clamped.cx - sx) * ease;
    cam.cy = sy + (clamped.cy - sy) * ease;
    cam.zoom = sz + (clamped.zoom - sz) * ease;
    scheduleRender();
    if (p < 1) {
      animFrameId = requestAnimationFrame(step);
    } else {
      animFrameId = 0;
    }
  };
  animFrameId = requestAnimationFrame(step);
}

function flyToPoi(poiId: string, minZoom?: number): void {
  const poi = props.pois.find(p => p.id === poiId);
  if (!poi) return;
  const desiredZoom = minZoom ?? (poi.lod === 3 ? 3.2 : poi.lod === 2 ? 2.2 : Math.max(1.45, cam.zoom));
  const targetZoom = Math.max(cam.zoom, desiredZoom);
  if (poi.plane !== props.plane) {
    pendingFlyTarget = { cx: poi.x, cy: poi.y, zoom: targetZoom };
    emit('update:plane', poi.plane);
    return;
  }
  pendingFlyTarget = null;
  flyTo(poi.x, poi.y, targetZoom);
}

function flyToCurrent(): void {
  const curPoi = props.currentPoiId ? props.pois.find(p => p.id === props.currentPoiId) : undefined;
  const targetPlane = curPoi?.plane ?? props.currentPlane;
  if (curPoi) {
    emit('select-poi', curPoi.id);
    const targetZoom = Math.max(2.1, curPoi.lod === 3 ? 3.1 : 2.1);
    if (targetPlane !== props.plane) {
      pendingFlyTarget = { cx: curPoi.x, cy: curPoi.y, zoom: targetZoom };
      emit('update:plane', targetPlane);
      return;
    }
    pendingFlyTarget = null;
    flyTo(curPoi.x, curPoi.y, targetZoom);
    return;
  }
  if (targetPlane !== props.plane) {
    pendingFlyTarget = null;
    emit('update:plane', targetPlane);
    return;
  }
  const def = getPlaneAtlas(targetPlane).defaultCamera;
  flyTo(def.cx, def.cy, def.zoom);
}

function resetOverview(): void {
  const def = atlas.value.defaultCamera;
  flyTo(def.cx, def.cy, def.zoom);
}

function zoomBy(factor: number): void {
  flyTo(cam.cx, cam.cy, cam.zoom * factor);
}

function handlePinClick(poi: WorldPoi): void {
  emit('select-poi', poi.id);
}

function handlePointerDown(e: PointerEvent): void {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
  pointerDown = true;
  pointerMoved = false;
  isDragging.value = true;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  canvasRef.value?.setPointerCapture?.(e.pointerId);
}

function handlePointerMove(e: PointerEvent): void {
  if (!pointerDown) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  if (Math.hypot(dx, dy) > 2.5) {
    pointerMoved = true;
  }
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  const { s } = transformState.value;
  const clamped = clampWorldCamera(cam.cx - dx / s, cam.cy - dy / s, cam.zoom);
  cam.cx = clamped.cx;
  cam.cy = clamped.cy;
  scheduleRender();
}

function handlePointerUp(e: PointerEvent): void {
  const wasDown = pointerDown;
  const didMove = pointerMoved;
  pointerDown = false;
  pointerMoved = false;
  isDragging.value = false;
  if (wasDown) {
    canvasRef.value?.releasePointerCapture?.(e.pointerId);
  }
  if (didMove) return;

  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const { s, ox, oy } = transformState.value;

  let best: WorldPoi | null = null;
  let bestDist = 20;
  for (const poi of props.pois) {
    if (poi.plane !== props.plane) continue;
    const d = Math.hypot(mx - (poi.x * s + ox), my - (poi.y * s + oy));
    if (d < bestDist) {
      bestDist = d;
      best = poi;
    }
  }
  if (!best) return;

  const intel = props.intelligenceMap[best.id];
  const wasExpanded = shouldExpandPoi(best, intel);
  emit('select-poi', best.id);

  // Clicking an unexpanded distant star-pin smoothly flies in to unfold its details
  if (!wasExpanded) {
    const targetZoom = best.lod === 3 ? 3.1 : 2.15;
    flyTo(best.x, best.y, Math.max(cam.zoom, targetZoom));
  }
}

function handlePointerCancel(): void {
  pointerDown = false;
  pointerMoved = false;
  isDragging.value = false;
}

function handleWheel(e: WheelEvent): void {
  e.preventDefault();
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  const { s: oldS, ox: oldOx, oy: oldOy, w, h, fitScale } = transformState.value;
  const wx = (mx - oldOx) / oldS;
  const wy = (my - oldOy) / oldS;

  const nextZoom = Math.max(0.85, Math.min(5.5, cam.zoom * (e.deltaY < 0 ? 1.16 : 0.86)));
  const newS = fitScale * nextZoom;
  const nextCx = wx - (mx - w * 0.5) / newS;
  const nextCy = wy - (my - h * 0.5) / newS;

  const clamped = clampWorldCamera(nextCx, nextCy, nextZoom);
  cam.cx = clamped.cx;
  cam.cy = clamped.cy;
  cam.zoom = clamped.zoom;
  scheduleRender();
}

function syncViewportSize(): void {
  const el = stageRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const nextW = Math.round(rect.width);
  const nextH = Math.round(rect.height);
  if (nextW <= 0 || nextH <= 0) {
    viewport.width = 0;
    viewport.height = 0;
    releaseAllMemory();
    return;
  }
  const needsImmediatePaint =
    viewport.width === 0 ||
    viewport.height === 0 ||
    !canvasRef.value ||
    canvasRef.value.width === 0;
  viewport.width = nextW;
  viewport.height = nextH;
  if (needsImmediatePaint) {
    renderAtlas();
  } else {
    scheduleRender();
  }
}

onMounted(() => {
  void nextTick(() => {
    syncViewportSize();
    if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
      resizeObserver = new ResizeObserver(() => {
        syncViewportSize();
      });
      resizeObserver.observe(stageRef.value);
    }
  });
});

onDeactivated(() => {
  releaseAllMemory();
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  releaseAllMemory();
});

watch(
  () => props.plane,
  () => {
    const target = pendingFlyTarget;
    pendingFlyTarget = null;
    if (target) {
      const clamped = clampWorldCamera(target.cx, target.cy, target.zoom);
      cam.cx = clamped.cx;
      cam.cy = clamped.cy;
      cam.zoom = clamped.zoom;
    } else {
      const def = atlas.value.defaultCamera;
      cam.cx = def.cx;
      cam.cy = def.cy;
      cam.zoom = def.zoom;
    }
    if (viewport.width > 0 && viewport.height > 0) {
      scheduleRender();
    }
  },
);

watch(
  () => [
    props.pois,
    props.intelligenceMap,
    props.selectedPoiId,
    props.currentPoiId,
    props.showWaterCycle,
    props.showTransitArrays,
    props.showFactionTerritories,
    themeStore.currentThemeId,
    themeStore.currentTheme.mode,
  ],
  () => {
    if (viewport.width > 0 && viewport.height > 0) {
      scheduleRender();
    }
  },
);

defineExpose({
  flyToPoi,
  flyToCurrent,
  resetOverview,
});
</script>

<style scoped>
.atlas-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  background: var(--atlas-bg-outer);
  border-radius: inherit;
}

.atlas-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.atlas-stage.is-dragging .atlas-canvas {
  cursor: grabbing;
}

.atlas-topbar {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  z-index: 38;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  pointer-events: none;
}

.plane-switcher,
.layer-toolbar {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 3px;
  border-radius: 7px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  backdrop-filter: blur(6px);
}

.plane-tab,
.layer-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  color: var(--atlas-text-secondary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.plane-tab:hover,
.layer-toggle:hover {
  color: var(--atlas-text-primary);
}

.plane-tab.is-active {
  background: var(--atlas-plaque-active);
  color: #16120c;
  font-weight: 700;
}

.current-plane-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--atlas-jade);
  flex-shrink: 0;
}

.plane-tab.is-active .current-plane-dot {
  background: #0b241d;
}

.layer-toggle.is-on {
  border-color: var(--atlas-plaque-border);
  background: rgba(230, 189, 118, 0.16);
  color: var(--atlas-text-primary);
  font-weight: 600;
}

.lod-pill {
  padding: 2px 6px;
  border-radius: 4px;
  color: var(--atlas-text-secondary);
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: nowrap;
}

.pin-layer {
  pointer-events: none;
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.atlas-pin {
  pointer-events: auto;
  position: absolute;
  transform: translate(-50%, 0);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px 2px 3px;
  border-radius: 5px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}

.atlas-pin:hover {
  transform: translate(-50%, -2px);
  z-index: 42 !important;
}

.atlas-pin.is-selected {
  border-width: 1.5px;
  border-color: var(--atlas-plaque-active);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.atlas-pin.is-selected .pin-name {
  font-weight: 700;
}

.pin-seal {
  display: inline-grid;
  place-items: center;
  width: 15px;
  height: 15px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  flex-shrink: 0;
}

.pin-seal.tone-jade {
  background: var(--atlas-jade);
  color: #071d18;
}

.pin-seal.tone-gold {
  background: var(--atlas-gold);
  color: #1f1404;
}

.pin-seal.tone-crimson {
  background: var(--atlas-crimson);
  color: #fff;
}

.pin-seal.tone-rose {
  background: var(--atlas-rose);
  color: #fff;
}

.pin-seal.tone-violet {
  background: #8b68c4;
  color: #fff;
}

.pin-companion {
  padding: 0 4px;
  border-radius: 3px;
  background: rgba(216, 112, 147, 0.18);
  color: var(--atlas-rose);
  font-size: 10px;
  font-weight: 600;
}

.pin-count {
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 999px;
  display: inline-grid;
  place-items: center;
  background: rgba(230, 189, 118, 0.24);
  color: var(--atlas-gold);
  font-size: 10px;
  font-weight: 700;
}

.pin-count.is-tracked {
  background: var(--atlas-gold);
  color: #1c1304;
}

.atlas-scale-dock {
  pointer-events: none;
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 38;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: calc(100% - 175px);
}

.scale-ruler {
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.2;
  backdrop-filter: blur(4px);
  flex-shrink: 0;
}

.scale-label {
  display: block;
  margin-bottom: 3px;
}

.scale-bar {
  height: 5px;
  border-left: 1.5px solid var(--atlas-text-primary);
  border-right: 1.5px solid var(--atlas-text-primary);
  border-bottom: 1.5px solid var(--atlas-text-primary);
}

.plane-access-hint {
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-secondary);
  font-size: 11px;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(4px);
}

.atlas-controls {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 38;
  display: flex;
  align-items: flex-end;
  gap: 6px;
}

.action-pill-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.atlas-action-btn {
  padding: 4px 8px;
  border-radius: 5px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.25;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: opacity 0.15s ease, border-color 0.15s ease;
}

.atlas-action-btn:hover {
  opacity: 0.85;
}

.atlas-action-btn.is-primary {
  border-color: var(--atlas-plaque-active);
  color: var(--atlas-plaque-active);
  font-weight: 600;
}

.zoom-stack {
  display: flex;
  flex-direction: column;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  backdrop-filter: blur(4px);
}

.zoom-btn {
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: var(--atlas-text-primary);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
}

.zoom-btn:hover {
  opacity: 0.78;
}

.zoom-reset {
  border-top: 1px solid var(--atlas-plaque-border);
  border-bottom: 1px solid var(--atlas-plaque-border);
  font-size: 11px;
  font-weight: 500;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
}

@media (max-width: 640px) {
  .plane-access-hint,
  .lod-pill {
    display: none;
  }

  .plane-tab,
  .layer-toggle {
    padding: 2px 6px;
    font-size: 10px;
  }
}

@media (max-width: 560px) {
  .atlas-topbar {
    top: 5px;
    left: 5px;
    right: 5px;
    gap: 3px;
  }

  .plane-switcher,
  .layer-toolbar {
    padding: 2px;
    gap: 2px;
    border-radius: 5px;
  }

  .plane-tab,
  .layer-toggle {
    padding: 2px 5px;
    font-size: 10px;
    line-height: 1.2;
  }

  .atlas-pin {
    font-size: 10px;
    padding: 1px 5px 1px 3px;
  }

  .atlas-scale-dock {
    left: 6px;
    bottom: 6px;
  }

  .atlas-controls {
    right: 6px;
    bottom: 6px;
    gap: 4px;
  }

  .atlas-action-btn {
    padding: 3px 6px;
    font-size: 10px;
  }
}
</style>
