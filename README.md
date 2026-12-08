# Winter Video Agent (v2.5)

**Winter Video Agent v2.5** 是一个纯代码 + Apple Silicon 本地硬件加速驱动的个人视频制作 Agent 引擎（不依赖 After Effects，零 Git 子模块依赖），专注高效产出高质感 16:9 电影感真人口播（支持 1080p 与原生 4K 分块渲染）。

## 核心架构

- **[studio/](studio/)**：统一的 Remotion 视觉设计系统、内置音轨资产与数据驱动场景库
  - `design-system/`：明亮炭灰排印水印舞台 `DarkStudioBg`、实体厚边卡片 `GlassCard`（`dark` / `light` / `yellow`）、空心荧光霓虹元素符号 `NeonTubeSymbol`、胶囊章节眉标 `ChapterBadge`、`fitBoxToAspect` 原比例适配引擎、4 种转场特效 `SceneTransition`（`scan-sweep` / `slide-push` / `zoom-blur` / `fade`）、支持全局 A/B 关键词同色高亮的电影双语字幕 `CinemaSubtitles`。
  - `scenes/`：17 大可复用场景积木——`behind-person-title`、`kinetic-talking-head`、`contrast-cards`、`speaker-overlay`、`element-card-matrix`、`before-after-split`、`annotated-zoom-stage`、`top-chapter-bar`、`corner-hud`、`dual-compare`、`series-title`、`timeline-flow`、`table-spotlight`、`global-node`、`hardware-breakdown`、`metric-bar-compare`、`broll-stage`。
  - `assets/` + `audio/`：内置 9 种标准化 SFX 与 5 首预设 BGM（含授权记录），支持自动循环、淡入淡出与人声闪避（Ducking）。
  - `runner/`：读取外部项目 `timeline.json` 直接渲染，并内置全屏遮挡跳过底片解码优化。
- **[tools/](tools/)**：零重型依赖的媒体预处理与外部项目 CLI
  - `tools/cli.py`：`roughcut` / `init` / `matte` / `audit` / `preview` / `render` / `inspect` 一站式命令（自动注入 `mediaAspect`、构图审计、支持 `--4k --chunk-frames` 断点续跑渲染）。
  - `tools/color_match.py`：基于参考图自动提取亮度/对比/色温参数并复刻通透色调。
  - `tools/roughcut.py`：基于实测音频波形的气口自动粗剪（保留 ≤0.35s 自然停顿，分级压缩长静音）。
  - `tools/matte.swift`：调用 macOS Apple Silicon 原生 `Vision`（`VNGeneratePersonSegmentationRequest`）硬件加速导出透明人像前景 PNG 序列。
  - `tools/transcribe.py`：调用本机 `whisper-cli`（`-nfa -dtw`）自动生成精确字级时间轴。
- **[workflows/knowledge-explainer/](workflows/knowledge-explainer/)**：保留供外部 `Winter-video-workspace` 兼容调用的 HyperFrames 讲解模板真源。
- **[skills/winter-video-agent/SKILL.md](skills/winter-video-agent/SKILL.md)**：Agent 导演与执行入口（含黄金前 30 秒法则、构图零裁切纪律、时间码精准反馈迭代）。

## 快速上手（口播 v2.5）

首次拉取仓库或换机时，在根目录安装一次 Remotion 依赖即可（所有外部项目自动软链复用根目录 `node_modules/`）：

```bash
npm install
```

所有单期项目均创建在仓库外（例如 `/Users/winter/Movies/WinterVideoAgentProjects/<name>`）：

```bash
# 0. （可选）对未剪气口的原始口播生片先做波形气口粗剪
python3 -B tools/cli.py roughcut /path/to/raw.mov --out /path/to/roughcut.mp4

# 1. 初始化外部项目（16:9 自动裁切 + 参考图一键调色 + 挂载预设 BGM；加 --4k 保留 4K 底片）
python3 -B tools/cli.py init /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --source /path/to/raw.mov --start 0 --duration 30 \
  --color-ref /path/to/color-ref.jpg \
  --bgm tech-house

# 2. 按需生成 Apple Silicon Vision 透明人像前景（用于背后大字或角落无框抠像口播）
python3 -B tools/cli.py matte /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --id hero --start 6.0 --duration 6.0 --scale 720

# 3. 编写外部项目 timeline.json 后，构图审计 + 单帧秒查
python3 -B tools/cli.py audit /Users/winter/Movies/WinterVideoAgentProjects/my-ep01
python3 -B tools/cli.py preview /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 --frame 240

# 4. 渲染有声成片（自动生成 4x3 扫片图与 480 宽手机读字检查图；长片可加 --4k --chunk-frames 2500）
python3 -B tools/cli.py render /Users/winter/Movies/WinterVideoAgentProjects/my-ep01
```

## 外部只读参考库

高价值上游开源参考仓库（`video-talkcraft`、`video-shotcraft`、`threeui`）独立存放于仓库外的 `/Users/winter/Documents/Project/winter-video-references/`（登记在 `library/sources.json`），供扩展新动效、质检思路与 WebGL Shader 时按需查阅；本仓库运行时对其零依赖。
