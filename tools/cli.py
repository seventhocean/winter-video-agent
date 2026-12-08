#!/usr/bin/env python3
"""Winter Video Agent v2.5 — streamlined CLI for external talking-head projects."""
import argparse
import copy
import json
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
STUDIO_DIR = REPO_ROOT / "studio"
SFX_SOURCE_DIR = STUDIO_DIR / "assets" / "sfx"
BGM_SOURCE_DIR = STUDIO_DIR / "assets" / "bgm"
REPO_NODE_MODULES = REPO_ROOT / "node_modules"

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


def probe_media_dimensions(path: Path, cache: dict[str, tuple[int, int] | None]) -> tuple[int, int] | None:
    key = str(path)
    if key in cache:
        return cache[key]
    if not path.exists():
        cache[key] = None
        return None
    try:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error",
                "-select_streams", "v:0",
                "-show_entries", "stream=width,height",
                "-of", "json",
                str(path),
            ],
            text=True,
        )
        streams = json.loads(out).get("streams", [])
        if not streams:
            cache[key] = None
            return None
        w, h = int(streams[0]["width"]), int(streams[0]["height"])
        res = (w, h) if w > 0 and h > 0 else None
        cache[key] = res
        return res
    except Exception:
        cache[key] = None
        return None


def enrich_and_audit_timeline(timeline: dict, public_dir: Path) -> tuple[dict, list[dict]]:
    """Auto-inject exact mediaAspect ratios from local assets and audit layout quality."""
    enriched = copy.deepcopy(timeline)
    cache: dict[str, tuple[int, int] | None] = {}
    warnings: list[dict] = []

    for idx, seg in enumerate(enriched.get("segments", [])):
        stype = seg.get("type", "")
        props = seg.get("props") or {}
        seg_from = seg.get("from", 0)
        tag = f"seg#{idx} ({stype} @f{seg_from})"

        if stype in ("annotated-zoom-stage", "broll-stage"):
            src = props.get("mediaSrc")
            if src:
                dims = probe_media_dimensions(public_dir / src, cache)
                if dims is None:
                    warnings.append({"level": "ERROR", "code": "MISSING_MEDIA", "where": tag, "msg": f"Missing mediaSrc: {src}"})
                else:
                    aspect = round(dims[0] / dims[1], 4)
                    if not props.get("mediaAspect"):
                        props["mediaAspect"] = aspect
                    if props.get("fit") == "cover":
                        warnings.append({
                            "level": "WARN",
                            "code": "CROPPING_RISK",
                            "where": tag,
                            "msg": f"{src} ({dims[0]}x{dims[1]}, ratio={aspect:.2f}) uses fit='cover'; prefer fit='contain' so exact-aspect window shows 100% without cropping edges.",
                        })
                    if stype == "annotated-zoom-stage":
                        side_notes = props.get("sideNotes") or []
                        has_scale = bool(props.get("scaleMeter"))
                        if aspect < 1.25 and not has_scale and len(side_notes) <= 1:
                            warnings.append({
                                "level": "WARN",
                                "code": "SPARSE_SIDE_NOTES",
                                "where": tag,
                                "msg": f"Portrait/square media {src} (ratio={aspect:.2f}) has only {len(side_notes)} sideNote(s); add 2-3 structured sideNotes to avoid excessive empty canvas.",
                            })
                        for c_idx, box in enumerate(props.get("callouts") or []):
                            x, y, w, h = box.get("x", 0), box.get("y", 0), box.get("w", 0), box.get("h", 0)
                            if x < 0 or y < 0 or x + w > 101 or y + h > 101:
                                warnings.append({
                                    "level": "WARN",
                                    "code": "CALLOUT_OUT_OF_BOUNDS",
                                    "where": f"{tag} callout#{c_idx}",
                                    "msg": f"Callout '{box.get('label', '')}' ({x},{y},{w},{h}) exceeds 0..100% image bounds.",
                                })

        elif stype == "before-after-split":
            for side in ("left", "right"):
                pane = props.get(side)
                if isinstance(pane, dict) and pane.get("src"):
                    dims = probe_media_dimensions(public_dir / pane["src"], cache)
                    if dims is None:
                        warnings.append({"level": "ERROR", "code": "MISSING_MEDIA", "where": f"{tag}.{side}", "msg": f"Missing {side}.src: {pane['src']}"})
                    else:
                        aspect = round(dims[0] / dims[1], 4)
                        if not pane.get("mediaAspect"):
                            pane["mediaAspect"] = aspect
                        if pane.get("fit") == "cover":
                            warnings.append({
                                "level": "WARN",
                                "code": "CROPPING_RISK",
                                "where": f"{tag}.{side}",
                                "msg": f"{pane['src']} (ratio={aspect:.2f}) uses fit='cover'; prefer fit='contain' to prevent left/right clipping.",
                            })

        elif stype == "speaker-overlay" and props.get("rightImage"):
            rimg = props["rightImage"]
            dims = probe_media_dimensions(public_dir / rimg, cache)
            if dims is None:
                warnings.append({"level": "ERROR", "code": "MISSING_MEDIA", "where": tag, "msg": f"Missing rightImage: {rimg}"})
            else:
                if not props.get("rightImageAspect"):
                    props["rightImageAspect"] = round(dims[0] / dims[1], 4)

    return enriched, warnings


