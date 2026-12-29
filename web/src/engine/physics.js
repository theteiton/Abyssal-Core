import { LAYOUT, PHYSICS } from '../game/config.js';

export function getFloorRect(floorIndex) {
    const width = LAYOUT.SEGMENTS_PER_FLOOR * LAYOUT.SEGMENT_WIDTH;
    const x = LAYOUT.ORIGIN_X;
    const y = LAYOUT.ORIGIN_Y + floorIndex * (LAYOUT.FLOOR_HEIGHT + LAYOUT.FLOOR_GAP);
    return {
        floorIndex,
        x,
        y,
        left: x,
        right: x + width,
        top: y,
        bottom: y + LAYOUT.FLOOR_HEIGHT,
        width,
        height: LAYOUT.FLOOR_HEIGHT,
        centerX: x + width * 0.5,
        groundY: y + LAYOUT.FLOOR_HEIGHT - 16
    };
}

export function getSegmentRect(floorIndex, segmentIndex) {
    const floor = getFloorRect(floorIndex);
    const x = floor.left + segmentIndex * LAYOUT.SEGMENT_WIDTH;
    return {
        floorIndex,
        segmentIndex,
        x,
        y: floor.y,
        left: x,
        right: x + LAYOUT.SEGMENT_WIDTH,
        top: floor.top,
        bottom: floor.bottom,
        width: LAYOUT.SEGMENT_WIDTH,
        height: floor.height,
        centerX: x + LAYOUT.SEGMENT_WIDTH * 0.5,
        groundY: floor.groundY
    };
}

export function getBuildSlotRect(floorIndex, slotIndex) {
    return getSegmentRect(floorIndex, slotIndex + 1);
}

export function getDungeonBounds(floorCount) {
    const first = getFloorRect(0);
    const last = getFloorRect(Math.max(0, floorCount - 1));
    return {
        left: first.left,
        right: first.right,
        top: first.top,
        bottom: last.bottom,
        width: first.width,
        height: last.bottom - first.top,
        centerX: first.centerX,
        centerY: (first.top + last.bottom) * 0.5
    };
}

export function pickFloorAndSlot(state, worldX, worldY) {
    for (let i = 0; i < state.floors.length; i += 1) {
        const floorRect = getFloorRect(i);
        if (
            worldX >= floorRect.left &&
            worldX <= floorRect.right &&
            worldY >= floorRect.top &&
            worldY <= floorRect.bottom
        ) {
            const segmentIndex = Math.floor((worldX - floorRect.left) / LAYOUT.SEGMENT_WIDTH);
            const slotIndex =
                segmentIndex >= 1 && segmentIndex <= LAYOUT.SLOTS_PER_FLOOR
                    ? segmentIndex - 1
                    : -1;
            return {
                floorIndex: i,
                segmentIndex,
                slotIndex
            };
        }
    }
    return { floorIndex: -1, segmentIndex: -1, slotIndex: -1 };
}

export function applyImpulse(entity, ix, iy = 0) {
    const invMass = 1 / Math.max(0.25, entity.mass);
    entity.impulseVx += ix * invMass;
    entity.vy += iy * invMass;
}

export function spawnEffect(state, effect) {
    state.effects.push({
        age: 0,
        duration: 0.65,
        ...effect
    });
}

export function spawnFloatingText(state, floorIndex, x, y, text, color) {
    spawnEffect(state, {
        kind: 'text',
        floorIndex,
        x,
        y,
        vy: -38,
        text,
        color,
        duration: 0.85
    });
}

