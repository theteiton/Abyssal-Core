# Abyssal Core — Master Production Plan (`v0.1.0` → `v1.0.0`)

**Genre:** Macro-World × Weekly Turn Dungeon Management × Idle Operations × 2D Multi-Room Defense  
**Engine & Core Stack:** TypeScript + **WGS Engine** (`theteiton/wgs-engine@abyssal-core`) + Painterly 2D Canvas/WebGL2 + Rust `wasm/` + **Tauri v2**  
**Platforms:** Web (instant playable) · PC (~5 MB native Windows/Linux/macOS via Tauri v2) · Mobile (Android/iOS via Tauri v2 Mobile & PWA)  
**Model:** **100% Free-to-Play · Zero Ads · Zero Pay-to-Win · Community & Mod Friendly**

---

## 1. Executive Vision & Core Differentiators

Generic dungeon games drop the player into a flat box with cliché skeletons, goblins, and knights attacking endlessly on a timer. **Abyssal Core** replaces that template entirely by fusing **World Genesis Simulator (`theteiton/wgs-engine`)** with a **CDO2: Dungeon Defense-inspired weekly turn loop** and a **1,000-unit multi-cultural & ecological roster**:

1. **A Real Living World (`wgs-engine`):** Every campaign starts on a procedurally generated planet built from deep geological time, evolutionary biology (`W.life`), linguistic families (`10-lang.js`), living royal houses (`32-sim-people.js`), and an anti-cliché metaphysical premise (`25-premises.js`) where "holy" surface cities dump toxic exhaust into deep trenches.
2. **You Choose Where to Found Your Dungeon:** Read the 2D painted world map — polity borders, `{P.focus}` cathedral proximity, patrol/hero power levels, trade routes, `{P.deadZone}` shelters, and native sapient clans. Hide in remote frontier sinkholes to grow quietly, or burrow straight beneath wealthy capitals for daring raids and richer captives.
3. **Act I Hook — Abduct a Royal Heir:** Your first campaign objective is not "wait for Wave 1." It is to **scout neighboring WGS dynasties (`S.dynasties` / `S.persons`), raid a royal retinue, and imprison a living Prince or Princess** in your Royal Brig — provoking ransom tributes, rescue crusades, or backstabbing sibling bribes driven directly by their inherited `PERSON_TRAITS` and `TRAIT_FX`.
4. **Weekly Turns (`1 Turn = 1 Week`, 52 Weeks = 1 WGS History Year) + Idle Systems:** Heroes do **not** invade every turn. A **Spy & Omen Calendar** forecasts expeditions 4–12 weeks in advance so each turn lets you build rooms, place Room Totems, forge gear, negotiate species contracts, torment captives, send bandit raids, and collect idle extraction income.
5. **1,000-Unit Diversity Codex (`#0001`–`#1000`):** Multi-cultural mythologies (Sogdian/Persian, Mesopotamian, Slavic/Steppe, East Asian Talismanic, Mesoamerican Obsidian, Rime-Fjord) + living subterranean ecosystems + surface industrial/inquisitorial harvester empires. See [`ROSTER_v1.md`](./ROSTER_v1.md) and [`WORLD_AND_FACTIONS.md`](./WORLD_AND_FACTIONS.md).
6. **Zero-Ad Community Pledge:** Free forever with no ads, no stamina gates, no gacha monetization. Save files, data JSONs, and mod packs are plain, inspectable, and community-extensible so contributors can add events, clades, rooms, relics, and painted sprites.

---

## 2. Macro-to-Micro Gameplay Architecture

