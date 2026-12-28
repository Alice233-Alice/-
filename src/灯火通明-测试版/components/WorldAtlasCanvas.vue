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
          title="显隐宗门与敌对古卷点划封疆线"
          @click.stop="emit('update:showFactionTerritories', !showFactionTerritories)"
        >
          宗门封疆
        </button>
        <button
          type="button"
          class="layer-toggle"
          :class="{ 'is-on': showLights }"
          title="显隐皇都灯火、雪线蓝焰灯塔与火山熔口微光"
          @click.stop="emit('update:showLights', !showLights)"
        >
          灯火点睛
        </button>
        <span class="lod-pill">{{ lodBadgeText }}</span>
      </div>
    </div>

    <!-- 顶层 Semantic Zoom LOD 1 -> 2 -> 3 八角切边宋版小书签层（严格裁切在双线古卷内框内） -->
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
          left: `${pin.pinX}px`,
          top: `${pin.pinY}px`,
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

    <!-- 左下角动态千里比例尺（右移避让左下朱砂方印与内外双线画框，绝不叠字） -->
    <div class="atlas-scale-dock">
      <div class="scale-ruler">
        <span class="scale-label">{{ scaleRuler.label }}</span>
        <div class="scale-bar" :style="{ width: `${scaleRuler.barPx}px` }"></div>
      </div>
      <span v-if="atlas.accessHint" class="plane-access-hint" :title="atlas.accessHint">
        {{ atlas.altitudeNote }} · {{ atlas.accessHint }}
      </span>
    </div>

    <!-- 右下角快捷定位与无拘缩放控件组 -->
    <div class="atlas-controls">
      <div class="action-pill-group">
        <button type="button" class="atlas-action-btn" title="定位此刻所在界域与落点" @click.stop="flyToCurrent()">
          定位所在
        </button>
        <button type="button" class="atlas-action-btn is-primary" title="下钻查看当前局域风物画卷" @click.stop="emit('drill-local')">
          下钻局域
        </button>
      </div>
      <div class="zoom-stack" role="group" aria-label="山海无拘缩放控制">
        <button type="button" class="zoom-btn" title="放大展开宗门与关津细部" @click.stop="zoomBy(1.32)">+</button>
        <button type="button" class="zoom-btn zoom-reset" title="四海环抱全景复位 (0.88x)" @click.stop="resetFourSeasOverview()">全景</button>
        <button type="button" class="zoom-btn" title="缩小查看四海全览" @click.stop="zoomBy(1 / 1.32)">−</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, watch } from 'vue';
import {
  drawBranchingRiver,
  drawCartographicScrollFrame,
  drawCompassRose,
  drawDomainBorders,
  drawInkForestClusters,
  drawInkRidgePeak,
  drawOceanWaveMotifs,
  drawRouteTrack,
  drawTerritoryAura,
  hash2d,
  resolveMapPalette,
  type CosmosPlane,
  type MapPalette,
  type ScrollStylePreset,
} from '../map/cartography-brushes';
import { drawLandmarkGlyph } from '../map/landmark-glyphs';
import type { MapNodeIntelligence } from '../map/map-intelligence';
import { disposeTerrainCache, ensureBakedTerrain } from '../map/terrain-baker';
import {
  evalPlaneHeight,
  getPlaneAtlas,
  type WorldPoi,
  type WorldSpecialFeature,
} from '../map/world-geography';
import { useThemeStore } from '../store';

const MIN_WORLD_ZOOM = 0.72;
const MAX_WORLD_ZOOM = 3.6;
const V4_WORLD_SCALE_K = 3200 / 1920; // 5 / 3

const PLANE_TABS: ReadonlyArray<{ id: CosmosPlane; label: string }> = [
  { id: 'sky', label: '苍穹九霄' },
  { id: 'surface', label: '山海表界' },
  { id: 'subterranean', label: '九渊地脉' },
  { id: 'underworld', label: '九泉幽界' },
];

const PLANE_SEAL_TEXT: Record<CosmosPlane, readonly [string, string]> = {
  sky: ['九霄', '星图'],
  surface: ['四海', '坤舆'],
  subterranean: ['九渊', '地脉'],
  underworld: ['九泉', '幽志'],
};

