import {
  fbm2d,
  hash2d,
  valueNoise2d,
  type CosmosPlane,
  type MapPalette,
  type Point2D,
  type RGB,
} from './cartography-brushes';

export interface TerrainBakePlate {
  id: string;
  biome: string;
  poly: ReadonlyArray<Point2D>;
}

export interface PreparedPlateBox {
  id: string;
  biome: string;
  poly: ReadonlyArray<Point2D>;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface SignedDistanceSample {
  distance: number;
  biome: string;
}

export interface TerrainBakeOptions {
  /** Cache invalidation key, e.g. `${themeId}:${mode}:${plane}` */
  cacheKey: string;
  plane: CosmosPlane;
  plates: ReadonlyArray<TerrainBakePlate>;
  palette: MapPalette;
  /** Logical world width in world units (default 3200) */
  worldWidth?: number;
  /** Logical world height in world units (default 2000) */
  worldHeight?: number;
  /** Offscreen bake canvas width in pixels (default 640) */
  bakeWidth?: number;
  /** Offscreen bake canvas height in pixels (default 400) */
  bakeHeight?: number;
  /** AABB bounding-box expansion in world units (default 120) */
  aabbPadding?: number;
}

const DEFAULT_WORLD_W = 3200;
const DEFAULT_WORLD_H = 2000;
const DEFAULT_BAKE_W = 640;
const DEFAULT_BAKE_H = 400;
const DEFAULT_AABB_PADDING = 120;
const COAST_RIPPLE_RINGS = [12, 30, 54, 82] as const;

let cachedTerrainCanvas: HTMLCanvasElement | null = null;
let cachedTerrainKey = '';
let cachedBakeWidth = 0;
let cachedBakeHeight = 0;

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Exact signed distance from a point to a closed polygon:
 * negative inside the polygon (inland depth), positive outside (offshore distance).
 */
export function pointToPolygonSignedDistance(px: number, py: number, poly: ReadonlyArray<Point2D>): number {
  const len = poly.length;
  if (len < 3) return 9999;

  let inside = false;
  let minDistSq = Infinity;

  for (let i = 0, j = len - 1; i < len; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-7) + xi) {
      inside = !inside;
    }

    const vx = xj - xi;
    const vy = yj - yi;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((px - xi) * vx + (py - yi) * vy) / lenSq));
    const dx = px - (xi + t * vx);
    const dy = py - (yi + t * vy);
    const dSq = dx * dx + dy * dy;
    if (dSq < minDistSq) {
      minDistSq = dSq;
    }
  }

  return (inside ? -1 : 1) * Math.sqrt(minDistSq);
}

/**
 * Pre-computes padded AABB bounding boxes (default +120 world units on each side)
 * to skip ~85% of irrelevant polygon distance checks during SDF terrain baking.
 */
export function preparePlateBoxes(
  plates: ReadonlyArray<TerrainBakePlate>,
  padding = DEFAULT_AABB_PADDING,
): PreparedPlateBox[] {
  const boxes: PreparedPlateBox[] = [];
  for (let i = 0; i < plates.length; i++) {
    const plate = plates[i];
    if (plate.poly.length < 3) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let p = 0; p < plate.poly.length; p++) {
      const [x, y] = plate.poly[p];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    boxes.push({
      id: plate.id,
      biome: plate.biome,
      poly: plate.poly,
      minX: minX - padding,
      minY: minY - padding,
      maxX: maxX + padding,
      maxY: maxY + padding,
    });
  }
  return boxes;
}

/**
 * AABB-accelerated signed distance query against all terrain plates.
 */
export function signedDistanceToPlates(
  wx: number,
  wy: number,
  boxes: ReadonlyArray<PreparedPlateBox>,
): SignedDistanceSample {
  let minD = 999;
  let hitBiome = 'central';

  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k];
    if (wx < b.minX || wx > b.maxX || wy < b.minY || wy > b.maxY) {
      continue;
    }
    const dist = pointToPolygonSignedDistance(wx, wy, b.poly);
    if (dist < minD) {
      minD = dist;
      hitBiome = b.biome;
    }
  }

  return { distance: minD, biome: hitBiome };
}