```mermaid
flowchart TD
    Gen["Act 0: WGS World Genesis (65-sim-worker.js)"] --> Map["2D Painted World Map & Lair Founding"]
    Map -->|"Pick DeadZone / Frontier / Capital cell"| Week["Weekly Turn Hub (1 Turn = 1 Week)"]
    Week -->|"Idle Tick & Offline Catch-Up"| Idle["Mining, Crafting, Pillaging & Interrogation"]
    Week -->|"Diplomacy & Brig"| Royal["Act I Goal: Capture Prince/Princess & Species Contracts"]
    Week -->|"Every 52 Weeks"| Hist["WGS Yearly World Tick (wars, dynasties, summonings)"]
    Week -->|"Forecasted Invasion Week"| Combat["2D Multi-Room Dungeon Defense (CDO2-Style)"]
    Week -->|"Offensive Expedition"| Siege["Raid Focus Towers / Royal Caravans / Rival Lairs"]
    Combat -->|"Slain Heroes, Loot, Relics, Captives"| Week
    Siege -->|"Hostages, {P.exhaust}, World Conquest"| Week
```

### 2.1 Act 0 — WGS World Survey & Lair Founding
Using `W.planet` (`elev`, `temp`, `precip`, `flux`, `biome`, `comp`, `features`) and `W.sim` (`owner`, `cult`, `pop`, `K`, `road`, `settle`, `faith`, `blight`, `deadZones`):
- **Intel Overlays on the Painted 2D Map:**
  - **Political & Dynasty Layer:** Polity borders (`S.polities`), capitals, living monarchs, and eligible Princes/Princesses (`S.persons`).
  - **Law of Proximity Layer (`25-premises.js`):** Shows distance from `{P.focus}` towers (`Oracle-Pillars`, `Heliotropes`, `Marrow-Wells`, `Evaporation Temples`, `Tide-Anchors`, `Tuning Spires`). Per the **Law of Proximity**, surface miracle power weakens sharply with distance from the nearest focus tower — rewarding strategic remote founding!
  - **Hero Threat & Difficulty Rating:** Displays local patrol tier (`Lv 1–50`), garrison density, and `S.heroes` presence.
  - **Resource & Biome Strata:** Predicts underground buildable layers (`karst`, `volcanic`, `saltflat`, `cloudforest`, `deep` brine, etc.) determining which **Biome Morphs** evolve naturally.
  - **Trade Routes & Pillaging Targets (`S.routes`):** Shows caravan frequency for weekly bandit raids.
  - **Contractable Native Enclaves:** Marks `W.life.sapients` minorities, `{P.enemy}` dead-zone peoples, and `51-sim-monsters` wild lairs open to pacts.

### 2.2 Act I Campaign Hook — "The Royal Hostage"
- Starts inside a ruined starter sanctum excavated at your chosen cell, with a loyal adjutant and **3 active early missions**:
  1. Carve an **Exhaust Cistern** + **Ransom Brig** + **Choke-Point Trap Room** inside your starter depth.
  2. Dispatch scouts or raiders along an adjacent `S.routes` road to **ambush a Royal Escort** and capture a **Prince or Princess** (`S.persons` child of a living `S.polities` ruler).
  3. Survive the first **Retaliation / Rescue Week** provoked by that monarch's `TRAIT_FX`:
     - **`wrathful` / `brave` monarch** (`war: 1.4, dare: 1.25`): launches aggressive rescue expeditions early.
     - **`craven` / `greedy` monarch** (`war: 0.5, kneel: 1.8`): secretly pays weekly Gold/Mana ransom tribute while stalling their church.
     - **`ambitious` sibling rival** (`claim: 3`): mails covert bribes asking you to *keep* the heir locked away — or corrupt them into a puppet claimant!
     - **`zealous` / `pious` church** (`persecute: 1.5`): escalates **Earth-Summoned Champion** imports to break your seal.

