#!/usr/bin/env python3
"""Winter Video Agent v2.1 — streamlined CLI for external talking-head projects."""
import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
STUDIO_DIR = REPO_ROOT / "studio"
SFX_SOURCE_DIR = REPO_ROOT / "video-shotcraft" / "template" / "public" / "audio"
BGM_SOURCE_DIR = REPO_ROOT / "video-shotcraft" / "assets" / "audio" / "bgm"
SHARED_NODE_MODULES = Path.home() / "Library" / "Caches" / "WinterVideoAgent" / "talkcraft-9141036" / "node_modules"

STANDARD_SFX = [
    "swoosh-quick.mp3",
    "whoosh-fast.mp3",
    "pop.mp3",
    "transition-snap.mp3",
    "transition-soft.mp3",
    "click-camera.mp3",
    "sparkle.mp3",
    "impact-cine.mp3",
    "keyboard.mp3",
]

BGM_PRESETS = {
    "tech-house": "bgm-tech-house.mp3",
    "cat-walk": "cat-walk.mp3",
    "house-vibez": "house-vibez.mp3",
    "hiphop": "tonight-hiphop.mp3",
    "nba": "g-eazy-nba-type.mp3",
}


def run(cmd: list[str], cwd: Path | None = None) -> None:
    subprocess.run(cmd, cwd=str(cwd) if cwd else None, check=True)


def probe_video(path: Path) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-select_streams", "v:0",
            "-show_entries", "stream=width,height,r_frame_rate:format=duration",
            "-of", "json",
            str(path),
        ],
        text=True,
    )
    data = json.loads(out)
    stream = data["streams"][0]
    num, den = (int(x) for x in stream["r_frame_rate"].split("/"))
    return {
        "width": int(stream["width"]),
        "height": int(stream["height"]),
        "fps": round(num / den, 3),
        "duration": float(data["format"]["duration"]),
    }


def ensure_remotion_workspace(project_dir: Path) -> Path:
    work = project_dir / "work" / "remotion"
    (work / "src").mkdir(parents=True, exist_ok=True)
    (work / "public" / "assets").mkdir(parents=True, exist_ok=True)
    (work / "public" / "sfx").mkdir(parents=True, exist_ok=True)
    (work / "public" / "bgm").mkdir(parents=True, exist_ok=True)

    nm = work / "node_modules"
    if not nm.exists() and not nm.is_symlink():
        if not SHARED_NODE_MODULES.exists():
            raise RuntimeError(
                f"Shared Remotion cache not found at {SHARED_NODE_MODULES}. "
                "Install studio/package.json dependencies there first."
            )
        nm.symlink_to(SHARED_NODE_MODULES)

    src_dir = work / "src"
    for item in ("design-system", "scenes", "audio", "runner"):
        dst = src_dir / item
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(STUDIO_DIR / item, dst)

    shutil.copy2(STUDIO_DIR / "index.ts", src_dir / "index.ts")
    shutil.copy2(STUDIO_DIR / "package.json", work / "package.json")
    shutil.copy2(STUDIO_DIR / "tsconfig.json", work / "tsconfig.json")

    timeline_src = project_dir / "timeline.json"
    if timeline_src.exists():
        shutil.copy2(timeline_src, src_dir / "timeline.json")

    custom_scenes = project_dir / "custom_scenes"
    custom_dst = src_dir / "custom_scenes"
    if custom_dst.exists():
        shutil.rmtree(custom_dst)
    if custom_scenes.exists():
        shutil.copytree(custom_scenes, custom_dst)

    sfx_dst = work / "public" / "sfx"
    for name in STANDARD_SFX:
        src = SFX_SOURCE_DIR / name
        dst = sfx_dst / name
        if src.exists() and not dst.exists():
            shutil.copy2(src, dst)

    return work


