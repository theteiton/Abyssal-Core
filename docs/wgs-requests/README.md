# `wgs-engine` Change Requests

Per `theteiton/wgs-engine`'s [`HOOKS.md`](https://github.com/theteiton/wgs-engine/blob/abyssal-core/HOOKS.md), **Abyssal Core** tracks `theteiton/wgs-engine` on the dedicated **`abyssal-core`** branch as an `engine/` submodule and extends it using numbered `src/wgs-plugins/NN-abyss-*.ts` files and `wgsOn(...)` hooks.

When Abyssal Core needs a change to the core procedural engine (a new hook, bug fix, or filter option):
1. Do **not** edit `engine/src/` directly inside Abyssal Core.
2. Add a request file here named `YYYY-MM-DD-short-title.md` explaining:
   - What is needed
   - Why existing hooks cannot do it
   - The smallest generic, opt-in engine change required
3. Apply the approved generic change upstream in `theteiton/wgs-engine` (`main`), merge into `abyssal-core`, and run `git submodule update --remote engine`.

## Planned Early Requests (Lean Map-Gen Scope)
Currently **Abyssal Core** uses only `wgs-engine`'s terrain/biome/language/sapient-generation modules (skipping full 3,000-year historical annals `31..57`), so game logic stays in `Abyssal-Core`. Potential tiny upstream requests:
- `genesis-only-bundle` — Optional build flag exporting terrain + biomes + sapients + language pools without compiling the historical annals simulation loop.
- `region-export-helper` — Clean helper to pass raw biome/elevation arrays into `Abyssal-Core`'s discrete Voronoi/flood-fill region partitioner (`60-abyss-regions.ts`).
