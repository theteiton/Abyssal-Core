import {
    LAYOUT,
    MINION_DEFS,
    ROOM_DEFS,
    ROOM_ORDER,
    SMITE_DEF,
    getRoomLevelScale,
    getRoomUpgradeCost
} from '../game/config.js';
import { getEconomyStats } from '../game/dungeon.js';

function getToolLabel(tool) {
    if (tool === 'select') return 'Inspect / Upgrade';
    if (tool === 'smite') return `Dark Smite (${SMITE_DEF.manaCost}m)`;
    if (ROOM_DEFS[tool]) return `${ROOM_DEFS[tool].name} (${ROOM_DEFS[tool].cost}g)`;
    return tool;
}

export function createHud({ getState, actions, loop, controls, onRestart }) {
    const els = {
        gold: document.getElementById('stat-gold'),
        goldRate: document.getElementById('stat-gold-rate'),
        mana: document.getElementById('stat-mana'),
        manaRate: document.getElementById('stat-mana-rate'),
        legion: document.getElementById('stat-legion'),
        infamy: document.getElementById('stat-infamy'),
        wave: document.getElementById('stat-wave'),
        coreHp: document.getElementById('stat-core-hp'),
        speedPause: document.getElementById('btn-speed-pause'),
        speed1x: document.getElementById('btn-speed-1x'),
        speed2x: document.getElementById('btn-speed-2x'),
        sendWave: document.getElementById('btn-send-wave'),
        floorTabs: document.getElementById('floor-tabs'),
        resetCam: document.getElementById('btn-reset-camera'),
        toolBanner: document.getElementById('active-tool-banner'),
        inspector: document.getElementById('chamber-inspector'),
        inspName: document.getElementById('inspector-name'),
        inspLevel: document.getElementById('inspector-level'),
        inspDesc: document.getElementById('inspector-desc'),
        inspStats: document.getElementById('inspector-stats'),
        btnUpgrade: document.getElementById('btn-upgrade-room'),
        btnDemolish: document.getElementById('btn-demolish-room'),
        btnCloseInsp: document.getElementById('btn-close-inspector'),
        smiteBtn: document.getElementById('btn-tool-smite'),
        smiteMeta: document.getElementById('smite-meta'),
        excavateBtn: document.getElementById('btn-excavate-floor'),
        excavateMeta: document.getElementById('excavate-meta'),
        chronicle: document.getElementById('chronicle-log'),
        modalGameOver: document.getElementById('modal-gameover'),
        gameOverSummary: document.getElementById('gameover-summary'),
        btnRestart: document.getElementById('btn-restart-game')
    };

    const toolButtons = Array.from(document.querySelectorAll('[data-tool]'));
    const summonButtons = {
        imp: document.getElementById('btn-summon-imp'),
        bone_guard: document.getElementById('btn-summon-bone_guard'),
        abyssal_knight: document.getElementById('btn-summon-abyssal_knight')
    };

    let lastFloorCount = -1;
    let lastChronicleKey = '';

    function bindEvents() {
        els.speedPause.addEventListener('click', () => {
            loop.setSpeed(0);
            sync();
        });
        els.speed1x.addEventListener('click', () => {
            loop.setSpeed(1);
            sync();
        });
        els.speed2x.addEventListener('click', () => {
            loop.setSpeed(2);
            sync();
        });
        els.sendWave.addEventListener('click', () => {
            actions.startNextWave();
            sync();
        });
        els.resetCam.addEventListener('click', () => {
            controls.fitFloors();
        });

        for (const btn of toolButtons) {
            btn.addEventListener('click', () => {
                actions.setTool(btn.dataset.tool);
                sync();
            });
        }

        for (const [key, btn] of Object.entries(summonButtons)) {
            btn.addEventListener('click', () => {
                actions.summonMinion(key);
                sync();
            });
        }

        els.excavateBtn.addEventListener('click', () => {
            const grew = actions.excavateFloor();
            if (grew) {
                controls.fitFloors();
            }
            sync();
        });

        els.btnUpgrade.addEventListener('click', () => {
            const sel = getState().selectedChamber;
            if (sel) {
                actions.upgradeRoom(sel.floorIndex, sel.slotIndex);
                sync();
            }
        });

        els.btnDemolish.addEventListener('click', () => {
            const sel = getState().selectedChamber;
            if (sel) {
                actions.demolishRoom(sel.floorIndex, sel.slotIndex);
                sync();
            }
        });

        els.btnCloseInsp.addEventListener('click', () => {
            actions.clearChamberSelection();
            sync();
        });

        els.btnRestart.addEventListener('click', () => {
            onRestart();
            sync();
        });
    }

    function syncFloorTabs(state) {
        if (state.floors.length !== lastFloorCount) {
            els.floorTabs.innerHTML = '';
            for (let i = 0; i < state.floors.length; i += 1) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'floor-tab-btn';
                btn.id = `btn-floor-${i}`;
                btn.dataset.floor = String(i);
                btn.textContent = i === state.floors.length - 1 ? `Floor B${i + 1} (Core)` : `Floor B${i + 1}`;
                btn.addEventListener('click', () => {
                    actions.selectFloor(i);
                    sync();
                });
                els.floorTabs.appendChild(btn);
            }
            lastFloorCount = state.floors.length;
        }

        const tabs = els.floorTabs.querySelectorAll('.floor-tab-btn');
        tabs.forEach((btn, idx) => {
            btn.classList.toggle('active', idx === state.selectedFloor);
        });
    }

    function syncInspector(state) {
        const sel = state.selectedChamber;
        if (!sel || !state.floors[sel.floorIndex] || !state.floors[sel.floorIndex].slots[sel.slotIndex]) {
            els.inspector.classList.add('hidden');
            return;
        }

        const room = state.floors[sel.floorIndex].slots[sel.slotIndex];
        const def = ROOM_DEFS[room.type];
        const scale = getRoomLevelScale(room.level);
        const upgradeCost = getRoomUpgradeCost(room);
        const refund = Math.floor(def.cost * 0.5);

        els.inspector.classList.remove('hidden');
        els.inspName.textContent = def.name;
        els.inspLevel.textContent = `Floor B${sel.floorIndex + 1} · Bay ${sel.slotIndex + 1} · Lv ${room.level}`;
        els.inspDesc.textContent = def.description;

        const stats = [];
        if (def.manaRate) {
            stats.push(['Mana/s', `+${(def.manaRate * scale).toFixed(1)}`]);
            stats.push(['Max Mana', `+${Math.round(def.maxManaBonus * scale)}`]);
        } else if (def.goldRate) {
            stats.push(['Gold/s', `+${(def.goldRate * scale).toFixed(1)}`]);
            stats.push(['Role', 'Economy']);
        } else if (def.legionCapBonus) {
            stats.push(['Legion Cap', `+${def.legionCapBonus * room.level}`]);
            stats.push(['Heal Aura', `+${(def.regenRate * scale).toFixed(1)}/s`]);
        } else if (room.type === 'spike_trap') {
            stats.push(['Damage', `${Math.round(def.damage * scale)}`]);
            stats.push(['Cooldown', `${Math.max(0.95, def.cooldown / (1 + (room.level - 1) * 0.14)).toFixed(2)}s`]);
        } else if (room.type === 'frost_trap') {
            stats.push(['Frost DPS', `${(def.dps * scale).toFixed(1)}`]);
            stats.push(['Slow', `${Math.round((1 - def.slowMoveFactor) * 100)}%`]);
        }

        els.inspStats.innerHTML = stats
            .map(
                ([k, v]) =>
                    `<div class="insp-stat"><span class="insp-stat-k">${k}</span><span class="insp-stat-v">${v}</span></div>`
            )
            .join('');

        els.btnUpgrade.textContent = `Upgrade (${upgradeCost}g)`;
        els.btnUpgrade.disabled = state.gold < upgradeCost || state.gameOver;
        els.btnDemolish.textContent = `Demolish (+${refund}g)`;
    }

    function sync() {
        const state = getState();
        const econ = getEconomyStats(state);
        const speed = loop.getSpeed();

        // Top ledger readouts
        els.gold.textContent = Math.floor(state.gold);
        els.goldRate.textContent = `+${econ.goldRate.toFixed(1)}/s`;
        els.mana.textContent = `${Math.floor(state.mana)} / ${econ.maxMana}`;
        els.manaRate.textContent = `+${econ.manaRate.toFixed(1)}/s`;
        els.legion.textContent = `${econ.legionCount} / ${econ.legionCap}`;
        els.infamy.textContent = state.infamy;
        els.wave.textContent = state.waveActive ? `${state.wave} (Active)` : `${state.wave}`;
        els.coreHp.textContent = `${Math.ceil(state.coreHp)} / ${state.coreMaxHp}`;

        // Speed buttons
        els.speedPause.classList.toggle('active', speed === 0);
        els.speed1x.classList.toggle('active', speed === 1);
        els.speed2x.classList.toggle('active', speed === 2);

        // Wave trigger button
        if (state.waveActive) {
            const remaining = state.waveSpawner.queue.length + state.heroes.length;
            els.sendWave.textContent = `Wave ${state.wave} (${remaining} left)`;
            els.sendWave.disabled = true;
        } else {
            els.sendWave.textContent = `Send Wave ${state.wave + 1}`;
            els.sendWave.disabled = state.gameOver;
        }

        // Active tool buttons & banner
        els.toolBanner.textContent = `Tool: ${getToolLabel(state.activeTool)} · Target: B${state.selectedFloor + 1}`;
        for (const btn of toolButtons) {
            const tool = btn.dataset.tool;
            btn.classList.toggle('active', state.activeTool === tool);
            if (ROOM_ORDER.includes(tool)) {
                btn.disabled = state.gold < ROOM_DEFS[tool].cost || state.gameOver;
            }
        }

        // Summon buttons
        for (const [key, btn] of Object.entries(summonButtons)) {
            const def = MINION_DEFS[key];
            btn.disabled =
                state.gameOver ||
                econ.legionCount >= econ.legionCap ||
                state.mana < def.manaCost ||
                state.gold < def.goldCost;
        }

        // Dark Smite status
        if (state.smiteCooldown > 0) {
            els.smiteMeta.textContent = `[Q] ${SMITE_DEF.manaCost}m · ${state.smiteCooldown.toFixed(1)}s`;
        } else {
            els.smiteMeta.textContent = `[Q] ${SMITE_DEF.manaCost}m · Ready`;
        }

        // Excavate floor button
        if (state.floors.length >= LAYOUT.MAX_FLOORS) {
            els.excavateMeta.textContent = 'Max Depth (B5)';
            els.excavateBtn.disabled = true;
        } else {
            els.excavateMeta.textContent = `${econ.excavateCost}g · Dig B${state.floors.length + 1}`;
            els.excavateBtn.disabled = state.gold < econ.excavateCost || state.gameOver;
        }

        // Floor tabs, inspector, and chronicle
        syncFloorTabs(state);
        syncInspector(state);

        const chronicleKey = state.chronicle.join('|');
        if (chronicleKey !== lastChronicleKey) {
            els.chronicle.innerHTML = state.chronicle
                .slice(0, 4)
                .map((entry) => `<li>${entry}</li>`)
                .join('');
            lastChronicleKey = chronicleKey;
        }

        // Defeat modal
        if (state.gameOver) {
            els.modalGameOver.classList.remove('hidden');
            els.gameOverSummary.textContent = `Invaders reached your Core on Wave ${state.wave} with ${state.infamy} Infamy amassed.`;
        } else {
            els.modalGameOver.classList.add('hidden');
        }
    }

    bindEvents();

    return {
        sync,
        resetCache() {
            lastFloorCount = -1;
            lastChronicleKey = '';
        }
    };
}