function selectBiomeHighColor(biome: string, pal: MapPalette): RGB {
  switch (biome) {
    case 'ice':
      return pal.landIce;
    case 'west':
      return pal.landWest;
    case 'south':
      return pal.landSouth;
    case 'east':
      return pal.landEast;
    case 'north':
      return pal.landNorth;
    case 'volcano':
      return pal.landVolcano;
    default:
      return pal.landMid;
  }
}

function applyDryBrushRipples(
  r: number,
  g: number,
  b: number,
  minD: number,
  wx: number,
  wy: number,
  n2: number,
  rippleColor: RGB,
  ringScale: number,
): [number, number, number] {
  const maxRingReach = 95 * ringScale;
  if (minD >= maxRingReach) return [r, g, b];

  const halfBand = 3.6 * ringScale;
  const perturb = (n2 - 0.5) * 7 * ringScale;
  const noiseFreq = 0.03 / Math.max(0.25, ringScale);

  for (let ri = 0; ri < COAST_RIPPLE_RINGS.length; ri++) {
    const target = COAST_RIPPLE_RINGS[ri] * ringScale + perturb;
    const diff = Math.abs(minD - target);
    if (diff < halfBand) {
      const dryBrushNoise = valueNoise2d(wx * noiseFreq + ri * 7, wy * noiseFreq, 41 + ri);
      if (dryBrushNoise > 0.23) {
        const alpha = (1 - diff / halfBand) * (0.42 - ri * 0.08);
        r = r * (1 - alpha) + rippleColor[0] * alpha;
        g = g * (1 - alpha) + rippleColor[1] * alpha;
        b = b * (1 - alpha) + rippleColor[2] * alpha;
      }
    }
  }
  return [r, g, b];
}

