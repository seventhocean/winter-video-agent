# Winter Video Agent (v2)

**Winter Video Agent v2** 是一个纯代码 + 本地硬件加速驱动的个人视频制作 Agent 仓库（不依赖 After Effects），目标是以**柱子哥级视觉质感（85%–90% 还原度）**高效产出高质量口播、产品宣传和知识讲解视频。

## 核心架构

- **[studio/](studio/)**：统一的 Remotion 视觉设计系统与数据驱动场景库
  - `design-system/`：微纹暗色舞台 `DarkStudioBg`、高光发丝玻璃卡片 `GlassCard`、双语章节眉标 `ChapterBadge`、干净电影双语字幕 `CinemaSubtitles`。
  - `scenes/`：8 大可复用场景积木——`behind-person-title`（零遮罩人像前景抠像背后大字）、`corner-hud`（角落胶囊/顶部路线图）、`dual-compare`（双端对照/痛点砸章）、`series-title`（电影级系列片头）、`global-node`（全球脉冲节点）、`hardware-breakdown`（双风扇机箱硬件拆解与外设划除）、`metric-bar-compare`（大倍数性能对比柱状图）、`broll-stage`（3D 精装真实录屏/截图舞台）。
  - `audio/`：9 种标准化轻量 SFX 音效映射（`swoosh` / `whoosh` / `pop` / `snap` / `soft` / `click` / `sparkle` / `impact` / `keyboard`）。
  - `runner/`：读取外部项目 `timeline.json` 直接渲染 1080p 30fps 成片。
- **[tools/](tools/)**：零重型依赖的媒体预处理与外部项目 CLI
  - `tools/cli.py`：`init` / `matte` / `preview` / `render` / `inspect` 一站式命令。
  - `tools/matte.swift`：调用 macOS Apple Silicon 原生 `Vision`（`VNGeneratePersonSegmentationRequest`）硬件加速生成发丝级透明人像前景 PNG 序列。
  - `tools/transcribe.py`：调用本机 `whisper-cli` 自动生成句级时间轴。
- **[workflows/](workflows/)**：保留 `product-promo`（ShotCraft 原生模板）与 `knowledge-explainer`（HyperFrames/Canvas）两条独立流程。
- **[skills/winter-video-agent/SKILL.md](skills/winter-video-agent/SKILL.md)**：Agent 导演与执行入口。

## 快速上手（口播 v2）

所有单期项目均创建在仓库外（例如 `/Users/winter/Movies/WinterVideoAgentProjects/<name>`）：

```bash
# 1. 初始化外部项目并自动裁切 16:9 干净原片（自动软链共享 Remotion 缓存与 SFX）
python3 -B tools/cli.py init /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --source /path/to/raw.mov --start 0 --duration 36

# 2. 按需对“背后大字”段落生成 Apple Silicon Vision 透明人像前景
python3 -B tools/cli.py matte /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 \
  --id server-hero --start 8.0 --duration 6.0

# 3. 编写外部项目 timeline.json 后，单帧秒查效果
python3 -B tools/cli.py preview /Users/winter/Movies/WinterVideoAgentProjects/my-ep01 --frame 375

# 4. 渲染 1080p 有声成片并自动生成 4x3 抽帧质检拼图
python3 -B tools/cli.py render /Users/winter/Movies/WinterVideoAgentProjects/my-ep01
```

## 上游只读子模块

仓库包含 5 个固定版本的只读参考子模块（登记在 `library/sources.json`）：`video-talkcraft`、`video-shotcraft`、`anything2explainer`、`threeui`、`awesome-opus5-5-videos`。v1 历史代码保存在 `archive/v1-legacy` 分支与 `milestone/talking-head-reference-v1` 标签。