def ensure_remotion_workspace(project_dir: Path, print_audit: bool = True) -> Path:
    work = project_dir / "work" / "remotion"
    (work / "src").mkdir(parents=True, exist_ok=True)
    (work / "public" / "assets").mkdir(parents=True, exist_ok=True)
    (work / "public" / "sfx").mkdir(parents=True, exist_ok=True)
    (work / "public" / "bgm").mkdir(parents=True, exist_ok=True)

    nm = work / "node_modules"
    if nm.is_symlink():
        try:
            if nm.resolve() != REPO_NODE_MODULES.resolve():
                nm.unlink()
        except FileNotFoundError:
            nm.unlink()
    if not nm.exists() and not nm.is_symlink():
        if not REPO_NODE_MODULES.exists():
            raise RuntimeError(
                f"Root node_modules not found at {REPO_NODE_MODULES}. "
                f"Run `npm install` inside {REPO_ROOT} first."
            )
        nm.symlink_to(REPO_NODE_MODULES)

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
        raw_tl = json.loads(timeline_src.read_text(encoding="utf-8"))
        enriched_tl, warnings = enrich_and_audit_timeline(raw_tl, work / "public")
        (src_dir / "timeline.json").write_text(
            json.dumps(enriched_tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        if print_audit and warnings:
            print(f"[Layout Audit] {len(warnings)} issue(s) found:")
            for w in warnings:
                print(f"  - [{w['level']}:{w['code']}] {w['where']}: {w['msg']}")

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
    work = ensure_remotion_workspace(project_dir, print_audit=False)

    meta = probe_video(source)
    w, h = meta["width"], meta["height"]
    aspect = w / h

    target_w, target_h = (3840, 2160) if getattr(args, "uhd_4k", False) else (1920, 1080)

    vf_parts: list[str] = []
    if aspect < 1.7:
        crop_h = int(round(w * 9 / 16))
        crop_h -= crop_h % 2
        crop_y = args.crop_y if args.crop_y is not None else max(0, int((h - crop_h) * 0.30))
        vf_parts.append(f"crop={w}:{crop_h}:0:{crop_y}")
    vf_parts.append(f"scale={target_w}:{target_h}:flags=lanczos")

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
    crf = "15" if target_w >= 3840 else "17"
    ff_cmd += [
        "-i", str(source),
        "-vf", vf,
        "-r", "30",
        "-c:v", "libx264", "-preset", "fast", "-crf", crf, "-g", "30", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        str(clip_out),
    ]
    run(ff_cmd)

    bgm_rel = resolve_bgm(args.bgm, work) if args.bgm else None

    clip_meta = probe_video(clip_out)
    duration_frames = int(round(clip_meta["duration"] * 30))

    project_json = {
        "schema_version": 2.5,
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
            "width": target_w,
            "height": target_h,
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

    print(f"Initialized v2.5 project: {project_dir}")
    print(f"Prepared 16:9 clip: {clip_out} ({target_w}x{target_h}, {clip_meta['duration']:.2f}s, {duration_frames} frames)")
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
    work = ensure_remotion_workspace(project_dir, print_audit=False)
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


def cmd_audit(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = project_dir / "work" / "remotion"
    tl_path = project_dir / "timeline.json"
    if not tl_path.exists():
        raise FileNotFoundError(f"timeline.json not found: {tl_path}")
    raw_tl = json.loads(tl_path.read_text(encoding="utf-8"))
    _, warnings = enrich_and_audit_timeline(raw_tl, work / "public")
    if not warnings:
        print(f"[Layout Audit] PASS — 0 issues across {len(raw_tl.get('segments', []))} segments.")
        return 0
    print(f"[Layout Audit] Found {len(warnings)} issue(s):")
    for w in warnings:
        print(f"  - [{w['level']}:{w['code']}] {w['where']}: {w['msg']}")
    return 1 if any(w["level"] == "ERROR" for w in warnings) else 0


def cmd_preview(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = ensure_remotion_workspace(project_dir)
    out = Path(args.out).expanduser().resolve() if args.out else project_dir / "out" / f"still-f{args.frame}.png"
    out.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        str(work / "node_modules" / ".bin" / "remotion"),
        "still", "src/index.ts", "WinterStudioVideo", str(out),
        f"--frame={args.frame}",
    ]
    if getattr(args, "uhd_4k", False):
        cmd.append("--scale=2")
    run(cmd, cwd=work)
    print(f"Preview frame saved: {out}")
    return 0


def generate_qa_sheets(video_path: Path) -> tuple[Path, Path]:
    meta = probe_video(video_path)
    total_frames = max(12, int(round(meta["duration"] * meta["fps"])))
    step = max(1, total_frames // 12)
    # Use fast input-seeking per frame (works rapidly even on 4K long videos!)
    tmp_dir = video_path.parent / f".qa_tmp_{video_path.stem}"
    if tmp_dir.exists():
        shutil.rmtree(tmp_dir)
    tmp_dir.mkdir(parents=True, exist_ok=True)

    picks = [min(total_frames - 1, i * step + step // 2) for i in range(12)]
    for i, f_idx in enumerate(picks):
        ts = f_idx / meta["fps"]
        run([
            "ffmpeg", "-y", "-v", "error", "-ss", f"{ts:.3f}", "-i", str(video_path),
            "-vf", "scale=640:-1", "-frames:v", "1", str(tmp_dir / f"c_{i:02d}.jpg"),
        ])
    sheet = video_path.with_name(f"{video_path.stem}-contact-sheet.jpg")
    run([
        "ffmpeg", "-y", "-v", "error", "-i", str(tmp_dir / "c_%02d.jpg"),
        "-vf", "tile=4x3", "-frames:v", "1", str(sheet),
    ])

    mob_picks = [total_frames // 4, total_frames // 2, 3 * total_frames // 4]
    for i, f_idx in enumerate(mob_picks):
        ts = f_idx / meta["fps"]
        run([
            "ffmpeg", "-y", "-v", "error", "-ss", f"{ts:.3f}", "-i", str(video_path),
            "-vf", "scale=480:-1", "-frames:v", "1", str(tmp_dir / f"m_{i:02d}.jpg"),
        ])
    mobile_check = video_path.with_name(f"{video_path.stem}-mobile-480w.jpg")
    run([
        "ffmpeg", "-y", "-v", "error", "-i", str(tmp_dir / "m_%02d.jpg"),
        "-vf", "tile=3x1", "-frames:v", "1", str(mobile_check),
    ])
    shutil.rmtree(tmp_dir, ignore_errors=True)
    return sheet, mobile_check


def cmd_render(args: argparse.Namespace) -> int:
    project_dir = Path(args.project).expanduser().resolve()
    work = ensure_remotion_workspace(project_dir)
    out = Path(args.out).expanduser().resolve() if args.out else project_dir / "out" / "final.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)

    is_4k = bool(getattr(args, "uhd_4k", False))
    scale = 2 if is_4k else 1
    crf = args.crf if args.crf is not None else (16 if is_4k else 18)
    remotion_bin = str(work / "node_modules" / ".bin" / "remotion")

    tl = json.loads((work / "src" / "timeline.json").read_text(encoding="utf-8"))
    total_frames = int(tl.get("durationInFrames", 300))
    chunk_frames = args.chunk_frames

    if chunk_frames and chunk_frames > 0 and total_frames > chunk_frames:
        chunks_dir = project_dir / "work" / f"chunks_{out.stem}"
        chunks_dir.mkdir(parents=True, exist_ok=True)
        ranges = []
        s = 0
        while s < total_frames:
            e = min(total_frames - 1, s + chunk_frames - 1)
            ranges.append((s, e))
            s = e + 1

        chunk_paths: list[Path] = []
        for idx, (f_start, f_end) in enumerate(ranges):
            cp = chunks_dir / f"chunk_{idx:02d}_{f_start}_{f_end}.mp4"
            chunk_paths.append(cp)
            if cp.exists() and cp.stat().st_size > 200_000:
                print(f"[Chunk {idx + 1}/{len(ranges)}] Reusing cached {cp.name}")
                continue
            for attempt in range(1, 4):
                print(f"[Chunk {idx + 1}/{len(ranges)}] Rendering frames {f_start}-{f_end} (scale={scale}, crf={crf}, attempt {attempt}/3)...")
                t0 = time.time()
                cmd = [
                    remotion_bin, "render", "src/index.ts", "WinterStudioVideo", str(cp),
                    "--codec=h264", f"--crf={crf}",
                    f"--scale={scale}",
                    f"--concurrency={args.concurrency}",
                    f"--frames={f_start}-{f_end}",
                    "--timeout=180000",
                ]
                proc = subprocess.run(cmd, cwd=str(work))
                if proc.returncode == 0 and cp.exists() and cp.stat().st_size > 200_000:
                    print(f"[Chunk {idx + 1}/{len(ranges)}] Done in {time.time() - t0:.1f}s ({cp.stat().st_size / 1048576:.1f} MiB)")
                    break
                if cp.exists():
                    cp.unlink()
                if attempt == 3:
                    raise RuntimeError(f"Chunk {idx + 1} failed after 3 attempts.")
                time.sleep(3)

        list_file = chunks_dir / "concat.txt"
        list_file.write_text("".join(f"file '{p}'\n" for p in chunk_paths), encoding="utf-8")
        print(f"Concatenating {len(chunk_paths)} chunks -> {out} ...")
        run([
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart",
            str(out),
        ])
    else:
        cmd = [
            remotion_bin,
            "render", "src/index.ts", "WinterStudioVideo", str(out),
            "--codec=h264", f"--crf={crf}", f"--scale={scale}", f"--concurrency={args.concurrency}",
            "--timeout=180000",
        ]
        run(cmd, cwd=work)

    meta = probe_video(out)
    sheet, mobile_check = generate_qa_sheets(out)

    print(f"Rendered video: {out} ({meta['width']}x{meta['height']}, {meta['duration']:.2f}s)")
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
        "bgm": tl.get("bgm"),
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
    parser = argparse.ArgumentParser(description="Winter Video Agent v2.5 CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("init", help="Initialize external project and prepare 16:9 clip")
    p_init.add_argument("project", help="External project directory path")
    p_init.add_argument("--source", required=True, help="Source video path")
    p_init.add_argument("--start", type=float, default=0.0, help="Start time in seconds")
    p_init.add_argument("--duration", type=float, default=None, help="Duration in seconds")
    p_init.add_argument("--crop-y", type=int, default=None, help="Optional vertical crop offset for 4:3 sources")
    p_init.add_argument("--color-ref", default=None, help="Reference image/video path for auto color matching")
    p_init.add_argument("--color-strength", type=float, default=0.72, help="Color match intensity 0..1")
    p_init.add_argument("--4k", dest="uhd_4k", action="store_true", help="Keep prepared source at 3840x2160 4K")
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
    p_matte.add_argument("--scale", type=int, default=720, help="Output height (720 for full-frame, 1080 for 4K, 540 for corner)")
    p_matte.set_defaults(func=cmd_matte)

    p_audit = sub.add_parser("audit", help="Audit timeline media aspect ratios, cropping risks, and layout balance")
    p_audit.add_argument("project", help="External project directory path")
    p_audit.set_defaults(func=cmd_audit)

    p_prev = sub.add_parser("preview", help="Render a single still frame for quick inspection")
    p_prev.add_argument("project", help="External project directory path")
    p_prev.add_argument("--frame", type=int, required=True, help="Frame index")
    p_prev.add_argument("--out", default=None, help="Optional output PNG path")
    p_prev.add_argument("--4k", dest="uhd_4k", action="store_true", help="Render still at 3840x2160 4K")
    p_prev.set_defaults(func=cmd_preview)

    p_ren = sub.add_parser("render", help="Render full MP4 (1080p or --4k), 4x3 contact sheet, and 480w mobile check")
    p_ren.add_argument("project", help="External project directory path")
    p_ren.add_argument("--out", default=None, help="Optional output MP4 path")
    p_ren.add_argument("--concurrency", type=int, default=4, help="Remotion render concurrency")
    p_ren.add_argument("--4k", dest="uhd_4k", action="store_true", help="Export crisp 3840x2160 4K UHD (--scale=2)")
    p_ren.add_argument("--crf", type=int, default=None, help="H.264 CRF quality (default: 16 for 4K, 18 for 1080p)")
    p_ren.add_argument("--chunk-frames", type=int, default=0, help="Split long renders into resumable N-frame chunks (e.g. 2500)")
    p_ren.set_defaults(func=cmd_render)

    p_ins = sub.add_parser("inspect", help="Inspect external project state")
    p_ins.add_argument("project", help="External project directory path")
    p_ins.set_defaults(func=cmd_inspect)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
