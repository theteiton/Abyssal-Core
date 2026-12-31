import type {
  RoyalTraitClusterDef,
  SubterraneanStratumDef,
  SubterraneanStratumId,
  SurfaceFactionDef,
  TraitClusterId,
} from '../wgs-plugins/types.ts';

/**
 * 10 Subterranean Biome Strata mapped across all 30 WGS BIOMES2 keys.
 * Strictly zero purple/violet hues in display palettes.
 */
export const SUBTERRANEAN_STRATA: readonly SubterraneanStratumDef[] = [
  {
    id: 'karst_sinkholes',
    name: 'Karst Sinkholes',
    shortLabel: 'Karst',
    desc: 'Limestone stalactite shafts echoing with dripping aquifers and pale blind predators.',
    oreBonus: 'Chitin, Marble & Silver',
    morphTag: 'Karst-Bleached',
    color: [118, 114, 102],
    biomes: ['mediterranean', 'tforest', 'grass'],
  },
  {
    id: 'mycelial_deep',
    name: 'Mycelial Deep',
    shortLabel: 'Mycelial',
    desc: 'Cathedral shelves of pale bioluminescent fungi fed by subterranean rot and leaf-mould.',
    oreBonus: 'Spore-Ichor & Amber',
    morphTag: 'Spore-Threaded',
    color: [56, 128, 106],
    biomes: ['rainforest_t', 'wetland', 'taiga', 'subtrop'],
  },
  {
    id: 'salt_glass_flats',
    name: 'Salt-Glass Flats',
    shortLabel: 'Salt-Glass',
    desc: 'Blinding crystalline brine basins preserving fossilized echoes and stripping hero wards.',
    oreBonus: 'Memory-Salt & Quartz',
    morphTag: 'Salt-Refracted',
    color: [192, 188, 166],
    biomes: ['saltflat', 'colddesert'],
  },
  {
    id: 'slag_calderas',
    name: 'Slag Calderas',
    shortLabel: 'Caldera',
    desc: 'Basalt magma fissures cut for brass crucibles, obsidian blades, and ash furnaces.',
    oreBonus: 'Obsidian, Coal & Iron',
    morphTag: 'Cinder-Slagged',
    color: [168, 72, 42],
    biomes: ['volcanic', 'scorched'],
  },
  {
    id: 'hadal_brine',
    name: 'Hadal Brine Trenches',
    shortLabel: 'Brine',
    desc: 'Pressurized sea-caves flooded with cold mineral water beneath reef shelves and deltas.',
    oreBonus: 'Brine, Pearl & Lead',
    morphTag: 'Trench-Gilled',
    color: [44, 108, 134],
    biomes: ['deep', 'sea', 'reef', 'lake', 'saltlake', 'mangrove'],
  },
  {
    id: 'steppe_iron_crags',
    name: 'Steppe Iron-Crags',
    shortLabel: 'Iron-Crag',
    desc: 'Wind-scoured granite roots and horse-lord burial shafts rich in iron and copper veins.',
    oreBonus: 'Iron, Copper & Tin',
    morphTag: 'Crag-Riveted',
    color: [130, 96, 68],
    biomes: ['steppe', 'alpine'],
  },
  {
    id: 'brass_mirage_desert',
    name: 'Brass Mirage Deserts',
    shortLabel: 'Mirage',
    desc: 'Buried solar conduits and singing dunes hiding dry sandstone cisterns and gold dust.',
    oreBonus: 'Gold, Copper & Gems',
    morphTag: 'Mirage-Gilded',
    color: [196, 152, 82],
    biomes: ['desert', 'shrub'],
  },
  {
    id: 'briar_canopy',
    name: 'Briar & Cloudforest Vaults',
    shortLabel: 'Briar',
    desc: 'Subterranean root-labyrinths strangled by wet moss, venom fog, and jade vines.',
    oreBonus: 'Resin, Jade & Amber',
    morphTag: 'Briar-Woven',
    color: [74, 120, 62],
    biomes: ['cloudforest', 'jungle', 'monsoon'],
  },
  {
    id: 'loess_ziggurat',
    name: 'Loess Ziggurat Plains',
    shortLabel: 'Ziggurat',
    desc: 'Packed ochre clay vaults descending past ancient cuneiform seals and lapis strata.',
    oreBonus: 'Clay, Lapis & Silver',
    morphTag: 'Clay-Sealed',
    color: [170, 140, 86],
    biomes: ['savanna', 'tropdry'],
  },
  {
    id: 'rime_fjord',
    name: 'Rime-Fjord Permafrost',
    shortLabel: 'Rime',
    desc: 'Black-ice tombs anchored beneath tundra shelves, preserving whalebone giants.',
    oreBonus: 'Whalebone, Lead & Silver',
    morphTag: 'Rime-Tempered',
    color: [120, 158, 178],
    biomes: ['nightice', 'tundra', 'seaice', 'icecap'],
  },
];

