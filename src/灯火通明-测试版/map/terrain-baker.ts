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
  /** Cache invalidation key, e.g. `${themeId}:${mode}:${scrollPreset}:${plane}` */
  cacheKey: string;
  /**
   * Optional independent cache key for the baked Float32Array heightfield.
   * Defaults to `${plane}:${sceneKind ?? 'world'}:${worldW}x${worldH}:${bw}x${bh}`.
   * Theme/scrollPreset switches reuse the cached Float32Array directly without re-running `evalHeight`.
   */
  fieldCacheKey?: string;
  plane: CosmosPlane;
  /** V4 primary continuous heightfield evaluator (h >= 0 land, h < 0 water/ocean) */
  evalHeight?: (wx: number, wy: number) => number;
  /** Scene kind: 'world' enables surface latitude climate tinting; 'local' keeps uniform silk tint */
  sceneKind?: 'world' | 'local';
  /** Optional polygon plates fallback when `evalHeight` is not provided */
  plates?: ReadonlyArray<TerrainBakePlate>;
  palette: MapPalette;
  /** Logical world width in world units (default 3200) */
  worldWidth?: number;
  /** Logical world height in world units (default 2400) */
  worldHeight?: number;
  /** Offscreen bake canvas width in pixels (default 800) */
  bakeWidth?: number;
  /** Offscreen bake canvas height in pixels (default 600) */
  bakeHeight?: number;
  /** AABB bounding-box expansion in world units for SDF fallback (default 120) */
  aabbPadding?: number;
}

const DEFAULT_WORLD_W = 3200;
const DEFAULT_WORLD_H = 2400;
const DEFAULT_BAKE_W = 800;
const DEFAULT_BAKE_H = 600;
const DEFAULT_AABB_PADDING = 120;
const HEIGHT_RIPPLE_LEVELS = [-0.016, -0.044, -0.082, -0.132] as const;
const SDF_COAST_RIPPLE_RINGS = [12, 30, 54, 82] as const;
const MAX_CACHE_SLOTS = 2;
const MAX_FIELD_CACHE_SLOTS = 5;

interface TerrainCacheSlot {
  key: string;
  fieldKey: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  lastUsed: number;
}

interface HeightFieldCacheSlot {
  key: string;
  field: Float32Array;
  width: number;
  height: number;
  lastUsed: number;
}

const terrainCacheSlots: TerrainCacheSlot[] = [];
const heightFieldCache: HeightFieldCacheSlot[] = [];
let cacheClock = 0;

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
 * to skip ~85% of irrelevant polygon distance checks during SDF fallback baking.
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

function applyPlaneOpenExpanseAmbience(
  baseR: number,
  baseG: number,
  baseB: number,
  px: number,
  py: number,
  nx: number,
  ny: number,
  plane: CosmosPlane,
  pal: MapPalette,
): [number, number, number] {
  const isLight = !pal.isDark;
  if (plane === 'sky') {
    const bandWave = Math.sin(nx * Math.PI) * 0.05;
    const alt = ny + bandWave;
    const veil = Math.max(0, (alt - 0.62) * 1.4) * 0.24 + Math.max(0, (0.22 - alt) * 1.6) * 0.22;
    const liftTone: RGB = isLight ? [250, 252, 255] : [126, 194, 226];
    const mixK = Math.min(0.38, veil);
    baseR = baseR * (1 - mixK) + liftTone[0] * mixK;
    baseG = baseG * (1 - mixK) + liftTone[1] * mixK;
    baseB = baseB * (1 - mixK) + liftTone[2] * mixK;

    if (alt < 0.72 && hash2d(px, py, 97) > 0.9968) {
      const starBoost = isLight ? 18 : 78;
      baseR += starBoost;
      baseG += starBoost;
      baseB += starBoost * 1.08;
    }
  } else if (plane === 'subterranean') {
    const strata = Math.sin(ny * 22 + valueNoise2d(nx * 5.2, ny * 5.2, 13) * 2.2) * 0.5 + 0.5;
    const strataShade = (strata - 0.5) * (isLight ? 7.5 : 6.5);
    baseR += strataShade;
    baseG += strataShade * 0.92;
    baseB += strataShade * 0.85;

    const lavaDist = Math.hypot((nx - 0.78) / 0.34, (ny - 0.84) / 0.28);
    const lavaGlow = Math.max(0, 1 - lavaDist) * 0.3;
    if (lavaGlow > 0) {
      const ember: RGB = isLight ? [222, 132, 94] : [164, 62, 38];
      baseR = baseR * (1 - lavaGlow) + ember[0] * lavaGlow;
      baseG = baseG * (1 - lavaGlow) + ember[1] * lavaGlow;
      baseB = baseB * (1 - lavaGlow) + ember[2] * lavaGlow;
    }
  } else if (plane === 'underworld') {
    const mist = valueNoise2d(nx * 6.4 + 3.1, ny * 9.2 + 1.7, 29);
    const mistStrength = Math.max(0, (mist - 0.48) * 0.34);
    const mistCol: RGB = isLight ? [238, 234, 244] : [82, 68, 108];
    baseR = baseR * (1 - mistStrength) + mistCol[0] * mistStrength;
    baseG = baseG * (1 - mistStrength) + mistCol[1] * mistStrength;
    baseB = baseB * (1 - mistStrength) + mistCol[2] * mistStrength;
  }
  return [baseR, baseG, baseB];
}

