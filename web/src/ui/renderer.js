import { LAYOUT, ROOM_DEFS, SMITE_DEF } from '../game/config.js';
import { getBuildSlotRect, getFloorRect, getSegmentRect } from '../engine/physics.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

function drawTorch(ctx, x, y, time) {
    const flicker = 0.88 + Math.sin(time * 9 + x * 0.13) * 0.12;
    const glow = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, 42 * flicker);
    glow.addColorStop(0, 'hsla(30, 92%, 56%, 0.24)');
    glow.addColorStop(1, 'hsla(20, 90%, 40%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 6, 42 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Sconce bracket
    ctx.fillStyle = 'hsl(24, 12%, 28%)';
    ctx.fillRect(x - 3, y - 4, 6, 14);
    // Flame
    ctx.fillStyle = 'hsl(34, 96%, 60%)';
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 4.5 * flicker, 7.5 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'hsl(48, 98%, 82%)';
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 2.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawChamber(ctx, room, rect, time, selected) {
    const def = ROOM_DEFS[room.type];
    const pad = 6;
    const rx = rect.left + pad;
    const ry = rect.top + pad;
    const rw = rect.width - pad * 2;
    const rh = rect.height - 22;

    // Subtle interior tint
    ctx.fillStyle = 'hsla(22, 14%, 13%, 0.85)';
    drawRoundedRect(ctx, rx, ry, rw, rh, 5);
    ctx.fill();

    ctx.strokeStyle = selected ? 'hsl(39, 84%, 56%)' : 'hsl(24, 10%, 26%)';
    ctx.lineWidth = selected ? 2.2 : 1;
    ctx.stroke();

    // Custom architectural prop per chamber/trap type
    const cx = rect.centerX;
    const baseY = rect.groundY;

    if (room.type === 'mana_sanctum') {
        const pulse = 0.85 + Math.sin(time * 3 + cx) * 0.15;
        const grad = ctx.createRadialGradient(cx, baseY - 40, 4, cx, baseY - 40, 42 * pulse);
        grad.addColorStop(0, 'hsla(174, 65%, 52%, 0.35)');
        grad.addColorStop(1, 'hsla(174, 60%, 40%, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, baseY - 40, 42 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Verdigris crystal obelisk
        ctx.fillStyle = 'hsl(174, 52%, 44%)';
        ctx.beginPath();
        ctx.moveTo(cx, baseY - 68);
        ctx.lineTo(cx + 16, baseY - 34);
        ctx.lineTo(cx + 9, baseY - 2);
        ctx.lineTo(cx - 9, baseY - 2);
        ctx.lineTo(cx - 16, baseY - 34);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'hsl(174, 72%, 68%)';
        ctx.beginPath();
        ctx.moveTo(cx, baseY - 68);
        ctx.lineTo(cx + 4, baseY - 34);
        ctx.lineTo(cx - 6, baseY - 34);
        ctx.closePath();
        ctx.fill();
    } else if (room.type === 'gold_vault') {
        // Forged iron pedestal + gold ingots
        ctx.fillStyle = 'hsl(24, 12%, 22%)';
        ctx.fillRect(cx - 32, baseY - 22, 64, 22);
        ctx.fillStyle = 'hsl(39, 82%, 52%)';
        for (let row = 0; row < 2; row += 1) {
            const count = 3 - row;
            for (let i = 0; i < count; i += 1) {
                const bx = cx - count * 12 + i * 24 + 2;
                const by = baseY - 34 - row * 12;
                drawRoundedRect(ctx, bx, by, 20, 11, 2);
                ctx.fill();
                ctx.strokeStyle = 'hsl(32, 70%, 34%)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
        // Subtle gleaming glint
        const glint = 0.4 + Math.sin(time * 4 + cx) * 0.4;
        ctx.fillStyle = `hsla(46, 98%, 85%, ${glint})`;
        ctx.beginPath();
        ctx.arc(cx + 6, baseY - 40, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (room.type === 'monster_lair') {
        // Stone archway den
        ctx.fillStyle = 'hsl(18, 16%, 8%)';
        ctx.beginPath();
        ctx.arc(cx, baseY - 26, 26, Math.PI, 0);
        ctx.lineTo(cx + 26, baseY);
        ctx.lineTo(cx - 26, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'hsl(28, 30%, 34%)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, baseY - 26, 26, Math.PI, 0);
        ctx.stroke();

        // Warm amber eyes peering out of den
        ctx.fillStyle = 'hsl(28, 90%, 58%)';
        ctx.beginPath();
        ctx.arc(cx - 8, baseY - 26, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 8, baseY - 26, 2.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (room.type === 'spike_trap') {
        // Recessed iron plate
        ctx.fillStyle = 'hsl(22, 10%, 18%)';
        ctx.fillRect(rect.left + 12, baseY - 6, rect.width - 24, 8);

        const ext = room.anim || 0;
        const spikeHeight = 14 + ext * 34;
        const count = 6;
        const span = rect.width - 36;
        const step = span / (count - 1);
        for (let i = 0; i < count; i += 1) {
            const sx = rect.left + 18 + i * step;
            ctx.fillStyle = ext > 0.2 ? 'hsl(8, 70%, 54%)' : 'hsl(24, 12%, 52%)';
            ctx.beginPath();
            ctx.moveTo(sx - 6, baseY - 4);
            ctx.lineTo(sx, baseY - 4 - spikeHeight);
            ctx.lineTo(sx + 6, baseY - 4);
            ctx.closePath();
            ctx.fill();
        }
        // Cooldown bar along floor lip
        if (room.timer > 0) {
            const ratio = Math.min(1, room.timer / def.cooldown);
            ctx.fillStyle = 'hsla(8, 72%, 52%, 0.7)';
            ctx.fillRect(rect.left + 14, baseY + 4, (rect.width - 28) * (1 - ratio), 3);
        }
    } else if (room.type === 'frost_trap') {
        // Frozen floor pool + drifting mist
        const frostGrad = ctx.createLinearGradient(0, baseY - 36, 0, baseY + 4);
        frostGrad.addColorStop(0, 'hsla(196, 72%, 58%, 0)');
        frostGrad.addColorStop(1, 'hsla(196, 72%, 58%, 0.35)');
        ctx.fillStyle = frostGrad;
        ctx.fillRect(rect.left + 10, baseY - 36, rect.width - 20, 40);

        ctx.fillStyle = 'hsl(196, 62%, 58%)';
        ctx.fillRect(rect.left + 10, baseY - 3, rect.width - 20, 5);

        // Ice shards / rune crystals
        ctx.fillStyle = 'hsla(196, 80%, 76%, 0.85)';
        for (let i = 0; i < 3; i += 1) {
            const ix = cx - 32 + i * 32;
            const bob = Math.sin(time * 2.5 + i * 1.4) * 3;
            ctx.beginPath();
            ctx.moveTo(ix, baseY - 24 + bob);
            ctx.lineTo(ix + 5, baseY - 12 + bob);
            ctx.lineTo(ix, baseY - 6 + bob);
            ctx.lineTo(ix - 5, baseY - 12 + bob);
            ctx.closePath();
            ctx.fill();
        }
    }

    // Header badge inside chamber
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = def.accent;
    ctx.fillText(def.shortLabel.toUpperCase(), rx + 8, ry + 15);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'hsl(34, 24%, 84%)';
    ctx.fillText(`LV ${room.level}`, rx + rw - 8, ry + 15);
}

function drawEntryOrStairs(ctx, seg, isSurfaceEntry, isDescent) {
    const cx = seg.centerX;
    const gy = seg.groundY;

    if (isSurfaceEntry) {
        // Surface breach archway
        ctx.fillStyle = 'hsla(196, 26%, 32%, 0.2)';
        ctx.beginPath();
        ctx.arc(cx, gy - 32, 34, Math.PI, 0);
        ctx.lineTo(cx + 34, gy);
        ctx.lineTo(cx - 34, gy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'hsl(26, 16%, 36%)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, gy - 32, 34, Math.PI, 0);
        ctx.stroke();

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'hsl(30, 14%, 64%)';
        ctx.fillText('SURFACE BREACH', cx, seg.top + 20);
        ctx.fillText('HERO ENTRY →', cx, gy - 72);
    } else if (isDescent) {
        // Stairwell descending rightward
        ctx.fillStyle = 'hsl(22, 14%, 14%)';
        for (let i = 0; i < 4; i += 1) {
            ctx.fillRect(cx - 28 + i * 14, gy - 26 + i * 7, 22, 6);
        }
        ctx.strokeStyle = 'hsl(39, 76%, 54%)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 20, gy - 42);
        ctx.lineTo(cx + 16, gy - 42);
        ctx.lineTo(cx + 16, gy - 20);
        ctx.stroke();

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'hsl(39, 84%, 56%)';
        ctx.fillText('DESCENT ↓', cx, seg.top + 20);
    } else {
        // Arrival stairs on deeper floors
        ctx.fillStyle = 'hsl(22, 14%, 18%)';
        for (let i = 0; i < 4; i += 1) {
            ctx.fillRect(cx - 26 + i * 14, gy - 6 - i * 7, 22, 6);
        }
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'hsl(30, 14%, 64%)';
        ctx.fillText('STAIRS IN →', cx, seg.top + 20);
    }
}

function drawDemonCore(ctx, seg, state) {
    const cx = seg.centerX;
    const cy = seg.groundY - 42;
    const ratio = state.coreMaxHp > 0 ? state.coreHp / state.coreMaxHp : 0;
    const pulse = 0.92 + Math.sin(state.time * 4) * 0.08;

    // Pedestal
    ctx.fillStyle = 'hsl(22, 14%, 18%)';
    ctx.beginPath();
    ctx.moveTo(cx - 32, seg.groundY);
    ctx.lineTo(cx - 22, seg.groundY - 18);
    ctx.lineTo(cx + 22, seg.groundY - 18);
    ctx.lineTo(cx + 32, seg.groundY);
    ctx.closePath();
    ctx.fill();

    // Molten ember halo
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56 * pulse);
    glow.addColorStop(
        0,
        state.coreHitFlash > 0 ? 'hsla(20, 100%, 75%, 0.65)' : 'hsla(8, 82%, 52%, 0.42)'
    );
    glow.addColorStop(1, 'hsla(8, 80%, 35%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 56 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Faceted core crystal
    ctx.save();
    ctx.translate(cx, cy + Math.sin(state.time * 3) * 3);
    ctx.fillStyle = state.coreHitFlash > 0 ? 'hsl(34, 96%, 82%)' : 'hsl(8, 76%, 48%)';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(18, -4);
    ctx.lineTo(10, 20);
    ctx.lineTo(-10, 20);
    ctx.lineTo(-18, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'hsl(28, 92%, 64%)';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(9, -4);
    ctx.lineTo(-8, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'hsl(8, 80%, 62%)';
    ctx.fillText('DEMON CORE', cx, seg.top + 20);

    // Core HP bar
    const bw = 96;
    ctx.fillStyle = 'hsl(20, 12%, 14%)';
    ctx.fillRect(cx - bw * 0.5, seg.groundY + 4, bw, 6);
    ctx.fillStyle = 'hsl(8, 76%, 52%)';
    ctx.fillRect(cx - bw * 0.5, seg.groundY + 4, bw * Math.max(0, ratio), 6);
}

function drawUnit(ctx, unit, groundY) {
    const x = unit.x;
    const footY = groundY + unit.offsetY;
    const r = unit.radius;
    const lunge = unit.attackAnim > 0 ? unit.facing * 6 * (unit.attackAnim / 0.18) : 0;

    // Ground shadow stays pinned to stone floor
    const shadowScale = Math.max(0.45, 1 + unit.offsetY / 85);
    ctx.fillStyle = 'hsla(0, 0%, 0%, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 2, r * 0.95 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x + lunge, footY);

    const chilled = unit.slowTimer > 0;
    let bodyColor = unit.color;
    if (unit.hitFlash > 0) {
        bodyColor = 'hsl(34, 40%, 92%)';
    } else if (chilled) {
        bodyColor = 'hsl(196, 68%, 60%)';
    }

    if (unit.faction === 'minion') {
        // Demon minion body
        ctx.fillStyle = bodyColor;
        drawRoundedRect(ctx, -r * 0.85, -r * 2.0, r * 1.7, r * 1.95, 5);
        ctx.fill();

        // Horns
        ctx.fillStyle = unit.type === 'bone_guard' ? 'hsl(34, 24%, 72%)' : 'hsl(20, 20%, 16%)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.65, -r * 1.85);
        ctx.lineTo(-r * 0.95, -r * 2.55);
        ctx.lineTo(-r * 0.25, -r * 1.95);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(r * 0.65, -r * 1.85);
        ctx.lineTo(r * 0.95, -r * 2.55);
        ctx.lineTo(r * 0.25, -r * 1.95);
        ctx.closePath();
        ctx.fill();

        // Glowing eye slit
        ctx.fillStyle = 'hsl(39, 96%, 64%)';
        const eyeX = unit.facing > 0 ? r * 0.25 : -r * 0.45;
        ctx.fillRect(eyeX, -r * 1.45, r * 0.35, 3);

        // Weapon silhouette for Bone Guard / Executioner
        if (unit.type === 'abyssal_knight') {
            ctx.fillStyle = 'hsl(24, 10%, 62%)';
            const wx = unit.facing > 0 ? r * 0.75 : -r * 1.05;
            ctx.fillRect(wx, -r * 2.3, 4, r * 2.1);
            ctx.fillStyle = 'hsl(8, 76%, 52%)';
            ctx.fillRect(wx - 4, -r * 2.3, 12, 8);
        }
    } else {
        // Invading hero silhouette with shield/helmet
        ctx.fillStyle = bodyColor;
        drawRoundedRect(ctx, -r * 0.8, -r * 1.95, r * 1.6, r * 1.9, 4);
        ctx.fill();

        // Helmet dome
        ctx.fillStyle = unit.hitFlash > 0 ? 'hsl(0, 0%, 96%)' : 'hsl(210, 14%, 76%)';
        ctx.beginPath();
        ctx.arc(0, -r * 1.85, r * 0.68, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Visor slit
        ctx.fillStyle = 'hsl(20, 16%, 12%)';
        ctx.fillRect(-r * 0.45, -r * 1.8, r * 0.9, 3);

        // Shield for Crusaders and Paladins
        if (unit.type === 'crusader' || unit.type === 'paladin') {
            ctx.fillStyle = unit.type === 'paladin' ? 'hsl(44, 80%, 62%)' : 'hsl(210, 20%, 56%)';
            const sx = unit.facing > 0 ? r * 0.52 : -r * 0.96;
            drawRoundedRect(ctx, sx, -r * 1.5, 6, r * 1.25, 2);
            ctx.fill();
        }
    }

    ctx.restore();

    // Unit HP bar
    const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
    if (hpRatio < 1 || unit.faction === 'hero') {
        const bw = Math.max(24, r * 2.1);
        const by = footY - r * 2.9;
        ctx.fillStyle = 'hsla(20, 14%, 6%, 0.85)';
        ctx.fillRect(x - bw * 0.5, by, bw, 4);
        ctx.fillStyle = unit.faction === 'minion' ? 'hsl(174, 58%, 48%)' : 'hsl(8, 76%, 54%)';
        ctx.fillRect(x - bw * 0.5, by, bw * hpRatio, 4);
    }
}

function drawEffects(ctx, state) {
    for (const fx of state.effects) {
        const t = fx.age / fx.duration;
        const alpha = Math.max(0, 1 - t);

        if (fx.kind === 'ring') {
            ctx.save();
            ctx.strokeStyle = fx.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (0.4 + t * 0.85), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (fx.kind === 'smite') {
            ctx.save();
            ctx.globalAlpha = alpha;
            const beam = ctx.createLinearGradient(fx.x, fx.y - 160, fx.x, fx.y);
            beam.addColorStop(0, 'hsla(8, 90%, 60%, 0)');
            beam.addColorStop(1, 'hsla(8, 90%, 58%, 0.72)');
            ctx.fillStyle = beam;
            ctx.fillRect(fx.x - fx.radius * 0.55 * (1 - t * 0.3), fx.y - 160, fx.radius * 1.1 * (1 - t * 0.3), 165);

            ctx.strokeStyle = 'hsl(34, 96%, 72%)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(fx.x, fx.y, fx.radius * (0.35 + t * 0.7), 16 * (1 - t * 0.4), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (fx.kind === 'spikes') {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'hsl(34, 86%, 74%)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(fx.x - fx.width * 0.45, fx.y - 26);
            ctx.lineTo(fx.x + fx.width * 0.45, fx.y - 26);
            ctx.stroke();
            ctx.restore();
        } else if (fx.kind === 'text') {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = '700 13px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'hsl(20, 14%, 6%)';
            ctx.fillText(fx.text, fx.x + 1, fx.y + 1);
            ctx.fillStyle = fx.color;
            ctx.fillText(fx.text, fx.x, fx.y);
            ctx.restore();
        }
    }
}

export function createRenderer({ canvas, getState, controls }) {
    const ctx = canvas.getContext('2d');

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        return { width: Math.max(1, rect.width), height: Math.max(1, rect.height), dpr };
    }

    function render() {
        const { width, height, dpr } = resize();
        const state = getState();
        const cam = controls.camera;

        // Reset transform every frame (never accumulate DPR scaling)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Background cavern rock fill
        const bgGrad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.42,
            40,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.72
        );
        bgGrad.addColorStop(0, 'hsl(22, 15%, 10%)');
        bgGrad.addColorStop(1, 'hsl(20, 14%, 5%)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Apply camera world transform
        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.x, -cam.y);

        const deepestIndex = state.floors.length - 1;

        for (let i = 0; i < state.floors.length; i += 1) {
            const floor = state.floors[i];
            const rect = getFloorRect(i);
            const isActiveFloor = i === state.selectedFloor;

            // Vertical stone chute connecting stairs between consecutive floors
            if (i < deepestIndex) {
                const descentSeg = getSegmentRect(i, LAYOUT.SEGMENTS_PER_FLOOR - 1);
                const nextArrivalSeg = getSegmentRect(i + 1, 0);
                ctx.strokeStyle = 'hsla(39, 55%, 44%, 0.22)';
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(descentSeg.centerX, descentSeg.bottom + 2);
                ctx.lineTo(descentSeg.centerX, descentSeg.bottom + LAYOUT.FLOOR_GAP * 0.5);
                ctx.lineTo(nextArrivalSeg.centerX, descentSeg.bottom + LAYOUT.FLOOR_GAP * 0.5);
                ctx.lineTo(nextArrivalSeg.centerX, nextArrivalSeg.top - 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Stone chamber shell
            ctx.fillStyle = 'hsl(22, 14%, 9%)';
            drawRoundedRect(ctx, rect.left - 8, rect.top - 8, rect.width + 16, rect.height + 16, 8);
            ctx.fill();

            ctx.fillStyle = 'hsl(22, 12%, 12%)';
            ctx.fillRect(rect.left, rect.top, rect.width, rect.height);

            // Basalt stone floor slab
            ctx.fillStyle = 'hsl(24, 12%, 18%)';
            ctx.fillRect(rect.left, rect.groundY, rect.width, rect.bottom - rect.groundY);
            ctx.fillStyle = 'hsl(26, 12%, 25%)';
            ctx.fillRect(rect.left, rect.groundY, rect.width, 2);

            // Floor outer frame
            ctx.strokeStyle = isActiveFloor ? 'hsl(39, 58%, 40%)' : 'hsl(24, 10%, 24%)';
            ctx.lineWidth = isActiveFloor ? 2 : 1.2;
            ctx.strokeRect(rect.left, rect.top, rect.width, rect.height);

            // Floor plaque label on left margin
            ctx.font = '700 13px "Cinzel", Georgia, serif';
            ctx.textAlign = 'right';
            ctx.fillStyle = isActiveFloor ? 'hsl(39, 84%, 56%)' : 'hsl(30, 12%, 52%)';
            ctx.fillText(`B${i + 1}`, rect.left - 18, rect.top + 30);

            // Segment dividers & warm sconces
            for (let s = 1; s < LAYOUT.SEGMENTS_PER_FLOOR; s += 1) {
                const segX = rect.left + s * LAYOUT.SEGMENT_WIDTH;
                ctx.strokeStyle = 'hsla(24, 10%, 26%, 0.65)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(segX, rect.top + 8);
                ctx.lineTo(segX, rect.groundY);
                ctx.stroke();

                if (s % 2 === 1) {
                    drawTorch(ctx, segX, rect.top + 48, state.time);
                }
            }

            // Entry / Arrival segment (0)
            drawEntryOrStairs(ctx, getSegmentRect(i, 0), i === 0, false);

            // Buildable slots (1..4)
            for (let slot = 0; slot < LAYOUT.SLOTS_PER_FLOOR; slot += 1) {
                const slotRect = getBuildSlotRect(i, slot);
                const room = floor.slots[slot];
                const isSelected =
                    state.selectedChamber &&
                    state.selectedChamber.floorIndex === i &&
                    state.selectedChamber.slotIndex === slot;

                if (room) {
                    drawChamber(ctx, room, slotRect, state.time, isSelected);
                } else {
                    ctx.strokeStyle = 'hsla(26, 12%, 28%, 0.5)';
                    ctx.lineWidth = 1;
                    ctx.setLineDash([4, 4]);
                    ctx.strokeRect(
                        slotRect.left + 10,
                        slotRect.top + 12,
                        slotRect.width - 20,
                        slotRect.height - 34
                    );
                    ctx.setLineDash([]);

                    ctx.font = '500 10px "JetBrains Mono", monospace';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = 'hsla(30, 12%, 50%, 0.55)';
                    ctx.fillText(`BAY ${slot + 1}`, slotRect.centerX, slotRect.top + slotRect.height * 0.45);
                }

                // Build blueprint hover preview
                if (
                    controls.hover.inside &&
                    controls.hover.floorIndex === i &&
                    controls.hover.slotIndex === slot
                ) {
                    const toolDef = ROOM_DEFS[state.activeTool];
                    if (!room && toolDef) {
                        const affordable = state.gold >= toolDef.cost;
                        ctx.fillStyle = affordable
                            ? 'hsla(39, 84%, 56%, 0.14)'
                            : 'hsla(8, 76%, 52%, 0.14)';
                        ctx.strokeStyle = affordable
                            ? 'hsl(39, 84%, 56%)'
                            : 'hsl(8, 76%, 52%)';
                        ctx.lineWidth = 2;
                        ctx.fillRect(
                            slotRect.left + 6,
                            slotRect.top + 6,
                            slotRect.width - 12,
                            slotRect.height - 22
                        );
                        ctx.strokeRect(
                            slotRect.left + 6,
                            slotRect.top + 6,
                            slotRect.width - 12,
                            slotRect.height - 22
                        );
                        ctx.font = '700 11px "JetBrains Mono", monospace';
                        ctx.textAlign = 'center';
                        ctx.fillStyle = affordable ? 'hsl(39, 90%, 66%)' : 'hsl(8, 86%, 64%)';
                        ctx.fillText(
                            `BUILD ${toolDef.shortLabel.toUpperCase()} (${toolDef.cost}g)`,
                            slotRect.centerX,
                            slotRect.top + 30
                        );
                    }
                }
            }

            // Descent stairs or Demon Core segment (5)
            const endSeg = getSegmentRect(i, LAYOUT.SEGMENTS_PER_FLOOR - 1);
            if (i < deepestIndex) {
                drawEntryOrStairs(ctx, endSeg, false, true);
            } else {
                drawDemonCore(ctx, endSeg, state);
            }

            // Draw units on this floor
            for (const minion of state.minions) {
                if (minion.floorIndex === i) drawUnit(ctx, minion, rect.groundY);
            }
            for (const hero of state.heroes) {
                if (hero.floorIndex === i) drawUnit(ctx, hero, rect.groundY);
            }
        }

        // Dark Smite targeting reticle
        if (
            state.activeTool === 'smite' &&
            controls.hover.inside &&
            controls.hover.floorIndex >= 0
        ) {
            const floorRect = getFloorRect(controls.hover.floorIndex);
            const clampedX = Math.max(
                floorRect.left + 20,
                Math.min(floorRect.right - 20, controls.hover.worldX)
            );
            const ready = state.smiteCooldown <= 0 && state.mana >= SMITE_DEF.manaCost;
            ctx.save();
            ctx.strokeStyle = ready ? 'hsl(8, 86%, 58%)' : 'hsl(28, 12%, 52%)';
            ctx.fillStyle = ready
                ? 'hsla(8, 86%, 52%, 0.16)'
                : 'hsla(24, 10%, 30%, 0.12)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(clampedX, floorRect.groundY - 8, SMITE_DEF.radius, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = ready ? 'hsl(8, 90%, 66%)' : 'hsl(30, 12%, 62%)';
            ctx.fillText(
                ready ? 'DARK SMITE' : 'RECHARGING',
                clampedX,
                floorRect.groundY - 34
            );
            ctx.restore();
        }

        drawEffects(ctx, state);
        ctx.restore();
    }

    return { render, resize };
}
