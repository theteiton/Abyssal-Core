#!/usr/bin/env python3
"""
Abyssal Core — Sprite-Sheet Auto-Slicer, Foot-Pivot Aligner & WebP Atlas Packer

Converts raw 2K/4K AI-generated or hand-drawn animation sheets (solid white/light
background for characters, or solid black/dark background for glowing VFX) into
tightly packed transparent WebP texture atlases + JSON UV/pivot manifests.

Requires only Python stdlib + Pillow (no numpy required).
"""

import argparse
import collections
import json
import math
import os
import statistics
import sys
from pathlib import Path

from PIL import Image


def sample_corner_bg(rgb_img, patch=8):
    """Estimate background RGB color using median of 4 corner patches."""
    w, h = rgb_img.size
    pw = min(patch, max(1, w // 4))
    ph = min(patch, max(1, h // 4))
    rs, gs, bs = [], [], []
    corners = [(0, 0), (w - pw, 0), (0, h - ph), (w - pw, h - ph)]
    px = rgb_img.load()
    for cx, cy in corners:
        for y in range(cy, cy + ph):
            for x in range(cx, cx + pw):
                r, g, b = px[x, y]
                rs.append(r)
                gs.append(g)
                bs.append(b)
    return (
        int(statistics.median(rs)),
        int(statistics.median(gs)),
        int(statistics.median(bs)),
    )


def strip_background_to_rgba(rgb_img, bg_mode="auto"):
    """Remove solid light or dark background with smooth edge anti-fringing."""
    w, h = rgb_img.size
    br, bg, bb = sample_corner_bg(rgb_img)
    bg_lum = max(br, bg, bb)

    resolved_mode = bg_mode
    if resolved_mode == "auto":
        resolved_mode = "dark" if bg_lum < 96 else "light"

    src = rgb_img.tobytes()
    out = bytearray(w * h * 4)

    if resolved_mode == "light":
        # Remove light/white background and un-premultiply edge fringes
        t_low = 18
        t_high = 52
        span = t_high - t_low
        oi = 0
        for si in range(0, len(src), 3):
            r = src[si]
            g = src[si + 1]
            b = src[si + 2]
            dr = r - br
            if dr < 0:
                dr = -dr
            dg = g - bg
            if dg < 0:
                dg = -dg
            db = b - bb
            if db < 0:
                db = -db
            dist = dr if dr >= dg else dg
            if db > dist:
                dist = db

            if dist <= t_low:
                out[oi] = 0
                out[oi + 1] = 0
                out[oi + 2] = 0
                out[oi + 3] = 0
            elif dist < t_high:
                a_f = (dist - t_low) / span
                inv_a = 1.0 / max(a_f, 0.08)
                # Un-premultiply light background bleed from edge pixels
                nr = int(max(0, min(255, (r - br * (1.0 - a_f)) * inv_a)))
                ng = int(max(0, min(255, (g - bg * (1.0 - a_f)) * inv_a)))
                nb = int(max(0, min(255, (b - bb * (1.0 - a_f)) * inv_a)))
                out[oi] = nr
                out[oi + 1] = ng
                out[oi + 2] = nb
                out[oi + 3] = int(a_f * 255)
            else:
                out[oi] = r
                out[oi + 1] = g
                out[oi + 2] = b
                out[oi + 3] = 255
            oi += 4
    else:
        # Remove dark/black background preserving vibrant additive-style glow edges
        floor = bg_lum + 8
        t_low = 12
        t_high = 62
        span = t_high - t_low
        oi = 0
        for si in range(0, len(src), 3):
            r = src[si]
            g = src[si + 1]
            b = src[si + 2]
            lum = r if r >= g else g
            if b > lum:
                lum = b
            val = lum - floor
            if val <= t_low:
                out[oi] = 0
                out[oi + 1] = 0
                out[oi + 2] = 0
                out[oi + 3] = 0
            elif val < t_high:
                a_f = (val - t_low) / span
                # Boost edge RGB slightly so glow keeps saturation on transparent canvas
                boost = 1.0 / max(a_f, 0.22)
                out[oi] = int(min(255, r * boost * 0.85))
                out[oi + 1] = int(min(255, g * boost * 0.85))
                out[oi + 2] = int(min(255, b * boost * 0.85))
                out[oi + 3] = int(min(255, a_f * 255))
            else:
                out[oi] = r
                out[oi + 1] = g
                out[oi + 2] = b
                out[oi + 3] = int(min(255, val * 1.35))
            oi += 4

    rgba = Image.frombytes("RGBA", (w, h), bytes(out))
    return rgba, resolved_mode, (br, bg, bb)


def dilate_mask(grid, gw, gh, radius):
    """Separable box dilation on a 2D boolean mask flattened into a bytearray."""
    if radius <= 0:
        return grid
    tmp = bytearray(gw * gh)
    for y in range(gh):
        row_off = y * gw
        run = 0
        # Initialize window [0..radius]
        hi0 = min(gw - 1, radius)
        for x in range(0, hi0 + 1):
            run += grid[row_off + x]
        for x in range(gw):
            if run > 0:
                tmp[row_off + x] = 1
            out_l = x - radius
            if out_l >= 0:
                run -= grid[row_off + out_l]
            in_r = x + radius + 1
            if in_r < gw:
                run += grid[row_off + in_r]

    res = bytearray(gw * gh)
    for x in range(gw):
        run = 0
        hi0 = min(gh - 1, radius)
        for y in range(0, hi0 + 1):
            run += tmp[y * gw + x]
        for y in range(gh):
            if run > 0:
                res[y * gw + x] = 1
            out_t = y - radius
            if out_t >= 0:
                run -= tmp[out_t * gw + x]
            in_b = y + radius + 1
            if in_b < gh:
                run += tmp[in_b * gw + x]
    return res


def detect_islands(rgba_img, dilation=3, min_area=400, downscale=4):
    """Detect connected sprite islands and compute pixel-tight bounding boxes."""
    w, h = rgba_img.size
    gw = max(1, w // downscale)
    gh = max(1, h // downscale)

    alpha = rgba_img.getchannel("A")
    small_a = alpha.resize((gw, gh), Image.Resampling.BOX)
    s_bytes = small_a.tobytes()

    mask = bytearray(1 if v > 16 else 0 for v in s_bytes)
    dilated = dilate_mask(mask, gw, gh, dilation)

    visited = bytearray(gw * gh)
    raw_boxes = []
    q = collections.deque()

    for sy in range(gh):
        row_off = sy * gw
        for sx in range(gw):
            idx = row_off + sx
            if not dilated[idx] or visited[idx]:
                continue
            visited[idx] = 1
            q.append((sx, sy))
            min_x = max_x = sx
            min_y = max_y = sy
            while q:
                cx, cy = q.popleft()
                if cx < min_x:
                    min_x = cx
                if cx > max_x:
                    max_x = cx
                if cy < min_y:
                    min_y = cy
                if cy > max_y:
                    max_y = cy

                if cx > 0:
                    ni = cy * gw + (cx - 1)
                    if dilated[ni] and not visited[ni]:
                        visited[ni] = 1
                        q.append((cx - 1, cy))
                if cx + 1 < gw:
                    ni = cy * gw + (cx + 1)
                    if dilated[ni] and not visited[ni]:
                        visited[ni] = 1
                        q.append((cx + 1, cy))
                if cy > 0:
                    ni = (cy - 1) * gw + cx
                    if dilated[ni] and not visited[ni]:
                        visited[ni] = 1
                        q.append((cx, cy - 1))
                if cy + 1 < gh:
                    ni = (cy + 1) * gw + cx
                    if dilated[ni] and not visited[ni]:
                        visited[ni] = 1
                        q.append((cx, cy + 1))

            # Map back to full-res padded window and tighten on exact alpha pixels
            pad = dilation * downscale
            wx0 = max(0, min_x * downscale - pad)
            wy0 = max(0, min_y * downscale - pad)
            wx1 = min(w, (max_x + 1) * downscale + pad)
            wy1 = min(h, (max_y + 1) * downscale + pad)

            sub_a = alpha.crop((wx0, wy0, wx1, wy1))
            bbox = sub_a.getbbox()
            if not bbox:
                continue
            x0 = wx0 + bbox[0]
            y0 = wy0 + bbox[1]
            x1 = wx0 + bbox[2]
            y1 = wy0 + bbox[3]

            bw = x1 - x0
            bh = y1 - y0
            if bw * bh < min_area:
                continue
            # Filter paper-thin border artifacts along image perimeter
            touches_edge = x0 <= 2 or y0 <= 2 or x1 >= w - 2 or y1 >= h - 2
            if touches_edge and (bw < 6 or bh < 6):
                continue
            raw_boxes.append((x0, y0, x1, y1))

    # Deduplicate any overlapping tightened boxes created by dilation windows
    raw_boxes.sort(key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)
    kept = []
    for box in raw_boxes:
        x0, y0, x1, y1 = box
        merged = False
        for i, (kx0, ky0, kx1, ky1) in enumerate(kept):
            ix0 = max(x0, kx0)
            iy0 = max(y0, ky0)
            ix1 = min(x1, kx1)
            iy1 = min(y1, ky1)
            if ix1 > ix0 and iy1 > iy0:
                inter = (ix1 - ix0) * (iy1 - iy0)
                smaller = min((x1 - x0) * (y1 - y0), (kx1 - kx0) * (ky1 - ky0))
                if inter > 0.35 * smaller:
                    kept[i] = (min(x0, kx0), min(y0, ky0), max(x1, kx1), max(y1, ky1))
                    merged = True
                    break
        if not merged:
            kept.append(box)
    return kept


def sort_row_major(boxes):
    """Group bounding boxes into visual horizontal rows, then sort left-to-right."""
    if not boxes:
        return []
    heights = [b[3] - b[1] for b in boxes]
    med_h = statistics.median(heights)
    row_thresh = max(12.0, med_h * 0.55)

    by_y = sorted(boxes, key=lambda b: (b[1] + b[3]) * 0.5)
    rows = []
    for box in by_y:
        cy = (box[1] + box[3]) * 0.5
        if not rows:
            rows.append([box])
            continue
        row_cy = statistics.mean((b[1] + b[3]) * 0.5 for b in rows[-1])
        if abs(cy - row_cy) > row_thresh:
            rows.append([box])
        else:
            rows[-1].append(box)

    ordered = []
    for r_idx, row in enumerate(rows):
        row.sort(key=lambda b: b[0])
        for c_idx, box in enumerate(row):
            ordered.append((r_idx, c_idx, box))
    return ordered


def compute_anchor(crop_rgba, mode="character"):
    """Compute foot-zone horizontal median pivot for characters or center for VFX."""
    cw, ch = crop_rgba.size
    if mode == "vfx":
        return cw // 2, ch // 2

    a_bytes = crop_rgba.getchannel("A").tobytes()
    start_y = int(ch * 0.65)
    xs_bottom = []
    xs_all = []
    max_y = ch - 1

    found_bottom_y = 0
    for y in range(ch):
        row_off = y * cw
        for x in range(cw):
            if a_bytes[row_off + x] > 80:
                if y > found_bottom_y:
                    found_bottom_y = y
                xs_all.append(x)
                if y >= start_y:
                    xs_bottom.append(x)

    anchor_y = found_bottom_y if xs_all else max_y
    if xs_bottom:
        anchor_x = int(round(statistics.median(xs_bottom)))
    elif xs_all:
        anchor_x = int(round(statistics.median(xs_all)))
    else:
        anchor_x = cw // 2
    return anchor_x, anchor_y


def pack_shelf_atlas(frames, padding=2):
    """Pack RGBA frame images tightly using shelf packing."""
    total_area = sum((f["img"].width + padding * 2) * (f["img"].height + padding * 2) for f in frames)
    max_fw = max(f["img"].width + padding * 2 for f in frames)
    target_w = max(max_fw, int(math.ceil(math.sqrt(total_area) * 1.25)))
    target_w = ((target_w + 15) // 16) * 16

    cur_x = padding
    cur_y = padding
    shelf_h = 0
    placements = []
    used_w = 0

    for f in frames:
        fw, fh = f["img"].width, f["img"].height
        if cur_x + fw + padding > target_w and cur_x > padding:
            cur_x = padding
            cur_y += shelf_h + padding
            shelf_h = 0
        placements.append((f, cur_x, cur_y))
        used_w = max(used_w, cur_x + fw + padding)
        cur_x += fw + padding
        shelf_h = max(shelf_h, fh)

    atlas_w = ((used_w + 15) // 16) * 16
    atlas_h = ((cur_y + shelf_h + padding + 15) // 16) * 16
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))

    meta_frames = []
    for idx, (f, px, py) in enumerate(placements):
        atlas.paste(f["img"], (px, py), f["img"])
        meta_frames.append({
            "index": idx,
            "row": f["row"],
            "col": f["col"],
            "x": px,
            "y": py,
            "w": f["img"].width,
            "h": f["img"].height,
            "anchorX": f["anchorX"],
            "anchorY": f["anchorY"],
        })
    return atlas, meta_frames


def process_sheet(args):
    src_path = Path(args.input).resolve()
    if not src_path.exists():
        sys.exit(f"Input not found: {src_path}")

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    raw_bytes = src_path.stat().st_size
    rgb = Image.open(src_path).convert("RGB")
    src_w, src_h = rgb.size

    rgba, resolved_bg, bg_rgb = strip_background_to_rgba(rgb, args.bg)

    if args.grid:
        try:
            g_cols, g_rows = (int(v) for v in args.grid.lower().split("x", 1))
            if g_cols < 1 or g_rows < 1:
                raise ValueError
        except ValueError:
            sys.exit(f"Invalid --grid value '{args.grid}'; expected COLSxROWS (e.g. 5x4)")

        alpha = rgba.getchannel("A")
        ordered = []
        cell_w = src_w / g_cols
        cell_h = src_h / g_rows
        for r_idx in range(g_rows):
            for c_idx in range(g_cols):
                cx0 = int(round(c_idx * cell_w))
                cy0 = int(round(r_idx * cell_h))
                cx1 = int(round((c_idx + 1) * cell_w))
                cy1 = int(round((r_idx + 1) * cell_h))
                cell_a = alpha.crop((cx0, cy0, cx1, cy1))
                bbox = cell_a.getbbox()
                if bbox:
                    box = (cx0 + bbox[0], cy0 + bbox[1], cx0 + bbox[2], cy0 + bbox[3])
                else:
                    box = (cx0, cy0, cx1, cy1)
                ordered.append((r_idx, c_idx, box))
        # Preserve consistent cell pivot offsets for grid-sliced VFX/frames
        heights = [int(round(cell_h))]
        med_h = heights[0]
    else:
        boxes = detect_islands(rgba, dilation=args.dilation, min_area=args.min_area)
        if not boxes:
            sys.exit(f"No sprite frames detected in {src_path} (bg={resolved_bg} {bg_rgb})")
        ordered = sort_row_major(boxes)
        heights = [b[3] - b[1] for _, _, b in ordered]
        med_h = statistics.median(heights)

    # CRITICAL: apply ONE uniform scale factor across every frame so weapon swings
    # never shrink the character's torso/head proportions!
    if args.target_height and args.target_height > 0:
        scale_factor = args.target_height / max(1.0, med_h)
    else:
        scale_factor = 1.0

    # Clamp very wide VFX or tiny sub-effects sensibly
    if scale_factor > 1.0:
        scale_factor = 1.0

    frames = []
    for r_idx, c_idx, (x0, y0, x1, y1) in ordered:
        crop = rgba.crop((x0, y0, x1, y1))
        if scale_factor < 0.999:
            nw = max(1, int(round(crop.width * scale_factor)))
            nh = max(1, int(round(crop.height * scale_factor)))
            crop = crop.resize((nw, nh), Image.Resampling.LANCZOS)
        ax, ay = compute_anchor(crop, mode=args.mode)
        frames.append({
            "row": r_idx,
            "col": c_idx,
            "img": crop,
            "anchorX": ax,
            "anchorY": ay,
        })

    atlas, meta_frames = pack_shelf_atlas(frames, padding=args.padding)
    atlas_path = out_dir / f"{args.name}_atlas.webp"
    manifest_path = out_dir / f"{args.name}_atlas.json"

    atlas.save(atlas_path, format="WEBP", quality=92, method=4)
    webp_bytes = atlas_path.stat().st_size
    vram_mb = round((atlas.width * atlas.height * 4) / (1024 * 1024), 2)
    raw_vram_mb = round((src_w * src_h * 4) / (1024 * 1024), 2)

    row_counts = {}
    for f in meta_frames:
        row_counts[f["row"]] = row_counts.get(f["row"], 0) + 1

    manifest = {
        "name": args.name,
        "mode": args.mode,
        "bgMode": resolved_bg,
        "bgSampleRGB": list(bg_rgb),
        "sourceSize": [src_w, src_h],
        "sourceBytes": raw_bytes,
        "sourceVramMB": raw_vram_mb,
        "atlasFile": atlas_path.name,
        "atlasWidth": atlas.width,
        "atlasHeight": atlas.height,
        "webpBytes": webp_bytes,
        "atlasVramMB": vram_mb,
        "scaleFactor": round(scale_factor, 4),
        "medianRawHeight": round(med_h, 1),
        "rowCounts": [row_counts[k] for k in sorted(row_counts)],
        "frameCount": len(meta_frames),
        "frames": meta_frames,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    summary = {
        "name": args.name,
        "mode": args.mode,
        "bgMode": resolved_bg,
        "sourceSize": [src_w, src_h],
        "atlasWidth": atlas.width,
        "atlasHeight": atlas.height,
        "frameCount": len(meta_frames),
        "rowCounts": manifest["rowCounts"],
        "rawBytes": raw_bytes,
        "webpBytes": webp_bytes,
        "rawVramMB": raw_vram_mb,
        "vramMB": vram_mb,
        "atlasPath": str(atlas_path),
        "manifestPath": str(manifest_path),
    }
    print(json.dumps(summary, indent=2))


def main():
    parser = argparse.ArgumentParser(
        description="Slice AI/hand-drawn sprite sheets into aligned WebP texture atlases."
    )
    parser.add_argument("input", help="Path to source sprite sheet image (PNG/JPG/WebP)")
    parser.add_argument("--out-dir", required=True, help="Output directory for atlas + manifest")
    parser.add_argument("--name", required=True, help="Base asset name (e.g., brass_div)")
    parser.add_argument("--mode", choices=["character", "vfx"], default="character")
    parser.add_argument("--bg", choices=["auto", "light", "dark"], default="auto")
    parser.add_argument(
        "--grid",
        default="",
        help="Optional deterministic grid cut (e.g. 5x4) instead of connected-island detection",
    )
    parser.add_argument(
        "--target-height",
        type=float,
        default=0,
        help="Uniform scale target based on median frame height (0 = keep original size)",
    )
    parser.add_argument("--padding", type=int, default=2, help="Transparent padding around each frame")
    parser.add_argument(
        "--dilation",
        type=int,
        default=3,
        help="Dilation radius on 1/4-res mask to group detached blades/sparks with their frame",
    )
    parser.add_argument("--min-area", type=int, default=400, help="Discard islands smaller than area px^2")
    args = parser.parse_args()
    process_sheet(args)


if __name__ == "__main__":
    main()
