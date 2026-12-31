import assert from 'node:assert/strict';
import test from 'node:test';

import { STRATUM_BY_ID } from '../../src/data/factions.ts';
import {
  createFoundedLairState,
  parseSave,
  serializeSave,
} from '../../src/state/campaign-store.ts';
import { generateAbyssWorld } from '../../src/wgs/world-generator.ts';

test('seed 5619 produces deterministic identical regions, levels, and royal hostages', () => {
  const a = generateAbyssWorld({ seed: '5619' });
  const b = generateAbyssWorld({ seed: '5619' });

  assert.equal(a.worldName, b.worldName);
  assert.equal(a.premise.key, b.premise.key);
  assert.equal(a.regions.length, b.regions.length);
  assert.deepEqual(
    a.regions.map((r) => r.name),
    b.regions.map((r) => r.name)
  );
  assert.deepEqual(
    a.regions.map((r) => r.heroLevel),
    b.regions.map((r) => r.heroLevel)
  );
  assert.deepEqual(
    a.regions.map((r) => r.royalSeat?.fullName ?? null),
    b.regions.map((r) => r.royalSeat?.fullName ?? null)
  );
  assert.deepEqual(
    a.routes.map((rt) => rt.id),
    b.routes.map((rt) => rt.id)
  );
});

for (const seed of ['5619', 'alpha', 'samarkand', 'koschei-7']) {
  test(`seed "${seed}" meets structural, gameplay, and VM timing budgets`, () => {
    const w = generateAbyssWorld({ seed });
    console.log(
      `[unit] seed=${seed} name=${w.worldName} premise=${w.premise.key} regions=${w.summary.regionCount} royals=${w.summary.royalSeatCount} focus=${w.summary.focusTowerCount} contracts=${w.summary.contractCount} routes=${w.summary.routeCount} total=${w.summary.genTimeMs}ms (wgs=${w.summary.wgsTimeMs}ms reg=${w.summary.regionTimeMs}ms)`
    );

    assert.ok(w.summary.genTimeMs < 3500, `seed ${seed} exceeded 3500ms budget: ${w.summary.genTimeMs}ms`);
    assert.ok(
      w.regions.length >= 25 && w.regions.length <= 45,
      `expected 25..45 regions for ${seed}, got ${w.regions.length}`
    );

    for (const reg of w.regions) {
      assert.ok(reg.cells.length > 0, `empty region ${reg.id} on ${seed}`);
      assert.ok(reg.heroLevel >= 1 && reg.heroLevel <= 50, `invalid heroLevel ${reg.heroLevel}`);
      assert.ok(['I', 'II', 'III', 'IV', 'V'].includes(reg.difficultyTier));
      assert.ok(Boolean(STRATUM_BY_ID[reg.stratum]), `unknown stratum ${reg.stratum}`);
      assert.ok(reg.nearestRoyalRegionId >= 0, `missing nearest royal target on region ${reg.id}`);
    }

    assert.ok(w.summary.tierOneCount >= 3, `expected >=3 Tier I regions on ${seed}, got ${w.summary.tierOneCount}`);
    assert.ok(w.summary.royalSeatCount >= 5, `expected >=5 royal seats on ${seed}, got ${w.summary.royalSeatCount}`);
    assert.ok(w.summary.focusTowerCount >= 3, `expected >=3 focus spires on ${seed}, got ${w.summary.focusTowerCount}`);
    assert.ok(w.summary.contractCount >= 3, `expected >=3 contract enclaves on ${seed}, got ${w.summary.contractCount}`);
    assert.ok(w.routes.length > 0, `expected non-empty trade routes on ${seed}`);

    // Verify no purple/violet plant tint leaked through sanitizer
    const [pr, pg, pb] = w.plantTintRgb;
    assert.ok(!(pb > pg + 14 && pr > pg + 12), `purple plant tint detected: ${w.plantTintRgb}`);
  });
}

test('.abys save serialize/deserialize roundtrip preserves founded lair state', () => {
  const w = generateAbyssWorld({ seed: 'koschei-7' });
  const frontier = w.regions.find((r) => r.difficultyTier === 'I') ?? w.regions[0];
  const founded = createFoundedLairState(w, frontier, 'koschei');

  const raw = serializeSave({
    format: 'abyssal-core-save',
    version: '0.2.0',
    savedAt: founded.savedAt,
    seed: w.seed,
    sovereignId: 'koschei',
    selectedRegionId: frontier.id,
    overlayMode: 'strata',
    activeView: 'sanctum',
    founded,
  });

  const restored = parseSave(raw);
  assert.ok(restored !== null);
  assert.equal(restored.seed, 'koschei-7');
  assert.equal(restored.sovereignId, 'koschei');
  assert.equal(restored.overlayMode, 'strata');
  assert.equal(restored.activeView, 'sanctum');
  assert.deepEqual(restored.founded, founded);

  assert.equal(parseSave('{"bad":true}'), null);
});
