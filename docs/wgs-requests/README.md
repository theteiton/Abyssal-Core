# `wgs-engine` Change Requests

Per `theteiton/wgs-engine`'s [`HOOKS.md`](https://github.com/theteiton/wgs-engine/blob/abyssal-core/HOOKS.md), **Abyssal Core** tracks `theteiton/wgs-engine` on the dedicated **`abyssal-core`** branch as an `engine/` submodule and extends it using numbered `src/wgs-plugins/NN-abyss-*.ts` files and `wgsOn(...)` hooks.

When Abyssal Core needs a change to the core procedural engine (a new hook, bug fix, or filter option):
1. Do **not** edit `engine/src/` directly inside Abyssal Core.
2. Add a request file here named `YYYY-MM-DD-short-title.md` explaining:
   - What is needed
   - Why existing hooks cannot do it
   - The smallest generic, opt-in engine change required
3. Apply the approved generic change upstream in `theteiton/wgs-engine` (`main`), merge into `abyssal-core`, and run `git submodule update --remote engine`.

## Planned Early Requests
- `royal-captive-hook` — Optional flag/hook in `32-sim-people.js` so abducted Princes/Princesses pause normal marriage/battle-death rolls while preserving family-tree links.
- `focus-proximity-export` — Helper returning nearest `{P.focus}` tower distance and Law-of-Proximity strength for any world cell ID.
