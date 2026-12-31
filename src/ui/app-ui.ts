import { FACTION_BY_ID, STRATUM_BY_ID } from '../data/factions.ts';
import { SOVEREIGNS, getSovereignById } from '../data/sovereigns.ts';
import {
  clearSaveFromStorage,
  createFoundedLairState,
  loadSaveFromStorage,
  parseSave,
  serializeSave,
  writeSaveToStorage,
} from '../state/campaign-store.ts';
import { generateAbyssWorld } from '../wgs/world-generator.ts';
import type {
  AbyssRegion,
  AbyssWorldBundle,
  CampaignSaveFile,
  FoundedLairState,
  OverlayMode,
  SovereignId,
} from '../wgs-plugins/types.ts';
import { StrategicMapRenderer } from './map-renderer.ts';

type FilterKey = 'all' | 'frontier' | 'royal' | 'contract' | 'match';

const OVERLAY_META: ReadonlyArray<{ key: OverlayMode; label: string; hint: string }> = [
  { key: 'regions', label: 'Regions', hint: 'Balanced terrain + province borders' },
  { key: 'threat', label: 'Threat Lv.', hint: 'Hero Level 1–50 & Tier I–V heat' },
  { key: 'factions', label: 'Factions', hint: '12 Surface Civilizations & Enclaves' },
  { key: 'premise', label: 'Premise', hint: 'Focus tower strength vs Dead Zones' },
  { key: 'contracts', label: 'Contracts', hint: 'Indigenous recruitable species' },
  { key: 'strata', label: 'Strata', hint: '10 Subterranean biome layers' },
];

const RANDOM_SEEDS = [
  'samarkand',
  'koschei-7',
  'brass-caldera',
  'salt-mirage',
  'ziggurat-9',
  'rime-deep',
  'tashkent-dawn',
  'ash-sanctum',
  'lapis-well',
];

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing required element #${id}`);
  return node as T;
}

export class AbyssalAppUI {
  private world!: AbyssWorldBundle;
  private map!: StrategicMapRenderer;
  private sovereignId: SovereignId = 'ahriman_khor';
  private overlayMode: OverlayMode = 'regions';
  private filterKey: FilterKey = 'all';
  private selectedRegionId: number | null = null;
  private founded: FoundedLairState | null = null;
  private activeView: 'map' | 'sanctum' = 'map';
  private lastRenderMs = 0;
  private seedIdx = 0;
  private drawerOpen = false;

  constructor() {
    this.mountControls();
    this.map = new StrategicMapRenderer(el<HTMLCanvasElement>('world-map-canvas'), {
      onSelectRegion: (rid) => {
        if (rid !== null) {
          this.selectRegion(rid, true);
        }
      },
      onHoverRegion: (rid) => {
        this.renderHoverReadout(rid);
      },
    });

    const saved = loadSaveFromStorage();
    if (saved) {
      this.sovereignId = saved.sovereignId;
      this.overlayMode = saved.overlayMode;
      this.founded = saved.founded;
      this.activeView = saved.activeView;
      el<HTMLInputElement>('input-seed').value = saved.seed;
      el<HTMLSelectElement>('select-sovereign').value = saved.sovereignId;
      this.loadWorld(saved.seed, saved.selectedRegionId, saved.founded !== null);
    } else {
      el<HTMLInputElement>('input-seed').value = '5619';
      el<HTMLSelectElement>('select-sovereign').value = this.sovereignId;
      this.loadWorld('5619', null, false);
    }

    this.exposeTestHandle();
  }