export function stepPhysics(state, dt) {
    const allUnits = [...state.minions, ...state.heroes];
    const decay = Math.exp(-PHYSICS.IMPULSE_DECAY * dt);

    // 1. Integrate horizontal velocity, knockback impulses, and vertical launch arcs
    for (const unit of allUnits) {
        if (unit.hp <= 0) continue;

        unit.x += (unit.moveVx + unit.impulseVx) * dt;
        unit.impulseVx *= decay;
        if (Math.abs(unit.impulseVx) < 0.4) {
            unit.impulseVx = 0;
        }

        // Upward velocity is negative in canvas coordinates; offsetY <= 0 is ground.
        unit.vy += PHYSICS.GRAVITY * dt;
        unit.offsetY += unit.vy * dt;
        if (unit.offsetY > 0) {
            unit.offsetY = 0;
            unit.vy = 0;
        }

        if (unit.hitFlash > 0) unit.hitFlash = Math.max(0, unit.hitFlash - dt);
        if (unit.attackAnim > 0) unit.attackAnim = Math.max(0, unit.attackAnim - dt);
    }

    // 2. Mass-weighted horizontal separation per floor so frontlines physically hold corridors
    for (let floorIndex = 0; floorIndex < state.floors.length; floorIndex += 1) {
        const floorUnits = allUnits.filter(
            (u) => u.hp > 0 && u.floorIndex === floorIndex
        );

        for (let pass = 0; pass < 2; pass += 1) {
            for (let i = 0; i < floorUnits.length; i += 1) {
                for (let j = i + 1; j < floorUnits.length; j += 1) {
                    const a = floorUnits[i];
                    const b = floorUnits[j];
                    const hostile = a.faction !== b.faction;
                    const minDist = (a.radius + b.radius) * (hostile ? 0.96 : 0.72);
                    const dx = b.x - a.x;
                    const absDx = Math.abs(dx);

                    if (absDx < minDist) {
                        const overlap = minDist - absDx;
                        const dir = dx === 0 ? (a.id < b.id ? 1 : -1) : Math.sign(dx);
                        const invA = 1 / a.mass;
                        const invB = 1 / b.mass;
                        const totalInv = invA + invB;
                        const strength = hostile ? 0.88 : 0.35;

                        a.x -= dir * overlap * (invA / totalInv) * strength;
                        b.x += dir * overlap * (invB / totalInv) * strength;
                    }
                }
            }
        }

        // Clamp within stone floor boundaries
        const floorRect = getFloorRect(floorIndex);
        const minX = floorRect.left + LAYOUT.FLOOR_PADDING_X;
        const maxX = floorRect.right - LAYOUT.FLOOR_PADDING_X;
        for (const unit of floorUnits) {
            if (unit.x < minX) {
                unit.x = minX;
                if (unit.impulseVx < 0) unit.impulseVx *= -0.15;
            } else if (unit.x > maxX) {
                unit.x = maxX;
                if (unit.impulseVx > 0) unit.impulseVx *= -0.15;
            }
        }
    }

    // 3. Multi-floor stairwell routing for invading heroes
    const deepestIndex = state.floors.length - 1;
    for (const hero of state.heroes) {
        if (hero.hp <= 0 || hero.floorIndex >= deepestIndex) continue;

        const stairSeg = getSegmentRect(hero.floorIndex, LAYOUT.SEGMENTS_PER_FLOOR - 1);
        if (hero.x >= stairSeg.centerX - PHYSICS.STAIR_TRIGGER_OFFSET) {
            const blocked = state.minions.some(
                (m) =>
                    m.hp > 0 &&
                    m.floorIndex === hero.floorIndex &&
                    Math.abs(m.x - hero.x) <= hero.range + hero.radius + m.radius + 14
            );
            if (!blocked) {
                const nextFloor = hero.floorIndex + 1;
                const arrivalSeg = getSegmentRect(nextFloor, 0);
                hero.floorIndex = nextFloor;
                hero.x = arrivalSeg.centerX;
                hero.offsetY = 0;
                hero.vy = 0;
                hero.impulseVx = 0;
                hero.moveVx = 0;
                spawnEffect(state, {
                    kind: 'ring',
                    floorIndex: nextFloor,
                    x: arrivalSeg.centerX,
                    y: arrivalSeg.groundY - 20,
                    radius: 28,
                    color: 'hsl(39, 84%, 56%)',
                    duration: 0.35
                });
            }
        }
    }

    // 4. Advance VFX and floating numbers
    if (state.coreHitFlash > 0) {
        state.coreHitFlash = Math.max(0, state.coreHitFlash - dt);
    }
    for (let i = state.effects.length - 1; i >= 0; i -= 1) {
        const fx = state.effects[i];
        fx.age += dt;
        if (fx.vy) fx.y += fx.vy * dt;
        if (fx.age >= fx.duration) {
            state.effects.splice(i, 1);
        }
    }
}
