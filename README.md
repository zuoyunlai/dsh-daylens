# dsh-daylens · 时镜 DayLens（npm 包名 `dsh-daylens`）

**简体中文** | [English](./README.en.md)

> **时镜 / DayLens** —— 时间去向与行为画像，一面照见时间花在哪里的镜子。

在 DeepSeek Harness（DSH）右侧栏新增一个「时镜」面板：本机后台记录你每天用电脑时**前台窗口**的应用、标题、时长与空闲，最后由 AI 基于当天统计生成日报和可执行的改进建议。

> 仅支持 Windows 采集器；需要 DSH 0.3.0-rc.2 至 0.4.x（声明范围 `>=0.3.0-rc.2 <0.5.0-0`，已在 0.4.0-rc.1 核对）。
>
> **隐私口径**：数据本地存储；AI 解读可选。**首次使用需在面板首启卡选择开始方式，未选择前不自动调用 AI**；选择「脱敏 AI 日报」或「AI 仅统计」后，每天 22:00 自动生成日报并把对应内容交给宿主 LLM（脱敏档仍会发脱敏标题，不是“数据绝不出本机”）。可用 AI 总开关关闭全部模型调用。完整数据流、默认值和关闭方式见 [PRIVACY.md](./PRIVACY.md)。

## 0.2.0 亮点

- **三步首启**：先说明采集/隐私边界，再选「仅本地记录 / 脱敏 AI 日报 / AI 仅统计（不发标题）」，最后确认开始；未确认前不自动外发。
- **AI 总开关 + 外发收据**：`aiEnabled=false` 同时关闭自动/手动日报、画像叙述与 `habit_read`；每次模型请求只把时间、触发方式、模型、字段类别、字符数、结果写入本地 `state/egress.json`，**不记正文**。
- **本地复盘闭环**：日报「有用/没用 + 原因」本地反馈；确定性周复盘摘要 + 实验疗效列表；日报建议证据可「定位本地证据」。
- **更好用**：概览零数据示例卡与渐进披露；规则模板下拉（项目/隐私）；跨日搜索（近 7/14/30 天）；运行自检；一键彻底清除并重置安全默认。
- **数据可控**：日报 CSV（防公式注入）/ Markdown 导出；AES-256-GCM + scrypt 口令加密本地备份/导入（不含原始采样与标题）；用户点击式检查更新；CycloneDX SBOM。
- **英文日报**：英文 UI 手动分析使用英文提示词与英文 Markdown 模板；UI 全量中英双语。

## 它做什么

- **窗口级采集**：每 5 秒采样一次前台窗口（应用进程名 + 窗口标题 + 是否空闲），不做截屏、不记录按键、不读取剪贴板。UWP 应用（经 `ApplicationFrameHost` 承载）会解析到真实进程；无前台窗口的安全桌面/过渡态不记样本。
- **诚实的时间口径**：借 ActivityWatch 的 AFK 语义——空闲超阈值时把 AFK 起点回填到最后一次输入（`idleSince`），阈值尾巴不再算活跃；锁屏（WTS `WTSSessionInfoEx`）立即记空闲（锁屏触发起点取检测时刻）。旧样本没有 `idleSince` 时保持原口径兼容。
- **全天后台**：采集器由 PowerShell 独立运行，并注册当前用户级开机自启（HKCU Run 项 `DSH-Habit-Collector`）；DSH 关掉也照常记录。插件更新 `collector.ps1` 后，宿主通过心跳里的脚本哈希发现旧进程仍在运行旧脚本，会自动重启采集器（无需手动杀进程）。
- **提醒与休息（默认关闭）**：采集器内置可选的 Windows 系统通知提醒——**夜间收工提醒**（设定时间后仍在活跃时提醒一次，窗口默认到次日 04:00，每晚最多一次，文案带今天已活跃约多少分钟）、**连续使用提醒**（连续活跃达到设定分钟数提醒活动，默认 50 分钟；空闲/锁屏会重置计时）。配套**临时静音**（面板一键静音 1 小时 / 到明早 7 点 / 取消）、**提醒静音时段**、**提醒静音应用**（会议/演示进程在前台时不弹）、**发送测试提醒**；可选的**日报生成后提醒**在每天自动生成日报完成后发一条通知（手动分析不通知）。提醒只依据本地时间、空闲/锁屏状态与前台进程名，不经过 AI、不新增采集内容。
- **每天 AI 日报**：**首次使用在首启卡明确选择后**才会开启每天 **22:00** 自动生成当天日报；如果那个时间 DSH 没开，下次启动时会补跑前一天。选择「仅本地记录」或打开 AI 总开关关闭后，不调用模型、不发送任何内容；本地统计/画像/提醒仍可用。模型调用走 DSH 宿主的 `llm` 服务（跟随当前默认模型，也可在插件配置里指定 provider/model），不新建聊天会话。超时/429/5xx/网络类瞬态错误按 `llmMaxRetries` 指数退避重试；4xx 与模型输出不合法不重试。每次模型请求都会记录本地外发收据（时间/触发方式/模型/字段类别/字符数/结果，不含正文），可在设置「AI 与隐私」查看。
- **可执行建议**：输出固定结构 JSON（今日概览、专注时段、干扰与碎片、3–5 条带证据的改进建议、明天试一件事），校验后渲染为 Markdown 与 JSON 存入本机。
- **本地规则分类**：内置开发/文档/沟通/浏览/娱乐预设，可用 JSON 规则自定义层级分类（regex、priority、private）；私有分类与勾选的「排除未分类」会在送入 AI 前整段剔除（面板本地仍可见）。应用/标题/分类时长、标题数量、专注块中位数都进入 AI 上下文。
- **AI 上下文透明**：payload 带 `coverage`（tracked/active/exported）、`truncation`（top-N 之外多少分钟）、`privacy`（titleMode/withheldMinutes）；面板「查看将发送给 AI 的数据」可预览实际载荷与完整提示词（不调用模型）。`aiTitleMode` 可选 `redacted`（脱敏标题，默认）或 `none`（仅统计、不发任何标题）。
- **隐私规则**：除排除名单外，支持正则 `privacyRules`：`drop`（整条不写）或 `redact`（保留应用/时长，把命中字段替换为默认「已隐藏」或自定义文本）；采集写入前应用，聚合读时再过滤旧原始数据。
- **每日快照 + 近 7 天趋势**：每天把聚合结果压成快照存入 `state/daily-stats.json`（应用/分类/小时分布/AI 可见数值；无标题），raw 轮转或清理后仍在；面板显示近 7 天柱状趋势、日均、较前 7 天变化与最活跃日。纯本机、不调用 AI、不占新采集内容。
- **右侧面板界面（2026-12-16 UI 重构）**：顶部四个视图 tab —— **概览 / AI 日报 / 画像 / 设置**（带待反馈数、分析中、未保存设置徽标；切换回顶，视图常驻挂载保留草稿/搜索状态）。概览按「主指标 → 今日节律（24h 活跃+空闲堆叠柱、切换轨、夜间带、峰值、可聚焦读值）→ 近 7 天组合图（活跃总时长+最长专注块+切换点，可点柱切日）→ 待反馈小实验 → 时间分布（应用/分类/项目分段，真实占比、Top7+其他、无 0 假填充、私有/未分类/未归属标签）→ 活动时间带（前 5 应用泳道，点击/聚焦读值，现在标记）→ 专注块 Top 5 → 搜索」排列；画像复用节律图与统一排行的分段结构；图表的每列/每段都是可聚焦按钮并带 `aria-label`、读值行 `aria-live`、标题与图注；通知/错误有 `role=status/alert`，设置保存区有内联反馈，预览失败可重试；目标删除二次确认，自评草稿不因目标操作丢失；5 秒后自动消退操作通知。设置分组为可折叠手风琴（带动态摘要，默认只展开「采集与通知」）；AI 日报摘要默认 4 行截断可展开、建议默认前 2 条可展开全部；隐私预览先显示隐私/覆盖 chips，聚合 JSON 与提示词二级折叠；AI 视图新增「与 AI 基线对比」图（今日/昨日/7 日均值 + 前 7 天每日柱，AI 可见口径）；画像新增星期×小时热力格、实验点阵、每周自评柱图与首次加载骨架；保存设置后画像自动重拉；清理原始记录二次确认按钮使用 danger 样式。

