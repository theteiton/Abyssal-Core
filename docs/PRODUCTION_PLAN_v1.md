# Abyssal Core — Master Production Plan (`v0.1.0` → `v1.0.0`)

**Genre:** Macro-World × Weekly Turn Dungeon Management × Idle Operations × 2D Multi-Room Defense  
**Engine & Core Stack:** TypeScript + **WGS Engine** (`theteiton/wgs-engine@abyssal-core`) + Painterly 2D Canvas/WebGL2 + Rust `wasm/` + **Tauri v2**  
**Platforms:** Web (instant playable) · PC (~5 MB native Windows/Linux/macOS via Tauri v2) · Mobile (Android/iOS via Tauri v2 Mobile & PWA)  
**Model:** **100% Free-to-Play · Zero Ads · Zero Pay-to-Win · Community & Mod Friendly**

---

## 1. Executive Vision & Core Differentiators

Generic dungeon games drop the player into a flat box with cliché skeletons, goblins, and knights attacking endlessly on a timer. **Abyssal Core** replaces that template entirely by fusing **World Genesis Simulator (`theteiton/wgs-engine`)** with a **CDO2: Dungeon Defense-inspired weekly turn loop** and a **1,000-unit multi-cultural & ecological roster**:

1. **Lean Generative Map & Region Submodule (`wgs-engine@abyssal-core`):** Every campaign pulls **only the generative map, biome strata, discrete region partitioning, and adjusted 2D strategic view** from `theteiton/wgs-engine` — **skipping its heavy 3,000-year historical annals/markets simulation (`31-sim-init`..`57-search-charts`)** for fast load times and clean separation. All gameplay (turns, levels, factions, diplomacy, royal hostages, combat) lives directly in **Abyssal Core**.
2. **You Choose Where to Found Your Dungeon:** Read the clean, color-coded 2D regional map — divided territory borders, **Hero/Threat Level badges**, **Difficulty Tier**, dominant kingdom or native species, **Capturable Royal Seat**, and resource veins. Hide in remote low-level frontier regions to grow quietly, or burrow beside wealthy capitals for higher risks and faster plunder.
3. **Act I Hook — Abduct a Royal Heir:** Your first campaign objective is not "wait for Wave 1." It is to **scout neighboring kingdoms on the region map, raid a royal escort, and imprison a living Prince or Princess** in your Royal Brig — provoking ransom tributes, rescue crusades, or backstabbing sibling bribes driven by their traits.
4. **Weekly Turns (`1 Turn = 1 Week`, 52 Weeks = 1 Campaign Year) + Idle Systems:** Heroes do **not** invade every turn. A **Spy & Omen Calendar** forecasts expeditions 4–12 weeks in advance so each turn lets you build rooms, place Room Totems, forge gear, negotiate species contracts, torment captives, send bandit raids, and collect idle extraction income.
5. **1,000-Unit Diversity Codex (`#0001`–`#1000`):** Multi-cultural mythologies (Sogdian/Persian, Mesopotamian, Slavic/Steppe, East Asian Talismanic, Mesoamerican Obsidian, Rime-Fjord) + living subterranean ecosystems + surface industrial/inquisitorial harvester empires. See [`ROSTER_v1.md`](./ROSTER_v1.md) and [`WORLD_AND_FACTIONS.md`](./WORLD_AND_FACTIONS.md).
6. **Zero-Ad Community Pledge:** Free forever with no ads, no stamina gates, no gacha monetization. Save files, data JSONs, and mod packs are plain, inspectable, and community-extensible so contributors can add events, clades, rooms, relics, and reviewed sprite sheets.

---

## 2. Macro-to-Micro Gameplay Architecture

```mermaid
flowchart TD
    Gen["Act 0: Lean WGS Map Gen (Terrain + Biomes + Regions only)"] --> Map["Adjusted 2D Strategic Region Map & Lair Founding"]
    Map -->|"Pick low-level frontier or high-risk capital region"| Week["Weekly Turn Hub (1 Turn = 1 Week)"]
    Week -->|"Idle Tick & Offline Catch-Up"| Idle["Mining, Crafting, Pillaging & Interrogation"]
    Week -->|"Diplomacy & Brig"| Royal["Act I Goal: Capture Prince/Princess & Species Contracts"]
    Week -->|"Yearly Escalation"| Year["Abyssal Core Year Tick (52 Weeks, no heavy WGS annals)"]
    Week -->|"Forecasted Invasion Week"| Combat["2D Multi-Room Dungeon Defense (CDO2-Style)"]
    Week -->|"Offensive Expedition"| Siege["Raid Focus Towers / Royal Caravans / Rival Lairs"]
    Combat -->|"Slain Heroes, Loot, Relics, Captives"| Week
    Siege -->|"Hostages, {P.exhaust}, World Conquest"| Week
```

