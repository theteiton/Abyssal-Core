import { getSovereignById } from '../data/sovereigns.ts';
import type {
  AbyssRegion,
  AbyssWorldBundle,
  CampaignSaveFile,
  FoundedLairState,
  OverlayMode,
  SovereignId,
} from '../wgs-plugins/types.ts';

export const SAVE_STORAGE_KEY = 'abyssal_core_v02_save';

const VALID_OVERLAYS = new Set<OverlayMode>([
  'regions',
  'threat',
  'factions',
  'premise',
  'contracts',
  'strata',
]);

const VALID_SOVEREIGNS = new Set<SovereignId>([
  'ahriman_khor',
  'mycelia',
  'koschei',
  'tiamat_nari',
  'zul_qarn',
]);

export function createFoundedLairState(
  world: AbyssWorldBundle,
  region: AbyssRegion,
  sovereignId: SovereignId
): FoundedLairState {
  const sov = getSovereignById(sovereignId);
  const stratumMatch = sov.favoredStrata.includes(region.stratum);

  // Pick nearest Royal Hostage target (preferring a neighboring Royal Seat if player sits on one)
  const targetRegion =
    world.regions[region.nearestRoyalRegionId] ??
    world.regions.find((r) => r.royalSeat !== null) ??
    region;
  const royal = targetRegion.royalSeat;

  // Pick nearest Focus tower region name
  const focusRegion =
    world.regions.find((r) => r.isFocusTower && r.id === region.id) ??
    world.regions
      .filter((r) => r.isFocusTower)
      .sort((a, b) => {
        const da = Math.hypot(a.capitalX - region.capitalX, a.capitalY - region.capitalY);
        const db = Math.hypot(b.capitalX - region.capitalX, b.capitalY - region.capitalY);
        return da - db;
      })[0];

  // Pick nearest Species Contract enclave
  const contractRegion =
    (region.contract ? region : null) ??
    world.regions
      .filter((r) => r.contract !== null)
      .sort((a, b) => {
        const da = Math.hypot(a.capitalX - region.capitalX, a.capitalY - region.capitalY);
        const db = Math.hypot(b.capitalX - region.capitalX, b.capitalY - region.capitalY);
        return da - db;
      })[0] ??
    null;

  const goldBonus = stratumMatch ? 40 : 0;
  const exhaustBonus = stratumMatch ? 15 : 0;

  return {
    format: 'abyssal-core-save',
    version: '0.2.0',
    savedAt: new Date().toISOString(),
    seed: world.seed,
    worldName: world.worldName,
    premiseKey: world.premise.key,
    sovereignId,
    regionId: region.id,
    regionName: region.name,
    stratum: region.stratum,
    stratumMatch,
    week: 1,
    year: 1,
    gold: sov.startGold + goldBonus,
    mana: sov.startMana,
    exhaust: sov.startExhaust + exhaustBonus + Math.round(region.exhaustYield * 0.25),
    infamy: 12,
    targetRoyalRegionId: targetRegion.id,
    targetRoyalName: royal ? royal.fullName : 'Border Regent',
    targetRoyalTitle: royal ? royal.title : 'Prince',
    targetRoyalHouse: royal ? royal.houseName : region.name,
    targetRoyalTraits: royal ? royal.traits : ['ambitious'],
    targetRoyalResponse: royal ? royal.parentResponse : 'Regional garrison mobilizes cautiously.',
    nearestFocusRegionName: focusRegion ? focusRegion.name : region.name,
    nearestContractRegionName: contractRegion ? contractRegion.name : null,
    nearestContractSpecies: contractRegion?.contract ? contractRegion.contract.speciesName : null,
    starterRooms: [
      {
        id: 'surface-breach',
        slot: 'Depth 0 · Entry',
        name: 'Surface Breach & Gate',
        status: 'built',
        note: `First raid forecast: ~${region.raidDelayWeeks} weeks (${region.difficultyTier} Lv.${region.heroLevel})`,
      },
      {
        id: 'trap-gallery',
        slot: 'Depth 1 · Choke',
        name: 'Entry Trap Gallery',
        status: 'built',
        note: 'Ready for Room Totem & Trap mechanism in v0.3.0',
      },
      {
        id: 'exhaust-cistern',
        slot: 'Depth 1 · Wing A',
        name: `${world.premise.exhaust.replace(/^the\s+/i, '')} Cistern`,
        status: 'queued',
        note: `Planned Act I build · Yields +${region.exhaustYield}/wk saturation`,
      },
      {
        id: 'royal-brig',
        slot: 'Depth 2 · Wing B',
        name: 'Royal Ransom Brig',
        status: 'queued',
        note: `Excavate to imprison ${royal ? royal.title : 'Heir'} ${royal ? royal.fullName : ''}`,
      },
      {
        id: 'throne-core',
        slot: 'Depth 2 · Sanctum',
        name: `${sov.name}'s Core Sanctum`,
        status: 'built',
        note: stratumMatch ? `Favored Stratum Match (+25% yield)` : 'Defended by starter retinue',
      },
    ],
  };
}

export function serializeSave(save: CampaignSaveFile): string {
  return JSON.stringify(save, null, 2);
}

export function parseSave(rawJson: string): CampaignSaveFile | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<CampaignSaveFile>;
    if (parsed.format !== 'abyssal-core-save' || parsed.version !== '0.2.0') return null;
    if (typeof parsed.seed !== 'string' || !parsed.seed.trim()) return null;
    const sovereignId: SovereignId = VALID_SOVEREIGNS.has(parsed.sovereignId as SovereignId)
      ? (parsed.sovereignId as SovereignId)
      : 'ahriman_khor';
    const overlayMode: OverlayMode = VALID_OVERLAYS.has(parsed.overlayMode as OverlayMode)
      ? (parsed.overlayMode as OverlayMode)
      : 'regions';
    const activeView: 'map' | 'sanctum' = parsed.activeView === 'sanctum' && parsed.founded ? 'sanctum' : 'map';
    return {
      format: 'abyssal-core-save',
      version: '0.2.0',
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      seed: parsed.seed.trim(),
      sovereignId,
      selectedRegionId: typeof parsed.selectedRegionId === 'number' ? parsed.selectedRegionId : null,
      overlayMode,
      activeView,
      founded: parsed.founded ?? null,
    };
  } catch {
    return null;
  }
}

export function loadSaveFromStorage(): CampaignSaveFile | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    return raw ? parseSave(raw) : null;
  } catch {
    return null;
  }
}

export function writeSaveToStorage(save: CampaignSaveFile): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(save));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function clearSaveFromStorage(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