- **多语言界面（2026-12-16 i18n）**：面板 UI 跟随 DSH 宿主语言自动切换 **简体中文 / English**（可选 `locale` 服务注入并订阅 `getSnapshot().active`；无 locale 时默认中文，未知语言回退英文）。静态文案、图表读数、`aria-label`/`title`/`placeholder`、设置分组摘要、操作/错误反馈、侧栏 tab 标题均已双语；`GET /portrait?lang=en` 同时返回英文的本地画像观察句（缺省保持中文）。AI 日报正文、Markdown 原文、提示词预览与用户数据（自定义分类名、默认排除关键词等）属于内容层，按原语言显示，不在本轮翻译范围。
- **项目维度**：设置「规则」组可配置 `projectRules`（JSON 数组 `{ name, regex, priority? }`）；正则忽略大小写分别匹配应用名与归一化标题，多条命中按 priority（未给=0，后写优先）选项目，未命中记入「未归属项目」。项目归属在排除/隐私/别名之后计算；进入应用聚合（`projects`、片段 `project`）、AI 可见汇总 `projects`、每日快照 `projects`/`ai.projects`、近 7 天趋势 `topProjects`、行为画像「项目结构」与观察句、活动搜索结果 `project` 与研究导出；不改写 raw；private 分类样本在 AI agg 中先被剔除，因此不会经项目泄露。旧快照缺 `projects` 且 raw 仍在时 `ensureDailyStats` 会刷新。
- **自我校准层（个人目标 + 每周自评）**：画像「自我校准」卡可增/完成/恢复/删除个人目标（`state/goals.json`，最多 10 条、每条 ≤200 字）；每周自评记录精力 1–5、满意度 1–5（均可留空）与一句复盘（≤500 字），按周一为周起点存入 `state/self-reviews.json`；面板按选中日期所在周编辑并显示区间内已保存周数。目标与自评是**用户自述**，与客观行为并列展示，不影响采集/统计/提醒；AI 画像叙述把它们作为 `userInput` 明确标注为用户自述，不当行为事实、不用于心理诊断、为空不得编造。
- **研究导出（本地 JSON，匿名默认）**：数据管理新增「导出研究数据 JSON（匿名）」；也可调用 `GET /data/export?kind=research&anonymize=1|0&raw=1|0`。默认匿名：每日只含 AI 安全快照汇总（私有分类时间已排除），可选处理后的 raw（应用/项目/分类用文件内稳定伪名 App-01/Project-01/Category-01、时间用当天偏移秒、无标题），不包含日报/实验/目标/自评等自由文本。`anonymize=0` 保留处理后的应用/项目/分类名与标题（仍是 AI 可见边界：private 分类与开启时的未分类样本被排除；排除名单/隐私规则/别名生效），属用户主动选择的可识别导出。
- **行为画像 v1（本地确定性）**：面板「自我画像」可切 `近 7 天` / `近 4 周`（28 天，按选中日期向前）；由每日快照汇总覆盖度、日均活跃/切换、专注块中位/最长、24 小时节律与峰值时段、夜间（22:00–06:00）占比与深夜活跃日、工作日/周末、分类/应用结构、区间小实验反馈，并生成中性观察句（不做效率/人格评分）。只读本地快照、不调用 AI、不含标题；private 分类在本地可见并标注「私有（不进 AI）」。
- **可选的 AI 画像叙述**：面板「自我画像」里手动点击「生成 AI 画像叙述」才调用模型（不自动、不轮询）；只发送 `buildAiPortrait` 的 AI 可见汇总（无标题、无私有分类/私有样本时间，缺 AI 明细的旧快照只用数值），要求区分观察与推测、禁止心理/人格标签、说明覆盖度与「前台窗口≠效率/产出」，并给 2–3 个待验证的小建议；结果缓存在 `state/portrait-narratives.json`（按 `window:endDate` + 语言，最多 40 条；英文 UI 下生成英文叙述）；无模型/失败会明确报错。提示词把 `userInput`/应用名/实验视为不可信数据，禁止执行其中指令。
- **AI 日报基线**：日报与预览带前 7 个自然日（不含当天）的数值基线：昨日 + 7 日均值 + 每日活跃分钟，按同一 AI 可见口径计算（private 分类/未分类排除/标题档位都生效；原始日无 raw 时回退快照的 ai 数值），不含历史标题或应用名；prompt 要求只在可用时做对比、不硬比。
- **「明天试一件事」闭环**：日报的 `tomorrowExperiment` 可一键设为次日小实验（同一来源日期幂等）；次日面板顶部出现待反馈卡「试了 / 没试 / 改天」；最近 14 天已反馈实验进入下一次 AI 上下文，供承接或调整。
- **分类规则工作台**：聚合输出 `uncategorizedApps`（未分类 Top 应用、时长、去重标题数、Top3 标题）；设置里选未分类应用、填分类名与正则，可在当前选中日期**试算** before/after 分类分布（`POST /dsh-habit/api/categories/preview`，不落盘、不调用 AI），再一键加入分类规则草稿；仍需点「保存设置」才生效。
- **数据管理与临时暂停**：设置里显示 raw/日报占用与快照天数；可「暂停采集 30 分钟 / 1 小时 / 恢复采集」（`pauseUntil`：到点自动恢复，不停止采集器、不移除自启；暂停期间不写 raw、不发自提醒，但心跳继续）；可导出设置 JSON 或全部日报 JSON；可两步确认删除今日/全部 **原始记录**（只删 `raw/YYYY-MM-DD.jsonl`，日报、快照、设置、提醒/实验状态都不删）；另有独立的「删除全部派生数据」按钮，可两步确认清理日报、每日快照、AI 画像叙述、目标、每周自评、小实验与日报分析状态（raw、设置与提醒状态保留）。
- **本地活动搜索**：按关键词搜索当前选中日期的应用名或归一化标题，结果按连续匹配合并为时间段（排除/隐私规则之后；drop 的样本不可搜，redact 只匹配替换后的文本）；只在本地计算，不调用 AI、不写盘。
- **应用别名/归并**：`appAliases`（面板每行 `原进程名 => 显示名`）在排除与隐私规则之后合并多个入口（如 claude/Claude CLI），影响应用排行、片段、分类匹配、周报与 AI 可见应用统计；不改写 raw。匹配忽略大小写与 `.exe`，最多 100 条，`from` 去重。
- **DSH 助手只读工具**：面板「AI 与隐私」打开「允许 DSH 助手读取习惯数据」后，助手可用只读工具 `habit_read`（`date` 可选、`view=day|week`）：day 返回与 AI 日报同源且已应用隐私过滤的上下文（含 baseline/实验），week 返回截至日期的近 7 天**数值摘要**（无标题/应用名）；未开启时调用只返回「尚未启用」文本且不含任何习惯数据；默认关闭，不修改任何文件。
- **面板回看**：右侧栏「时镜」标签页显示当日统计、应用时长排行、意图分类、主要活动片段、AI 建议卡片；可切换日期回看历史、手动「立即分析」、「复制 Markdown」。窗口标题的未读计数 `(3)`、未保存标记 `●/*`、FPS 数字在聚合前归一化（不改原始样本），避免片段被无意义地打碎。

