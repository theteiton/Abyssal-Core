import { cladeForSapient } from '../data/factions.ts';
import type { WgsLeanRuntime, WgsWorldRaw } from '../wgs/wgs-lean.d.ts';
import type { WgsSpeciesProfile } from './types.ts';

/**
 * Registers the `after-sapients` hook once on the singleton WGS runtime.
 * Draws exclusively from `W.R('abyss-sapients')` so core WGS seeds never shift.
 */
export function registerAbyssSapientsPlugin(A: WgsLeanRuntime): void {
  A.wgsOn('after-sapients', (W: WgsWorldRaw) => {
    const r = W.R('abyss-sapients');
    const profiles: WgsSpeciesProfile[] = [];

    for (const sp of W.life.sapients) {
      const clade = cladeForSapient(sp.plan, sp.cover, sp.deep, sp.aquatic, sp.biomes);
      const hostilityTag: WgsSpeciesProfile['hostilityTag'] =
        sp.aggr >= 0.68
          ? 'cautious'
          : sp.cooperation >= 0.68
            ? 'oppressed'
            : sp.curiosity >= 0.65
              ? 'opportunist'
              : 'mercenary';

      const tributeGold = Math.round(90 + (1 - sp.cooperation) * 90 + sp.aggr * 60 + r.int(0, 25));
      const tributeExhaust = Math.round(25 + (sp.deep ? 15 : 30) + r.int(0, 20));
      const anatomySummary = `${sp.planLabel}, ${sp.cover}-clad, ${sp.heightM}m tall (${sp.diet})`;

      profiles.push({
        speciesId: sp.idx,
        name: sp.name,
        endonym: sp.endonym,
        plan: sp.plan,
        planLabel: sp.planLabel,
        cover: sp.cover,
        homeCell: sp.home,
        cladeId: clade.cladeId,
        cladeName: clade.cladeName,
        favoredTribute: clade.favoredTribute,
        hostilityTag,
        tributeGold,
        tributeExhaust,
        unlockedUnitIds: clade.unlockedUnitIds,
        anatomySummary,
      });
    }

    W.abyssSapients = profiles;
  });
}
