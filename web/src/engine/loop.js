import { PHYSICS } from '../game/config.js';

/**
 * Fixed-timestep simulation loop decoupled from requestAnimationFrame.
 * Supports speed multipliers (0 = pause, 1 = normal, 2 = fast) and
 * deterministic stepTicks(count) for automated headless verification.
 */
export function createGameLoop({ onTick, onRender }) {
    let rafId = null;
    let running = false;
    let lastTimestamp = 0;
    let accumulator = 0;
    let speed = 1;

    function frame(timestamp) {
        if (!running) return;
        if (lastTimestamp === 0) {
            lastTimestamp = timestamp;
        }

        const rawDt = Math.max(0, (timestamp - lastTimestamp) / 1000);
        lastTimestamp = timestamp;
        const clampedDt = Math.min(rawDt, PHYSICS.MAX_FRAME_DT);

        if (speed > 0) {
            accumulator += clampedDt * speed;
            while (accumulator >= PHYSICS.FIXED_DT) {
                onTick(PHYSICS.FIXED_DT);
                accumulator -= PHYSICS.FIXED_DT;
            }
        }

        onRender(clampedDt);
        rafId = window.requestAnimationFrame(frame);
    }

    return {
        start() {
            if (running) return;
            running = true;
            lastTimestamp = 0;
            rafId = window.requestAnimationFrame(frame);
        },

        stop() {
            running = false;
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        },

        setSpeed(nextSpeed) {
            speed = Math.max(0, Number(nextSpeed) || 0);
            if (speed === 0) {
                accumulator = 0;
            }
        },

        getSpeed() {
            return speed;
        },

        stepTicks(count = 1) {
            const steps = Math.max(0, Math.floor(count));
            for (let i = 0; i < steps; i += 1) {
                onTick(PHYSICS.FIXED_DT);
            }
            onRender(0);
        }
    };
}