### 2.3 Weekly Turn Loop (`1 Turn = 1 Week`, 52 Weeks = 1 WGS Year, 50-Year Campaign)
Inspired by *CDO2: Dungeon Defense* — crisp, rewarding weekly decisions without frantic every-turn raid fatigue:
- **Spy & Omen Calendar (4–12 Week Forecast):** Visually marks Caravan Windows, Seasonal Exhaust Falls, Religious Festivals, Native Species Emissary Visits, and **Scheduled Hero Expeditions** weeks ahead.
- **Idle & Background Systems (Real-Time + Turn-End Resolution):**
  - *Subterranean Extraction:* Excavated veins generate ore, slag, brine, spore-ichor, and refined `{P.exhaust}` while you manage menus or return after closing the app (capped offline bank so pacing stays fair).
  - *Bandit & Pillage Networks:* Assign Goblin/Brigand/Dune-Raider crews to `S.routes` roads for passive weekly Gold, Food, and captured gear.
  - *Workshop & Atelier:* Passive forging of **80+ Weapons & Armors**, **40+ Room Totems**, and alchemical vat-gestation.
  - *Brig Interrogation & Torment:* Prisoners accrue Break Progress each week based on warden traits and cell upgrades, yielding intel, ransom leverage, nightmare-essence, or eventual conversion.
- **Demon King Consumption & Enhancement:**
  - Directly inspired by CDO2's survival depth: feed surplus low-tier spawn, captured `{P.exhaust}` cores, or broken relics to your **Sovereign** (or champion captains) to permanently inherit stats, resistances, and mutated traits.
- **Three Recruitment Pillars (Replacing Generic Summoning):**
  1. **Abyssal Spawning, Biome Evolution & Relic-Grafting:** Breed monsters inside specialized clade rooms, expose them to subterranean biome strata + `{P.exhaust}` diets to trigger 10 morph branches, and graft captured surface tech/relics onto them.
  2. **World-Species Contracts:** Send envoys to non-human `W.life.sapients` and `{P.enemy}` populations on the WGS map (`Rust-walkers`, `the Brood`, `Nightborn`, `the Hollow`, `the Unchained`, `the Discordant`). Offer Gold tributes, Sanctuary cells inside your dungeon, Blood oaths, or promise to topple a hated `{P.focus}` tower to recruit exclusive allies.
  3. **Torment & Mind-Breaking:** Capture defeated heroes, inquisitors, Earth-Summoned Champions, and Princes/Princesses alive in non-lethal **Capture Rooms**. Break their zeal to convert them into **Fallen / Crown-Broken** units retaining inverted holy/arcane kits.
- **200+ Dynamic Weekly Narrative Events:** Parameterized text templates (`35-sim-text.js` style) referencing live `{P.focus}`, `{P.exhaust}`, `{P.enemy}`, captive names, active wars, and royal houses.
- **52-Week Synchronization:** Every 52nd turn triggers **1 simulated year** inside `wgs-engine` (`W.sim`), evolving outer-world wars, succession crises, droughts, new hero spawns, relic discoveries (`49-sim-relics.js`), and rogue monsters (`51-sim-monsters.js`) dynamically around your reign.
- **Win / Prestige / Endless:** Survive **50 Years (2,600 Weeks)** or **Topple/Subjugate the regional `{P.focus}` network** for a **Sovereign Ascension Clear**, unlocking higher **Calamity Challenge Tiers** and legacy secondary attributes (no paid boosters).

### 2.4 CDO2-Style 2D Multi-Room Dungeon Defense Combat
- **Modular Dungeon Stack (4–12+ Combat Rooms + Side Sanctuary Vaults):**
  - Unlike a flat 1-line corridor, players build branching **Vertical & Horizontal Room Chains** connecting the Surface Breach to the Throne Room (`Demon Core`), with **off-path Treasuries & Royal Brigs** protected by locked doors or ambushes.
- **Each Room Holds:**
  - Up to **4 Stationed Monsters** arranged across **Vanguard / Mid / Backline / Ceiling** slots (so tanky frontliners shield alchemists/casters while Gargoyles/Arachnids drop from ceilings!).
  - **1 Room Totem Slot** (40+ Totems granting room-wide auras: *Ash-Lung Immunity*, *Chitin Thorns*, *Mirror Shatter*, *Ransom Shackles*, *Dissonance Silence*, *Gravity Anchor*).
  - **1 Trap / Mechanism Slot** (portcullis locks, swinging brass blades, spore vents, oil/slag floods, snare webs, mirror prisms).
