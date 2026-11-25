#!/usr/bin/env python3
"""Reference-image color matching for talking-head footage using ffmpeg signalstats."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


def sample_stats(media_path: Path, is_video: bool) -> dict[str, float]:
    cmd = ["ffmpeg", "-v", "info"]
    if is_video:
        cmd += ["-ss", "1.0"]
    cmd += [
        "-i", str(media_path),
        "-vf", "scale=480:-2,signalstats,metadata=mode=print:file=-",
        "-frames:v", "1",
        "-f", "null", "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    blob = proc.stdout + "\n" + proc.stderr

    keys = ("YAVG", "YLOW", "YHIGH", "UAVG", "VAVG", "SATAVG")
    stats: dict[str, float] = {}
    for k in keys:
        m = re.search(rf"lavfi\.signalstats\.{k}=([0-9.\-]+)", blob)
        if m:
            stats[k] = float(m.group(1))
    if "YAVG" not in stats:
        raise RuntimeError(f"Failed to read signalstats from {media_path}")
    return stats


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def compute_color_filter(source: Path, reference: Path, strength: float = 0.72) -> dict:
    ref_is_video = reference.suffix.lower() in {".mp4", ".mov", ".mkv", ".webm", ".m4v"}
    src_stats = sample_stats(source, is_video=True)
    ref_stats = sample_stats(reference, is_video=ref_is_video)

    # Luminance & contrast matching (clamped to keep skin tones natural)
    y_diff = (ref_stats["YAVG"] - src_stats["YAVG"]) / 255.0
    brightness = clamp(y_diff * 0.45 * strength, -0.10, 0.10)
    gamma = clamp(1.0 + y_diff * 0.55 * strength, 0.88, 1.15)

    src_span = max(25.0, src_stats.get("YHIGH", 220.0) - src_stats.get("YLOW", 30.0))
    ref_span = max(25.0, ref_stats.get("YHIGH", 220.0) - ref_stats.get("YLOW", 30.0))
    contrast_ratio = ref_span / src_span
    contrast = clamp(1.0 + (contrast_ratio - 1.0) * 0.5 * strength, 0.94, 1.16)

    # Saturation matching
    src_sat = max(8.0, src_stats.get("SATAVG", 30.0))
    ref_sat = max(8.0, ref_stats.get("SATAVG", 30.0))
    sat_ratio = ref_sat / src_sat
    saturation = clamp(1.0 + (sat_ratio - 1.0) * 0.45 * strength, 0.88, 1.22)

    # Color temperature / tint via U/V chroma deltas
    # U ~ Blue-Yellow axis, V ~ Red-Cyan axis
    u_diff = (ref_stats.get("UAVG", 128.0) - src_stats.get("UAVG", 128.0)) / 128.0
    v_diff = (ref_stats.get("VAVG", 128.0) - src_stats.get("VAVG", 128.0)) / 128.0
    rm = clamp(v_diff * 0.65 * strength, -0.07, 0.07)
    bm = clamp(u_diff * 0.65 * strength, -0.07, 0.07)
    gm = clamp(-(rm + bm) * 0.25, -0.04, 0.04)

    vf = (
        f"eq=brightness={brightness:.3f}:contrast={contrast:.3f}:"
        f"saturation={saturation:.3f}:gamma={gamma:.3f},"
        f"colorbalance=rm={rm:.3f}:gm={gm:.3f}:bm={bm:.3f}:"
        f"rh={rm * 0.8:.3f}:gh={gm * 0.8:.3f}:bh={bm * 0.8:.3f}"
    )

    return {
        "source": str(source),
        "reference": str(reference),
        "strength": strength,
        "source_stats": src_stats,
        "reference_stats": ref_stats,
        "params": {
            "brightness": round(brightness, 4),
            "contrast": round(contrast, 4),
            "saturation": round(saturation, 4),
            "gamma": round(gamma, 4),
            "rm": round(rm, 4),
            "gm": round(gm, 4),
            "bm": round(bm, 4),
        },
        "vf": vf,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Compute ffmpeg color-match filter from a reference image")
    parser.add_argument("source", type=Path, help="Source talking-head video")
    parser.add_argument("--ref", type=Path, required=True, help="Reference color-graded image or video")
    parser.add_argument("--strength", type=float, default=0.72, help="Match intensity 0.0..1.0 (default: 0.72)")
    args = parser.parse_args()

    result = compute_color_filter(args.source.expanduser().resolve(), args.ref.expanduser().resolve(), args.strength)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