### 2.1 Act 0 — Lean WGS Map Generation & Adjusted 2D Region View
Uses **only** `wgs-engine`'s fast spatial foundation (`20-noise.js`, `22-planet.js`, `10-lang.js`, `24-sapients.js`, optional `25-premises.js` tokens, and `66-ui-gl.js` map projection) — **full history simulation is disabled for now**:
- **Clean Region Partitioning (Voronoi / Flood-Fill Provinces):** Divides continents into **25–45 crisp, readable strategic regions** with thick hand-inked borders (replacing noisy per-cell historical scatter).
- **Gameplay Layer Owned by `Abyssal-Core`:**
  - **Region Power & Threat Badges:** Directly stamps each region with **Hero Level (`Lv 1–50`)**, **Difficulty Tier (`I–V`)**, and **Estimated Raid Delay**.
  - **Faction & Species Ownership:** Tags each region with a Surface Civilization, Royal Dynasty Seat (eligible Prince/Princess target), or Native Contractable Species enclave.
  - **Subterranean Strata & Resources:** Maps `W.planet.biome` into underground dungeon build layers (`karst`, `volcanic`, `saltflat`, `cloudforest`, `deep` brine, etc.) determining ore/exhaust yields and **Biome Morphs**.
  - **Focus Proximity & Trade Lines:** Places `{P.focus}` towers and road links between capitals so players can plan both safe founding sites and profitable caravan raids.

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

## 3. Art & UI Pipeline (Human-Reviewed AI Sheets → Cut WebP Atlases + Shared VFX)

Flat geometric SVG primitives look generic. Instead, **Abyssal Core** uses a **hybrid Texture-Atlas + Shared VFX pipeline** proven by [`tools/cut_spritesheet.py`](../tools/cut_spritesheet.py):

### 3.1 Workflow: Generate → Human Review → Auto-Cut → Pack WebP Atlas
1. **Generate ~2K Master Sheets** (via **Google AI Studio** or built-in image generation) on a solid pure white (`#FFFFFF`) background for characters or solid pure black (`#000000`) background for glowing attack VFX, with generous spacing and zero text/grid lines.
2. **Human Review Gate:** Inspect every sheet before committing — AI occasionally drops a shoulder pauldron or shifts accessories between frames (caught immediately during visual review).
3. **Auto-Slice, Foot-Pivot Align & Pack (`tools/cut_spritesheet.py`):**
   ```bash
   # Character sheets (connected-island auto-detection, uniform scale, foot-median pivot)
   python3 tools/cut_spritesheet.py master_sheet.png \
     --out-dir assets/atlases/characters --name brass_div \
     --mode character --bg light --target-height 200

   # Particle-heavy VFX sheets (deterministic COLSxROWS grid slicing, centered pivot)
   python3 tools/cut_spritesheet.py vfx_sheet.png \
     --out-dir assets/atlases/vfx --name attack_vfx \
     --mode vfx --bg dark --grid 5x4 --target-height 150
   ```
   - **Uniform Scaling Rule:** One scale ratio (`targetHeight / medianFrameHeight`) is applied across every frame so tall overhead weapon swings never shrink a character's torso.
   - **Foot-Zone Pivot Alignment:** Computes `anchorX` as the median opaque pixel X in the bottom `35%` of each frame and `anchorY` at the lowest foot pixel, locking boots cleanly to the stone floor regardless of sword swing width.
4. **Decoupled Shared Attack VFX Sheets:** Instead of baking flames, slashes, acid, and starbursts into every unit sheet, we pack **3–5 shared `5×4` VFX atlases (`<1 MB` total)** and draw them on top of strike frames using WebGL2/Canvas `'lighter'` additive blending (fire/jade/solar) or `'source-over'` alpha blending (acid/smoke).

### 3.2 Real VRAM & Bundle Efficiency Math (Verified Proof-of-Concept)

| Approach (for 1,000-Unit Roster) | Per-Sheet Size | Per-Sheet GPU VRAM | Total Runtime Verdict |
| --- | --- | --- | --- |
| Raw `4096×4096` RGBA PNG × 1,000 | ~3–6 MB | **64.0 MB** | ~3–6 GB download — crashes mobile |
| Raw `2048×2048` RGBA PNG × 1,000 | ~1–2 MB | **16.0 MB** | Far too heavy for Web / 5 MB PC shell |
| **Auto-Cut `brass_div_atlas.webp` (`576×656`, 8 frames)** *(measured)* | **93 KB** | **1.44 MB** | **5.5× smaller download, 2.7× less VRAM** |
| **Shared `attack_vfx_atlas.webp` (`752×688`, 20 frames)** *(measured)* | **204 KB** | **1.97 MB** | **Shared across hundreds of units** |
| **1,000-Unit Strategy:** Core Clade/Civ Atlases + Biome Tint/Overlay Shaders | ~50–120 KB ea | ~1–2 MB ea (streamed) | Fast WebGL2 batching, ~15–25 MB total |

