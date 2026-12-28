<template>
  <div
    ref="stageRef"
    class="diorama-stage"
    :class="[`mode-${mode}`, { 'is-dragging': isDragging }]"
    :style="stageVars"
  >
    <canvas
      ref="canvasRef"
      class="diorama-canvas"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerCancel"
      @dblclick="handleCanvasDblClick"
      @wheel="handleWheel"
    ></canvas>

    <!-- 二十四山向堪舆罗经方位题签 -->
    <div class="compass-frame" aria-hidden="true">
      <div class="compass-row">
        <span>乾·西北</span>
        <span class="compass-center-text">{{ headerCaption }}</span>
        <span>艮·东北</span>
      </div>
      <div class="compass-row" :class="{ 'has-seal-offset': mode === 'expanded' }">
        <span>坤·西南</span>
        <span class="compass-center-text">{{ scene.biome.label }}</span>
        <span>巽·东南</span>
      </div>
    </div>

    <!-- 右上角宏观出境界碑 -->
    <div v-if="visibleMacroExits.length > 0" class="macro-exit-stack">
      <button
        v-for="ex in visibleMacroExits"
        :key="`${ex.domain}:${ex.viaNode}`"
        type="button"
        class="macro-exit-stele"
        :title="`出境前往【${ex.domain}】山海总图（经 ${ex.viaNode}）`"
        @click.stop="emit('open-macro-exit', { domain: ex.domain, viaNode: ex.viaNode })"
      >
        <span class="stele-arrow" aria-hidden="true">⇄</span>
        <span class="stele-copy">
          出境通往【{{ ex.domain }}】山海总图<small>（经 {{ ex.viaNode }}）</small>
        </span>
      </button>
    </div>

    <!-- 顶层八角切边宋版小书签浮层 -->
    <div class="plaque-layer">
      <button
        v-for="item in projectedPlaques"
        :key="item.node.id"
        type="button"
        class="diorama-plaque"
        :class="{
          'is-selected': item.isSelected,
          'is-current': item.node.isCurrent,
          'is-hostile': item.isHostile,
          'is-distant': item.node.hop === 'distant',
        }"
        :style="{
          left: `${item.sx}px`,
          top: `${item.sy + 14}px`,
          zIndex: item.zIndex,
        }"
        :title="item.tooltip"
        @click.stop="handlePlaqueClick(item.node)"
        @dblclick.stop="handlePlaqueDblClick(item.node)"
      >
        <span class="seal-stamp" :class="`tone-${item.sealTone}`">{{ item.sealChar }}</span>
        <span class="plaque-label">{{ item.node.shortName }}</span>
        <span v-if="item.companionName" class="companion-chip">{{ item.companionName }}</span>
        <span
          v-if="item.taskCount > 0"
          class="task-beacon"
          :class="{ 'is-tracked': item.hasTrackedTask }"
          :title="`关联任务 ${item.taskCount} 项`"
        ></span>
      </button>
    </div>

    <!-- 展开态右下悬浮无拘缩放器 (0.85x ~ 3.2x) -->
    <div v-if="mode === 'expanded'" class="zoom-controls" role="group" aria-label="局域缩放控制">
      <button type="button" class="zoom-btn" title="放大细览庭院山水" @click.stop="stepZoom(1.25)">+</button>
      <button type="button" class="zoom-btn zoom-reset" title="复位全览" @click.stop="resetCamera()">全览</button>
      <button type="button" class="zoom-btn" title="缩小" @click.stop="stepZoom(1 / 1.25)">−</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, watch } from 'vue';
import {
  drawCartographicScrollFrame,
  drawCityWallEnclosure,
  drawDomainBorders,
  drawEstateHouses,
  drawGroundedBridge,
  drawInkForestClusters,
  drawInkRidgePeak,
  drawRouteTrack,
  hash2d,
  resolveMapPalette,
  type CosmosPlane,
  type DomainBorderLoop,
  type MapPalette,
  type Point2D,
  type ScrollStylePreset,
} from '../map/cartography-brushes';
import { drawLandmarkGlyph } from '../map/landmark-glyphs';
import {
  evalLocalDioramaHeight,
  type LocalDioramaNode,
  type LocalDioramaScene,
} from '../map/local-diorama';
import type { MapNodeIntelligence } from '../map/map-intelligence';
import { disposeTerrainCache, ensureBakedTerrain } from '../map/terrain-baker';
import { useThemeStore } from '../store';

