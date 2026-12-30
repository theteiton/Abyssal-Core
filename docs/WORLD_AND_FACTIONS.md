# Abyssal Core — World, Premises, Sovereigns & Factions Bible

This bible defines the anti-cliché setting, **WGS Engine (`theteiton/wgs-engine`)** integration rules, **5 Playable Demon King Sovereigns**, **16 Abyssal & Contractable World-Species Clades**, and **12 Surface Civilizations & Harvester Orders** that power the **1,000-unit v1.0.0 Codex** ([`ROSTER_v1.md`](./ROSTER_v1.md)).

> **Design Rule — Zero Generic Fantasy Filler:** No cliché "goblin archer / skeleton warrior / wood elf / King Arthur paladin" casts. Every creature, nation, and boss emerges from **evolutionary ecology, non-European & cross-cultural mythologies** (Sogdian/Silk Road, Mesopotamian, Slavic/Steppe, East Asian Talismanic, Mesoamerican Obsidian, Rime-Fjord), and the **hypocritical metaphysical industries of `wgs-engine` (`25-premises.js`)**.

---

## 1. The Seven WGS Metaphysical Premises (Why Surface "Good" Empirically Feeds the Abyss)

In `theteiton/wgs-engine` (`src/25-premises.js`), surface religions do not draw clean divine power from heaven. Every miracle cast through a `{P.focus}` structure drains the earth and vents toxic `{P.exhaust}` down into the deep caverns — mutating the indigenous deep peoples (`{P.enemy}`) who adapted to survive it.

| WGS Premise Key | Surface Orthodoxy's `{P.focus}` | Toxic `{P.exhaust}` Dumped Below | Deep Peoples (`{P.enemy}`) | Dungeon Alchemy & Gameplay Twist |
| --- | --- | --- | --- | --- |
| **Metabolic Basilica** *(Default)* | Marble Basilicas & Reliquaries | **Chemical Ash** (sulphurous particulate) | Deep Ash-Lunged Peoples (copper blood, retinal shields) | Ash poisons surface crops but fuels Brass Furnaces, copper-armored mutants, and corrosive vents. |
| **`firmament`** (*Clockwork Firmament*) | **Oracle-Pillars** | **Static** (arcing dissonance residue) | **Rust-Walkers** (construct-tamers & fault peoples) | Static scrambles clockwork golems and magnetizes iron rooms into lightning traps. |
| **`carrion`** (*Carrion Titan*) | **Marrow-Wells** | **The Rot** (regenerative ichor) | **The Brood** (immune-cell symbiosis peoples) | Rot accelerates monster gestation, vat-healing, and spore-grafted evolutions. |
| **`starvingsun`** (*Starving Sun*) | **Heliotropes** | **Gloam** (thickened dying-sun dusk) | **Nightborn** (dark-adapted wide-eyed dusk kin) | Gloam empowers nocturnal ambushers, silences light wards, and doubles stealth raids. |
| **`saltmemory`** (*Salt of Memory*) | **Evaporation Temples** | **The Hollowing** (amnesiac brine dust) | **The Hollow** (memory-carving salt peoples) | Hollowing strips enemy skills/buffs on entry and fuels Memory-Mirror torture cells. |
| **`twinmoons`** (*Shackled Moons*) | **Tide-Anchors** | **Slack** (unbalanced gravity lag) | **The Unchained** (moon-freeing zealots) | Slack alters room knockback/physics impulses; toppling Tide-Anchors empowers tidal monsters. |
| **`songbeneath`** (*Song Beneath*) | **Tuning Spires** | **Dissonance** (forbidden polyphony) | **The Discordant** (deep underground choirs) | Dissonance shatters cleric chants and powers sonic bell-traps and harmony buffs. |

**The Law of Proximity (`25-premises.js`):** Surface miracles are strongest directly beneath a `{P.focusOne}` and decay sharply with distance. This physically rewards a Demon King who settles inside frontier `{P.deadZone}` cells early — and turns **offensive raids against `{P.focus}` towers** into a global strategic victory condition.

