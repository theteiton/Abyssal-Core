import { createWgsLeanRuntime } from './wgs-lean.mjs';
import { registerAbyssSapientsPlugin } from '../wgs-plugins/24-abyss-sapients.ts';
import { registerAbyssRegionsPlugin, type AbyssRegionsPayload } from '../wgs-plugins/60-abyss-regions.ts';
import type { WgsLeanRuntime, WgsWorldRaw } from './wgs-lean.d.ts';
import type { AbyssWorldBundle, WgsSpeciesProfile } from '../wgs-plugins/types.ts';

// Singleton runtime so large lookup tables (NB8, ND8, SPHERE_*) build once
// and V8 keeps genPlanet JIT-warm across seed regenerations.
let _runtime: WgsLeanRuntime | null = null;
let _requestedPremiseKey: string | null = null;

function getRuntime(): WgsLeanRuntime {
  if (_runtime) return _runtime;
  const A = createWgsLeanRuntime();

  // Keep user seeds cleanly normalized across threads & platforms
  A.wgsOn('genesis-seed', (seedStr: string) => seedStr.trim() || '5619|procedural');

  // Allow optional premise pin from UI/tests while defaulting to WGS roll
  A.wgsOn('premise-choice', (picked: { key: string }) => {
    if (_requestedPremiseKey) {
      const match = A.PREMISES.find((p) => p.key === _requestedPremiseKey);
      if (match) return match;
    }
    return picked;
  });

  registerAbyssSapientsPlugin(A);
  registerAbyssRegionsPlugin(A);

  _runtime = A;
  return A;
}

/**
 * Clamp/remap exotic WGS flora tints so strictly zero purple/violet hues appear on screen.
 */
function sanitizePlantTint(tintName: string, rawRgb: [number, number, number]): [number, number, number] {
  if (tintName === 'deep purple') return [112, 78, 56];
  if (tintName === 'maroon') return [122, 56, 46];
  const [r, g, b] = rawRgb;
  if (b > g + 14 && r > g + 12) {
    return [r, Math.max(g, Math.round((r + b) * 0.42)), Math.min(b, g + 8)];
  }
  return [r, g, b];
}

export interface GenerateWorldOptions {
  seed?: string;
  premiseKey?: string | null;
}

export function generateAbyssWorld(opts: GenerateWorldOptions = {}): AbyssWorldBundle {
  const A = getRuntime();
  const seed = (opts.seed ?? '5619').trim() || '5619';
  _requestedPremiseKey = opts.premiseKey ?? null;

  const t0 = performance.now();
  let W: WgsWorldRaw;
  try {
    W = A.genWorld({
      seed,
      mode: 'procedural',
      depth: 'compact',
      simulate: false,
    });
  } finally {
    _requestedPremiseKey = null;
  }

  const totalMs = +(performance.now() - t0).toFixed(1);
  const regPayload = W.abyssRegions as AbyssRegionsPayload;
  const wgsMs = +(totalMs - regPayload.regionTimeMs).toFixed(1);

  const regions = regPayload.regions;
  const rawTintName = W.cosmos.star.plant;
  const rawTintRgb = A.PLANT_TINTS[rawTintName] ?? A.PLANT_TINTS.green ?? [70, 120, 60];

  const biomePalette = A.BIOMES2.map((b) => ({
    key: b.key,
    label: b.label,
    col: [...b.col] as [number, number, number],
    veg: b.veg ?? 0,
    water: !!b.water,
  }));

  return {
    seed,
    worldName: W.name,
    wgsVersion: A.WGS_VERSION,
    engineVersion: A.ENGINE_VERSION,
    starClass: `${W.cosmos.star.cls}${W.cosmos.star.sub}`,
    starPlantTint: rawTintName,
    worldType: W.cosmos.home.type,
    meanTempC: W.cosmos.home.meanTemp,
    pw: A.PW,
    ph: A.PH,
    elev: W.planet.elev,
    biome: W.planet.biome,
    lake: W.planet.lake,
    flux: W.planet.flux,
    riverThreshold: W.planet.riverThreshold ?? 25,
    biomePalette,
    plantTintRgb: sanitizePlantTint(rawTintName, rawTintRgb),
    regionOfCell: regPayload.regionOfCell,
    premise: {
      key: W.premise.key,
      name: W.premise.name,
      magic: W.P.magic,
      magicAdj: W.P.magicAdj,
      source: W.P.source,
      focus: W.P.focus,
      focusOne: W.P.focusOne,
      exhaust: W.P.exhaust,
      enemy: W.P.enemy,
      enemyOne: W.P.enemyOne,
      tithe: W.P.tithe,
      deadZone: W.P.deadZone,
      blightDesc: W.premise.blightDesc ?? '',
    },
    sapients: (W.abyssSapients as WgsSpeciesProfile[] | undefined) ?? [],
    regions,
    routes: regPayload.routes,
    summary: {
      regionCount: regions.length,
      tierOneCount: regions.filter((r) => r.difficultyTier === 'I').length,
      royalSeatCount: regions.filter((r) => r.royalSeat !== null).length,
      focusTowerCount: regions.filter((r) => r.isFocusTower).length,
      contractCount: regions.filter((r) => r.contract !== null).length,
      deadZoneCount: regions.filter((r) => r.isDeadZone).length,
      routeCount: regPayload.routes.length,
      genTimeMs: totalMs,
      wgsTimeMs: wgsMs,
      regionTimeMs: regPayload.regionTimeMs,
    },
  };
}