function bakePixelBuffer(
  data: Uint8ClampedArray,
  bw: number,
  bh: number,
  worldW: number,
  worldH: number,
  plane: CosmosPlane,
  boxes: ReadonlyArray<PreparedPlateBox>,
  pal: MapPalette,
): void {
  const stepX = worldW / bw;
  const stepY = worldH / bh;
  const ringScale = worldW / DEFAULT_WORLD_W;
  const isLight = pal.mode === 'light';
  const freq1 = 0.006 / Math.max(0.25, ringScale);
  const freq2 = 0.022 / Math.max(0.25, ringScale);

  for (let py = 0; py < bh; py++) {
    const wy = (py + 0.5) * stepY;
    const ny = wy / worldH;

    for (let px = 0; px < bw; px++) {
      const wx = (px + 0.5) * stepX;
      const nx = wx / worldW;

      const sample = signedDistanceToPlates(wx, wy, boxes);
      const minD = sample.distance;
      const biome = sample.biome;

      const n1 = fbm2d(wx * freq1, wy * freq1, 3, 3);
      const n2 = fbm2d(wx * freq2, wy * freq2, 19, 3);
      const paperGrain = (hash2d(px, py, 7) - 0.5) * (isLight ? 9 : 7.5);

      let r: number;
      let g: number;
      let b: number;

      if (minD <= 0) {
        // Inside landmass / celestial cloud-isle / subterranean stratum / underworld bank
        const depth = Math.min(1, -minD / (130 * ringScale));
        const elev = Math.min(1, depth * 0.65 + n1 * 0.55);
        const low = pal.landLow;
        const high = selectBiomeHighColor(biome, pal);
        const t = biome === 'ice' ? 0.82 : Math.min(1, Math.max(0, (elev - 0.25) * 1.35));

        r = low[0] + (high[0] - low[0]) * t;
        g = low[1] + (high[1] - low[1]) * t;
        b = low[2] + (high[2] - low[2]) * t;

        // Subtle ink elevation contours (微细等高水墨暗纹)
        const contour = Math.abs(((elev * 5.5) % 1) - 0.5);
        if (contour < 0.045 && depth > 0.16) {
          const cMix = isLight ? 0.1 : 0.12;
          r = r * (1 - cMix) + pal.ripple[0] * cMix;
          g = g * (1 - cMix) + pal.ripple[1] * cMix;
          b = b * (1 - cMix) + pal.ripple[2] * cMix;
        }
      } else {
        // Outside plates: Ocean / Celestial Sky-Cloud Sea / Subterranean Chasm / Underworld Void
        const shelf = Math.exp(-minD / (115 * ringScale));
        const edgeDist = Math.hypot((nx - 0.5) / 0.455, (ny - 0.49) / 0.46);
        const outerMix = Math.min(1, Math.max(0, (edgeDist - 0.72) * 2.2));

        let baseR = pal.seaDeep[0] * (1 - outerMix) + pal.seaOuter[0] * outerMix;
        let baseG = pal.seaDeep[1] * (1 - outerMix) + pal.seaOuter[1] * outerMix;
        let baseB = pal.seaDeep[2] * (1 - outerMix) + pal.seaOuter[2] * outerMix;

        // Plane-specific ambient layering across the open expanse
        if (plane === 'sky') {
          // Three arched celestial altitude strata (上霄/中霄/下霄) + cloud sea billows
          const bandWave = Math.sin(nx * Math.PI) * 0.06;
          const alt = ny + bandWave;
          const cloudBillow = fbm2d(wx * freq1 * 1.5, wy * freq1 * 2.4, 67, 3);
          const lowerCloud = Math.max(0, (alt - 0.58) * 2.1) * cloudBillow * 0.42;
          const upperMembrane = Math.max(0, (0.24 - alt) * 2.4) * 0.34;
          const skyLift = Math.min(0.55, lowerCloud + upperMembrane);
          const liftTone: RGB = isLight ? [252, 253, 255] : [132, 204, 236];
          baseR = baseR * (1 - skyLift) + liftTone[0] * skyLift;
          baseG = baseG * (1 - skyLift) + liftTone[1] * skyLift;
          baseB = baseB * (1 - skyLift) + liftTone[2] * skyLift;

          // Subtle starfield dust in upper & middle sky
          if (alt < 0.68 && hash2d(px, py, 97) > 0.9965) {
            const starBoost = isLight ? 24 : 95;
            baseR += starBoost;
            baseG += starBoost;
            baseB += starBoost * 1.1;
          }
        } else if (plane === 'subterranean') {
          // Three geological rock strata + deep-earth magma warmth in lower-right (无尽炎渊)
          const strata = Math.sin(ny * 24 + n1 * 3.4) * 0.5 + 0.5;
          const strataShade = (strata - 0.5) * (isLight ? 12 : 10);
          baseR += strataShade;
          baseG += strataShade * 0.92;
          baseB += strataShade * 0.85;

          const lavaDist = Math.hypot((nx - 0.78) / 0.36, (ny - 0.84) / 0.3);
          const lavaGlow = Math.max(0, 1 - lavaDist) * 0.42;
          if (lavaGlow > 0) {
            const ember: RGB = isLight ? [226, 136, 98] : [168, 62, 38];
            baseR = baseR * (1 - lavaGlow) + ember[0] * lavaGlow;
            baseG = baseG * (1 - lavaGlow) + ember[1] * lavaGlow;
            baseB = baseB * (1 - lavaGlow) + ember[2] * lavaGlow;
          }
        } else if (plane === 'underworld') {
          // Drifting lead-mercury yin mist bands across the collapsed underworld
          const mist = fbm2d(wx * freq1 * 1.35 + 12, wy * freq1 * 2.1, 83, 3);
          const mistStrength = Math.max(0, (mist - 0.45) * 0.55);
          const mistCol: RGB = isLight ? [242, 238, 246] : [86, 72, 112];
          baseR = baseR * (1 - mistStrength) + mistCol[0] * mistStrength;
          baseG = baseG * (1 - mistStrength) + mistCol[1] * mistStrength;
          baseB = baseB * (1 - mistStrength) + mistCol[2] * mistStrength;
        }

        const shelfMix = Math.min(1, shelf * 0.78 + n1 * 0.22);
        r = baseR + (pal.seaShallow[0] - baseR) * shelfMix;
        g = baseG + (pal.seaShallow[1] - baseG) * shelfMix;
        b = baseB + (pal.seaShallow[2] - baseB) * shelfMix;

        // 4 concentric dry-brush hand-painted ripples (rings = [12, 30, 54, 82], dryBrushNoise > 0.23)
        [r, g, b] = applyDryBrushRipples(r, g, b, minD, wx, wy, n2, pal.ripple, ringScale);
      }

      const idx = (py * bw + px) * 4;
      data[idx] = clampByte(r + paperGrain);
      data[idx + 1] = clampByte(g + paperGrain);
      data[idx + 2] = clampByte(b + paperGrain);
      data[idx + 3] = 255;
    }
  }
}