**The Summoning of Champions (`25-premises.js`):** Because native ley-veins decay every century (*Law of Diminishing Resonance*), surface churches secretly import **unspent off-world Earth souls** as "Summoned Champions" — treating them as high-yield living batteries. Capturing and mind-breaking one yields **massive Mana/Soul reserves** or a devastating Fallen lieutenant.

---

## 2. WGS Biomes, Evolved Sapients & Cultural Naming

### 2.1 Ten Core World & Subterranean Biome Strata
Mapped directly from `W.planet.biome` (30 surface biomes) into underground cavern layers and **10 Biome Evolution Morphs**:
1. **Karst Sinkholes** (limestone stalactite shafts, pale blind predators)
2. **Mycelial Deep** (bioluminescent shelf-caps, spore-threaded symbiosis)
3. **Salt-Glass Flats** (`saltflat` — blinding crystalline caverns, memory prisms)
4. **Slag Calderas** (`volcanic` / `scorched` — brass magma channels, obsidian glass)
5. **Hadal Brine Trenches** (`deep` / `reef` / `mangrove` — pressurized cold water, biolume)
6. **Steppe Iron-Crags** (`steppe` / `alpine` — wind-scoured ore seams, horse-lord barrows)
7. **Brass Mirage Deserts** (`desert` / `shrub` — buried solar conduits, singing dunes)
8. **Briar & Cloudforest Canopy** (`cloudforest` / `jungle` — strangler roots, venom fog)
9. **Loess Ziggurat Plains** (`savanna` / `tropdry` — clay-brick vaults, lapis dust)
10. **Rime-Fjord Permafrost** (`nightice` / `tundra` / `seaice` — black ice tombs, whalebone)

### 2.2 Dynamic Sapient Peoples (`24-sapients.js` & `10-lang.js`)
Every seed generates living non-human peoples across WGS body plans (`biped`, `centauroid`, `grounded-avian`, `hive`, `merform`, `mobile-fungal`, `amphibious-cephalopod`, `saurian`) and `16` physical covers (`chitin`, `mycelium`, `stone-crust`, `crystal`, `chromatophores`, `feathers`, `scales`, `plates`, `gel`, `gills`, `rings`, etc.), each carrying its own **procedural language palette** (`cu.lang`).  
Our game plugs into `after-sapients` so **every procedurally generated species becomes a real contractable ally or surface rival** with authentic generated names.

### 2.3 Cultural Inspiration Rules for Surface Kingdoms & Contracts
Surface nations and merchant empires blend distinct non-cliché traditions:
- **Sogdian / Silk-Road Brass:** Domed turquoise tilework, gilded scales, desert mirrors, div-binders.
- **Mesopotamian Lapis & Clay:** Stepped ziggurats, cuneiform clay seals, star-reading astrolabes, bitumen fire.
- **Slavic / Eurasian Steppe:** Lacquered iron lamellars, bone whistles, forest-spirit bargains, kettle-helm horse archers.
- **East Asian Talismanic Bureaucracy:** Paper seal talismans, bronze temple bells, ink-scroll spirits, iron umbrellas.
- **Mesoamerican Obsidian Solarism:** Feathered sun-standards, obsidian macuahuitl blades, stepped sacrificial mirrors.
- **Maritime / Clockwork Guilds:** Brass diving helmets, harpoon winches, pressurized relic boilers, whalebone ribs.

---

## 3. Royal Dynasties & Hostage Psychology (`32-sim-people.js`)

Act I centers on abducting a living **Prince or Princess** (a child/heir in `S.persons` belonging to a `S.dynasties` house). Their inherited `PERSON_TRAITS` dynamically govern diplomacy, rescue wars, and corruption:

| WGS Trait Cluster | Parent Monarch / Church Response | Ransom & Bribe Economy | Torment-Broken Fallen Outcome |
| --- | --- | --- | --- |
| **`brave` / `wrathful` / `ambitious`** | Rapid Royal Rescue Crusades (`war: 1.4–1.8`); refuses quiet negotiation. | High honor bounty once broken; huge Infamy spike. | **Crown-Broken Warlord** — fierce vanguard captain boosting room crit & fear. |
| **`craven` / `greedy` / `lustful`** | Quietly pays heavy weekly Gold/Relic ransoms (`war: 0.5, kneel: 1.8`). | Sustained passive ransom stream if kept alive & fed. | **Gilded Puppet** — generates passive tribute via puppet letters & blackmail. |
| **`pious` / `zealous` / `just`** | Calls Church Inquisitions & accelerates **Earth-Summoned Champions** (`persecute: 1.5`). | Massive Mana/Soul yield when drained inside a Sanctum. | **Heretic Flagellant / Inverted Martyr** — turns healing prayers into ash-burns. |
| **`learned` / `cunning` / `sceptical`** | Sends stealth Sappers & spies to slip a note or bribe your wardens. | Unlocks forbidden surface tech, room blueprints & `{P.focus}` maps. | **Traitor Cartographer** — boosts Spy Calendar forecast & trap disarming counter. |
| **`beautiful` / `charming` / `melancholic`** | Draws tragic ballads, lone romantic heroes & rival noble suitors. | Attracts high-bounty solo duelists right into your traps. | **Velvet Envoy** — doubles World-Species Contract acceptance rates. |
| **Ambitious Sibling (`claim: 3`)** | Secretly **doesn't want** the captive freed! | Sends weekly bribe bags to *keep them imprisoned* or corrupt them. | Helps install your Fallen Puppet directly onto the surface throne! |

---

## 4. The 5 Playable Demon King Sovereigns (`#0001`–`#0005`)

1. **Ahriman-Khor, Sovereign of Brass & Cinders**
   - *Look:* Fluted obsidian-and-brass lamellar titan crowned by a rotating astrolabe halo of molten slag; four smoky brazier pipes rising behind armored shoulders; wields a notched brass kiln-halberd.
   - *Playstyle:* Trap-and-crucible specialist. Converts `{P.exhaust}` Ash directly into forged gear; consumes redundant constructs to temper armor.
2. **Mycelia, the Pale Spore-Mother**
   - *Look:* Floating cathedral-sized shelf-fungus silhouette draped in lace-like white mycelium veils, amber resin teardrops, and delicate swaying coral-gilled tendrils with glowing jade core hearts.
   - *Playstyle:* Ecological hivemind. Infects slain heroes to bud fungal minions cheaply; consumes dead crops & biomass to sprout bioluminescent biome rooms.
3. **Koschei of the Marrow-Loom**
   - *Look:* Needle-tall skeletal sovereign wrapped in bleached birch-bark scrolls and tarnished silver wire, wearing an articulated porcelain skull-mask; four extra spider-thin bone fingers weave glowing salt-threads through floating iron needles.
   - *Playstyle:* Soul-loom & hostage puppeteer. Excels at Royal Brig torment, extracting memory-salt, and binding immortal undead nobles that reform unless their hidden needle-relic room is breached.
4. **Tiamat-Nari, Matriarch of the Blind Brine**
   - *Look:* Serpentine deep-trench leviathan coiled on a flooded lapis throne; pearlescent eyeless cephalopod-dragon brow lined with luminous pressure-lures, coral crown, and translucent frilled gill-fins dripping black salt water.
   - *Playstyle:* Flood & ambush sovereign. Floods corridors with pressurized brine, attracts coastal merform contracts, and unleashes crushing gravity-slack traps.
5. **Zul-Qarn, Binder of Crowns & Oaths**
   - *Look:* Regal horned giant in draped midnight-indigo Silk-Road brocade hammered with bronze oath-coins; twin ram-like brass horns fused into shattered stolen crowns; holds a heavy chain-bound covenant ledger and curved scimitar.
   - *Playstyle:* Diplomacy, Contracts & World Conquest lord. Unlocks extra contract slots with indigenous `W.life.sapients`, higher ransom yields, and lowers rebellion risk when installing puppet royals.

---

## 5. The 16 Abyssal & Contractable World-Species Clades