export const STRATUM_BY_ID: Record<SubterraneanStratumId, SubterraneanStratumDef> = Object.fromEntries(
  SUBTERRANEAN_STRATA.map((s) => [s.id, s])
) as Record<SubterraneanStratumId, SubterraneanStratumDef>;

const BIOME_TO_STRATUM = new Map<string, SubterraneanStratumId>();
for (const stratum of SUBTERRANEAN_STRATA) {
  for (const b of stratum.biomes) {
    BIOME_TO_STRATUM.set(b, stratum.id);
  }
}

export function stratumForBiome(biomeKey: string): SubterraneanStratumId {
  return BIOME_TO_STRATUM.get(biomeKey) ?? 'karst_sinkholes';
}

/**
 * 12 Surface Civilizations, Guilds & Harvester Orders (WORLD_AND_FACTIONS.md §6).
 * Strictly zero purple/violet hues.
 */
export const SURFACE_FACTIONS: readonly SurfaceFactionDef[] = [
  {
    id: 'sol_invictus',
    name: 'Sol-Invictus Mirror Inquisition',
    shortName: 'Mirror Inquisition',
    kind: 'harvester_order',
    culturalRoot: 'Byzantine / Solar Enamel',
    motive: 'Purge Dead-Zone heresy and feed orthodoxy Focus spires with coerced tithes.',
    threat: 'Parabolic mirror beams and zealot martyrs.',
    preferredBiomes: ['mediterranean', 'desert', 'grass', 'savanna'],
    color: [212, 172, 82],
  },
  {
    id: 'aurelian_cartel',
    name: 'Aurelian Core-Harvester Cartel',
    shortName: 'Core-Harvester Cartel',
    kind: 'harvester_order',
    culturalRoot: 'Renaissance Mining Guild',
    motive: 'Strip-mine deep ley-veins and bottle monster cores for industrial sale.',
    threat: 'Room-drilling steam sappers and pressurized canisters.',
    preferredBiomes: ['alpine', 'volcanic', 'taiga', 'tforest'],
    color: [188, 108, 62],
  },
  {
    id: 'sarmatian_steppe',
    name: 'Sarmatian Sky-Steppe Khaganate',
    shortName: 'Sky-Steppe Khaganate',
    kind: 'kingdom',
    culturalRoot: 'Eurasian Steppe Lamellar',
    motive: 'Collect trophy skulls, tame magma-wyrms, and exact tribute from border lords.',
    threat: 'High-speed flanking cavalry and whistling horn-bow volleys.',
    preferredBiomes: ['steppe', 'grass', 'colddesert', 'shrub'],
    color: [168, 76, 56],
  },
  {
    id: 'jade_ministry',
    name: 'Ministry of the Jade Talisman',
    shortName: 'Jade Ministry',
    kind: 'kingdom',
    culturalRoot: 'East Asian Imperial Bureaucracy',
    motive: 'Seal subterranean spirit breaches with codified paper talismans.',
    threat: 'Room-locking seals that silence traps and monster skills.',
    preferredBiomes: ['monsoon', 'subtrop', 'cloudforest', 'tforest'],
    color: [56, 134, 118],
  },
  {
    id: 'lapis_ziggurat',
    name: 'Ziggurat of the Lapis Astrologers',
    shortName: 'Lapis Astrologers',
    kind: 'kingdom',
    culturalRoot: 'Mesopotamian Clay & Star-Lore',
    motive: 'Align eclipses to harvest abyssal time, clay seals, and salt-memory.',
    threat: 'Delayed celestial mortar strikes and omen-accuracy buffs.',
    preferredBiomes: ['desert', 'saltflat', 'savanna', 'shrub'],
    color: [52, 108, 168],
  },
  {
    id: 'brassholm_canton',
    name: 'Clockwork Canton of Brassholm',
    shortName: 'Brassholm Canton',
    kind: 'harvester_order',
    culturalRoot: 'Alpine Clockwork Engineers',
    motive: 'Reverse-engineer abyssal Exhaust to pressurize municipal boilers.',
    threat: 'Trap-disarming spider drones and armored steam tanks.',
    preferredBiomes: ['alpine', 'taiga', 'rainforest_t', 'tundra'],
    color: [168, 132, 76],
  },
  {
    id: 'briar_covenant',
    name: 'The Briar-Graft Covenant',
    shortName: 'Briar-Graft Covenant',
    kind: 'harvester_order',
    culturalRoot: 'Botanical Thorn-Druids',
    motive: 'Overwrite deep dark caverns with strangler-root sun gardens.',
    threat: 'Rapid root barriers and creeping regenerative vines.',
    preferredBiomes: ['jungle', 'cloudforest', 'rainforest_t', 'wetland'],
    color: [84, 140, 72],
  },
  {
    id: 'crimson_free_co',
    name: 'Crimson Ransom Free-Companies',
    shortName: 'Crimson Free-Companies',
    kind: 'harvester_order',
    culturalRoot: 'Silk-Road Sellsword Cartels',
    motive: 'Hired by wealthy monarchs strictly to extract captive Princes & Princesses.',
    threat: 'Stealth cell-breakers ignoring guards to unlock the Royal Brig.',
    preferredBiomes: ['shrub', 'steppe', 'desert', 'tropdry'],
    color: [182, 62, 52],
  },
  {
    id: 'alchemical_collegium',
    name: 'Collegium of Alchemical Vivisectors',
    shortName: 'Alchemical Collegium',
    kind: 'harvester_order',
    culturalRoot: 'Apothecary & Plague Surgeons',
    motive: 'Capture rare Dungeon Clades alive for immortality elixirs.',
    threat: 'Debuff gas canisters, stun nets, and monster-capture cages.',
    preferredBiomes: ['wetland', 'mangrove', 'saltflat', 'tforest'],
    color: [122, 134, 72],
  },
  {
    id: 'obsidian_sun',
    name: 'Obsidian Sun-Pyramid Dominion',
    shortName: 'Obsidian Dominion',
    kind: 'kingdom',
    culturalRoot: 'Mesoamerican Solar Obsidian',
    motive: 'Fuel dimming sun-altars with demon hearts and obsidian tributes.',
    threat: 'Frenzy macuahuitl melee rushes and sacrificial buffs.',
    preferredBiomes: ['jungle', 'tropdry', 'volcanic', 'savanna'],
    color: [194, 86, 48],
  },
  {
    id: 'whalebone_rime',
    name: 'Whalebone & Rime-Iron Brotherhood',
    shortName: 'Rime-Iron Brotherhood',
    kind: 'kingdom',
    culturalRoot: 'Nordic / Abyssal-Coast Hunters',
    motive: 'Harpoon subterranean leviathans and control deep-fjord brine routes.',
    threat: 'Chained harpoon reels dragging backline casters into traps.',
    preferredBiomes: ['tundra', 'icecap', 'nightice', 'taiga'],
    color: [108, 146, 168],
  },
  {
    id: 'royal_dynasty',
    name: 'Sovereign Crown Dynasty',
    shortName: 'Crown Dynasty',
    kind: 'kingdom',
    culturalRoot: 'Procedural Regional Monarchy',
    motive: 'Defend dynastic succession, levy trade tariffs, and ransom royal heirs.',
    threat: 'Balanced bannermen squads and relic-armed royal champions.',
    preferredBiomes: ['grass', 'tforest', 'mediterranean', 'subtrop', 'savanna'],
    color: [148, 122, 82],
  },
];