/**
 * Lazily bakes (or returns cached) offscreen SDF terrain elevation & 4-ring dry-brush
 * coastline ripple canvas (default 640 x 400 -> ~1.0 MB).
 * Re-bakes only when `cacheKey` (or dimensions) changes.
 * Returns `null` safely in non-DOM (Node / SSR) environments.
 */
export function ensureBakedTerrain(options: TerrainBakeOptions): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const bw = Math.max(16, Math.round(options.bakeWidth ?? DEFAULT_BAKE_W));
  const bh = Math.max(16, Math.round(options.bakeHeight ?? DEFAULT_BAKE_H));
  const worldW = Math.max(1, options.worldWidth ?? DEFAULT_WORLD_W);
  const worldH = Math.max(1, options.worldHeight ?? DEFAULT_WORLD_H);
  const padding = options.aabbPadding ?? DEFAULT_AABB_PADDING;

  if (
    cachedTerrainCanvas &&
    cachedTerrainKey === options.cacheKey &&
    cachedBakeWidth === bw &&
    cachedBakeHeight === bh
  ) {
    return cachedTerrainCanvas;
  }

  // Release any previous backing store cleanly before allocating or resizing
  if (cachedTerrainCanvas) {
    cachedTerrainCanvas.width = 0;
    cachedTerrainCanvas.height = 0;
    cachedTerrainCanvas = null;
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = bw;
  offscreen.height = bh;
  const octx = offscreen.getContext('2d');
  if (!octx) {
    offscreen.width = 0;
    offscreen.height = 0;
    return null;
  }

  const boxes = preparePlateBoxes(options.plates, padding);
  const img = octx.createImageData(bw, bh);
  bakePixelBuffer(img.data, bw, bh, worldW, worldH, options.plane, boxes, options.palette);
  octx.putImageData(img, 0, 0);

  cachedTerrainCanvas = offscreen;
  cachedTerrainKey = options.cacheKey;
  cachedBakeWidth = bw;
  cachedBakeHeight = bh;

  return offscreen;
}

/**
 * Strictly releases all offscreen GPU/RAM backing buffers (sets width = 0, height = 0
 * and drops all references) so background VRAM stays strictly at 0 MB when hidden/unmounted.
 */
export function disposeTerrainCache(): void {
  if (cachedTerrainCanvas) {
    cachedTerrainCanvas.width = 0;
    cachedTerrainCanvas.height = 0;
    cachedTerrainCanvas = null;
  }
  cachedTerrainKey = '';
  cachedBakeWidth = 0;
  cachedBakeHeight = 0;
}

export function getBakedTerrainCacheKey(): string {
  return cachedTerrainKey;
}