const MIN_LOCAL_ZOOM = 0.85;
const MAX_LOCAL_ZOOM = 3.2;

const props = withDefaults(
  defineProps<{
    scene: LocalDioramaScene;
    intelligenceMap: Record<string, MapNodeIntelligence>;
    selectedNodeId: string;
    mode?: 'compact' | 'expanded';
    scrollPreset?: ScrollStylePreset;
    showLights?: boolean;
  }>(),
  {
    mode: 'compact',
    scrollPreset: 'auto',
    showLights: true,
  },
);

const emit = defineEmits<{
  (event: 'select-node', nodeId: string): void;
  (event: 'quick-travel', nodeId: string): void;
  (event: 'open-macro-exit', payload: { domain: string; viaNode: string }): void;
}>();

const themeStore = useThemeStore();
const stageRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const viewport = reactive({ width: 0, height: 0 });
const cam = reactive({ x: 0, y: 0, zoom: 1 });
const isDragging = ref(false);

let resizeObserver: ResizeObserver | null = null;
let drawFrameId = 0;
let animFrameId = 0;
let pointerDown = false;
let pointerMoved = false;
let dragOriginX = 0;
let dragOriginY = 0;

const localPlane = computed<CosmosPlane>(() => {
  if (props.scene.biome.primary === 'underworld') return 'underworld';
  if (props.scene.biome.primary === 'cavern') return 'subterranean';
  return 'surface';
});

const palette = computed<MapPalette>(() =>
  resolveMapPalette(themeStore.currentTheme, {
    plane: localPlane.value,
    biome: props.scene.biome.primary,
    scrollPreset: props.scrollPreset,
  }),
);

const stageVars = computed(() => {
  const pal = palette.value;
  return {
    '--map-bg-outer': pal.bgOuter,
    '--map-frame-border': pal.frameBorder,
    '--map-frame-text': pal.frameText,
    '--map-plaque-bg': pal.plaqueBg,
    '--map-plaque-border': pal.plaqueBorder,
    '--map-plaque-active': pal.plaqueActive,
    '--map-text-primary': pal.textPrimary,
    '--map-text-secondary': pal.textSecondary,
    '--map-gold': pal.iconGold,
    '--map-jade': pal.iconJade,
    '--map-crimson': pal.iconCrimson,
    '--map-rose': pal.iconRose,
  } as Record<string, string>;
});

const headerCaption = computed(() => {
  if (props.mode === 'compact') {
    return props.scene.currentDomain
      ? `${props.scene.currentDomain} · ${props.scene.currentRegion}`
      : props.scene.currentRegion;
  }
  return props.scene.biome.atmosphereLine || props.scene.biome.label;
});

const localSealLines = computed<readonly [string, string]>(() => {
  const clean = props.scene.currentRegion.replace(/[^一-龥]/gu, '');
  const head = clean.slice(0, 2) || '风物';
  return [head, '地志'];
});

const visibleMacroExits = computed(() => props.scene.macroExits.slice(0, 2));

const transformState = computed(() => {
  const w = Math.max(1, viewport.width);
  const h = Math.max(1, viewport.height);
  const sw = Math.max(1, props.scene.width);
  const sh = Math.max(1, props.scene.height);
  const baseScale = Math.min(w / sw, h / sh);
  const zoom = props.mode === 'expanded' ? cam.zoom : 1;
  const s = baseScale * zoom;
  const ox = (w - sw * s) * 0.5 + (props.mode === 'expanded' ? cam.x : 0);
  const oy = (h - sh * s) * 0.5 + (props.mode === 'expanded' ? cam.y : 0);
  return { w, h, s, ox, oy };
});

interface ProjectedPlaque {
  node: LocalDioramaNode;
  sx: number;
  sy: number;
  isSelected: boolean;
  isHostile: boolean;
  sealChar: string;
  sealTone: string;
  companionName: string;
  taskCount: number;
  hasTrackedTask: boolean;
  zIndex: number;
  tooltip: string;
}