const SNOWLINE_BEACONS: ReadonlyArray<readonly [number, number]> = [
  [Math.round(932 * V4_WORLD_SCALE_K), Math.round(514 * V4_WORLD_SCALE_K)],
  [Math.round(964 * V4_WORLD_SCALE_K), Math.round(496 * V4_WORLD_SCALE_K)],
  [Math.round(998 * V4_WORLD_SCALE_K), Math.round(478 * V4_WORLD_SCALE_K)],
  [Math.round(1032 * V4_WORLD_SCALE_K), Math.round(462 * V4_WORLD_SCALE_K)],
  [Math.round(1066 * V4_WORLD_SCALE_K), Math.round(448 * V4_WORLD_SCALE_K)],
];

const ZHURI_CALDERA_POS: readonly [number, number] = [
  Math.round(1098 * V4_WORLD_SCALE_K),
  Math.round(1164 * V4_WORLD_SCALE_K),
];

const props = withDefaults(
  defineProps<{
    plane: CosmosPlane;
    currentPlane: CosmosPlane;
    currentPoiId?: string;
    pois: WorldPoi[];
    intelligenceMap: Record<string, MapNodeIntelligence>;
    selectedPoiId: string;
    scrollPreset?: ScrollStylePreset;
    showLights?: boolean;
    showWaterCycle?: boolean;
    showTransitArrays?: boolean;
    showFactionTerritories?: boolean;
  }>(),
  {
    currentPoiId: '',
    scrollPreset: 'auto',
    showLights: true,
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
  (event: 'update:showLights', value: boolean): void;
  (event: 'select-poi', poiId: string): void;
  (event: 'drill-local'): void;
}>();

const themeStore = useThemeStore();
const stageRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const atlas = computed(() => getPlaneAtlas(props.plane));
const palette = computed<MapPalette>(() =>
  resolveMapPalette(themeStore.currentTheme, {
    plane: props.plane,
    scrollPreset: props.scrollPreset,
  }),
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
    '--atlas-plaque-active-fg': pal.isDark ? '#18120a' : '#fff9ef',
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
  // 严格使用 Math.min(w / width, h / height)：1.0x / 默认 0.96x 时 3200×2400 四海大洋边缘 100% 完整落入画框
  const fitScale = Math.min(w / Math.max(1, atlas.value.width), h / Math.max(1, atlas.value.height));
  const s = fitScale * cam.zoom;
  const ox = w * 0.5 - cam.cx * s;
  const oy = h * 0.5 - cam.cy * s;
  return { w, h, s, ox, oy, fitScale };
});

const lodBadgeText = computed(() => {
  const z = cam.zoom;
  const tier = z < 1.38 ? 'LOD1 · 四海大势' : z < 2.25 ? 'LOD2 · 诸洲宗门' : 'LOD3 · 关津古驿';
  return `${z.toFixed(2)}x · ${tier}`;
});