  private mountControls(): void {
    // Populate Sovereign selector
    const sovSelect = el<HTMLSelectElement>('select-sovereign');
    sovSelect.innerHTML = SOVEREIGNS.map(
      (s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.codexId)})</option>`
    ).join('');
    sovSelect.addEventListener('change', () => {
      this.sovereignId = sovSelect.value as SovereignId;
      this.map.setSovereign(getSovereignById(this.sovereignId));
      if (this.filterKey === 'match') this.applyFilter('match');
      this.renderDossier();
      this.renderRegionList();
      this.renderSanctum();
      this.persist();
    });

    // Seed input & buttons
    const seedInput = el<HTMLInputElement>('input-seed');
    seedInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.triggerGenerate(seedInput.value);
    });
    el<HTMLButtonElement>('btn-generate-world').addEventListener('click', () => {
      this.triggerGenerate(seedInput.value);
    });
    el<HTMLButtonElement>('btn-random-seed').addEventListener('click', () => {
      const next = RANDOM_SEEDS[this.seedIdx++ % RANDOM_SEEDS.length];
      seedInput.value = next;
      this.triggerGenerate(next);
    });

    // Overlay buttons
    const overlayBar = el<HTMLElement>('overlay-buttons');
    overlayBar.innerHTML = OVERLAY_META.map(
      (m) =>
        `<button type="button" class="chip-btn" id="btn-overlay-${m.key}" data-overlay="${m.key}" title="${esc(m.hint)}">${esc(m.label)}</button>`
    ).join('');
    overlayBar.querySelectorAll<HTMLButtonElement>('button[data-overlay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.overlay as OverlayMode;
        this.setOverlayMode(mode);
      });
    });

    // Quick Tactical Filters
    document.querySelectorAll<HTMLButtonElement>('button[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.applyFilter((btn.dataset.filter as FilterKey) || 'all');
      });
    });

    // Map zoom controls
    el<HTMLButtonElement>('btn-zoom-in').addEventListener('click', () => this.map.zoomBy(1.25));
    el<HTMLButtonElement>('btn-zoom-out').addEventListener('click', () => this.map.zoomBy(0.8));
    el<HTMLButtonElement>('btn-zoom-fit').addEventListener('click', () => this.map.fitToContinents());

    // Premise modal toggle
    el<HTMLButtonElement>('btn-premise-info').addEventListener('click', () => {
      el<HTMLElement>('premise-modal').classList.toggle('hidden');
    });
    el<HTMLButtonElement>('btn-close-premise').addEventListener('click', () => {
      el<HTMLElement>('premise-modal').classList.add('hidden');
    });

    // Mobile dossier drawer toggle
    el<HTMLButtonElement>('btn-toggle-dossier').addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      el<HTMLElement>('region-dossier').classList.toggle('drawer-open', this.drawerOpen);
    });
    el<HTMLButtonElement>('btn-close-dossier').addEventListener('click', () => {
      this.drawerOpen = false;
      el<HTMLElement>('region-dossier').classList.remove('drawer-open');
    });

    // Found dungeon button
    el<HTMLButtonElement>('btn-found-dungeon').addEventListener('click', () => {
      this.foundDungeonInSelected();
    });

    // View switches
    el<HTMLButtonElement>('btn-view-map').addEventListener('click', () => this.setActiveView('map'));
    el<HTMLButtonElement>('btn-view-sanctum').addEventListener('click', () => this.setActiveView('sanctum'));
    el<HTMLButtonElement>('btn-new-campaign').addEventListener('click', () => {
      this.founded = null;
      this.activeView = 'map';
      clearSaveFromStorage();
      this.map.setFoundedRegion(null);
      this.syncViewShell();
      this.renderDossier();
    });

    // Save export / import (.abys)
    el<HTMLButtonElement>('btn-export-save').addEventListener('click', () => this.exportSave());
    el<HTMLInputElement>('input-import-save').addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseSave(String(reader.result ?? ''));
        if (!parsed) {
          this.setStatus('Invalid .abys file');
          return;
        }
        this.sovereignId = parsed.sovereignId;
        this.overlayMode = parsed.overlayMode;
        this.founded = parsed.founded;
        this.activeView = parsed.activeView;
        el<HTMLInputElement>('input-seed').value = parsed.seed;
        el<HTMLSelectElement>('select-sovereign').value = parsed.sovereignId;
        this.loadWorld(parsed.seed, parsed.selectedRegionId, parsed.founded !== null);
        this.persist();
        this.setStatus(`Loaded ${parsed.seed}`);
      };
      reader.readAsText(file);
    });
  }

  private triggerGenerate(rawSeed: string): void {
    const seed = rawSeed.trim() || '5619';
    this.setStatus('Forging world...');
    // Yield one frame so status updates cleanly before synchronous WGS planet bake
    requestAnimationFrame(() => {
      this.founded = null;
      this.activeView = 'map';
      this.loadWorld(seed, null, false);
      this.persist();
    });
  }

  private loadWorld(seed: string, preferredRegionId: number | null, preserveFounded: boolean): void {
    const t0 = performance.now();
    this.world = generateAbyssWorld({ seed });
    const sov = getSovereignById(this.sovereignId);

    this.map.setSovereign(sov);
    this.map.setWorld(this.world);
    this.map.setOverlayMode(this.overlayMode);

    if (preserveFounded && this.founded && this.founded.seed === this.world.seed) {
      this.map.setFoundedRegion(this.founded.regionId);
    } else {
      this.founded = null;
      this.map.setFoundedRegion(null);
      if (this.activeView === 'sanctum') this.activeView = 'map';
    }

    // Default selection: first Tier I region matching sovereign's favored stratum, else lowest Hero Lv.
    let pickId = preferredRegionId;
    if (pickId === null || !this.world.regions[pickId]) {
      const sorted = [...this.world.regions].sort((a, b) => {
        const aMatch = sov.favoredStrata.includes(a.stratum) ? -20 : 0;
        const bMatch = sov.favoredStrata.includes(b.stratum) ? -20 : 0;
        return a.heroLevel + aMatch - (b.heroLevel + bMatch);
      });
      pickId = sorted[0]?.id ?? 0;
    }

    this.selectedRegionId = pickId;
    this.map.setSelectedRegion(pickId);
    this.lastRenderMs = +(performance.now() - t0).toFixed(1);

    this.syncHeader();
    this.syncOverlayButtons();
    this.syncLegend();
    this.renderRegionList();
    this.renderDossier();
    this.renderSanctum();
    this.syncViewShell();
    this.setStatus(`${this.world.summary.regionCount} regions · ${Math.round(this.lastRenderMs)}ms`);
  }

  private setOverlayMode(mode: OverlayMode): void {
    this.overlayMode = mode;
    this.map.setOverlayMode(mode);
    this.syncOverlayButtons();
    this.syncLegend();
    this.persist();
  }

  private applyFilter(filter: FilterKey): void {
    this.filterKey = filter;
    document.querySelectorAll<HTMLButtonElement>('button[data-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    const sov = getSovereignById(this.sovereignId);
    const pred =
      filter === 'all'
        ? null
        : filter === 'frontier'
          ? (r: AbyssRegion) => r.difficultyTier === 'I'
          : filter === 'royal'
            ? (r: AbyssRegion) => r.royalSeat !== null
            : filter === 'contract'
              ? (r: AbyssRegion) => r.contract !== null
              : (r: AbyssRegion) => sov.favoredStrata.includes(r.stratum);
    this.map.setFilter(pred);
    this.renderRegionList();
  }

  private selectRegion(regionId: number, openMobileDrawer = false): void {
    if (!this.world.regions[regionId]) return;
    this.selectedRegionId = regionId;
    this.map.setSelectedRegion(regionId);
    this.renderDossier();
    this.renderRegionList();
    if (openMobileDrawer) {
      this.drawerOpen = true;
      el<HTMLElement>('region-dossier').classList.add('drawer-open');
    }
    this.persist();
  }

  private foundDungeonInSelected(): void {
    if (this.selectedRegionId === null) return;
    const reg = this.world.regions[this.selectedRegionId];
    if (!reg) return;
    this.founded = createFoundedLairState(this.world, reg, this.sovereignId);
    this.map.setFoundedRegion(reg.id);
    this.activeView = 'sanctum';
    this.drawerOpen = false;
    el<HTMLElement>('region-dossier').classList.remove('drawer-open');
    this.renderSanctum();
    this.renderDossier();
    this.syncViewShell();
    this.persist();
  }

  private setActiveView(view: 'map' | 'sanctum'): void {
    if (view === 'sanctum' && !this.founded) return;
    this.activeView = view;
    this.syncViewShell();
    if (view === 'map') {
      this.map.resize();
    } else {
      this.renderSanctum();
    }
    this.persist();
  }

  private syncViewShell(): void {
    const inSanctum = this.activeView === 'sanctum' && this.founded !== null;
    el<HTMLElement>('map-workspace').classList.toggle('hidden', inSanctum);
    el<HTMLElement>('sanctum-view').classList.toggle('hidden', !inSanctum);
    el<HTMLButtonElement>('btn-view-map').classList.toggle('active', !inSanctum);
    const sanctumBtn = el<HTMLButtonElement>('btn-view-sanctum');
    sanctumBtn.classList.toggle('active', inSanctum);
    sanctumBtn.disabled = this.founded === null;
  }

  private syncHeader(): void {
    const w = this.world;
    el<HTMLElement>('world-name').textContent = w.worldName;
    el<HTMLElement>('world-meta').textContent = `${w.starClass} · ${w.worldType} · ${w.meanTempC}°C`;
    el<HTMLElement>('btn-premise-info').textContent = w.premise.name;

    el<HTMLElement>('premise-modal-body').innerHTML = `
      <p class="premise-desc">${esc(w.premise.blightDesc || 'Surface faith concentrates power around Focus Spires while draining toxic Exhaust into the subterranean realms.')}</p>
      <div class="premise-grid">
        <div><span class="kv-label">Focus Spires</span><strong>${esc(w.premise.focus)}</strong></div>
        <div><span class="kv-label">Exhaust Dumped</span><strong>${esc(w.premise.exhaust)}</strong></div>
        <div><span class="kv-label">Deep Peoples</span><strong>${esc(w.premise.enemy)}</strong></div>
        <div><span class="kv-label">Dead Zones</span><strong>${esc(w.premise.deadZone)}</strong></div>
        <div><span class="kv-label">Magic / Tithe</span><strong>${esc(w.premise.magic)} / ${esc(w.premise.tithe)}</strong></div>
        <div><span class="kv-label">World Sapients</span><strong>${w.sapients.map((s) => esc(s.name)).join(', ')}</strong></div>
      </div>
    `;
  }

  private syncOverlayButtons(): void {
    document.querySelectorAll<HTMLButtonElement>('button[data-overlay]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.overlay === this.overlayMode);
    });
  }

  private syncLegend(): void {
    const legend = el<HTMLElement>('map-legend');
    const p = this.world.premise;
    switch (this.overlayMode) {
      case 'threat':
        legend.innerHTML = `
          <span><i style="background:#58b384"></i>Tier I (Lv.1–10)</span>
          <span><i style="background:#b4bd62"></i>Tier II</span>
          <span><i style="background:#d9a441"></i>Tier III</span>
          <span><i style="background:#d9723c"></i>Tier IV</span>
          <span><i style="background:#d44c44"></i>Tier V (Lv.41–50)</span>
        `;
        break;
      case 'premise':
        legend.innerHTML = `
          <span><i style="background:#daae48"></i>${esc(p.focus)} (High Faith)</span>
          <span><i style="background:#2c2826"></i>${esc(p.deadZone)} (High ${esc(p.exhaust)})</span>
        `;
        break;
      case 'contracts':
        legend.innerHTML = `
          <span><i style="background:#2eb098"></i>Contractable Species Enclave</span>
          <span><i style="background:#36322e"></i>Non-Enclave Territory</span>
        `;
        break;
      case 'strata':
        legend.innerHTML = `
          <span><i style="background:#a8482a"></i>Caldera</span>
          <span><i style="background:#38806a"></i>Mycelial</span>
          <span><i style="background:#2c6c86"></i>Brine</span>
          <span><i style="background:#c49852"></i>Mirage</span>
          <span><i style="background:#c0bca6"></i>Salt-Glass</span>
          <span>(Bright = Sovereign Match)</span>
        `;
        break;
      default:
        legend.innerHTML = `
          <span><i class="glyph-crown"></i>Royal Seat</span>
          <span><i class="glyph-spire"></i>${esc(p.focusOne)}</span>
          <span><i class="glyph-scroll"></i>Species Pact</span>
          <span><i class="glyph-route"></i>Caravan Route</span>
        `;
        break;
    }
  }

  private renderHoverReadout(rid: number | null): void {
    const out = el<HTMLElement>('hover-readout');
    if (rid === null || !this.world.regions[rid]) {
      out.textContent = 'Hover a province or drag to pan · Wheel to zoom';
      return;
    }
    const r = this.world.regions[rid];
    const tags: string[] = [`Tier ${r.difficultyTier}`, `Lv.${r.heroLevel}`, STRATUM_BY_ID[r.stratum].shortLabel];
    if (r.royalSeat) tags.push(`${r.royalSeat.title} Seat`);
    if (r.isFocusTower) tags.push(this.world.premise.focusOne);
    if (r.contract) tags.push('Contract');
    out.textContent = `${r.name} · ${tags.join(' · ')}`;
  }

  private renderRegionList(): void {
    const list = el<HTMLElement>('region-list');
    const sov = getSovereignById(this.sovereignId);
    const matches = this.world.regions.filter((r) => {
      switch (this.filterKey) {
        case 'frontier': return r.difficultyTier === 'I';
        case 'royal': return r.royalSeat !== null;
        case 'contract': return r.contract !== null;
        case 'match': return sov.favoredStrata.includes(r.stratum);
        default: return true;
      }
    });
    matches.sort((a, b) => a.heroLevel - b.heroLevel);

    el<HTMLElement>('region-list-count').textContent = `${matches.length} / ${this.world.regions.length}`;
    list.innerHTML = matches
      .map((r) => {
        const active = r.id === this.selectedRegionId ? 'active' : '';
        const founded = this.founded?.regionId === r.id ? 'founded' : '';
        const flags = [
          r.royalSeat ? 'R' : '',
          r.isFocusTower ? 'F' : '',
          r.contract ? 'C' : '',
        ].filter(Boolean).join('');
        return `<button type="button" class="region-row ${active} ${founded}" data-rid="${r.id}">
          <span class="tier-pill tier-${r.difficultyTier}">Lv.${r.heroLevel}</span>
          <span class="rr-name">${esc(r.name)}</span>
          <span class="rr-meta">${esc(STRATUM_BY_ID[r.stratum].shortLabel)}${flags ? ` · ${flags}` : ''}</span>
        </button>`;
      })
      .join('');

    list.querySelectorAll<HTMLButtonElement>('button[data-rid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = Number(btn.dataset.rid);
        this.selectRegion(rid, false);
        this.map.focusRegion(rid);
      });
    });
  }

  private renderDossier(): void {
    const dossier = el<HTMLElement>('dossier-content');
    const foundBtn = el<HTMLButtonElement>('btn-found-dungeon');
    if (this.selectedRegionId === null || !this.world.regions[this.selectedRegionId]) {
      dossier.innerHTML = '<p class="muted">Select any region on the map to inspect its subterranean layer, threats, and Act I royal target.</p>';
      foundBtn.disabled = true;
      return;
    }

    const r = this.world.regions[this.selectedRegionId];
    const sov = getSovereignById(this.sovereignId);
    const stratum = STRATUM_BY_ID[r.stratum];
    const stratumMatch = sov.favoredStrata.includes(r.stratum);
    const factionDef = FACTION_BY_ID[r.factionId];
    const nearestRoyalReg = this.world.regions[r.nearestRoyalRegionId] ?? null;
    const targetRoyal = r.royalSeat ?? nearestRoyalReg?.royalSeat ?? null;
    const isFoundedHere = this.founded?.regionId === r.id;

    const ownerBadge =
      r.ownership === 'native_enclave'
        ? 'Native Species Enclave'
        : r.ownership === 'harvester_order'
          ? 'Harvester Order'
          : r.ownership === 'dead_zone_frontier'
            ? `${this.world.premise.deadZone} Frontier`
            : 'Surface Kingdom';

    const royalBlock = targetRoyal
      ? `<div class="dossier-card royal-card">
          <div class="card-kicker">${r.royalSeat ? 'Act I Capturable Royal Seat (Local)' : `Nearest Royal Hostage Target · ${r.nearestRoyalHops} hop${r.nearestRoyalHops === 1 ? '' : 's'} (${esc(nearestRoyalReg?.name ?? '')})`}</div>
          <div class="card-title">${esc(targetRoyal.title)} ${esc(targetRoyal.fullName)}</div>
          <div class="trait-row">${targetRoyal.traits.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
          <p class="card-note">${esc(targetRoyal.parentResponse)}</p>
          <div class="mini-stats">
            <span>Ransom ~<strong>${targetRoyal.ransomPerWeek}g</strong>/wk</span>
            <span>Rescue <strong>${Math.round(targetRoyal.rescueUrgency * 100)}%</strong></span>
            <span>Sibling Bribe <strong>${Math.round(targetRoyal.siblingBribeChance * 100)}%</strong></span>
          </div>
        </div>`
      : '';

    const contractBlock = r.contract
      ? `<div class="dossier-card contract-card">
          <div class="card-kicker">World-Species Contract Available</div>
          <div class="card-title">${esc(r.contract.speciesName)} — ${esc(r.contract.cladeName)}</div>
          <p class="card-note">${esc(r.contract.anatomySummary)}</p>
          <div class="mini-stats">
            <span>Tribute <strong>${r.contract.tributeCost.gold}g</strong> + <strong>${r.contract.tributeCost.exhaust}</strong> ${esc(this.world.premise.exhaust)}</span>
            <span>Units ${r.contract.unlockedUnitIds.join(' ')}</span>
          </div>
        </div>`
      : '';

    dossier.innerHTML = `
      <div class="dossier-head">
        <div>
          <div class="dossier-kicker">${esc(r.continentName)} · ${esc(ownerBadge)}</div>
          <h2 class="dossier-title">${esc(r.name)}</h2>
          <div class="dossier-sub">${esc(r.polityTitle)}</div>
        </div>
        <div class="tier-box tier-${r.difficultyTier}">
          <span class="tier-roman">Tier ${r.difficultyTier}</span>
          <span class="tier-lv">Lv.${r.heroLevel}</span>
        </div>
      </div>

      <div class="stat-strip">
        <div><span class="kv-label">First Raid</span><strong>~${r.raidDelayWeeks} wks</strong></div>
        <div><span class="kv-label">${esc(this.world.premise.exhaust)}</span><strong>${r.exhaustYield}/100</strong></div>
        <div><span class="kv-label">Caravans</span><strong>${r.routeRichness}g</strong></div>
      </div>

      <div class="dossier-card ${stratumMatch ? 'match-card' : ''}">
        <div class="card-kicker">Subterranean Stratum ${stratumMatch ? '· Sovereign Match (+25%)' : ''}</div>
        <div class="card-title">${esc(stratum.name)} <span class="muted">(${esc(r.dominantBiomeLabel)})</span></div>
        <p class="card-note">${esc(stratum.desc)}</p>
        <div class="mini-stats">
          <span>Rock: <strong>${esc(r.rockType)}</strong></span>
          <span>Bonus: <strong>${esc(stratum.oreBonus)}</strong></span>
          <span>Deposits: <strong>${r.resources.length ? esc(r.resources.join(', ')) : 'lean stone'}</strong></span>
        </div>
      </div>

      <div class="dossier-card">
        <div class="card-kicker">${r.isFocusTower ? `${esc(this.world.premise.focusOne)} Bastion · Faith ${Math.round(r.faithProximity * 100)}%` : `Faith Proximity ${Math.round(r.faithProximity * 100)}%${r.isDeadZone ? ` · ${esc(this.world.premise.deadZone)}` : ''}`}</div>
        <div class="meter"><i style="width:${Math.round(r.faithProximity * 100)}%"></i></div>
        <div class="card-title" style="margin-top:8px;">${esc(r.factionName)}</div>
        <p class="card-note">${esc(factionDef ? `${factionDef.culturalRoot}. Threat: ${factionDef.threat}` : r.ownership === 'native_enclave' ? 'Non-human enclave open to sanctuary pacts and mercenary recruitment.' : 'Sparse frontier outposts and unguarded ruins ideal for early growth.')}</p>
      </div>

      ${royalBlock}
      ${contractBlock}
    `;

    foundBtn.disabled = false;
    foundBtn.textContent = isFoundedHere
      ? `Enter Sanctum — ${r.name}`
      : `Excavate Abyssal Core in ${r.name}`;
  }

  private renderSanctum(): void {
    if (!this.founded) {
      return;
    }
    const f = this.founded;
    const sov = getSovereignById(f.sovereignId);
    const stratum = STRATUM_BY_ID[f.stratum];

    el<HTMLElement>('sanctum-ledger-sov').textContent = `${sov.name} (${sov.codexId})`;
    el<HTMLElement>('sanctum-ledger-loc').textContent = `${f.regionName} · ${stratum.name}`;
    el<HTMLElement>('sanctum-ledger-date').textContent = `Week ${f.week} · Year ${f.year}`;
    el<HTMLElement>('sanctum-ledger-gold').textContent = String(f.gold);
    el<HTMLElement>('sanctum-ledger-mana').textContent = String(f.mana);
    el<HTMLElement>('sanctum-ledger-exhaust-label').textContent = this.world.premise.exhaust;
    el<HTMLElement>('sanctum-ledger-exhaust').textContent = String(f.exhaust);
    el<HTMLElement>('sanctum-ledger-infamy').textContent = String(f.infamy);

    const grid = el<HTMLElement>('sanctum-rooms-grid');
    grid.style.setProperty('--stratum-rgb', `${stratum.color[0]}, ${stratum.color[1]}, ${stratum.color[2]}`);
    grid.innerHTML = f.starterRooms
      .map(
        (rm) => `<article class="sanctum-room ${rm.status}">
          <div class="room-slot">${esc(rm.slot)}</div>
          <div class="room-name">${esc(rm.name)}</div>
          <div class="room-status">${rm.status === 'built' ? 'Excavated' : 'Act I Plan'}</div>
          <p class="room-note">${esc(rm.note)}</p>
        </article>`
      )
      .join('');

    el<HTMLElement>('sanctum-retinue').innerHTML = sov.startUnits
      .map(
        (u) => `<div class="retinue-card">
          <span class="codex-tag">${esc(u.codexId)}</span>
          <strong>${esc(u.name)}</strong>
          <span class="muted">${esc(u.role)}</span>
        </div>`
      )
      .join('');

    const cleanExhaust = this.world.premise.exhaust.replace(/^the\s+/i, '');
    el<HTMLElement>('sanctum-directives').innerHTML = `
      <li><strong>1. Prepare the Depths:</strong> Excavate the <em>${esc(cleanExhaust)} Cistern</em> and <em>Royal Ransom Brig</em> before the first scout probe arrives.</li>
      <li><strong>2. Abduct the Heir (Act I Hook):</strong> Raid <strong>${esc(f.targetRoyalTitle)} ${esc(f.targetRoyalName)}</strong> (traits: ${f.targetRoyalTraits.map(esc).join(', ')}). <em>${esc(f.targetRoyalResponse)}</em></li>
      <li><strong>3. Survey Outer Leverage:</strong> Nearest orthodoxy target is <strong>${esc(f.nearestFocusRegionName)}</strong> (${esc(this.world.premise.focusOne)})${f.nearestContractRegionName ? `; send envoys to <strong>${esc(f.nearestContractRegionName)}</strong> for a <em>${esc(f.nearestContractSpecies ?? 'native')}</em> contract.` : '.'}</li>
    `;

    el<HTMLElement>('sanctum-sovereign-card').innerHTML = `
      <div class="card-kicker">${esc(sov.codexId)} · ${esc(sov.epithet)}</div>
      <div class="card-title">${esc(sov.name)} — ${esc(sov.title)}</div>
      <p class="card-note"><strong>${esc(sov.passiveLabel)}:</strong> ${esc(sov.passiveDesc)}</p>
      <div class="mini-stats">
        <span>Stratum: <strong>${esc(stratum.name)}</strong></span>
        <span>Synergy: <strong>${f.stratumMatch ? '+25% Active' : 'Neutral'}</strong></span>
        <span>Morph: <strong>${esc(stratum.morphTag)}</strong></span>
      </div>
    `;
  }

  private setStatus(text: string): void {
    el<HTMLElement>('status-badge').textContent = text;
  }

  private buildSaveObject(): CampaignSaveFile {
    return {
      format: 'abyssal-core-save',
      version: '0.2.0',
      savedAt: new Date().toISOString(),
      seed: this.world.seed,
      sovereignId: this.sovereignId,
      selectedRegionId: this.selectedRegionId,
      overlayMode: this.overlayMode,
      activeView: this.activeView,
      founded: this.founded,
    };
  }

  private persist(): void {
    writeSaveToStorage(this.buildSaveObject());
  }

  private exportSave(): void {
    const json = serializeSave(this.buildSaveObject());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abyssal-${this.world.seed.replace(/[^a-z0-9_-]/gi, '_')}.abys`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.setStatus('Exported .abys save');
  }

  private exposeTestHandle(): void {
    (window as unknown as Record<string, unknown>).__ABYSSAL_V02__ = {
      getWorldSummary: () => ({
        seed: this.world.seed,
        worldName: this.world.worldName,
        premiseKey: this.world.premise.key,
        premiseName: this.world.premise.name,
        summary: this.world.summary,
        lastRenderMs: this.lastRenderMs,
        foundedRegionId: this.founded?.regionId ?? null,
        activeView: this.activeView,
        overlayMode: this.overlayMode,
      }),
      getRegions: () =>
        this.world.regions.map((r) => ({
          id: r.id,
          name: r.name,
          heroLevel: r.heroLevel,
          difficultyTier: r.difficultyTier,
          stratum: r.stratum,
          ownership: r.ownership,
          isFocusTower: r.isFocusTower,
          isDeadZone: r.isDeadZone,
          hasRoyal: r.royalSeat !== null,
          royalName: r.royalSeat?.fullName ?? null,
          hasContract: r.contract !== null,
        })),
      selectRegion: (id: number) => {
        this.selectRegion(id, false);
        this.map.focusRegion(id);
      },
      getRegionScreenPos: (id: number) => this.map.getRegionScreenPos(id),
      getFounded: () => this.founded,
    };
  }
}
