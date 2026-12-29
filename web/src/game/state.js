import { ECONOMY, LAYOUT, MINION_DEFS } from './config.js';
import { getSegmentRect } from '../engine/physics.js';

let nextEntityId = 1;

export function allocateEntityId() {
    const id = nextEntityId;
    nextEntityId += 1;
    return id;
}

export function addChronicle(state, message) {
    state.chronicle.unshift(message);
    if (state.chronicle.length > 6) {
        state.chronicle.length = 6;
    }
}

export function createUnit(faction, def, floorIndex, x) {
    return {
        id: allocateEntityId(),
        faction, // 'minion' | 'hero'
        type: def.id,
        name: def.name,
        floorIndex,
        x,
        stationX: x,
        offsetY: 0,
        vy: 0,
        moveVx: 0,
        impulseVx: 0,
        facing: faction === 'hero' ? 1 : -1,
        hp: def.hp,
        maxHp: def.hp,
        damage: def.damage,
        armor: def.armor || 0,
        range: def.range,
        cooldown: def.cooldown,
        attackTimer: 0,
        attackAnim: 0,
        speed: def.speed,
        mass: def.mass,
        radius: def.radius,
        knockback: def.knockback,
        goldBounty: def.goldBounty || 0,
        infamy: def.infamy || 0,
        slowTimer: 0,
        frostTickTimer: 0,
        hitFlash: 0,
        color: def.color
    };
}

export function createInitialState() {
    nextEntityId = 1;
    const state = {
        time: 0,
        gold: ECONOMY.START_GOLD,
        mana: ECONOMY.START_MANA,
        infamy: 0,
        wave: 0,
        waveActive: false,
        waveSpawner: {
            queue: [],
            timer: 0,
            interval: 0.85
        },
        coreHp: ECONOMY.CORE_MAX_HP,
        coreMaxHp: ECONOMY.CORE_MAX_HP,
        coreHitFlash: 0,
        smiteCooldown: 0,
        activeTool: 'mana_sanctum',
        selectedFloor: 0,
        selectedChamber: null, // { floorIndex, slotIndex } | null
        gameOver: false,
        floors: [
            {
                index: 0,
                slots: new Array(LAYOUT.SLOTS_PER_FLOOR).fill(null)
            }
        ],
        minions: [],
        heroes: [],
        effects: [],
        chronicle: []
    };

    // Place one starter Bone Guard holding the corridor on Floor B1
    const guardSegment = getSegmentRect(0, 4);
    const starterGuard = createUnit('minion', MINION_DEFS.bone_guard, 0, guardSegment.centerX);
    state.minions.push(starterGuard);

    addChronicle(state, 'Bone Guard takes post outside the Demon Core.');
    addChronicle(state, 'Build chambers or traps in Floor B1, then send Wave 1.');
    return state;
}