const scaleRuler = computed(() => {
  const { s } = transformState.value;
  const barPx = Math.round(Math.max(48, Math.min(102, 260 * s)));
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
  if (poi.lod === 2 && cam.zoom >= 1.38) return true;
  if (poi.lod === 3 && cam.zoom >= 2.25) return true;
  return false;
}

interface ExpandedPin {
  poi: WorldPoi;
  sx: number;
  sy: number;
  pinX: number;
  pinY: number;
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

const PIN_LAYER_INSET = 13;

const expandedPins = computed<ExpandedPin[]>(() => {
  if (viewport.width <= 0 || viewport.height <= 0) return [];
  const { w, h, s, ox, oy } = transformState.value;
  const isNarrow = w < 520;
  const candidates: Array<ExpandedPin & { priority: number; estW: number; estH: number }> = [];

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

    // 窄屏下避开顶部悬浮工具栏区与底部比例尺/缩放按钮区（仅允许选中书签突破）
    if (isNarrow && !isSelected && (sy < 66 || sy > h - 56)) continue;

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
    const charW = isNarrow ? 10 : 11;
    const estW = Math.min(
      154,
      30 + poi.shortName.length * charW + (companionName ? companionName.length * 10 + 12 : 0) + (badgeCount > 0 ? 18 : 0),
    );
    const estH = isNarrow ? 21 : 23;
    const clampedSx = Math.round(
      Math.max(16 + estW * 0.5, Math.min(w - 16 - estW * 0.5, sx)),
    );

    candidates.push({
      poi,
      sx: clampedSx,
      sy,
      pinX: clampedSx - PIN_LAYER_INSET,
      pinY: sy + 14 - PIN_LAYER_INSET,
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
      estH,
    });
  }

  // 全视口宽度屏幕包围盒防重叠过滤：按 priority 排序，冲突时轻推 ±18px，仍冲突且非选中/当前则暂缓展开保留星针
  if (candidates.length <= 1) return candidates;
  candidates.sort((a, b) => b.priority - a.priority);
  const accepted: ExpandedPin[] = [];
  const boxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const innerW = Math.max(1, w - PIN_LAYER_INSET * 2);
  const innerH = Math.max(1, h - PIN_LAYER_INSET * 2);
  const nudgeOffsets = [0, 18, -18];

  const makeBox = (cx: number, topY: number, estW: number, estH: number) => ({
    x0: cx - estW * 0.5 - 4,
    y0: topY - 2,
    x1: cx + estW * 0.5 + 4,
    y1: topY + estH + 2,
  });

  const hasOverlap = (box: { x0: number; y0: number; x1: number; y1: number }) =>
    boxes.some(b => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));

  for (const item of candidates) {
    const baseTop = item.sy + 14 - PIN_LAYER_INSET;
    const baseX = Math.max(item.estW * 0.5 + 4, Math.min(innerW - item.estW * 0.5 - 4, item.sx - PIN_LAYER_INSET));
    let placedBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
    let placedTop = baseTop;

    for (const dy of nudgeOffsets) {
      const tryTop = baseTop + dy;
      if (tryTop < 2 || tryTop + item.estH > innerH - 2) continue;
      if (isNarrow && !item.isSelected && (tryTop + PIN_LAYER_INSET < 66 || tryTop + item.estH + PIN_LAYER_INSET > h - 54)) {
        continue;
      }
      const tryBox = makeBox(baseX, tryTop, item.estW, item.estH);
      if (!hasOverlap(tryBox)) {
        placedBox = tryBox;
        placedTop = tryTop;
        break;
      }
    }

    if (placedBox) {
      item.pinX = Math.round(baseX);
      item.pinY = Math.round(placedTop);
      boxes.push(placedBox);
      accepted.push(item);
    } else if (item.isSelected || item.isCurrent) {
      const clampedTop = Math.max(2, Math.min(innerH - item.estH - 2, baseTop));
      item.pinX = Math.round(baseX);
      item.pinY = Math.round(clampedTop);
      boxes.push(makeBox(item.pinX, item.pinY, item.estW, item.estH));
      accepted.push(item);
    }
  }

  return accepted;
});

const expandedPinIdSet = computed<Set<string>>(() => new Set(expandedPins.value.map(p => p.poi.id)));