### 3.3 Chiaroscuro Rooms, Adjusted 2D Region Map & Adaptive UI
- **Adjusted 2D Region Map:** Clean ink borders dividing discrete WGS provinces, level/difficulty crests, capital markers, and subtle parchment/slate terrain shading (replacing WGS's dense historical atlas clutter).
- **Dungeon Rooms:** Painted stone & biome backplates with warm/verdigris/ember point lights and visible room state (filling coin chests, shackled cells).
- **PC + Mobile Adaptive UI:** Full-bleed viewport (`>= 1024px` PC War-Table drawer + hotkeys; Mobile portrait/landscape bottom thumb sheet with `44px` tap targets).

---

## 4. Technical Architecture (`TypeScript` + `wgs-engine` + `Rust WASM` + `Tauri v2`)

### 4.1 Target Repository Layout
```text
Abyssal-Core/
├── engine/                     # Git submodule → theteiton/wgs-engine @ branch `abyssal-core`
│   │                           # (ONLY map/noise/biome/lang/sapient-gen + GL renderer loaded;
│   └── src/                    #  full 3,000-yr history annals 31..57 skipped for v0.2+)
├── tools/
│   └── cut_spritesheet.py      # Auto-slicer, foot-pivot aligner & WebP texture-atlas packer
├── src/                        # Abyssal Core TypeScript source
│   ├── wgs-plugins/            # Thin adapter + region-partitioner & level/difficulty tagger
│   │   ├── 24-abyss-sapients.ts
│   │   └── 60-abyss-regions.ts # Divides terrain into clean regions, Hero Lv, Difficulty & seats
│   ├── sim/                    # Weekly turn engine, idle bank, contracts, prison, events, saves
│   ├── combat/                 # 2D multi-room CDO2-style defense, equipment, totems, relics, AI
│   ├── render/                 # WebGL2/Canvas2D WebP atlas renderer, additive VFX & region map
│   ├── data/                   # 1,000-unit Codex JSON/TS definitions, 80+ gear, 100+ relics, 200+ events
│   ├── ui/                     # Responsive PC War-Table & Mobile thumb-drawer HUD
│   └── main.ts
├── assets/
│   ├── atlases/                # Human-reviewed WebP character & shared VFX atlases + JSON UVs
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

### 4.2 Exact `wgs-engine` Integration Protocol (Lean Map-Gen Scope)
We follow `theteiton/wgs-engine`'s official embedding contract — **never mutating core `engine/src/` files directly** — and explicitly **omit `wgs-engine`'s heavy multi-millennia history/annals modules (`31-sim-init`..`57-search-charts`)** from the initial build so map generation stays instant and focused:
1. Submodule tracks `theteiton/wgs-engine` branch **`abyssal-core`** (created cleanly off `main` commit `a34338b`).
2. Only `00-core`, `20-noise`, `22-planet`, `10-lang`, `24-sapients` (plus optional `25-premises` labels) are bundled into the map generator; **region dividing, territory painting, Hero Level / Difficulty scoring, Royal Seats, and trade routes are computed by `Abyssal Core`'s `src/wgs-plugins/60-abyss-regions.ts`**.
3. **Random Number Isolation Rule:** Every Abyssal plugin draws randomness exclusively from dedicated RNG forks (`W.R('abyss-regions')`, `W.R('abyss-lair')`, `W.R('abyss-week')`, `W.R('abyss-royal')`), preserving 100% deterministic world seeds!
4. **Core Hooks Used (Lean Set):**

| `wgsOn` Hook | Abyssal Core Responsibility |
| --- | --- |
| `genesis-seed` (filter) | Normalizes Abyssal campaign seeds (including Daily/Community Seed sharing). |
| `after-sapients` | Assigns native **Contract Archetypes**, favored tribute resources, and Abyssal-hostility tags. |
| `premise-choice` (filter) | Selects metaphysical premise labels (`{P.focus}`, `{P.exhaust}`, `{P.enemy}`) without running full church annals. |
| `genesis-end` | Runs `60-abyss-regions.ts` to partition terrain into **25–45 crisp regions**, stamp **Hero Lv / Difficulty**, place `{P.focus}` beacons, capitals & Royal Seats. |
| `ui-save` / `ui-load` | Stores dungeon rooms, captives, contracts, relics, and week counter inside compressed `.abys` save blobs. |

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
