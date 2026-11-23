// 将词点与视觉编排编译为可直接检查和编辑的 HyperFrames HTML。
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createReadStream, readFileSync, statSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import path from "node:path";

const project = path.dirname(fileURLToPath(import.meta.url));
const read = (file) => JSON.parse(readFileSync(path.join(project, file), "utf8"));
const plan = read("work/scenes.json");
const {width, height, fps} = read("project.json").format;
const need = (condition, message) => { if (!condition) throw new Error(message); };
const html = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
const seconds = (ms) => (ms / 1000).toFixed(3);
const isTime = (value) => Number.isSafeInteger(value) && value >= 0;

function asset(filename, allowed) {
  need(typeof filename === "string" && /\.(?:png|jpe?g|webp|mp4|webm|wav|mp3|m4a)$/i.test(filename)
    && !filename.includes("/") && !filename.includes("\\"),
  `素材需使用 public/ 内的单个文件名：${filename}`);
  const file = path.join(project, "public", filename);
  need(statSync(file).isFile(), `素材不是文件：${filename}`);
  need(allowed.test(filename), `素材格式与镜头用途不符：${filename}`);
  return {file, url: encodeURIComponent(filename)};
}

function mediaDuration(file) {
  const duration = Number(execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file,
  ], {encoding: "utf8"}));
  need(Number.isFinite(duration) && duration > 0, `媒体无有效时长：${file}`);
  return duration * 1000;
}

const still = /\.(?:png|jpe?g|webp)$/i;
const video = /\.(?:mp4|webm)$/i;
const voice = asset(plan.voice, /\.(?:wav|mp3|m4a)$/i);
const hash = createHash("sha256");
for await (const bytes of createReadStream(voice.file)) hash.update(bytes);
need(plan.voiceSha256 === hash.digest("hex"), "旁白文件与视觉编排绑定的 SHA-256 不一致，请核对词点后更新。");
const voiceMs = mediaDuration(voice.file);
const duration = Math.ceil(voiceMs * fps / 1000) / fps * 1000;
need(Array.isArray(plan.scenes) && plan.scenes.length && plan.scenes[0].startMs === 0, "首镜须从 0 毫秒开始。");
const clip = (id, start, length, track) =>
  `id="${id}" data-start="${seconds(start)}" data-duration="${seconds(length)}" data-track-index="${track}"`;
const avatar = plan.avatar ? asset(plan.avatar.file, still) : null;
const avatarSize = plan.avatar?.sizePercent ?? 100;
const avatarPosition = [plan.avatar?.xPercent ?? 50, plan.avatar?.yPercent ?? 50];
need(Number.isFinite(avatarSize) && avatarSize >= 100 && avatarSize <= 1000
  && avatarPosition.every((value) => Number.isFinite(value) && value >= 0 && value <= 100),
"头像缩放需在 100–1000，定位百分比需在 0–100。");
const avatarMarkup = avatar
  ? `<div class="avatar" aria-hidden="true" style="background-image:url('public/${html(avatar.url)}');background-size:${avatarSize}%;background-position:${avatarPosition.map((v) => `${v}%`).join(" ")}"><b></b><b></b></div>`
  : "";