| # | Clade Name | Origin & Recruitment | Mythic / Eco Inspiration | Visual Silhouette & Palette | Core Room Synergy |
| --- | --- | --- | --- | --- | --- |
| 1 | **Mycelial Cordyceps Choir** | Spawn / Corpse-Infection | Fungal ecology & monastic chanting | Gilled parchment caps, dripping spore-veils, threaded white sinew, teal biolume | *Spore Conservatory* (infects dying raiders) |
| 2 | **Chitinous Karst-Hives** | Spawn / Queen Brood-Comb | Underground eusocial beetles & mantis | Iridescent bronze-black carapace, hooked mandibles, lantern abdomens | *Brood Gallery* (swarm morale & wall-cling) |
| 3 | **Ossuary Bone-Sculptures** | Crafted / Marrow-Loom | Catacomb reliquaries & Slavic folklore | Wired ivory ribs, gilded porcelain masks, articulated scythe-limbs | *Loom Workshop* (reassembles once per raid) |
| 4 | **Hadal Brine-Born** | Spawn / Flooded Trenches | Deep-sea siphonophores, anglerfish & nautilus | Translucent indigo-teal gel, lantern lures, pressure-spined shells | *Flooded Cistern* (brine slow & suction) |
| 5 | **Crucible & Ushabti Automata** | Forged / Slag Kiln | Mesopotamian clay/brass funerary statues | Riveted bronze-iron slabs, cuneiform glowing runes, furnace bellies | *Slag Foundry* (immune to poison/bleed/rot) |
| 6 | **Sogdian Brass Divs** | **World Contract** (Desert/Badlands) | Persian/Silk-Road Divs & Mirage-Djinn | Muscular ochre-copper skin, horned bronze turbans, floating incense rings | *Mirage Chamber* (heat haze evasion & dodge) |
| 7 | **Taiga Leshy & Iron-Beak Striga** | **World Contract** (Forests/Steppe) | Slavic woodland spirits & iron birds | Antlered birch-bark hides, tattered moss pelts, iron-sheathed owl beaks | *Briar Pit* (ambush camouflage & snare) |
| 8 | **Talismanic Ink-Yokai & Bell-Oni** | **World Contract** (Mist-Peaks) | East Asian ink-scroll spirits & temple oni | Sumi-e charcoal washes, vermilion ropes, cracked bronze temple bells | *Echo Sanctum* (sonic stun & spell interrupt) |
| 9 | **Sanguine Silk-Moth Court** | Spawn / Velvet Salon | Aristocratic vampiric lepidopterans | Dusty rose-crimson wing cloaks, feathered antennae, gilded rapiers | *Velvet Salon* (life-drain & ransom charm) |
| 10 | **Prism-Salt & Quartz Lithids** | Spawn / Crystal Geodes | Mineral sentience & salt-glass flats | Faceted rock-crystal plates, trapped amber/cyan light refraction | *Geode Vault* (beam reflection & anti-magic) |
| 11 | **Carrion Vat-Homunculi** | Brewed / Alchemical Cistern | Bio-alchemical vats & grotesque surgery | Stitched tallow flesh, brass glass-tube ribs, sloshing green/amber fluid | *Alchemical Vat* (explosive acid/ichor death) |
| 12 | **Shadow-Loom Trapdoor Arachnids** | Spawn / Ceiling Shafts | Subterranean trapdoor & whip spiders | Long velvety umber legs, pale mask-carapace, taut silver silk tensioners | *Web Shaft* (drops from ceiling onto backlines) |
| 13 | **Tectonic Magma-Wyrms** | Excavated / Deep Mantle | Geological burrowing basilisks & salamanders | Cracked basalt scales, glowing magma belly seams, shovel-snouts | *Magma Vent* (armor melt & seismic knockback) |
| 14 | **Astral Dream-Moths & Mirrors** | Summoned via Captive Nightmares | Surreal clock-mirrors & sleep parasites | Tarnished silver glass frames, moth-eye wings, floating clock hands | *Torment Cell* (feeds off Royal nightmares) |
| 15 | **The Hollowed & Crown-Broken** | **Torment Conversion** (Brig) | Shattered zealots & corrupted royalty | Cracked holy steel, bleached eyes, inverted tattered banners, iron haloes | *Royal Brig* (inverts enemy church buffs) |
| 16 | **Abyssal Reliquary Praetorians** | Sovereign Honor Guard (Late) | Living throne-guardians & dread heralds | Tall ornate soot-gold armor, towering banners, chained relic censers | *Throne Sanctum* (intercepts lethal boss hits) |