const projectedPlaques = computed<ProjectedPlaque[]>(() => {
  if (viewport.width <= 0 || viewport.height <= 0) return [];
  const { w, h, s, ox, oy } = transformState.value;
  const list: ProjectedPlaque[] = [];

  for (const node of props.scene.nodes) {
    const sx = Math.round(node.x * s + ox);
    const sy = Math.round(node.y * s + oy);
    if (sx < -90 || sx > w + 90 || sy < -45 || sy > h + 45) continue;

    const intel = props.intelligenceMap[node.id];
    const isSelected = node.id === props.selectedNodeId;
    const isHostile = Boolean(intel?.hostileAlert);
    const sealChar = isHostile && !node.isCurrent ? '缉' : node.seal;
    const sealTone = isHostile && !node.isCurrent ? 'crimson' : node.sealTone;
    const companionName = intel?.companions[0]?.name ?? '';
    const taskCount = intel?.tasks.length ?? 0;
    const hasTrackedTask = Boolean(intel?.hasTrackedTask);
    const zIndex = isSelected ? 36 : node.isCurrent ? 30 : isHostile ? 26 : 20;
    const hopHint =
      node.hop === 0
        ? '此刻所在'
        : node.hop === 1
          ? '1跳直达（双击可快捷动身）'
          : node.hop === 'distant'
            ? '同域远方已知'
            : `${node.hop}跳可达`;

    list.push({
      node,
      sx,
      sy,
      isSelected,
      isHostile,
      sealChar,
      sealTone,
      companionName,
      taskCount,
      hasTrackedTask,
      zIndex,
      tooltip: `${node.name} · ${hopHint} · 险 ${node.danger}`,
    });
  }
  return list;
});

function buildSelectedPathEdgeSet(): Set<string> {
  const edgeSet = new Set<string>();
  const selNode = props.scene.nodes.find(n => n.id === props.selectedNodeId);
  if (!selNode || selNode.shortestPath.length < 2) return edgeSet;
  for (let i = 0; i < selNode.shortestPath.length - 1; i++) {
    const a = selNode.shortestPath[i];
    const b = selNode.shortestPath[i + 1];
    edgeSet.add(a < b ? `${a}::${b}` : `${b}::${a}`);
  }
  return edgeSet;
}

