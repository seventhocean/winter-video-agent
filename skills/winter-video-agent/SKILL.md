---
name: winter-video-agent
description: Winter Video Agent v2.1 制作入口。融合柱子哥电影质感与实战口播工作流（参考图一键调色 + 实测气口粗剪 + 多形态人像叠加 + Apple Silicon Vision 抠像 + 11 大全屏 MG 场景 + 真实 BGM 自动闪避 + SFX 卡点），高效制作 16:9 真人口播、产品宣传和知识讲解视频。
---

# Winter Video Agent v2.1 — 导演与制作手册

## 主流程选择

| 主流程 | 入口 | 适用场景 |
| --- | --- | --- |
| `talking-head`（核心旗舰 v2.1） | `python3 -B tools/cli.py` + `studio/` | 真人口播、科技/AI 科普、工具评测与教程 |
| `product-promo` | `workflows/product-promo/native.py` + [参考说明](references/product-promo.md) | 产品宣传片、商业镜头演示（ShotCraft） |
| `knowledge-explainer` | `workflows/knowledge-explainer/` + [参考说明](references/knowledge-explainer.md) | 长视频知识讲解、A/B-roll 叙事 |

---

## 口播 v2.1 核心导演法则

1. **黄金前 30 秒优先法则**：
   - 长口播（>1 分钟）默认先只打磨并交付**开头 30 秒**，把节奏密度、视觉细节与整体调性确认到位后再铺全片，避免全片返工。
   - 开头前 3 秒节奏最密（1–1.5 秒内有视觉变化）；全片每 2–3 秒需有看得见的新变化，画面静止不超过 2 秒（背景粒子/呼吸/慢推持续托底）。
2. **彻底告别“半屏黑遮罩”与“亮墙贴裸字”**：
   - 灵活组合 **4 种人像呈现形态**：
     - **全屏透亮口播**：原片 100% 自然透亮，仅配轻盈角落胶囊或顶部路线图（`corner-hud`）。
     - **背后巨幅大字**：Apple Silicon Vision 抠像（`behind-person-title`），让大字穿插在人物头肩背后。
     - **全屏 MG + 圆形画中画 / 右下角无框人像抠像**：通过 `speaker-overlay`（`circle-pip` 或 `cutout-corner`），让真人口播无缝叠在全屏深色 MG 上，保持陪伴感不“断人”。
     - **左右分屏精装卡片**：`speaker-overlay`（`split-card`），左圆角口播 + 右高亮 Tips/要点卡片。
3. **硬性视觉纪律**：
   - **底部 170px 绝对字幕安全区**：任何卡片、画中画、装饰严禁压进底部 `y >= 910` 字幕带。
   - **全片至少 3 种转场**（`scan-sweep` / `slide-push` / `zoom-blur` / `fade`），同一种不连用 3 次。
   - **全局 A/B 核心词同色高亮**：通过 `timeline.subtitleHighlights` 固定全片 2 个核心概念的强调色，字幕与画面同色呼应；连续字幕无缝衔接不闪烁。
   - **480 宽手机读字自检**：关键文字在 1920 宽下保持清晰可读，每次渲染同步检查 `*-mobile-480w.jpg`。
4. **能给参考就不盲猜（调色 & BGM & 脚本）**：
   - **参考图一键调色**：生片发灰/偏色时，在 `init` 传入 `--color-ref <调好色的参考图>`，自动复刻通透色调。
   - **真实 BGM + 人声闪避**：严禁用代码硬合成廉价电子 BGM；通过 `--bgm <预设或音频路径>` 挂载真实音乐，人声段自动压低音量（ducking）并配 9 种标准 SFX 卡点。
   - **结构化脚本优先**：若用户提供 5 列表格脚本（`口播字幕 | 画面描述 | 花字 | 参考 | 素材`），严格按「画面描述」执行，留空处由 Agent 自主设计分镜。

---

## 口播 v2.1 标准执行流程