export const FACTION_BY_ID: Record<string, SurfaceFactionDef> = Object.fromEntries(
  SURFACE_FACTIONS.map((f) => [f.id, f])
);

export const ROYAL_TRAIT_CLUSTERS: Record<TraitClusterId, RoyalTraitClusterDef> = {
  warlord: {
    id: 'warlord',
    traits: ['brave', 'wrathful', 'ambitious'],
    parentResponse: 'Rapid Royal Rescue Crusades — monarch refuses quiet tribute and marches early.',
    ransomProfile: 'Low early ransom willingness; massive Infamy spike once broken.',
    fallenOutcome: 'Crown-Broken Warlord — boosts room crit & fear aura.',
    baseRescueUrgency: 0.85,
    baseRansomMult: 0.8,
  },
  mercantile: {
    id: 'mercantile',
    traits: ['craven', 'greedy', 'indulgent'],
    parentResponse: 'Quietly wires heavy weekly Gold ransoms while stalling the orthodoxy.',
    ransomProfile: 'Highest steady ransom tribute while kept alive inside the Brig.',
    fallenOutcome: 'Gilded Puppet — generates passive blackmail & tribute letters.',
    baseRescueUrgency: 0.25,
    baseRansomMult: 1.55,
  },
  inquisitorial: {
    id: 'inquisitorial',
    traits: ['pious', 'zealous', 'just'],
    parentResponse: 'Summons Church Inquisitions and accelerates off-world Champion imports.',
    ransomProfile: 'Refuses cash ransom; yields immense Mana/Soul energy when drained.',
    fallenOutcome: 'Inverted Martyr — warps healing prayers into ash-burns.',
    baseRescueUrgency: 0.72,
    baseRansomMult: 0.65,
  },
  scholar: {
    id: 'scholar',
    traits: ['learned', 'cunning', 'sceptical'],
    parentResponse: 'Dispatches stealth sappers and coded spies to contact your wardens.',
    ransomProfile: 'Moderate ransom; leaks Focus-tower maps & trap blueprints.',
    fallenOutcome: 'Traitor Cartographer — expands Spy Calendar forecast window.',
    baseRescueUrgency: 0.52,
    baseRansomMult: 1.1,
  },
  courtly: {
    id: 'courtly',
    traits: ['charming', 'eloquent', 'melancholic'],
    parentResponse: 'Triggers tragic ballads, lone duelist suitors, and rival noble rescues.',
    ransomProfile: 'Attracts high-bounty solo heroes right into entry trap galleries.',
    fallenOutcome: 'Velvet Envoy — doubles World-Species Contract acceptance.',
    baseRescueUrgency: 0.6,
    baseRansomMult: 1.25,
  },
};

