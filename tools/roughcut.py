#!/usr/bin/env python3
"""Waveform-based talking-head breath/silence rough-cut tool.

Follows production breath-cut rules:
- Preserve natural pauses <= 0.35s untouched.
- Lead-in padding before first speech: 0.15s; trail-out after last speech: 0.20s.
- Compress longer pauses by semantic length:
  * 0.35s - 0.90s -> ~0.40s (clause / comma pause)
  * 0.90s - 1.80s -> ~0.55s (sentence break)
  * > 1.80s       -> ~0.70s (paragraph shift)
- Hard cuts on video, subtle 10ms audio cross-edge anti-click without destructive EQ/denoise.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    )
    return float(out.strip())


def detect_silences(path: Path, noise_db: float, min_silence: float) -> list[tuple[float, float]]:
    cmd = [
        "ffmpeg", "-v", "info", "-i", str(path),
        "-af", f"silencedetect=noise={noise_db}dB:d={min_silence}",
        "-f", "null", "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    log = proc.stderr

    silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in log.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.\-]+)", line)
        if m_start:
            cur_start = max(0.0, float(m_start.group(1)))
            continue
        m_end = re.search(r"silence_end:\s*([0-9.\-]+)", line)
        if m_end and cur_start is not None:
            silences.append((cur_start, float(m_end.group(1))))
            cur_start = None
    return silences


def build_keep_segments(
    duration: float,
    silences: list[tuple[float, float]],
    lead_in: float = 0.15,
    trail_out: float = 0.20,
    pause_short: float = 0.40,
    pause_sentence: float = 0.55,
    pause_paragraph: float = 0.70,
) -> list[dict]:
    if not silences:
        return [{"start": 0.0, "end": round(duration, 4), "reason": "full_clip"}]

    # Convert silence list into raw speech spans
    speech: list[tuple[float, float]] = []
    cursor = 0.0
    for s_start, s_end in silences:
        if s_start > cursor + 0.05:
            speech.append((cursor, s_start))
        cursor = max(cursor, s_end)
    if duration > cursor + 0.05:
        speech.append((cursor, duration))

    if not speech:
        return [{"start": 0.0, "end": round(duration, 4), "reason": "no_speech_detected"}]

    # Build kept spans with calibrated breathing pauses between consecutive speech blocks
    raw_keeps: list[tuple[float, float, str]] = []
    for idx, (sp_start, sp_end) in enumerate(speech):
        seg_start = max(0.0, sp_start - lead_in) if idx == 0 else sp_start
        seg_end = min(duration, sp_end + trail_out) if idx == len(speech) - 1 else sp_end

        if idx > 0:
            prev_end = speech[idx - 1][1]
            gap = sp_start - prev_end
            if gap <= 0.35:
                # Natural pause <= 0.35s: keep whole gap intact
                raw_keeps.append((prev_end, sp_start, "natural_pause"))
            else:
                if gap <= 0.90:
                    target = pause_short
                    kind = "clause_pause"
                elif gap <= 1.80:
                    target = pause_sentence
                    kind = "sentence_pause"
                else:
                    target = pause_paragraph
                    kind = "paragraph_pause"
                # Keep tail resonance (~55%) + breath lead-in (~45%)
                tail_keep = min(gap * 0.5, target * 0.55)
                head_keep = min(gap - tail_keep, target - tail_keep)
                if tail_keep > 0.01:
                    raw_keeps.append((prev_end, prev_end + tail_keep, f"{kind}_tail"))
                if head_keep > 0.01:
                    raw_keeps.append((sp_start - head_keep, sp_start, f"{kind}_lead"))

        raw_keeps.append((seg_start, seg_end, "speech"))

    # Merge contiguous/overlapping ranges cleanly
    merged: list[dict] = []
    for st, en, reason in raw_keeps:
        st = max(0.0, min(duration, st))
        en = max(st, min(duration, en))
        if en - st < 0.02:
            continue
        if merged and st <= merged[-1]["end"] + 0.03:
            merged[-1]["end"] = round(max(merged[-1]["end"], en), 4)
        else:
            merged.append({"start": round(st, 4), "end": round(en, 4), "reason": reason})

    return merged


def render_roughcut(input_video: Path, output_video: Path, segments: list[dict]) -> None:
    if len(segments) == 1:
        seg = segments[0]
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-ss", str(seg["start"]), "-to", str(seg["end"]),
                "-i", str(input_video),
                "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k",
                str(output_video),
            ],
            check=True,
        )
        return

    filters = []
    concat_inputs = []
    for i, seg in enumerate(segments):
        st, en = seg["start"], seg["end"]
        dur = max(0.04, en - st)
        fade = min(0.012, dur / 4.0)
        filters.append(
            f"[0:v]trim=start={st}:end={en},setpts=PTS-STARTPTS[v{i}];"
            f"[0:a]atrim=start={st}:end={en},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fade:.4f},afade=t=out:st={max(0.0, dur - fade):.4f}:d={fade:.4f}[a{i}]"
        )
        concat_inputs.append(f"[v{i}][a{i}]")

    fc = ";".join(filters) + f";{''.join(concat_inputs)}concat=n={len(segments)}:v=1:a=1[outv][outa]"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(input_video),
            "-filter_complex", fc,
            "-map", "[outv]", "-map", "[outa]",
            "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k",
            str(output_video),
        ],
        check=True,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Waveform-accurate talking-head rough-cut")
    parser.add_argument("input", type=Path, help="Input talking-head video")
    parser.add_argument("--out", type=Path, required=True, help="Output rough-cut MP4")
    parser.add_argument("--report", type=Path, default=None, help="Optional JSON report path")
    parser.add_argument("--noise-db", type=float, default=-32.0, help="Silence threshold in dB (default: -32)")
    parser.add_argument("--min-silence", type=float, default=0.35, help="Min silence duration to consider (default: 0.35s)")
    parser.add_argument("--lead-in", type=float, default=0.15)
    parser.add_argument("--trail-out", type=float, default=0.20)
    parser.add_argument("--pause-short", type=float, default=0.40)
    parser.add_argument("--pause-sentence", type=float, default=0.55)
    parser.add_argument("--pause-paragraph", type=float, default=0.70)
    args = parser.parse_args()

    inp = args.input.expanduser().resolve()
    out = args.out.expanduser().resolve()
    out.parent.mkdir(parents=True, exist_ok=True)

    orig_dur = probe_duration(inp)
    silences = detect_silences(inp, args.noise_db, args.min_silence)
    segments = build_keep_segments(
        orig_dur,
        silences,
        lead_in=args.lead_in,
        trail_out=args.trail_out,
        pause_short=args.pause_short,
        pause_sentence=args.pause_sentence,
        pause_paragraph=args.pause_paragraph,
    )
    render_roughcut(inp, out, segments)
    new_dur = probe_duration(out)

    # Map original timestamps to new timeline offsets
    timeline_map = []
    cur = 0.0
    for seg in segments:
        d = seg["end"] - seg["start"]
        timeline_map.append({
            "src_start": seg["start"],
            "src_end": seg["end"],
            "dst_start": round(cur, 4),
            "dst_end": round(cur + d, 4),
        })
        cur += d

    report = {
        "input": str(inp),
        "output": str(out),
        "original_duration": round(orig_dur, 3),
        "roughcut_duration": round(new_dur, 3),
        "saved_seconds": round(max(0.0, orig_dur - new_dur), 3),
        "detected_silences": len(silences),
        "kept_segments": len(segments),
        "params": {
            "noise_db": args.noise_db,
            "min_silence": args.min_silence,
            "lead_in": args.lead_in,
            "trail_out": args.trail_out,
            "pause_short": args.pause_short,
            "pause_sentence": args.pause_sentence,
            "pause_paragraph": args.pause_paragraph,
        },
        "timeline_map": timeline_map,
    }
    report_path = args.report or out.with_suffix(".roughcut.json")
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "timeline_map"}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
