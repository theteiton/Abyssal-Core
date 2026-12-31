import {
  DEAD_ZONE_COLOR,
  FACTION_BY_ID,
  NATIVE_ENCLAVE_COLOR,
  ROYAL_TRAIT_CLUSTERS,
  SURFACE_FACTIONS,
  stratumForBiome,
} from '../data/factions.ts';
import type { WgsLeanRuntime, WgsSapient, WgsWorldRaw } from '../wgs/wgs-lean.d.ts';
import type {
  AbyssRegion,
  AbyssTradeRoute,
  DifficultyTier,
  RegionOwnership,
  TraitClusterId,
  WgsRoyalHostage,
  WgsSpeciesContract,
  WgsSpeciesProfile,
} from './types.ts';

class IndexedMinHeap {
  private readonly nodes: number[] = [];
  private readonly keys: number[] = [];

  get size(): number {
    return this.nodes.length;
  }

  push(node: number, key: number): void {
    let i = this.nodes.length;
    this.nodes.push(node);
    this.keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      this.swap(i, p);
      i = p;
    }
  }

  pop(): [number, number] {
    const topNode = this.nodes[0];
    const topKey = this.keys[0];
    const lastNode = this.nodes.pop()!;
    const lastKey = this.keys.pop()!;
    if (this.nodes.length > 0) {
      this.nodes[0] = lastNode;
      this.keys[0] = lastKey;
      let i = 0;
      const n = this.nodes.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < n && this.keys[l] < this.keys[smallest]) smallest = l;
        if (r < n && this.keys[r] < this.keys[smallest]) smallest = r;
        if (smallest === i) break;
        this.swap(i, smallest);
        i = smallest;
      }
    }
    return [topNode, topKey];
  }

  private swap(a: number, b: number): void {
    const tn = this.nodes[a];
    this.nodes[a] = this.nodes[b];
    this.nodes[b] = tn;
    const tk = this.keys[a];
    this.keys[a] = this.keys[b];
    this.keys[b] = tk;
  }
}

export interface AbyssRegionsPayload {
  regionOfCell: Int16Array;
  regions: AbyssRegion[];
  routes: AbyssTradeRoute[];
  regionTimeMs: number;
}

const REGION_PLACE_MODS = ['high', 'old', 'iron', 'black', 'white', 'red', 'gold', 'salt', 'stone', 'ash', 'deep', 'wind', 'sun', 'river'];
const REGION_PLACE_HEADS = ['land', 'valley', 'hill', 'stone', 'field', 'marsh', 'forest', 'water', 'gate', 'mother'];
const GIVEN_MALE_SYLLABLES = ['ar', 'ba', 'da', 'ka', 'ma', 'ra', 'sa', 'ta', 'va', 'za', 'el', 'or'];
const GIVEN_FEMALE_SYLLABLES = ['ai', 'da', 'fa', 'la', 'mi', 'na', 'sa', 'sh', 'ta', 'za', 'ir', 'el'];
const TRAIT_KEYS: TraitClusterId[] = ['warlord', 'mercantile', 'inquisitorial', 'scholar', 'courtly'];
const POLITY_SUFFIX_KINGDOM = ['Margraviate', 'Sultanate', 'Khanate', 'Archduchy', 'Despotate', 'Kingdom', 'Satrapy', 'Principality'];
const POLITY_SUFFIX_FRONTIER = ['Marches', 'Wastes', 'Hollows', 'Basin', 'Sinklands', 'Reach', 'Badlands'];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function tierFromLevel(lv: number): DifficultyTier {
  if (lv <= 10) return 'I';
  if (lv <= 20) return 'II';
  if (lv <= 30) return 'III';
  if (lv <= 40) return 'IV';
  return 'V';
}

function raidDelayFromTier(tier: DifficultyTier, rngJitter: number): number {
  switch (tier) {
    case 'I': return clamp(11 + rngJitter, 9, 12);
    case 'II': return clamp(9 + rngJitter, 8, 11);
    case 'III': return clamp(7 + rngJitter, 6, 9);
    case 'IV': return clamp(6 + rngJitter, 5, 7);
    case 'V': return clamp(4 + rngJitter, 4, 5);
  }
}