- **Tactical Resolution:**
  - When a scheduled invasion breaches, the camera switches cleanly into the **2D Cutaway Room View** (`1x / 2x / 4x / Auto-Skip` toggle).
  - Squads clash with weapon/armor procs (**80+ Equipment pieces**), dungeon-wide **100+ Relics**, physics-lite knockback/displacement combos across room doors, capture-net thresholds, and **Sovereign Decree Cards** (spend Mana/Exhaust to slam doors, trigger vents, or buff a room).
  - If invaders breach to the final Sanctum, **your Demon King personally stands and fights as the Dungeon Boss**.
- **Offensive World Operations:** Launch raids outward to abduct royal heirs, sack `{P.focus}` spires (weakening surface magic globally!), or rescue/recruit allied `{P.enemy}` clans.

---

## 3. Art & UI Transformation ("Retiring Common Vector Shapes")

Plain geometric rectangles and circles feel cheap and generic. `v0.6.0` (and every new asset starting now) enforces a **Painterly 2D Dark-Fantasy Illustrated Pipeline**:

1. **Modular Painterly Paper-Doll Rigging (How We Draw 1,000 Unique Units Under ~25 MB):**
   - Instead of 1,000 huge flattened PNG sheets or ugly primitive rectangles, every clade uses **hand-painted / brush-textured modular layers** (*torso, head/crown, limb/claw, tail/wing/cape, weapon, shield/focus, graft attachment*) rendered with **Canvas2D/WebGL2 normal/rim lighting, ink contours, and procedural patina/biome shaders** (`Ash-crust`, `Mycelium-threads`, `Salt-crystal`, `Slag-brass`, `Brine-gel`, `Gilded-inquisition`, `Rime-fur`).
   - One base clade rig × modular evolution parts × 10 biome shaders × relic-graft overlays produces **hundreds of genuinely distinct painted silhouettes** with fluid skeletal idle/walk/attack/hurt/capture animations.
2. **Chiaroscuro Torchlit Rooms & Ink Cartography:**
   - **World Map:** Hand-drawn ink coastlines, contour hachures, aged vellum/slate palettes, wax-seal polity markers, animated caravan specks, glowing `{P.focus}` spire beacons, and creeping `{P.deadZone}` ink mists. Built on top of `wgs-engine`'s `66-ui-gl.js` WebGL heightmap renderer.
   - **Dungeon Rooms:** Textured subterranean masonry, painted biome backplates (fungal canopies, salt arches, riveted brass kilns, flooded ribs), dynamic warm/verdigris/ember point lights, drifting spore/ash particles, and visible room state (vaults physically fill with coin chests, brigs show shackled silhouettes).
3. **PC + Mobile Adaptive UI:**
   - **No bloated permanent header/footer bars** swallowing 30% of the canvas.
   - **PC (`>= 1024px`):** Full-bleed canvas with sleek floating resource crest, collapsible War-Table drawer on the right, hotkeys (`Space`, `Tab` World/Dungeon, `1–4` speed, `Q–R` decrees), and crisp hover tooltips.
   - **Mobile (Portrait & Landscape):** Touch-friendly pinch-pan-zoom, bottom thumb sheet (`World`, `Build`, `Legion`, `Prison`, `Calendar`), minimum `44px` tap targets, and responsive `1x/2x/4x` controls.

---

## 4. Technical Architecture (`TypeScript` + `wgs-engine` + `Rust WASM` + `Tauri v2`)

