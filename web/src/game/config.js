/**
 * Single source of truth for Abyssal Core dimensions, economy, rooms,
 * traps, units, heroes, and Sovereign powers.
 */

export const LAYOUT = {
    SLOTS_PER_FLOOR: 4,
    SEGMENTS_PER_FLOOR: 6, // 0: entry/arrival, 1..4: build slots, 5: stairs/core
    SEGMENT_WIDTH: 152,
    FLOOR_HEIGHT: 128,
    FLOOR_GAP: 48,
    ORIGIN_X: 72,
    ORIGIN_Y: 84,
    MAX_FLOORS: 5,
    FLOOR_PADDING_X: 24
};

export const ECONOMY = {
    START_GOLD: 200,
    START_MANA: 120,
    BASE_MAX_MANA: 250,
    CORE_GOLD_RATE: 1.5,
    CORE_MANA_RATE: 3.5,
    BASE_LEGION_CAP: 5,
    CORE_MAX_HP: 250,
    EXCAVATE_BASE_COST: 160,
    EXCAVATE_COST_SCALE: 1.45,
    HERO_KILL_MANA: 5
};

export const PHYSICS = {
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.1,
    IMPULSE_DECAY: 6.5,
    GRAVITY: 480,
    STAIR_TRIGGER_OFFSET: 18,
    CORE_ATTACK_OFFSET: 36
};

export const ROOM_DEFS = {
    mana_sanctum: {
        id: 'mana_sanctum',
        name: 'Mana Sanctum',
        shortLabel: 'Sanctum',
        cost: 50,
        hotkey: '2',
        category: 'chamber',
        accent: 'hsl(174, 58%, 46%)',
        description: 'Channels subterranean ley-veins into usable Mana and expands reserves.',
        manaRate: 3.5,
        maxManaBonus: 60
    },
    gold_vault: {
        id: 'gold_vault',
        name: 'Gold Vault',
        shortLabel: 'Vault',
        cost: 60,
        hotkey: '3',
        category: 'chamber',
        accent: 'hsl(39, 84%, 56%)',
        description: 'Smelts dungeon ore and tributes into steady Gold income.',
        goldRate: 3.0
    },
    monster_lair: {
        id: 'monster_lair',
        name: 'Monster Lair',
        shortLabel: 'Lair',
        cost: 75,
        hotkey: '4',
        category: 'chamber',
        accent: 'hsl(28, 62%, 52%)',
        description: 'Expands Legion capacity and regenerates damaged minions on this floor.',
        legionCapBonus: 3,
        regenRate: 3.0
    },
    spike_trap: {
        id: 'spike_trap',
        name: 'Iron Spike Pit',
        shortLabel: 'Spikes',
        cost: 65,
        hotkey: '5',
        category: 'trap',
        accent: 'hsl(8, 76%, 52%)',
        description: 'Impales invading heroes with upward and backward knockback impulse.',
        cooldown: 2.2,
        damage: 22,
        impulseX: -210,
        impulseY: -115
    },
    frost_trap: {
        id: 'frost_trap',
        name: 'Frost Mire',
        shortLabel: 'Frost',
        cost: 70,
        hotkey: '6',
        category: 'trap',
        accent: 'hsl(196, 68%, 58%)',
        description: 'Chills overlapping heroes, slowing movement and attacks while dealing arcane damage.',
        slowDuration: 1.2,
        slowMoveFactor: 0.55,
        slowAttackFactor: 1.35,
        dps: 7.5
    }
};

export const ROOM_ORDER = [
    'mana_sanctum',
    'gold_vault',
    'monster_lair',
    'spike_trap',
    'frost_trap'
];

export const MINION_DEFS = {
    imp: {
        id: 'imp',
        name: 'Imp',
        manaCost: 25,
        goldCost: 0,
        hp: 55,
        damage: 9,
        range: 28,
        cooldown: 0.75,
        speed: 88,
        mass: 0.8,
        radius: 11,
        knockback: 55,
        color: 'hsl(12, 72%, 52%)'
    },
    bone_guard: {
        id: 'bone_guard',
        name: 'Bone Guard',
        manaCost: 40,
        goldCost: 20,
        hp: 135,
        damage: 14,
        range: 32,
        cooldown: 1.05,
        speed: 56,
        mass: 1.6,
        radius: 14,
        knockback: 95,
        color: 'hsl(34, 22%, 82%)'
    },
    abyssal_knight: {
        id: 'abyssal_knight',
        name: 'Executioner',
        manaCost: 75,
        goldCost: 45,
        hp: 220,
        damage: 26,
        range: 36,
        cooldown: 1.25,
        speed: 48,
        mass: 2.4,
        radius: 16,
        knockback: 210,
        color: 'hsl(4, 68%, 40%)'
    }
};

export const HERO_DEFS = {
    scout: {
        id: 'scout',
        name: 'Vanguard Scout',
        hp: 70,
        damage: 8,
        armor: 0,
        range: 28,
        cooldown: 0.85,
        speed: 78,
        mass: 0.9,
        radius: 12,
        knockback: 45,
        goldBounty: 18,
        infamy: 2,
        color: 'hsl(198, 45%, 56%)'
    },
    crusader: {
        id: 'crusader',
        name: 'Iron Crusader',
        hp: 155,
        damage: 15,
        armor: 2,
        range: 32,
        cooldown: 1.15,
        speed: 52,
        mass: 1.7,
        radius: 14,
        knockback: 85,
        goldBounty: 32,
        infamy: 4,
        color: 'hsl(210, 26%, 68%)'
    },
    paladin: {
        id: 'paladin',
        name: 'Sun Paladin',
        hp: 290,
        damage: 24,
        armor: 4,
        range: 36,
        cooldown: 1.3,
        speed: 44,
        mass: 2.5,
        radius: 17,
        knockback: 145,
        goldBounty: 65,
        infamy: 8,
        color: 'hsl(44, 78%, 62%)'
    }
};

export const SMITE_DEF = {
    manaCost: 35,
    cooldown: 2.5,
    radius: 96,
    damage: 38,
    impulse: 260
};

export function getRoomUpgradeCost(room) {
    const def = ROOM_DEFS[room.type];
    return Math.round(def.cost * Math.pow(1.6, room.level));
}

export function getRoomLevelScale(level) {
    return 1 + (level - 1) * 0.45;
}

export function getExcavateCost(floorCount) {
    return Math.round(
        ECONOMY.EXCAVATE_BASE_COST * Math.pow(ECONOMY.EXCAVATE_COST_SCALE, Math.max(0, floorCount - 1))
    );
}