### 1. （可选）实测音频气口粗剪
对未剪气口的原始口播生片，先运行波形级气口粗剪（保留 ≤0.35s 自然停顿，开口前留 0.15s，说完留 0.2s，按停顿长度分级压缩长停顿，硬切不破坏原声）：
```bash
python3 -B tools/cli.py roughcut /path/to/raw.mov --out /path/to/roughcut.mp4
```

### 2. 初始化外部项目（含 16:9 裁切 + 参考图调色 + BGM）
```bash
python3 -B tools/cli.py init /Users/winter/Movies/WinterVideoAgentProjects/<project> \
  --source /path/to/source.mov --start <sec> --duration <sec> \
  [--color-ref /path/to/color-ref.jpg] \
  [--bgm tech-house | cat-walk | house-vibez | /path/to/music.mp3]
```

### 3. 获取时间戳与编写 `<project>/timeline.json`
运行 `python3 -B tools/transcribe.py <project>/work/remotion/public/assets/source.mp4 --out <project>/transcript.json`（若无本地模型则抽缩略图读取原字幕时间点）。

可用内置场景（17 个，支持组合、叠加、平滑推镜 `cameraCues` 与全局顶置章节进度条 `chapterBar`）：
- `behind-person-title`：零遮罩 + Vision 人像抠像背后巨字（需跑 `matte`）
- `kinetic-talking-head`：长口播镜头左右双侧浮动图标卡 + 斜角砸章（避免单调单侧词条，零暗遮罩）
- `contrast-cards`：全屏明亮实体 VS 对比舞台（安全 vs 高危 / 痛点 vs 方案，含砸章与 `VS` 徽章）
- `speaker-overlay`：`mode: "circle-pip"`（四角可选圆形画中画，支持 `objectPosition`/`zoom` 精准居中）、`mode: "cutout-corner"`（右下/左下角无框抠像口播，需跑 `matte`）、`mode: "split-card"`（左右分屏 Tips 卡片或竖图速查卡 `rightImage`）
- `element-card-matrix`：化学元素周期表式模型/产品对比矩阵卡片（含原子序数、套餐徽章与主力推荐光环）
- `before-after-split`：双窗前后对比舞台（内置左侧隐私模糊 `privacyBlurLeftPct` 与底部可抄写代码横幅）
- `annotated-zoom-stage`：真实界面局部聚焦 + 动态荧光聚光框 + 竖向语义标尺（如 `最严—最松`）+ 可选上下文压缩条 `contextBar`
- `top-chapter-bar`：顶置极简章节进度面包屑（亦可通过 `timeline.chapterBar` 全片自动常驻）
- `corner-hud`：`mode: "pill"`（角落胶囊）或 `mode: "roadmap"`（顶部横向路线图）
- `dual-compare`：双端对照 / 痛点砸章全屏 MG
- `series-title`：电影级全屏系列片头卡
- `timeline-flow`：横向 3–4 步流程时间轴卡片
- `table-spotlight`：多列表格聚光灯高亮（压暗其余列，动态切焦点）
- `global-node`：全球脉冲节点网络全屏 MG
- `hardware-breakdown`：双风扇机箱硬件拆解 + 外设红线划除
- `metric-bar-compare`：大倍数对比柱状图（如 `26×`）
- `broll-stage`：真实录屏视频或截图的 3D 精装舞台 + 侧边要点卡

### 4. 按需生成 Apple Silicon Vision 人像抠像
```bash
# 全屏背后大字用 --scale 720；角落无框抠像口播可用 --scale 540（更快更轻）
python3 -B tools/cli.py matte <project> --id <seg_id> --start <sec> --duration <sec> --scale 720
```

### 5. 单帧快查 → 全片渲染 → 双图质检
```bash
python3 -B tools/cli.py preview <project> --frame <N>
python3 -B tools/cli.py render <project>
```
渲染自动生成 `out/final-contact-sheet.jpg`（4×3 全片扫片）与 `out/final-mobile-480w.jpg`（手机竖屏 480 宽读字检查图）。交付前必须目视检查这两张图。

### 6. 时间码精准反馈迭代（省 Token）
多轮修改时，按 `[时间码 | 画面问题 | 局部/全局]` 记录修改清单，直接修改对应区间并用 `preview --frame <N>` 局部复核，不反复重看整片。