### 4.1 Target Repository Layout
```text
Abyssal-Core/
├── engine/                     # Git submodule → theteiton/wgs-engine @ branch `abyssal-core`
│   ├── src/                    # Core procedural genesis, language, people, premise, worker, GL
│   ├── wasm/                   # Rust no_std hot-loop kernels (growth, recompute_k, market_sums...)
│   └── tauri/                  # Reference Tauri v2 shell, Hardware Director, signing scripts
├── src/                        # Abyssal Core TypeScript source
│   ├── wgs-plugins/            # Numbered HOOKS.md extensions injected with zero core edits
│   │   ├── 24-abyss-sapients.ts
│   │   ├── 25-abyss-premises.ts
│   │   ├── 32-abyss-dynasties.ts
│   │   └── 65-abyss-worker.ts
│   ├── sim/                    # Weekly turn engine, idle bank, contracts, prison, events, saves
│   ├── combat/                 # 2D multi-room CDO2-style defense, equipment, totems, relics, AI
│   ├── render/                 # WebGL2/Canvas2D painterly paper-doll compositor & cartography map
│   ├── data/                   # 1,000-unit Codex JSON/TS definitions, 80+ gear, 100+ relics, 200+ events
│   ├── ui/                     # Responsive PC War-Table & Mobile thumb-drawer HUD
│   └── main.ts
├── assets/
│   ├── painterly/              # Modular brush-textured rig atlases (clades, surface orders, grafts)
│   ├── rooms/                  # Layered chiaroscuro cavern & room backplates
│   └── audio/                  # Adaptive dark-chamber ambient stems & impact foley (OGG/WebAudio)
├── mods/                       # Zero-code JSON community mod pack format + sample mod
├── docs/
│   ├── PRODUCTION_PLAN_v1.md   # This master plan
│   ├── WORLD_AND_FACTIONS.md   # Premises, 5 Sovereigns, 16 clades, 12 surface powers, WGS rules
│   ├── ROSTER_v1.md            # Complete #0001–#1000 Codex catalog
│   ├── ARCHITECTURE.md         # Current v0.1 engine reference & Tauri guide
│   ├── GAME_PLAN.md            # Executive pointer to v1.0.0 docs
│   └── wgs-requests/           # Upstream hook requests per wgs-engine HOOKS.md
├── src-tauri/                  # Abyssal Core Tauri v2 (Rust) PC (~5 MB) + Android/iOS Mobile shell
├── web/                        # Legacy v0.1 playable prototype (preserved until v0.2.0 TS swap)
├── tests/                      # Vitest deterministic sim tests + Playwright headless PC/Mobile E2E
├── package.json                # Vite + TypeScript + Vitest toolchain
└── LICENSE                     # GNU General Public License v3
```

### 4.2 Exact `wgs-engine` Integration Protocol (Per `HOOKS.md`)
We follow `theteiton/wgs-engine`'s official embedding contract — **never mutating core `engine/src/` files directly** on game code:
1. Submodule tracks `theteiton/wgs-engine` branch **`abyssal-core`** (created cleanly off `main` commit `a34338b`).
2. Game-specific extensions live in `src/wgs-plugins/NN-abyss-*.ts` (compiled to JS and concatenated in numeric order after the matching engine file).
3. **Random Number Isolation Rule:** Every Abyssal plugin draws randomness exclusively from dedicated RNG forks (`W.R('abyss-lair')`, `W.R('abyss-week')`, `W.R('abyss-royal')`, `W.R('abyss-contract')`), preserving 100% deterministic world seeds!
4. **Core Hooks Used:**

| `wgsOn` Hook | Abyssal Core Responsibility |
| --- | --- |
| `genesis-seed` (filter) | Normalizes Abyssal campaign seeds (including Daily/Community Seed sharing). |
| `after-life` | Annotates deep-time `W.life.clades` with Abyssal elemental affinity & biome-morph tags. |
| `after-sapients` | Assigns native **Contract Archetypes**, favored tribute resources, and Abyssal-hostility scores to each `W.life.sapients` species. |
| `premise-choice` (filter) | Guarantees/biases world premises (`firmament`, `carrion`, `starvingsun`, `saltmemory`, `twinmoons`, `songbeneath`, etc.) and lets the player choose or randomize. |
| `genesis-end` | Computes initial cell danger scores, `{P.focus}` Law-of-Proximity falloff maps, initial `S.dynasties` hostage candidates, and starter contract enclaves. |
| `sim-rates` (filter) | Feeds Demon King actions back into outer-world history (`warMult`, `decayMult`, `disasterMult`) when a Prince is kidnapped or a Focus spire collapses! |
| `worker-cmd:abyss-week` | Executes 1-week turn resolution inside `65-sim-worker.js` and syncs `W.sim` yearly every 52 weeks without blocking UI rendering. |
| `ui-save` / `ui-load` | Stores dungeon rooms, captives, contracts, relics, and week counter inside compressed `.abys` / `.wgs` save blobs (streaming byte saves in `tauri/`!). |

