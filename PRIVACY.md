# 时镜 DayLens 隐私说明（事实版）

> 本说明描述当前版本的实际行为；如果它与代码或设置不一致，以设置页和代码为准，并请提交 issue。  
> 隐私口径：**本地存储；AI 解读可选。** 时镜不会截屏、不记录按键、不读取剪贴板，也不上传原始采样；但启用 AI 时，会把经过本地过滤的下述内容交给 DSH 宿主配置的 LLM。

## 1. 采集与本地保存

- 仅 Windows：采集器每 `sampleIntervalMs`（默认 5 秒）读取**当前前台窗口**的进程名、窗口标题和空闲/锁屏状态。
- 默认排除应用：KeePass、KeePassXC、1Password、Bitwarden、LastPass、Dashlane、Keeper；默认排除标题关键词：`InPrivate`、`无痕`、`Incognito`。
- 采集写入前应用 `excludeApps` / `excludeTitleKeywords` / `privacyRules`（`drop` 整条不写；`redact` 替换字段）。读取聚合、搜索、研究导出时还会用当前规则重新过滤旧 raw；磁盘旧 raw 行要等保留期轮转或手动清理才消失。
- 默认数据目录 `~/.dsh/dsh-habit/`：`raw/`（JSONL，默认保留 14 天，`rawKeepDays=0` 为永久）、`reports/`（日报 JSON/Markdown）、`state/`（快照、分析状态、画像叙述、目标/自评/实验、提醒、采集器心跳等）。`settings.json` / `overrides.json` 保存设置。

## 2. 什么会发给 AI（以及不发给 AI 的）

触发路径（仅当用户启用相应功能时）：

1. **自动/手动 AI 日报**：发送当天聚合统计（应用/分类/项目时长、切换次数、专注块、按小时活跃分钟、基线等）与标题；标题取决于 `aiTitleMode`：
   - `redacted`（当前默认）：发送**脱敏后的窗口标题**（去掉 URL 查询参数/片段、邮箱、长 token、Windows 用户目录路径，并应用 `redactPatterns`）；
   - `none`：只发统计，不发送任何窗口标题。
2. **手动「生成 AI 画像叙述」**：发送 AI 可见画像汇总（无标题、无私有分类/原始样本时间），以及用户主动填写的 active 目标文本、已完成目标数、本周/区间自评（精力、满意度、复盘文本）。
3. **DSH 助手 `habit_read`**（`agentToolsEnabled` 默认 **false**；同时受 `aiEnabled` 总开关约束）：day 视图返回与 AI 日报同源的可见上下文（含脱敏标题/实验/基线），week 视图只有数值。返回文本包在 `<untrusted-habit-data>` 中并标注为不可信数据；成功返回也会写入本地外发收据（不含正文）。
4. **瞬态失败重试**：按 `llmMaxRetries` 对超时/429/5xx/网络错误重试，因此同一次外发可能产生多次模型请求。

**不会主动发给 AI 的内容**：被排除应用、隐私 `drop` 的整条样本、private 分类样本、开启 `aiExcludeUncategorized` 时的未分类样本、原始采样逐条明细（研究导出也不含原始标题/应用名，匿名默认）。  
**注意**：`redacted` 不是“不发送标题”；只有 `aiTitleMode=none` 才完全不发标题。启用 AI 时，模型/供应商由 DSH 宿主当前配置决定；第三方模型提供方的隐私政策不在时镜控制范围内。

## 3. 用户控制

- **查看将发送的内容**：面板「AI 日报 → 查看将发送给 AI 的数据」展示当前日实际 payload 与完整 prompt（不调用模型）。
- **不发送标题**：设置 `aiTitleMode=none`；更彻底地保护敏感活动：用 `excludeApps` / `excludeTitleKeywords` / `privacyRules`（`drop`/`redact`）或把分类设为 `private`。
- **关闭 AI**：设置「AI 与隐私 → 启用 AI 功能」总开关（`aiEnabled=false`）后，自动/手动日报、画像叙述与 `habit_read` 全部不可用，不会调用模型；本地采集、统计、画像、规则与提醒仍可用。也可单独关闭「每天自动生成日报」（`autoAnalyze=false`）或保持 `agentToolsEnabled=false`。
- **首启安全默认**：新装 `autoAnalyze=false`、`onboardingDone=false`，首次使用未选择前不会自动外发；首启卡的三档分别对应「仅本地记录 / 脱敏 AI 日报 / AI 仅统计（不发标题）」。
- **外发收据**：每次模型请求记录到 `state/egress.json`：时间、触发方式（auto/manual/agent_tool/重试）、类型（daily_report/portrait_narrative/habit_read）、provider/model、字段类别、字符数、成功/失败（不含 prompt、正文、标题）；面板「AI 与隐私」显示最近 5 条。清除全部派生数据时会同时清除该日志。
- **数据删除/导出**：研究导出 `GET /dsh-habit/api/data/export?kind=research...`；面板设置「数据管理」可删除原始记录/派生数据；研究导出的匿名模式用稳定伪名与当日偏移秒，但作息/行为模式仍可能被推断，匿名不等于零风险。
- **彻底清理**：先在面板关闭采集，再删除 `~/.dsh/dsh-habit/`，并在 DSH 插件管理移除插件；自启项 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\DSH-Habit-Collector` 如残留可手动删除（关闭采集会尝试移除）。

## 4. 边界与已知限制

- `research export` 不包含日报/实验/目标/自评等自由文本；但导出文件本身是用户主动生成的本地 JSON，请自行保管。
- 时镜不提供端到端加密同步/云备份；本机数据未加密（依赖 Windows 账户与磁盘权限）。请勿在共享账户/无磁盘加密设备上保存高敏感记录。
- 旧版本快照可能只有 AI 可见数值、无标题；设置变化后 raw 已清理的旧日会清空 AI 明细（详见 README「每日快照 / 趋势口径」）。
- 日志/诊断包不会自动上传；如未来提供，应在生成前展示内容并默认脱敏。

*最后更新：2026-12-18（与 dsh-daylens 0.1.1 / HEAD b229254 的代码设置一致）。*
