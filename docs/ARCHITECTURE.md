# Abyssal Core — Engine Architecture & Packaging Guide

## 1. Module Architecture

The codebase separates **simulation**, **game rules**, **rendering/UI**, and **automated tests** with zero circular imports and zero DOM calls inside simulation modules.

```mermaid
flowchart TD
    Main["web/src/main.js"] --> Loop["engine/loop.js (60 Hz Fixed Timestep)"]
    Main --> Controls["engine/controls.js (Camera, Picking, Hotkeys)"]
    Main --> Renderer["ui/renderer.js (HiDPI 2D Canvas)"]
    Main --> Hud["ui/hud.js (DOM Controls & Inspector)"]
    Main --> Dungeon["game/dungeon.js (Economy & Actions)"]

    Loop -->|"step(dt)"| Dungeon
    Dungeon --> Physics["engine/physics.js (Impulse, Arcs, Separation)"]
    Dungeon --> Combat["engine/combat.js (Traps, AI, Waves)"]
    Dungeon --> State["game/state.js"]
    Dungeon --> Config["game/config.js"]
    Controls --> Physics
    Controls --> Dungeon
    Renderer --> Physics
    Renderer --> Config
    Hud --> Dungeon
    Hud --> Config
```

### Directory Responsibilities

- **`web/src/engine/`** — Reusable, DOM-free (except `controls.js` pointer listeners) simulation primitives:
  - `loop.js`: Fixed-timestep accumulator (`FIXED_DT = 1/60`, frame delta clamped to `0.1s` so tab-switching never explodes physics). Exposes `stepTicks(n)` for deterministic fast-forward headless testing.
  - `physics.js`: Floor/segment/slot coordinate math (`getFloorRect`, `getSegmentRect`, `getBuildSlotRect`, `pickFloorAndSlot`), impulse integration (`impulse / mass`), exponential ground friction decay, vertical gravity arcs, mass-weighted crowd separation, hostile corridor blocking, and stairwell transitions across excavated floors.
  - `combat.js`: Trap cooldowns/volumes (`spike_trap`, `frost_trap`), `monster_lair` regen aura, minion/hero target selection, armor mitigation, knockback strikes, Demon Core damage, bounties, and wave completion.
  - `controls.js`: Camera pan/zoom state, screen-to-world coordinate transforms matching `renderer.js` 1:1, hover picking, left-click tool dispatch, right/middle-drag pan, wheel zoom around cursor, and keyboard shortcuts.
- **`web/src/game/`** — Pure domain data and rules:
  - `config.js`: Single source of truth for dimensions, economy constants, rooms, minions, heroes, and *Dark Smite*.
  - `state.js`: Pure initial state factory and bounded chronicle event log.
  - `dungeon.js`: Derived economy calculators (`getEconomyStats`) and mutating command functions (`buildRoom`, `upgradeRoom`, `demolishRoom`, `summonMinion`, `excavateFloor`, `castSmite`, `startNextWave`, `stepDungeon`).
- **`web/src/ui/`** — Presentation layer:
  - `renderer.js`: HiDPI canvas drawing using `devicePixelRatio` via `ctx.setTransform(...)` (never accumulating scale). Draws stone floors, sconces, rooms, animated traps, descent stairs, faceted Demon Core, distinct silhouettes for minions/heroes, hover blueprints, Smite reticle, and floating damage VFX.
  - `hud.js`: Wires toolbar, speed controls, floor selector tabs, contextual chamber inspector, defeat modal, and live chronicle feed.
- **`web/src/main.js`** — Application entry point connecting state, actions, loop, renderer, HUD, and resize events, plus exposing `window.__ABYSSAL_ENGINE__` for automated Playwright verification.

---

## 2. Deterministic Simulation & Coordinate System

- **Fixed Timestep (`60 Hz`):** Every simulation step advances by exact `1/60` second (`0.016667s`). Real-time speed toggles (`0x`, `1x`, `2x`) adjust how many fixed steps execute per animation frame without altering physics behavior.
- **Floor Coordinate Space:**
  - Each floor consists of **6 segments** (`SEGMENT_WIDTH = 152`, `FLOOR_HEIGHT = 128`, `FLOOR_GAP = 48`):
    - Segment `0`: Surface Breach (`B1`) or Arrival Stairs (`B2+`)
    - Segments `1..4`: Buildable Bays (`slotIndex` `0..3`)
    - Segment `5`: Descent Stairs (upper floors) or **Demon Core Sanctum** (deepest floor)
  - Screen-to-world and world-to-screen transforms share identical camera center, zoom, and viewport dimensions (`getBoundingClientRect()` in CSS pixels), guaranteeing pixel-accurate picking at any DPI or zoom level.

---

## 3. Lightweight Native Windows App Guide (Rust + Tauri v2)

Because `web/` is completely isolated from `docs/`, `tests/`, and `.git/`, packaging **Abyssal Core** as a lightweight native Windows executable requires **zero Node bundler** and produces a **~3–6 MB `.exe`** (roughly 30× smaller than Electron) by reusing Windows' built-in WebView2 runtime.

### Recommended `src-tauri/tauri.conf.json`

Once you initialize Tauri v2 (`cargo install tauri-cli` then `cargo tauri init`), point `frontendDist` straight at `../web`:

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Abyssal Core",
  "version": "0.1.0",
  "identifier": "com.theteiton.abyssalcore",
  "build": {
    "frontendDist": "../web"
  },
  "app": {
    "windows": [
      {
        "title": "Abyssal Core — Demon King Dungeon Management",
        "width": 1280,
        "height": 800,
        "minWidth": 900,
        "minHeight": 620,
        "resizable": true
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis", "msi"]
  }
}
```

### Automated Windows Build via GitHub Actions

Add `.github/workflows/build-windows.yml` when ready for Milestone 4 to compile Windows `.exe` / `.msi` installers automatically on push or release tags:

```yaml
name: Build Windows App
on:
  workflow_dispatch:
  push:
    tags:
      - "v*"

jobs:
  build-windows:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          projectPath: .
          tagName: v__VERSION__
          releaseName: "Abyssal Core v__VERSION__"
          releaseDraft: true
          prerelease: false
```

*(Note: When adding future Rust-native features such as local file saves, Steam integration, or high-throughput native sim modules, they can live cleanly inside `src-tauri/src/` and communicate with `web/` over Tauri commands or WebAssembly.)*

---

## 4. Headless Verification Workflow

`tests/headless_smoke.py` starts an ephemeral local `ThreadingHTTPServer` serving `web/`, launches headless Chrome via Python Playwright, asserts zero `console` errors and zero `pageerror` exceptions, drives full build/summon/wave/excavate/Smite gameplay using both DOM clicks and deterministic `loop.stepTicks(n)` calls, and saves a visual snapshot outside the repository at `/tmp/abyssal_core_smoke.png`.

Run anytime with:

```bash
python3 tests/headless_smoke.py
```