5. **TypeScript Adapter Interfaces (`src/wgs-plugins/types.ts`):**
```ts
export interface WgsCellIntel {
  cellId: number;
  biome: string;              // From W.planet.biome (30 WGS biomes)
  elev: number;               // -1..1
  polityId: number;           // S.owner (-1 = unclaimed/frontier)
  faithProximity: number;     // 0..1 Law of Proximity miracle strength
  isDeadZone: boolean;        // Inside S.deadZones ({P.deadZone})
  heroThreatLevel: number;    // 1..50 expected expedition level
  routeRichness: number;      // Adjacent S.routes caravan value
  nativeSpeciesId: number;    // W.life.sapients index or -1
  wildMonsterIds: number[];   // Nearby 51-sim-monsters lairs
}

export interface WgsRoyalHostage {
  personId: number;           // Index in S.persons
  polityId: number;           // Index in S.polities
  houseId: number;            // Index in S.dynasties
  fullName: string;           // Generated via cu.lang
  title: 'Prince' | 'Princess' | 'Heir' | 'Consort';
  age: number;
  traits: string[];           // Inherited from 32-sim-people PERSON_TRAITS
  ransomValue: number;
  rescueUrgency: number;      // Derived from parent TRAIT_FX (war/wrathful/brave)
  siblingBribeChance: number; // Derived from rival sibling claim: 3
  corruptionProgress: number; // 0..100 (at 100 → converts to Fallen Royal)
}

export interface WgsSpeciesContract {
  id: string;
  speciesId: number;          // Index in W.life.sapients or {P.enemy}
  cladeId: string;            // Maps to ROSTER_v1.md clade
  standing: number;           // -100..100
  pactType: 'none' | 'trade' | 'mercenary' | 'sanctuary' | 'vassal';
  tributeCost: { gold: number; exhaust: number; relics?: number };
  unlockedUnitIds: string[];  // Codex IDs #0021–#0180 / #0641–#0880
}
```

### 4.3 Cross-Platform Build Strategy (Reusing `wgs-engine`'s `wasm/` & `tauri/`)
- **Web (GitHub Pages / PWA):** Vite builds static TypeScript + WASM + compressed atlases into `dist/` — offline playable via Service Worker.
- **PC (~5 MB native Windows `.exe` / `.msi`, macOS `.dmg`, Linux `.AppImage`):** **Tauri v2 (Rust)** reusing `wgs-engine`'s existing `tauri/src-tauri/` patterns (streaming byte saves, `hardware.rs` quality director, `sign-build.ps1`).
- **Mobile (Android APK/AAB & iOS):** **Tauri v2 Mobile** compiling the exact same `dist/` bundle with native touch gestures, safe-area insets, and local save persistence.

---

## 5. Phased Production Roadmap (`v0.2.0` → `v1.0.0`)