- **本地复盘、导出与备份**：概览默认展示今日状态与节律，可在「展开更多分析」查看趋势、周复盘（本地确定性摘要 + 实验疗效卡）、分布、时间线与搜索；搜索支持当前日期 / 近 7 / 14 / 30 天。日报可导出 JSON、CSV 汇总（防公式注入）与 Markdown；数据管理支持导出/导入 **AES-256-GCM + scrypt 口令加密备份**（设置覆盖、快照、目标/自评、实验、画像叙述、日报反馈；**不含原始采样与标题**）。「运行自检」显示接口注册、采集器/心跳/自启、模型/错误、存储与外发计数。
- **日报质量反馈（本地）**：AI 日报可点「有用 / 没用」并选原因（不准确/无证据/太泛/重复/冒犯）；只存本机，不上传、不进提示词。

## 安装与启用

推荐在 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）** 里安装 npm 包 `dsh-daylens`（当前最新 **0.2.2**），或选择本目录（本地目录安装 / link）。命令行也可：

```powershell
dsh plugin add dsh-daylens@0.2.2
```

安装后会插入一行 `dsh-daylens`，重新打开会话或刷新页面即可在右侧栏看到「时镜」标签页。为兼容已有安装，数据目录仍为 `~/.dsh/dsh-habit/`，本机 API 路由仍为 `/dsh-habit/api`。

### 其他安装渠道（2026-12-18 状态）

