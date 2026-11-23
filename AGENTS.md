# Winter Video Agent v2 协作约定

## 项目定位与边界

这是一个以**成片视觉质感**为第一目标的个人视频制作 Agent 仓库。

- **工作模式**：Agent 负责理解内容、设计节奏与镜头编排（输出 `timeline.json` 或按需扩展定制场景）；仓库提供高完成度的视觉设计系统（`studio/`）和确定性预处理/渲染工具（`tools/`）。
- **仓库外置原则**：单期视频的原片、抠像 PNG、渲染缓存、预览图和成片一律放在仓库外的独立项目目录（如 `/Users/winter/Movies/WinterVideoAgentProjects/<project>/`），不在本仓库或上游子模块中生成视频文件与 `node_modules`。
- **上游子模块只读**：`video-talkcraft/`、`video-shotcraft/`、`anything2explainer/`、`threeui/`、`awesome-opus5-5-videos/` 为固定版本的只读来源快照，不直接修改。

## 三条一级视频流程

每个视频项目必须明确选择一条主流程：

1. **`talking-head`（核心旗舰 v2）**：16:9 电影感真人口播，采用「零半屏黑遮罩口播 + Apple Silicon Vision 人像抠像背后大字 + 全屏深色 MG 场景 + 3D 精装录屏/B-roll + SFX 卡点 + 干净电影双语字幕」，由 `tools/cli.py` + `studio/` 驱动。
2. **`product-promo`**：产品宣传与功能演示，沿用 `workflows/product-promo/native.py` 与 `video-shotcraft`。
3. **`knowledge-explainer`**：长视频知识讲解，沿用 `workflows/knowledge-explainer/` 与 `skills/winter-video-agent/references/knowledge-explainer.md`。

## 口播 v2 视觉规范

制作或续作口播视频时，必须先读取 `skills/winter-video-agent/SKILL.md`：

- **统一 16:9 输出（1920×1080, 30fps）**：如果是 4:3 原片，通过 `tools/cli.py init` 自动裁切为干净的 16:9 构图并裁掉原片底部旧字幕。
- **拒绝半屏黑遮罩与亮墙裸字**：口播画面保持 100% 自然透亮；需要强冲击力时用**人像前景抠像（背后巨幅大字）**，需要深度信息解释时**果断切全屏深色 MG 或 3D 精装录屏舞台**，不在亮色杂乱背景上硬堆大片裸文字或半边大黑幕。
- **声画与质检**：每次渲染必须保留完整原声并叠加克制的 SFX 卡点；交付前必须检查 `tools/cli.py render` 自动生成的 4×3 抽帧拼图，确认无重叠、无穿帮、无旧字幕露头。

## 目录职责

- `studio/`：Remotion 视觉设计系统（`design-system/`）、通用高质感场景库（`scenes/`）、SFX 映射（`audio/`）与统一数据驱动入口（`runner/`）。
- `tools/`：确定性工具箱（`cli.py`、`matte.swift` Apple Silicon Vision 人像抠像、`transcribe.py`）。
- `workflows/`：`product-promo/` 与 `knowledge-explainer/` 独立流程入口。
- `skills/winter-video-agent/`：Agent 制作指南与各流程参考。
- `docs/archive/`：v1 历史归档文档（完整 v1 代码保存在 `archive/v1-legacy` 分支与 `milestone/talking-head-reference-v1` 标签）。

## 验证与提交

- 文档变更执行 `git diff --check`。
- 子模块保持干净，不把素材、缓存、抠像 PNG、成片或大文件提交到 Git。
- 涉及 `studio/` 或 `tools/` 改动时，至少通过外部项目跑通一次真实预览或渲染并目视检查输出帧。
