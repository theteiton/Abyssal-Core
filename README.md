# Abyssal Core — Demon King Dungeon Management

A real-time **Demon King dungeon management** game combining multi-floor room and trap construction, demonic resource management, minion legion defense, and a custom 60 Hz 2D physics/combat/control engine.

Build subterranean floors downward from the surface breach, combine chambers and physical knockback traps, command your monster garrison, and shatter invading hero expeditions with **Dark Smite** before they reach the **Demon Core**.

**[Launch Abyssal Core (`web/index.html`)](./web/index.html)**

## Key Technical Pillars

- **Zero-Bloat Web Stack:** Pure Vanilla HTML, CSS, and native ES Modules inside `web/` — zero build step, zero npm dependencies.
- **Custom Simulation Engine:** Fixed-timestep (`60 Hz`) 2D physics, knockback impulses, crowd separation, stairwell routing, trap trigger volumes, AI combat, and camera/input controls decoupled completely from the DOM.
- **Lightweight Desktop Ready (Rust + Tauri v2):** `web/` is isolated so Tauri v2 can point `"frontendDist": "../web"` directly at it, producing a **~3–6 MB native Windows `.exe`** powered by WebView2.
- **Deterministic Headless Testing:** Built-in `stepTicks(n)` support verified via Playwright + headless Chrome in `tests/headless_smoke.py`.

## Project Structure

```text
.
├── docs/
│   ├── GAME_PLAN.md        # Core pillars, chambers, units, engine mechanics, roadmap
│   └── ARCHITECTURE.md     # Custom engine design & Rust/Tauri v2 Windows packaging guide
├── tests/
│   └── headless_smoke.py   # Automated Playwright headless Chrome smoke & gameplay test
├── web/
│   ├── index.html          # Semantic shell, top ledger, canvas stage, command dock
│   ├── styles/
│   │   └── main.css        # Volcanic basalt & forged iron design system
│   └── src/
│       ├── main.js         # Wiring, resize handling, and debug/test hook
│       ├── engine/
│       │   ├── loop.js     # Fixed-timestep 60 Hz accumulator & stepTicks(n)
│       │   ├── physics.js  # Impulse physics, gravity arcs, separation, stair routing
│       │   ├── combat.js   # Trap volumes, hero/minion AI, melee knockback, waves
│       │   └── controls.js # Camera pan/zoom, hover picking, hotkeys
│       ├── game/
│       │   ├── config.js   # Dimensions, economy, rooms, minions, heroes, Smite specs
│       │   ├── state.js    # Initial state factory & chronicle log helpers
│       │   └── dungeon.js  # Derived economy rates & player/engine actions
│       └── ui/
│           ├── renderer.js # HiDPI 2D canvas renderer for floors, traps, units & VFX
│           └── hud.js      # Header stats, floor tabs, chamber inspector, dock bindings
├── .gitignore
├── LICENSE                 # GNU General Public License v3
└── README.md
```

## Quick Start

### Run on the Web Locally
Serve the `web/` directory over HTTP (required for native ES Modules):

```bash
python3 -m http.server 8080 -d web
```

Open `http://localhost:8080` in your browser.

### Run Headless Verification
Requires Python Playwright and Chromium/Chrome:

```bash
python3 tests/headless_smoke.py
```

## Controls

- **Left-click:** Build selected chamber/trap, inspect built chamber, or cast **Dark Smite**.
- **Right/Middle-drag or WASD / Arrow Keys:** Pan camera.
- **Mouse Wheel:** Zoom smoothly around cursor.
- **Hotkeys:** `1` / `Esc` Inspect · `2` Mana Sanctum · `3` Gold Vault · `4` Monster Lair · `5` Spike Pit · `6` Frost Mire · `Q` Dark Smite · `Space` Pause/Resume · `R` Reset Camera.

### Slice AI / Hand-Drawn Sprite Sheets into WebP Atlases
Requires Python 3 + Pillow (`tools/cut_spritesheet.py`):

```bash
# Character sheet (auto-detects islands, uniform scale, foot-median pivot)
python3 tools/cut_spritesheet.py sheet.png --out-dir /tmp/out --name brass_div --mode character --bg light --target-height 200

# Structured VFX sheet (deterministic grid slice, centered pivot)
python3 tools/cut_spritesheet.py vfx.png --out-dir /tmp/out --name attack_vfx --mode vfx --bg dark --grid 5x4 --target-height 150
```

## Documentation & License (`v1.0.0` Blueprint)

- **[Master Production Plan (`v0.1.0` → `v1.0.0`)](docs/PRODUCTION_PLAN_v1.md)** — Lean map-gen WGS submodule (`theteiton/wgs-engine@abyssal-core`, excluding heavy history simulation), weekly-turn loop, idle systems, AI master sheet → WebP atlas pipeline (`tools/cut_spritesheet.py`), TypeScript/Tauri v2 PC+Mobile stack & roadmap
- **[World, Premises, Sovereigns & Factions Bible](docs/WORLD_AND_FACTIONS.md)** — 7 `wgs-engine` premises, 5 Demon Sovereigns, 16 clades & 12 surface civilizations
- **[1,000-Unit Roster Codex (`#0001`–`#1000`)](docs/ROSTER_v1.md)** — 320 individually named units + 680 biome/graft/fallen/regiment matrix entries
- [Game Plan Overview](docs/GAME_PLAN.md)
- [`wgs-engine` Change Requests](docs/wgs-requests/README.md)
- [Current `v0.1` Prototype Architecture](docs/ARCHITECTURE.md)
- Licensed under the [GNU General Public License v3](LICENSE).