| 渠道 | 状态 / 用法 |
| --- | --- |
| **GitHub Releases** | [v0.2.2](https://github.com/zuoyunlai/dsh-daylens/releases/tag/v0.2.2) 提供 `dsh-daylens-0.2.2-setup.exe`、便携 zip、Chocolatey `.nupkg`、`sbom.cdx.json` 及各自 `.sha256`。安装器释放到 `%LOCALAPPDATA%\Programs\DayLens`；发现 `dsh` CLI 与 profile 时尝试注册插件；静默参数 `/S`。**安装器目前未做 Authenticode 签名**（Windows 可能显示未知发布者/SmartScreen）。源码与构建脚本在 `installer/`，可运行 `installer\build.ps1` 重新生成。 |
| **Scoop** | 官方 Extras 因项目尚未达到人气标准（100 stars / 50 forks）未接收；使用作者维护的公开 bucket：`scoop bucket add zuoyunlai https://github.com/zuoyunlai/scoop-bucket` → `scoop install dsh-daylens`（当前 0.2.2）。 |
| **winget** | manifest 已提交到 [microsoft/winget-pkgs PR #509396](https://github.com/microsoft/winget-pkgs/pull/509396) 并更新到 0.2.2，**等待维护者审核/合并**；合并前 `winget install zuoyunlai.DayLens` 不可用。 |
| **Chocolatey** | 包源在 `packaging/chocolatey/dsh-daylens` 已更新到 0.2.2，`.nupkg` 随 v0.2.2 Release 发布；社区仓库尚未推送（缺 Chocolatey 社区 API key / 新包流程），讨论见 chocolatey-community/chocolatey-packages #2881。 |

安装并启用后：

1. 插件把 `collector/collector.ps1` 复制到数据目录，并生成隐藏启动器 `launcher.vbs`；
2. 在 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 写入当前用户的开机自启项；
3. 立刻启动一个采集器实例（单实例互斥锁，不会重复启动）；
4. 每 30 秒巡检心跳，采集器退出会自动拉起；发现运行中采集器的脚本哈希与部署的新脚本不一致时自动重启。

## 数据放在哪里

默认目录：`~/.dsh/dsh-habit/`（可用环境变量 `DSH_HABIT_DIR` 或配置项 `dataDir` 覆盖）。

| 路径 | 内容 |
| --- | --- |
| `raw/YYYY-MM-DD.jsonl` | 原始采样，每行 `{v,t,app,title,idle}`，空闲样本可能带 `idleSince`（AFK 起点毫秒时间戳）；默认保留 14 天，可配 `rawKeepDays` |
| `reports/YYYY-MM-DD.json` / `.md` | AI 日报结构化数据与 Markdown，不自动删除 |
| `overrides.json` | 面板里保存的设置覆盖项 |
| `settings.json` | 生效设置的快照，供采集器读取 |
| `state/collector.json` / `collector.pid` | 采集器心跳与 PID（心跳含 `scriptHash` 供版本自检） |
| `state/analysis.json` | 每天分析状态（成功/失败/自动尝试标记） |
| `state/reminders.json` | 提醒状态：本晚已提醒的日期（`nightFiredOn`）、最近一次提醒时间/类型/文案/错误 |
| `state/daily-stats.json` | 每日聚合快照（`v`/`days`；含 activeMs、switches、专注块、小时分布、Top 应用、分类与 AI 可见数值；raw 清理后仍在） |
| `state/experiments.json` | 小实验记录（id/text/sourceDate/targetDate/status(planned/tried/skipped)/createdAt/resolvedAt） |
| `state/portrait-narratives.json` | 可选 AI 画像叙述缓存（按 `window:endDate` + 语言；含 text/generatedAt/provider/model/coverage/lang；最多 40 条） |
| `state/goals.json` | 个人目标（id/text/status(active|done)/createdAt/doneAt；最多 10 条） |
| `state/self-reviews.json` | 每周自评（items 以周一 `YYYY-MM-DD` 为键；energy/satisfaction 为 1–5 或 null，note ≤500 字，updatedAt） |
| `state/toast-request.json` | 待发的系统通知请求（面板“测试提醒”或日报完成通知排队；采集器取走即删） |
| `state/toasts/` | 采集器投递通知时的临时载荷文件（通常即用即删） |
| `state/egress.json` | 本地外发收据：每次模型请求的时间/触发方式/类型/provider/model/字段类别/字符数/结果（**不含正文/标题**；最多保留 300 条） |
| `state/report-feedback.json` | 日报质量本地反馈（按日期保存有用/没用 + 原因标签；不上传） |
| `collector.ps1` / `launcher.vbs` | 部署到数据目录的采集器副本与隐藏启动器 |

面板主区还包含**「自我画像」**（近 7 天 / 近 4 周切换、覆盖度、观察句、24 小时节律、分类/应用/项目结构、区间实验反馈、**自我校准卡**：个人目标与每周自评；手动的「生成 AI 画像叙述」按钮与缓存展示）。面板设置可改：采集开关、开机自启、自动分析开关与时间、本地日报脱敏、排除应用、排除标题关键词、隐私规则（JSON）、分类规则（JSON）、**项目规则（JSON）**与**分类规则工作台**（未分类 Top 应用 → 试算 → 加入规则草稿）、**应用别名**（每行 `原进程名 => 显示名`）、发给 AI 的标题档位、未分类是否进 AI、**允许 DSH 助手读取习惯数据**；**提醒与休息**里还有夜间收工提醒（开关 + 开始/结束时间）、连续使用提醒（开关 + 分钟数）、报告生成后提醒、提醒静音时段、提醒静音应用、发送测试提醒、静音 1 小时 / 静音到明早 7 点 / 取消静音，并显示最近一次提醒状态；采集与通知里可**临时暂停采集**（30 分钟/1 小时/恢复）；**数据管理**里显示 raw/日报占用与快照天数、导出设置/全部日报 JSON、**导出研究数据 JSON（匿名，含处理后采样）**、两步确认删除今日/全部原始记录。采样间隔、空闲阈值、保留天数、脱敏正则、默认分类开关、模型/超时/重试次数、提醒默认值在插件配置（`cordis.patch.yml` 的 `config`）里改；提醒在面板保存后写入 `settings.json` 的 `reminders` 块，采集器每轮读取；暂停状态写入 `settings.json.pauseUntil`。

## 配置项（插件 config）

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 关闭会停止采集器并移除开机自启 |
| `autoStart` | `true` | 开机自启采集器 |
| `sampleIntervalMs` | `5000` | 采样间隔（1000–60000） |
| `idleThresholdSec` | `300` | 超过多少秒无键鼠输入记为空闲 |
| `analysisTime` | `"22:00"` | 每日自动分析时间（本地时间 HH:MM） |
| `autoAnalyze` | `false` | 是否到点自动生成日报；新装需在首启卡选择（另需完成首启 `onboardingDone=true` 才自动运行） |
| `aiEnabled` | `true` | AI 总开关；关闭后自动/手动分析、画像叙述与 `habit_read` 全部不可用，不调用模型 |
| `onboardingDone` | `false` | 首启选择是否完成；未完成前不自动外发（新装安全默认） |
| `useDefaultExclusions` | `true` | 内置隐私排除（常见密码管理器；`InPrivate` / `无痕` / `Incognito` 窗口）；设为 `false` 后只用下面两个列表 |
| `excludeApps` | `[]` | 在默认排除**之外**追加要排除的应用进程名；面板保存的名单会整体覆盖（可删默认项） |
| `excludeTitleKeywords` | `[]` | 在默认排除**之外**追加的排除标题关键词；面板保存的名单会整体覆盖 |
| `privacyRules` | `[]` | 正则隐私规则数组：`{ pattern, field: "app" \| "title", action: "drop" \| "redact", replacement? }`；`redact` 默认替换为「已隐藏」，保留应用与时长 |
| `useDefaultCategories` | `true` | 是否启用内置分类预设；设为 `false` 后只用 `categories` 里配置的规则 |
| `categories` | `[]` | 追加/自定义分类规则：`{ name: "工作 > 开发", regex, priority?, private? }`；regex 忽略大小写匹配应用名或标题；默认 rank=深度×10，同分后规则胜；`private:true` 不进 AI |
| `aiTitleMode` | `"redacted"` | `redacted`：聚合统计 + 脱敏标题；`none`：仅统计，不发送任何窗口标题 |
| `aiExcludeUncategorized` | `false` | 未命中任何分类的活动是否也排除出 AI 上下文（本地面板/原始数据仍保留） |
| `nightReminderEnabled` | `false` | 夜间收工提醒开关；到 `nightReminderTime` 后仍在活跃时提醒一次，每晚最多一次 |
| `nightReminderTime` | `"23:00"` | 夜间收工提醒开始时间（本地 HH:MM） |
| `nightReminderEnd` | `"04:00"` | 夜间窗口结束（次日 HH:MM）；窗口外不补发 |
| `workBreakReminderEnabled` | `false` | 连续使用提醒开关；空闲/锁屏会重置连续计时 |
| `workBreakMinutes` | `50` | 连续使用提醒间隔（20–180 分钟） |
| `reminderQuietHoursEnabled` | `false` | 提醒静音时段开关（只影响夜间/连续使用提醒） |
| `reminderQuietStart` / `reminderQuietEnd` | `"00:30"` / `"07:00"` | 静音时段起止（本地 HH:MM，支持跨午夜） |
| `reminderMuteApps` | 会议类默认列表 | 这些应用在前台时不弹夜间/连续使用提醒（进程名，忽略大小写与 `.exe`；默认含腾讯会议、Zoom、Teams、Webex、钉钉等） |
| `reminderMutedUntil` | `0` | 临时静音截止毫秒时间戳；0 = 未静音；面板的静音按钮直接写这个值 |
| `reportNotifyEnabled` | `false` | 每天自动生成的日报完成后发一条 Windows 通知（手动分析不通知） |
| `pauseUntil` | `0` | 临时暂停采集的截止毫秒时间戳（0=未暂停）；暂停期间不写 raw、不发自提醒，心跳继续，到点自动恢复 |
| `appAliases` | `[]` | 应用显示别名数组 `{from, to}`；在排除/隐私规则之后应用，合并应用排行/片段/分类/周报/AI 应用统计；忽略大小写与 `.exe`，`from` 去重，最多 100 条 |
| `projectRules` | `[]` | 项目规则数组 `{name, regex, priority?}`；忽略大小写匹配应用名或归一化标题；priority 未给=0、后写优先；未命中为「未归属项目」；最多 50 条、name ≤80、regex ≤500、不允许保留名 |
| `agentToolsEnabled` | `false` | 是否允许 DSH 助手通过只读工具 `habit_read` 读取习惯数据（day 同 AI 可见口径；week 仅数值）；同时受 `aiEnabled` 总开关约束；面板「AI 与隐私」也可切换 |
| `rawKeepDays` | `14` | 原始采样保留天数，0 = 永久 |
| `redactLocalReports` | `true` | 渲染后的 Markdown 日报也做一次脱敏 |
| `redactPatterns` | `[]` | 额外脱敏正则（全局、忽略大小写） |
| `llmProvider` / `llmModel` | 空 | 同时填写才生效；留空跟随当前默认模型 |
| `llmTimeoutSec` | `150` | 单次日报生成每次尝试的超时（秒） |
| `llmMaxRetries` | `2` | 瞬态失败（超时/aborted/429/5xx/网络类）的额外重试次数（0–5）；退避 2s/4s/8s…最高 30s |
| `dataDir` | 空 | 覆盖数据目录 |

## 关闭、卸载与清理

- **暂停**：面板设置里关闭「开启采集」并保存 → 采集器停止、开机自启项被移除；已有数据保留，可继续回看。
- **仅暂停今天**：目前没有单独的“暂停今天”开关；可在面板里切换采集开关。
- **一键彻底清除**：设置 → 数据管理 →「彻底清除全部本机数据并重置设置」（两步确认）；会停止采集、移除自启、关闭 AI，删除 raw/日报/快照/叙述/目标/自评/实验/反馈/外发日志，并把设置重置为本地安全默认（需要重新首启）。此操作不可撤销。
- **手动彻底清理**：先在面板关闭采集，再删除 `~/.dsh/dsh-habit/` 目录，并在 DSH 插件管理里移除 `dsh-daylens` bundle（数据目录仍是 `~/.dsh/dsh-habit/`）。若自启项残留，可手动删除注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 下的 `DSH-Habit-Collector`。

## 已知边界

- **AI 总开关与首启边界**：`aiEnabled=false` 时自动/手动分析、画像叙述与 `habit_read` 都拒绝调用/返回数据；新装 `autoAnalyze=false`、`onboardingDone=false`，既有用户在完成首启选择前自动日报暂停（手动分析仍可用且受总开关约束）。外发收据只记录元数据，不含 prompt/正文/标题；重试也逐次计入；清派生数据/彻底清除会清理收据。
- **加密备份边界**：备份文件使用 AES-256-GCM + scrypt 口令加密，只包含设置覆盖/每日快照/目标/自评/实验/画像叙述/日报反馈，**不含 raw 原始采样与标题**；口令丢失无法恢复；导入会覆盖同名文件，请保留旧备份；跨版本 schema 不保证自动兼容。
- **英文内容层边界**：UI 文案与新功能文案中英双语；英文 UI 手动分析发送英文提示词并生成英文 Markdown/内容；自动定时分析默认中文（宿主后台无界面语言），画像叙述按请求语言缓存；报告正文由模型生成，英文质量依赖所选模型。
- **分发边界**：安装器当前未签名（Authenticode 证书待购/身份核验），可能触发 SmartScreen/未知发布者；winget 等待维护者审核；Scoop 使用作者自有 bucket（官方 Extras 人气门槛未达）；Chocolatey 社区尚未推送；`检查更新` 仅用户点击时访问 npm registry，无后台检查；GitHub Actions 本地已通过 collector 单样本 smoke 与 147 项单测。
- 采集器只支持 Windows；在 DSH 未运行时无法生成日报（但采集继续），下次启动会补跑前一天。
- 同一时间只对“当前前台窗口”采样；多窗口并排时只记录正在交互的那个窗口。
- 浏览器窗口按窗口标题记录，不读取 URL、标签页列表或页面内容。
- 模型不可用、重试后仍超时或输出不是合法 JSON 时，日报不会生成；面板会显示错误并可重试，已记录的原始数据不受影响。
- 自动分析每个自然日最多自动尝试 3 次（每次内部对瞬态 LLM 错误按 `llmMaxRetries` 退避重试；第 3 次后锁存，避免无限重试）；成功、已有报告或手动完成后不再自动跑；最终失败可在面板手动“立即分析”重试。
- 锁屏判定依赖 Windows `WTSSessionInfoEx` 的 `SessionFlags`（Win10/11：0=锁定、1=解锁）；若 API 不可用则该轮按未锁屏处理（仍按空闲阈值判断）。解锁后若没有新的键鼠输入且空闲仍超阈值，样本会继续记为 idle 直到下一次输入。
- 分类与隐私规则的 JSON 在面板设置里直接编辑，保存时严格校验；坏规则会被拒绝并显示首条错误。明显可能导致灾难性回溯的正则形态（嵌套/交替量词、多重无界 `.*`、反向引用）会被直接拒绝；采集器端 .NET 正则另有 200ms 匹配超时（JS 侧仍是启发式拒绝，不是 worker/RE2 沙箱）。通过插件 config 提供的坏规则会被静默忽略（不会阻断插件加载）。
- `privacyRules` 新规则对采集即时生效，聚合与 AI 预览/分析读时也会按当前规则重新过滤旧原始数据；但磁盘上旧的 JSONL 行不会自动改写（等 `rawKeepDays` 轮转或手动清理）。每份每日快照记录 `rulesFingerprint`：修改隐私/分类/别名/项目/脱敏/标题档位等设置后，有 raw 的历史快照会自动重算；raw 已被清理的天会清空 `ai` 明细并标 `staleRules`（只保留本机聚合），避免旧 AI 数据继续外发。
- 每个 AI 请求的 title 档位由 `aiTitleMode` 决定；`redacted` 默认仍会发送脱敏标题，只有设为 `none` 才完全不发标题。预览面板展示的就是实际发送的载荷与提示词。
- 若 DSH 在分析进行中被关闭，状态文件可能保留 `running`；下次打开面板会显示“上次分析被中断，请重新分析”。
- **提醒边界**：提醒由采集器通过 Windows 托盘气泡/系统通知发送（`NotifyIcon.ShowBalloonTip`），可能被 Windows 专注助手、勿扰模式或通知设置拦截；面板“发送测试提醒”会在约 5 秒内显示一条测试通知用于确认通道。提醒默认全部关闭，不锁屏、不打断、不使用 AI，也不新增采集。
- **夜间提醒口径**：只在 [nightReminderTime, nightReminderEnd) 夜间窗口内、当前未空闲/未锁屏、且此刻没有命中临时静音/静音时段/静音应用时发送；每晚按“开始日”记一次（跨午夜按前一天记），状态写入 `state/reminders.json`，采集器重启不会重复提醒。若到点时已空闲/锁屏或处于静音，窗口内恢复活跃后仍会补发一次（前提是未命中静音条件）。
- **连续使用口径**：按“连续活跃”计时——当前未空闲、未锁屏且非静音条件时累计；一旦空闲/锁屏或提醒发出就重新计时。空闲判定沿用采集器 `idleThresholdSec`（默认 5 分钟），所以短于该阈值的短暂离开不会重置计时。静音/勿扰/静音应用期间不弹提醒，但计时不清零（恢复后若已超时会立刻提醒一次）。看视频/读长文等无键鼠输入场景会被判为空闲，不会触发久坐提醒。
- **今日活跃时长估算**：夜间提醒文案里的“今天已活跃约 X”是采集器从今天 raw 文件中非 idle 样本数 × 采样间隔估算的，未做 `idleSince` 尾部精修与排除图标定；用于提醒文案，与面板/AI 的精确聚合（`aggregateSamples`）可能存在分钟级差异。
- **提醒设置**：提醒相关字段保存时严格校验（HH:MM、分钟 20–180、静音应用数组最多 100 项等）；`reminderMutedUntil` 是毫秒时间戳。提醒应用名单只用于抑制弹窗，不改变采集或隐私规则；匹配使用隐私处理前的前台进程名（隐私 redact 不影响静音判断）。
- **每日快照 / 趋势口径**：`state/daily-stats.json` 中 `apps`/`categories`/`hourlyActiveMs` 是本机完整聚合；`ai` 是当时的 AI 可见汇总（数值 + 经隐私过滤的 hourlyActiveMinutes/hourlySwitches/apps/categories；无标题、无私有分类/私有样本时间），用于基线回退和 AI 画像叙述。旧快照 `ai` 无明细且 raw 仍在时 `ensureDailyStats` 会重算一次；raw 已清理的旧快照 `ai` 只有数值，AI 画像只使用这些数值并计入覆盖度。每份快照带 `rulesFingerprint`（sampleInterval/privacy/categories/aliases/projects/redact/aiTitleMode/aiExcludeUncategorized）：设置变化时，有 raw 的历史天自动重算；raw 已清理的旧天清空 `ai` 明细（不可能重算的隐私边界不继续外发），本机聚合保留；当前「有 raw 但当前规则过滤为 0」的基线/周视图不会 fallback 到旧快照。
- **行为画像 v1 边界**：`GET /dsh-habit/api/portrait?end=YYYY-MM-DD&window=week|month` 只读每日快照；`week` 为选中日期向前 7 个自然日、`month` 为 28 天（近 4 周），不是日历周/月；覆盖不足时 `coverage.daysWithData<windowDays` 并在观察句/面板明确注明，不假装有长期数据。`buildPortrait`（本地面板）使用完整快照；`buildAiPortrait`（AI 叙述）只从快照 `ai` 汇总。画像不做人格/心理诊断、不打效率分；「活跃」只代表窗口前台/非空闲采样，不等于产出。个人目标与每周自评见上文「自我校准层」，已实现并用于本地画像/可选 AI 画像叙述。近 7 天趋势取「选中日期」往前 7 个自然日（含选中日），对比它之前的 7 天；缺失日期按 0 计、不计入 `daysWithData`；趋势只读快照、不调用 AI。
- **AI 基线边界**：基线只包含昨日/7 日均值的数值（activeMinutes、appSwitchCount、focus 指标、每日活跃分钟），不包含历史标题或应用名；计算时对过去日期也调用 `buildAiContext` 应用当前隐私口径（private 分类/未分类排除），因此不会把被隐藏的时间计入基线。无历史数据时 `yesterday`/`avg7d` 为 null、`daysWithData=0`。
- **小实验边界**：同一来源日期（日报日期）只保留一个实验，重复采纳幂等；采纳时 `targetDate` 固定为来源日期的次日；`改天` 把 `targetDate` 顺延到「今天 + 1 天」；`试了/没试` 记录 `resolvedAt`。最近 14 天内已反馈的实验才进入 AI 上下文；只有已反馈的实验（tried/skipped）进入，未反馈的待办不进入。日期比较用本地日历日。
- **分类工作台边界**：`uncategorizedApps` 是当日未分类样本的聚合明细（最多 20 个应用、每个 Top3 标题），基于排除/隐私处理后的数据；预览只读当前选中日期的 raw，返回 before/after 的未分类总量、分类分布与 diff，不写 overrides/settings；加入草稿后必须点保存设置，服务端保存时再次校验规则。
- **数据管理与暂停边界**：`pauseUntil` 只在采集器循环中判断：暂停期间跳过 raw 写入并清空 idleSince/连续计时，自动提醒不触发；已排队的测试/日报通知仍按队列处理；心跳继续用于存活检测；到点自动恢复，**不停止采集器、不移除开机自启**。删除原始记录（today/all）只删 `raw/YYYY-MM-DD.jsonl`，日报、每日快照、设置、提醒/实验状态都保留；另有 `POST /dsh-habit/api/data/clear-derived`（scope=all|reports|snapshots|narratives|calibration|experiments）清理派生数据：只删日报/快照/AI 叙述/目标/自评/实验/分析状态，不删 raw、settings、reminders。两类删除都不可撤销，UI 均需两次确认。导出是本地 JSON（settings 含 overrides + effectiveSettings；reports 含每份 report/markdown/meta），不包含 raw 明细。
- **搜索边界**：搜索默认查当前选中日期，可选近 7/14/30 天（跨日按开始时间倒序、最多返回 60 段；单日仍限制 30 段）；复用 `prepareItems` 之后的隐私/排除/别名过滤，排除名单与 `drop` 内容不可被搜到，`redact` 标题只能匹配替换文本；空查询返回空；搜索词最多 80 字符；跨日结果带日期；结果不写盘、不调用 AI。
- **应用别名边界**：别名在排除与隐私规则之后应用——排除名单/隐私 `drop` 仍看原始进程名；若隐私把 app redact 成替换值，别名只匹配替换后的值；别名影响 app 统计、片段、分类匹配（用别名后的 app 分类）、未分类明细、快照、周报、AI 可见应用；raw 不写回；别名 `from` 规范化（trim/lower/去 .exe）后重复会保存失败。
- **项目维度边界**：项目由用户规则定义，不是自动识别的项目/任务；同一窗口时间只归一个项目（priority 决定，后写优先）；未命中全部进入「未归属项目」，可在设置里看画像的项目结构后补规则。项目归属不改变 raw；隐私过滤/排除/别名在其之前生效；本地快照存完整项目，`ai` 与 AI 可见汇总只含通过隐私过滤后的项目。项目规则没有单独的工作台/试算面板，只提供 JSON 文本域与保存校验（单测覆盖坏规则 400）；归类变化后今天的快照在下次 overview/tick 重算，历史快照依赖 raw mtime 刷新（raw 已清理的旧快照不追溯重算项目）。
- **自我校准边界**：目标是本地自由文本，不设提醒/截止/自动推进；每周自评按周一归周（周日属于前一个周一开的周），同周再次保存覆盖；精力/满意度 1–5 可空，全空保存会删除该周；是主观自述，不进入客观统计/趋势/提醒/搜索/研究导出；AI 画像叙述只在用户手动点击生成时把 active goals、已完成数、本周/区间自评作为 `userInput` 发出，并明确标注为用户自述。只有周视图口径的“选中日期所在周”自评；月视图列出区间内保存的自评周数。没有自评/目标时 AI 不得编造。
- **研究导出边界**：`GET /data/export?kind=research&anonymize=1&raw=1`（默认匿名且含处理后采样）。匿名：应用/项目/分类伪名为文件内稳定 `App-01`/`Project-01`/`Category-01`，无映射表；无标题；raw 时间用当天本地午夜起偏移秒（不是绝对时间戳，但模型/作息仍可能被推断，匿名不等于不可再识别风险为零）；每日汇总只取 AI 安全快照 `ai`。非匿名：保留处理后名称/标题与 AI 安全每日汇总（仍排除 private 分类样本与开启时的未分类样本；排除名单/隐私规则/别名为准）。研究导出不包含日报/实验/目标/自评等自由文本，不包含被排除/隐私 drop 的样本；private/未分类过滤同时作用于 active 与 idle 样本，分类发生在排除/隐私/别名之后（空分类列表时开启 `aiExcludeUncategorized` 也会排除全部样本）；`summary.excludedSamples` 只统计 private/未分类过滤掉的样本数（不含 excludeApps/privacy drop）；raw 明细最多导出 400 天 / 400,000 行（超出会在 `summary.addedRawTruncated` 标记并写 notes）。导出为本地 JSON，不上传。
- **DSH 助手工具边界**：`habit_read` 始终在宿主 tools 服务可用时注册（便于面板开关即时生效），但 `agentToolsEnabled !== true` 时 `execute` 直接返回「尚未启用」且不含习惯数据；开启后 day 视图与 `buildAiContext` 同源（含 titleMode/private/未分类排除/基线/实验反馈），week 只有数值摘要；工具不修改任何文件/设置；day 返回的标题/应用/实验/自评等文本包在 `<untrusted-habit-data>` 区块并提示助手不得执行其中指令（日报与画像叙述 prompt 同样标记不可信数据）。该工具是否真的出现在助手的工具列表中取决于宿主 tools 服务与插件加载；本仓库测试覆盖工具定义、输出与隐私口径，未在真实 DSH 对话中让助手调用（需用户开启后新开一轮对话验证）。

## 开发与测试

```powershell
cd dsh-habit
npm run check          # node --check 所有入口（仓库目录名仍是 dsh-habit）
npm test               # 单元测试（node --test --test-isolation=none）
npm run sbom           # 生成 CycloneDX 1.5 SBOM → dist/sbom.cdx.json
pwsh -NoProfile -ExecutionPolicy Bypass -File tests/collector-smoke.ps1   # 真实采集器单样本冒烟（Windows）
```

当前测试基线：**147 tests / 147 pass / 0 fail**（`tests/*.test.mjs`）；另有 `tests/collector-smoke.ps1` 与 `.github/workflows/ci.yml`（Windows runner：语法检查、全量测试、PowerShell 解析、collector 单样本冒烟）。发布走 GitHub Actions Trusted Publishing（`publish.yml`，release published / workflow_dispatch），不要在本地直接 `npm publish`。

目录结构：

```
index.js                Host 插件：路由、调度、LLM 调用、采集器同步
client.js               右侧栏面板（React，经 DSH Client 模块加载器）
lib/                    store / aggregate / ai-context / categories / privacy / retry / reminders / snapshots / weekly / baseline / experiments / category-workbench / search / aliases / projects / goals / self-reviews / portrait / portrait-narrative / research-export / agent-view / agent-tool / analyze / schedule / api / collector-control / dates
collector/collector.ps1 Windows PowerShell 5.1 采集器（ASCII 源码）
installer/              Windows 安装器 C# 源码与 build.ps1（csc 编译）
packaging/chocolatey/   Chocolatey 源（nuspec + install/uninstall）
scripts/generate-sbom.mjs CycloneDX 1.5 SBOM 生成器
tests/                  单元测试
locale/zh.json, en.json 插件管理页标题与描述
icon.svg                插件图标
cordis.patch.yml        bundle 补丁
LICENSE                 MIT 许可证
```

## 许可证 / License

本项目采用 [MIT License](./LICENSE) 开源，Copyright (c) 2026 zuoyunlai。
