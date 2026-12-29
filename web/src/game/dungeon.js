import {
    ECONOMY,
    HERO_DEFS,
    LAYOUT,
    MINION_DEFS,
    ROOM_DEFS,
    SMITE_DEF,
    getExcavateCost,
    getRoomLevelScale,
    getRoomUpgradeCost
} from './config.js';
import { addChronicle, createUnit } from './state.js';
import {
    applyImpulse,
    getFloorRect,
    getSegmentRect,
    spawnEffect,
    spawnFloatingText,
    stepPhysics
} from '../engine/physics.js';
import { stepCombat } from '../engine/combat.js';

export function getEconomyStats(state) {
    let goldRate = ECONOMY.CORE_GOLD_RATE;
    let manaRate = ECONOMY.CORE_MANA_RATE;
    let maxMana = ECONOMY.BASE_MAX_MANA;
    let legionCap = ECONOMY.BASE_LEGION_CAP;

    for (const floor of state.floors) {
        for (const room of floor.slots) {
            if (!room) continue;
            const def = ROOM_DEFS[room.type];
            const scale = getRoomLevelScale(room.level);
            if (def.goldRate) goldRate += def.goldRate * scale;
            if (def.manaRate) manaRate += def.manaRate * scale;
            if (def.maxManaBonus) maxMana += Math.round(def.maxManaBonus * scale);
            if (def.legionCapBonus) legionCap += def.legionCapBonus * room.level;
        }
    }

    return {
        goldRate,
        manaRate,
        maxMana,
        legionCount: state.minions.length,
        legionCap,
        excavateCost: getExcavateCost(state.floors.length)
    };
}

export function setTool(state, tool) {
    state.activeTool = tool;
}

export function selectFloor(state, floorIndex) {
    if (floorIndex >= 0 && floorIndex < state.floors.length) {
        state.selectedFloor = floorIndex;
    }
}

export function selectChamber(state, floorIndex, slotIndex) {
    const floor = state.floors[floorIndex];
    if (floor && floor.slots[slotIndex]) {
        state.selectedChamber = { floorIndex, slotIndex };
    }
}

export function clearChamberSelection(state) {
    state.selectedChamber = null;
}

export function buildRoom(state, floorIndex, slotIndex, roomType) {
    if (state.gameOver) return false;
    const def = ROOM_DEFS[roomType];
    const floor = state.floors[floorIndex];
    if (!def || !floor || slotIndex < 0 || slotIndex >= floor.slots.length) return false;
    if (floor.slots[slotIndex]) return false;
    if (state.gold < def.cost) {
        addChronicle(state, `Need ${def.cost} Gold to construct ${def.name}.`);
        return false;
    }

    state.gold -= def.cost;
    floor.slots[slotIndex] = {
        type: roomType,
        level: 1,
        timer: 0,
        anim: 0
    };
    state.selectedChamber = { floorIndex, slotIndex };
    addChronicle(state, `Built ${def.name} on Floor B${floorIndex + 1}.`);
    return true;
}

export function upgradeRoom(state, floorIndex, slotIndex) {
    if (state.gameOver) return false;
    const floor = state.floors[floorIndex];
    const room = floor ? floor.slots[slotIndex] : null;
    if (!room) return false;

    const cost = getRoomUpgradeCost(room);
    if (state.gold < cost) {
        addChronicle(state, `Need ${cost} Gold to upgrade ${ROOM_DEFS[room.type].name}.`);
        return false;
    }

    state.gold -= cost;
    room.level += 1;
    addChronicle(
        state,
        `Upgraded ${ROOM_DEFS[room.type].name} (B${floorIndex + 1}) to Lv ${room.level}.`
    );
    return true;
}

export function demolishRoom(state, floorIndex, slotIndex) {
    const floor = state.floors[floorIndex];
    const room = floor ? floor.slots[slotIndex] : null;
    if (!room) return false;

    const def = ROOM_DEFS[room.type];
    const refund = Math.floor(def.cost * 0.5);
    state.gold += refund;
    floor.slots[slotIndex] = null;
    if (
        state.selectedChamber &&
        state.selectedChamber.floorIndex === floorIndex &&
        state.selectedChamber.slotIndex === slotIndex
    ) {
        state.selectedChamber = null;
    }
    addChronicle(state, `Demolished ${def.name} (+${refund} Gold refunded).`);
    return true;
}

export function summonMinion(state, minionType, floorIndex = state.selectedFloor) {
    if (state.gameOver) return false;
    const def = MINION_DEFS[minionType];
    if (!def) return false;

    const targetFloor = Math.max(0, Math.min(state.floors.length - 1, floorIndex));
    const stats = getEconomyStats(state);
    if (stats.legionCount >= stats.legionCap) {
        addChronicle(state, 'Legion at capacity. Build a Monster Lair to expand.');
        return false;
    }
    if (state.mana < def.manaCost || state.gold < def.goldCost) {
        addChronicle(state, `Insufficient resources to summon ${def.name}.`);
        return false;
    }

    state.mana -= def.manaCost;
    state.gold -= def.goldCost;

    // Distribute summoned minions naturally across slots 2..4 of the target floor
    const floorRect = getFloorRect(targetFloor);
    const sameFloorCount = state.minions.filter((m) => m.floorIndex === targetFloor).length;
    const spawnOffset = (sameFloorCount % 5) * 32;
    const spawnX = floorRect.right - LAYOUT.SEGMENT_WIDTH - 48 - spawnOffset;

    const unit = createUnit('minion', def, targetFloor, spawnX);
    state.minions.push(unit);

    spawnEffect(state, {
        kind: 'ring',
        floorIndex: targetFloor,
        x: spawnX,
        y: floorRect.groundY - 16,
        radius: 26,
        color: 'hsl(174, 58%, 46%)',
        duration: 0.4
    });
    addChronicle(state, `Summoned ${def.name} on Floor B${targetFloor + 1}.`);
    return true;
}

