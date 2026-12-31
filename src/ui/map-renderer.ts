import { STRATUM_BY_ID } from '../data/factions.ts';
import type {
  AbyssRegion,
  AbyssWorldBundle,
  DifficultyTier,
  OverlayMode,
  SovereignDef,
} from '../wgs-plugins/types.ts';

const MAP_S = 3; // 360*3 x 180*3 = 1080 x 540 offscreen bake

const TIER_COLORS: Record<DifficultyTier, [number, number, number]> = {
  I: [72, 146, 108],    // safe frontier sage-emerald
  II: [148, 158, 78],   // olive-ochre
  III: [198, 148, 66],  // amber-brass
  IV: [194, 96, 52],    // burnt sienna
  V: [176, 54, 48],     // crimson-rust
};

const TIER_BADGE_HEX: Record<DifficultyTier, string> = {
  I: '#58b384',
  II: '#b4bd62',
  III: '#d9a441',
  IV: '#d9723c',
  V: '#d44c44',
};

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n | 0;
}

function mix3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function lerpElev(elev: Float32Array, pw: number, ph: number, fx: number, fy: number): number {
  const x0 = Math.floor(fx);
  const y0 = Math.max(0, Math.min(ph - 1, Math.floor(fy)));
  const y1 = Math.min(ph - 1, y0 + 1);
  const wx0 = ((x0 % pw) + pw) % pw;
  const wx1 = (wx0 + 1) % pw;
  const tx = fx - x0;
  const ty = Math.max(0, Math.min(1, fy - y0));
  const a = elev[y0 * pw + wx0];
  const b = elev[y0 * pw + wx1];
  const c = elev[y1 * pw + wx0];
  const d = elev[y1 * pw + wx1];
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

export interface MapInteractionCallbacks {
  onSelectRegion(regionId: number | null): void;
  onHoverRegion?(regionId: number | null): void;
}

export class StrategicMapRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly callbacks: MapInteractionCallbacks;

  private world: AbyssWorldBundle | null = null;
  private sovereign: SovereignDef | null = null;
  private overlayMode: OverlayMode = 'regions';
  private filterPredicate: ((r: AbyssRegion) => boolean) | null = null;
  private selectedRegionId: number | null = null;
  private hoveredRegionId: number | null = null;
  private foundedRegionId: number | null = null;

  private bakeW = 0;
  private bakeH = 0;
  private baseRgb: Uint8ClampedArray | null = null;
  private elevPx: Float32Array | null = null;
  private cellOf: Int32Array | null = null;
  private regionPx: Int16Array | null = null;
  private borderEdge: Uint8Array | null = null;
  private coastEdge: Uint8Array | null = null;
  private riverPx: Uint8Array | null = null;

  private readonly overlayCanvas = document.createElement('canvas');
  private readonly overlayCtx: CanvasRenderingContext2D;
  private overlayCacheKey = '';

  // Camera state in map-pixel coordinates [0..bakeW] x [0..bakeH]
  private camX = 540;
  private camY = 270;
  private zoom = 1.25;
  private minZoom = 0.75;
  private maxZoom = 6.0;

  private dpr = 1;
  private viewW = 800;
  private viewH = 500;
  private animRaf = 0;
  private dirty = false;

  // Pointer drag state
  private dragging = false;
  private dragMoved = false;
  private lastPtrX = 0;
  private lastPtrY = 0;
  private activePointers = new Map<number, { x: number; y: number }>();

  constructor(canvas: HTMLCanvasElement, callbacks: MapInteractionCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    const octx = this.overlayCanvas.getContext('2d');
    if (!octx) throw new Error('Offscreen 2D context unavailable');
    this.overlayCtx = octx;
    this.callbacks = callbacks;

    this.bindEvents();
    this.resize();
  }

  setWorld(world: AbyssWorldBundle): void {
    this.world = world;
    this.overlayCacheKey = '';
    this.bakeGeometry(world);
    this.fitToContinents();
    this.rebuildOverlayIfNeeded();
    this.requestDraw();
  }

  setOverlayMode(mode: OverlayMode): void {
    if (this.overlayMode === mode) return;
    this.overlayMode = mode;
    this.overlayCacheKey = '';
    this.rebuildOverlayIfNeeded();
    this.requestDraw();
  }

  setSovereign(sov: SovereignDef): void {
    this.sovereign = sov;
    if (this.overlayMode === 'strata') {
      this.overlayCacheKey = '';
      this.rebuildOverlayIfNeeded();
    }
    this.requestDraw();
  }

  setFilter(pred: ((r: AbyssRegion) => boolean) | null): void {
    this.filterPredicate = pred;
    this.overlayCacheKey = '';
    this.rebuildOverlayIfNeeded();
    this.requestDraw();
  }

  setSelectedRegion(regionId: number | null): void {
    this.selectedRegionId = regionId;
    this.requestDraw();
  }

  setFoundedRegion(regionId: number | null): void {
    this.foundedRegionId = regionId;
    this.requestDraw();
  }

  focusRegion(regionId: number, targetZoom?: number): void {
    if (!this.world) return;
    const reg = this.world.regions[regionId];
    if (!reg) return;
    this.camX = (reg.capitalX + 0.5) * MAP_S;
    this.camY = (reg.capitalY + 0.5) * MAP_S;
    if (targetZoom !== undefined) {
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, targetZoom));
    }
    this.clampCamera();
    this.requestDraw();
  }

  zoomBy(factor: number): void {
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * factor));
    this.clampCamera();
    this.requestDraw();
  }

  fitToContinents(): void {
    if (!this.world || !this.world.regions.length) return;
    const pw = this.world.pw;
    const ph = this.world.ph;
    let minY = ph;
    let maxY = 0;
    for (const r of this.world.regions) {
      for (let i = 0; i < r.cells.length; i += Math.max(1, Math.floor(r.cells.length / 40))) {
        const y = (r.cells[i] / pw) | 0;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    // Leave clean polar margin while letting playable continents fill viewport height
    const spanY = Math.max(68, (maxY - minY + 18) * MAP_S);
    const spanX = this.bakeW * 0.96;
    const fitH = this.viewH / spanY;
    const fitW = this.viewW / spanX;
    this.minZoom = Math.max(this.viewH / this.bakeH, 0.55);
    this.zoom = Math.max(this.minZoom, Math.min(2.6, Math.max(fitW, Math.min(fitH, fitW * 1.45))));
    this.camX = this.bakeW * 0.5;
    this.camY = ((minY + maxY) * 0.5) * MAP_S;
    this.clampCamera();
    this.requestDraw();
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect?.width ?? this.canvas.clientWidth ?? 800));
    const h = Math.max(200, Math.floor(rect?.height ?? this.canvas.clientHeight ?? 500));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.world) {
      this.minZoom = Math.max(this.viewH / this.bakeH, 0.55);
      if (this.zoom < this.minZoom) this.zoom = this.minZoom;
      this.clampCamera();
    }
    this.requestDraw();
  }

  screenToRegionId(clientX: number, clientY: number): number | null {
    if (!this.world || !this.regionPx) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const mx = (sx - this.viewW * 0.5) / this.zoom + this.camX;
    const my = (sy - this.viewH * 0.5) / this.zoom + this.camY;
    if (my < 0 || my >= this.bakeH) return null;
    const wx = ((Math.floor(mx) % this.bakeW) + this.bakeW) % this.bakeW;
    const wy = Math.floor(my);
    const rid = this.regionPx[wy * this.bakeW + wx];
    return rid >= 0 ? rid : null;
  }

  getRegionScreenPos(regionId: number): { x: number; y: number } | null {
    if (!this.world) return null;
    const reg = this.world.regions[regionId];
    if (!reg) return null;
    const mx = (reg.capitalX + 0.5) * MAP_S;
    const my = (reg.capitalY + 0.5) * MAP_S;
    return {
      x: (mx - this.camX) * this.zoom + this.viewW * 0.5,
      y: (my - this.camY) * this.zoom + this.viewH * 0.5,
    };
  }

  destroy(): void {
    if (this.animRaf) cancelAnimationFrame(this.animRaf);
  }

  private bakeGeometry(world: AbyssWorldBundle): void {
    const pw = world.pw;
    const ph = world.ph;
    const bw = pw * MAP_S;
    const bh = ph * MAP_S;
    this.bakeW = bw;
    this.bakeH = bh;
    this.overlayCanvas.width = bw;
    this.overlayCanvas.height = bh;

    const total = bw * bh;
    const elevPx = new Float32Array(total);
    const cellOf = new Int32Array(total);
    const regionPx = new Int16Array(total).fill(-1);
    const baseRgb = new Uint8ClampedArray(total * 3);
    const riverPx = new Uint8Array(total);

    const elev = world.elev;
    const biome = world.biome;
    const lake = world.lake;
    const flux = world.flux;
    const thr = world.riverThreshold;
    const pal = world.biomePalette;
    const tint = world.plantTintRgb;
    const regOfCell = world.regionOfCell;

    // 1. Bilinear elevation + smooth organic domain warp for pixel-clean borders
    for (let py = 0; py < bh; py++) {
      const fy = (py + 0.5) / MAP_S - 0.5;
      for (let px = 0; px < bw; px++) {
        const fx = (px + 0.5) / MAP_S - 0.5;
        const k = py * bw + px;

        // Deterministic multi-freq domain warp (~2ms for 583k pixels)
        const w1 = Math.sin(px * 0.083 + py * 0.041) * Math.cos(py * 0.071 - px * 0.029);
        const w2 = Math.cos(px * 0.17 - py * 0.11) * Math.sin(py * 0.13 + px * 0.06);
        const warpX = fx + w1 * 0.34;
        const warpY = fy + w2 * 0.34;

        const cx = ((Math.floor(warpX + 0.5) % pw) + pw) % pw;
        const cy = Math.max(0, Math.min(ph - 1, Math.floor(warpY + 0.5)));
        const ci = cy * pw + cx;

        const e = lerpElev(elev, pw, ph, fx, fy) + (w1 * 0.6 + w2 * 0.4) * 0.014;
        elevPx[k] = e;
        cellOf[k] = ci;
        if (e > 0) {
          const rid = regOfCell[ci];
          regionPx[k] = rid >= 0 ? rid : -1;
          if (flux[ci] > thr * 1.15 && !lake[ci]) {
            riverPx[k] = 1;
          }
        }
      }
    }

    // 2. Base hill-shaded terrain RGB + edge detection (coast & crisp province border)
    const borderEdge = new Uint8Array(total);
    const coastEdge = new Uint8Array(total);

    for (let py = 0; py < bh; py++) {
      for (let px = 0; px < bw; px++) {
        const k = py * bw + px;
        const e = elevPx[k];
        const ci = cellOf[k];
        let r: number;
        let g: number;
        let b: number;

        if (e <= 0) {
          // Deep abyssal slate-teal sea (strictly zero purple/violet)
          const t = Math.max(0, Math.min(1, -e * 1.55));
          r = 34 - 20 * t;
          g = 68 - 34 * t;
          b = 88 - 36 * t;
          const bDef = pal[biome[ci]];
          if (bDef && bDef.key === 'seaice') {
            r = 148; g = 166; b = 178;
          } else if (bDef && bDef.key === 'reef' && e > -0.07) {
            r = 46; g = 104; b = 114;
          }
          // Subtle continental shelf contour
          const lIdx = py * bw + ((px - 1 + bw) % bw);
          const rIdx = py * bw + ((px + 1) % bw);
          const uIdx = Math.max(0, py - 1) * bw + px;
          const dIdx = Math.min(bh - 1, py + 1) * bw + px;
          if (elevPx[lIdx] > 0 || elevPx[rIdx] > 0 || elevPx[uIdx] > 0 || elevPx[dIdx] > 0) {
            r += 16; g += 22; b += 24;
          }
        } else {
          let bi = biome[ci];
          let bDef = pal[bi];
          if (!bDef || (bDef.water && !lake[ci])) {
            bDef = pal.find((p) => p.key === 'grass') ?? pal[0];
          }
          [r, g, b] = bDef.col;
          if (bDef.veg > 0) {
            const v = bDef.veg * 0.55;
            r = r * (1 - v) + tint[0] * v;
            g = g * (1 - v) + tint[1] * v;
            b = b * (1 - v) + tint[2] * v;
          }
          // Slight warm-parchment cartographic grounding
          r = r * 0.78 + 34;
          g = g * 0.78 + 30;
          b = b * 0.78 + 24;

          if (lake[ci]) {
            r = 44; g = 82; b = 106;
          }

          // NW hill-shade
          const ex = elevPx[py * bw + ((px + 1) % bw)] - elevPx[py * bw + ((px - 1 + bw) % bw)];
          const ey = elevPx[Math.min(bh - 1, py + 1) * bw + px] - elevPx[Math.max(0, py - 1) * bw + px];
          const shade = Math.max(0.58, Math.min(1.28, 1.0 + (-ex - ey) * 11));
          const snow = Math.max(0, e - 0.52) * 0.55;
          r = (r * shade) * (1 - snow) + 218 * snow;
          g = (g * shade) * (1 - snow) + 214 * snow;
          b = (b * shade) * (1 - snow) + 204 * snow;

          // Edge masks for coastlines & crisp province borders
          const rid = regionPx[k];
          const ridL = regionPx[py * bw + ((px - 1 + bw) % bw)];
          const ridR = regionPx[py * bw + ((px + 1) % bw)];
          const ridU = regionPx[Math.max(0, py - 1) * bw + px];
          const ridD = regionPx[Math.min(bh - 1, py + 1) * bw + px];

          if (
            elevPx[py * bw + ((px - 1 + bw) % bw)] <= 0 ||
            elevPx[py * bw + ((px + 1) % bw)] <= 0 ||
            elevPx[Math.max(0, py - 1) * bw + px] <= 0 ||
            elevPx[Math.min(bh - 1, py + 1) * bw + px] <= 0
          ) {
            coastEdge[k] = 1;
          } else if (
            rid >= 0 &&
            ((ridL >= 0 && ridL !== rid) ||
              (ridR >= 0 && ridR !== rid) ||
              (ridU >= 0 && ridU !== rid) ||
              (ridD >= 0 && ridD !== rid))
          ) {
            borderEdge[k] = 1;
          } else if (rid >= 0 && px > 1 && py > 1 && px < bw - 2 && py < bh - 2) {
            // Secondary subtle inner-highlight edge for double-inked border crispness
            const ridL2 = regionPx[k - 2];
            const ridU2 = regionPx[k - bw * 2];
            if ((ridL2 >= 0 && ridL2 !== rid) || (ridU2 >= 0 && ridU2 !== rid)) {
              borderEdge[k] = 2;
            }
          }
        }

        const o = k * 3;
        baseRgb[o] = clampByte(r);
        baseRgb[o + 1] = clampByte(g);
        baseRgb[o + 2] = clampByte(b);
      }
    }

    this.baseRgb = baseRgb;
    this.elevPx = elevPx;
    this.cellOf = cellOf;
    this.regionPx = regionPx;
    this.borderEdge = borderEdge;
    this.coastEdge = coastEdge;
    this.riverPx = riverPx;
  }

  private rebuildOverlayIfNeeded(): void {
    if (!this.world || !this.baseRgb || !this.regionPx || !this.borderEdge || !this.coastEdge || !this.riverPx) {
      return;
    }
    const key = `${this.world.seed}|${this.overlayMode}|${this.sovereign?.id ?? ''}|${this.filterPredicate ? 'f' : 'a'}`;
    if (key === this.overlayCacheKey) return;
    this.overlayCacheKey = key;

    const bw = this.bakeW;
    const bh = this.bakeH;
    const total = bw * bh;
    const img = this.overlayCtx.createImageData(bw, bh);
    const out = img.data;
    const base = this.baseRgb;
    const regPx = this.regionPx;
    const border = this.borderEdge;
    const coast = this.coastEdge;
    const river = this.riverPx;
    const regions = this.world.regions;
    const favoredSet = new Set(this.sovereign?.favoredStrata ?? []);

    // Precompute per-region overlay tint [r, g, b, blendAlpha, dimMult]
    const regTint = new Float32Array(regions.length * 5);
    for (let i = 0; i < regions.length; i++) {
      const reg = regions[i];
      let tr = reg.color[0];
      let tg = reg.color[1];
      let tb = reg.color[2];
      let alpha = 0.42;
      let dim = 1.0;

      switch (this.overlayMode) {
        case 'regions': {
          alpha = reg.ownership === 'dead_zone_frontier' ? 0.36 : 0.42;
          break;
        }
        case 'threat': {
          [tr, tg, tb] = TIER_COLORS[reg.difficultyTier];
          alpha = 0.62;
          break;
        }
        case 'factions': {
          [tr, tg, tb] = reg.color;
          alpha = 0.66;
          break;
        }
        case 'premise': {
          // Warm gold around Focus spires fading to soot-ash Dead Zones
          const gold: [number, number, number] = [218, 174, 72];
          const ash: [number, number, number] = [44, 40, 38];
          const mixed = mix3(ash, gold, Math.pow(reg.faithProximity, 0.72));
          [tr, tg, tb] = mixed;
          alpha = reg.isFocusTower ? 0.80 : 0.68;
          break;
        }
        case 'contracts': {
          if (reg.contract) {
            tr = 46; tg = 176; tb = 152;
            alpha = 0.76;
          } else {
            tr = 54; tg = 50; tb = 46;
            alpha = 0.56;
            dim = 0.62;
          }
          break;
        }
        case 'strata': {
          const st = STRATUM_BY_ID[reg.stratum];
          [tr, tg, tb] = st.color;
          alpha = favoredSet.has(reg.stratum) ? 0.72 : 0.52;
          if (favoredSet.size > 0 && !favoredSet.has(reg.stratum)) {
            dim = 0.74;
          }
          break;
        }
      }

      if (this.filterPredicate && !this.filterPredicate(reg)) {
        dim *= 0.42;
        alpha *= 0.5;
      }

      const o = i * 5;
      regTint[o] = tr;
      regTint[o + 1] = tg;
      regTint[o + 2] = tb;
      regTint[o + 3] = alpha;
      regTint[o + 4] = dim;
    }

    for (let k = 0; k < total; k++) {
      const o3 = k * 3;
      const o4 = k * 4;
      let r = base[o3];
      let g = base[o3 + 1];
      let b = base[o3 + 2];

      const rid = regPx[k];
      if (rid >= 0 && rid < regions.length) {
        const ro = rid * 5;
        const a = regTint[ro + 3];
        const dim = regTint[ro + 4];
        r = (r * (1 - a) + regTint[ro] * a) * dim;
        g = (g * (1 - a) + regTint[ro + 1] * a) * dim;
        b = (b * (1 - a) + regTint[ro + 2] * a) * dim;

        if (river[k]) {
          r = r * 0.5 + 32;
          g = g * 0.5 + 62;
          b = b * 0.5 + 76;
        }
        if (border[k] === 1) {
          // Crisp forged-iron province border
          r = 20; g = 16; b = 14;
        } else if (border[k] === 2) {
          // Subtle warm inner bevel along borders
          r = r * 0.74 + 58;
          g = g * 0.74 + 50;
          b = b * 0.74 + 36;
        }
      }

      if (coast[k]) {
        r = 14; g = 18; b = 22;
      }

      out[o4] = clampByte(r);
      out[o4 + 1] = clampByte(g);
      out[o4 + 2] = clampByte(b);
      out[o4 + 3] = 255;
    }

    this.overlayCtx.putImageData(img, 0, 0);
  }

  private clampCamera(): void {
    if (!this.bakeW || !this.bakeH) return;
    this.camX = ((this.camX % this.bakeW) + this.bakeW) % this.bakeW;
    const halfViewH = (this.viewH * 0.5) / this.zoom;
    if (halfViewH * 2 >= this.bakeH) {
      this.camY = this.bakeH * 0.5;
    } else {
      this.camY = Math.max(halfViewH, Math.min(this.bakeH - halfViewH, this.camY));
    }
  }

  private requestDraw(): void {
    if (this.dirty) return;
    this.dirty = true;
    this.animRaf = requestAnimationFrame(() => {
      this.dirty = false;
      this.render();
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Abyssal sea backdrop
    ctx.fillStyle = '#0e1d26';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    if (!this.world) {
      ctx.restore();
      return;
    }

    this.rebuildOverlayIfNeeded();

    // Draw wrapped horizontal tiles for seamless globe pan across the dateline
    const drawW = this.bakeW * this.zoom;
    const drawH = this.bakeH * this.zoom;
    const topY = this.viewH * 0.5 - this.camY * this.zoom;
    const centerLeft = this.viewW * 0.5 - this.camX * this.zoom;

    ctx.imageSmoothingEnabled = this.zoom < 1.8;
    for (let wrap = -1; wrap <= 1; wrap++) {
      const x = centerLeft + wrap * drawW;
      if (x + drawW < -20 || x > this.viewW + 20) continue;
      ctx.drawImage(this.overlayCanvas, x, topY, drawW, drawH);
    }

    // Subtle equirectangular graticule lines for strategic atlas feel
    ctx.strokeStyle = 'rgba(220, 200, 165, 0.08)';
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      const my = ((90 - lat) / 180) * this.bakeH;
      const sy = topY + my * this.zoom;
      if (sy >= 0 && sy <= this.viewH) {
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(this.viewW, sy);
        ctx.stroke();
      }
    }

    // Screen-space vector tactical layer
    this.drawTradeRoutes(ctx, centerLeft, topY, drawW);
    this.drawRegionBadges(ctx, centerLeft, topY, drawW);

    ctx.restore();
  }

  private drawTradeRoutes(
    ctx: CanvasRenderingContext2D,
    centerLeft: number,
    topY: number,
    drawW: number
  ): void {
    const world = this.world!;
    const pw = world.pw;
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 184, 98, 0.56)';
    ctx.lineWidth = Math.max(1.1, Math.min(2.2, this.zoom * 0.85));
    ctx.setLineDash([4, 4]);

    for (const route of world.routes) {
      if (route.pathCells.length < 2) continue;
      for (let wrap = -1; wrap <= 1; wrap++) {
        const baseX = centerLeft + wrap * drawW;
        // Skip wraps completely offscreen using first point rough check
        const fx0 = ((route.pathCells[0] % pw) + 0.5) * MAP_S * this.zoom + baseX;
        if (fx0 < -400 || fx0 > this.viewW + 400) continue;

        ctx.beginPath();
        let prevX = 0;
        for (let i = 0; i < route.pathCells.length; i++) {
          const cid = route.pathCells[i];
          const cx = ((cid % pw) + 0.5) * MAP_S * this.zoom + baseX;
          const cy = (((cid / pw) | 0) + 0.5) * MAP_S * this.zoom + topY;
          if (i === 0 || Math.abs(cx - prevX) > drawW * 0.4) {
            ctx.moveTo(cx, cy);
          } else {
            ctx.lineTo(cx, cy);
          }
          prevX = cx;
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawRegionBadges(
    ctx: CanvasRenderingContext2D,
    centerLeft: number,
    topY: number,
    drawW: number
  ): void {
    const world = this.world!;
    const placedBoxes: Array<[number, number, number, number]> = [];
    const collides = (x1: number, y1: number, x2: number, y2: number): boolean => {
      for (const b of placedBoxes) {
        if (x1 < b[2] && x2 > b[0] && y1 < b[3] && y2 > b[1]) return true;
      }
      return false;
    };

    // Prioritize founded, selected, hovered, focus towers, royal seats, then highest/lowest levels
    const sorted = [...world.regions].sort((a, b) => {
      const score = (r: AbyssRegion): number =>
        (r.id === this.foundedRegionId ? 1000 : 0) +
        (r.id === this.selectedRegionId ? 900 : 0) +
        (r.id === this.hoveredRegionId ? 800 : 0) +
        (r.isFocusTower ? 120 : 0) +
        (r.royalSeat ? 90 : 0) +
        (r.contract ? 75 : 0) +
        (r.difficultyTier === 'I' ? 40 : 0) +
        r.heroLevel * 0.1;
      return score(b) - score(a);
    });

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    for (const reg of sorted) {
      const isSelected = reg.id === this.selectedRegionId;
      const isHovered = reg.id === this.hoveredRegionId;
      const isFounded = reg.id === this.foundedRegionId;
      const matchesFilter = !this.filterPredicate || this.filterPredicate(reg);

      // Pick closest wrapped copy to viewport center
      let sx = (reg.capitalX + 0.5) * MAP_S * this.zoom + centerLeft;
      while (sx < -drawW * 0.5) sx += drawW;
      while (sx > this.viewW + drawW * 0.5) sx -= drawW;
      const sy = (reg.capitalY + 0.5) * MAP_S * this.zoom + topY;

      if (sx < -40 || sx > this.viewW + 40 || sy < -30 || sy > this.viewH + 30) continue;

      const labelText = `Lv.${reg.heroLevel}`;
      ctx.font = `700 ${isSelected || isFounded ? 11 : 10}px "JetBrains Mono", ui-monospace, monospace`;
      const numW = ctx.measureText(labelText).width;
      const hasIcons = (reg.royalSeat ? 1 : 0) + (reg.isFocusTower ? 1 : 0) + (reg.contract ? 1 : 0) + (isFounded ? 1 : 0);
      const pillW = Math.ceil(numW + 12 + hasIcons * 11);
      const pillH = isSelected || isFounded ? 20 : 17;

      const x1 = sx - pillW * 0.5;
      const y1 = sy - pillH * 0.5;
      const x2 = x1 + pillW;
      const y2 = y1 + pillH;

      // Always draw selected/hovered/founded; skip overlapping lower-priority badges at tight zooms
      if (!isSelected && !isHovered && !isFounded && collides(x1 - 2, y1 - 2, x2 + 2, y2 + 2)) {
        // Draw tiny dot anchor so region remains discoverable
        ctx.fillStyle = matchesFilter ? TIER_BADGE_HEX[reg.difficultyTier] : 'rgba(130, 120, 108, 0.5)';
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      placedBoxes.push([x1, y1, x2, y2]);

      // Pill body
      ctx.globalAlpha = matchesFilter || isSelected || isFounded ? 1 : 0.42;
      ctx.fillStyle = isFounded ? '#3b150e' : isSelected ? '#231b12' : 'rgba(18, 15, 13, 0.90)';
      this.roundRect(ctx, x1, y1, pillW, pillH, 4);
      ctx.fill();

      ctx.lineWidth = isFounded || isSelected ? 2 : isHovered ? 1.5 : 1;
      ctx.strokeStyle = isFounded
        ? '#e85a35'
        : isSelected
          ? '#e4b34b'
          : isHovered
            ? '#d9c5a0'
            : TIER_BADGE_HEX[reg.difficultyTier];
      ctx.stroke();

      // Text + mini glyphs
      let cursorX = x1 + 6;
      if (isFounded) {
        this.drawDiamondGlyph(ctx, cursorX + 4, sy, 4, '#e85a35');
        cursorX += 11;
      }
      ctx.fillStyle = isFounded ? '#ffd5c2' : TIER_BADGE_HEX[reg.difficultyTier];
      ctx.fillText(labelText, cursorX, sy + 0.5);
      cursorX += numW + 3;

      if (reg.royalSeat) {
        this.drawCrownGlyph(ctx, cursorX + 4, sy, '#e4b34b');
        cursorX += 11;
      }
      if (reg.isFocusTower) {
        this.drawSpireGlyph(ctx, cursorX + 4, sy, '#f0e8d4');
        cursorX += 11;
      }
      if (reg.contract) {
        this.drawScrollGlyph(ctx, cursorX + 4, sy, '#3ec2a8');
      }

      // Reveal region name below pill when selected, hovered, founded, or zoomed in cleanly
      const showName = isSelected || isHovered || isFounded || this.zoom >= 2.05 || (this.zoom >= 1.35 && (reg.isFocusTower || reg.royalSeat));
      if (showName) {
        ctx.font = `600 10px "Plus Jakarta Sans", system-ui, sans-serif`;
        const nameW = ctx.measureText(reg.name).width;
        const nx = sx - nameW * 0.5;
        const ny = y2 + 8;
        if (isSelected || isHovered || isFounded || !collides(nx - 4, ny - 6, nx + nameW + 4, ny + 6)) {
          placedBoxes.push([nx - 4, ny - 6, nx + nameW + 4, ny + 6]);
          ctx.fillStyle = 'rgba(14, 12, 10, 0.78)';
          this.roundRect(ctx, nx - 4, ny - 6, nameW + 8, 13, 3);
          ctx.fill();
          ctx.fillStyle = isFounded ? '#ffcfb8' : isSelected ? '#f7df9d' : '#e6ddd0';
          ctx.fillText(reg.name, nx, ny + 0.5);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private drawCrownGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 3.5);
    ctx.lineTo(cx - 4, cy - 2);
    ctx.lineTo(cx - 1.5, cy + 0.5);
    ctx.lineTo(cx, cy - 3.5);
    ctx.lineTo(cx + 1.5, cy + 0.5);
    ctx.lineTo(cx + 4, cy - 2);
    ctx.lineTo(cx + 4, cy + 3.5);
    ctx.closePath();
    ctx.fill();
  }

  private drawSpireGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4.5);
    ctx.lineTo(cx + 2.8, cy + 0.5);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 2.8, cy + 0.5);
    ctx.closePath();
    ctx.fill();
  }

  private drawScrollGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.fillStyle = color;
    ctx.fillRect(cx - 3, cy - 3.5, 6, 7);
    ctx.fillStyle = '#12100e';
    ctx.fillRect(cx - 1.8, cy - 1.2, 3.6, 1);
    ctx.fillRect(cx - 1.8, cy + 1, 3.6, 1);
  }

  private drawDiamondGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size, cy);
    ctx.closePath();
    ctx.fill();
  }

  private bindEvents(): void {
    const el = this.canvas;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.dragging = true;
        this.dragMoved = false;
        this.lastPtrX = e.clientX;
        this.lastPtrY = e.clientY;
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (this.dragging && this.activePointers.has(e.pointerId)) {
        const dx = e.clientX - this.lastPtrX;
        const dy = e.clientY - this.lastPtrY;
        if (Math.hypot(dx, dy) > 3) this.dragMoved = true;
        this.camX -= dx / this.zoom;
        this.camY -= dy / this.zoom;
        this.lastPtrX = e.clientX;
        this.lastPtrY = e.clientY;
        this.clampCamera();
        this.requestDraw();
        return;
      }

      const rid = this.screenToRegionId(e.clientX, e.clientY);
      if (rid !== this.hoveredRegionId) {
        this.hoveredRegionId = rid;
        el.style.cursor = rid !== null ? 'pointer' : 'grab';
        this.callbacks.onHoverRegion?.(rid);
        this.requestDraw();
      }
    });

    const endPtr = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.dragging && !this.dragMoved) {
        const rid = this.screenToRegionId(e.clientX, e.clientY);
        if (rid !== null) {
          this.selectedRegionId = rid;
          this.callbacks.onSelectRegion(rid);
          this.requestDraw();
        }
      }
      if (this.activePointers.size === 0) {
        this.dragging = false;
      }
    };
    el.addEventListener('pointerup', endPtr);
    el.addEventListener('pointercancel', endPtr);

    el.addEventListener('pointerleave', () => {
      if (!this.dragging && this.hoveredRegionId !== null) {
        this.hoveredRegionId = null;
        this.callbacks.onHoverRegion?.(null);
        this.requestDraw();
      }
    });

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const beforeX = (sx - this.viewW * 0.5) / this.zoom + this.camX;
        const beforeY = (sy - this.viewH * 0.5) / this.zoom + this.camY;

        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * factor));

        this.camX = beforeX - (sx - this.viewW * 0.5) / this.zoom;
        this.camY = beforeY - (sy - this.viewH * 0.5) / this.zoom;
        this.clampCamera();
        this.requestDraw();
      },
      { passive: false }
    );

    window.addEventListener('resize', () => this.resize());
  }
}