---

## 6. The 12 Surface Civilizations, Guilds & Harvester Orders

| # | Civilization / Order | Archetype & Cultural Root | Strategic Motive | Visual Identity & Colors | Key Dungeon Threat |
| --- | --- | --- | --- | --- | --- |
| 1 | **Sol-Invictus Mirror Inquisition** | Fanatic Sun-Laser Zealots (Byzantine/Solar) | Purge `{P.deadZone}` heresy & feed `{P.focus}` towers | Burnished white-gold enamel, parabolic brass mirrors, crimson stoles | Blind-searing mirror beams & zealot martyrs |
| 2 | **Aurelian Core-Harvester Cartel** | Industrial Strip-Miners (Renaissance Guild) | Drill deep ley-veins & bottle monster cores for profit | Copper hazmat diving-masks, canvas aprons, steam-drills, oil lanterns | Room-drilling sappers & pressurized canisters |
| 3 | **Sarmatian Sky-Steppe Khaganate** | Nomadic Iron-Crag Raiders (Eurasian Steppe) | Capture trophy skulls, tame magma-wyrms, plunder brass | Lacquered dark-steel lamellar, lynx-fur caps, curved horn bows | High-speed flanking cavalry & whistling volley fire |
| 4 | **Ministry of the Jade Talisman** | Bureaucratic Exorcists (East Asian Imperial) | Seal underground spirit breaches with written laws | Indigo-jade official robes, hanging paper seals, bronze compass discs | Room-locking seals that silence monsters & traps |
| 5 | **Ziggurat of the Lapis Astrologers** | Star-Reading Priests (Mesopotamian) | Align eclipses to harvest abyssal time & memory | Deep lapis blue tiles, gold crescent crowns, clay seal tablets | Delayed celestial mortar strikes & accuracy buffs |
| 6 | **Clockwork Canton of Brassholm** | Automaton Engineers (Alpine Clockwork) | Reverse-engineer abyssal `{P.exhaust}` into engines | Brass diving-gear, ticking escapement shields, spring-loaded bolts | Trap-disarming spider drones & armored steam tanks |
| 7 | **The Briar-Graft Covenant** | Radical Botanical Druids (Living-Thorn) | Replace dark caverns with strangler-root light gardens | Bark-woven masks, emerald thorn-mail, glowing pollen censers | Rapid root-barriers & creeping regeneration vines |
| 8 | **Crimson Ransom Free-Companies** | Mercenary Rescue Cartels (Silk-Road Sellswords) | Hired by rich monarchs strictly to extract hostages & gold | Ochre-scarlet headscarves, mail shirts, grappling ropes, smoke bombs | Stealth cell-breakers ignoring guards to free Royals |
| 9 | **Collegium of Alchemical Vivisectors** | Amoral Field Surgeons (Plague/Apothecary) | Dissect rare Dungeon Clades for immortality elixirs | Waxed olive coats, brass plague-beaks, glass specimen cages | Debuff gasses, stun nets & monster-capture cages! |
| 10 | **Obsidian Sun-Pyramid Dominion** | Blood-Solar Crusaders (Mesoamerican) | Fuel dying sun-altars with demon hearts | Feather-crested cotton armor, obsidian macuahuitl blades, jade masks | Brutal frenzy melee rushes & sacrificial buffs |
| 11 | **Whalebone & Rime-Iron Brotherhood** | Abyssal-Coast Hunters (Nordic/Whaling) | Hunt subterranean leviathans & brine monsters | Grey seal-pelts, carved ivory breastplates, chained harpoon-guns | Heavy reel-in harpoons dragging backline casters forward |
| 12 | **WGS Royal Dynasties & Earth-Summons** | Dynamic Procedural Houses & Off-World Imports | Defend/reclaim Princes & Princesses; drain off-world souls | Generated per `W.sim` polity colors/heraldry; Earth-imports wear anachronistic cloaks & relic gear | Wildly variable traits, heroic plot-armor & huge soul yield |
