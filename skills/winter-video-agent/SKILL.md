---
name: winter-video-agent
description: Winter Video Agent v2 制作入口。以柱子哥级视觉质感（纯代码 Remotion + Apple Silicon Vision 人像抠像 + 全屏深色 MG + SFX 卡点）高效制作 16:9 真人口播、产品宣传和知识讲解视频。
---

# Winter Video Agent v2 — 导演与制作手册

## 主流程选择

| 主流程 | 入口 | 适用场景 |
| --- | --- | --- |
| `talking-head`（核心旗舰 v2） | `python3 -B tools/cli.py` + `studio/` | 真人口播、科技/AI 科普、工具评测与教程 |
| `product-promo` | `workflows/product-promo/native.py` + [参考说明](references/product-promo.md) | 产品宣传片、商业镜头演示（ShotCraft） |
| `knowledge-explainer` | `workflows/knowledge-explainer/` + [参考说明](references/knowledge-explainer.md) | 长视频知识讲解、A/B-roll 叙事 |

---

## 口播 v2 制作标准（核心原则）

1. **彻底告别“半屏黑遮罩”与“亮墙贴裸字”**：
   - 保留口播镜头时，原片 100% 自然透亮；仅放轻盈角落状态胶囊（`corner-hud`）或顶部横向路线图，绝不铺半屏大黑幕。
   - 情绪/核心概念强调段，使用 **Apple Silicon Vision 人像抠像**（`behind-person-title`），让巨幅渐变大字穿插在人物头肩背后。
   - 涉及原理、架构、对比、列表、真实界面时，**干脆利落切全屏深色 MG 或 3D 精装录屏舞台**，形成「自然口播 ↔ 背后巨字 ↔ 全屏深色 MG ↔ 真机/录屏证据」的高级节奏呼吸感。
2. **统一 16:9 电影级构图与字幕**：
   - `tools/cli.py init` 自动将 4:3 原片裁切为 1920×1080 并裁掉底部旧字幕；成片统一由 `CinemaSubtitles` 渲染清爽双语字幕。
3. **声画同步**：
   - 保留 100% 连续原声人声，在场景切换、元素弹出、印章砸落、完成态点亮处配克制的 SFX（`snap` / `whoosh` / `pop` / `impact` / `sparkle` / `click` / `soft`）。

---

## 口播 v2 标准执行步骤

1. **初始化外部项目**（严禁在仓库内生成视频文件）：
   ```bash
   python3 -B tools/cli.py init /Users/winter/Movies/WinterVideoAgentProjects/<project> \
     --source /path/to/source.mov --start <sec> --duration <sec>
   ```
2. **获取口播台词与时间点**：
   - 运行 `python3 -B tools/transcribe.py <project>/work/remotion/public/assets/source.mp4 --out <project>/transcript.json`；若本机无 whisper 模型，则抽密集缩略图读取原字幕时间点。
3. **导演规划与编写 `<project>/timeline.json`**：
   - 按 3–6 秒一个视觉节奏点，组合以下 8 个内置场景：
     - `behind-person-title`：零遮罩 + Vision 人像抠像背后巨字（需先跑 `tools/cli.py matte`）
     - `corner-hud`：`mode: "pill"` 角落胶囊 或 `mode: "roadmap"` 顶部路线图
     - `dual-compare`：双端对照/痛点砸章全屏 MG
     - `series-title`：电影级全屏系列片头卡
     - `global-node`：全球脉冲节点网络全屏 MG
     - `hardware-breakdown`：双风扇云端机箱硬件拆解 + 外设红线划除
     - `metric-bar-compare`：大倍数对比柱状图（如 `26×`）
     - `broll-stage`：真实录屏视频（`mediaType: "video"`）或截图（`mediaType: "image"`）的 3D 精装深色舞台 + 侧边解说要点卡
4. **按需生成人像前景抠像**（仅针对 `behind-person-title` 区间）：
   ```bash
   python3 -B tools/cli.py matte <project> --id <seg_id> --start <sec> --duration <sec>
   ```
5. **单帧快查 → 全片渲染 → 4×3 拼图质检**：
   ```bash
   python3 -B tools/cli.py preview <project> --frame <N>
   python3 -B tools/cli.py render <project>
   ```
   渲染会自动生成 `out/final-contact-sheet.jpg`。务必用图像工具目视检查所有场景无重叠、无穿帮、无旧字幕露头后再交付给用户。