def resolve_bgm(bgm_arg: str, work: Path) -> str | None:
    if not bgm_arg:
        return None
    if bgm_arg in BGM_PRESETS:
        src = BGM_SOURCE_DIR / BGM_PRESETS[bgm_arg]
    else:
        src = Path(bgm_arg).expanduser().resolve()
    if not src.exists():
        raise FileNotFoundError(f"BGM file not found: {src}")
    dst = work / "public" / "bgm" / src.name
    shutil.copy2(src, dst)
    return f"bgm/{src.name}"


def cmd_init(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    if REPO_ROOT in project_dir.parents or project_dir == REPO_ROOT:
        raise RuntimeError("Project directory must be outside the winter-video-agent repository.")

    source = Path(args.source).expanduser().resolve()
    if not source.exists():
        raise FileNotFoundError(f"Source video not found: {source}")

    project_dir.mkdir(parents=True, exist_ok=True)
    (project_dir / "out").mkdir(exist_ok=True)
    work = ensure_remotion_workspace(project_dir)

    meta = probe_video(source)
    w, h = meta["width"], meta["height"]
    aspect = w / h

    vf_parts: list[str] = []
    if aspect < 1.7:
        crop_h = int(round(w * 9 / 16))
        crop_h -= crop_h % 2
        crop_y = args.crop_y if args.crop_y is not None else max(0, int((h - crop_h) * 0.30))
        vf_parts.append(f"crop={w}:{crop_h}:0:{crop_y}")
    vf_parts.append("scale=1920:1080")

    color_info = None
    if args.color_ref:
        sys.path.insert(0, str(REPO_ROOT / "tools"))
        from color_match import compute_color_filter

        color_info = compute_color_filter(
            source,
            Path(args.color_ref).expanduser().resolve(),
            strength=args.color_strength,
        )
        vf_parts.append(color_info["vf"])

    vf = ",".join(vf_parts)

    clip_out = work / "public" / "assets" / "source.mp4"
    ff_cmd = ["ffmpeg", "-y", "-v", "error", "-ss", str(args.start)]
    if args.duration:
        ff_cmd += ["-t", str(args.duration)]
    ff_cmd += [
        "-i", str(source),
        "-vf", vf,
        "-r", "30",
        "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        str(clip_out),
    ]
    run(ff_cmd)

    bgm_rel = resolve_bgm(args.bgm, work) if args.bgm else None

    clip_meta = probe_video(clip_out)
    duration_frames = int(round(clip_meta["duration"] * 30))

    project_json = {
        "schema_version": 2.1,
        "workflow": "talking-head-v2",
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "source": {
            "original_path": str(source),
            "start": args.start,
            "duration": clip_meta["duration"],
            "vf": vf,
            "color_match": color_info["params"] if color_info else None,
        },
        "video": {
            "width": 1920,
            "height": 1080,
            "fps": 30,
            "durationInFrames": duration_frames,
        },
        "bgm": bgm_rel,
        "mattes": {},
    }
    (project_dir / "project.json").write_text(
        json.dumps(project_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    timeline_path = project_dir / "timeline.json"
    if not timeline_path.exists():
        starter = {
            "fps": 30,
            "width": 1920,
            "height": 1080,
            "durationInFrames": duration_frames,
            "sourceVideo": "assets/source.mp4",
            "bgm": {"src": bgm_rel, "volume": 0.11, "fadeInFrames": 24, "fadeOutFrames": 36} if bgm_rel else None,
            "subtitleHighlights": [],
            "segments": [],
            "subtitles": [],
            "sfx": [],
        }
        timeline_path.write_text(
            json.dumps(starter, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )

    print(f"Initialized v2.1 project: {project_dir}")
    print(f"Prepared 16:9 clip: {clip_out} ({clip_meta['duration']:.2f}s, {duration_frames} frames)")
    if color_info:
        print(f"Applied reference color match: {color_info['params']}")
    if bgm_rel:
        print(f"Attached BGM: {bgm_rel}")
    return 0


def cmd_roughcut(args: argparse.Namespace) -> int:
    out = Path(args.out).expanduser().resolve()
    cmd = [
        sys.executable, "-B", str(REPO_ROOT / "tools" / "roughcut.py"),
        str(Path(args.input).expanduser().resolve()),
        "--out", str(out),
        "--noise-db", str(args.noise_db),
        "--min-silence", str(args.min_silence),
    ]
    run(cmd)
    return 0


def cmd_matte(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = ensure_remotion_workspace(project_dir)
    source_clip = work / "public" / "assets" / "source.mp4"
    if not source_clip.exists():
        raise FileNotFoundError(f"Prepared source clip not found: {source_clip}")

    matte_dir = work / "public" / "assets" / "mattes" / args.id
    if matte_dir.exists():
        shutil.rmtree(matte_dir)
    matte_dir.mkdir(parents=True, exist_ok=True)

    seg_mp4 = matte_dir / "src.mp4"
    mask_mp4 = matte_dir / "mask.mp4"

    run([
        "ffmpeg", "-y", "-v", "error",
        "-ss", str(args.start), "-t", str(args.duration),
        "-i", str(source_clip),
        "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
        str(seg_mp4),
    ])

    run(["swift", str(REPO_ROOT / "tools" / "matte.swift"), str(seg_mp4), str(mask_mp4)])

    scale_h = args.scale
    scale_w = int(round(scale_h * 16 / 9))
    scale_w -= scale_w % 2
    run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(seg_mp4), "-i", str(mask_mp4),
        "-filter_complex", f"[1:v]format=gray[m];[0:v][m]alphamerge,scale={scale_w}:{scale_h}",
        "-start_number", "0",
        str(matte_dir / "frame_%04d.png"),
    ])

    frame_count = len(list(matte_dir.glob("frame_*.png")))
    mask_mp4.unlink(missing_ok=True)

    proj_path = project_dir / "project.json"
    if proj_path.exists():
        proj = json.loads(proj_path.read_text(encoding="utf-8"))
        proj.setdefault("mattes", {})[args.id] = {
            "start": args.start,
            "duration": args.duration,
            "frames": frame_count,
            "assetDir": f"assets/mattes/{args.id}",
        }
        proj_path.write_text(json.dumps(proj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Generated alpha person matte '{args.id}': {frame_count} PNG frames ({scale_w}x{scale_h}) in {matte_dir}")
    return 0


def cmd_preview(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = ensure_remotion_workspace(project_dir)
    out = Path(args.out).expanduser().resolve() if args.out else project_dir / "out" / f"still-f{args.frame}.png"
    out.parent.mkdir(parents=True, exist_ok=True)

    run(
        [
            str(work / "node_modules" / ".bin" / "remotion"),
            "still", "src/index.ts", "WinterStudioVideo", str(out),
            f"--frame={args.frame}",
        ],
        cwd=work,
    )
    print(f"Preview frame saved: {out}")
    return 0


def cmd_render(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = ensure_remotion_workspace(project_dir)
    out = Path(args.out).expanduser().resolve() if args.out else project_dir / "out" / "final.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)

    run(
        [
            str(work / "node_modules" / ".bin" / "remotion"),
            "render", "src/index.ts", "WinterStudioVideo", str(out),
            "--codec=h264", "--crf=18", f"--concurrency={args.concurrency}",
        ],
        cwd=work,
    )

    # Auto-generate 4x3 contact sheet + mobile 480w readability check
    meta = probe_video(out)
    total_frames = max(12, int(round(meta["duration"] * meta["fps"])))
    step = max(1, total_frames // 12)
    picks = "+".join(f"eq(n,{min(total_frames - 1, i * step + step // 2)})" for i in range(12))
    sheet = out.with_name(f"{out.stem}-contact-sheet.jpg")
    run([
        "ffmpeg", "-y", "-v", "error", "-i", str(out),
        "-vf", f"select='{picks}',scale=640:-1,tile=4x3",
        "-fps_mode", "vfr", "-frames:v", "1",
        str(sheet),
    ])

    mobile_check = out.with_name(f"{out.stem}-mobile-480w.jpg")
    run([
        "ffmpeg", "-y", "-v", "error", "-i", str(out),
        "-vf", f"select='eq(n,{total_frames // 4})+eq(n,{total_frames // 2})+eq(n,{3 * total_frames // 4})',scale=480:-1,tile=3x1",
        "-fps_mode", "vfr", "-frames:v", "1",
        str(mobile_check),
    ])

    print(f"Rendered video: {out} ({meta['duration']:.2f}s)")
    print(f"QA contact sheet: {sheet}")
    print(f"Mobile 480w readability check: {mobile_check}")
    return 0


def cmd_inspect(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    proj = json.loads((project_dir / "project.json").read_text(encoding="utf-8"))
    tl = json.loads((project_dir / "timeline.json").read_text(encoding="utf-8"))
    summary = {
        "project": str(project_dir),
        "video": proj.get("video"),
        "bgm": proj.get("bgm"),
        "color_match": proj.get("source", {}).get("color_match"),
        "mattes": proj.get("mattes", {}),
        "segments": len(tl.get("segments", [])),
        "subtitles": len(tl.get("subtitles", [])),
        "sfx": len(tl.get("sfx", [])),
        "outputs": sorted(str(p.name) for p in (project_dir / "out").glob("*")),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Winter Video Agent v2.1 CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("init", help="Initialize external project and prepare 16:9 clip")
    p_init.add_argument("project", help="External project directory path")
    p_init.add_argument("--source", required=True, help="Source video path")
    p_init.add_argument("--start", type=float, default=0.0, help="Start time in seconds")
    p_init.add_argument("--duration", type=float, default=None, help="Duration in seconds")
    p_init.add_argument("--crop-y", type=int, default=None, help="Optional vertical crop offset for 4:3 sources")
    p_init.add_argument("--color-ref", default=None, help="Reference image/video path for auto color matching")
    p_init.add_argument("--color-strength", type=float, default=0.72, help="Color match intensity 0..1")
    p_init.add_argument(
        "--bgm",
        default=None,
        help=f"BGM preset ({', '.join(BGM_PRESETS.keys())}) or custom audio file path",
    )
    p_init.set_defaults(func=cmd_init)

    p_rc = sub.add_parser("roughcut", help="Waveform-based talking-head breath/silence rough-cut")
    p_rc.add_argument("input", help="Raw talking-head video")
    p_rc.add_argument("--out", required=True, help="Output rough-cut MP4")
    p_rc.add_argument("--noise-db", type=float, default=-32.0)
    p_rc.add_argument("--min-silence", type=float, default=0.35)
    p_rc.set_defaults(func=cmd_roughcut)

    p_matte = sub.add_parser("matte", help="Generate Apple Silicon Vision person foreground alpha PNGs")
    p_matte.add_argument("project", help="External project directory path")
    p_matte.add_argument("--id", required=True, help="Matte segment identifier")
    p_matte.add_argument("--start", type=float, required=True, help="Start offset inside prepared source.mp4")
    p_matte.add_argument("--duration", type=float, required=True, help="Duration in seconds")
    p_matte.add_argument("--scale", type=int, default=720, help="Output height (720 for full-frame, 540 for corner cutout)")
    p_matte.set_defaults(func=cmd_matte)

    p_prev = sub.add_parser("preview", help="Render a single still frame for quick inspection")
    p_prev.add_argument("project", help="External project directory path")
    p_prev.add_argument("--frame", type=int, required=True, help="Frame index")
    p_prev.add_argument("--out", default=None, help="Optional output PNG path")
    p_prev.set_defaults(func=cmd_preview)

    p_ren = sub.add_parser("render", help="Render full 1080p MP4, 4x3 contact sheet, and 480w mobile check")
    p_ren.add_argument("project", help="External project directory path")
    p_ren.add_argument("--out", default=None, help="Optional output MP4 path")
    p_ren.add_argument("--concurrency", type=int, default=4, help="Remotion render concurrency")
    p_ren.set_defaults(func=cmd_render)

    p_ins = sub.add_parser("inspect", help="Inspect external project state")
    p_ins.add_argument("project", help="External project directory path")
    p_ins.set_defaults(func=cmd_inspect)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
