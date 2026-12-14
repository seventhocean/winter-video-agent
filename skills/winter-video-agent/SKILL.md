---
name: winter-video-agent
description: Winter Video Agent v2.5.1 制作入口。融合电影感编辑风美学与实战口播工作流（参考图一键调色 + 实测气口粗剪 + 多形态人像叠加 + Apple Silicon Vision 抠像 + 17 大内置场景 + 原比例自适应构图审计 + 真实 BGM 自动闪避 + 原生 4K 分块渲染），高效制作 16:9 真人口播视频。
---

# Winter Video Agent v2.5.1 — 导演与制作手册

## 主流程选择

| 主流程 | 入口 | 适用场景 |
| --- | --- | --- |
| `talking-head`（核心旗舰 v2.5.1） | `python3 -B tools/cli.py` + `studio/` | 真人口播、科技/AI 科普、工具评测与教程 |
| `knowledge-explainer`（兼容模板） | `workflows/knowledge-explainer/` + [参考说明](references/knowledge-explainer.md) | 配合 `Winter-video-workspace` 的长视频知识讲解 |

> 注：前端网页/产品宣传大片路由至 `Winter-third-party-skill/video-shotcraft`；外部高价值参考源码（`video-talkcraft` / `video-shotcraft` / `threeui`）位于 `/Users/winter/Documents/Project/winter-video-references/`（登记在 `library/sources.json`），本引擎运行时对其零依赖。

---

## 口播 v2.5.1 核心导演法则

1. **黄金前 30 秒优先法则**：
   - 长口播（>1 分钟）默认先只打磨并交付**开头 30 秒**，把节奏密度、视觉细节与整体调性确认到位后再铺全片，避免全片返工。
   - 开头前 3 秒节奏最密（1–1.5 秒内有视觉变化）；全片每 2–3 秒需有看得见的新变化，画面静止不超过 2 秒（背景粒子/呼吸/慢推持续托底）。
2. **彻底告别“半屏黑遮罩”与“亮墙贴裸字”**：
   - 灵活组合 **4 种人像呈现形态**：
     - **全屏透亮口播**：原片 100% 自然透亮，仅配轻盈角落胶囊或顶部路线图（`corner-hud`）。
     - **背后巨幅大字**：Apple Silicon Vision 抠像（`behind-person-title`），让大字穿插在人物头肩背后。
     - **全屏 MG + 圆形画中画 / 右下角无框人像抠像**：通过 `speaker-overlay`（`circle-pip` 或 `cutout-corner`），让真人口播无缝叠在全屏深色 MG 上，保持陪伴感不“断人”。
     - **左右分屏精装卡片**：`speaker-overlay`（`split-card`），左圆角口播 + 右高亮 Tips/要点卡片。
3. **硬性视觉与构图纪律（零裁切 · 零黑边 · 零无效留白）**：
   - **底部 170px 绝对字幕安全区**：任何卡片、画中画、装饰严禁压进底部 `y >= 910` 字幕带。
   - **素材原比例严格贴合（杜绝「显示不全」与「黑边/大片空白」）**：
     - 所有带截图/录屏的场景（`annotated-zoom-stage`、`before-after-split`、`broll-stage`、`speaker-overlay` 竖图）均内置 `mediaAspect` 自适应窗口引擎，由 `tools/cli.py` 自动探测素材真实宽高比注入；**UI 截图/录屏一律默认 `fit: "contain"`**（窗口本身严丝合缝贴合图片比例，100% 展示无裁切、窗口内零黑边；严禁对 UI 截图滥用 `fit: "cover"` 切掉左侧或边缘！）。
     - **竖图/方图信息密度平衡**：当图片宽高比 `< 1.25`（如菜单列表、权限弹窗、竖版对比图）时，右侧严禁只放 1 张孤零零的小卡片留大片黑底，必须配 **2–3 张结构化 `sideNotes` 卡片**（或配 `scaleMeter`）使左右视觉重量均衡。
     - **超宽横条自动上下排布**：当截图宽高比 `>= 2.25`（如宽条命令栏）且带 `sideNotes` 时，窗口自动宽幅置顶 + 卡片在下方横向平铺，保证小字清晰且无上下大黑边。
     - **精准像素百分比聚光框**：`callouts` 的 `x, y, w, h`（`0..100`）均严格对应图片自身真实像素区域（0%=左/顶边，100%=右/底边），不再受黑边偏移影响。
   - **全片至少 3 种转场**（`scan-sweep` / `slide-push` / `zoom-blur` / `fade`），同一种不连用 3 次。
   - **全局 A/B 核心词同色高亮**：通过 `timeline.subtitleHighlights` 固定全片 2 个核心概念的强调色，字幕与画面同色呼应；连续字幕无缝衔接不闪烁。
   - **480 宽手机读字自检**：关键文字在 1920 宽下保持清晰可读，每次渲染同步检查 `*-mobile-480w.jpg`。
4. **能给参考就不盲猜（调色 & BGM & 脚本）**：
   - **参考图一键调色**：生片发灰/偏色时，在 `init` 传入 `--color-ref <调好色的参考图>`，自动复刻通透色调。
   - **真实 BGM + 人声闪避**：严禁用代码硬合成廉价电子 BGM；通过 `--bgm <预设或音频路径>` 挂载真实音乐，人声段自动压低音量（ducking）并配 9 种标准 SFX 卡点。
   - **结构化脚本优先**：若用户提供 5 列表格脚本（`口播字幕 | 画面描述 | 花字 | 参考 | 素材`），严格按「画面描述」执行，留空处由 Agent 自主设计分镜。

---

## 口播 v2.5.1 标准执行流程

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

### 5. 构图审查 → 单帧快查 → 全片渲染（支持 `--4k` 与分块容错）→ 双图质检
```bash
python3 -B tools/cli.py audit <project>
python3 -B tools/cli.py preview <project> --frame <N>
# 1080p 快速出片，或加 --4k --chunk-frames 2500 导出真 4K 超清成片（自动断点续跑）
python3 -B tools/cli.py render <project> [--4k --chunk-frames 2500] [--force]
```
素材检查出现 `ERROR` 时先修复对应文件或时间轴字段，构图 `WARN` 需目视复核。音效名称以 [预设表](../../studio/audio/presets.json) 为准，旧版文件名简写会自动转换，重导旧片时复听音效。

分块中断后用同一命令续跑。时间轴、素材、场景代码或输出参数变化时会自动重渲全部分块，输入相同时只补缺失或损坏的分块。需要强制重渲才加 `--force`。有声项目每次均在画面分块完成后进行整轨混音。

渲染前必须先过 `audit` 排查裁切风险与右侧留白，并用 `preview` 目视复核带图关键帧；渲染自动生成 `out/final-contact-sheet.jpg`（4×3 全片扫片）与 `out/final-mobile-480w.jpg`（手机竖屏 480 宽读字检查图）。交付前必须目视检查这两张图（重点核对图片是否完整无裁切、窗口内是否零黑边、画面无大片无效留白）。

### 6. 时间码精准反馈迭代（省 Token）
多轮修改时，按 `[时间码 | 画面问题 | 局部/全局]` 记录修改清单，直接修改对应区间并用 `preview --frame <N>` 局部复核，不反复重看整片。
