"""Headless Chrome E2E verification for Abyssal Core v0.2.0 (PC + Mobile)."""

import functools
import http.server
import os
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = REPO_ROOT / "dist"
PC_MAP_SHOT = "/tmp/abyssal_v02_map_pc.png"
PC_SANCTUM_SHOT = "/tmp/abyssal_v02_sanctum_pc.png"
MOBILE_MAP_SHOT = "/tmp/abyssal_v02_map_mobile.png"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


class ThreadedHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    handler = functools.partial(QuietHandler, directory=str(DIST_DIR))
    server = ThreadedHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def wait_for_world(page, expected_seed=None, timeout_ms=8000):
    page.wait_for_function(
        """(seed) => {
            const api = window.__ABYSSAL_V02__;
            if (!api) return false;
            const s = api.getWorldSummary();
            return s.summary.regionCount >= 25 && (!seed || s.seed === seed);
        }""",
        arg=expected_seed,
        timeout=timeout_ms,
    )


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
            page = browser.new_page(viewport={"width": 1440, "height": 860})

            page.on(
                "console",
                lambda msg: console_errors.append(msg.text)
                if msg.type == "error"
                else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            t0 = time.monotonic()
            page.goto(url, wait_until="domcontentloaded")
            wait_for_world(page, "5619", timeout_ms=10000)
            load_ms = (time.monotonic() - t0) * 1000

            summary_init = page.evaluate("window.__ABYSSAL_V02__.getWorldSummary()")
            assert summary_init["lastRenderMs"] < 4500, (
                f"In-browser world gen + map bake exceeded 4500ms: {summary_init['lastRenderMs']}ms"
            )
            assert load_ms < 15000, f"Initial page + cold browser load exceeded 15000ms: {load_ms:.0f}ms"
            assert summary_init["summary"]["regionCount"] >= 25, f"Too few regions: {summary_init}"
            assert page.locator("#world-map-canvas").bounding_box()["width"] > 500

            # Test all 6 Intel Overlays
            for mode in ["regions", "threat", "factions", "premise", "contracts", "strata"]:
                page.click(f"#btn-overlay-{mode}")
                is_active = page.locator(f"#btn-overlay-{mode}").evaluate(
                    "el => el.classList.contains('active')"
                )
                assert is_active, f"Overlay {mode} did not activate"
                cur_mode = page.evaluate("window.__ABYSSAL_V02__.getWorldSummary().overlayMode")
                assert cur_mode == mode, f"Expected overlayMode {mode}, got {cur_mode}"

            # Return to Regions view for crisp screenshot after testing new seed + sovereign
            page.select_option("#select-sovereign", "zul_qarn")
            page.fill("#input-seed", "samarkand")
            page.click("#btn-generate-world")
            wait_for_world(page, "samarkand", timeout_ms=10000)

            summary_sam = page.evaluate("window.__ABYSSAL_V02__.getWorldSummary()")
            assert summary_sam["worldName"] != "", "Missing generated world name"
            assert page.locator("#world-name").text_content().strip() == summary_sam["worldName"]

            # Inspect a Tier I frontier region and a Royal Seat region
            regions = page.evaluate("window.__ABYSSAL_V02__.getRegions()")
            frontier = next(r for r in regions if r["difficultyTier"] == "I")
            royal = next(r for r in regions if r["hasRoyal"])

            page.evaluate(f"window.__ABYSSAL_V02__.selectRegion({royal['id']})")
            dossier_royal = page.locator("#region-dossier").inner_text()
            assert f"Lv.{royal['heroLevel']}" in dossier_royal, f"Missing heroLevel in royal dossier: {dossier_royal}"
            assert royal["royalName"] in dossier_royal, f"Missing royal name {royal['royalName']} in dossier"

            # Select Tier I frontier & switch to Regions overlay for PC map screenshot
            page.click("#btn-overlay-regions")
            page.evaluate(f"window.__ABYSSAL_V02__.selectRegion({frontier['id']})")
            page.wait_for_timeout(120)
            dossier_frontier = page.locator("#region-dossier").inner_text()
            assert frontier["name"] in dossier_frontier, "Frontier name missing from dossier"
            page.screenshot(path=PC_MAP_SHOT)

            # Found dungeon -> transition to Starter Sanctum (Week 1, Year 1)
            page.click("#btn-found-dungeon")
            page.wait_for_selector("#sanctum-view:not(.hidden)")
            sanctum_text = page.locator("#sanctum-view").inner_text()
            assert "Week 1 · Year 1" in sanctum_text, f"Missing Week 1 date: {sanctum_text}"
            assert "Zul-Qarn" in sanctum_text, "Selected Sovereign Zul-Qarn missing in sanctum"
            assert frontier["name"] in sanctum_text, "Founded region name missing in sanctum"
            page.screenshot(path=PC_SANCTUM_SHOT)

            # Reload page to verify localStorage .abys persistence restores Sanctum
            page.reload(wait_until="domcontentloaded")
            wait_for_world(page, "samarkand", timeout_ms=10000)
            assert page.locator("#sanctum-view").is_visible(), "Sanctum did not restore after reload"
            restored_founded = page.evaluate("window.__ABYSSAL_V02__.getFounded()")
            assert restored_founded["regionId"] == frontier["id"], "Restored founded region mismatch"

            # Toggle back to World Map and verify founded indicator stays active
            page.click("#btn-view-map")
            page.wait_for_selector("#map-workspace:not(.hidden)")
            after_toggle = page.evaluate("window.__ABYSSAL_V02__.getWorldSummary()")
            assert after_toggle["foundedRegionId"] == frontier["id"]

            # Mobile viewport check (390x844) — no horizontal overflow, dossier drawer opens
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(180)
            overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
            assert not overflow, "Horizontal overflow detected on 390x844 mobile viewport"
            page.click("#btn-toggle-dossier")
            page.wait_for_timeout(260)
            assert page.locator("#btn-found-dungeon").is_visible(), "Found button hidden inside mobile drawer"
            page.screenshot(path=MOBILE_MAP_SHOT)

            assert not console_errors, f"Console errors: {console_errors}"
            assert not page_errors, f"Page errors: {page_errors}"

            print(
                "PASS",
                {
                    "initial_load_ms": round(load_ms, 1),
                    "world_5619": summary_init["worldName"],
                    "world_samarkand": summary_sam["worldName"],
                    "regions_samarkand": summary_sam["summary"]["regionCount"],
                    "founded_frontier": frontier["name"],
                    "screenshots": [PC_MAP_SHOT, PC_SANCTUM_SHOT, MOBILE_MAP_SHOT],
                },
            )
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    run_test()
