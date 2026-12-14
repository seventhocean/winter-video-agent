"""Resumable silent video renders and a single full-length Remotion audio mix."""
import hashlib
import json
import subprocess
import tempfile
import time
from fractions import Fraction
from pathlib import Path


def file_digest(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as src:
        for block in iter(lambda: src.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def render_fingerprint(work: Path, scale: int, crf: int, chunk_frames: int) -> str:
    # Hash actual inputs, including same-size changes, not mtimes reset by workspace sync.
    digest = hashlib.sha256(json.dumps(["silent-h264-v1", scale, crf, chunk_frames]).encode())
    for root in (work / "src", work / "public"):
        for path in sorted(root.rglob("*")):
            if path.is_file() and path.name != ".DS_Store":
                digest.update(json.dumps([str(path.relative_to(work)), file_digest(path)]).encode())
    for path in (
        Path(__file__).resolve().parents[1] / "package-lock.json",
        work / "node_modules" / "remotion" / "package.json",
        work / "node_modules" / "@remotion" / "renderer" / "package.json",
    ):
        digest.update(file_digest(path).encode())
    return digest.hexdigest()


def read_cache(manifest: Path, fingerprint: str) -> dict:
    try:
        record = json.loads(manifest.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    if (isinstance(record, dict) and record.get("fingerprint") == fingerprint
            and isinstance(record.get("chunks"), dict)):
        return record["chunks"]
    return {}


def validate_video(path: Path, frames: int, width: int, height: int, fps: float, audio: bool) -> None:
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_type,codec_name,width,height,nb_frames,duration,avg_frame_rate",
        "-of", "json", str(path),
    ], text=True)
    streams = json.loads(data)["streams"]
    video = [s for s in streams if s["codec_type"] == "video"]
    sound = [s for s in streams if s["codec_type"] == "audio"]
    if len(video) != 1 or len(sound) != int(audio):
        raise ValueError(f"Unexpected video/audio stream count in {path.name}")
    v = video[0]
    if (v["codec_name"] != "h264" or (v["width"], v["height"]) != (width, height)
            or int(v.get("nb_frames", 0)) != frames
            or abs(float(v["duration"]) - frames / fps) > 0.001
            or abs(float(Fraction(v["avg_frame_rate"])) - fps) > 0.001):
        raise ValueError(f"Expected {frames} frames at {width}x{height} and {fps} fps, got {v}")
    if audio and abs(float(sound[0]["duration"]) - frames / fps) > 0.002:
        raise ValueError(f"Audio duration does not match the timeline in {path.name}")


def render_track(work: Path, composition: str, output: Path, concurrency: int, *options: str) -> None:
    subprocess.run([
        str(work / "node_modules/.bin/remotion"), "render", "src/index.ts", composition,
        str(output), f"--concurrency={concurrency}", "--timeout=180000", *options,
    ], cwd=work, check=True)


def render_chunked(work: Path, out: Path, timeline: dict, *, scale: int, crf: int,
                   chunk_frames: int, concurrency: int, force: bool) -> None:
    total = timeline["durationInFrames"]
    fps = timeline.get("fps", 30)
    width = timeline.get("width", 1920) * scale
    height = timeline.get("height", 1080) * scale
    # Keep legacy AAC-bearing chunks separate from the verified silent cache.
    cache_dir = work.parent / f"chunks_{out.stem}" / "silent"
    cache_dir.mkdir(parents=True, exist_ok=True)
    manifest = cache_dir / "manifest.json"
    fingerprint = render_fingerprint(work, scale, crf, chunk_frames)
    cached = {} if force else read_cache(manifest, fingerprint)
    ranges = range(0, total, chunk_frames)
    playlist = []
    with tempfile.TemporaryDirectory(dir=cache_dir) as tmp:
        scratch = Path(tmp)
        for i, start in enumerate(ranges):
            end = min(total, start + chunk_frames) - 1
            chunk = cache_dir / f"chunk_{i:02d}_{start}_{end}.mp4"
            label = f"[Chunk {i + 1}/{len(ranges)}]"
            playlist.append(f"file '{chunk.name}'\nduration {(end - start + 1) / fps:.9f}\n")
            if chunk.name in cached and chunk.is_file() and file_digest(chunk) == cached[chunk.name]:
                print(f"{label} Reusing cached {chunk.name}")
                continue

            pending = scratch / chunk.name
            for attempt in range(1, 4):
                print(f"{label} Rendering frames {start}-{end} (scale={scale}, crf={crf}, attempt {attempt}/3)...")
                try:
                    render_track(
                        work, "WinterStudioVideo", pending, concurrency, "--codec=h264", "--muted",
                        f"--crf={crf}", f"--scale={scale}", f"--frames={start}-{end}",
                    )
                    validate_video(pending, end - start + 1, width, height, fps, audio=False)
                    break
                except (subprocess.CalledProcessError, ValueError, KeyError, ZeroDivisionError) as exc:
                    pending.unlink(missing_ok=True)
                    if attempt == 3:
                        raise RuntimeError(f"{label} failed after 3 attempts: {exc}") from exc
                    print(f"{label} {exc}")
                    time.sleep(3)

            # Publish only verified chunks. A crash between replacements gives a cache miss.
            pending.replace(chunk)
            cached[chunk.name] = file_digest(chunk)
            record = {"fingerprint": fingerprint, "chunks": cached}
            staged = scratch / "manifest.json"
            staged.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
            staged.replace(manifest)

        inputs = []
        audio_options = []
        has_audio = bool(timeline.get("sourceHasAudio", timeline.get("sourceVideo"))
                         or timeline.get("bgm") or timeline.get("sfx"))
        if has_audio:
            mix = scratch / "mix.wav"
            print("Rendering full-length audio mix...")
            render_track(
                work, "WinterStudioAudio", mix, concurrency,
                "--codec=wav", "--sample-rate=48000", "--enforce-audio-track",
            )
            samples = round(total * 48000 / fps)
            inputs = ["-i", str(mix)]
            audio_options = [
                "-map", "1:a:0", "-af", f"apad=whole_len={samples},atrim=end_sample={samples}",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            ]

        # Relative names make paths containing spaces or apostrophes safe for ffconcat.
        concat = cache_dir / "concat.txt"
        concat.write_text("".join(playlist), encoding="utf-8")
        print(f"Joining {len(ranges)} silent chunks -> {out} ...")
        with tempfile.TemporaryDirectory(dir=out.parent) as output_dir:
            result = Path(output_dir) / "final.mp4"
            subprocess.run([
                "ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", str(concat),
                *inputs, "-map", "0:v:0", "-c:v", "copy", *audio_options,
                # Tiny tail chunks may have less decoder delay. Keep presentation order
                # (including B-frames) and continue the first segment's decode clock.
                "-bsf:v", f"setts=pts=PTS:dts=STARTDTS+round(N/({fps}*TB))",
                "-movflags", "+faststart", str(result),
            ], check=True)
            validate_video(result, total, width, height, fps, has_audio)
            result.replace(out)
    remove_legacy_chunks(cache_dir.parent)


def remove_legacy_chunks(chunks_dir: Path) -> None:
    # Pre-2.5.1 AAC-bearing chunks are never reused. Delete them once a new export succeeds.
    legacy = [*chunks_dir.glob("chunk_*.mp4"), *chunks_dir.glob("concat.txt")]
    legacy = [path for path in legacy if path.is_file() and not path.is_symlink()]
    if not legacy:
        return
    freed = sum(path.stat().st_size for path in legacy)
    for path in legacy:
        path.unlink()
    print(f"Removed {len(legacy)} legacy chunk file(s), freed {freed / 1048576:.1f} MiB")