const headings = (title) => title ? `<h1>${html(title)}</h1>` : "";
const videos = [];
const scenes = plan.scenes.map((scene, index) => {
  const start = scene.startMs;
  const end = plan.scenes[index + 1]?.startMs ?? duration;
  const id = `scene-${index + 1}`;
  need(isTime(start) && end > start && end <= duration, `${id} 的时间需递增且位于成片长度内。`);
  const sceneClip = clip(id, start, end - start, 0);
  if (scene.type === "story") {
    const image = asset(scene.image, still);
    const {scale = 1, x = 50, y = 50} = scene.focus ?? {};
    need(Number.isFinite(scale) && scale >= 1 && scale <= 3
      && [x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 100), `${id} 的取景比例或坐标无效。`);
    return `<section class="clip scene story" ${sceneClip}>
      <img class="clip story-picture" ${clip(`${id}-image`, start, end - start, 1)} data-layout-allow-overflow
           data-scale="${scale}" style="transform-origin:${x}% ${y}%" src="public/${html(image.url)}" alt="">
      ${scene.title ? `<div class="story-title">${headings(scene.title)}</div>` : ""}
    </section>`;
  }
  const title = headings(scene.title);
  need(title, `${id} 需填写标题。`);
  if (scene.type === "process") {
    const {steps} = scene;
    need(Array.isArray(steps) && steps.length >= 2 && steps.length <= 4, `${id} 需要 2–4 个流程节点。`);
    const nodes = steps.map((step, position) => {
      need(isTime(step.revealMs) && step.revealMs >= start && step.revealMs + 320 <= end
        && (position === 0 || step.revealMs > steps[position - 1].revealMs), `${id} 的节点词点须递增且留出落定时间。`);
      need(typeof step.label === "string" && step.label.trim(), `${id} 的节点需有名称。`);
      return `<div class="step" data-reveal="${seconds(step.revealMs)}">
        ${position > 0 ? '<i class="step-arrow"></i>' : ""}
        <span class="step-number">${String(position + 1).padStart(2, "0")}</span>
        <h2>${html(step.label)}</h2>${step.note ? `<p>${html(step.note)}</p>` : ""}
      </div>`;
    });
    return `<section class="clip scene explain" ${sceneClip}>
      ${title}<div class="process">${nodes.join("\n")}</div>
      <div class="process-progress"><b></b></div>${avatarMarkup}
    </section>`;
  }
  if (scene.type === "evidence") {
    const media = asset(scene.media, /\.(?:png|jpe?g|webp|mp4|webm)$/i);
    let element = `<img class="clip evidence-media" ${clip(`${id}-image`, start, end - start, 1)} src="public/${html(media.url)}" alt="">`;
    if (video.test(scene.media)) {
      const offset = scene.mediaStartMs ?? 0;
      need(isTime(offset) && offset + end - start <= mediaDuration(media.file) + 1,
        `${id} 的录屏源片长度不足。`);
      videos.push(`<video class="clip evidence-media evidence-video" ${clip(`${id}-video`, start, end - start, 1)}
        data-media-start="${seconds(offset)}" src="public/${html(media.url)}" muted playsinline></video>`);
      element = "";
    }
    return `<section class="clip scene explain" ${sceneClip}>
      ${title}${element}${scene.source ? `<p class="evidence-note">${html(scene.source)}</p>` : ""}
      ${avatarMarkup}
    </section>`;
  }
  need(scene.type === "title", `未知镜头类型：${scene.type}`);
  return `<section class="clip scene explain title-only" ${sceneClip}>${title}${avatarMarkup}</section>`;
});

const captions = plan.captions ?? [];
need(Array.isArray(captions), "captions 须为数组。");
const srtTime = (ms) => new Date(ms).toISOString().slice(11, 23).replace(".", ",");
const srt = [];
const captionClips = captions.map((caption, index) => {
  const {startMs, endMs, text} = caption;
  need(isTime(startMs) && isTime(endMs) && endMs > startMs && endMs <= duration
    && (index === 0 || startMs >= captions[index - 1].endMs) && typeof text === "string" && text.trim(),
  `第 ${index + 1} 条字幕时间无效、重叠或文字为空。`);
  srt.push(`${index + 1}\n${srtTime(startMs)} --> ${srtTime(endMs)}\n${text}\n`);
  return `<div class="clip caption" ${clip(`caption-${index + 1}`, startMs, endMs - startMs, 3)}>
    <span>${html(text)}</span></div>`;
});

const document = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${html(plan.title)}</title>
<link rel="stylesheet" href="scenes.css">
<script src="gsap.min.js"></script>
</head>
<body>
<main id="explainer" data-composition-id="explainer" data-start="0" data-duration="${seconds(duration)}"
      data-width="${width}" data-height="${height}" data-fps="${fps}" style="width:${width}px;height:${height}px">
${scenes.join("\n")}
${videos.join("\n")}
<audio class="clip" ${clip("voice", 0, voiceMs, 2)} src="public/${html(voice.url)}"></audio>
${plan.burnCaptions ? captionClips.join("\n") : ""}
</main>
<script>
${readFileSync(path.join(project, "motion.js"), "utf8")}
</script>
</body>
</html>
`;
writeFileSync(path.join(project, "index.html"), document);
writeFileSync(path.join(project, "work", "subtitles.srt"), srt.join("\n"));
console.log(`已编译 ${scenes.length} 镜、${captions.length} 条字幕，${seconds(duration)} 秒。`);