function getOrBakeHeightField(
  fieldKey: string,
  bw: number,
  bh: number,
  worldW: number,
  worldH: number,
  evalHeight: (wx: number, wy: number) => number,
): Float32Array {
  const existingIdx = heightFieldCache.findIndex(
    slot => slot.key === fieldKey && slot.width === bw && slot.height === bh,
  );
  if (existingIdx >= 0) {
    heightFieldCache[existingIdx].lastUsed = ++cacheClock;
    return heightFieldCache[existingIdx].field;
  }

  const sameKeyIdx = heightFieldCache.findIndex(slot => slot.key === fieldKey);
  if (sameKeyIdx >= 0) {
    heightFieldCache.splice(sameKeyIdx, 1);
  }

  while (heightFieldCache.length >= MAX_FIELD_CACHE_SLOTS) {
    let oldestIdx = 0;
    for (let i = 1; i < heightFieldCache.length; i++) {
      if (heightFieldCache[i].lastUsed < heightFieldCache[oldestIdx].lastUsed) {
        oldestIdx = i;
      }
    }
    heightFieldCache.splice(oldestIdx, 1);
  }

  const stepX = worldW / bw;
  const stepY = worldH / bh;
  const field = new Float32Array(bw * bh);

  for (let y = 0; y < bh; y++) {
    const wy = (y + 0.5) * stepY;
    const row = y * bw;
    for (let x = 0; x < bw; x++) {
      field[row + x] = evalHeight((x + 0.5) * stepX, wy);
    }
  }

  heightFieldCache.push({
    key: fieldKey,
    field,
    width: bw,
    height: bh,
    lastUsed: ++cacheClock,
  });

  return field;
}

/**
 * V4 Continuous Multifractal Heightfield Silk/Lacquer Terrain Baker:
 * - Reuses cached Float32Array heightfield across theme/scrollPreset switches
 * - Clean fine silk weave + micro-fiber grain (zero frog-skin cloud blotches)
 * - Subtle gradient-driven ridge micro-relief
 * - Latitude snow plain (North) & warm red-earth plateau (South) grading on surface world
 * - Sharp hand-inked shoreline + delicate inner ink rim directly from `edgeDist = h / gradMag`
 * - Four-seas ocean depth gradient (`seaShallow` -> `seaDeep` -> `seaOuter`) + 4 dry-brush coastal ripples
 */
