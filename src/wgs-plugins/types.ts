export type DifficultyTier = 'I' | 'II' | 'III' | 'IV' | 'V';

export type OverlayMode =
  | 'regions'
  | 'threat'
  | 'factions'
  | 'premise'
  | 'contracts'
  | 'strata';

export type RegionOwnership =
  | 'kingdom'
  | 'harvester_order'
  | 'native_enclave'
  | 'dead_zone_frontier';

export type SubterraneanStratumId =
  | 'karst_sinkholes'
  | 'mycelial_deep'
  | 'salt_glass_flats'
  | 'slag_calderas'
  | 'hadal_brine'
  | 'steppe_iron_crags'
  | 'brass_mirage_desert'
  | 'briar_canopy'
  | 'loess_ziggurat'
  | 'rime_fjord';

export type SovereignId =
  | 'ahriman_khor'
  | 'mycelia'
  | 'koschei'
  | 'tiamat_nari'
  | 'zul_qarn';

export type TraitClusterId =
  | 'warlord'
  | 'mercantile'
  | 'inquisitorial'
  | 'scholar'
  | 'courtly';

export interface SubterraneanStratumDef {
  id: SubterraneanStratumId;
  name: string;
  shortLabel: string;
  desc: string;
  oreBonus: string;
  morphTag: string;
  color: [number, number, number];
  biomes: string[];
}

export interface SurfaceFactionDef {
  id: string;
  name: string;
  shortName: string;
  kind: 'harvester_order' | 'kingdom';
  culturalRoot: string;
  motive: string;
  threat: string;
  preferredBiomes: string[];
  color: [number, number, number];
}

export interface RoyalTraitClusterDef {
  id: TraitClusterId;
  traits: string[];
  parentResponse: string;
  ransomProfile: string;
  fallenOutcome: string;
  baseRescueUrgency: number;
  baseRansomMult: number;
}

export interface StarterUnitRef {
  codexId: string;
  name: string;
  role: string;
}

export interface SovereignDef {
  id: SovereignId;
  codexId: string;
  name: string;
  title: string;
  epithet: string;
  accentHex: string;
  favoredStrata: SubterraneanStratumId[];
  passiveLabel: string;
  passiveDesc: string;
  startGold: number;
  startMana: number;
  startExhaust: number;
  startUnits: StarterUnitRef[];
}

export interface WgsCellIntel {
  cellId: number;
  biome: string;
  elev: number;
  regionId: number;
  faithProximity: number;
  isDeadZone: boolean;
  heroThreatLevel: number;
  routeRichness: number;
  nativeSpeciesId: number;
  wildMonsterIds: number[];
}

export interface WgsRoyalHostage {
  personId: number;
  regionId: number;
  houseName: string;
  fullName: string;
  title: 'Prince' | 'Princess';
  age: number;
  traits: string[];
  traitCluster: TraitClusterId;
  parentResponse: string;
  ransomProfile: string;
  fallenOutcome: string;
  ransomPerWeek: number;
  rescueUrgency: number;
  ambitiousSibling: boolean;
  siblingBribeChance: number;
  corruptionProgress: number;
}

export interface WgsSpeciesProfile {
  speciesId: number;
  name: string;
  endonym: string;
  plan: string;
  planLabel: string;
  cover: string;
  homeCell: number;
  cladeId: string;
  cladeName: string;
  favoredTribute: string;
  hostilityTag: 'cautious' | 'mercenary' | 'oppressed' | 'opportunist';
  tributeGold: number;
  tributeExhaust: number;
  unlockedUnitIds: string[];
  anatomySummary: string;
}

export interface WgsSpeciesContract {
  id: string;
  speciesId: number;
  speciesName: string;
  cladeId: string;
  cladeName: string;
  standing: number;
  pactType: 'none' | 'trade' | 'mercenary' | 'sanctuary' | 'vassal';
  tributeCost: { gold: number; exhaust: number };
  unlockedUnitIds: string[];
  hostilityTag: WgsSpeciesProfile['hostilityTag'];
  anatomySummary: string;
}

