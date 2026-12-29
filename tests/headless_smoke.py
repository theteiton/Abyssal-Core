"""Automated headless Chrome verification test for Abyssal Core."""

import functools
import http.server
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = REPO_ROOT / "web"
SCREENSHOT_PATH = "/tmp/abyssal_core_smoke.png"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


class ThreadedHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    handler = functools.partial(QuietHandler, directory=str(WEB_DIR))
    server = ThreadedHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def run_test():
    server, port = start_server()
    url = f"http://127.0.0.1:{port}/index.html"
    console_errors = []
    page_errors = []

    try:
        with sync_playwright() as p:
            launch_kwargs = {"args": ["--no-sandbox"]}
            chrome_path = "/usr/bin/google-chrome"
            if os.path.exists(chrome_path):
                launch_kwargs["executable_path"] = chrome_path

            browser = p.chromium.launch(**launch_kwargs)
            page = browser.new_page(viewport={"width": 1366, "height": 820})

            page.on(
                "console",
                lambda msg: console_errors.append(msg.text)
                if msg.type == "error"
                else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto(url, wait_until="networkidle")
            page.wait_for_selector("#dungeon-canvas")

            # 1. Verify initial page load & canvas dimensions
            h1_text = page.locator("h1").text_content().strip()
            assert h1_text == "Abyssal Core", f"Unexpected h1: {h1_text}"
            gold_text = page.locator("#stat-gold").inner_text().strip()
            assert gold_text == "200", f"Expected starting Gold 200, got {gold_text}"

            box = page.locator("#dungeon-canvas").bounding_box()
            assert box and box["width"] > 400 and box["height"] > 200, f"Bad canvas size: {box}"

            # Pause real-time loop so assertions are 100% deterministic
            page.click("#btn-speed-pause")

            # 2. Build rooms on Floor B1 (testing real starting gold affordability first)
            page.click("#btn-tool-mana_sanctum")
            built_0 = page.evaluate("window.__ABYSSAL_ENGINE__.actions.buildRoom(0, 0, 'mana_sanctum')")
            assert built_0 is True, "Failed to build mana_sanctum"

            page.click("#btn-tool-spike_trap")
            built_1 = page.evaluate("window.__ABYSSAL_ENGINE__.actions.buildRoom(0, 1, 'spike_trap')")
            assert built_1 is True, "Failed to build spike_trap"

            page.click("#btn-tool-frost_trap")
            built_2 = page.evaluate("window.__ABYSSAL_ENGINE__.actions.buildRoom(0, 2, 'frost_trap')")
            assert built_2 is True, "Failed to build frost_trap"

            page.evaluate("window.__ABYSSAL_ENGINE__.syncHud()")
            assert page.locator("#btn-tool-monster_lair").is_disabled(), (
                "Monster Lair should be disabled with only 15g remaining"
            )

            # Advance economy via simulation ticks to earn gold for Monster Lair + Bone Guard
            page.evaluate("window.__ABYSSAL_ENGINE__.loop.stepTicks(60 * 55)")  # +82.5g passive
            page.click("#btn-tool-monster_lair")
            built_3 = page.evaluate("window.__ABYSSAL_ENGINE__.actions.buildRoom(0, 3, 'monster_lair')")
            assert built_3 is True, "Failed to build monster_lair"

            # Verify economy rates increased (Mana Sanctum +3.5m/s, Monster Lair +3 cap)
            econ = page.evaluate("window.__ABYSSAL_ENGINE__.actions.getEconomyStats()")
            assert econ["manaRate"] >= 7.0, f"Expected boosted manaRate >= 7.0, got {econ['manaRate']}"
            assert econ["legionCap"] == 8, f"Expected legionCap 8, got {econ['legionCap']}"

            # Test Chamber Inspector opens and shows room details
            page.evaluate("window.__ABYSSAL_ENGINE__.actions.selectChamber(0, 1); window.__ABYSSAL_ENGINE__.syncHud();")
            assert not page.locator("#chamber-inspector").is_hidden(), "Inspector should be visible"
            assert "Spike" in page.locator("#inspector-name").inner_text()

            # 3. Summon Imp and Bone Guard via real UI buttons
            page.click("#btn-summon-imp")
            page.click("#btn-summon-bone_guard")
            page.evaluate("window.__ABYSSAL_ENGINE__.syncHud()")

            legion_text = page.locator("#stat-legion").inner_text().strip()
            assert legion_text == "3 / 8", f"Expected Legion '3 / 8', got '{legion_text}'"

            # 4. Launch Wave 1 via UI button and step deterministically through combat
            page.click("#btn-send-wave")
            page.evaluate("window.__ABYSSAL_ENGINE__.loop.stepTicks(1500)")  # 25s simulated

            state_after_w1 = page.evaluate(
                """() => {
                    const s = window.__ABYSSAL_ENGINE__.getState();
                    return {
                        wave: s.wave,
                        waveActive: s.waveActive,
                        heroes: s.heroes.length,
                        infamy: s.infamy,
                        coreHp: s.coreHp,
                        gold: s.gold,
                        mana: s.mana,
                        floors: s.floors.length
                    };
                }"""
            )
            assert state_after_w1["wave"] == 1, f"Wave mismatch: {state_after_w1}"
            assert not state_after_w1["waveActive"] and state_after_w1["heroes"] == 0, (
                f"Expected Wave 1 cleared, got {state_after_w1}"
            )
            assert state_after_w1["infamy"] > 0, f"Expected infamy > 0, got {state_after_w1}"
            assert state_after_w1["coreHp"] > 0, f"Core collapsed unexpectedly: {state_after_w1}"

            # 5. Excavate Floor B2 (accumulate Gold if needed) and verify multi-floor state
            if state_after_w1["gold"] < 160:
                page.evaluate("window.__ABYSSAL_ENGINE__.loop.stepTicks(60 * 40)")
            page.evaluate("window.__ABYSSAL_ENGINE__.syncHud()")
            page.click("#btn-excavate-floor")

            floors_after = page.evaluate("window.__ABYSSAL_ENGINE__.getState().floors.length")
            assert floors_after == 2, f"Expected 2 floors after excavating B2, got {floors_after}"

            # Add a Gold Vault on B2 and summon another minion if affordable for rich visual snapshot
            page.evaluate(
                """() => {
                    const eng = window.__ABYSSAL_ENGINE__;
                    eng.getState().gold = Math.max(eng.getState().gold, 140);
                    eng.getState().mana = Math.max(eng.getState().mana, 120);
                    eng.actions.buildRoom(1, 1, 'gold_vault');
                    eng.actions.buildRoom(1, 2, 'mana_sanctum');
                    eng.actions.summonMinion('abyssal_knight', 0);
                    eng.actions.selectChamber(0, 1);
                    eng.syncHud();
                }"""
            )

            # 6. Launch Wave 2, advance into Floor B1 traps, and cast Dark Smite
            page.click("#btn-send-wave")
            page.evaluate("window.__ABYSSAL_ENGINE__.loop.stepTicks(240)")  # 4s into wave 2

            hero_target_x = page.evaluate(
                """() => {
                    const s = window.__ABYSSAL_ENGINE__.getState();
                    return s.heroes.length ? s.heroes[0].x : 220;
                }"""
            )
            page.click("#btn-tool-smite")
            smited = page.evaluate(f"window.__ABYSSAL_ENGINE__.actions.castSmite(0, {hero_target_x})")
            assert smited is True, "Failed to cast Dark Smite"

            # Advance slightly so Smite beam + knockback arc + floating numbers are crisp in screenshot
            page.evaluate("window.__ABYSSAL_ENGINE__.loop.stepTicks(8)")
            page.screenshot(path=SCREENSHOT_PATH)

            # Assert zero JS errors
            assert not console_errors, f"Console errors detected: {console_errors}"
            assert not page_errors, f"Page errors detected: {page_errors}"

            print(
                "PASS",
                {
                    "wave1_state": state_after_w1,
                    "floors_after_excavate": floors_after,
                    "screenshot": SCREENSHOT_PATH,
                },
            )
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    run_test()
