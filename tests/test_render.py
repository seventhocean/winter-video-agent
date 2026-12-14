"""Render regressions. Keep all media and generated Remotion workspaces outside Git."""
import contextlib
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from tools import chunk_render, cli


class ExternalProject(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="winter's test ")
        self.addCleanup(tmp.cleanup)
        self.project = Path(tmp.name).resolve()
        self.timeline = {"width": 320, "height": 180, "fps": 30, "durationInFrames": 31,
                         "segments": [], "subtitles": [], "sfx": [{"from": 0, "preset": "whoosh-fast"}]}
        self.original = self.project / "timeline.json"
        self.original.write_text(json.dumps(self.timeline))
        self.work = cli.ensure_remotion_workspace(self.project)
        self.public = self.work / "public"


class AssetTests(ExternalProject):
    def test_linked_file_is_inaccessible_to_remotion(self):
        (self.public / "linked.mp3").symlink_to(self.public / "sfx/pop.mp3")
        _, issues = cli.enrich_and_audit_timeline({"bgm": {"src": "linked.mp3"}}, self.public)
        self.assertEqual([i["code"] for i in issues], ["LINKED_MEDIA"])

    def test_legacy_sound_and_types(self):
        generated = json.loads((self.work / "src/timeline.json").read_text())
        self.assertEqual(generated["sfx"][0]["preset"], "whoosh")
        self.assertEqual(json.loads(self.original.read_text()), self.timeline)
        subprocess.run([str(self.work / "node_modules/.bin/tsc"), "--noEmit"], cwd=self.work, check=True)

    def test_missing_inputs_block_render_but_not_matte_preparation(self):
        self.timeline.update(sourceVideo="missing.mp4", bgm={"src": "missing.wav"},
                             segments=[{"type": "before-after-split", "props": {}}],
                             sfx=[{"preset": "unknown"}])
        self.original.write_text(json.dumps(self.timeline))
        cli.ensure_remotion_workspace(self.project, prepare_timeline=False)
        with contextlib.redirect_stdout(io.StringIO()) as log, self.assertRaisesRegex(RuntimeError, "validation"):
            cli.ensure_remotion_workspace(self.project)
        for field in ("sourceVideo", "bgm.src", "left.src", "right.src", "UNKNOWN_SFX"):
            self.assertIn(field, log.getvalue())
        self.original.unlink()
        with self.assertRaises(FileNotFoundError):
            cli.ensure_remotion_workspace(self.project)

    def test_audio_and_matte_files(self):
        sfx = self.public / "sfx/whoosh-fast.mp3"
        sfx.write_bytes(b"broken")
        seg = {"type": "speaker-overlay", "duration": 2,
               "props": {"mode": "cutout-corner", "matteDir": "mask", "matteFrames": 4}}
        self.timeline["segments"] = [seg]
        mask = self.public / "mask"
        mask.mkdir()
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=s=32x32",
                        "-frames:v", "1", str(mask / "frame_0000.png")], check=True)
        _, issues = cli.enrich_and_audit_timeline(self.timeline, self.public)
        self.assertEqual([i["code"] for i in issues], ["MISSING_MEDIA", "MISSING_MATTE"])
        self.assertIn("frame_0001.png", issues[1]["msg"])
        self.timeline["sfx"] = []
        (mask / "frame_0001.png").write_bytes((mask / "frame_0000.png").read_bytes())
        _, issues = cli.enrich_and_audit_timeline(self.timeline, self.public)
        self.assertFalse(issues)  # Frames beyond the segment aren't used.

    def test_svg_aspect_without_ffprobe(self):
        (self.public / "logo.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"/>')
        (self.public / "sized.svg").write_text('<svg width="300px" height="300px"></svg>')
        (self.public / "bad.svg").write_text("not an svg")
        segments = [{"type": "annotated-zoom-stage", "props": {"mediaSrc": name, "sideNotes": [1, 2]}}
                    for name in ("logo.svg", "sized.svg", "bad.svg")]
        tl, issues = cli.enrich_and_audit_timeline({"segments": segments}, self.public)
        self.assertEqual([s["props"].get("mediaAspect") for s in tl["segments"]], [2.0, 1.0, None])
        self.assertEqual([i["code"] for i in issues], ["MISSING_MEDIA"])

    def test_stale_sound_copy_is_refreshed(self):
        sfx = self.public / "sfx/pop.mp3"
        sfx.write_bytes(b"stale")
        cli.ensure_remotion_workspace(self.project)
        self.assertEqual(sfx.read_bytes(), (cli.SFX_SOURCE_DIR / "pop.mp3").read_bytes())

    def test_layout_warnings_are_nonfatal(self):
        self.timeline["segments"] = [{"type": "annotated-zoom-stage",
                                      "props": {"mediaSrc": "ui.png", "fit": "cover"}}]
        with patch.object(cli, "probe_streams", return_value={"video": (3, 4), "audio": True}):
            tl, issues = cli.enrich_and_audit_timeline(self.timeline, self.public)
        self.assertEqual(tl["segments"][0]["props"]["mediaAspect"], 0.75)
        self.assertEqual([i["level"] for i in issues], ["WARN", "WARN"])


class ChunkTests(ExternalProject):
    def test_cache_identity(self):
        asset = self.public / "file.bin"
        asset.write_bytes(b"123")
        baseline = chunk_render.render_fingerprint(self.work, 1, 18, 15)
        for args in [(2, 18, 15), (1, 16, 15), (1, 18, 16)]:
            self.assertNotEqual(chunk_render.render_fingerprint(self.work, *args), baseline)
        for path in (asset, self.work / "src/timeline.json", self.work / "src/runner/Root.tsx"):
            original = path.read_bytes()
            path.write_bytes(b"!" + original[1:])
            self.assertNotEqual(chunk_render.render_fingerprint(self.work, 1, 18, 15), baseline)
            path.write_bytes(original)
        self.assertEqual(chunk_render.render_fingerprint(self.work, 1, 18, 15), baseline)

    def fixture_track(self, work, composition, output, concurrency, *options):
        # Substitute only browser rendering. Use real H.264, WAV, concat, AAC and ffprobe.
        cmd = ["ffmpeg", "-v", "error", "-f", "lavfi", "-i"]
        if composition == "WinterStudioAudio":
            self.assertIn("--codec=wav", options)
            cmd += ["anullsrc=r=48000:cl=stereo", "-t", "1.1"]
        else:
            self.assertIn("--muted", options)
            bounds = next(o for o in options if o.startswith("--frames="))
            start, end = map(int, bounds.split("=")[1].split("-"))
            cmd += ["testsrc2=s=320x180:r=30", "-frames:v", str(end - start + 1),
                    "-c:v", "libx264", "-video_track_timescale", "90000"]
        subprocess.run([*cmd, str(output)], check=True)

    def render(self, force=False):
        out = self.project / "final.mp4"
        with contextlib.redirect_stdout(io.StringIO()), patch.object(
            chunk_render, "render_track", side_effect=self.fixture_track
        ) as renderer:
            chunk_render.render_chunked(self.work, out, self.timeline, scale=1, crf=18,
                                        chunk_frames=15, concurrency=1, force=force)
        return out, [call.args[1] for call in renderer.call_args_list]

    def test_continuity_resume_corruption_and_force(self):
        out, calls = self.render()
        self.assertEqual(calls, ["WinterStudioVideo"] * 3 + ["WinterStudioAudio"])
        pts = json.loads(subprocess.check_output([
            "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
            "packet=pts_time", "-of", "json", str(out),
        ]))["packets"]
        self.assertEqual(len(pts), 31)
        for i, t in enumerate(sorted(float(p["pts_time"]) for p in pts)):
            self.assertAlmostEqual(t, i / 30, places=6)
        self.assertEqual(self.render()[1], ["WinterStudioAudio"])
        tail = self.work.parent / "chunks_final/silent/chunk_02_30_30.mp4"
        self.assertLess(tail.stat().st_size, 200000)
        tail.write_bytes(b"corrupt")
        self.assertEqual(self.render()[1], ["WinterStudioVideo", "WinterStudioAudio"])
        self.assertEqual(self.render(force=True)[1], calls)

    def test_legacy_chunks_removed_after_success(self):
        legacy_dir = self.work.parent / "chunks_final"
        legacy_dir.mkdir(parents=True)
        legacy = legacy_dir / "chunk_00_0_14.mp4"
        legacy.write_bytes(b"old aac chunk")
        (legacy_dir / "concat.txt").write_text("file 'chunk_00_0_14.mp4'\n")
        validate = chunk_render.validate_video

        def fail_final(path, frames, *args, **kwargs):
            if frames == self.timeline["durationInFrames"]:
                raise ValueError("bad mux")
            validate(path, frames, *args, **kwargs)

        with patch.object(chunk_render, "validate_video", side_effect=fail_final):
            with self.assertRaises(ValueError):
                self.render()
        self.assertTrue(legacy.exists())  # Failed exports keep the old cache.
        self.render()
        self.assertFalse(legacy.exists())
        self.assertFalse((legacy_dir / "concat.txt").exists())
        self.assertTrue(any((legacy_dir / "silent").glob("chunk_*.mp4")))

    def test_silent_and_failed_mux(self):
        self.timeline["sfx"] = []
        self.original.write_text(json.dumps(self.timeline))
        cli.ensure_remotion_workspace(self.project)
        out, calls = self.render()
        self.assertEqual(calls, ["WinterStudioVideo"] * 3)
        self.assertNotIn("audio", cli.probe_streams(out))
        original = out.read_bytes()
        with patch.object(chunk_render, "validate_video", side_effect=ValueError("bad mux")):
            with self.assertRaisesRegex(ValueError, "bad mux"):
                self.render()
        self.assertEqual(out.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
