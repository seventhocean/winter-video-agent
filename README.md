# Winter Video Agent (v2.1)

**Winter Video Agent v2.1** 是一个纯代码 + 本地硬件加速驱动的个人视频制作 Agent 仓库（不依赖 After Effects），融合电影感深色 MG 美学与实战口播剪辑工作流，高效产出 16:9 高质感口播、产品宣传和知识讲解视频。

## 核心架构

- **[studio/](studio/)**：统一的 Remotion 视觉设计系统与数据驱动场景库
  - `design-system/`：微纹动态粒子暗色舞台 `DarkStudioBg`、高光发丝玻璃卡片 `GlassCard`、双语章节眉标 `ChapterBadge`、4 种转场特效 `SceneTransition`（`scan-sweep` / `slide-push` / `zoom-blur` / `fade`）、支持全局 A/B 关键词同色高亮的电影双语字幕 `CinemaSubtitles`。
  - `scenes/`：15 大可复用场景积木——`element-card-matrix`（元素周期表模型矩阵）、`before-after-split`（双窗前后对比与隐私模糊）、`annotated-zoom-stage`（界面聚光框 + 语义标尺 + 上下文压缩条）、`top-chapter-bar`（顶置章节进度条）、`behind-person-title`（零遮罩人像抠像背后大字）、`speaker-overlay`（四角圆形 PIP / 无框人像抠像 / 左右分屏 Tips）、`table-spotlight`（多列表格列聚光灯）、`timeline-flow`（横向流程时间轴）、`corner-hud`、`dual-compare`、`series-title`、`global-node`、`hardware-breakdown`、`metric-bar-compare`、`broll-stage`。
  - `audio/`：9 种标准化轻量 SFX 音效映射 + 真实 BGM 自动循环、淡入淡出与人声闪避（Ducking）。
  - `runner/`：读取外部项目 `timeline.json` 直接渲染 1080p 30fps 成片。
- **[tools/](tools/)**：零重型依赖的媒体预处理与外部项目 CLI
  - `tools/cli.py`：`roughcut` / `init` / `matte` / `preview` / `render` / `inspect` 一站式命令。
  - `tools/color_match.py`：基于参考图自动提取亮度/对比/色温参数并复刻通透色调。
  - `tools/roughcut.py`：基于实测音频波形的工业级气口自动粗剪（保留 ≤0.35s 自然停顿，分级压缩长静音）。
  - `tools/matte.swift`：调用 macOS Apple Silicon 原生 `Vision`（`VNGeneratePersonSegmentationRequest`）硬件加速导出发丝级透明人像前景 PNG 序列。
  - `tools/transcribe.py`：调用本机 `whisper-cli` 自动生成句级时间轴。
- **[workflows/](workflows/)**：保留 `product-promo`（ShotCraft 原生模板）与 `knowledge-explainer`（HyperFrames/Canvas）两条独立流程。
- **[skills/winter-video-agent/SKILL.md](skills/winter-video-agent/SKILL.md)**：Agent 导演与执行入口（含黄金前 30 秒法则、5 列结构化脚本、时间码精准反馈迭代）。

## 快速上手（口播 v2.1）

所有单期项目均创建在仓库外（例如 `/Users/winter/Movies/WinterVideoAgentProjects/<name>`）：

```bash
# 0. （可选）对未剪气口的原始口播生片先做波形气口粗剪
python3 -B tools/cli.py roughcut /path/to/raw.mov --out /path/to/roughcut.mp4

# 1. 初始化外部项目（16:9 自动裁切 + 参考图一键调色 + 挂载真实 BGM）
python3 -B tools/cli.py init /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --source /path/to/raw.mov --start 0 --duration 30 \
  --color-ref /path/to/color-ref.jpg \
  --bgm tech-house

# 2. 按需生成 Apple Silicon Vision 透明人像前景（用于背后大字或右下角无框抠像口播）
python3 -B tools/cli.py matte /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --id hero --start 6.0 --duration 6.0 --scale 720

# 3. 编写外部项目 timeline.json 后，单帧秒查效果
python3 -B tools/cli.py preview /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 --frame 240

# 4. 渲染 1080p 有声成片（自动生成 4x3 扫片图与 480 宽手机读字检查图）
python3 -B tools/cli.py render /Users/winter/Movies/WinterVideoAgentProjects/my-ep01
```

## 上游只读子模块

仓库包含 5 个固定版本的只读参考子模块（登记在 `library/sources.json`）：`video-talkcraft`、`video-shotcraft`、`anything2explainer`、`threeui`、`awesome-opus5-5-videos`。
