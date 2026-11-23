# 产品宣传：ShotCraft 原生执行

这是 `product-promo` 的独立入口，保留 ShotCraft 的内部场景、页面坐标、相机关键帧、字卡、转场和 SFX 帧表。Codex 负责理解产品与安排镜头；脚本仅执行文件准备、环境固定、编译、渲染和记录，不生成创意决策。

## 当前范围

固定来源是 `video-shotcraft` 提交 `5a2e98daade313c4f376120f38427eb19a108e8c` 的 `template/`。当前入口支持 Ink Press 原生模板 `AiflPromo`，默认 1920×1080、30fps、1085 帧，十段场景、有音效、无 BGM。完整模板执行验证与真实产品制作的认可分开记录；不代表 157 张卡片、自由创作、工作台、剪映导出都已接入。

现有口播 `core.cli` 不控制此项目，不转换成口播 SHOTBOOK 或 semantic-plan。准备好后项目副本独立运行，不再 import 子模块。

## 开始真实制作

1. 读取 `video-shotcraft/SKILL.md`，查看产品资料和页面，再按用户要求选模板、自主创作或共同创作。这里的技术模板验证不替未来实际产品选择模式。
2. 模板模式先完整读 `video-shotcraft/template/TEMPLATE.md`，检查完整模板产物。使用其他卡片先解析 Gallery 索引，读准确卡片及对应 demo TSX，不能凭名称重写简化动画。
3. Codex 将产品、核心卖点、发布规格、视觉依据与逐镜施工写到外部项目 `decisions/`。真实产品界面使用实际截图、元素切片及坐标表；模板演示界面不作为真实产品证据。每镜说明观众要理解什么、哪个对象是主角、动作起止、阅读停留、衔接及音效。
4. 模板不适合时直接使用上游成熟自由创作路径。下面命令只接通模板，不把所有制作强制塞进 Ink Press。

## 固定保存位置

- 单期项目：`~/Movies/WinterVideoAgentProjects/<project-id>/`
- 原生可编辑工程：项目内 `work/shotcraft/`
- 输入、来源与决定：`input/`、`assets/`、`decisions/`
- 范围预览：`preview/<version>.mp4`
- 全片结果：`renders/<version>.mp4`
- 每版冻结副本与运行记录：`work/runs/<version>/` 与其中 `run.json`
- 依赖：`~/Library/Caches/WinterVideoAgent/shotcraft-<source>-<lock-hash>/`
- 正式交付目录：`deliverables/`；按用户要求再复制到对应 `~/Movies/Videos/` 目录。

初始化只在外部目录创建项目，拒绝覆盖已有目录。源码和素材原样复制到外部工程，记录提交、原路径和逐文件哈希。依赖单独固定为 Remotion 4.0.484，不与口播或讲解运行时混装。锁文件由本仓库维护，上游无锁文件；顶层版本完全保留上游 package.json。

## 命令

从 Agent 仓库根目录执行，路径换成本期项目。Node 与浏览器必须传入当前真实存在的可执行文件：

```bash
python3 -B workflows/product-promo/native.py init \
  "$HOME/Movies/WinterVideoAgentProjects/2026-10-12-shotcraft-native-integration"

python3 -B workflows/product-promo/native.py prepare \
  "$HOME/Movies/WinterVideoAgentProjects/2026-10-12-shotcraft-native-integration" \
  --node /path/to/node \
  --browser '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# 原生帧号从 0 开始，包含两个端点；此段输出 preview/。
python3 -B workflows/product-promo/native.py render \
  "$HOME/Movies/WinterVideoAgentProjects/2026-10-12-shotcraft-native-integration" \
  --version detail-v1 --frames 465-564

# 按用户授权输出全片，保存到 renders/。
python3 -B workflows/product-promo/native.py render \
  "$HOME/Movies/WinterVideoAgentProjects/2026-10-12-shotcraft-native-integration" \
  --version product-v1
```

`prepare` 会复用相同锁文件的共享依赖，检查版本并编译，环境记录在 `project.json`。需要交互预览时，可在外部原生工程运行已安装的 Remotion Studio，不新建网页或时间轴。

编辑工程保留上游 `src/aifl/Main.tsx` 中的 `AIFL_SHOTS/TITLE_CARDS/CAPTIONS/SFX`；页面坐标在 `live-layout.json`，运镜在 `live/PageCam.tsx` 与各场景文件中。换产品时替换素材、布局、文案、品牌与必要构图参数，沿用成熟缓动和停留预算。改镜头结构时同步原生 `src/workbench.ts`，当前不宣称工作台联动已验证。

## 版本与验证

渲染前冻结当前工程和素材副本。每个版本名只能用一次，拒绝覆盖结果或快照。保存源码/素材哈希、锁文件、工具版本、完整命令、媒体参数、视频哈希和执行状态；失败保留记录，用新版本名重试。未获用户评价的产物为 `awaiting-user`，不写为审美通过。

只做与改动相关的编译、真实输出检查和必要的画面/动作/声音查看，不自动逐帧导出、不多轮盲目重渲。项目内快照是版本资产，未确认可丢弃前不删除；本入口暂不接入口播 `clean/deliver`，需要清理或正式交付时依据具体项目记录执行。
