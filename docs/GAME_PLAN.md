# Abyssal Core — Game Plan

## 1. High Concept & Core Pillars

You are the **Demon King**, ruling a subterranean citadel carved beneath the surface world. Rather than playing as a wandering hero clicking monsters, you architect floors, manage dark economies, construct physical traps, summon monster legions, and crush incoming hero expeditions before they shatter the **Demon Core**.

### Design Pillars
1. **Multi-Floor Architectural Defense:** Carve deeper levels (`B1`, `B2`, `B3`...) to elongate the gauntlet. Every new floor pushes the Demon Core deeper while converting the previous core chamber into a descent stairwell.
2. **Physical Corridor Combat:** Our custom 60 Hz engine models mass, horizontal momentum, vertical launch arcs, and frontline collision blocking — turning knockback traps and heavy bruisers into emergent kill-box combos.
3. **Tight Economic Risk-Reward:** Gold funds excavation, rooms, traps, and heavy armor; Mana fuels summoning and direct **Dark Smite** interventions.
4. **Lightweight Everywhere:** Instant load in any modern browser and a small native Windows `.exe` package (~3–6 MB via Tauri v2).

---

## 2. Core Gameplay Loop

1. **Architect & Excavate:** Spend Gold to excavate new subterranean floors (up to `B5` in the starter build) and slot chambers or traps into each floor's 4 buildable bays.
2. **Summon & Garrison:** Select any floor tab and spend Mana/Gold to summon defenders within your **Legion Capacity**.
3. **Repel Hero Expeditions:** Trigger or await hero waves entering `Floor B1` from the left surface breach. Heroes march toward the right stairwell on upper floors, descend, and assault the **Demon Core** on the deepest floor. Intervene with **Dark Smite** to break clustered pushes.
4. **Harvest & Escalate:** Slaying heroes awards Gold, Mana, and **Infamy** (threat rating), funding chamber upgrades, stronger traps, and deeper excavation against tougher expeditions.

---

## 3. Economy & Resources

| Resource | Role | Primary Sources |
| --- | --- | --- |
| **Gold** | Build/upgrade rooms, excavate floors, equip heavy minions | Demon Core base income, Gold Vaults, slain hero bounties |
| **Mana** | Summon minions and cast Sovereign spells (*Dark Smite*) | Demon Core base flow, Mana Sanctums, hero kills (+5 Mana) |
| **Infamy** | Threat/progression score tracking your notoriety | Defeated heroes and cleared expedition waves |
| **Legion Cap** | Maximum simultaneous garrisoned minions | Base cap (`5`) + Monster Lairs (`+3` per level) |
| **Core Integrity** | Dungeon health (`250` max HP); reaching `0` ends the reign | Deepest floor stronghold (repairs planned in Milestone 3) |

---

## 4. Dungeon Chambers & Traps

### Starter Set (Implemented)

| Chamber / Trap | Base Cost | Role & Scaling |
| --- | --- | --- |
| **Mana Sanctum** | 50 Gold | Generates `+3.5` Mana/s and adds `+60` Max Mana per level. |
| **Gold Vault** | 60 Gold | Generates `+3.0` Gold/s per level. |
| **Monster Lair** | 75 Gold | Adds `+3` Legion Cap per level and heals allied minions on the same floor (`+3.0` HP/s per level). |
| **Iron Spike Pit** | 65 Gold | Triggers every `2.2s` when heroes cross it, dealing `22 × scale` physical damage and launching them backward/upward (`-210 × scale`, `-110`). |
| **Frost Mire** | 70 Gold | Chills overlapping heroes (`-45%` move speed, slower attacks) and deals `7.5 × scale` arcane DPS. |

### Planned Expansions
- **Soul Distillery:** Converts slain hero souls into Infamy multipliers and Mana bursts.
- **Dark Forge:** Boosts armor and melee damage of all minions garrisoned on that floor.
- **Pendulum Blade:** Wide sweeping corridor hazard that cleaves tall clusters with high impulse.
- **Magma Vent:** Long-cooldown thermal eruption applying burn-over-time and vertical juggling.
- **Gravity Seal:** Pulls airborne or fast-moving heroes back to the center of a kill-box.
- **War Altar:** Enables timed demonic frenzy buffs across adjacent floors.