function bakeHeightfieldBuffer(
  data: Uint8ClampedArray,
  bw: number,
  bh: number,
  field: Float32Array,
  plane: CosmosPlane,
  sceneKind: 'world' | 'local',
  pal: MapPalette,
): void {
  const isDark = pal.isDark;
  const coastInk = pal.coastInkRgb;
  const rippleInk = pal.rippleInkRgb;
  const applySurfaceClimate = plane === 'surface' && sceneKind !== 'local';

  for (let y = 0; y < bh; y++) {
    const ny = y / bh;
    const row = y * bw;
    const yPrev = Math.max(0, y - 2) * bw;
    const yNext = Math.min(bh - 1, y + 2) * bw;

    for (let x = 0; x < bw; x++) {
      const nx = x / bw;
      const idx = row + x;
      const h = field[idx];
      const hx = field[row + Math.min(bw - 1, x + 2)] - field[row + Math.max(0, x - 2)];
      const hy = field[yNext + x] - field[yPrev + x];

      const silk = Math.sin(x * 1.57) * Math.sin(y * 1.57) * (isDark ? 3.0 : 4.0);
      const fiber = (hash2d(x, y, 7) - 0.5) * (isDark ? 4.2 : 5.6);

      let r: number;
      let g: number;
      let b: number;

      if (h >= 0) {
        const t1 = Math.min(1, Math.max(0, h / 0.28));
        const t2 = Math.min(1, Math.max(0, (h - 0.26) / 0.36));

        r = pal.landPlain[0] + (pal.landHill[0] - pal.landPlain[0]) * t1;
        g = pal.landPlain[1] + (pal.landHill[1] - pal.landPlain[1]) * t1;
        b = pal.landPlain[2] + (pal.landHill[2] - pal.landPlain[2]) * t1;

        r += (pal.landHigh[0] - r) * t2 * 0.75;
        g += (pal.landHigh[1] - g) * t2 * 0.75;
        b += (pal.landHigh[2] - b) * t2 * 0.75;

        if (applySurfaceClimate) {
          // North snow plain / frozen ancient land (V4 wy < 495/1440 ≈ 0.34375)
          if (ny < 0.34375) {
            const snowMix = Math.min(0.76, Math.max(0, (0.3368 - ny) / 0.1701) * 0.78);
            r += (pal.landSnow[0] - r) * snowMix;
            g += (pal.landSnow[1] - g) * snowMix;
            b += (pal.landSnow[2] - b) * snowMix;
          }
          // South crimson-ochre plateau & volcano islands (V4 wy > 950/1440 ≈ 0.6597, wx < 1410/1920 ≈ 0.7344)
          if (ny > 0.6597 && nx < 0.7344) {
            const warmMix = Math.min(0.62, ((ny - 0.6597) / 0.1528) * 0.65);
            r += (pal.landWarm[0] - r) * warmMix;
            g += (pal.landWarm[1] - g) * warmMix;
            b += (pal.landWarm[2] - b) * warmMix;
          }
        }

        // Gentle ridge hillshade micro-relief
        const slope = -hx * 0.7 - hy * 0.7;
        const shade = Math.max(-0.14, Math.min(0.16, slope * 1.35));
        r *= 1 + shade;
        g *= 1 + shade;
        b *= 1 + shade;

        // Sharp gradient-normalized ink coastline + subtle inner wash
        const gradMag = Math.max(0.0055, Math.hypot(hx, hy) * 0.35);
        const edgeDist = h / gradMag;
        if (edgeDist < 1.35) {
          const inkAlpha = (1 - edgeDist / 1.35) * (isDark ? 0.82 : 0.88);
          r = r * (1 - inkAlpha) + coastInk[0] * inkAlpha;
          g = g * (1 - inkAlpha) + coastInk[1] * inkAlpha;
          b = b * (1 - inkAlpha) + coastInk[2] * inkAlpha;
        } else if (edgeDist < 5.5) {
          const rimAlpha = (1 - (edgeDist - 1.35) / 4.15) * (isDark ? 0.14 : 0.16);
          r = r * (1 - rimAlpha) + coastInk[0] * rimAlpha;
          g = g * (1 - rimAlpha) + coastInk[1] * rimAlpha;
          b = b * (1 - rimAlpha) + coastInk[2] * rimAlpha;
        }
      } else {
        // Four-seas ocean shelf -> inner deep sea -> outer abyssal ocean
        const shelf = Math.exp(h * 7.2);
        const radialOuter =
          sceneKind === 'local'
            ? 0
            : Math.min(1, Math.max(0, (Math.hypot((nx - 0.5) / 0.44, (ny - 0.51) / 0.44) - 0.78) * 2.4));

        let baseR = pal.seaDeep[0] * (1 - radialOuter) + pal.seaOuter[0] * radialOuter;
        let baseG = pal.seaDeep[1] * (1 - radialOuter) + pal.seaOuter[1] * radialOuter;
        let baseB = pal.seaDeep[2] * (1 - radialOuter) + pal.seaOuter[2] * radialOuter;

        if (plane !== 'surface') {
          [baseR, baseG, baseB] = applyPlaneOpenExpanseAmbience(baseR, baseG, baseB, x, y, nx, ny, plane, pal);
        }

        r = baseR + (pal.seaShallow[0] - baseR) * shelf;
        g = baseG + (pal.seaShallow[1] - baseG) * shelf;
        b = baseB + (pal.seaShallow[2] - baseB) * shelf;

        // 4 dry-brush parallel coastal water-mouth contour lines
        const gradMag = Math.max(0.005, Math.hypot(hx, hy) * 0.32);
        for (let k = 0; k < HEIGHT_RIPPLE_LEVELS.length; k++) {
          const dPx = Math.abs(h - HEIGHT_RIPPLE_LEVELS[k]) / gradMag;
          if (dPx < 0.85) {
            const dryGap = valueNoise2d(x * 0.09 + k * 11, y * 0.09);
            if (dryGap > 0.24) {
              const a = (1 - dPx / 0.85) * (0.44 - k * 0.08);
              r = r * (1 - a) + rippleInk[0] * a;
              g = g * (1 - a) + rippleInk[1] * a;
              b = b * (1 - a) + rippleInk[2] * a;
            }
          }
        }
      }

      const p = idx * 4;
      data[p] = clampByte(r + silk + fiber);
      data[p + 1] = clampByte(g + silk + fiber);
      data[p + 2] = clampByte(b + silk + fiber);
      data[p + 3] = 255;
    }
  }
}