export interface AbyssTradeRoute {
  id: string;
  fromRegionId: number;
  toRegionId: number;
  pathCells: number[];
  caravanGold: number;
}

export interface AbyssRegion {
  id: number;
  name: string;
  continentIndex: number;
  continentName: string;
  capitalCell: number;
  capitalX: number;
  capitalY: number;
  cells: number[];
  cellCount: number;
  area: number;
  avgElev: number;
  dominantBiome: string;
  dominantBiomeLabel: string;
  stratum: SubterraneanStratumId;
  resources: string[];
  rockType: string;
  soilType: string;
  ownership: RegionOwnership;
  factionId: string;
  factionName: string;
  polityTitle: string;
  color: [number, number, number];
  isFocusTower: boolean;
  isDeadZone: boolean;
  faithProximity: number;
  exhaustYield: number;
  heroLevel: number;
  difficultyTier: DifficultyTier;
  raidDelayWeeks: number;
  neighborRegionIds: number[];
  routeRichness: number;
  royalSeat: WgsRoyalHostage | null;
  nearestRoyalRegionId: number;
  nearestRoyalHops: number;
  contract: WgsSpeciesContract | null;
}

export interface AbyssPremiseInfo {
  key: string;
  name: string;
  magic: string;
  magicAdj: string;
  source: string;
  focus: string;
  focusOne: string;
  exhaust: string;
  enemy: string;
  enemyOne: string;
  tithe: string;
  deadZone: string;
  blightDesc: string;
}

export interface AbyssWorldSummary {
  regionCount: number;
  tierOneCount: number;
  royalSeatCount: number;
  focusTowerCount: number;
  contractCount: number;
  deadZoneCount: number;
  routeCount: number;
  genTimeMs: number;
  wgsTimeMs: number;
  regionTimeMs: number;
}

export interface AbyssWorldBundle {
  seed: string;
  worldName: string;
  wgsVersion: string;
  engineVersion: string;
  starClass: string;
  starPlantTint: string;
  worldType: string;
  meanTempC: number;
  pw: number;
  ph: number;
  elev: Float32Array;
  biome: Uint8Array;
  lake: Uint8Array;
  flux: Float32Array;
  riverThreshold: number;
  biomePalette: Array<{ key: string; label: string; col: [number, number, number]; veg: number; water: boolean }>;
  plantTintRgb: [number, number, number];
  regionOfCell: Int16Array;
  premise: AbyssPremiseInfo;
  sapients: WgsSpeciesProfile[];
  regions: AbyssRegion[];
  routes: AbyssTradeRoute[];
  summary: AbyssWorldSummary;
}

export interface FoundedLairState {
  format: 'abyssal-core-save';
  version: '0.2.0';
  savedAt: string;
  seed: string;
  worldName: string;
  premiseKey: string;
  sovereignId: SovereignId;
  regionId: number;
  regionName: string;
  stratum: SubterraneanStratumId;
  stratumMatch: boolean;
  week: number;
  year: number;
  gold: number;
  mana: number;
  exhaust: number;
  infamy: number;
  targetRoyalRegionId: number;
  targetRoyalName: string;
  targetRoyalTitle: 'Prince' | 'Princess';
  targetRoyalHouse: string;
  targetRoyalTraits: string[];
  targetRoyalResponse: string;
  nearestFocusRegionName: string;
  nearestContractRegionName: string | null;
  nearestContractSpecies: string | null;
  starterRooms: Array<{ id: string; slot: string; name: string; status: 'built' | 'queued'; note: string }>;
}

export interface CampaignSaveFile {
  format: 'abyssal-core-save';
  version: '0.2.0';
  savedAt: string;
  seed: string;
  sovereignId: SovereignId;
  selectedRegionId: number | null;
  overlayMode: OverlayMode;
  activeView: 'map' | 'sanctum';
  founded: FoundedLairState | null;
}