function drawWeatherAtmosphere(ctx: CanvasRenderingContext2D, pal: MapPalette, invScale: number): void {
  const { width, height, terrain, biome } = props.scene;
  const isLight = !pal.isDark;

  if (terrain.moonPos) {
    const [mx, my] = terrain.moonPos;
    const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 68);
    halo.addColorStop(0, isLight ? 'rgba(232, 184, 92, 0.34)' : 'rgba(248, 236, 194, 0.24)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isLight ? 'rgba(236, 194, 112, 0.48)' : 'rgba(252, 242, 210, 0.62)';
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.fill();

    if (biome.primary === 'river') {
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(238, 200, 120, 0.38)' : 'rgba(250, 240, 206, 0.34)';
      ctx.lineWidth = 1.05 * invScale;
      for (let i = 0; i < 4; i++) {
        const ry = Math.min(height - 56, my + 122 + i * 11);
        const rw = 20 - i * 3.5;
        ctx.beginPath();
        ctx.moveTo(mx - rw, ry);
        ctx.lineTo(mx + rw, ry);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (biome.weatherMood === 'snow') {
    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.68)' : 'rgba(226, 244, 252, 0.28)';
    for (let i = 0; i < 38; i++) {
      const fx = hash2d(i, 3, 19) * width;
      const fy = hash2d(i, 7, 31) * height;
      const fr = 0.9 + hash2d(i, 11, 47) * 1.4;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.weatherMood === 'storm') {
    ctx.save();
    ctx.strokeStyle = pal.isDark ? 'rgba(196, 156, 246, 0.26)' : 'rgba(112, 76, 148, 0.22)';
    ctx.lineWidth = 0.85 * invScale;
    for (let i = 0; i < 18; i++) {
      const rx = hash2d(i, 5, 23) * width;
      const ry = hash2d(i, 13, 41) * height;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  } else if (biome.weatherMood === 'miasma') {
    const miasmaWash = ctx.createLinearGradient(0, height * 0.55, 0, height);
    miasmaWash.addColorStop(0, 'rgba(0, 0, 0, 0)');
    miasmaWash.addColorStop(1, pal.auraMiasma);
    ctx.fillStyle = miasmaWash;
    ctx.fillRect(0, 0, width, height);
  }
}

function renderScene(): void {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const w = Math.floor(viewport.width);
  const h = Math.floor(viewport.height);
  if (w <= 0 || h <= 0) {
    releaseCanvasMemory();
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
  const { s, ox, oy } = transformState.value;
  const activeZoom = props.mode === 'expanded' ? cam.zoom : 1;
  const invScale = 1 / Math.pow(Math.max(MIN_LOCAL_ZOOM, activeZoom), 0.62);

  // 外缘无缝衔接熟绢底色（沧海群岛衔接深海色）
  const outerCol = props.scene.biome.primary === 'archipelago' ? pal.seaDeep : pal.landPlain;
  ctx.fillStyle = `rgb(${outerCol[0]}, ${outerCol[1]}, ${outerCol[2]})`;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);

  const { width, height, terrain, nodes, edges } = props.scene;

  // 1. V4 连续分形山水庭院/水乡/冰渊/城郭熟绢底图离屏烘焙 (420×315 4:3 + 独立高程场缓存)
  const cacheKey = `local:${themeStore.currentThemeId}:${themeStore.currentTheme.mode}:${props.scrollPreset}:${props.scene.currentRegion}:${props.scene.biome.primary}`;
  const fieldCacheKey = `local-field:${props.scene.currentRegion}:${props.scene.biome.primary}:${props.scene.nodes.length}:420x315`;
  const baked = ensureBakedTerrain({
    cacheKey,
    fieldCacheKey,
    plane: localPlane.value,
    sceneKind: 'local',
    evalHeight: (wx, wy) => evalLocalDioramaHeight(props.scene, wx, wy),
    palette: pal,
    worldWidth: width,
    worldHeight: height,
    bakeWidth: 420,
    bakeHeight: 315,
  });
  if (baked) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(baked, 0, 0, width, height);
  }

  // 2. 计里画方古经纬细格
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.8 * invScale;
  for (let gx = 80; gx < width; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 80; gy < height; gy += 80) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // 3. 节令天象、云带、冰裂纹与彼岸花丛
  drawWeatherAtmosphere(ctx, pal, invScale);

  for (const band of terrain.clouds) {
    ctx.save();
    ctx.fillStyle = pal.cloudWash;
    ctx.beginPath();
    ctx.ellipse(band.x, band.y, band.rx, band.ry, band.rotation, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (terrain.iceCracks.length > 0) {
    ctx.save();
    ctx.strokeStyle = pal.iceStroke;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.15 * invScale;
    ctx.lineJoin = 'bevel';
    for (const crack of terrain.iceCracks) {
      if (crack.length < 2) continue;
      ctx.beginPath();
      crack.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
      ctx.stroke();
    }
    ctx.restore();
  }

  if (terrain.flowerPatches.length > 0) {
    ctx.save();
    ctx.fillStyle = pal.isDark ? 'rgba(212, 72, 86, 0.44)' : 'rgba(186, 52, 64, 0.36)';
    for (const patch of terrain.flowerPatches) {
      ctx.beginPath();
      ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. 皇都城垣与坡屋顶街坊院落群
  if (terrain.cityWall) {
    drawCityWallEnclosure(ctx, terrain.cityWall.polygon, pal, invScale);
  }
  if (terrain.houses.length > 0) {
    drawEstateHouses(ctx, terrain.houses, pal, invScale);
  }

  // 5. 高危与敌对细点划封疆警戒线（彻底废除荧光圆球）
  const borderLoops: DomainBorderLoop[] = [...terrain.domainBorders];
  const existingBorderIds = new Set(borderLoops.map(b => b.id ?? ''));
  for (const node of nodes) {
    const intel = props.intelligenceMap[node.id];
    const loopId = `local_border_${node.id}`;
    if (intel?.hostileAlert && !existingBorderIds.has(loopId)) {
      const rx = Math.max(56, node.plaqueWidth * 0.52);
      const ry = 44;
      borderLoops.push({
        id: loopId,
        tone: 'crimson',
        points: [
          [Math.round(node.x - rx), Math.round(node.y - ry * 0.45)],
          [Math.round(node.x), Math.round(node.y - ry)],
          [Math.round(node.x + rx), Math.round(node.y - ry * 0.4)],
          [Math.round(node.x + rx * 0.94), Math.round(node.y + ry * 0.95)],
          [Math.round(node.x), Math.round(node.y + ry * 1.1)],
          [Math.round(node.x - rx * 0.94), Math.round(node.y + ry * 0.9)],
        ],
      });
    }
  }
  if (borderLoops.length > 0) {
    drawDomainBorders(ctx, borderLoops, pal, invScale);
  }

  // 6. 灵脉通路与最短路径航迹
  const byId = new Map<string, LocalDioramaNode>(nodes.map(n => [n.id, n]));
  const selectedPathEdges = buildSelectedPathEdgeSet();

  for (const edge of edges) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue;
    const key = edge.from < edge.to ? `${edge.from}::${edge.to}` : `${edge.to}::${edge.from}`;
    const pts: Point2D[] = [[a.x, a.y], edge.controlPoint, [b.x, b.y]];

    if (selectedPathEdges.has(key)) {
      drawRouteTrack(ctx, pts, 'selected', pal, invScale);
    } else if (edge.kind === 'direct') {
      drawRouteTrack(ctx, pts, 'direct', pal, invScale);
    } else {
      drawRouteTrack(ctx, pts, 'indirect', pal, invScale, {
        alpha: edge.kind === 'distant' ? 0.52 : 0.86,
      });
    }
  }

  // 7. 踏实跨岸古桥
  for (const [bx1, by1, bx2, by2] of terrain.bridges) {
    drawGroundedBridge(ctx, bx1, by1, bx2, by2, pal, invScale);
  }

  // 8. 水墨攒点竹林与山水林簇
  if (terrain.forests.length > 0) {
    drawInkForestClusters(
      ctx,
      terrain.forests,
      pal,
      invScale,
      (wx, wy) => evalLocalDioramaHeight(props.scene, wx, wy) > 0.02,
    );
  }

  // 9. Y 序不透明遮挡远山云岭连绵水墨山峰
  for (const pk of terrain.ridgePeaks) {
    drawInkRidgePeak(ctx, pk, pal, invScale);
  }

  // 10. 淡雅山水风物书法暗铭
  if (terrain.watermarks.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const wm of terrain.watermarks) {
      ctx.fillStyle = wm.kind === 'water' ? pal.wmSea : pal.wmContinent;
      ctx.font = `700 ${wm.kind === 'water' ? 19 : 21}px "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif`;
      ctx.fillText(wm.text, wm.x, wm.y);
    }
    ctx.restore();
  }

  ctx.restore();

  // 11. 屏空间去圆币立体古建与奇观微雕（任意缩放下保持锐利笔触与灯火点睛）
  const glyphScale = props.mode === 'expanded' ? 1.08 : 0.94;
  for (const node of nodes) {
    const sx = node.x * s + ox;
    const sy = node.y * s + oy;
    if (sx < -48 || sx > w + 48 || sy < -48 || sy > h + 48) continue;

    const intel = props.intelligenceMap[node.id];
    drawLandmarkGlyph(
      ctx,
      node.glyph,
      sx,
      sy,
      {
        scale: glyphScale,
        selected: node.id === props.selectedNodeId,
        current: node.isCurrent,
        hostile: Boolean(intel?.hostileAlert),
        hasTask: Boolean(intel && intel.tasks.length > 0),
        hasCompanion: Boolean(intel && intel.companions.length > 0),
        muted: node.hop === 'distant',
        showLights: props.showLights,
      },
      pal,
    );
  }

  // 12. 内外双线刻度古卷画框（展开态附左下角朱砂地志方印）
  drawCartographicScrollFrame(ctx, w, h, pal, {
    showHeaderPills: false,
    showSeal: props.mode === 'expanded',
    sealLines: localSealLines.value,
    sealOffsetX: 18,
    sealOffsetY: h - 46,
    margin: 7,
  });
}

function scheduleRender(): void {
  const isHidden = typeof document !== 'undefined' && document.hidden;
  if (isHidden || (canvasRef.value && canvasRef.value.width === 0)) {
    if (drawFrameId) {
      cancelAnimationFrame(drawFrameId);
      drawFrameId = 0;
    }
    renderScene();
    return;
  }
  if (drawFrameId) return;
  drawFrameId = requestAnimationFrame(() => {
    drawFrameId = 0;
    renderScene();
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

function releaseCanvasMemory(): void {
  cancelAnimations();
  const canvas = canvasRef.value;
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
  disposeTerrainCache('local:');
  disposeTerrainCache('local-field:');
}

function clampExpandedCamera(tx: number, ty: number, tz: number): { x: number; y: number; zoom: number } {
  const zoom = Math.max(MIN_LOCAL_ZOOM, Math.min(MAX_LOCAL_ZOOM, tz));
  const w = Math.max(1, viewport.width);
  const h = Math.max(1, viewport.height);
  const sw = Math.max(1, props.scene.width);
  const sh = Math.max(1, props.scene.height);
  const baseScale = Math.min(w / sw, h / sh);
  const s = baseScale * zoom;
  const maxPanX = Math.max(56, (sw * s - w) * 0.5 + 88);
  const maxPanY = Math.max(48, (sh * s - h) * 0.5 + 72);
  return {
    x: Math.max(-maxPanX, Math.min(maxPanX, tx)),
    y: Math.max(-maxPanY, Math.min(maxPanY, ty)),
    zoom,
  };
}

function animateCameraTo(targetX: number, targetY: number, targetZoom: number): void {
  const clamped = clampExpandedCamera(targetX, targetY, targetZoom);
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
  const isHidden = typeof document !== 'undefined' && document.hidden;
  if (themeStore.preferences.reduceMotion || props.mode !== 'expanded' || isHidden) {
    cam.x = clamped.x;
    cam.y = clamped.y;
    cam.zoom = clamped.zoom;
    if (viewport.width > 0 && viewport.height > 0) {
      renderScene();
    }
    return;
  }
  const startX = cam.x;
  const startY = cam.y;
  const startZoom = cam.zoom;
  const t0 = performance.now();
  const duration = 280;

  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    const ease = 1 - Math.pow(1 - p, 3);
    cam.x = startX + (clamped.x - startX) * ease;
    cam.y = startY + (clamped.y - startY) * ease;
    cam.zoom = startZoom + (clamped.zoom - startZoom) * ease;
    scheduleRender();
    if (p < 1) {
      animFrameId = requestAnimationFrame(step);
    } else {
      animFrameId = 0;
    }
  };
  animFrameId = requestAnimationFrame(step);
}

function resetCamera(): void {
  animateCameraTo(0, 0, 1);
}

function focusNode(nodeId: string): void {
  const node = props.scene.nodes.find(n => n.id === nodeId);
  if (!node) return;
  if (props.mode !== 'expanded') {
    scheduleRender();
    return;
  }
  const w = Math.max(1, viewport.width);
  const h = Math.max(1, viewport.height);
  const baseScale = Math.min(w / Math.max(1, props.scene.width), h / Math.max(1, props.scene.height));
  const targetZoom = Math.min(MAX_LOCAL_ZOOM, Math.max(cam.zoom, 1.38));
  const s = baseScale * targetZoom;
  const targetX = w * 0.5 - node.x * s - (w - props.scene.width * s) * 0.5;
  const targetY = h * 0.5 - node.y * s - (h - props.scene.height * s) * 0.5;
  animateCameraTo(targetX, targetY, targetZoom);
}

function stepZoom(factor: number): void {
  if (props.mode !== 'expanded') return;
  animateCameraTo(cam.x * factor, cam.y * factor, cam.zoom * factor);
}

function hitTestNode(clientX: number, clientY: number): LocalDioramaNode | null {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const mx = clientX - rect.left;
  const my = clientY - rect.top;
  const { s, ox, oy } = transformState.value;

  let best: LocalDioramaNode | null = null;
  let bestDist = 22;
  for (const node of props.scene.nodes) {
    const sx = node.x * s + ox;
    const sy = node.y * s + oy;
    const d = Math.hypot(mx - sx, my - sy);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

function handlePointerDown(e: PointerEvent): void {
  if (props.mode !== 'expanded') return;
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = 0;
  }
  pointerDown = true;
  pointerMoved = false;
  isDragging.value = true;
  dragOriginX = e.clientX - cam.x;
  dragOriginY = e.clientY - cam.y;
  canvasRef.value?.setPointerCapture?.(e.pointerId);
}

function handlePointerMove(e: PointerEvent): void {
  if (!pointerDown || props.mode !== 'expanded') return;
  const nx = e.clientX - dragOriginX;
  const ny = e.clientY - dragOriginY;
  if (Math.hypot(nx - cam.x, ny - cam.y) > 3) {
    pointerMoved = true;
  }
  const clamped = clampExpandedCamera(nx, ny, cam.zoom);
  cam.x = clamped.x;
  cam.y = clamped.y;
  scheduleRender();
}

function handlePointerUp(e: PointerEvent): void {
  const wasDragging = pointerDown;
  const didMove = pointerMoved;
  pointerDown = false;
  pointerMoved = false;
  isDragging.value = false;
  if (wasDragging) {
    canvasRef.value?.releasePointerCapture?.(e.pointerId);
  }
  if (!didMove) {
    const hit = hitTestNode(e.clientX, e.clientY);
    if (hit) {
      emit('select-node', hit.id);
    }
  }
}

function handlePointerCancel(): void {
  pointerDown = false;
  pointerMoved = false;
  isDragging.value = false;
}

function handleCanvasDblClick(e: MouseEvent): void {
  const hit = hitTestNode(e.clientX, e.clientY);
  if (hit && hit.hop === 1) {
    emit('quick-travel', hit.id);
  }
}

function handleWheel(e: WheelEvent): void {
  if (props.mode !== 'expanded') return;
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

  const { s: oldS, ox: oldOx, oy: oldOy, w, h } = transformState.value;
  const wx = (mx - oldOx) / oldS;
  const wy = (my - oldOy) / oldS;

  const factor = e.deltaY < 0 ? 1.15 : 0.87;
  const nextZoom = Math.max(MIN_LOCAL_ZOOM, Math.min(MAX_LOCAL_ZOOM, cam.zoom * factor));
  const baseScale = Math.min(w / Math.max(1, props.scene.width), h / Math.max(1, props.scene.height));
  const newS = baseScale * nextZoom;
  const nextX = mx - wx * newS - (w - props.scene.width * newS) * 0.5;
  const nextY = my - wy * newS - (h - props.scene.height * newS) * 0.5;

  const clamped = clampExpandedCamera(nextX, nextY, nextZoom);
  cam.x = clamped.x;
  cam.y = clamped.y;
  cam.zoom = clamped.zoom;
  scheduleRender();
}

function handlePlaqueClick(node: LocalDioramaNode): void {
  emit('select-node', node.id);
}

function handlePlaqueDblClick(node: LocalDioramaNode): void {
  if (node.hop === 1) {
    emit('quick-travel', node.id);
  }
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
    releaseCanvasMemory();
    return;
  }
  const needsImmediatePaint =
    viewport.width === 0 ||
    viewport.height === 0 ||
    !canvasRef.value ||
    canvasRef.value.width === 0;
  viewport.width = nextW;
  viewport.height = nextH;
  if (props.mode === 'expanded') {
    const clamped = clampExpandedCamera(cam.x, cam.y, cam.zoom);
    cam.x = clamped.x;
    cam.y = clamped.y;
    cam.zoom = clamped.zoom;
  }
  if (needsImmediatePaint) {
    renderScene();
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
  releaseCanvasMemory();
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  releaseCanvasMemory();
});

watch(
  () => [
    props.scene,
    props.intelligenceMap,
    props.selectedNodeId,
    props.mode,
    props.scrollPreset,
    props.showLights,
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
  resetCamera,
  focusNode,
});
</script>

<style scoped>
.diorama-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  background: var(--map-bg-outer);
  border-radius: inherit;
}

.diorama-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

.diorama-stage.mode-expanded .diorama-canvas {
  cursor: grab;
}

.diorama-stage.mode-expanded.is-dragging .diorama-canvas {
  cursor: grabbing;
}

.compass-frame {
  pointer-events: none;
  position: absolute;
  inset: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 2px 6px;
  color: var(--map-frame-text);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', 'STSong', serif;
  font-size: 11px;
  line-height: 1.2;
}

.compass-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  opacity: 0.78;
}

.compass-row.has-seal-offset {
  padding-left: 36px;
}

.compass-center-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 60%;
  text-align: center;
}

.macro-exit-stack {
  position: absolute;
  top: 34px;
  right: 18px;
  z-index: 38;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  max-width: calc(100% - 36px);
}

.diorama-stage.mode-compact .macro-exit-stack {
  top: 30px;
  right: 16px;
}

.macro-exit-stele {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px dashed var(--map-plaque-active);
  background: var(--map-plaque-bg);
  color: var(--map-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.macro-exit-stele:hover {
  transform: translateY(-1px);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.24);
}

.stele-arrow {
  color: var(--map-gold);
  font-weight: 700;
  flex-shrink: 0;
}

.stele-copy {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stele-copy small {
  color: var(--map-text-secondary);
  font-size: 10px;
}

.plaque-layer {
  pointer-events: none;
  position: absolute;
  inset: 0;
  overflow: hidden;
}

/* 八角切边宋版小书签 */
.diorama-plaque {
  pointer-events: auto;
  position: absolute;
  isolation: isolate;
  transform: translate(-50%, 0);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px 3px 4px;
  border: 0;
  background: var(--map-plaque-border);
  color: var(--map-text-primary);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: 11.5px;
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
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
  transition: transform 0.15s ease, background-color 0.15s ease, filter 0.15s ease;
}

.diorama-plaque::before {
  content: '';
  position: absolute;
  inset: 1px;
  z-index: -1;
  background: var(--map-plaque-bg);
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

.diorama-plaque:hover {
  transform: translate(-50%, -2px);
  z-index: 42 !important;
}

.diorama-plaque.is-selected {
  background: var(--map-plaque-active);
  filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.3));
}

.diorama-plaque.is-selected::before {
  inset: 1.5px;
}

.diorama-plaque.is-distant {
  opacity: 0.78;
}

.diorama-plaque.is-selected .plaque-label {
  font-weight: 700;
}

.seal-stamp {
  display: inline-grid;
  place-items: center;
  width: 15px;
  height: 15px;
  border-radius: 1px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  flex-shrink: 0;
}

.seal-stamp.tone-jade {
  background: var(--map-jade);
  color: #fff9ef;
}

.seal-stamp.tone-gold {
  background: var(--map-gold);
  color: #fff9ef;
}

.seal-stamp.tone-crimson {
  background: var(--map-crimson);
  color: #fff9ef;
}

.seal-stamp.tone-rose {
  background: var(--map-rose);
  color: #fff9ef;
}

.seal-stamp.tone-violet {
  background: #7c58b6;
  color: #fff9ef;
}

.companion-chip {
  padding: 0 4px;
  border-radius: 2px;
  background: rgba(196, 98, 124, 0.2);
  color: var(--map-rose);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
}

.task-beacon {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--map-gold);
  flex-shrink: 0;
}

.task-beacon.is-tracked {
  box-shadow: 0 0 0 2px rgba(236, 186, 98, 0.36);
}

.zoom-controls {
  position: absolute;
  right: 18px;
  bottom: 34px;
  z-index: 38;
  display: flex;
  flex-direction: column;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--map-plaque-border);
  background: var(--map-plaque-bg);
  backdrop-filter: blur(4px);
}

.zoom-btn {
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: var(--map-text-primary);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
}

.zoom-btn:hover {
  opacity: 0.78;
}

.zoom-reset {
  border-top: 1px solid var(--map-plaque-border);
  border-bottom: 1px solid var(--map-plaque-border);
  font-size: 11px;
  font-weight: 500;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
}

@media (max-width: 560px) {
  .diorama-plaque {
    font-size: 10.5px;
    padding: 2px 6px 2px 3px;
  }

  .macro-exit-stele small {
    display: none;
  }
}
</style>