function selectBiomeHighColor(biome: string, pal: MapPalette): RGB {
  switch (biome) {
    case 'ice':
      return pal.landSnow;
    case 'west':
      return pal.landWest;
    case 'south':
      return pal.landWarm;
    case 'east':
      return pal.landEast;
    case 'north':
      return pal.landNorth;
    case 'volcano':
      return pal.landVolcano;
    default:
      return pal.landHill;
  }
}

function applySdfDryBrushRipples(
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

  for (let ri = 0; ri < SDF_COAST_RIPPLE_RINGS.length; ri++) {
    const target = SDF_COAST_RIPPLE_RINGS[ri] * ringScale + perturb;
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

function bakeSdfFallbackBuffer(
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
  const isDark = pal.isDark;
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
      const n2 = fbm2d(wx * freq2, wy * freq2, 3, 19);
      const silk = Math.sin(px * 1.57) * Math.sin(py * 1.57) * (isDark ? 3.0 : 4.0);
      const fiber = (hash2d(px, py, 7) - 0.5) * (isDark ? 4.2 : 5.6);

      let r: number;
      let g: number;
      let b: number;

      if (minD <= 0) {
        const depth = Math.min(1, -minD / (130 * ringScale));
        const elev = Math.min(1, depth * 0.65 + n1 * 0.55);
        const low = pal.landPlain;
        const high = selectBiomeHighColor(biome, pal);
        const t = biome === 'ice' ? 0.82 : Math.min(1, Math.max(0, (elev - 0.25) * 1.35));

        r = low[0] + (high[0] - low[0]) * t;
        g = low[1] + (high[1] - low[1]) * t;
        b = low[2] + (high[2] - low[2]) * t;

        if (-minD < 3.8 * ringScale) {
          const inkA = (1 - -minD / (3.8 * ringScale)) * (isDark ? 0.78 : 0.84);
          r = r * (1 - inkA) + pal.coastInkRgb[0] * inkA;
          g = g * (1 - inkA) + pal.coastInkRgb[1] * inkA;
          b = b * (1 - inkA) + pal.coastInkRgb[2] * inkA;
        }
      } else {
        const shelf = Math.exp(-minD / (115 * ringScale));
        const edgeDist = Math.hypot((nx - 0.5) / 0.455, (ny - 0.49) / 0.46);
        const outerMix = Math.min(1, Math.max(0, (edgeDist - 0.72) * 2.2));

        let baseR = pal.seaDeep[0] * (1 - outerMix) + pal.seaOuter[0] * outerMix;
        let baseG = pal.seaDeep[1] * (1 - outerMix) + pal.seaOuter[1] * outerMix;
        let baseB = pal.seaDeep[2] * (1 - outerMix) + pal.seaOuter[2] * outerMix;

        if (plane !== 'surface') {
          [baseR, baseG, baseB] = applyPlaneOpenExpanseAmbience(baseR, baseG, baseB, px, py, nx, ny, plane, pal);
        }

        const shelfMix = Math.min(1, shelf * 0.82 + n1 * 0.14);
        r = baseR + (pal.seaShallow[0] - baseR) * shelfMix;
        g = baseG + (pal.seaShallow[1] - baseG) * shelfMix;
        b = baseB + (pal.seaShallow[2] - baseB) * shelfMix;

        [r, g, b] = applySdfDryBrushRipples(r, g, b, minD, wx, wy, n2, pal.rippleInkRgb, ringScale);
      }

      const idx = (py * bw + px) * 4;
      data[idx] = clampByte(r + silk + fiber);
      data[idx + 1] = clampByte(g + silk + fiber);
      data[idx + 2] = clampByte(b + silk + fiber);
      data[idx + 3] = 255;
    }
  }
}