| Version | Milestone Focus | Core Deliverables | Exit / Verification Gate |
| --- | --- | --- | --- |
| **`v0.2.0`** | **TS + Vite + WGS World Map** | Migrate to TypeScript + Vite; attach `engine/` submodule (`wgs-engine@abyssal-core`); implement `wgs-plugins` bridge; build interactive 2D World Map with all 6 intel overlays & Lair Founding flow. | Deterministic seed generates full world, renders map in `<1.5s`, saves chosen cell & enters starter sanctum with zero console errors. |
| **`v0.3.0`** | **Weekly Turn Hub & Idle Core** | Build `1 Turn = 1 Week` clock (`52 wks = 1 WGS year`), Spy & Omen Calendar, idle/offline resource bank, 20 core dungeon rooms, 20 Room Totems, bandit pillaging on `S.routes`. | Advance 104 weeks (2 WGS years) headless with bit-identical saves, zero resource exploits, and balanced weekly pacing. |
| **`v0.4.0`** | **Act I Royal Hostage, Contracts & Brig** | Implement `S.dynasties` royal tree scouting, abduction raids, Royal Brig cell, `TRAIT_FX` ransom/rescue/sibling-bribe diplomacy, World-Species Contract system, and Torment conversion pipeline. | Complete playable Act I loop: found lair → abduct Prince/Princess → fend off rescue or collect ransom → break heir into Fallen Royal. |
| **`v0.5.0`** | **CDO2-Style 2D Multi-Room Combat** | Replace 1D test lane with multi-room cutaway defense (vanguard/mid/backline/ceiling lanes), traps, doors, **80+ Monster Equipment**, **100+ Relics**, Sovereign Decrees, and Demon King Boss Sanctum. | Deterministic headless combat suite runs 1,000 simulated invasions across rooms/totems with balanced win curves and zero hangs. |
| **`v0.6.0`** | **Painterly 2D Art & UI Overhaul** | Replace placeholder geometry with Modular Painterly Paper-Doll rigs, 10 biome patina shaders, painted room backplates, dynamic torch/exhaust lighting, ink cartography, and PC/Mobile adaptive HUD. | Visual Playwright snapshots approved across `1920×1080` PC and `390×844` Mobile viewports; 60 FPS target on mid-range hardware. |
| **`v0.7.0`** | **500-Unit Codex Milestone** | Implement first **10 Clades (`100` base units)** + **8 Surface Civilizations (`80` base units)** + biome morphs, relic-grafts, and first batch of Fallen units (`500` total live Codex entries). | All 500 IDs render uniquely in the Painterly Codex & combat with automated visual bounds checks. |
| **`v0.8.0`** | **1,000-Unit Codex & World Conquest** | Complete all **16 Clades**, **12 Civilizations**, **20 Royal/Earth-Summon archetypes**, 10 biome morphs, 20 relic-graft templates, regional regiments (`#0001`–`#1000`), plus offensive `{P.focus}` Tower Sieges & Multi-Outpost networks. | Full 1,000-unit Codex searchable, animated, and recruitable/encounterable across all 7 WGS premises. |
| **`v0.9.0`** | **Audio, Mobile UX, Tauri Builds & Modding** | Procedural/stemmed dark audio & foley, haptic mobile polish, `src-tauri/` Windows `.exe`/Android `.apk` CI builds via GitHub Actions, JSON Mod Pack loader (`mods/`), localization scaffold, and community feedback beta. | Windows `.exe` under ~15 MB (shell ~5 MB + assets), clean Android install, sample mod loads cleanly without touching core code. |
| **`v1.0.0`** | **Full Public Launch (Zero-Ad F2P)** | All **5 Playable Demon Sovereigns**, **200+ Dynamic Weekly Events**, **50-Year (2,600-week) Campaign Victory & Endless Challenge Mode**, full balance pass, performance profiling (`wasm/` hot loops), and open-source release docs. | Full 50-year soak test passes headless; public Web + GitHub Releases PC/Android builds shipped. |

---

## 6. Upstream `wgs-engine` Requests & Open Community Opportunities

When Abyssal Core needs a generic hook inside `engine/`, we write a minimal request in [`docs/wgs-requests/`](./wgs-requests/README.md) rather than editing `engine/src/` directly. Planned early hook ideas:
- `on-yearly-snapshot` — notify consuming games cleanly after each 52-week `W.sim` history year advances.
- `royal-capture-flag` — allow marking a `S.persons` entity as `captive` so WGS pauses normal marriage/military death rolls while imprisoned in the dungeon without breaking genealogy links.

**Community Contribution Tracks (Zero-Ad Open F2P Model):**
- Painted modular sprite layers (`assets/painterly/`)
- Narrative Weekly Event packs (`mods/events/`)
- Translation packs (`i18n/`)
- Custom Clade / Civilization / Relic mod packs (`mods/`)
