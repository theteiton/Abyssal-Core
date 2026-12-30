# Abyssal Core — Game Plan Overview

> **Master `v1.0.0` Documentation Suite:** The project has expanded beyond the initial `v0.1` single-corridor prototype into a full **WGS-integrated, weekly-turn, painterly 2D dungeon management game** for **Web, PC (~5 MB Tauri v2), and Mobile** — **100% Free-to-Play with Zero Ads**.

Read the complete `v1.0.0` specifications:

1. **[Master Production Plan (`v0.1.0` → `v1.0.0`)](./PRODUCTION_PLAN_v1.md)**
   - Core loop: **WGS 2D World Map & Strategic Dungeon Founding** → **Act I Royal Prince/Princess Abduction** → **`1 Turn = 1 Week` CDO2-style Hub + Idle Systems** → **2D Multi-Room Dungeon Defense**
   - Painterly 2D Paper-Doll Art Pipeline & PC/Mobile adaptive UI
   - Exact **TypeScript + `theteiton/wgs-engine@abyssal-core` (`HOOKS.md`)** integration architecture, Rust `wasm/` & **Tauri v2** cross-platform strategy, and milestone roadmap (`v0.2.0` → `v1.0.0`)
2. **[World, Premises, Sovereigns & Factions Bible](./WORLD_AND_FACTIONS.md)**
   - All **7 `wgs-engine` Metaphysical Premises** (`25-premises.js`: *Law of Proximity*, `{P.focus}` towers, `{P.exhaust}`, `{P.enemy}`, Earth-Summoned Champions)
   - Dynamic `W.life.sapients` body plans, `10-lang.js` naming, `32-sim-people.js` royal hostage psychology
   - **5 Playable Demon King Sovereigns**, **16 Non-Generic Abyssal & Contract Clades**, and **12 Surface Civilizations & Harvester Orders**
3. **[Complete 1,000-Unit Codex (`#0001`–`#1000`)](./ROSTER_v1.md)**
   - **320 individually named core units** (5 Sovereigns, 15 Calamity Lieutenants, 160 clade monsters, 120 surface invaders, 20 Royal Hostage & Earth-Summoned Champion archetypes)
   - **680 WGS dynamic combinatorial units** (10 biome/exhaust morphs, 20 relic-grafts, 60 Torment-broken Fallen, 240 regional/sapient-plan regiments, 120 endgame coalitions & apocalypse armies)
4. **[`wgs-engine` Hook Requests](./wgs-requests/README.md)** — Upstream change-request workflow per `HOOKS.md`
5. **[Current `v0.1` Prototype Architecture](./ARCHITECTURE.md)** — Reference for the existing runnable starter inside `web/`