---

## 5. Units & Sovereign Powers

### Minion Legion

| Unit | Cost | Role | Mass | Signature Trait |
| --- | --- | --- | --- | --- |
| **Imp Skirmisher** | 25 Mana | Fast striker | `0.8` | Low cost, quick attack cadence (`0.75s`) to punish chilled heroes |
| **Bone Vanguard** | 40 Mana, 20 Gold | Frontline tank | `1.6` | Sturdy HP pool (`135`) that holds corridors over traps |
| **Abyssal Executioner** | 75 Mana, 45 Gold | Knockback bruiser | `2.4` | Heavy strikes (`26` dmg) and massive impulse (`210`) that hurls heroes back into Spike Pits |

*Planned:* Abyssal Warlock (ranged bolt caster), Stone Gargoyle (flying unit that ignores ground hazards and ambushes backline healers).

### Demon King Powers
- **Dark Smite (Implemented):** `35` Mana, `2.5s` cooldown, `96px` radius shockwave dealing `38` damage and radial knockback impulse (`260`) on the targeted floor.
- *Planned:* Sovereign Avatar (controllable Demon King boss guarding the Core Sanctum), Dark Research Tree, and floor-wide Curse decrees.

### Invading Hero Archetypes

| Hero | HP | Armor | Mass | Bounty | Debut |
| --- | --- | --- | --- | --- | --- |
| **Vanguard Scout** | 70 | 0 | `0.9` | 18 Gold, 2 Infamy | Wave 1 |
| **Iron Crusader** | 155 | 2 | `1.7` | 32 Gold, 4 Infamy | Wave 2 |
| **Sun Paladin** | 290 | 4 | `2.5` | 65 Gold, 8 Infamy | Wave 3+ |

*Planned:* Trap-Disarming Rogues, Field Clerics (healing pulses), and Siege Archmages (ranged spells targeting minions and rooms).

---

## 6. Custom Engine Emergent Mechanics

The custom physics layer makes unit positioning matter mechanically:
- **Mass & Impulse:** Knockback velocity scales inversely with mass (`impulse / mass`). Imps fly across the corridor when struck by Paladins, whereas Abyssal Executioners anchor the line and shove Scouts straight back onto re-arming Spike Pits.
- **Gravity Arcs:** Strong upward impulses launch units briefly off the basalt floor (`offsetY > 0`), giving immediate visual and spatial feedback during chaotic brawls.
- **Hostile Frontline Blocking:** Opposing units push apart strongly along the corridor axis so a single Bone Vanguard physically prevents Scouts from slipping past to the stairwell.
- **Trap Synergy:** Placing a **Frost Mire** immediately behind an **Iron Spike Pit** traps knocked-back heroes inside the slow zone until the spikes re-arm.

---

## 7. Phased Development Roadmap

- **Milestone 1 — Core Foundation (Current)**
  - Clean repository organization (`docs/`, `web/`, `tests/`), custom 60 Hz engine (`loop`, `physics`, `combat`, `controls`), multi-floor excavation, 5 starter chambers/traps, 3 minions, 3 heroes, **Dark Smite**, wave defense, and Playwright headless verification.
- **Milestone 2 — Deep Combat & Tactical Depth**
  - Projectile engine for ranged Warlocks/Archmages, Rogue trap disarming, Cleric healing auras, auto-wave timer toggle, and additional chambers (Pendulum Blade, Magma Vent, Dark Forge).
- **Milestone 3 — Progression, Persistence & Audio**
  - `localStorage` / file save & load, Dark Research Tree powered by Infamy, Core repair & Sovereign Avatar form, procedural Web Audio SFX (iron impacts, spike snaps, frost hum, Smite thunder).
- **Milestone 4 — Native Windows Packaging & Release**
  - Wrap `web/` with **Tauri v2 (Rust)**, configure app icon/metadata, add automated GitHub Actions `windows-latest` release workflow producing standalone ~3–6 MB `.exe` / `.msi` installers, and perform balance passes.
