# 产品宣传原生模板接通记录 · 2026-10-12

本次将 ShotCraft 的完整 Ink Press 模板接入 Winter Video Agent。Codex 负责制作判断，脚本负责确定性执行；不另建镜头决策系统。当前完成的是模板技术接通，尚无用户认可的真实产品宣传片，不能称为第二条线的可用 MVP。

## 继承了什么

来源：`video-shotcraft` 提交 `e2d8928c57ef84701f9b0119ca4a1c28a62050c1` 的 `template/`。原生 `src/`、`public/`、package.json、Remotion 配置与 TypeScript 配置逐文件原样复制到外部工程，没有重新设计或简化动画。

完整十段保留：品牌压印、主卡聚光/推近/悬浮/归位、字卡呼吸、牌堆环绕/发牌/搜索筛选、详情行嵌入、论文列表堆叠与数字滚动、周报逐步揭示、结尾元素合影与字标落定。相机关键帧、缓动、停留、四处闪转场和原生 SFX 时序均保留。

自有实现是 `workflows/product-promo/native.py`，支持 `init/prepare/render`。外部副本保留独立原生场景模型，公共 `core.cli` 仍只适用于口播。新增依赖锁文件固定完整安装树，上游顶层依赖版本保留不变：Remotion 4.0.484、React 19.2.7、TypeScript 6.0.3。

## 外部项目与产物

- 项目：`~/Movies/WinterVideoAgentProjects/2026-10-12-shotcraft-native-integration/`
- 编辑工程：项目内 `work/shotcraft/`
- 成片：`renders/ink-press-native-v1.mp4`
- 冻结代码、素材与运行记录：`work/runs/ink-press-native-v1/`、`run.json`
- 六张关键画面：`preview/qa/overview-v1.jpg`
- 环境：`~/Library/Caches/WinterVideoAgent/shotcraft-e2d8928-a84c376589d8/`

视频 SHA-256：`45828b001d815a87d7aac2b188f268878244a046f0d62f6f7312a379af9d5a9a`。

运行使用 Node v24.19.0、Google Chrome 154.0.8037.98。模板准备和每版输出会做 TypeScript 编译；视频渲染命令与全部输入哈希在外部 run.json 中留存。项目路径和产物不提交到 Git，只有入口、锁文件、来源与说明在本仓库。

## 实际检查与边界

- 完整原生模板首次渲染成功：1920×1080、30fps、1085 帧，约 36.2 秒，H.264 视频与 AAC 48kHz 双声道音频。
- 逐文件比对确认原生源码与素材和固定上游完全一致，新增锁文件单独登记。
- 查看 f150/f340/f500/f665/f825/f1018 六张画面，覆盖主卡、发牌、详情、论文、周报及结尾；未观察到缺图或浏览器错误画面。
- 音频解码正常，平均音量 −25.1 dB、峰值 −2.2 dB，有音效输出且测量无削波。这是技术测量，不等同于主观听感验收。
- 已有项目、已有版本重复调用均拒绝覆盖，原成片哈希保持不变。
- 只输出一版完整模板，没有反复审美渲染或逐帧图片洪泛。用户评价状态保留 `awaiting-user`。

范围预览通过原生 `--frames` 参数实现，本次验证的是完整片，不另称短范围或工作台已单独验证。此片保留作者演示数据，仅作模板技术参考；真实宣传需换成目标产品的真实页面与品牌素材。尚未验证自由创作、157 张卡片全面调用、BGM 版本、工作台联动、剪映工程导出或正式交付链。

## 后续制作

下一步是把真实产品的页面、元素切片、坐标表、卖点及品牌信息交给 Codex，按对应成熟镜头逐镜适配。需要实际输入后才决定模板是否适合，不凭技术样例替用户选所有产品的视觉方向。知识讲解仍按 Anything2Explainer 原生结构推进，独立记录里程碑。

调用入口见 [Skill 的产品宣传说明](../skills/winter-video-agent/references/product-promo.md)。