export const DEAD_ZONE_COLOR: [number, number, number] = [92, 82, 74];
export const NATIVE_ENCLAVE_COLOR: [number, number, number] = [54, 146, 130];

export function cladeForSapient(plan: string, cover: string, deep: boolean, aquatic: boolean, biomes: string[]): {
  cladeId: string;
  cladeName: string;
  unlockedUnitIds: string[];
  favoredTribute: string;
} {
  if (aquatic || ['merform', 'tentacled', 'amphibious-cephalopod'].includes(plan)) {
    return {
      cladeId: 'hadal_brine',
      cladeName: 'Hadal Brine-Born',
      unlockedUnitIds: ['#0051', '#0052', '#0053', '#0056'],
      favoredTribute: 'Abyssal Salt & Sunken Relics',
    };
  }
  if (plan === 'mobile-fungal' || cover === 'mycelium') {
    return {
      cladeId: 'mycelial_choir',
      cladeName: 'Mycelial Cordyceps Choir',
      unlockedUnitIds: ['#0021', '#0022', '#0024', '#0027'],
      favoredTribute: 'Bio-Rot & Damp Sanctuaries',
    };
  }
  if (plan === 'hive' || plan === 'hexapod' || plan === 'arthropod' || cover === 'chitin') {
    return {
      cladeId: 'karst_hives',
      cladeName: 'Chitinous Karst-Hives',
      unlockedUnitIds: ['#0031', '#0032', '#0034', '#0036'],
      favoredTribute: 'Amber Resin & Warm Gallery Cells',
    };
  }
  if (plan === 'lithic' || deep) {
    return {
      cladeId: 'prism_lithids',
      cladeName: 'Prism-Salt & Quartz Lithids',
      unlockedUnitIds: ['#0111', '#0112', '#0114', '#0116'],
      favoredTribute: 'Cut Quartz & Dead-Zone Silence',
    };
  }
  if (biomes.some((b) => ['desert', 'shrub', 'saltflat', 'savanna'].includes(b))) {
    return {
      cladeId: 'brass_divs',
      cladeName: 'Sogdian Brass Divs',
      unlockedUnitIds: ['#0071', '#0072', '#0073', '#0074'],
      favoredTribute: 'Oath-Gold & Brass Incense',
    };
  }
  if (biomes.some((b) => ['cloudforest', 'monsoon', 'subtrop', 'alpine'].includes(b))) {
    return {
      cladeId: 'ink_yokai',
      cladeName: 'Talismanic Ink-Yokai & Bell-Oni',
      unlockedUnitIds: ['#0091', '#0092', '#0093', '#0094'],
      favoredTribute: 'Sealed Treaties & Bronze Bells',
    };
  }
  return {
    cladeId: 'taiga_leshy',
    cladeName: 'Taiga Leshy & Iron-Beak Striga',
    unlockedUnitIds: ['#0081', '#0082', '#0083', '#0085'],
    favoredTribute: 'Birch-Bark Oaths & Hunting Rights',
  };
}
