export interface WgsRng {
  next(): number;
  int(min: number, max: number): number;
  float(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(arr: readonly T[]): T;
  sample<T>(arr: readonly T[], k: number): T[];
  fork(label: string): WgsRng;
}

export interface WgsLanguage {
  id: string;
  word(concept?: string): string;
  compound(concepts: string[]): { text: string; gloss: string };
}

export interface WgsBiomeDef {
  key: string;
  label: string;
  col: [number, number, number];
  veg?: number;
  water?: boolean;
}

export interface WgsPremiseTerms {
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
  [k: string]: string;
}

export interface WgsPremiseDef {
  key: string;
  name: string;
  canon?: boolean;
  canonOnly?: boolean;
  terms: WgsPremiseTerms;
  blightDesc?: string;
}

export interface WgsFeature {
  id: string;
  name?: string;
  gloss?: string;
  cells: number;
  area: number;
  centre: number;
  km2?: number;
  peak?: number;
  old?: boolean;
  salt?: boolean;
  path?: number[];
}

export interface WgsPlanet {
  W: number;
  H: number;
  elev: Float32Array;
  temp: Float32Array;
  precip: Float32Array;
  flux: Float32Array;
  biome: Uint8Array;
  lake: Uint8Array;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  area: Float32Array;
  lat: Float32Array;
  lon: Float32Array;
  rock: Uint8Array;
  soil: Float32Array;
  soilType: Uint8Array;
  res: Uint16Array;
  volc: Uint8Array;
  seaDist?: Int16Array;
  riverThreshold?: number;
  comp?: Int32Array;
  features: {
    continents: WgsFeature[];
    islands: WgsFeature[];
    oceans: WgsFeature[];
    ranges: WgsFeature[];
    rivers: WgsFeature[];
    lakes: WgsFeature[];
    deserts: WgsFeature[];
    forests: WgsFeature[];
    plains: WgsFeature[];
    plateaus: WgsFeature[];
    marshes: WgsFeature[];
    named?: boolean;
  };
}

export interface WgsSapient {
  id: string;
  idx: number;
  name: string;
  plural: string;
  adj: string;
  endonym: string;
  plan: string;
  planLabel: string;
  cover: string;
  lang: WgsLanguage;
  palette: string;
  heightM: number;
  massKg: number;
  lifespan: number;
  diet: string;
  aggr: number;
  curiosity: number;
  piety: number;
  cooperation: number;
  aquatic: boolean;
  amphib: boolean;
  deep: boolean;
  nocturnal: boolean;
  glide: boolean;
  biomes: string[];
  home: number;
  desc: string[];
}

export interface WgsNameRegistry {
  take(gen: () => { text: string; gloss?: string }): { text: string; gloss?: string };
}

export interface WgsWorldRaw {
  version: string;
  seed: string;
  mode: string;
  depth: string;
  name: string;
  timings: Record<string, number>;
  R(label: string): WgsRng;
  cosmos: {
    star: { cls: string; sub: number; plant: string };
    home: { type: string; meanTemp: number; gravity: number; water: number; tilt: number };
  };
  planet: WgsPlanet;
  life: {
    clades: unknown[];
    living: unknown[];
    sapients: WgsSapient[];
  };
  premise: WgsPremiseDef;
  P: WgsPremiseTerms;
  names: WgsNameRegistry;
  sim: null;
  abyssSapients?: unknown[];
  abyssRegions?: unknown;
}

export interface WgsLeanRuntime {
  ENGINE_VERSION: string;
  WGS_VERSION: string;
  U: {
    cap(s: string): string;
    esc(s: string): string;
  };
  RNG: new (seed: string) => WgsRng;
  Simplex3: new (rng: WgsRng) => {
    noise(x: number, y: number, z: number): number;
    fbm(x: number, y: number, z: number, octaves: number): number;
  };
  Language: new (opts: { id: string; rng: WgsRng; palette?: string; parent?: WgsLanguage }) => WgsLanguage;
  PALETTES: Record<string, unknown>;
  SPECIAL_PALETTES: Set<string>;
  PW: number;
  PH: number;
  PN: number;
  BIOMES2: WgsBiomeDef[];
  BI: Record<string, number>;
  FOREST_BIOMES: Set<number>;
  PLANT_TINTS: Record<string, [number, number, number]>;
  ROCKS: string[];
  SOILS: string[];
  RESOURCES: Array<{ key: string; label: string }>;
  RES: Record<string, number>;
  resList(mask: number): string[];
  idx(x: number, y: number): number;
  NB8: Int32Array;
  CELL_X: Int16Array;
  CELL_Y: Int16Array;
  SPHERE_X: Float32Array;
  SPHERE_Y: Float32Array;
  SPHERE_Z: Float32Array;
  cellDistP(a: number, b: number): number;
  cellDist2(a: number, b: number): number;
  centroid(cells: number[]): number;
  PREMISES: WgsPremiseDef[];
  NameRegistry: new () => WgsNameRegistry;
  bestName(gen: () => { text: string; gloss?: string }, n: number, minLen: number, maxLen: number): { text: string; gloss?: string };
  placeName(W: WgsWorldRaw, lang: WgsLanguage, r: WgsRng, kind: string, extraMods?: string[]): { text: string; gloss?: string };
  houseName(W: WgsWorldRaw, r: WgsRng, lang: WgsLanguage): { text: string; gloss?: string };
  polityName(W: WgsWorldRaw, r: WgsRng, type: string, lang: WgsLanguage, capitalName: string, species?: WgsSapient): { text: string; gloss?: string };
  wgsOn(hook: string, fn: (...args: any[]) => any): void;
  wgsRun(hook: string, ...args: any[]): void;
  wgsFilter<T>(hook: string, value: T, ...args: any[]): T;
  genWorld(opts: { seed?: string; mode?: string; depth?: string; simulate?: boolean }): WgsWorldRaw;
}

export declare function createWgsLeanRuntime(): WgsLeanRuntime;
