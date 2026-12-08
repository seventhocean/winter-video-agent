# Winter Video Agent v2.5 协作约定

## 项目定位与边界

这是一个以**成片视觉质感**为第一目标的个人视频制作 Agent 仓库（纯自研核心引擎，零 Git 子模块）。

- **工作模式**：Agent 负责理解内容、设计节奏与镜头编排（输出 `timeline.json` 或按需扩展定制场景）；仓库提供高完成度的视觉设计系统（`studio/`）和确定性预处理/渲染工具（`tools/`）。
- **仓库外置原则**：单期视频的原片、粗剪、抠像 PNG、渲染缓存、预览图和成片一律放在仓库外的独立项目目录（如 `/Users/winter/Movies/WinterVideoAgentProjects/<project>/`），不把视频文件提交进 Git。Remotion 依赖统一由仓库根目录 `package.json` + `node_modules/` 管理（已加入 `.gitignore`），单期外部项目自动软链复用根目录 `node_modules/`。
- **外部只读参考库**：高价值上游参考源码已外置至 `/Users/winter/Documents/Project/winter-video-references/`（含 `video-talkcraft`、`video-shotcraft`、`threeui`，登记于 `library/sources.json`）。本仓库主线运行时对外部参考库**零依赖**，仅在扩充新动效、质检思路或 3D Shader 时按需查阅。

## 视频主流程

- **`talking-head`（核心旗舰 v2.5）**：16:9 电影感真人口播，采用「参考图调色 + 实测气口粗剪 + 零半屏黑遮罩口播 + 多形态人像叠加（圆形 PIP / 无框抠像 / 左右分屏）+ Apple Silicon Vision 背后巨字 + 17 大内置场景（明亮炭灰实体卡片编辑风）+ 自适应原比例窗口与构图审计 + 真实 BGM 自动闪避 + SFX 卡点 + 关键词高亮电影双语字幕 + 原生 4K 分块渲染」，由 `tools/cli.py` + `studio/` 驱动。
- **`knowledge-explainer`（兼容模板真源）**：长视频知识讲解 HyperFrames 模板保留于 `workflows/knowledge-explainer/` 与 `skills/winter-video-agent/references/knowledge-explainer.md`，供 `Winter-video-workspace` 的 `npm run new:explainer` 兼容调用。
- **产品宣传片**：已独立由 `Winter-third-party-skill/video-shotcraft`（配合外部 `/Users/winter/Documents/Project/winter-video-references/video-shotcraft`）承接，不再在当前仓库维护旧版封装脚本。

## 口播 v2.5 视觉与制作规范

制作或续作口播视频时，必须先读取 `skills/winter-video-agent/SKILL.md`：

- **统一 16:9 输出（默认 1080p，支持 `--4k` 真 3840×2160 分块超清导出）**：4:3 原片通过 `tools/cli.py init` 自动裁切为干净 16:9 构图并裁掉原片底部旧字幕；支持 `--color-ref` 一键复刻参考图色调。
- **拒绝半屏黑遮罩与亮墙裸字**：口播画面保持 100% 自然透亮；强调段用**人像前景抠像背后大字**或**左右双侧浮动卡**，信息密集段**果断切全屏舞台或精装录屏舞台**，并可按需叠放**圆形画中画或右下角无框抠像口播**。
- **素材原比例严丝合缝贴合（零裁切 · 零黑边 · 零无效留白）**：带图/录屏场景由 `tools/cli.py` 自动探测并注入 `mediaAspect`，窗口按真实比例贴合；UI 截图一律默认 `fit: "contain"` 不切边缘，竖图/方图右侧配 2–3 张 `sideNotes` 均衡视觉重量，渲染前先过 `tools/cli.py audit`。
- **底部 170px 字幕安全区 & 480 宽可读性**：任何画面元素不得压进底部字幕带；交付前必须目视检查 `tools/cli.py render` 自动生成的 4×3 扫片图与 480 宽手机读字图。
- **黄金前 30 秒优先 & 时间码精准迭代**：长视频先打磨前 30 秒验证调性，再铺全片；修改按时间码局部定位，减少冗余返工。

## 目录职责

- `studio/`：Remotion 视觉设计系统（`design-system/`）、17 个高质感通用场景库（`scenes/`）、内置音轨资产（`assets/sfx/` 与 `assets/bgm/`）、SFX 映射（`audio/`）与统一数据驱动入口（`runner/`）。
- `tools/`：确定性工具箱（`cli.py`、`matte.swift` Vision 人像抠像、`color_match.py` 参考图调色、`roughcut.py` 波形气口粗剪、`transcribe.py` 本地 Whisper DTW 转写）。
- `workflows/knowledge-explainer/`：HyperFrames 知识讲解兼容模板真源。
- `library/sources.json`：外部只读参考仓库登记表。
- `skills/winter-video-agent/`：Agent 制作指南与知识讲解参考。

## 验证与提交

- 文档变更执行 `git diff --check`。
- 不把单期项目素材、缓存、抠像 PNG、成片或 `node_modules/` 提交到 Git。
- 涉及 `studio/` 或 `tools/` 改动时，至少通过外部项目跑通一次真实预览或渲染并目视检查输出帧。