function siteQuality(A: WgsLeanRuntime, W: WgsWorldRaw, cellId: number): number {
  const P = W.planet;
  const e = P.elev[cellId];
  const latDeg = Math.abs(P.lat[cellId] * 180 / Math.PI);
  const thr = P.riverThreshold ?? 25;
  let score = 1.0;
  if (e > 0.01 && e < 0.28) score += 0.65;
  else if (e > 0.52) score -= 0.45;
  if (latDeg > 68) score -= 0.7;
  else if (latDeg < 52) score += 0.35;
  if (P.flux[cellId] > thr * 0.4) score += 0.7;
  if (P.seaDist && P.seaDist[cellId] <= 2) score += 0.45;
  const bKey = A.BIOMES2[P.biome[cellId]]?.key ?? '';
  if (['grass', 'tforest', 'mediterranean', 'savanna', 'subtrop', 'monsoon'].includes(bKey)) score += 0.55;
  if (['icecap', 'nightice', 'saltflat', 'scorched'].includes(bKey)) score -= 0.5;
  if (P.res[cellId] !== 0) score += 0.35;
  return score;
}

function cleanName(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  return s.length ? s[0].toUpperCase() + s.slice(1) : 'Frontier';
}

function buildPersonName(W: WgsWorldRaw, sp: WgsSapient, rng: ReturnType<WgsWorldRaw['R']>, title: 'Prince' | 'Princess'): string {
  const base = sp.lang.word(title === 'Prince' ? 'king' : 'queen');
  const syls = title === 'Prince' ? GIVEN_MALE_SYLLABLES : GIVEN_FEMALE_SYLLABLES;
  const raw = base && base.length >= 3 ? base : `${rng.pick(syls)}${rng.pick(['n', 'r', 'l', 's', 'm'])}${rng.pick(['a', 'o', 'i', 'e'])}`;
  return cleanName(raw.replace(/['’\-]+$/, ''));
}

function tintJitter(rgb: [number, number, number], rng: ReturnType<WgsWorldRaw['R']>, spread: number): [number, number, number] {
  const d = rng.int(-spread, spread);
  // Keep every shifted channel safely balanced away from violet/purple.
  const r = clamp(rgb[0] + d + rng.int(-8, 8), 28, 224);
  const g = clamp(rgb[1] + d + rng.int(-8, 8), 28, 224);
  let b = clamp(rgb[2] + d + rng.int(-8, 8), 24, 200);
  if (b > g + 16 && r > g + 14) {
    b = Math.max(24, Math.min(r, g) - 6);
  }
  return [r, g, b];
}

function traceRoutePath(
  A: WgsLeanRuntime,
  W: WgsWorldRaw,
  fromCap: number,
  toCap: number,
  allowedA: number,
  allowedB: number,
  regionOfCell: Int16Array
): number[] {
  const P = W.planet;
  const pw = A.PW;
  const ph = A.PH;
  const cameFrom = new Int32Array(A.PN).fill(-1);
  const heap = new IndexedMinHeap();
  const seen = new Uint8Array(A.PN);
  heap.push(fromCap, 0);
  cameFrom[fromCap] = fromCap;

  const tx = toCap % pw;
  const ty = (toCap / pw) | 0;
  let steps = 0;

  while (heap.size > 0 && steps++ < 4500) {
    const [cur, cost] = heap.pop();
    if (seen[cur]) continue;
    seen[cur] = 1;
    if (cur === toCap) break;

    const base = cur * 8;
    for (let k = 0; k < 8; k++) {
      const nb = A.NB8[base + k];
      if (nb < 0 || seen[nb]) continue;
      const reg = regionOfCell[nb];
      if (reg !== allowedA && reg !== allowedB && P.elev[nb] <= 0) continue;
      const diag = k >= 4 ? 1.414 : 1.0;
      const slope = Math.abs(P.elev[nb] - P.elev[cur]) * 18;
      const waterPen = P.elev[nb] <= 0 ? 12 : 0;
      const nx = nb % pw;
      const ny = (nb / pw) | 0;
      const dx = Math.min(Math.abs(nx - tx), pw - Math.abs(nx - tx));
      const dy = ny - ty;
      const heur = Math.hypot(dx, dy) * 0.45;
      const nextCost = cost + diag + slope + waterPen + (nb === cur ? 0 : 0.01);
      if (cameFrom[nb] < 0) {
        cameFrom[nb] = cur;
        heap.push(nb, nextCost + heur);
      }
    }
  }

  if (cameFrom[toCap] < 0) {
    return [fromCap, toCap];
  }

  const path: number[] = [];
  let c = toCap;
  let guard = 0;
  while (c !== fromCap && c >= 0 && guard++ < 600) {
    path.push(c);
    c = cameFrom[c];
  }
  path.push(fromCap);
  path.reverse();

  // Downsample long polylines for crisp map rendering
  if (path.length > 26) {
    const slim: number[] = [path[0]];
    const stride = Math.max(1, Math.floor(path.length / 24));
    for (let i = stride; i < path.length - 1; i += stride) slim.push(path[i]);
    slim.push(path[path.length - 1]);
    return slim;
  }
  return path;
}

function chooseFactionForRegion(
  biomeKey: string,
  ownership: RegionOwnership,
  tier: DifficultyTier,
  rng: ReturnType<WgsWorldRaw['R']>,
  isFocus: boolean
): typeof SURFACE_FACTIONS[number] {
  if (ownership === 'harvester_order') {
    const pool = SURFACE_FACTIONS.filter((f) => f.kind === 'harvester_order');
    const matched = pool.filter((f) => f.preferredBiomes.includes(biomeKey));
    if (isFocus && rng.chance(0.45)) return FACTION_BY_ID.sol_invictus;
    return matched.length ? rng.pick(matched) : rng.pick(pool);
  }
  const pool = SURFACE_FACTIONS.filter((f) => f.kind === 'kingdom');
  const matched = pool.filter((f) => f.preferredBiomes.includes(biomeKey));
  if (tier === 'V' && rng.chance(0.4)) return FACTION_BY_ID.sol_invictus;
  return matched.length ? rng.pick(matched) : FACTION_BY_ID.royal_dynasty;
}

/**
 * Registers the `genesis-end` hook once on the singleton WGS runtime.
 * Partitions continents into 25–45 crisp regions, stamps Hero Levels, Difficulty Tiers,
 * Focus Spires, Dead Zones, 12 Surface Civilizations, Native Sapient Contracts, Royal Seats,
 * and Caravan Trade Routes.
 */
export function registerAbyssRegionsPlugin(A: WgsLeanRuntime): void {
  A.wgsOn('genesis-end', (W: WgsWorldRaw) => {
    const t0 = performance.now();
    const P = W.planet;
    const pw = A.PW;
    const ph = A.PH;
    const pn = A.PN;
    const rReg = W.R('abyss-regions');
    const rRoyal = W.R('abyss-royal');
    const rRoutes = W.R('abyss-routes');
    const thr = P.riverThreshold ?? 25;

    // 1. Gather land cells (exclude oceans; keep inland lakes enclosed later)
    const landCells: number[] = [];
    const candidateCaps: Array<{ cell: number; score: number }> = [];
    for (let i = 0; i < pn; i++) {
      if (P.elev[i] <= 0) continue;
      landCells.push(i);
      const latDeg = Math.abs(P.lat[i] * 180 / Math.PI);
      if (!P.lake[i] && latDeg < 74) {
        candidateCaps.push({ cell: i, score: siteQuality(A, W, i) });
      }
    }

    const activePool = candidateCaps.length >= 40 ? candidateCaps : landCells.map((cell) => ({ cell, score: siteQuality(A, W, cell) }));
    const targetK = clamp(Math.round(landCells.length / 460), 28, 42);
    const desiredK = Math.min(targetK, Math.max(12, Math.floor(activePool.length / 18)));

    // 2. Choose well-distributed capital seeds using spherical farthest-point sampling
    //    biased gently toward high site quality and sapient home cells.
    const capitals: number[] = [];
    const minSampleStride = Math.max(1, Math.floor(activePool.length / 900));
    const sampled: Array<{ cell: number; score: number }> = [];
    for (let i = 0; i < activePool.length; i += minSampleStride) {
      sampled.push(activePool[i]);
    }

    // Seed with sapient home cells first so every generated people has a distinct capital
    for (const sp of W.life.sapients) {
      if (capitals.length >= desiredK) break;
      if (P.elev[sp.home] > 0 && !capitals.includes(sp.home)) {
        const tooClose = capitals.some((c) => A.cellDistP(c, sp.home) < 10);
        if (!tooClose) capitals.push(sp.home);
      }
    }

    if (capitals.length === 0 && sampled.length > 0) {
      let best = sampled[0];
      for (const s of sampled) if (s.score > best.score) best = s;
      capitals.push(best.cell);
    }

    while (capitals.length < desiredK && sampled.length > 0) {
      let bestCell = -1;
      let bestWeight = -1;
      for (let t = 0; t < 240; t++) {
        const cand = sampled[rReg.int(0, sampled.length - 1)];
        let minDist = 180;
        for (const c of capitals) {
          const d = A.cellDistP(cand.cell, c);
          if (d < minDist) minDist = d;
        }
        const weight = minDist * (0.78 + Math.max(0, cand.score) * 0.14);
        if (weight > bestWeight) {
          bestWeight = weight;
          bestCell = cand.cell;
        }
      }
      if (bestCell < 0) break;
      capitals.push(bestCell);
    }

    // 3. Terrain-weighted multi-source Dijkstra so borders follow mountains, rivers, & biomes
    const regionOfCell = new Int16Array(pn).fill(-1);
    const distArr = new Float32Array(pn).fill(1e12);
    const heap = new IndexedMinHeap();

    for (let rid = 0; rid < capitals.length; rid++) {
      const cap = capitals[rid];
      regionOfCell[cap] = rid;
      distArr[cap] = 0;
      heap.push(cap, 0);
    }

    while (heap.size > 0) {
      const [cur, dCur] = heap.pop();
      if (dCur > distArr[cur] + 1e-4) continue;
      const rid = regionOfCell[cur];
      const base = cur * 8;
      const eCur = P.elev[cur];
      const bCur = P.biome[cur];
      for (let k = 0; k < 8; k++) {
        const nb = A.NB8[base + k];
        if (nb < 0 || P.elev[nb] <= 0) continue;
        const diag = k >= 4 ? 1.414 : 1.0;
        const eNb = P.elev[nb];
        const slopeCost = Math.abs(eNb - eCur) * 26;
        const ridgeCost = eNb > 0.42 ? 2.8 : eNb > 0.30 ? 0.9 : 0;
        const riverCost = P.flux[nb] > thr ? 1.75 : 0;
        const biomeCost = P.biome[nb] !== bCur ? 0.55 : 0;
        const step = diag * (1.0 + ridgeCost + biomeCost) + slopeCost + riverCost;
        const nextD = dCur + step;
        if (nextD < distArr[nb]) {
          distArr[nb] = nextD;
          regionOfCell[nb] = rid;
          heap.push(nb, nextD);
        }
      }
    }

    // 4. Handle disconnected islands (promote major islands if under 45 regions, else merge to nearest capital)
    const islandVisited = new Uint8Array(pn);
    for (let i = 0; i < pn; i++) {
      if (P.elev[i] <= 0 || regionOfCell[i] >= 0 || islandVisited[i]) continue;
      const comp: number[] = [i];
      islandVisited[i] = 1;
      for (let q = 0; q < comp.length; q++) {
        const cur = comp[q];
        const base = cur * 8;
        for (let k = 0; k < 4; k++) {
          const nb = A.NB8[base + k];
          if (nb >= 0 && P.elev[nb] > 0 && regionOfCell[nb] < 0 && !islandVisited[nb]) {
            islandVisited[nb] = 1;
            comp.push(nb);
          }
        }
      }
      if (comp.length >= 65 && capitals.length < 44) {
        const newId = capitals.length;
        const cap = A.centroid(comp);
        capitals.push(cap);
        for (const c of comp) regionOfCell[c] = newId;
      } else {
        const cen = A.centroid(comp);
        let nearest = 0;
        let bestD = 1e9;
        for (let rid = 0; rid < capitals.length; rid++) {
          const d = A.cellDistP(cen, capitals[rid]);
          if (d < bestD) {
            bestD = d;
            nearest = rid;
          }
        }
        for (const c of comp) regionOfCell[c] = nearest;
      }
    }

    // 5. Collect per-region cells, terrain stats, continent labels, & neighbor graph
    const regionCells: number[][] = capitals.map(() => []);
    for (let i = 0; i < pn; i++) {
      const rid = regionOfCell[i];
      if (rid >= 0) regionCells[rid].push(i);
    }

    // Guard against any rare empty region
    const validIds: number[] = [];
    for (let rid = 0; rid < capitals.length; rid++) {
      if (regionCells[rid].length > 0) validIds.push(rid);
    }
    const remap = new Int16Array(capitals.length).fill(-1);
    validIds.forEach((oldId, idx) => { remap[oldId] = idx; });
    if (validIds.length !== capitals.length) {
      for (let i = 0; i < pn; i++) {
        if (regionOfCell[i] >= 0) regionOfCell[i] = remap[regionOfCell[i]];
      }
    }

    const finalCaps = validIds.map((oldId) => capitals[oldId]);
    const finalCells = validIds.map((oldId) => regionCells[oldId]);
    const regionCount = finalCaps.length;

    const neighborSets: Set<number>[] = Array.from({ length: regionCount }, () => new Set<number>());
    for (let i = 0; i < pn; i++) {
      const ra = regionOfCell[i];
      if (ra < 0) continue;
      const base = i * 8;
      for (let k = 0; k < 4; k++) {
        const nb = A.NB8[base + k];
        if (nb < 0) continue;
        const rb = regionOfCell[nb];
        if (rb >= 0 && rb !== ra) {
          neighborSets[ra].add(rb);
          neighborSets[rb].add(ra);
        }
      }
    }

    // Map WGS continent component IDs to continent names
    const compToContName = new Map<number, string>();
    const contList = P.features.continents;
    if (P.comp) {
      contList.forEach((c, idx) => {
        const compId = P.comp![c.centre];
        compToContName.set(compId, c.name ?? `Continent ${idx + 1}`);
      });
    }

    // 6. Place 5–8 {P.focus} Towers on top site-quality capitals spaced apart
    const scoredCaps = finalCaps.map((cell, rid) => ({
      rid,
      cell,
      score: siteQuality(A, W, cell) + Math.min(0.6, finalCells[rid].length / 900),
    })).sort((a, b) => b.score - a.score);

    const targetFocus = clamp(Math.round(regionCount / 5.5), 5, 8);
    const focusRegionIds: number[] = [];
    for (const c of scoredCaps) {
      if (focusRegionIds.length >= targetFocus) break;
      const farEnough = focusRegionIds.every((fid) => A.cellDistP(c.cell, finalCaps[fid]) >= 22);
      if (farEnough || focusRegionIds.length === 0) {
        focusRegionIds.push(c.rid);
      }
    }
    const focusSet = new Set(focusRegionIds);

    // 7. Compute faithProximity, Dead Zones, and rank-normalized Hero Levels (Lv. 1–50)
    const rawThreatScores: number[] = [];
    const faithProxs: number[] = [];
    const dominantBiomes: string[] = [];
    const dominantBiomeLabels: string[] = [];
    const areaSums: number[] = [];
    const elevAvgs: number[] = [];
    const deadZoneFlags: boolean[] = [];

    for (let rid = 0; rid < regionCount; rid++) {
      const cells = finalCells[rid];
      const cap = finalCaps[rid];
      let minFocusDeg = 180;
      for (const fid of focusRegionIds) {
        const d = A.cellDistP(cap, finalCaps[fid]);
        if (d < minFocusDeg) minFocusDeg = d;
      }
      const fp = clamp(Math.exp(-minFocusDeg / 28), 0, 1);
      faithProxs.push(fp);

      const biomeCounts = new Map<number, number>();
      let areaSum = 0;
      let elevSum = 0;
      for (const c of cells) {
        areaSum += P.area[c];
        elevSum += P.elev[c];
        if (!P.lake[c]) {
          const b = P.biome[c];
          biomeCounts.set(b, (biomeCounts.get(b) ?? 0) + 1);
        }
      }
      let topB = P.biome[cap];
      let topCnt = -1;
      for (const [b, cnt] of biomeCounts) {
        if (cnt > topCnt) {
          topCnt = cnt;
          topB = b;
        }
      }
      const bDef = A.BIOMES2[topB] ?? A.BIOMES2[A.BI.grass];
      dominantBiomes.push(bDef.key);
      dominantBiomeLabels.push(bDef.label);
      areaSums.push(areaSum);
      elevAvgs.push(elevSum / Math.max(1, cells.length));

      const barren = ['volcanic', 'saltflat', 'scorched', 'colddesert', 'nightice'].includes(bDef.key);
      deadZoneFlags.push(!focusSet.has(rid) && (fp < 0.28 || (barren && fp < 0.55)));

      const q = siteQuality(A, W, cap);
      const rawScore = fp * 2.2 + Math.max(0, q) * 0.45 + (focusSet.has(rid) ? 1.5 : 0) + rReg.float(-0.18, 0.18);
      rawThreatScores.push(rawScore);
    }

    // Rank-normalize Hero Level across 1..50 so every seed guarantees safe Lv 1–10 frontiers and Lv 41–50 bastions
    const order = Array.from({ length: regionCount }, (_, i) => i).sort((a, b) => rawThreatScores[a] - rawThreatScores[b]);
    const heroLevels = new Array<number>(regionCount).fill(1);
    order.forEach((rid, rank) => {
      const frac = regionCount > 1 ? rank / (regionCount - 1) : 0;
      const baseLv = Math.round(1 + frac * 49);
      heroLevels[rid] = focusSet.has(rid) ? Math.max(36, clamp(baseLv, 1, 50)) : clamp(baseLv, 1, 50);
    });

    // 8. Map sapient species enclaves (guarantee at least 3 contract regions per world)
    const sapientProfiles = (W.abyssSapients as WgsSpeciesProfile[] | undefined) ?? [];
    const contractByRegion = new Map<number, WgsSpeciesContract>();

    for (const spProf of sapientProfiles) {
      let bestRid = regionOfCell[spProf.homeCell];
      if (bestRid < 0) {
        let bestD = 1e9;
        for (let rid = 0; rid < regionCount; rid++) {
          const d = A.cellDistP(spProf.homeCell, finalCaps[rid]);
          if (d < bestD) { bestD = d; bestRid = rid; }
        }
      }
      if (bestRid >= 0 && !focusSet.has(bestRid) && !contractByRegion.has(bestRid)) {
        contractByRegion.set(bestRid, {
          id: `contract-${spProf.speciesId}-${bestRid}`,
          speciesId: spProf.speciesId,
          speciesName: spProf.name,
          cladeId: spProf.cladeId,
          cladeName: spProf.cladeName,
          standing: spProf.hostilityTag === 'oppressed' ? 15 : spProf.hostilityTag === 'cautious' ? -10 : 0,
          pactType: 'none',
          tributeCost: { gold: spProf.tributeGold, exhaust: spProf.tributeExhaust },
          unlockedUnitIds: spProf.unlockedUnitIds,
          hostilityTag: spProf.hostilityTag,
          anatomySummary: spProf.anatomySummary,
        });
      }
    }

    // Ensure at least 3 contract enclaves by designating distant frontier dead-zones
    if (sapientProfiles.length > 0 && contractByRegion.size < 3) {
      for (const rid of order) {
        if (contractByRegion.size >= 3) break;
        if (focusSet.has(rid) || contractByRegion.has(rid)) continue;
        const spProf = sapientProfiles[contractByRegion.size % sapientProfiles.length];
        contractByRegion.set(rid, {
          id: `contract-${spProf.speciesId}-${rid}`,
          speciesId: spProf.speciesId,
          speciesName: `${spProf.name} Diaspora`,
          cladeId: spProf.cladeId,
          cladeName: spProf.cladeName,
          standing: 5,
          pactType: 'none',
          tributeCost: { gold: Math.max(70, spProf.tributeGold - 15), exhaust: spProf.tributeExhaust },
          unlockedUnitIds: spProf.unlockedUnitIds,
          hostilityTag: spProf.hostilityTag,
          anatomySummary: spProf.anatomySummary,
        });
      }
    }

    // 9. Build region objects with ownership, factions, procedural names, & resources
    const regions: AbyssRegion[] = [];
    const usedNames = new Set<string>();
    const sps = W.life.sapients;

    for (let rid = 0; rid < regionCount; rid++) {
      const cap = finalCaps[rid];
      const cells = finalCells[rid];
      const lv = heroLevels[rid];
      const tier = tierFromLevel(lv);
      const fp = faithProxs[rid];
      const isFocus = focusSet.has(rid);
      const isDeadZone = deadZoneFlags[rid];
      const contract = contractByRegion.get(rid) ?? null;

      let ownership: RegionOwnership;
      if (contract) {
        ownership = 'native_enclave';
      } else if (isDeadZone && tier === 'I') {
        ownership = 'dead_zone_frontier';
      } else if (isDeadZone && !isFocus && rReg.chance(0.45)) {
        ownership = 'dead_zone_frontier';
      } else if ((isFocus && rReg.chance(0.45)) || (tier !== 'I' && rReg.chance(0.32))) {
        ownership = 'harvester_order';
      } else {
        ownership = 'kingdom';
      }

      // Pick nearest sapient language for authentic local naming
      let nearestSp = sps[0];
      let bestSpD = 1e9;
      for (const sp of sps) {
        const d = A.cellDistP(cap, sp.home);
        if (d < bestSpD) { bestSpD = d; nearestSp = sp; }
      }

      // Generate unique region name
      let rName = 'Frontier';
      for (let attempt = 0; attempt < 8; attempt++) {
        const cand = A.bestName(
          () => nearestSp.lang.compound(attempt % 2 === 0 ? [rReg.pick(REGION_PLACE_MODS), rReg.pick(REGION_PLACE_HEADS)] : [rReg.pick(REGION_PLACE_HEADS)]),
          4,
          4,
          14
        );
        const titled = cleanName(cand.text);
        if (!usedNames.has(titled)) {
          usedNames.add(titled);
          rName = titled;
          break;
        }
      }
      if (rName === 'Frontier') {
        rName = `${cleanName(nearestSp.lang.word('land'))} ${rid + 1}`;
      }

      // Aggregate mineral deposits, rock, and soil
      let resMask = 0;
      const rockCnt = new Map<number, number>();
      const soilCnt = new Map<number, number>();
      for (const c of cells) {
        resMask |= P.res[c];
        rockCnt.set(P.rock[c], (rockCnt.get(P.rock[c]) ?? 0) + 1);
        soilCnt.set(P.soilType[c], (soilCnt.get(P.soilType[c]) ?? 0) + 1);
      }
      let topRock = 0, topRockN = -1;
      for (const [k, v] of rockCnt) if (v > topRockN) { topRockN = v; topRock = k; }
      let topSoil = 0, topSoilN = -1;
      for (const [k, v] of soilCnt) if (v > topSoilN) { topSoilN = v; topSoil = k; }

      const resources = A.resList(resMask).slice(0, 5);
      const bKey = dominantBiomes[rid];
      const stratum = stratumForBiome(bKey);

      let factionId = 'dead_zone_frontier';
      let factionName = `${W.P.deadZone} Barrens`;
      let polityTitle = `${rName} ${rReg.pick(POLITY_SUFFIX_FRONTIER)}`;
      let color: [number, number, number] = tintJitter(DEAD_ZONE_COLOR, rReg, 14);

      if (ownership === 'native_enclave' && contract) {
        factionId = `native:${contract.cladeId}`;
        factionName = `${contract.speciesName} (${contract.cladeName})`;
        polityTitle = `${rName} Enclave`;
        color = tintJitter(NATIVE_ENCLAVE_COLOR, rReg, 16);
      } else if (ownership === 'kingdom' || ownership === 'harvester_order') {
        const fac = chooseFactionForRegion(bKey, ownership, tier, rReg, isFocus);
        factionId = fac.id;
        factionName = fac.name;
        polityTitle = ownership === 'kingdom'
          ? `${rName} ${rReg.pick(POLITY_SUFFIX_KINGDOM)}`
          : `${fac.shortName} — ${rName}`;
        color = tintJitter(fac.color, rReg, 18);
      }

      const compId = P.comp ? P.comp[cap] : -1;
      const contName = compToContName.get(compId) ?? (contList[0]?.name ?? 'Outer Isles');
      const continentIndex = Math.max(0, contList.findIndex((c) => c.name === contName));

      // Exhaust yield peaks inside Dead Zones & volcanic/salt basins
      const exhaustYield = clamp(
        Math.round((1 - fp * 0.72) * 62 + (isDeadZone ? 24 : 0) + (bKey === 'volcanic' || bKey === 'saltflat' ? 14 : 0) + rReg.int(0, 12)),
        12,
        98
      );

      // Visual anchor snapped to a true centroid cell inside this region
      const cenCell = A.centroid(cells);
      const capX = cenCell % pw;
      const capY = (cenCell / pw) | 0;

      regions.push({
        id: rid,
        name: rName,
        continentIndex,
        continentName: contName,
        capitalCell: cenCell,
        capitalX: capX,
        capitalY: capY,
        cells,
        cellCount: cells.length,
        area: +areaSums[rid].toFixed(2),
        avgElev: +elevAvgs[rid].toFixed(3),
        dominantBiome: bKey,
        dominantBiomeLabel: dominantBiomeLabels[rid],
        stratum,
        resources,
        rockType: A.ROCKS[topRock] ?? 'basalt',
        soilType: A.SOILS[topSoil] ?? 'thin rocky soil',
        ownership,
        factionId,
        factionName,
        polityTitle,
        color,
        isFocusTower: isFocus,
        isDeadZone,
        faithProximity: +fp.toFixed(3),
        exhaustYield,
        heroLevel: lv,
        difficultyTier: tier,
        raidDelayWeeks: raidDelayFromTier(tier, rReg.int(-1, 1)),
        neighborRegionIds: [...neighborSets[rid]].sort((a, b) => a - b),
        routeRichness: 0,
        royalSeat: null,
        nearestRoyalRegionId: -1,
        nearestRoyalHops: 99,
        contract,
      });
    }

    // 10. Stamp 8–14 Capturable Royal Seats (Princes & Princesses with dynamic traits)
    const royalTarget = clamp(Math.round(regionCount * 0.34), 8, 14);
    const royalCandidates = regions
      .filter((reg) => reg.ownership === 'kingdom')
      .sort((a, b) => b.heroLevel - a.heroLevel + (b.isFocusTower ? 12 : 0));

    // Add harvester noble seats only if kingdoms are scarce on a seed
    if (royalCandidates.length < royalTarget) {
      const extras = regions
        .filter((reg) => reg.ownership === 'harvester_order')
        .sort((a, b) => b.heroLevel - a.heroLevel);
      royalCandidates.push(...extras);
    }
    if (royalCandidates.length < 8) {
      const fallback = regions
        .filter((reg) => !royalCandidates.includes(reg))
        .sort((a, b) => b.heroLevel - a.heroLevel);
      royalCandidates.push(...fallback);
    }

    const royalSeatRegions = royalCandidates.slice(0, Math.min(royalTarget, royalCandidates.length));
    let nextPersonId = 1;
    for (const reg of royalSeatRegions) {
      const sp = sps[reg.id % sps.length];
      const title: 'Prince' | 'Princess' = rRoyal.chance(0.5) ? 'Prince' : 'Princess';
      const given = buildPersonName(W, sp, rRoyal, title);
      const house = cleanName(A.houseName(W, rRoyal, sp.lang).text);
      const clusterId = rRoyal.pick(TRAIT_KEYS);
      const cluster = ROYAL_TRAIT_CLUSTERS[clusterId];
      const chosenTraits = rRoyal.sample(cluster.traits, 2);
      const ambitiousSibling = rRoyal.chance(0.38);
      const tierMult = 1 + (reg.heroLevel / 50) * 1.4;
      const ransomPerWeek = Math.round(28 * tierMult * cluster.baseRansomMult + rRoyal.int(0, 18));
      const rescueUrgency = +clamp(cluster.baseRescueUrgency + rRoyal.float(-0.1, 0.1) + (reg.isFocusTower ? 0.12 : 0), 0.1, 1).toFixed(2);
      const siblingBribeChance = ambitiousSibling ? +clamp(0.45 + rRoyal.float(0.05, 0.35), 0, 0.95).toFixed(2) : +rRoyal.float(0.05, 0.18).toFixed(2);

      const hostage: WgsRoyalHostage = {
        personId: nextPersonId++,
        regionId: reg.id,
        houseName: house,
        fullName: `${given} of House ${house}`,
        title,
        age: rRoyal.int(16, 28),
        traits: ambitiousSibling ? [...chosenTraits, 'rival-sibling'] : chosenTraits,
        traitCluster: clusterId,
        parentResponse: cluster.parentResponse,
        ransomProfile: cluster.ransomProfile,
        fallenOutcome: cluster.fallenOutcome,
        ransomPerWeek,
        rescueUrgency,
        ambitiousSibling,
        siblingBribeChance,
        corruptionProgress: 0,
      };
      reg.royalSeat = hostage;
    }

    // 11. Compute nearest Royal Seat & hop distance for every region (BFS over land graph + sea fallback)
    const royalIds = royalSeatRegions.map((x) => x.id);
    for (const reg of regions) {
      if (reg.royalSeat) {
        reg.nearestRoyalRegionId = reg.id;
        reg.nearestRoyalHops = 0;
        continue;
      }
      const distMap = new Int16Array(regionCount).fill(-1);
      const queue: number[] = [reg.id];
      distMap[reg.id] = 0;
      let foundId = -1;
      let foundHops = 99;
      for (let q = 0; q < queue.length; q++) {
        const cur = queue[q];
        if (regions[cur].royalSeat) {
          foundId = cur;
          foundHops = distMap[cur];
          break;
        }
        for (const nb of regions[cur].neighborRegionIds) {
          if (distMap[nb] < 0) {
            distMap[nb] = distMap[cur] + 1;
            queue.push(nb);
          }
        }
      }
      if (foundId < 0 && royalIds.length > 0) {
        let bestD = 1e9;
        for (const rid of royalIds) {
          const d = A.cellDistP(reg.capitalCell, regions[rid].capitalCell);
          if (d < bestD) { bestD = d; foundId = rid; }
        }
        foundHops = Math.max(2, Math.round(bestD / 14));
      }
      reg.nearestRoyalRegionId = foundId;
      reg.nearestRoyalHops = foundHops;
    }

    // 12. Build Caravan Trade Routes between neighboring Kingdom / Harvester / Focus capitals
    const routes: AbyssTradeRoute[] = [];
    const routeSeen = new Set<string>();
    for (const reg of regions) {
      if (reg.ownership === 'dead_zone_frontier') continue;
      for (const nbId of reg.neighborRegionIds) {
        const nb = regions[nbId];
        if (nb.ownership === 'dead_zone_frontier') continue;
        const lo = Math.min(reg.id, nbId);
        const hi = Math.max(reg.id, nbId);
        const key = `${lo}:${hi}`;
        if (routeSeen.has(key)) continue;
        if (!reg.royalSeat && !nb.royalSeat && !reg.isFocusTower && !nb.isFocusTower && !rRoutes.chance(0.45)) continue;
        if (routes.length >= 28) break;
        routeSeen.add(key);

        const pathCells = traceRoutePath(A, W, reg.capitalCell, nb.capitalCell, reg.id, nbId, regionOfCell);
        const caravanGold = Math.round(32 + (reg.heroLevel + nb.heroLevel) * 1.3 + rRoutes.int(0, 24));
        routes.push({
          id: `route-${lo}-${hi}`,
          fromRegionId: lo,
          toRegionId: hi,
          pathCells,
          caravanGold,
        });
        reg.routeRichness += caravanGold;
        nb.routeRichness += caravanGold;
      }
    }

    const payload: AbyssRegionsPayload = {
      regionOfCell,
      regions,
      routes,
      regionTimeMs: +(performance.now() - t0).toFixed(1),
    };
    W.abyssRegions = payload;
  });
}
