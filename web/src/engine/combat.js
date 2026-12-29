import {
    ECONOMY,
    LAYOUT,
    PHYSICS,
    ROOM_DEFS,
    getRoomLevelScale
} from '../game/config.js';
import { addChronicle } from '../game/state.js';
import {
    applyImpulse,
    getBuildSlotRect,
    getSegmentRect,
    spawnEffect,
    spawnFloatingText
} from './physics.js';

function findClosestTarget(unit, candidates) {
    let best = null;
    let bestDist = Infinity;
    for (const candidate of candidates) {
        if (candidate.hp <= 0 || candidate.floorIndex !== unit.floorIndex) continue;
        const dist = Math.abs(candidate.x - unit.x);
        if (dist < bestDist) {
            bestDist = dist;
            best = candidate;
        }
    }
    return { target: best, distance: bestDist };
}

export function stepCombat(state, dt) {
    if (state.gameOver) return;

    // 1. Update floor chambers and traps
    for (let floorIndex = 0; floorIndex < state.floors.length; floorIndex += 1) {
        const floor = state.floors[floorIndex];
        let floorRegen = 0;

        for (let slotIndex = 0; slotIndex < floor.slots.length; slotIndex += 1) {
            const room = floor.slots[slotIndex];
            if (!room) continue;
            const def = ROOM_DEFS[room.type];
            const scale = getRoomLevelScale(room.level);

            if (room.type === 'monster_lair') {
                floorRegen += def.regenRate * scale;
            } else if (room.type === 'spike_trap') {
                room.timer = Math.max(0, (room.timer || 0) - dt);
                room.anim = Math.max(0, (room.anim || 0) - dt * 2.5);

                if (room.timer <= 0) {
                    const rect = getBuildSlotRect(floorIndex, slotIndex);
                    const targets = state.heroes.filter(
                        (h) =>
                            h.hp > 0 &&
                            h.floorIndex === floorIndex &&
                            h.x >= rect.left + 8 &&
                            h.x <= rect.right - 8
                    );
                    if (targets.length > 0) {
                        const dmg = Math.round(def.damage * scale);
                        for (const hero of targets) {
                            hero.hp -= dmg;
                            hero.hitFlash = 0.2;
                            applyImpulse(hero, def.impulseX * scale, def.impulseY);
                            spawnFloatingText(
                                state,
                                floorIndex,
                                hero.x,
                                rect.groundY - 46 + hero.offsetY,
                                `-${dmg}`,
                                'hsl(8, 86%, 62%)'
                            );
                        }
                        room.timer = Math.max(0.95, def.cooldown / (1 + (room.level - 1) * 0.14));
                        room.anim = 1;
                        spawnEffect(state, {
                            kind: 'spikes',
                            floorIndex,
                            x: rect.centerX,
                            y: rect.groundY,
                            width: rect.width - 26,
                            duration: 0.42
                        });
                    }
                }
            } else if (room.type === 'frost_trap') {
                const rect = getBuildSlotRect(floorIndex, slotIndex);
                const dps = def.dps * scale;
                for (const hero of state.heroes) {
                    if (
                        hero.hp > 0 &&
                        hero.floorIndex === floorIndex &&
                        hero.x >= rect.left + 6 &&
                        hero.x <= rect.right - 6
                    ) {
                        hero.slowTimer = def.slowDuration;
                        hero.hp -= dps * dt;
                        hero.frostTickTimer += dt;
                        if (hero.frostTickTimer >= 0.5) {
                            hero.frostTickTimer = 0;
                            spawnFloatingText(
                                state,
                                floorIndex,
                                hero.x,
                                rect.groundY - 44 + hero.offsetY,
                                `-${Math.round(dps * 0.5)}`,
                                'hsl(196, 76%, 68%)'
                            );
                        }
                    }
                }
            }
        }

        if (floorRegen > 0) {
            for (const minion of state.minions) {
                if (minion.hp > 0 && minion.floorIndex === floorIndex && minion.hp < minion.maxHp) {
                    minion.hp = Math.min(minion.maxHp, minion.hp + floorRegen * dt);
                }
            }
        }
    }

    // 2. Tick timers on units
    const allUnits = [...state.minions, ...state.heroes];
    for (const unit of allUnits) {
        if (unit.slowTimer > 0) unit.slowTimer = Math.max(0, unit.slowTimer - dt);
        if (unit.attackTimer > 0) unit.attackTimer = Math.max(0, unit.attackTimer - dt);
    }

    // 3. Hero AI: fight blocking minions, push rightward, descend stairs, or strike Demon Core
    const deepestIndex = state.floors.length - 1;
    for (const hero of state.heroes) {
        if (hero.hp <= 0) continue;

        const chilled = hero.slowTimer > 0;
        const speedMult = chilled ? ROOM_DEFS.frost_trap.slowMoveFactor : 1;
        const cdMult = chilled ? ROOM_DEFS.frost_trap.slowAttackFactor : 1;

        const { target, distance } = findClosestTarget(hero, state.minions);
        if (target && distance <= hero.range + hero.radius + target.radius) {
            hero.moveVx = 0;
            hero.facing = target.x >= hero.x ? 1 : -1;
            if (hero.attackTimer <= 0) {
                target.hp -= hero.damage;
                target.hitFlash = 0.16;
                hero.attackTimer = hero.cooldown * cdMult;
                hero.attackAnim = 0.18;
                applyImpulse(target, hero.facing * hero.knockback, -35);
                spawnFloatingText(
                    state,
                    hero.floorIndex,
                    target.x,
                    getSegmentRect(hero.floorIndex, 0).groundY - 40 + target.offsetY,
                    `-${hero.damage}`,
                    'hsl(34, 30%, 88%)'
                );
            }
            continue;
        }

        // Engage nearby minions pulling aggro within 150px
        if (target && distance <= 150) {
            const dir = target.x >= hero.x ? 1 : -1;
            hero.facing = dir;
            hero.moveVx = dir * hero.speed * speedMult;
            continue;
        }

        // Check Demon Core assault on deepest floor
        if (hero.floorIndex === deepestIndex) {
            const coreSeg = getSegmentRect(deepestIndex, LAYOUT.SEGMENTS_PER_FLOOR - 1);
            if (hero.x >= coreSeg.centerX - PHYSICS.CORE_ATTACK_OFFSET) {
                hero.moveVx = 0;
                hero.facing = 1;
                if (hero.attackTimer <= 0) {
                    state.coreHp = Math.max(0, state.coreHp - hero.damage);
                    state.coreHitFlash = 0.25;
                    hero.attackTimer = hero.cooldown * cdMult;
                    hero.attackAnim = 0.2;
                    spawnFloatingText(
                        state,
                        deepestIndex,
                        coreSeg.centerX,
                        coreSeg.groundY - 76,
                        `-${hero.damage}`,
                        'hsl(8, 90%, 60%)'
                    );
                }
                continue;
            }
        }

        // Otherwise march rightward toward stairs or Core
        hero.facing = 1;
        hero.moveVx = hero.speed * speedMult;
    }

    // 4. Minion AI: intercept heroes on their floor, otherwise guard station
    for (const minion of state.minions) {
        if (minion.hp <= 0) continue;

        const { target, distance } = findClosestTarget(minion, state.heroes);
        if (target) {
            const dir = target.x >= minion.x ? 1 : -1;
            minion.facing = dir;
            if (distance <= minion.range + minion.radius + target.radius) {
                minion.moveVx = 0;
                if (minion.attackTimer <= 0) {
                    const dmg = Math.max(1, minion.damage - target.armor);
                    target.hp -= dmg;
                    target.hitFlash = 0.16;
                    minion.attackTimer = minion.cooldown;
                    minion.attackAnim = 0.18;
                    applyImpulse(target, dir * minion.knockback, -45);
                    spawnFloatingText(
                        state,
                        minion.floorIndex,
                        target.x,
                        getSegmentRect(minion.floorIndex, 0).groundY - 40 + target.offsetY,
                        `-${dmg}`,
                        'hsl(39, 90%, 64%)'
                    );
                }
            } else {
                minion.moveVx = dir * minion.speed;
            }
        } else {
            const dx = minion.stationX - minion.x;
            if (Math.abs(dx) > 6) {
                minion.facing = Math.sign(dx);
                minion.moveVx = Math.sign(dx) * minion.speed * 0.65;
            } else {
                minion.facing = -1;
                minion.moveVx = 0;
            }
        }
    }

    // 5. Remove slain units and award bounties
    for (let i = state.minions.length - 1; i >= 0; i -= 1) {
        const m = state.minions[i];
        if (m.hp <= 0) {
            const floorRect = getSegmentRect(m.floorIndex, 0);
            spawnEffect(state, {
                kind: 'ring',
                floorIndex: m.floorIndex,
                x: m.x,
                y: floorRect.groundY - 14,
                radius: 22,
                color: 'hsl(8, 70%, 48%)',
                duration: 0.35
            });
            state.minions.splice(i, 1);
        }
    }

    for (let i = state.heroes.length - 1; i >= 0; i -= 1) {
        const h = state.heroes[i];
        if (h.hp <= 0) {
            state.gold += h.goldBounty;
            state.mana += ECONOMY.HERO_KILL_MANA;
            state.infamy += h.infamy;
            const floorRect = getSegmentRect(h.floorIndex, 0);
            spawnFloatingText(
                state,
                h.floorIndex,
                h.x,
                floorRect.groundY - 56,
                `+${h.goldBounty}g`,
                'hsl(39, 86%, 60%)'
            );
            spawnEffect(state, {
                kind: 'ring',
                floorIndex: h.floorIndex,
                x: h.x,
                y: floorRect.groundY - 14,
                radius: 24,
                color: 'hsl(39, 84%, 56%)',
                duration: 0.35
            });
            state.heroes.splice(i, 1);
        }
    }

    // 6. Check wave victory
    if (
        state.waveActive &&
        state.waveSpawner.queue.length === 0 &&
        state.heroes.length === 0
    ) {
        state.waveActive = false;
        const clearBonus = 25 + state.wave * 15;
        state.gold += clearBonus;
        state.infamy += 3;
        addChronicle(
            state,
            `Wave ${state.wave} shattered! Plundered +${clearBonus} Gold.`
        );
    }

    // 7. Check Demon Core collapse
    if (state.coreHp <= 0) {
        state.coreHp = 0;
        state.gameOver = true;
        addChronicle(state, 'The Demon Core has shattered. Your reign ends.');
    }
}
