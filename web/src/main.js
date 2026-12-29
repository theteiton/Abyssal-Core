import { createInitialState } from './game/state.js';
import {
    buildRoom,
    castSmite,
    clearChamberSelection,
    demolishRoom,
    excavateFloor,
    getEconomyStats,
    selectChamber,
    selectFloor,
    setTool,
    startNextWave,
    stepDungeon,
    summonMinion,
    upgradeRoom
} from './game/dungeon.js';
import { createGameLoop } from './engine/loop.js';
import { createControls } from './engine/controls.js';
import { createRenderer } from './ui/renderer.js';
import { createHud } from './ui/hud.js';

let state = createInitialState();
let lastHudSync = 0;

const canvas = document.getElementById('dungeon-canvas');

const actions = {
    setTool: (tool) => setTool(state, tool),
    selectFloor: (floorIndex) => selectFloor(state, floorIndex),
    selectChamber: (floorIndex, slotIndex) => selectChamber(state, floorIndex, slotIndex),
    clearChamberSelection: () => clearChamberSelection(state),
    buildRoom: (floorIndex, slotIndex, roomType) => buildRoom(state, floorIndex, slotIndex, roomType),
    upgradeRoom: (floorIndex, slotIndex) => upgradeRoom(state, floorIndex, slotIndex),
    demolishRoom: (floorIndex, slotIndex) => demolishRoom(state, floorIndex, slotIndex),
    summonMinion: (type, floorIndex) => summonMinion(state, type, floorIndex),
    excavateFloor: () => excavateFloor(state),
    castSmite: (floorIndex, worldX) => castSmite(state, floorIndex, worldX),
    startNextWave: () => startNextWave(state),
    getEconomyStats: () => getEconomyStats(state)
};

let hud;
let controls;
let renderer;

const loop = createGameLoop({
    onTick(dt) {
        stepDungeon(state, dt);
    },
    onRender(frameDt) {
        controls.updateCameraKeys(frameDt);
        renderer.render();
        lastHudSync += frameDt;
        if (lastHudSync >= 0.08 || frameDt === 0) {
            lastHudSync = 0;
            hud.sync();
        }
    }
});

controls = createControls({
    canvas,
    getState: () => state,
    actions,
    onTogglePause() {
        loop.setSpeed(loop.getSpeed() === 0 ? 1 : 0);
        hud.sync();
    },
    onUiChange() {
        hud.sync();
    }
});

renderer = createRenderer({
    canvas,
    getState: () => state,
    controls
});

hud = createHud({
    getState: () => state,
    actions,
    loop,
    controls,
    onRestart() {
        state = createInitialState();
        hud.resetCache();
        loop.setSpeed(1);
        controls.fitFloors();
        hud.sync();
    }
});

window.addEventListener('resize', () => {
    controls.fitFloors();
    renderer.render();
});

controls.fitFloors();
hud.sync();
renderer.render();
loop.start();

// Expose deterministic handle for automated Playwright headless testing
window.__ABYSSAL_ENGINE__ = {
    getState: () => state,
    actions,
    loop,
    controls,
    syncHud: () => hud.sync()
};
