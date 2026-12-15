# dsh-habit · 电脑习惯

在 DeepSeek Harness（DSH）右侧栏新增一个「电脑习惯」面板：本机后台记录你每天用电脑时**前台窗口**的应用、标题、时长与空闲，最后由 AI 基于当天统计生成日报和可执行的改进建议。

> 仅支持 Windows 采集器；需要 DSH 0.3.0-rc.2 或更新版本。

## 它做什么

- **窗口级采集**：每 5 秒采样一次前台窗口（应用进程名 + 窗口标题 + 是否空闲），不做截屏、不记录按键、不读取剪贴板。UWP 应用（经 `ApplicationFrameHost` 承载）会解析到真实进程；无前台窗口的安全桌面/过渡态不记样本。
- **诚实的时间口径**：借 ActivityWatch 的 AFK 语义——空闲超阈值时把 AFK 起点回填到最后一次输入（`idleSince`），阈值尾巴不再算活跃；锁屏（WTS `WTSSessionInfoEx`）立即记空闲（锁屏触发起点取检测时刻）。旧样本没有 `idleSince` 时保持原口径兼容。
- **全天后台**：采集器由 PowerShell 独立运行，并注册当前用户级开机自启（HKCU Run 项 `DSH-Habit-Collector`）；DSH 关掉也照常记录。
- **每天 AI 日报**：默认每天 **22:00** 自动生成当天日报；如果那个时间 DSH 没开，下次启动时会补跑前一天。模型调用走 DSH 宿主的 `llm` 服务（跟随当前默认模型，也可在插件配置里指定 provider/model），不新建聊天会话。超时/429/5xx/网络类瞬态错误按 `llmMaxRetries` 指数退避重试；4xx 与模型输出不合法不重试。
- **可执行建议**：输出固定结构 JSON（今日概览、专注时段、干扰与碎片、3–5 条带证据的改进建议、明天试一件事），校验后渲染为 Markdown 与 JSON 存入本机。
- **本地规则分类**：内置开发/文档/沟通/浏览/娱乐预设，可用 JSON 规则自定义层级分类（regex、priority、private）；私有分类与勾选的「排除未分类」会在送入 AI 前整段剔除（面板本地仍可见）。应用/标题/分类时长、标题数量、专注块中位数都进入 AI 上下文。
- **AI 上下文透明**：payload 带 `coverage`（tracked/active/exported）、`truncation`（top-N 之外多少分钟）、`privacy`（titleMode/withheldMinutes）；面板「查看将发送给 AI 的数据」可预览实际载荷与完整提示词（不调用模型）。`aiTitleMode` 可选 `redacted`（脱敏标题，默认）或 `none`（仅统计、不发任何标题）。
- **隐私规则**：除排除名单外，支持正则 `privacyRules`：`drop`（整条不写）或 `redact`（保留应用/时长，把命中字段替换为默认「已隐藏」或自定义文本）；采集写入前应用，聚合读时再过滤旧原始数据。
- **面板回看**：右侧栏「电脑习惯」标签页显示当日统计、应用时长排行、意图分类、主要活动片段、AI 建议卡片；可切换日期回看历史、手动「立即分析」、「复制 Markdown」。窗口标题的未读计数 `(3)`、未保存标记 `●/*`、FPS 数字在聚合前归一化（不改原始样本），避免片段被无意义地打碎。

## 安装与启用

推荐在 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）** 里选择本目录（本地目录安装 / link）。安装后会插入一行 `dsh-habit`，重新打开会话或刷新页面即可在右侧栏看到「电脑习惯」标签页。

安装并启用后：

1. 插件把 `collector/collector.ps1` 复制到数据目录，并生成隐藏启动器 `launcher.vbs`；
2. 在 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 写入当前用户的开机自启项；
3. 立刻启动一个采集器实例（单实例互斥锁，不会重复启动）；
4. 每分钟巡检心跳，采集器退出会自动拉起。

## 数据放在哪里

默认目录：`~/.dsh/dsh-habit/`（可用环境变量 `DSH_HABIT_DIR` 或配置项 `dataDir` 覆盖）。

| 路径 | 内容 |
| --- | --- |
| `raw/YYYY-MM-DD.jsonl` | 原始采样，每行 `{v,t,app,title,idle}`，空闲样本可能带 `idleSince`（AFK 起点毫秒时间戳）；默认保留 14 天，可配 `rawKeepDays` |
| `reports/YYYY-MM-DD.json` / `.md` | AI 日报结构化数据与 Markdown，不自动删除 |
| `overrides.json` | 面板里保存的设置覆盖项 |
| `settings.json` | 生效设置的快照，供采集器读取 |
| `state/collector.json` / `collector.pid` | 采集器心跳与 PID |
| `state/analysis.json` | 每天分析状态（成功/失败/自动尝试标记） |
| `collector.ps1` / `launcher.vbs` | 部署到数据目录的采集器副本与隐藏启动器 |

