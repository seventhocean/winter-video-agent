#!/usr/bin/env python3
"""Transcribe a prepared clip using local whisper-cli, or fall back to contact-sheet sampling."""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path


def find_whisper_model() -> Path | None:
    search_roots = [
        Path.home() / ".cache" / "whisper",
        Path.home() / "Library" / "Caches" / "whisper",
        Path("/opt/homebrew/share/whisper-cpp"),
        Path("/usr/local/share/whisper-cpp"),
    ]
    for root in search_roots:
        if not root.exists():
            continue
        for pat in ("ggml-large*.bin", "ggml-medium*.bin", "ggml-small*.bin", "ggml-base*.bin", "ggml-*.bin"):
            matches = sorted(root.rglob(pat))
            if matches:
                return matches[0]
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract audio and transcribe with whisper-cli")
    parser.add_argument("video", type=Path, help="Input video file")
    parser.add_argument("--out", type=Path, required=True, help="Output JSON path")
    parser.add_argument("--model", type=Path, default=None, help="Optional ggml whisper model path")
    parser.add_argument("--lang", default="zh", help="Language code (default: zh)")
    args = parser.parse_args()

    whisper_bin = shutil.which("whisper-cli")
    model = args.model or find_whisper_model()

    if not whisper_bin or not model or not model.exists():
        print(
            json.dumps(
                {
                    "status": "no_model",
                    "whisper_cli": whisper_bin,
                    "model": str(model) if model else None,
                    "hint": "Install a ggml model (e.g. ~/.cache/whisper/ggml-medium.bin) or read burned-in captions via contact sheet.",
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        return 2

    wav_path = args.out.with_suffix(".16k.wav")
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(args.video),
            "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le",
            str(wav_path),
        ],
        check=True,
    )

    out_prefix = args.out.with_suffix("")
    dtw_preset = None
    name_low = model.name.lower()
    for preset in ("large-v3-turbo", "large-v3", "large-v2", "medium", "small", "base", "tiny"):
        if preset in name_low:
            dtw_preset = preset
            break
    cmd = [
        whisper_bin,
        "-m", str(model),
        "-l", args.lang,
        "-f", str(wav_path),
        "-ojf",
        "-of", str(out_prefix),
    ]
    if dtw_preset:
        # Disable flash-attn so whisper-cli actually computes true DTW token timestamps
        cmd += ["-nfa", "-dtw", dtw_preset]
    subprocess.run(cmd, check=True)
    wav_path.unlink(missing_ok=True)
    print(f"Transcript written to {out_prefix}.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
