import { ROOM_DEFS } from '../game/config.js';
import { getDungeonBounds, pickFloorAndSlot } from './physics.js';

const KEY_TO_TOOL = {
    '1': 'select',
    Escape: 'select',
    '2': 'mana_sanctum',
    '3': 'gold_vault',
    '4': 'monster_lair',
    '5': 'spike_trap',
    '6': 'frost_trap',
    q: 'smite',
    Q: 'smite'
};

export function createControls({ canvas, getState, actions, onTogglePause, onUiChange }) {
    const camera = {
        x: 528,
        y: 148,
        zoom: 1
    };

    const hover = {
        inside: false,
        worldX: 0,
        worldY: 0,
        floorIndex: -1,
        segmentIndex: -1,
        slotIndex: -1
    };

    const keysDown = new Set();
    let panning = false;
    let panLastX = 0;
    let panLastY = 0;

    function getViewport() {
        const rect = canvas.getBoundingClientRect();
        return {
            width: Math.max(1, rect.width),
            height: Math.max(1, rect.height),
            left: rect.left,
            top: rect.top
        };
    }

    function screenToWorld(clientX, clientY) {
        const vp = getViewport();
        const sx = clientX - vp.left;
        const sy = clientY - vp.top;
        return {
            worldX: (sx - vp.width * 0.5) / camera.zoom + camera.x,
            worldY: (sy - vp.height * 0.5) / camera.zoom + camera.y
        };
    }

    function fitFloors() {
        const state = getState();
        const vp = getViewport();
        const bounds = getDungeonBounds(state.floors.length);
        const padX = 90;
        const padY = 100;
        const zoomX = vp.width / (bounds.width + padX * 2);
        const zoomY = vp.height / (bounds.height + padY * 2);
        camera.zoom = Math.max(0.55, Math.min(1.18, Math.min(zoomX, zoomY)));
        camera.x = bounds.centerX;
        camera.y = bounds.centerY;
    }

    function updateHover(clientX, clientY) {
        const state = getState();
        const { worldX, worldY } = screenToWorld(clientX, clientY);
        const pick = pickFloorAndSlot(state, worldX, worldY);
        hover.inside = true;
        hover.worldX = worldX;
        hover.worldY = worldY;
        hover.floorIndex = pick.floorIndex;
        hover.segmentIndex = pick.segmentIndex;
        hover.slotIndex = pick.slotIndex;
    }

    function handlePointerMove(e) {
        if (panning) {
            const dx = e.clientX - panLastX;
            const dy = e.clientY - panLastY;
            panLastX = e.clientX;
            panLastY = e.clientY;
            camera.x -= dx / camera.zoom;
            camera.y -= dy / camera.zoom;
        }
        updateHover(e.clientX, e.clientY);
    }

    function handlePointerDown(e) {
        if (e.button === 1 || e.button === 2) {
            panning = true;
            panLastX = e.clientX;
            panLastY = e.clientY;
            canvas.setPointerCapture(e.pointerId);
            return;
        }

        if (e.button !== 0) return;

        const state = getState();
        updateHover(e.clientX, e.clientY);

        if (hover.floorIndex >= 0) {
            actions.selectFloor(hover.floorIndex);
        }

        if (state.activeTool === 'smite') {
            if (hover.floorIndex >= 0) {
                actions.castSmite(hover.floorIndex, hover.worldX);
            }
            onUiChange();
            return;
        }

        if (hover.floorIndex >= 0 && hover.slotIndex >= 0) {
            const floor = state.floors[hover.floorIndex];
            const existing = floor.slots[hover.slotIndex];

            if (!existing && ROOM_DEFS[state.activeTool]) {
                actions.buildRoom(hover.floorIndex, hover.slotIndex, state.activeTool);
            } else if (existing) {
                actions.selectChamber(hover.floorIndex, hover.slotIndex);
            } else {
                actions.clearChamberSelection();
            }
        } else {
            actions.clearChamberSelection();
        }
        onUiChange();
    }

    function handlePointerUp(e) {
        if (panning) {
            panning = false;
            try {
                canvas.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore if capture already released
            }
        }
    }

    function handlePointerLeave() {
        hover.inside = false;
    }

    function handleWheel(e) {
        e.preventDefault();
        const before = screenToWorld(e.clientX, e.clientY);
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        camera.zoom = Math.max(0.55, Math.min(1.75, camera.zoom * factor));
        const after = screenToWorld(e.clientX, e.clientY);
        camera.x += before.worldX - after.worldX;
        camera.y += before.worldY - after.worldY;
    }

    function handleContextMenu(e) {
        e.preventDefault();
    }

    function handleKeyDown(e) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
            return;
        }

        if (e.code === 'Space') {
            e.preventDefault();
            onTogglePause();
            return;
        }

        if (e.key === 'r' || e.key === 'R') {
            fitFloors();
            return;
        }

        if (KEY_TO_TOOL[e.key]) {
            actions.setTool(KEY_TO_TOOL[e.key]);
            onUiChange();
            return;
        }

        keysDown.add(e.key.toLowerCase());
    }

    function handleKeyUp(e) {
        keysDown.delete(e.key.toLowerCase());
    }

    function updateCameraKeys(dt) {
        if (dt <= 0) return;
        const panSpeed = 380 / camera.zoom;
        if (keysDown.has('a') || keysDown.has('arrowleft')) camera.x -= panSpeed * dt;
        if (keysDown.has('d') || keysDown.has('arrowright')) camera.x += panSpeed * dt;
        if (keysDown.has('w') || keysDown.has('arrowup')) camera.y -= panSpeed * dt;
        if (keysDown.has('s') || keysDown.has('arrowdown')) camera.y += panSpeed * dt;
    }

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return {
        camera,
        hover,
        fitFloors,
        screenToWorld,
        updateCameraKeys,
        destroy() {
            canvas.removeEventListener('pointermove', handlePointerMove);
            canvas.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('pointerup', handlePointerUp);
            canvas.removeEventListener('pointerleave', handlePointerLeave);
            canvas.removeEventListener('wheel', handleWheel);
            canvas.removeEventListener('contextmenu', handleContextMenu);
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        }
    };
}