面板设置可改：采集开关、开机自启、自动分析开关与时间、本地日报脱敏、排除应用、排除标题关键词、隐私规则（JSON）、分类规则（JSON）、发给 AI 的标题档位、未分类是否进 AI。采样间隔、空闲阈值、保留天数、脱敏正则、默认分类开关、模型/超时/重试次数在插件配置（`cordis.patch.yml` 的 `config`）里改。

## 配置项（插件 config）

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 关闭会停止采集器并移除开机自启 |
| `autoStart` | `true` | 开机自启采集器 |
| `sampleIntervalMs` | `5000` | 采样间隔（1000–60000） |
| `idleThresholdSec` | `300` | 超过多少秒无键鼠输入记为空闲 |
| `analysisTime` | `"22:00"` | 每日自动分析时间（本地时间 HH:MM） |
| `autoAnalyze` | `true` | 到点自动生成日报 |
| `useDefaultExclusions` | `true` | 内置隐私排除（常见密码管理器；`InPrivate` / `无痕` / `Incognito` 窗口）；设为 `false` 后只用下面两个列表 |
| `excludeApps` | `[]` | 在默认排除**之外**追加要排除的应用进程名；面板保存的名单会整体覆盖（可删默认项） |
| `excludeTitleKeywords` | `[]` | 在默认排除**之外**追加的排除标题关键词；面板保存的名单会整体覆盖 |
| `privacyRules` | `[]` | 正则隐私规则数组：`{ pattern, field: "app" \| "title", action: "drop" \| "redact", replacement? }`；`redact` 默认替换为「已隐藏」，保留应用与时长 |
| `useDefaultCategories` | `true` | 是否启用内置分类预设；设为 `false` 后只用 `categories` 里配置的规则 |
| `categories` | `[]` | 追加/自定义分类规则：`{ name: "工作 > 开发", regex, priority?, private? }`；regex 忽略大小写匹配应用名或标题；默认 rank=深度×10，同分后规则胜；`private:true` 不进 AI |
| `aiTitleMode` | `"redacted"` | `redacted`：聚合统计 + 脱敏标题；`none`：仅统计，不发送任何窗口标题 |
| `aiExcludeUncategorized` | `false` | 未命中任何分类的活动是否也排除出 AI 上下文（本地面板/原始数据仍保留） |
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
- **彻底清理**：先在面板关闭采集，再删除 `~/.dsh/dsh-habit/` 目录，并在 DSH 插件管理里移除 `dsh-habit` bundle。若自启项残留，可手动删除注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 下的 `DSH-Habit-Collector`。

## 已知边界

- 采集器只支持 Windows；在 DSH 未运行时无法生成日报（但采集继续），下次启动会补跑前一天。
- 同一时间只对“当前前台窗口”采样；多窗口并排时只记录正在交互的那个窗口。
- 浏览器窗口按窗口标题记录，不读取 URL、标签页列表或页面内容。
- 模型不可用、重试后仍超时或输出不是合法 JSON 时，日报不会生成；面板会显示错误并可重试，已记录的原始数据不受影响。
- 自动分析每个自然日只自动尝试一次（该次内部对瞬态 LLM 错误按 `llmMaxRetries` 退避重试）；最终失败后可在面板手动“立即分析”重试。
- 锁屏判定依赖 Windows `WTSSessionInfoEx` 的 `SessionFlags`（Win10/11：0=锁定、1=解锁）；若 API 不可用则该轮按未锁屏处理（仍按空闲阈值判断）。解锁后若没有新的键鼠输入且空闲仍超阈值，样本会继续记为 idle 直到下一次输入。
- 分类与隐私规则的 JSON 在面板设置里直接编辑，保存时严格校验；坏规则会被拒绝并显示首条错误。通过插件 config 提供的坏规则会被静默忽略（不会阻断插件加载）。
- `privacyRules` 新规则对采集即时生效，聚合与 AI 预览/分析读时也会按当前规则重新过滤旧原始数据；但磁盘上旧的 JSONL 行不会自动改写（等 `rawKeepDays` 轮转或手动清理）。
- 每个 AI 请求的 title 档位由 `aiTitleMode` 决定；`redacted` 默认仍会发送脱敏标题，只有设为 `none` 才完全不发标题。预览面板展示的就是实际发送的载荷与提示词。
- 若 DSH 在分析进行中被关闭，状态文件可能保留 `running`；下次打开面板会显示“上次分析被中断，请重新分析”。

## 开发与测试

```powershell
cd dsh-habit
npm run check          # node --check 所有入口
npm test               # 单元测试（node --test --test-isolation=none）
```

目录结构：

```
index.js                Host 插件：路由、调度、LLM 调用、采集器同步
client.js               右侧栏面板（React，经 DSH Client 模块加载器）
lib/                    store / aggregate / ai-context / categories / privacy / retry / analyze / schedule / api / collector-control / dates
collector/collector.ps1 Windows PowerShell 5.1 采集器（ASCII 源码）
tests/                  单元测试
locale/zh.json, en.json 插件管理页标题与描述
icon.svg                插件图标
cordis.patch.yml        bundle 补丁
```