function releaseCanvasBuffer(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Lazily bakes (or returns from 2-slot LRU cache) offscreen terrain canvas.
 * Prefers V4 continuous heightfield (`options.evalHeight`); falls back cleanly to
 * SDF polygon baking when `evalHeight` is omitted.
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
  const sceneKind = options.sceneKind ?? 'world';

  const existingIdx = terrainCacheSlots.findIndex(
    slot => slot.key === options.cacheKey && slot.width === bw && slot.height === bh,
  );
  if (existingIdx >= 0) {
    terrainCacheSlots[existingIdx].lastUsed = ++cacheClock;
    return terrainCacheSlots[existingIdx].canvas;
  }

  // Drop stale entry with same key but different dimensions
  const sameKeyIdx = terrainCacheSlots.findIndex(slot => slot.key === options.cacheKey);
  if (sameKeyIdx >= 0) {
    releaseCanvasBuffer(terrainCacheSlots[sameKeyIdx].canvas);
    terrainCacheSlots.splice(sameKeyIdx, 1);
  }

  // Enforce 2-slot LRU bound to avoid thrashing between local compact card & world atlas
  while (terrainCacheSlots.length >= MAX_CACHE_SLOTS) {
    let oldestIdx = 0;
    for (let i = 1; i < terrainCacheSlots.length; i++) {
      if (terrainCacheSlots[i].lastUsed < terrainCacheSlots[oldestIdx].lastUsed) {
        oldestIdx = i;
      }
    }
    releaseCanvasBuffer(terrainCacheSlots[oldestIdx].canvas);
    terrainCacheSlots.splice(oldestIdx, 1);
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = bw;
  offscreen.height = bh;
  const octx = offscreen.getContext('2d');
  if (!octx) {
    releaseCanvasBuffer(offscreen);
    return null;
  }

  const fieldKey = options.fieldCacheKey ?? `${options.plane}:${sceneKind}:${worldW}x${worldH}:${bw}x${bh}`;

  const img = octx.createImageData(bw, bh);
  if (options.evalHeight) {
    const field = getOrBakeHeightField(fieldKey, bw, bh, worldW, worldH, options.evalHeight);
    bakeHeightfieldBuffer(img.data, bw, bh, field, options.plane, sceneKind, options.palette);
  } else {
    const padding = options.aabbPadding ?? DEFAULT_AABB_PADDING;
    const boxes = preparePlateBoxes(options.plates ?? [], padding);
    bakeSdfFallbackBuffer(img.data, bw, bh, worldW, worldH, options.plane, boxes, options.palette);
  }
  octx.putImageData(img, 0, 0);

  terrainCacheSlots.push({
    key: options.cacheKey,
    fieldKey,
    canvas: offscreen,
    width: bw,
    height: bh,
    lastUsed: ++cacheClock,
  });

  return offscreen;
}

/**
 * Strictly releases offscreen GPU/RAM backing buffers (`width = 0; height = 0`)
 * AND matching Float32Array heightfield cache slots.
 * When called with no arguments, clears ALL canvas & heightfield slots so background VRAM/RAM drops to 0 MB.
 * When `prefix` is given, disposes slots whose `cacheKey` or `fieldCacheKey` starts with `prefix`
 * (or whose paired canvas slot matched `prefix`).
 */
export function disposeTerrainCache(prefix?: string): void {
  if (!prefix) {
    for (let i = 0; i < terrainCacheSlots.length; i++) {
      releaseCanvasBuffer(terrainCacheSlots[i].canvas);
    }
    terrainCacheSlots.length = 0;
    heightFieldCache.length = 0;
    return;
  }

  const disposedFieldKeys = new Set<string>();
  for (let i = terrainCacheSlots.length - 1; i >= 0; i--) {
    const slot = terrainCacheSlots[i];
    if (slot.key.startsWith(prefix) || slot.fieldKey.startsWith(prefix)) {
      disposedFieldKeys.add(slot.fieldKey);
      releaseCanvasBuffer(slot.canvas);
      terrainCacheSlots.splice(i, 1);
    }
  }
  for (let i = heightFieldCache.length - 1; i >= 0; i--) {
    const fKey = heightFieldCache[i].key;
    if (fKey.startsWith(prefix) || disposedFieldKeys.has(fKey)) {
      heightFieldCache.splice(i, 1);
    }
  }
}

export function getBakedTerrainCacheKey(): string {
  if (terrainCacheSlots.length === 0) return '';
  let latest = terrainCacheSlots[0];
  for (let i = 1; i < terrainCacheSlots.length; i++) {
    if (terrainCacheSlots[i].lastUsed > latest.lastUsed) {
      latest = terrainCacheSlots[i];
    }
  }
  return latest.key;
}