export function excavateFloor(state) {
    if (state.gameOver) return false;
    if (state.floors.length >= LAYOUT.MAX_FLOORS) {
        addChronicle(state, 'Maximum dungeon depth (B5) reached.');
        return false;
    }

    const cost = getExcavateCost(state.floors.length);
    if (state.gold < cost) {
        addChronicle(state, `Need ${cost} Gold to excavate deeper.`);
        return false;
    }

    state.gold -= cost;
    const newIndex = state.floors.length;
    state.floors.push({
        index: newIndex,
        slots: new Array(LAYOUT.SLOTS_PER_FLOOR).fill(null)
    });
    state.selectedFloor = newIndex;
    addChronicle(state, `Excavated Floor B${newIndex + 1}. The Demon Core descends.`);
    return true;
}

export function castSmite(state, floorIndex, worldX) {
    if (state.gameOver) return false;
    if (floorIndex < 0 || floorIndex >= state.floors.length) return false;
    if (state.smiteCooldown > 0) {
        addChronicle(state, 'Dark Smite is recharging.');
        return false;
    }
    if (state.mana < SMITE_DEF.manaCost) {
        addChronicle(state, `Need ${SMITE_DEF.manaCost} Mana for Dark Smite.`);
        return false;
    }

    state.mana -= SMITE_DEF.manaCost;
    state.smiteCooldown = SMITE_DEF.cooldown;

    const floorRect = getFloorRect(floorIndex);
    const clampedX = Math.max(floorRect.left + 20, Math.min(floorRect.right - 20, worldX));

    spawnEffect(state, {
        kind: 'smite',
        floorIndex,
        x: clampedX,
        y: floorRect.groundY - 12,
        radius: SMITE_DEF.radius,
        duration: 0.45
    });

    let hits = 0;
    for (const hero of state.heroes) {
        if (hero.hp <= 0 || hero.floorIndex !== floorIndex) continue;
        const dx = hero.x - clampedX;
        if (Math.abs(dx) <= SMITE_DEF.radius) {
            const dir = dx === 0 ? -1 : Math.sign(dx);
            hero.hp -= SMITE_DEF.damage;
            hero.hitFlash = 0.25;
            applyImpulse(hero, dir * SMITE_DEF.impulse, -145);
            spawnFloatingText(
                state,
                floorIndex,
                hero.x,
                floorRect.groundY - 52 + hero.offsetY,
                `-${SMITE_DEF.damage}`,
                'hsl(8, 92%, 62%)'
            );
            hits += 1;
        }
    }

    addChronicle(
        state,
        hits > 0
            ? `Dark Smite scorched ${hits} hero${hits === 1 ? '' : 'es'} on B${floorIndex + 1}!`
            : `Dark Smite cracked the stone on Floor B${floorIndex + 1}.`
    );
    return true;
}

export function buildWaveQueue(waveNumber) {
    const queue = [];
    const scoutCount = 2 + Math.min(6, waveNumber);
    for (let i = 0; i < scoutCount; i += 1) queue.push('scout');

    if (waveNumber >= 2) {
        const crusaders = Math.min(4, Math.floor(waveNumber * 0.7));
        for (let i = 0; i < crusaders; i += 1) queue.push('crusader');
    }

    if (waveNumber >= 3) {
        const paladins = Math.min(3, Math.floor((waveNumber - 1) / 2));
        for (let i = 0; i < paladins; i += 1) queue.push('paladin');
    }
    return queue;
}

export function startNextWave(state) {
    if (state.gameOver || state.waveActive) return false;
    state.wave += 1;
    state.waveActive = true;
    state.waveSpawner.queue = buildWaveQueue(state.wave);
    state.waveSpawner.timer = 0.1;
    state.waveSpawner.interval = Math.max(0.45, 0.85 - state.wave * 0.04);
    addChronicle(state, `Hero expedition Wave ${state.wave} breaches Floor B1!`);
    return true;
}

export function stepDungeon(state, dt) {
    if (state.gameOver) return;

    state.time += dt;
    const econ = getEconomyStats(state);
    state.gold += econ.goldRate * dt;
    state.mana = Math.min(econ.maxMana, state.mana + econ.manaRate * dt);

    if (state.smiteCooldown > 0) {
        state.smiteCooldown = Math.max(0, state.smiteCooldown - dt);
    }

    // Spawn queued heroes at Floor B1 entry gate
    if (state.waveActive && state.waveSpawner.queue.length > 0) {
        state.waveSpawner.timer -= dt;
        if (state.waveSpawner.timer <= 0) {
            const heroKey = state.waveSpawner.queue.shift();
            const def = HERO_DEFS[heroKey];
            const entry = getSegmentRect(0, 0);
            const hero = createUnit('hero', def, 0, entry.centerX - 18);
            // Gentle wave scaling after wave 1
            const hpScale = 1 + (state.wave - 1) * 0.12;
            hero.hp = Math.round(hero.hp * hpScale);
            hero.maxHp = hero.hp;
            state.heroes.push(hero);
            state.waveSpawner.timer = state.waveSpawner.interval;
        }
    }

    stepPhysics(state, dt);
    stepCombat(state, dt);
}