function drawSpecialFeature(
  ctx: CanvasRenderingContext2D,
  feat: WorldSpecialFeature,
  pal: MapPalette,
  v4InvS: number,
): void {
  const isDark = pal.isDark;
  const r = feat.radius ?? 110;

  if (feat.kind === 'vortex') {
    // 归墟大涡旋：温和墨蓝浅晕 + 4 臂旋涡水纹（绝不用荧光红青圆球）
    ctx.save();
    ctx.translate(feat.x, feat.y);
    const gxGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
    gxGrad.addColorStop(0, isDark ? 'rgba(64, 156, 178, 0.30)' : 'rgba(56, 112, 126, 0.22)');
    gxGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gxGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.waterTrack;
    ctx.lineWidth = 1.15 * v4InvS;
    for (let arm = 0; arm < 4; arm++) {
      ctx.beginPath();
      for (let k = 0; k < 24; k++) {
        const ang = arm * 1.57 + k * 0.24;
        const rad = 8 + k * (r / 25);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.56;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (feat.kind === 'water_tracks') {
    // 永夜海底水蓝仙轨
    ctx.save();
    ctx.strokeStyle = pal.waterTrack;
    ctx.lineWidth = 1.1 * v4InvS;
    ctx.setLineDash([6 * v4InvS, 4 * v4InvS]);
    const topX = feat.x;
    const topY = props.plane === 'surface' ? 160 : feat.y - 75;
    const botY = props.plane === 'surface' ? Math.round(198 * V4_WORLD_SCALE_K) : feat.y + 85;
    for (const dx of [-108, -40, 40, 108]) {
      ctx.beginPath();
      ctx.moveTo(topX + dx * 1.25, botY);
      ctx.quadraticCurveTo(topX + dx * 0.5, (topY + botY) * 0.5, topX + dx * 0.2, topY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  } else if (feat.kind === 'floes') {
    // 北冥冰海万载浮冰群（严格落于水域）
    ctx.save();
    ctx.strokeStyle = pal.iceStroke;
    ctx.fillStyle = isDark ? 'rgba(182, 212, 226, 0.16)' : 'rgba(250, 250, 246, 0.58)';
    ctx.lineWidth = 0.8 * v4InvS;
    const spanX = r * 2.1;
    const spanY = r * 0.36;
    for (let i = 0; i < 36; i++) {
      const fx = feat.x - spanX * 0.5 + hash2d(i, 3, 77) * spanX;
      const fy = feat.y - spanY * 0.5 + hash2d(i, 9, 89) * spanY;
      if (evalPlaneHeight(props.plane, fx, fy) > -0.02) continue;
      const fw = (7 + (i % 4) * 3.5) * V4_WORLD_SCALE_K;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + fw, fy - 2.2 * V4_WORLD_SCALE_K);
      ctx.lineTo(fx + fw * 0.72, fy + 4.5 * V4_WORLD_SCALE_K);
      ctx.lineTo(fx - 2 * V4_WORLD_SCALE_K, fy + 3 * V4_WORLD_SCALE_K);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (feat.kind === 'rift') {
    // 碎金渊海底剑峡（克制朱砂折裂，无荧光圆斑）
    const pts =
      feat.points && feat.points.length >= 2
        ? feat.points
        : [
            [feat.x - 14, feat.y - 82],
            [feat.x + 8, feat.y],
            [feat.x - 10, feat.y + 84],
          ];
    ctx.save();
    ctx.strokeStyle = pal.sealRed;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2.0 * v4InvS;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    ctx.restore();
  } else if (feat.kind === 'storm') {
    // 雷暴海紫电折线（严禁大面积荧光球）
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(196, 156, 246, 0.48)' : 'rgba(112, 76, 148, 0.40)';
    ctx.lineWidth = 1.05 * v4InvS;
    ctx.lineCap = 'round';
    const bolts: ReadonlyArray<readonly [number, number]> = [
      [feat.x - 62, feat.y - 44],
      [feat.x + 48, feat.y - 22],
      [feat.x - 24, feat.y + 52],
    ];
    for (const [rx, ry] of bolts) {
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 20, ry + 15);
      ctx.lineTo(rx + 7, ry + 25);
      ctx.lineTo(rx + 30, ry + 43);
      ctx.stroke();
    }
    ctx.restore();
  } else if (feat.kind === 'miasma') {
    drawTerritoryAura(ctx, feat.x, feat.y, r, 'miasma', pal, v4InvS);
  } else if (feat.kind === 'starfield') {
    drawTerritoryAura(ctx, feat.x, feat.y, r, 'sky', pal, v4InvS);
  } else if (feat.kind === 'void_hole') {
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(6, 5, 14, 0.72)' : 'rgba(42, 34, 54, 0.24)';
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.iconGold;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2 * v4InvS;
    ctx.setLineDash([5 * v4InvS, 4 * v4InvS]);
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(feat.x, feat.y, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (feat.kind === 'lava_sea') {
    ctx.save();
    ctx.strokeStyle = pal.sealRed;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.15 * v4InvS;
    ctx.setLineDash([6 * v4InvS, 4 * v4InvS]);
    for (const frac of [0.35, 0.64, 0.92]) {
      ctx.beginPath();
      ctx.arc(feat.x, feat.y, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (props.showLights) {
      const fg = ctx.createRadialGradient(feat.x, feat.y, 4, feat.x, feat.y, r * 0.55);
      fg.addColorStop(0, 'rgba(255, 186, 92, 0.32)');
      fg.addColorStop(1, 'rgba(224, 76, 44, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(feat.x, feat.y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (feat.kind === 'barrier' && feat.points && feat.points.length >= 2) {
    ctx.save();
    ctx.strokeStyle = pal.waterTrack;
    ctx.globalAlpha = 0.46;
    ctx.lineWidth = 1.8 * v4InvS;
    ctx.setLineDash([10 * v4InvS, 6 * v4InvS]);
    ctx.beginPath();
    feat.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawSurfaceMicroWonders(ctx: CanvasRenderingContext2D, pal: MapPalette, v4InvS: number): void {
  if (props.plane !== 'surface') return;

  // 雪线暖湾六座蓝焰灯塔克制微光
  if (props.showLights) {
    ctx.save();
    for (const [lx, ly] of SNOWLINE_BEACONS) {
      const g = ctx.createRadialGradient(lx, ly, 0.8, lx, ly, 13);
      g.addColorStop(0, 'rgba(156, 236, 255, 0.88)');
      g.addColorStop(1, 'rgba(84, 186, 228, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 铸日崖半沉海环形火山锻炉口
  const [cx, cy] = ZHURI_CALDERA_POS;
  ctx.save();
  ctx.strokeStyle = pal.sealRed;
  ctx.lineWidth = 1.3 * v4InvS;
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0.4, Math.PI * 1.9);
  ctx.stroke();
  if (props.showLights) {
    const fg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
    fg.addColorStop(0, 'rgba(255, 196, 98, 0.82)');
    fg.addColorStop(1, 'rgba(224, 76, 44, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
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
  const zoomInv = 1 / Math.pow(Math.max(MIN_WORLD_ZOOM, cam.zoom), 0.62);
  const v4InvS = V4_WORLD_SCALE_K * zoomInv;

  // 缩小至 < 1.0x 时无缝衔接四海深渊底色
  ctx.fillStyle = `rgb(${pal.seaOuter[0]}, ${pal.seaOuter[1]}, ${pal.seaOuter[2]})`;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);

  // Layer 1: V4 连续分形熟绢/玄漆高程与 4 道飞白水口排线离屏烘焙 (640×480 4:3 + 独立高程场缓存)
  // 废除旧版板块多边形 ctx.stroke() 鹅卵石硬框，海岸墨线由高程梯度自然烘焙
  const cacheKey = `world:${themeStore.currentThemeId}:${themeStore.currentTheme.mode}:${props.scrollPreset}:${props.plane}`;
  const fieldCacheKey = `world-field:${props.plane}:640x480`;
  const baked = ensureBakedTerrain({
    cacheKey,
    fieldCacheKey,
    plane: props.plane,
    sceneKind: 'world',
    evalHeight: (wx, wy) => evalPlaneHeight(props.plane, wx, wy),
    palette: pal,
    worldWidth: curAtlas.width,
    worldHeight: curAtlas.height,
    bakeWidth: 640,
    bakeHeight: 480,
  });
  if (baked) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(baked, 0, 0, curAtlas.width, curAtlas.height);
  }

  // Layer 2: 计里画方古经纬细格线
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.85 * v4InvS;
  for (let gx = 266; gx < curAtlas.width; gx += 266) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, curAtlas.height);
    ctx.stroke();
  }
  for (let gy = 266; gy < curAtlas.height; gy += 266) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(curAtlas.width, gy);
    ctx.stroke();
  }

  // Layer 3: 四海双罗经风花盘与远洋海涛双弧纹
  for (const compass of curAtlas.compassSpots) {
    drawCompassRose(ctx, compass.x, compass.y, compass.r, pal, v4InvS);
  }
  if (curAtlas.waveSpots.length > 0) {
    drawOceanWaveMotifs(ctx, curAtlas.waveSpots, pal, v4InvS);
  }

  // Layer 4: 四海与界域奇观（归墟大涡旋、水蓝仙轨、浮冰、蓝焰灯塔、碎金剑峡、雷暴电弧、铸日火口）
  for (const feat of curAtlas.features) {
    drawSpecialFeature(ctx, feat, pal, v4InvS);
  }
  drawSurfaceMicroWonders(ctx, pal, v4InvS);

  // Layer 5: 树状渐变干支流水系
  for (const riv of curAtlas.rivers) {
    const customWater =
      riv.style === 'lava'
        ? pal.fireLight
        : riv.style === 'underworld'
          ? pal.isDark
            ? 'rgba(130, 106, 174, 0.56)'
            : 'rgba(98, 86, 124, 0.52)'
          : undefined;
    drawBranchingRiver(ctx, riv.waypoints, riv.startWidth, riv.endWidth, pal, zoomInv, customWater);
  }

  // Layer 6: 宗门与敌对古卷细点划封疆线（零荧光圆斑）
  if (props.showFactionTerritories) {
    drawDomainBorders(ctx, curAtlas.domainBorders, pal, v4InvS);
    for (const poi of props.pois) {
      if (poi.plane !== props.plane) continue;
      const intel = props.intelligenceMap[poi.id];
      if (intel?.hostileAlert) {
        drawTerritoryAura(ctx, poi.x, poi.y, 92, 'hostile', pal, v4InvS);
      }
    }
  }

  // Layer 7: 太素水环与九野阵枢航线层
  if (props.showWaterCycle) {
    for (const seg of curAtlas.waterCycleLayer) {
      drawRouteTrack(ctx, seg.waypoints, 'water_cycle', pal, v4InvS, {
        alpha: seg.kind === 'water_drain' ? 0.54 : 0.76,
        showMilestones: seg.kind === 'water_return',
      });
    }
  }
  if (props.showTransitArrays) {
    for (const seg of curAtlas.transitArrayLayer) {
      const style =
        seg.kind === 'array_star'
          ? 'star_hub'
          : seg.kind === 'array_black'
            ? 'shadow_array'
            : 'official_array';
      drawRouteTrack(ctx, seg.waypoints, style, pal, v4InvS, {
        showMilestones: seg.kind === 'array_star',
      });
    }
  }

  // Layer 8: 水墨攒点林海与南炎百蛮热带雨林
  if (curAtlas.forests.length > 0) {
    drawInkForestClusters(
      ctx,
      curAtlas.forests,
      pal,
      v4InvS,
      (wx, wy) => evalPlaneHeight(props.plane, wx, wy) > 0.02,
    );
  }

  // Layer 9: 视口裁剪的 Y 序连绵不透明遮挡水墨群峰
  const viewX0 = (0 - ox) / s - 90;
  const viewX1 = (w - ox) / s + 90;
  const viewY0 = (0 - oy) / s - 90;
  const viewY1 = (h - oy) / s + 90;

  for (const pk of curAtlas.ridgePeaks) {
    if (pk.x < viewX0 || pk.x > viewX1 || pk.y < viewY0 || pk.y > viewY1) continue;
    drawInkRidgePeak(ctx, pk, pal, v4InvS);
  }

  ctx.restore();

  // Layer 10: 五域大陆与四海大洋书法大字注记（双线内框裁剪 + 窄屏自适应字号 + 避让左下朱砂印）
  const viewScale = Math.min(1, Math.max(0.52, w / 820));
  const hideMinorOuterOnNarrow = w < 500 && cam.zoom < 1.35;
  ctx.save();
  ctx.beginPath();
  ctx.rect(14, 14, Math.max(1, w - 28), Math.max(1, h - 28));
  ctx.clip();

  for (const ins of curAtlas.inscriptions) {
    if (ins.minZoom && cam.zoom < ins.minZoom) continue;
    if (hideMinorOuterOnNarrow && (ins.id === 'ins_outer_w' || ins.id === 'ins_outer_e' || ins.kind === 'subregion' || ins.kind === 'corridor' || ins.kind === 'hazard')) {
      continue;
    }
    const sx = ins.x * s + ox;
    const sy = ins.y * s + oy;
    if (sx < -160 || sx > w + 160 || sy < -50 || sy > h + 50) continue;
    // 避让左下角朱砂方印与比例尺区域
    if (sx < 64 && sy > h - 64) continue;

    let alpha = 1;
    if ((ins.kind === 'continent' || ins.kind === 'stratum') && cam.zoom > 2.35) {
      alpha = Math.max(0.2, 1 - (cam.zoom - 2.35) * 0.48);
    }
    const minFontPx = w < 500 ? 10 : 11;
    const fontPx = Math.max(minFontPx, Math.min(34, Math.round(ins.size * viewScale * Math.pow(cam.zoom, 0.32))));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${ins.kind === 'continent' || ins.kind === 'stratum' ? '700' : '600'} ${fontPx}px "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif`;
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
  ctx.restore();

  // Layer 11: 去圆币立体微缩地标 + 未展开远景古卷白底墨圈星针
  const visiblePinIds = expandedPinIdSet.value;
  for (const poi of props.pois) {
    if (poi.plane !== props.plane) continue;
    const sx = poi.x * s + ox;
    const sy = poi.y * s + oy;
    if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;

    const intel = props.intelligenceMap[poi.id];
    const isSelected = poi.id === props.selectedPoiId;
    const isCurrent = Boolean(props.currentPoiId && poi.id === props.currentPoiId);
    const expanded = visiblePinIds.has(poi.id) || isSelected || isCurrent;

    if (expanded) {
      drawLandmarkGlyph(
        ctx,
        poi.glyph,
        sx,
        sy,
        {
          scale: poi.lod === 1 || isSelected || isCurrent ? 1.02 : 0.88,
          selected: isSelected,
          current: isCurrent,
          hostile: Boolean(intel?.hostileAlert),
          hasTask: Boolean(intel && (intel.tasks.length > 0 || intel.domainTaskCount > 0)),
          hasCompanion: Boolean(intel && intel.companions.length > 0),
          showLights: props.showLights,
        },
        pal,
      );
    } else {
      // 未展开远景古卷圆点星针：白底墨圈细点，点击可平滑飞行放大展开
      const outerR = poi.lod === 2 ? 3.2 : 2.3;
      const ringCol =
        intel?.hostileAlert || poi.tone === 'crimson'
          ? pal.sealRed
          : pal.dotTown;

      ctx.save();
      if (intel && (intel.tasks.length > 0 || intel.companions.length > 0)) {
        ctx.strokeStyle = intel.hostileAlert ? pal.sealRed : pal.iconGold;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(sx, sy, outerR + 3.0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = pal.plaqueBg;
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(sx, sy, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ringCol;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Layer 12: 内外双线刻度皇舆画框与左下角朱砂方印（与比例尺左右错位排布，绝不叠字）
  drawCartographicScrollFrame(ctx, w, h, pal, {
    showHeaderPills: false,
    showSeal: true,
    sealLines: PLANE_SEAL_TEXT[props.plane],
    sealOffsetX: 18,
    sealOffsetY: h - 46,
    margin: 8,
  });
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
  const z = Math.max(MIN_WORLD_ZOOM, Math.min(MAX_WORLD_ZOOM, zoom));

  if (viewport.width <= 0 || viewport.height <= 0) {
    return {
      cx: Math.max(80, Math.min(cur.width - 80, cx)),
      cy: Math.max(60, Math.min(cur.height - 60, cy)),
      zoom: z,
    };
  }

  const w = viewport.width;
  const h = viewport.height;
  const fitScale = Math.min(w / Math.max(1, cur.width), h / Math.max(1, cur.height));
  const s = fitScale * z;
  const overflowX = Math.max(0, (cur.width * s - w) * 0.5) / s;
  const overflowY = Math.max(0, (cur.height * s - h) * 0.5) / s;
  const slackX = Math.min(cur.width * 0.16, 90 / Math.max(0.05, s));
  const slackY = Math.min(cur.height * 0.16, 70 / Math.max(0.05, s));
  const maxOffsetX = Math.min(cur.width * 0.48, overflowX + slackX);
  const maxOffsetY = Math.min(cur.height * 0.48, overflowY + slackY);
  const midX = cur.width * 0.5;
  const midY = cur.height * 0.5;

  return {
    cx: Math.max(midX - maxOffsetX, Math.min(midX + maxOffsetX, cx)),
    cy: Math.max(midY - maxOffsetY, Math.min(midY + maxOffsetY, cy)),
    zoom: z,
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
  const desiredZoom = minZoom ?? (poi.lod === 3 ? 2.6 : poi.lod === 2 ? 1.95 : Math.max(1.45, cam.zoom));
  const targetZoom = Math.min(MAX_WORLD_ZOOM, Math.max(cam.zoom, desiredZoom));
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
    const targetZoom = Math.min(MAX_WORLD_ZOOM, curPoi.lod === 3 ? 2.6 : 1.95);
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

function resetFourSeasOverview(): void {
  const cur = atlas.value;
  flyTo(cur.width * 0.5, cur.height * 0.5, 0.88);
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

  const wasExpanded = expandedPinIdSet.value.has(best.id);
  emit('select-poi', best.id);

  // 点击未展开远景星针平滑飞行并放大展开其细节
  if (!wasExpanded) {
    const targetZoom = best.lod === 3 ? 2.55 : Math.max(1.88, cam.zoom * 1.28);
    flyTo(best.x, best.y, Math.min(MAX_WORLD_ZOOM, Math.max(cam.zoom, targetZoom)));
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

  const nextZoom = Math.max(
    MIN_WORLD_ZOOM,
    Math.min(MAX_WORLD_ZOOM, cam.zoom * (e.deltaY < 0 ? 1.16 : 0.86)),
  );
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
  const clamped = clampWorldCamera(cam.cx, cam.cy, cam.zoom);
  cam.cx = clamped.cx;
  cam.cy = clamped.cy;
  cam.zoom = clamped.zoom;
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
    props.scrollPreset,
    props.showLights,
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
  resetFourSeasOverview,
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
  top: 16px;
  left: 16px;
  right: 16px;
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
  border-radius: 5px;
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
  border-radius: 3px;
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
  color: var(--atlas-plaque-active-fg);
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
  background: var(--atlas-plaque-active-fg);
}

.layer-toggle.is-on {
  border-color: var(--atlas-plaque-border);
  background: rgba(196, 162, 108, 0.18);
  color: var(--atlas-text-primary);
  font-weight: 600;
}

.lod-pill {
  padding: 2px 6px;
  border-radius: 3px;
  color: var(--atlas-text-secondary);
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: nowrap;
}

.pin-layer {
  pointer-events: none;
  position: absolute;
  inset: 13px;
  overflow: hidden;
}

/* 八角切边宋版小书签 */
.atlas-pin {
  pointer-events: auto;
  position: absolute;
  isolation: isolate;
  transform: translate(-50%, 0);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px 3px 4px;
  border: 0;
  background: var(--atlas-plaque-border);
  color: var(--atlas-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  clip-path: polygon(
    4px 0,
    calc(100% - 4px) 0,
    100% 4px,
    100% calc(100% - 4px),
    calc(100% - 4px) 100%,
    4px 100%,
    0 calc(100% - 4px),
    0 4px
  );
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.22));
  transition: transform 0.15s ease, background-color 0.15s ease, filter 0.15s ease;
}

.atlas-pin::before {
  content: '';
  position: absolute;
  inset: 1px;
  z-index: -1;
  background: var(--atlas-plaque-bg);
  clip-path: polygon(
    3.5px 0,
    calc(100% - 3.5px) 0,
    100% 3.5px,
    100% calc(100% - 3.5px),
    calc(100% - 3.5px) 100%,
    3.5px 100%,
    0 calc(100% - 3.5px),
    0 3.5px
  );
}

.atlas-pin:hover {
  transform: translate(-50%, -2px);
  z-index: 42 !important;
}

.atlas-pin.is-selected {
  background: var(--atlas-plaque-active);
  filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.34));
}

.atlas-pin.is-selected::before {
  inset: 1.5px;
}

.atlas-pin.is-selected .pin-name {
  font-weight: 700;
}

.pin-seal {
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border-radius: 1px;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;
  flex-shrink: 0;
}

.pin-seal.tone-jade {
  background: var(--atlas-jade);
  color: #fff9ef;
}

.pin-seal.tone-gold {
  background: var(--atlas-gold);
  color: #fff9ef;
}

.pin-seal.tone-crimson {
  background: var(--atlas-crimson);
  color: #fff9ef;
}

.pin-seal.tone-rose {
  background: var(--atlas-rose);
  color: #fff9ef;
}

.pin-seal.tone-violet {
  background: #7c58b6;
  color: #fff9ef;
}

.pin-companion {
  padding: 0 4px;
  border-radius: 2px;
  background: rgba(196, 98, 124, 0.2);
  color: var(--atlas-rose);
  font-size: 10px;
  font-weight: 600;
}

.pin-count {
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 2px;
  display: inline-grid;
  place-items: center;
  background: rgba(212, 166, 86, 0.24);
  color: var(--atlas-gold);
  font-size: 10px;
  font-weight: 700;
}

.pin-count.is-tracked {
  background: var(--atlas-gold);
  color: #fff9ef;
}

.atlas-scale-dock {
  pointer-events: none;
  position: absolute;
  left: 54px;
  bottom: 18px;
  z-index: 38;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: calc(100% - 220px);
}

.scale-ruler {
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 10.5px;
  line-height: 1.2;
  backdrop-filter: blur(4px);
  flex-shrink: 0;
}

.scale-label {
  display: block;
  margin-bottom: 2px;
}

.scale-bar {
  height: 4px;
  border-left: 1.5px solid var(--atlas-text-primary);
  border-right: 1.5px solid var(--atlas-text-primary);
  border-bottom: 1.5px solid var(--atlas-text-primary);
}

.plane-access-hint {
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid var(--atlas-plaque-border);
  background: var(--atlas-plaque-bg);
  color: var(--atlas-text-secondary);
  font-size: 10.5px;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(4px);
}

.atlas-controls {
  position: absolute;
  right: 18px;
  bottom: 18px;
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
  border-radius: 4px;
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
  opacity: 0.86;
}

.atlas-action-btn.is-primary {
  border-color: var(--atlas-plaque-active);
  color: var(--atlas-plaque-active);
  font-weight: 600;
}

.zoom-stack {
  display: flex;
  flex-direction: column;
  border-radius: 4px;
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
    top: 14px;
    left: 14px;
    right: 14px;
    gap: 3px;
  }

  .plane-switcher,
  .layer-toolbar {
    padding: 2px;
    gap: 2px;
    border-radius: 4px;
  }

  .plane-tab,
  .layer-toggle {
    padding: 2px 5px;
    font-size: 10px;
    line-height: 1.2;
  }

  .atlas-pin {
    font-size: 10px;
    padding: 2px 5px 2px 3px;
  }

  .atlas-scale-dock {
    left: 50px;
    bottom: 16px;
    max-width: calc(100% - 175px);
  }

  .atlas-controls {
    right: 14px;
    bottom: 16px;
    gap: 4px;
  }

  .atlas-action-btn {
    padding: 3px 6px;
    font-size: 10px;
  }
}
</style>
