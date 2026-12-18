/* dsh-habit Client half: right-sidebar "时镜 / DayLens" panel. No build step; loaded by the DSH client module loader. */
window.__ModuleLoader__.load({
  id: 'dsh-daylens',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    /* ------------------------------------------------------------------
     * i18n: UI strings follow the DSH host locale (zh / en) via the
     * optional `locale` service. Source strings are Simplified Chinese;
     * the English table is keyed by the exact source fragment so wrapped
     * dynamic concatenations stay individually translatable. Missing host
     * locale falls back to Chinese; unknown host locales fall back to English.
     * ------------------------------------------------------------------ */
    const I18N = { lang: 'zh', service: null, listeners: new Set(), missing: new Set() }
    const EN =     {
      "无法连接插件后端：": "Cannot connect to the plugin backend: ",
      " 秒": " s",
      " 分钟": " min",
      " 小时 ": " h ",
      " 分": " min",
      "分": "m",
      "时": "h",
      " JSON 解析失败：": " JSON parse failed: ",
      " 必须是 JSON 数组": " must be a JSON array",
      "应用别名格式应为「原进程名 => 显示名」：": "Alias format must be \"process name => display name\": ",
      "应用别名两侧都不能为空：": "Alias both sides must be non-empty: ",
      "已暂停": "Paused",
      "临时暂停": "Temporarily paused",
      "仅支持 Windows": "Windows only",
      "采集中": "Collecting",
      "采集器未启动": "Collector not running",
      "启动中…": "Starting…",
      "等待心跳": "Waiting for heartbeat",
      "采集器目前只支持 Windows 桌面端。": "The collector currently supports Windows desktop only.",
      "采集已暂停：采集器已停止，开机自启已移除。": "Collection paused: the collector is stopped and autostart is removed.",
      "采集已临时暂停至 ": "Collection temporarily paused until ",
      "；到时自动恢复（不停止采集器）。": "; resumes automatically (collector stays running).",
      "采集器运行中": "Collector running",
      "心跳 ": "Heartbeat ",
      " 秒前": "s ago",
      "采集器未运行": "Collector not running",
      "采集器启动中": "Collector starting",
      "开机自启已关闭": "Autostart off",
      "时镜": "DayLens",
      "刷新": "Refresh",
      "刷新数据": "Refresh data",
      "日期切换": "Change date",
      "前一天": "Previous day",
      "选择日期": "Choose date",
      "今天 · ": "Today · ",
      "后一天": "Next day",
      "回到今天": "Back to today",
      "活跃时长": "Active time",
      "应用切换": "App switches",
      " 次": "",
      "平均连续 ": "Avg run ",
      "空闲 / 离开": "Idle / away",
      "最长专注": "Longest focus",
      "这一天还没有节律记录": "No rhythm data for this day yet",
      "开启采集后，每个小时的使用时长会出现在这里。": "Once collection is on, hourly usage appears here.",
      " · 累计活跃 ": " · Total active ",
      " · 日均 ": " · Daily avg ",
      " · 来自 ": " · from ",
      " 天小时明细": " days with hourly detail",
      " · 活跃 ": " · Active ",
      " · 空闲 ": " · Idle ",
      " · 切换 ": " · Switches ",
      "峰值 ": "Peak ",
      "无活跃记录": "No active records",
      "累计活跃 ": "Total active ",
      " · 小时明细来自 ": " · hourly detail from ",
      "活跃 ": "Active ",
      " · 活跃占记录 ": " · Active share of recorded ",
      "今日节律 · 24 小时": "Today's rhythm · 24 hours",
      "24 小时节律图": "24-hour rhythm chart",
      "活跃": "Active",
      "累计活跃": "Total active",
      "空闲": "Idle",
      "切换": "Switches",
      "夜间 22–06": "Night 22–06",
      "夜间（22:00–06:00）活跃 ": "Night (22:00–06:00) active ",
      "，占小时明细活跃的 ": ", of hourly-detail active time ",
      " · 深夜活跃日（≥30 分钟）": " · late nights (≥30 min) ",
      "暂无明细": "No details",
      "（未知应用）": "(unknown app)",
      "（未命名）": "(unnamed)",
      "私有 · 不进 AI": "Private · no AI",
      "未分类": "Uncategorized",
      "未归属": "Unassigned",
      " 个标题": " titles",
      "其他（": "Other (",
      " 项）": ")",
      "排行明细": "Ranking details",
      "应用": "Apps",
      "这一天还没有应用记录。": "No app records for this day yet.",
      "前 7 项 + 其他；按活跃总时长占比；空档不估算。": "Top 7 + Other; share of total active time; gaps are not estimated.",
      "分类": "Categories",
      "还没有分类统计。": "No category stats yet.",
      "按本机分类规则匹配；private 分类不进 AI；未分类可在下方设置「分类规则工作台」补充。": "Matched by local category rules; private categories never go to AI; add rules for Uncategorized in Settings → Category workbench.",
      "项目": "Projects",
      "还没有项目记录。": "No project records yet.",
      "按设置「项目规则」匹配；未归属的时间可到下方设置「规则 → 项目规则」里补充映射。": "Matched by Settings → Project rules; add mappings for unassigned time there.",
      "时间分布": "Time distribution",
      "应用 / 分类 / 项目": "Apps / Categories / Projects",
      "时间分布维度": "Time distribution dimension",
      "活动时间带": "Activity timeline",
      "仅本机": "Local only",
      "这一天还没有主要活动片段。": "No main activity segments for this day yet.",
      "显示活跃前 ": "Showing top ",
      " 的应用 · 共 ": " apps by active time · ",
      " 段": " segments",
      "（按开始时间显示前 ": " (showing first ",
      " 段 / 共 ": " by start time / ",
      "活跃范围 ": "Active range ",
      "活动时间带图": "Activity timeline chart",
      "现在 ": "Now ",
      " · 项目：": " · Project: ",
      "活动片段（按应用分泳道）": "Activity segments (lanes by app)",
      "现在": "Now",
      "每段 = 同一应用同一窗口标题的连续活跃；空白 = 无记录或空闲，不做估算；标题只在本机显示。": "Each segment = continuous activity for the same app + title; gaps = no record or idle, not estimated; titles stay local.",
      "查看前 ": "Show first ",
      " 段文字明细": " segments as text",
      "专注块 Top 5": "Top 5 focus blocks",
      "本机": "Local",
      "这一天还没有连续的专注块。": "No focus blocks for this day yet.",
      "共 ": "Total ",
      " 块": " blocks",
      "最长专注块排行": "Longest focus blocks",
      " · 占当日活跃 ": " · of daily active ",
      "专注块 = 同一应用连续活跃（相邻采样间隔 ≤1.5×采样周期；标题变化不打断）· 平均 ": "Focus block = continuous activity in the same app (samples ≤1.5× interval apart; title changes don't break it) · Avg ",
      " · 中位 ": " · Median ",
      "近 7 天趋势": "7-day trend",
      "本机 · 不含 AI": "Local · no AI",
      "最近 7 天还没有可用数据。": "No usable data for the last 7 days yet.",
      " 周": " ",
      " · 无记录": " · no records",
      " 次 · 最长专注 ": " switches · longest focus ",
      "近 7 天 ": "Last 7 days ",
      "（按 ": " (from ",
      " 天有记录）": " days with records)",
      " · 较前 7 天 ": " · vs previous 7 days ",
      " · 前 7 天无记录，暂不可比": " · previous 7 days had no data; not comparable",
      "近 7 天活跃、最长专注与切换趋势图": "7-day active time, longest focus and switches chart",
      "周": "",
      "活跃总时长": "Total active time",
      "最长专注块": "Longest focus block",
      "日均 ": "Daily avg ",
      "较前 7 天 ": "vs previous 7 days ",
      "前 7 天无记录，暂不可比": "No records in previous 7 days; not comparable",
      "最活跃：": "Busiest: ",
      " 次切换": " switches",
      "浅柱 = 活跃总时长，深柱 = 其中最长专注块，点 = 切换次数；点击柱子可切换日期；基于每日聚合快照（raw 轮转后仍保留），只在本机统计。": "Light bar = total active time, solid bar = longest focus block, dot = switches; click a bar to switch dates; based on daily snapshots (kept after raw rotation), local only.",
      "小实验待反馈": "Experiment check-in",
      " 的小实验 · 昨天日报里答应的": " experiment · promised in yesterday's report",
      "试了": "Tried",
      "没试": "Skipped",
      "改天": "Later",
      "展开全文": "Show full text",
      "证据：": "Evidence: ",
      "展开全部 ": "Show all ",
      " 条建议": " suggestions",
      "明天试一件事": "Try one thing tomorrow",
      "已反馈：试了": "Check-in: tried",
      "已反馈：没试": "Check-in: skipped",
      "已设为小实验（": "Added as experiment (",
      " 反馈）": " check-in)",
      "设为次日的小实验": "Add as next-day experiment",
      "专注时段、干扰与完整日报": "Focus periods, distractions and full report",
      "专注时段": "Focus periods",
      "干扰与碎片": "Distractions & fragments",
      "Markdown 原文": "Markdown source",
      "生成于 ": "Generated at ",
      "模型 ": "Model ",
      "复制 Markdown": "Copy Markdown",
      "查看将发送给 AI 的数据": "View data sent to AI",
      "读取中…": "Loading…",
      "预览失败：": "Preview failed: ",
      "重试读取预览": "Retry preview",
      "日期 ": "Date ",
      " · 完整提示词共 ": " · Full prompt: ",
      " 字符（与「立即分析」使用同一个构建函数，预览不会调用模型）": " characters (same builder as Analyze; preview never calls the model)",
      "标题：": "Titles: ",
      "脱敏": "redacted",
      "未分类：": "Uncategorized: ",
      "按规则进入": "included by rule",
      "隐私扣除 ": "Privacy withheld ",
      "导出/活跃 ": "Exported/active ",
      "应用 ": "Apps ",
      " 项": "",
      "分类 ": "Categories ",
      "项目 ": "Projects ",
      "片段 ": "Segments ",
      "实验反馈 ": "Experiment feedback ",
      " 条": "",
      "重新读取预览": "Reload preview",
      "查看将发送的聚合 JSON": "View aggregate JSON to be sent",
      "完整提示词": "Full prompt",
      "读取预览": "Load preview",
      "内容按当前隐私设置实时生成，不会调用模型。": "Generated live from current privacy settings; the model is not called.",
      "与 AI 基线对比": "Compare with AI baseline",
      "AI 可见口径 · 不调用模型": "AI-visible scope · no model call",
      "读取 AI 可见基线…": "Loading AI-visible baseline…",
      "基线暂不可用：": "Baseline unavailable: ",
      "重试读取基线": "Retry baseline",
      "过去 7 天还没有 AI 可见的基线数据。": "No AI-visible baseline data for the previous 7 days yet.",
      "平均专注块": "Avg focus block",
      "今日 AI 可见活跃 ": "Today's AI-visible active ",
      " · 基线基于 ": " · baseline from ",
      " 天（前 7 个日历日，不含所选日）· 与概览的本机全量口径不同": " days (previous 7 calendar days, excluding selected day) · differs from local totals in Overview",
      "今天": "Today",
      "昨日": "Yesterday",
      "7 日均": "7-day avg",
      "今天 ": "Today ",
      "前 7 天每日 AI 可见活跃（分钟）": "Previous 7 days daily AI-visible active (minutes)",
      "本图只读 AI 可见数字（私有分类与按设置排除的未分类不进此图），不是本机全量；基线 = 前 7 个日历日中 AI 可见且有数据的天，昨日/7 日均值各条独立显示。": "This chart reads only AI-visible numbers (private categories and excluded uncategorized stay out), not local totals; baseline = days with AI-visible data in the previous 7 calendar days; Yesterday and 7-day avg are shown independently.",
      "AI 日报与建议": "AI daily report & suggestions",
      "这一天的活跃记录不足 1 分钟，无法分析": "Less than 1 minute of activity recorded for this day; cannot analyze",
      "立即分析": "Analyze now",
      "模型正在阅读这一天的统计上下文（按你的隐私设置生成），通常需要几十秒…": "The model is reading this day's aggregated context (built with your privacy settings); this usually takes a few dozen seconds…",
      "自动/上次分析失败：": "Auto/last analysis failed: ",
      "重试分析": "Retry analysis",
      "这一天还没有日报。": "No report for this day yet.",
      "这一天还没有可分析的活跃记录。": "No analyzable activity recorded for this day yet.",
      "每天 ": "Every day at ",
      " 自动生成；现在也可以点右上角“立即分析”。": " (auto-generated); you can also click “Analyze now” at the top right.",
      "自动分析已关闭；需要时点右上角“立即分析”。": "Automatic analysis is off; click “Analyze now” at the top right when needed.",
      "重新分析失败，下面是上一次的日报：": "Re-analysis failed; below is the previous report: ",
      "今天没有未分类活动（按当前规则）——无需补充规则。": "No uncategorized activity on this day under current rules — nothing to add.",
      "请填写分类名与正则表达式": "Please provide a category name and regex",
      "分类规则": "Category rules",
      "这条规则已经在草稿里了": "This rule is already in the draft",
      "已加入分类规则草稿 —— 点下方「保存设置」后生效": "Added to category rule draft — click “Save settings” below to apply",
      "分类规则工作台 · 未分类 Top 应用（": "Category rule workbench · top uncategorized apps (",
      "当前未分类 ": "Currently uncategorized ",
      "%）；选中应用后填写分类名并试算，结果只在当前日期回放、不会调用 AI。": "%); pick an app, enter a category name and dry-run; results only replay the selected day and never call AI.",
      "新分类名（用 > 分层，例如 工作 > 开发）": "New category name (use > for hierarchy, e.g. Work > Development)",
      "工作 > 开发": "Work > Development",
      "匹配正则（忽略大小写，匹配应用名或标题）": "Matching regex (case-insensitive; matches app or title)",
      "试算结果（未保存）": "Dry-run result (not saved)",
      "试算效果": "Dry run",
      "加入规则草稿": "Add to rule draft",
      "加入草稿后仍需点下方「保存设置」；保存时校验正则，无效规则会被拒绝。": "After adding to the draft, click “Save settings” below; regexes are validated on save and invalid rules are rejected.",
      "已反馈 ": "Completed ",
      " 次：试了 ": " check-ins: tried ",
      " 次，没试 ": ", skipped ",
      "，待反馈 ": ", due ",
      "小实验反馈": "Experiment feedback",
      "● 试了 ": "● Tried ",
      " · ○ 没试 ": " · ○ Skipped ",
      " · 待反馈 ": " · Due ",
      "点阵仅画出最近 ": "Dots show only the latest ",
      "已反馈按当前窗口统计（试了/没试各计一次）；待反馈来自概览的到期小实验；点阵只画最近条目。": "Feedback is counted in the selected window (tried/skipped once each); due comes from experiments due in Overview; dots show only the latest items.",
      "每周自评走势（自述 · 主观）": "Weekly self-review trend (self-reported · subjective)",
      "● 精力  ◆ 满意度": "● Energy  ◆ Satisfaction",
      "每周精力与满意度自评 1 到 5 分": "Weekly energy and satisfaction self-ratings, 1 to 5",
      "周起 ": "Week of ",
      " · 精力 ": " · Energy ",
      "未评分": "Not rated",
      " · 满意度 ": " · Satisfaction ",
      "：精力 ": ": energy ",
      "，满意度 ": ", satisfaction ",
      "1–5 主观自评，按周一起始周；空白表示未评分；只用于与客观数据对照，不代表行为事实或心理诊断。": "Subjective self-ratings 1–5, weeks start Monday; blank = not rated; for comparison with objective data only, not behavior facts or a psychological diagnosis.",
      "一": "Mon",
      "二": "Tue",
      "三": "Wed",
      "四": "Thu",
      "五": "Fri",
      "六": "Sat",
      "日": "Sun",
      "星期 × 小时活跃热力格，来自 ": "Weekday × hour activity heatmap, from ",
      " 天小时明细；共 ": " days with hourly detail; ",
      " 个有活动的格子": " active cells",
      "星期 × 小时热力格": "Weekday × hour heatmap",
      "来自 ": "From ",
      " 天小时明细 · 行一至日、列 00–23": " days with hourly detail · rows Mon–Sun, columns 00–23",
      ":00 · 累计活跃 ": ":00 · total active ",
      "颜色越深表示该星期该小时累计活跃越长（按本窗口最大格归一化，单色相 5 档）；仅本地小时明细，来自 ": "Darker = more cumulative active time for that weekday/hour (normalized to the largest cell in this window, 5 single-hue levels); local hourly detail only, from ",
      " 天。": " days.",
      "自我校准 · 个人目标与每周自评（本地 · 用户自述）": "Self-calibration · personal goals & weekly self-review (local · user-reported)",
      "目标与自评是主观自述，只用于和上面的客观数据对照；不会改动采集、统计或提醒。": "Goals and self-reviews are subjective, for comparison with the objective data above only; they never change collection, stats or reminders.",
      "还没有目标。加一个你想在近期验证或推进的方向。": "No goals yet. Add a direction you want to test or move forward soon.",
      "删除？": "Delete?",
      "确认": "Confirm",
      "取消": "Cancel",
      "完成": "Done",
      "删除": "Delete",
      "加一个目标（最多 10 条，200 字）": "Add a goal (up to 10, 200 chars)",
      "新目标": "New goal",
      "添加目标": "Add goal",
      "本周自评（周一为周起点，按选中日期所在周）": "This week's self-review (weeks start Monday; week of selected date)",
      " · 区间内已保存 ": " · saved in range: ",
      "精力 ": "Energy ",
      "精力自评": "Energy self-rating",
      "满意度 ": "Satisfaction ",
      "满意度自评": "Satisfaction self-rating",
      "一句复盘：这周什么让你更有精力？什么最消耗你？（可选，最多 500 字）": "One-line reflection: what gave you energy this week? What drained you most? (optional, up to 500 chars)",
      "本周复盘": "Weekly reflection",
      "保存自评": "Save self-review",
      "上次更新 ": "Last updated ",
      "尚未自评（可选）": "Not reviewed yet (optional)",
      "自评/目标保存失败：": "Failed to save self-review/goal: ",
      "精力/满意度是 1–5 的主观自评；AI 画像叙述只会把目标和自评当作「用户自述」引用，不会当作行为事实或心理诊断。": "Energy/satisfaction are subjective 1–5 self-ratings; AI portrait narration cites goals and self-reviews only as “user-reported”, never as behavioral facts or a psychological diagnosis.",
      "自我画像": "Self-portrait",
      "本机 · 只读每日快照 · 不调用 AI": "Local · read-only daily snapshots · no AI",
      "近 7 天": "Last 7 days",
      "近 4 周": "Last 4 weeks",
      "行为观察，不是效率或人格评分": "Behavioral observations, not productivity or personality scores",
      "正在汇总画像": "Building portrait",
      "画像加载失败：": "Failed to load portrait: ",
      "覆盖 ": "Coverage ",
      " 天有记录": " days with records",
      "日均活跃 ": "Daily avg active ",
      "日均切换 ": "Daily avg switches ",
      "专注块中位 ": "Median focus block ",
      "单日最长 ": "Longest single day ",
      "每小时切换 ": "Switches per hour ",
      "窗口": "Window",
      "节律 · 24 小时": " rhythm · 24 hours",
      "暂无峰值": "No peak",
      "活跃跨度 ": "Active span ",
      ":59 · 小时合计 ": ":59 · hourly total ",
      "画像结构维度": "Portrait structure dimension",
      "画像结构排行": "Portrait structure ranking",
      "近 ": "Last ",
      " 天快照已列条目的合计为分母（非全部活跃）；私有分类不进 AI；未归属项目可在设置「项目规则」补充。": " days: denominator is the sum of listed snapshot entries (not all activity); private categories never go to AI; configure unassigned projects in Settings → Project rules.",
      "AI 画像叙述（可选 · 默认不调用）": "AI portrait narrative (optional · not called by default)",
      " · AI 只看到经过隐私过滤的汇总": " · AI sees only privacy-filtered aggregates",
      "尚未生成。AI 只会看到经过隐私过滤的 AI 可见汇总（无标题、无私有分类样本时间），不会看到原始记录；没有可用模型时生成会报错，不会静默失败。": "Not generated yet. AI only sees privacy-filtered AI-visible aggregates (no titles, no private-category sample time) and never raw records; without a model, generation shows an error instead of failing silently.",
      "AI 叙述失败：": "AI narrative failed: ",
      "生成 AI 画像叙述": "Generate AI portrait narrative",
      "画像只在本机由每日快照汇总（近 4 周需要快照积累；覆盖不足时只呈现有记录的天）；不含标题、不调用 AI、不做人格/效率评分；AI 可见画像会另用经过隐私过滤的汇总。": "Portrait is built locally from daily snapshots (last 4 weeks need snapshot history; partial coverage shows only days with records); no titles, no AI call, no personality/productivity score; AI-visible portrait uses separately privacy-filtered aggregates.",
      "连续使用提醒": "Continuous-use reminder",
      "夜间收工提醒": "Night wind-down reminder",
      "测试提醒": "Test reminder",
      "日报完成通知": "Report-ready notification",
      "提醒": "Reminder",
      "最近一次提醒：": "Latest reminder: ",
      "（发送失败：": " (send failed: ",
      "还没有发送过提醒": "No reminders sent yet",
      "无效 JSON": "Invalid JSON",
      "JSON 有误": "Malformed JSON",
      "临时暂停至 ": "Temporarily paused until ",
      "采集已暂停": "Collection paused",
      "读取中": "Loading",
      " · 自动日报 ": " · auto report ",
      "关": "Off",
      " · 未分类不进：": " · exclude uncategorized: ",
      " · 助手：": " · assistant: ",
      "夜间 ": "Night ",
      " · 连续使用 ": " · continuous use ",
      "未静音": "not muted",
      " · 项目 ": " · projects ",
      "原始 ": "Raw ",
      " 个文件 · ": " files · ",
      " · 快照 ": " · snapshots ",
      " 天": " days",
      "采集与隐私设置": "Collection & privacy settings",
      "采集与通知": "Collection & notifications",
      "开启采集": "Enable collection",
      "关闭会停止后台采集器并移除开机自启；已记录的原始数据保留。": "Turning off stops the background collector and removes autostart; recorded raw data is kept.",
      "开机自启采集器": "Launch collector at login",
      "Windows 登录后自动在后台采集（当前用户级，不请求管理员权限）。": "Starts collecting in the background after Windows login (current user, no admin required).",
      "每天自动生成日报": "Auto-generate daily report",
      "DSH 当时没开，会在下次启动补跑前一天。": "If DSH was closed, the previous day runs on next launch.",
      "自动分析时间": "Auto-analysis time",
      "恢复采集": "Resume collection",
      "暂停采集 30 分钟": "Pause 30 min",
      "暂停采集 1 小时": "Pause 1 hour",
      "已暂停至 ": "Paused until ",
      "临时暂停不停止采集器，只暂停写原始记录与自动提醒": "Temporary pause keeps the collector running; it only stops raw writes and automatic reminders",
      "AI 与隐私": "AI & privacy",
      "本地日报也做脱敏": "Redact local reports too",
      "日报 Markdown 也去掉 URL 参数、邮箱和长 Token。": "Also removes URL parameters, emails and long tokens from report Markdown.",
      "发给 AI 的标题档位": "Titles sent to AI",
      "脱敏标题（默认：去 URL 参数、邮箱、长 Token）": "Redacted titles (default: URL params, emails, long tokens removed)",
      "仅统计：不发送任何窗口标题": "Stats only: send no window titles",
      "未分类的活动也不进 AI": "Exclude uncategorized activity from AI",
      "勾选后，未命中任何分类规则的样本在送入 AI 前被剔除；本地面板仍可见。": "When on, samples matching no category rule are excluded before AI; the local panel still shows them.",
      "允许 DSH 助手读取习惯数据": "Allow the DSH assistant to read habit data",
      "只读工具 habit_read：day 返回与 AI 日报同源且已按上方隐私设置过滤的上下文，week 仅返回数值摘要；默认关闭，不修改任何数据。": "Read-only tool habit_read: day returns the same privacy-filtered context as the AI report; week returns numeric summaries only. Off by default; never modifies data.",
      "提醒与休息": "Reminders & breaks",
      "设定时间后仍在活跃时提醒一次收工；每晚最多一次，窗口默认到次日 04:00。": "Reminds once to wind down if still active after the set time; at most once per night, window defaults to 04:00 next day.",
      "开始时间": "Start time",
      "结束时间（次日）": "End time (next day)",
      "连续活跃达到设定分钟数时提醒起来活动；空闲或锁屏会重置计时，提醒后重新计数。": "Reminds you to move after the set minutes of continuous activity; idle or lock resets the timer and it restarts after a reminder.",
      "提醒间隔（分钟，20–180）": "Reminder interval (minutes, 20–180)",
      "默认 50 分钟；空闲判定沿用采集器的空闲阈值（默认 5 分钟）。": "Default 50 minutes; idle detection uses the collector's idle threshold (default 5 minutes).",
      "报告生成后提醒": "Notify when report is ready",
      "每天自动生成的日报完成后发一条 Windows 通知；手动分析不通知。": "Sends a Windows notification after the auto-generated daily report; manual analysis does not notify.",
      "提醒静音时段": "Reminder quiet hours",
      "时段内不弹夜间/连续使用提醒；测试提醒与日报通知不受影响。": "Night/continuous reminders are suppressed during these hours; test reminders and report notifications are unaffected.",
      "静音开始": "Quiet start",
      "静音结束": "Quiet end",
      "提醒静音应用（每行一个进程名，忽略大小写与 .exe；会议/演示时命中不弹提醒）": "Muted apps for reminders (one process per line, case-insensitive, ignores .exe; suppresses reminders during meetings/presentations)",
      "采集器未运行或已暂停，无法发送测试提醒": "Collector is not running or is paused; cannot send a test reminder",
      "发送测试提醒": "Send test reminder",
      "取消静音": "Unmute",
      "静音 1 小时": "Mute 1 hour",
      "静音到明早 7 点": "Mute until 7:00",
      "已静音至 ": "Muted until ",
      "提醒走 Windows 系统通知（托盘气泡），可能被专注助手 / 勿扰模式拦截；默认全部关闭。": "Reminders use Windows notifications (tray balloons) and may be blocked by Focus Assist / Do Not Disturb; all off by default.",
      "规则": "Rules",
      "分类规则（JSON 数组；name 用 > 分层，regex 忽略大小写匹配应用名或标题，priority 可省略，private: true 不进 AI）": "Category rules (JSON array; name uses > hierarchy, regex case-insensitively matches app or title, priority optional, private: true stays out of AI)",
      "恢复内置默认分类": "Restore built-in default categories",
      "保存时校验正则；无效规则会被拒绝": "Regexes are validated on save; invalid rules are rejected",
      "项目规则（JSON 数组）：{ name, regex, priority? }；匹配应用名或标题后归入该项目，未命中为「未归属项目」": "Project rules (JSON array): { name, regex, priority? }; matches app or title and assigns the project; unmatched → “Unassigned project”",
      "[{\"name\":\"项目 Alpha\",\"regex\":\"Alpha|alpha-project\"}]": "[{\"name\":\"Project Alpha\",\"regex\":\"Alpha|alpha-project\"}]",
      "正则忽略大小写，分别匹配应用名与归一化后的窗口标题；多条命中按 priority（未写=0，后写优先）选择。归属在排除/隐私/别名之后计算，影响面板项目结构、每日快照/近 7 天趋势、行为画像、活动搜索与 AI 可见汇总（含「未归属项目」）；不改写 raw。无匹配时所有时间记在「未归属项目」。": "Regex is case-insensitive and tested against app name and normalized window title; multiple matches use priority (default 0, later rule wins). Assignment runs after exclusions/privacy/aliases and affects the panel's project structure, daily snapshots/7-day trend, behavior portrait, activity search and AI-visible aggregates (including “Unassigned project”); raw is never rewritten. With no match, all time is assigned to “Unassigned project”.",
      "应用别名（每行一条：原进程名 => 显示名；忽略大小写与 .exe；用于合并多个入口）": "App aliases (one per line: process name => display name; case-insensitive, ignores .exe; merges multiple entry points)",
      "在排除/隐私规则之后应用：合并应用排行、片段、分类匹配、周报与 AI 可见应用统计；不改写 raw。示例：Claude CLI => Claude Code": "Applied after exclusion/privacy rules: merges app rankings, segments, category matching, weekly summaries and AI-visible app stats; raw is not rewritten. Example: Claude CLI => Claude Code",
      "排除的应用（每行一个进程名，忽略大小写与 .exe；命中不写入）": "Excluded apps (one process per line, case-insensitive, ignores .exe; matches are never written)",
      "排除的窗口标题关键词（每行一个，子串匹配；命中不写入）": "Excluded window-title keywords (one per line, substring match; matches are never written)",
      "隐私规则（JSON 数组）：{ pattern, field: \"app\" | \"title\", action: \"drop\" | \"redact\", replacement? }": "Privacy rules (JSON array): { pattern, field: \"app\" | \"title\", action: \"drop\" | \"redact\", replacement? }",
      "drop = 整条不记录；redact = 把命中的字段替换为 replacement（默认「已隐藏」）并保留应用/时长。示例：[{\"pattern\":\"银行|网银\",\"field\":\"title\",\"action\":\"redact\",\"replacement\":\"[已隐藏]\"}]。新规则对采集即时生效，也会在读聚合时重新过滤旧原始数据；磁盘上的旧 JSONL 文件要等保留期轮转或手动清理才会消失。": "drop = do not record the whole sample; redact = replace the matched field with replacement (default “Hidden”) and keep app/duration. Example: [{\"pattern\":\"bank|online banking\",\"field\":\"title\",\"action\":\"redact\",\"replacement\":\"[hidden]\"}]. New rules apply immediately to collection and re-filter old raw data during aggregation; old JSONL files on disk remain until retention rotation or manual cleanup.",
      "数据管理": "Data management",
      "原始记录 ": "Raw records ",
      "；日报 ": "; reports ",
      " 个 · ": " files · ",
      "；每日快照 ": "; daily snapshots ",
      "导出设置 JSON": "Export settings JSON",
      "导出全部日报 JSON": "Export all reports JSON",
      "导出研究数据 JSON（匿名）": "Export research data JSON (anonymous)",
      "每日 AI 可见汇总 + 处理后采样：应用/项目伪名、时间偏移秒、无标题；私有分类/未分类按 AI 口径排除；不含日报、实验、目标、自评等自由文本。": "Daily AI-visible aggregates + processed samples: pseudonymous app/project names, offset seconds, no titles; private categories/uncategorized excluded under AI rules; no free text such as reports, experiments, goals or self-reviews.",
      "再点一次确认删除今日原始记录": "Click again to delete today's raw records",
      "删除今日原始记录": "Delete today's raw records",
      "再点一次确认删除全部原始记录": "Click again to delete all raw records",
      "删除全部原始记录": "Delete all raw records",
      "删除只针对 raw/YYYY-MM-DD.jsonl 原始采样；日报、每日快照、设置与提醒状态都不会被删除。删除不可撤销，需要点两次确认。": "Deletes only raw/YYYY-MM-DD.jsonl samples; reports, daily snapshots, settings and reminder state are kept. Deletion is irreversible and requires a second confirmation.",
      "初始化：": "Init: ",
      "调度：": "Scheduler: ",
      "采集器：": "Collector: ",
      "面板接口状态：": "Panel API status: ",
      "保存设置": "Save settings",
      "撤销修改": "Revert changes",
      "有未保存的修改": "Unsaved changes",
      "所有原始记录只保存在这台电脑。不截屏、不记录按键、不读取剪贴板；生成日报时按上方「发给 AI 的标题档位」把聚合统计（以及脱敏标题或仅统计）交给 DSH 的模型服务；私有分类与勾选排除的未分类活动在送入 AI 前整体剔除。": "All raw records stay on this computer. No screenshots, keystrokes or clipboard. When generating a report, aggregate stats (plus redacted titles or stats only, per “Titles sent to AI” above) go to DSH's model service; private categories and excluded uncategorized activity are removed before sending.",
      "数据目录：": "Data directory: ",
      "日报已生成": "Report generated",
      "隐私规则": "Privacy rules",
      "项目规则": "Project rules",
      "设置已保存，采集已暂停": "Settings saved; collection paused",
      "测试提醒已排队，最多约 5 秒后出现；若没看到，请检查 Windows 通知 / 专注助手设置": "Test reminder queued; it usually appears within 5 seconds. If not, check Windows notifications / Focus Assist.",
      "已设为小实验，次日会提醒你反馈": "Added as an experiment; you'll be reminded to check in tomorrow",
      "已改到明天": "Moved to tomorrow",
      "已恢复采集": "Collection resumed",
      "当前环境不支持下载": "Download is not supported in this environment",
      "已开始下载全部日报 JSON（共 ": "Started downloading all reports JSON (",
      "已开始下载设置 JSON": "Started downloading settings JSON",
      "导出失败：": "Export failed: ",
      "已删除 ": "Deleted ",
      "没有可删除的原始记录": "No raw records to delete",
      "提醒已静音至 ": "Reminders muted until ",
      "已取消提醒静音": "Reminder mute cleared",
      "复制失败：": "Copy failed: ",
      "暂无数据": "No data",
      "重试": "Retry",
      "概览": "Overview",
      "AI 日报": "AI report",
      "画像": "Portrait",
      "设置": "Settings",
      "采集临时暂停至 ": "Collection temporarily paused until ",
      "（不写原始记录、自动提醒暂停；到时自动恢复）": " (no raw writes or automatic reminders; resumes automatically)",
      "刷新失败：": "Refresh failed: ",
      "时镜视图切换": "DayLens view switcher",
      "今日节律图：每小时活跃、空闲与切换": "Today's rhythm chart: hourly active, idle and switches",
      "柱高 = 记录到的活跃 + 空闲时长（空白 = 无记录，不估算）；夜间列有浅底色；悬停/聚焦/点按柱子查看每小时明细。": "Bar height = recorded active + idle time (blank = no records, not estimated); night columns have a subtle background; hover/focus/click a bar for hourly details.",
      "搜索活动": "Search activity",
      "仅本机 · 不调用 AI": "Local only · no AI",
      "搜索应用或标题关键词（例如 代码）": "Search app or title keywords (e.g. code)",
      "搜索": "Search",
      "搜索失败：": "Search failed: ",
      "没有匹配的活动（已被排除或被隐私规则 drop 的内容不会被搜到）。": "No matching activity (excluded or privacy-dropped content cannot be found).",
      "匹配 ": "Matched ",
      " 段 · 共约 ": " segments · about ",
      " · 显示前 ": " · showing first ",
      "搜索当前日期（": "Search the selected date (",
      "）的应用名或窗口标题；只在本地匹配，不调用 AI，结果不会写盘。": ") by app name or window title; matched locally only, no AI call, results are not written to disk.",
      "提示：生成日报需要先在 DSH 里选择可用的模型。": "Tip: select an available model in DSH before generating a report.",
      "采集器同步失败：": "Collector sync failed: ",
      "时镜面板出错：": "DayLens panel error: ",
      " 小时": " h",
      "开机自启已开启": "Autostart on",
      "这个区间还没有小时明细": "No hourly detail for this range yet",
      "近 7 天/近 4 周的小时节律需要每日快照中的小时明细。": "The 7-day/4-week rhythm needs hourly detail in daily snapshots.",
      "窗口节律 · 24 小时": "Window rhythm · 24 hours",
      " 段）": " segments)",
      "（虚线）": " (dashed)",
      "持平": "flat",
      " · 点击或回车切换到这一天": " · click or press Enter to switch to this day",
      "收起摘要": "Collapse summary",
      "收起建议（只看前 2 条）": "Show fewer suggestions (first 2)",
      "设为明天的小实验": "Add as tomorrow's experiment",
      " 分钟）": " min)",
      "已复制": "Copied",
      "不发送": "Not sent",
      "不进 AI": "Excluded from AI",
      "无数据": "No data",
      "分析中…": "Analyzing…",
      "重新分析": "Re-analyze",
      "今天还没有日报。": "No report for today yet.",
      "试算中…": "Running dry run…",
      "恢复": "Reopen",
      "添加中…": "Adding…",
      "保存中…": "Saving…",
      "（覆盖不足，以下只代表有记录的天）": " (partial coverage: only days with records below)",
      "生成中…": "Generating…",
      "重新生成 AI 画像叙述": "Regenerate AI portrait narrative",
      "开": "On",
      "静音中": "muted",
      "发送中…": "Sending…",
      "导出中…": "Exporting…",
      "清理中…": "Clearing…",
      "设置已保存，采集已开启": "Settings saved; collection enabled",
      "这个小实验已经采纳过了": "This experiment was already adopted",
      "已记录：试了": "Recorded: tried",
      "已记录：没试": "Recorded: skipped",
      "，到时自动恢复": ", resumes automatically",
      " 份）": " reports)",
      "已开始下载匿名研究数据 JSON（含处理后采样）": "Started downloading anonymous research JSON (with processed samples)",
      " 个原始记录文件（日报 / 快照 / 设置保留）": " raw record files deleted (reports / snapshots / settings kept)",
      "，可随时取消": ", can be cancelled anytime",
      "搜索中…": "Searching…",
      "未归属项目": "Unassigned project",
      "已隐藏": "Hidden",
      "工作 > 文档": "Work > Documentation",
      "沟通": "Communication",
      "浏览": "Browsing",
      "娱乐": "Entertainment",
      "私有 > 网银": "Private > Banking",
      "（": " (",
      "）": ")",
      "：": ": ",
      "、": ", ",
      "示例": "Sample",
      "这里以后会显示你的时间节律": "Your daily rhythm will appear here",
      "示例：09:00–11:30 写代码 · 14:00–15:00 会议 · 16:00 浏览资料。这只是示例，不是你的数据；开始采集后会自动替换为真实统计，示例不会写入快照。": "Sample: 09:00–11:30 coding · 14:00–15:00 meeting · 16:00 browsing. This is only an example, not your data; once collection starts it will be replaced by real statistics, and the sample is never saved to snapshots.",
      "收起更多分析": "Collapse more analytics",
      "展开更多分析（趋势 / 分布 / 时间线 / 搜索）": "Show more analytics (trends / distribution / timeline / search)",
      "本周复盘 · 本地确定性摘要": "Weekly review · deterministic local summary",
      "试了：": "Tried: ",
      "跳过：": "Skipped: ",
      "导出日报 CSV 汇总": "Export reports CSV summary",
      "导出日报 Markdown": "Export reports Markdown",
      "已开始下载日报 CSV 汇总（共 ": "Downloading reports CSV summary (",
      "已开始下载日报 Markdown（共 ": "Downloading reports Markdown (",
      "搜索范围": "Search range",
      "当前日期": "Selected date",
      "近 7 天": "Last 7 days",
      "近 14 天": "Last 14 days",
      "近 30 天": "Last 30 days",
      "备份口令至少 8 个字符": "Backup passphrase must be at least 8 characters",
      "已开始下载加密备份（不含原始采样）": "Downloading encrypted backup (no raw samples)",
      "备份失败：": "Backup failed: ",
      "备份已导入，已恢复 ": "Backup imported; restored ",
      " 个文件；刷新或重启后生效": " files; refresh or restart to apply",
      "导入失败：": "Import failed: ",
      "备份口令（至少 8 位）": "Backup passphrase (8+ chars)",
      "导出加密备份": "Export encrypted backup",
      "导入加密备份": "Import encrypted backup",
      "导入中…": "Importing…",
      "AES-256-GCM 本地加密文件；包含设置覆盖/每日快照/目标/自评/实验/画像叙述/日报反馈，不含原始采样与标题。导入会覆盖同名文件，请先自行保留旧备份。": "Local AES-256-GCM encrypted file; includes settings overrides, daily snapshots, goals, self-reviews, experiments, portrait narratives, and report feedback. No raw samples or titles. Import overwrites files with the same names; keep an old backup first.",
      "检查更新": "Check for updates",
      "检查中…": "Checking…",
      "仅在你点击时访问 npm registry；不会后台自动检查": "Visits npm registry only when you click; no background checks",
      "发现新版本 ": "New version available: ",
      "（当前 ": " (current ",
      "已是最新版本 ": "Up to date ",
      "已彻底清除本机数据并重置设置": "All local data cleared and settings reset",
      "再点一次：清除全部本机数据并重置设置": "Click again: clear all local data and reset settings",
      "彻底清除全部本机数据并重置设置": "Erase all local data and reset settings",
      "彻底清除会：停止采集并移除开机自启、关闭 AI、删除全部原始记录/日报/快照/叙述/目标/自评/实验/对话反馈与外发日志，并把设置重置为本地安全默认。不可撤销；需要点两次确认。": "Erase all will: stop collection and remove autostart, disable AI, delete all raw records/reports/snapshots/narratives/goals/self-reviews/experiments/report feedback/egress log, and reset settings to safe local-only defaults. Irreversible; requires two clicks.",
      "清除中…": "Clearing…",
      "运行自检": "Self-check",
      "正常": "OK",
      "有提示": "warnings",
      "下一步：选择隐私方式": "Next: choose privacy mode",
      "欢迎使用时镜 · 先了解两件事": "Welcome to DayLens · two things to know",
      "1）只记录前台窗口的应用名、标题、时长与空闲，不截屏、不记录按键、不读剪贴板。2）数据默认保存在本机；AI 解读是可选功能，未选择前不会自动把数据交给 AI。": "1) Records only foreground app name, window title, duration, and idle time. No screenshots, keystrokes, or clipboard access. 2) Data stays on this device by default; AI is optional and nothing is sent to AI before you choose.",
      "选择一种开始方式（之后可随时在设置里修改）": "Choose how to start (you can change this later in Settings)",
      "上一步": "Back",
      "下一步：确认开始": "Next: confirm and start",
      "确认开始方式": "Confirm your starting mode",
      "仅本地记录：不调用 AI、不自动开启开机自启；本地统计与提醒可用。": "Local-only: no AI calls, autostart stays off by default; local stats and reminders remain available.",
      "脱敏 AI 日报：每天 22:00 自动生成日报，发送聚合统计 + 脱敏窗口标题，并开启开机自启。": "Redacted AI daily report: at 22:00 daily, sends aggregate stats + redacted window titles, and enables autostart.",
      "AI 仅统计（不发标题）：每天 22:00 自动生成日报，只发送聚合统计，不发送任何窗口标题，并开启开机自启。": "AI stats only (no titles): at 22:00 daily, sends aggregate stats only, no window titles, and enables autostart.",
      "完成并开始": "Finish and start",
      "规则模板": "Rule templates",
      "选择常用规则模板…": "Choose a rule template…",
      "项目模板：开发": "Project template: Development",
      "项目模板：文档写作": "Project template: Writing",
      "项目模板：沟通会议": "Project template: Communication & meetings",
      "隐私模板：金融标题脱敏": "Privacy template: redact finance titles",
      "隐私模板：密码/密钥标题脱敏": "Privacy template: redact password/secret titles",
      "填入规则草稿": "Add to rules draft",
      "模板只填入下方 JSON 草稿，不会立即生效；请检查后点「保存设置」。": "Templates only add to the JSON draft below; nothing takes effect until you review and click Save settings.",
      "定位本地证据": "Locate local evidence",
      "日报证据（本地核对）：": "Report evidence (local check): ",
      "关闭": "Close",
      "；": "; ",
      "已是今天": "Already today",
      "已是最早日期": "Earliest available date",
      "重试读取画像": "Retry portrait",
      "请求超时（": "Request timed out (",
      " 秒）": " s)",
      "活跃强度": "Activity level",
      "低": "Low",
      "高": "High",
      "请输入搜索关键词": "Enter a search keyword",
      "没有未保存的修改": "No unsaved changes",
      "；最活跃：周": "; busiest: ",
      " 项派生数据": " derived items",
      "没有可删除的派生数据": "No derived data to delete",
      "再点一次确认删除全部派生数据": "Click again to delete all derived data",
      "AI 总开关：": "AI master: ",
      " · 标题：": " · Titles: ",
      " 字符": " chars",
      "失败": "failed",
      "启用 AI 功能": "Enable AI features",
      "总开关：关闭后不调用模型、不自动生成日报/画像叙述，DSH 助手也不能读取习惯数据；本地采集、统计、画像与提醒仍可用。": "Master switch: when off, no model calls, automatic report/narrative generation, or assistant habit reads are allowed. Local collection, statistics, portraits, and reminders still work.",
      "最近外发（仅元数据，不含正文）": "Recent AI egress (metadata only, no content)",
      "暂无外发记录；启用 AI 后每次模型请求都会记录触发方式、模型、字段类别与字符数（不记录正文）。": "No egress recorded yet. When AI is enabled, each model request records its trigger, model, field categories, and character count (never content).",
      "首次使用设置": "First-run setup",
      "欢迎使用时镜 · 先选一种开始方式": "Welcome to DayLens · choose how to start",
      "数据默认保存在本机，时镜不截屏、不记录按键。未选择前不会自动把数据交给 AI；之后可在「设置 → AI 与隐私」随时修改。": "Data stays on this device by default; DayLens never takes screenshots or logs keystrokes. Nothing is sent to AI until you choose; you can change this later in Settings → AI & privacy.",
      "仅本地记录": "Local-only",
      "不调用 AI；后台采集默认不自启，纯本地统计与提醒可用。": "No AI calls; background collection does not start automatically. Local stats and reminders remain available.",
      "脱敏 AI 日报": "Redacted AI daily report",
      "每天 22:00 自动生成日报；发送聚合统计 + 脱敏标题，开启开机自启。": "Generate a daily report at 22:00; sends aggregate stats + redacted titles, and enables autostart.",
      "AI 仅统计（不发标题）": "AI stats only (no titles)",
      "每天 22:00 自动生成日报；只发聚合统计，不发送任何窗口标题。": "Generate a daily report at 22:00; sends aggregate stats only, with no window titles.",
      "先跳过（仅本地记录）": "Skip for now (local-only)",
      "保存失败：": "Save failed: ",
      "已选择仅本地记录：不会调用 AI": "Local-only mode selected: AI will not be called",
      "已启用 AI 日报（脱敏标题）": "AI daily report enabled with redacted titles",
      "已启用 AI 日报（仅统计，不发送标题）": "AI daily report enabled with stats only (no titles)",
      "这份日报对你有用吗？": "Was this report useful?",
      "仅本地保存 · 不上传": "Saved locally only · not uploaded",
      "有用": "Useful",
      "没用": "Not useful",
      "不准确": "Inaccurate",
      "无证据": "No evidence",
      "太泛": "Too generic",
      "重复": "Repetitive",
      "冒犯": "Offensive",
      "感谢反馈：仅保存在本机，不会自动上传": "Thanks for the feedback: saved locally only, never uploaded automatically",
      "已记录本地反馈：": "Local feedback recorded: ",
      "（": " (",
      "）": ")",
      "、": ", ",
      "删除全部派生数据（日报 / 快照 / 叙述 / 目标 / 自评 / 实验）": "Delete all derived data (reports / snapshots / narratives / goals / self-reviews / experiments)",
      "派生数据清理中…": "Clearing derived data…",
      "派生数据包括日报、每日快照、AI 画像叙述、目标、每周自评、小实验与日报分析状态；原始记录、设置与提醒状态不会被删除。删除不可撤销，需要点两次确认。": "Derived data includes reports, daily snapshots, AI narratives, goals, weekly self-reviews, experiments and analysis state; raw records, settings and reminder state are kept. Deletion is irreversible and requires a second confirmation."
    };
    function normalizeLang(raw) {
      const s = String(raw || '').toLowerCase()
      if (s.startsWith('zh')) return 'zh'
      if (s.startsWith('en')) return 'en'
      return 'en'
    }
    function readLocaleRaw() {
      const svc = I18N.service
      try {
        const snap = svc && typeof svc.getSnapshot === 'function' ? svc.getSnapshot() : (svc && svc.snapshot)
        return snap && snap.active ? snap.active : ''
      } catch (e) { return '' }
    }
    function refreshLang(emit) {
      const raw = readLocaleRaw()
      const next = raw ? normalizeLang(raw) : 'zh'
      if (next === I18N.lang) return
      I18N.lang = next
      if (emit) { for (const cb of [...I18N.listeners]) { try { cb() } catch (e) { /* ignore */ } } }
    }
    function setLocaleService(service) {
      I18N.service = service || null
      refreshLang(true)
    }
    function tr(text, params) {
      let out = text
      if (I18N.lang === 'en') {
        if (Object.prototype.hasOwnProperty.call(EN, text)) out = EN[text]
        else if (typeof text === 'string' && text) {
          I18N.missing.add(text)
          try { if (typeof window !== 'undefined') window.__dshHabitI18nMissing = [...I18N.missing] } catch (e) { /* ignore */ }
        }
      }
      if (params !== undefined && params !== null && typeof out === 'string') {
        if (Array.isArray(params)) out = out.replace(/\{(\d+)\}/g, (m, i) => (params[Number(i)] !== undefined ? String(params[Number(i)]) : m))
        else if (typeof params === 'object') out = out.replace(/\{(\w+)\}/g, (m, key) => (params[key] !== undefined ? String(params[key]) : m))
      }
      return out
    }
    // Translate known backend label values without recording data names as missing keys.
    function trData(text) {
      if (I18N.lang === 'en' && Object.prototype.hasOwnProperty.call(EN, text)) return EN[text]
      return text
    }

    function useLang() {
      const [, setTick] = useState(0)
      useEffect(() => {
        const cb = () => setTick((n) => n + 1)
        I18N.listeners.add(cb)
        refreshLang(false)
        return () => { I18N.listeners.delete(cb) }
      }, [])
      return I18N.lang
    }
    if (typeof window !== 'undefined') {
      try { window.__dshHabitI18n = { lang: () => I18N.lang, missing: () => [...I18N.missing], setLangForTest: (lang) => { I18N.lang = lang === 'en' ? 'en' : 'zh'; for (const cb of [...I18N.listeners]) { try { cb() } catch (e) { /* ignore */ } } } } } catch (e) { /* ignore */ }
    }


    const API = '/dsh-habit/api'
    const ROOT_CLASS = 'dsh-habit-root'

    /* ------------------------------------------------------------------
     * Design tokens. Every colour resolves through the host CSS variables so
     * the panel inherits the DSH light/dark theme. Each usage carries a neutral
     * fallback, and `color-mix` tints are always written *after* a plain
     * fallback declaration, so engines without color-mix keep the fallback.
     * ------------------------------------------------------------------ */
    const C = {
      primary: 'var(--dsw-alias-label-primary, #1f2328)',
      secondary: 'var(--dsw-alias-label-secondary, #5b6472)',
      tertiary: 'var(--dsw-alias-label-tertiary, #8b95a3)',
      brand: 'var(--dsw-alias-brand-primary, #1d4ed8)',
      border: 'var(--dsw-alias-border-l1, #e3e6ea)',
      borderStrong: 'var(--dsw-alias-border-l2, #cfd4da)',
      layer1: 'var(--dsw-alias-bg-layer-1, transparent)',
      layer2: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.08))',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,0.12))',
      error: 'var(--dsw-alias-label-error, #d9534f)',
      warn: 'var(--dsw-alias-state-warn-primary, #b7791f)',
      onBrand: 'var(--dsw-alias-label-on-color, #ffffff)',
      mono: 'var(--dsw-font-markdown-code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)',
    }

    /* Scoped stylesheet. Every selector is bound to .dsh-habit-root, so the
     * host UI is never touched. The tag is rendered inside the panel and is
     * therefore removed together with it. */
    const CSS = [
      '.dsh-habit-root{',
      '--dsh-h-primary:var(--dsw-alias-label-primary,#1f2328);',
      '--dsh-h-secondary:var(--dsw-alias-label-secondary,#5b6472);',
      '--dsh-h-tertiary:var(--dsw-alias-label-tertiary,#8b95a3);',
      '--dsh-h-brand:var(--dsw-alias-brand-primary,#1d4ed8);',
      '--dsh-h-border:var(--dsw-alias-border-l1,#e3e6ea);',
      '--dsh-h-border-strong:var(--dsw-alias-border-l2,#cfd4da);',
      '--dsh-h-hover:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,0.12));',
      '--dsh-h-panel:var(--dsw-alias-bg-layer-1,transparent);',
      '--dsh-h-sunken:var(--dsw-alias-bg-layer-2,rgba(127,127,127,0.08));',
      '--dsh-h-error:var(--dsw-alias-label-error,#d9534f);',
      '--dsh-h-warn:var(--dsw-alias-state-warn-primary,#b7791f);',
      '--dsh-h-on-brand:var(--dsw-alias-label-on-color,#ffffff);',
      '--dsh-h-mono:var(--dsw-font-markdown-code-font-family,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);',
      'height:100%;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;',
      'padding:14px 16px 34px;display:flex;flex-direction:column;gap:0;',
      'font-size:12.5px;line-height:1.6;color:var(--dsh-h-primary);',
      'font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;}',
      '.dsh-habit-root *{box-sizing:border-box}',
      '.dsh-habit-root > *{flex-shrink:0}',
      '.dsh-habit-root h2,.dsh-habit-root h3,.dsh-habit-root p{margin:0}',
      '.dsh-habit-root button{font:inherit;color:inherit;letter-spacing:inherit}',
      '.dsh-habit-root :focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px;border-radius:6px}',
      '.dsh-h-wrap{min-width:0;overflow-wrap:anywhere}',
      '.dsh-h-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
      '.dsh-h-faint{color:var(--dsh-h-tertiary);font-size:11px;line-height:1.6;overflow-wrap:anywhere}',
      /* header */
      '.dsh-h-header{display:flex;align-items:center;gap:10px;justify-content:space-between;min-width:0;flex-wrap:wrap}',
      '.dsh-h-brand{display:flex;align-items:center;gap:10px;min-width:0}',
      '.dsh-h-mark{width:30px;height:30px;flex:none;border-radius:9px;display:flex;align-items:center;justify-content:center;overflow:hidden}',
      '.dsh-h-title{font-size:15px;font-weight:650;letter-spacing:.02em;line-height:1.25}',
      '.dsh-h-head-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:0 1 auto;min-width:0;max-width:100%}',
      '.dsh-h-pill{display:inline-flex;align-items:center;gap:6px;padding:1px 9px 1px 8px;border-radius:999px;font-size:11px;',
      'line-height:1.8;white-space:normal;overflow-wrap:anywhere;max-width:100%;border:1px solid var(--dsh-h-border);color:var(--dsh-h-secondary);',
      'background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-secondary) 8%,transparent)}',
      '.dsh-h-pill[data-tone="ok"]{color:var(--dsh-h-brand)}',
      '.dsh-h-pill[data-tone="warn"]{color:var(--dsh-h-warn)}',
      '.dsh-h-pill[data-tone="error"]{color:var(--dsh-h-error)}',
      '.dsh-h-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}',
      /* buttons */
      '.dsh-h-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:4px 10px;font-size:12px;',
      'line-height:1.6;border-radius:7px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-panel);',
      'color:var(--dsh-h-primary);cursor:pointer;white-space:nowrap;',
      'transition:background-color .12s ease,border-color .12s ease,color .12s ease}',
      '.dsh-h-btn:hover:not(:disabled){background:var(--dsh-h-hover);border-color:var(--dsh-h-border-strong)}',
      '.dsh-h-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.dsh-h-btn[data-variant="primary"]{background:var(--dsh-h-brand);border-color:transparent;',
      'color:var(--dsh-h-on-brand);font-weight:600}',
      '.dsh-h-btn[data-variant="primary"]:hover:not(:disabled){background:var(--dsh-h-brand);',
      'background:color-mix(in srgb,var(--dsh-h-brand) 86%,#000)}',
      '.dsh-h-btn[data-variant="quiet"]{border-color:transparent;background:transparent;color:var(--dsh-h-secondary);padding:2px 6px}',
      '.dsh-h-btn[data-variant="quiet"]:hover:not(:disabled){background:var(--dsh-h-hover);color:var(--dsh-h-primary)}',
      '.dsh-h-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:none;',
      'border-radius:7px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-panel);color:var(--dsh-h-secondary);',
      'cursor:pointer;padding:0;transition:background-color .12s ease,border-color .12s ease,color .12s ease}',
      '.dsh-h-icon-btn:hover:not(:disabled){background:var(--dsh-h-hover);border-color:var(--dsh-h-border-strong);color:var(--dsh-h-primary)}',
      '.dsh-h-icon-btn:disabled{opacity:.35;cursor:not-allowed}',
      /* date bar */
      '.dsh-h-date-row{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;margin-top:12px}',
      '.dsh-h-datebar{display:inline-flex;align-items:stretch;border:1px solid var(--dsh-h-border);border-radius:9px;',
      'overflow:hidden;background:var(--dsh-h-panel);max-width:100%}',
      '.dsh-h-datebar>button{display:flex;align-items:center;justify-content:center;width:30px;flex:none;border:none;',
      'background:transparent;color:var(--dsh-h-secondary);cursor:pointer;padding:0;',
      'transition:background-color .12s ease,color .12s ease}',
      '.dsh-h-datebar>button:hover:not(:disabled){background:var(--dsh-h-hover);color:var(--dsh-h-primary)}',
      '.dsh-h-datebar>button:disabled{opacity:.3;cursor:not-allowed}',
      '.dsh-h-date-select{border:none;border-left:1px solid var(--dsh-h-border);border-right:1px solid var(--dsh-h-border);',
      'background:transparent;color:var(--dsh-h-primary);font-size:12px;padding:5px 8px;min-width:0;flex:1 1 auto;',
      'max-width:100%;cursor:pointer;text-align:center;font-family:inherit}',
      /* banners */
      '.dsh-h-banner{border:1px solid var(--dsh-h-border);border-radius:8px;padding:7px 10px;font-size:12px;',
      'background:var(--dsh-h-panel);color:var(--dsh-h-primary);overflow-wrap:anywhere;line-height:1.6}',
      '.dsh-h-banner[data-tone="error"]{border-color:var(--dsh-h-error);',
      'border-color:color-mix(in srgb,var(--dsh-h-error) 45%,var(--dsh-h-border));color:var(--dsh-h-error);',
      'background:color-mix(in srgb,var(--dsh-h-error) 7%,transparent)}',
      '.dsh-h-empty{border:1px solid var(--dsh-h-border);border-radius:9px;padding:9px 11px;background:var(--dsh-h-panel);',
      'color:var(--dsh-h-secondary);display:flex;flex-direction:column;gap:3px;font-size:12px;line-height:1.6}',
      /* stat readouts */
      '.dsh-h-stats{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--dsh-h-border);border-radius:10px;',
      'overflow:hidden;background:var(--dsh-h-panel);margin-top:14px;flex:none}',
      '.dsh-h-stat{padding:9px 12px 10px;min-width:0}',
      '.dsh-h-stat:nth-child(2n){border-left:1px solid var(--dsh-h-border)}',
      '.dsh-h-stat:nth-child(n+3){border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-stat-label{font-size:11px;color:var(--dsh-h-secondary);line-height:1.4}',
      '.dsh-h-stat-value{font-size:19px;font-weight:600;letter-spacing:-.01em;line-height:1.25;margin-top:3px;',
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-h-stat-sub{font-size:11px;color:var(--dsh-h-tertiary);margin-top:1px;white-space:nowrap;',
      'overflow:hidden;text-overflow:ellipsis}',
      '.dsh-h-trend-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px}',
      '.dsh-h-trend-total{font-weight:600}',
      /* experiment feedback card */
      '.dsh-h-expcard{border:1px solid var(--dsh-h-border);border-left:2px solid var(--dsh-h-brand);border-radius:0 8px 8px 0;',
      'padding:9px 11px;background:var(--dsh-h-sunken);display:flex;flex-direction:column;gap:8px;margin-top:14px}',
      '.dsh-h-expcard-label{font-size:11px;font-weight:700;color:var(--dsh-h-brand)}',
      '.dsh-h-expcard-item{display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-expcard-text{font-size:13px;line-height:1.6;overflow-wrap:anywhere}',
  /* self portrait */
  '.dsh-h-portrait{display:flex;flex-direction:column;gap:10px;min-width:0}',
  '.dsh-h-portrait > .dsh-h-empty{flex:none}',
  '.dsh-h-rhythm-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px}',
      /* sections */
      '.dsh-h-section{display:flex;flex-direction:column;gap:9px;min-width:0;padding-top:16px;margin-top:16px;',
      'border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;flex-wrap:wrap}',
      '.dsh-h-section-title{font-size:12.5px;font-weight:650;letter-spacing:.01em;line-height:1.4}',
      '.dsh-h-section-meta{font-size:11px;color:var(--dsh-h-tertiary);white-space:nowrap}',
      '.dsh-h-section-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:0 1 auto;min-width:0}',
      /* activity segments */
      '.dsh-h-segs{display:flex;flex-direction:column;gap:9px}',
      '.dsh-h-seg{display:flex;gap:10px;min-width:0}',
      '.dsh-h-seg-time{flex:none;width:72px;font-size:11.5px;color:var(--dsh-h-secondary);padding-top:1px}',
      '.dsh-h-seg-body{min-width:0;flex:1}',
      '.dsh-h-seg-head{display:flex;gap:8px;align-items:baseline;min-width:0}',
      '.dsh-h-seg-app{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-seg-dur{margin-left:auto;flex:none;color:var(--dsh-h-secondary);font-size:11.5px;white-space:nowrap}',
      '.dsh-h-seg-title{color:var(--dsh-h-tertiary);font-size:11.5px;line-height:1.5;overflow-wrap:anywhere;margin-top:1px;',
      'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      /* report */
      '.dsh-h-summary{font-size:13px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.dsh-h-sug{border:1px solid var(--dsh-h-border);border-radius:9px;padding:9px 11px;background:var(--dsh-h-panel);',
      'display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-sug-head{display:flex;gap:8px;align-items:flex-start}',
      '.dsh-h-sug-index{flex:none;width:18px;height:18px;border-radius:5px;display:inline-flex;align-items:center;',
      'justify-content:center;font-size:11px;font-weight:700;line-height:1;color:var(--dsh-h-brand);margin-top:1px;',
      'background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-brand) 14%,transparent);',
      'border:1px solid var(--dsh-h-border);border-color:color-mix(in srgb,var(--dsh-h-brand) 28%,transparent)}',
      '.dsh-h-sug-title{font-weight:650;font-size:13px;line-height:1.5;overflow-wrap:anywhere;min-width:0}',
      '.dsh-h-sug-detail{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65}',
      '.dsh-h-evidence{font-size:11.5px;color:var(--dsh-h-secondary);background:var(--dsh-h-sunken);',
      'border-left:2px solid var(--dsh-h-border-strong);border-radius:0 6px 6px 0;padding:4px 8px;overflow-wrap:anywhere}',
      '.dsh-h-experiment{border:1px solid var(--dsh-h-border);border-left:2px solid var(--dsh-h-brand);',
      'border-radius:0 8px 8px 0;padding:8px 11px;background:var(--dsh-h-panel);',
      'background:color-mix(in srgb,var(--dsh-h-brand) 7%,transparent);display:flex;flex-direction:column;gap:3px}',
      '.dsh-h-experiment-label{font-size:11px;font-weight:700;color:var(--dsh-h-brand)}',
      '.dsh-h-report-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      /* code */
      '.dsh-h-code{font-family:var(--dsh-h-mono);font-size:11px;line-height:1.6;white-space:pre-wrap;',
      'overflow-wrap:anywhere;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border);border-radius:8px;',
      'padding:9px 10px;margin:6px 0 0;max-height:300px;overflow:auto}',
      /* disclosure */
      '.dsh-h-details{margin-top:16px;padding-top:14px;border-top:1px solid var(--dsh-h-border);min-width:0}',
      '.dsh-h-details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;font-size:12.5px;',
      'font-weight:650;color:var(--dsh-h-primary);border-radius:6px;transition:color .12s ease}',
      '.dsh-h-details>summary::-webkit-details-marker{display:none}',
      '.dsh-h-details>summary::before{content:"";width:0;height:0;border-left:5px solid currentColor;',
      'border-top:4px solid transparent;border-bottom:4px solid transparent;opacity:.5;',
      'transition:transform .15s ease;flex:none}',
      '.dsh-h-details[open]>summary::before{transform:rotate(90deg)}',
      '.dsh-h-details>summary:hover{color:var(--dsh-h-brand)}',
      '.dsh-h-preview{border:1px solid var(--dsh-h-border);border-radius:10px;padding:9px 11px;background:var(--dsh-h-panel);',
      'margin-top:2px;min-width:0}',
      '.dsh-h-preview>summary{font-size:12px;font-weight:600}',
      '.dsh-h-preview-body{display:flex;flex-direction:column;gap:6px;margin-top:8px}',
      '.dsh-h-subdetails{margin-top:4px}',
      '.dsh-h-subdetails>summary{cursor:pointer;list-style:none;font-size:11.5px;color:var(--dsh-h-secondary);',
      'display:flex;align-items:center;gap:6px;border-radius:5px;transition:color .12s ease}',
      '.dsh-h-subdetails>summary::-webkit-details-marker{display:none}',
      '.dsh-h-subdetails>summary::before{content:"";width:0;height:0;border-left:4px solid currentColor;',
      'border-top:3px solid transparent;border-bottom:3px solid transparent;opacity:.5;flex:none;',
      'transition:transform .15s ease}',
      '.dsh-h-subdetails[open]>summary::before{transform:rotate(90deg)}',
      '.dsh-h-subdetails>summary:hover{color:var(--dsh-h-brand)}',
      /* settings */
      '.dsh-h-settings{display:flex;flex-direction:column;gap:0;margin-top:10px}',
      '.dsh-h-row-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}',
      '.dsh-h-row-title{font-size:12.5px;font-weight:600;line-height:1.5}',
      '.dsh-h-row-desc{font-size:11.5px;color:var(--dsh-h-secondary);line-height:1.55;overflow-wrap:anywhere}',
      '.dsh-h-switch-row{display:flex;align-items:flex-start;gap:12px;justify-content:space-between;cursor:pointer;min-width:0}',
      '.dsh-h-check{flex:none;margin:2px 0 0;width:14px;height:14px;accent-color:var(--dsh-h-brand);cursor:pointer}',
      '.dsh-h-check:disabled{cursor:not-allowed;opacity:.5}',
      '.dsh-h-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
      '.dsh-h-field-label{font-size:12px;font-weight:600;line-height:1.5}',
      '.dsh-h-field-hint{font-size:11px;color:var(--dsh-h-tertiary);line-height:1.6;overflow-wrap:anywhere}',
      '.dsh-h-input,.dsh-h-select,.dsh-h-textarea{width:100%;font-size:12px;line-height:1.6;color:var(--dsh-h-primary);',
      'background:var(--dsh-h-panel);border:1px solid var(--dsh-h-border-strong);border-radius:7px;padding:5px 8px;',
      'font-family:inherit;transition:border-color .12s ease,background-color .12s ease}',
      '.dsh-h-textarea{resize:vertical;min-height:62px}',
      '.dsh-h-mono-input{font-family:var(--dsh-h-mono);font-size:11px;line-height:1.55}',
      '.dsh-h-input:hover,.dsh-h-select:hover,.dsh-h-textarea:hover{border-color:var(--dsh-h-brand)}',
      '.dsh-h-input:focus,.dsh-h-select:focus,.dsh-h-textarea:focus{outline:none;border-color:var(--dsh-h-brand);',
      'box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-h-brand) 18%,transparent)}',
      '.dsh-h-input:disabled,.dsh-h-select:disabled,.dsh-h-textarea:disabled{opacity:.55;cursor:not-allowed}',
      '.dsh-h-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-h-actions--tight{padding-top:2px}',
      '.dsh-h-diag{font-size:11.5px;color:var(--dsh-h-warn);line-height:1.6;overflow-wrap:anywhere}',
      '.dsh-h-foot{font-size:11px;color:var(--dsh-h-tertiary);line-height:1.7;overflow-wrap:anywhere}',
      '.dsh-h-foot-path{overflow-wrap:anywhere}',
      '@media (prefers-reduced-motion:reduce){.dsh-habit-root *{transition-duration:.1ms!important;animation-duration:.1ms!important}}',
      /* ---- 2026-12 UI refactor: readable tokens, consistent surfaces, view tabs, charts ---- */
      '.dsh-habit-root{--dsh-h-tertiary:var(--dsw-alias-label-tertiary,#5b6472);--dsh-h-error:var(--dsw-alias-label-error,#b42318);--dsh-h-warn:var(--dsw-alias-state-warn-primary,#8a5a00);',
      '--dsh-h-viz-1:var(--dsw-alias-brand-primary,#1d4ed8);--dsh-h-viz-2:#14b8a6;--dsh-h-viz-3:#8b5cf6;--dsh-h-viz-4:#f59e0b;--dsh-h-viz-5:#ec4899;--dsh-h-viz-other:#94a3b8;',
      'padding:14px 14px 36px;font-size:13px;line-height:1.55}',
      '.dsh-h-faint{color:var(--dsh-h-secondary);font-size:11.5px;line-height:1.55}',
      '.dsh-h-title{font-size:16px;font-weight:700;letter-spacing:0}',
      '.dsh-h-mark{width:32px;height:32px;border-radius:10px}',
      '.dsh-h-btn{min-height:30px;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:500}',
      '.dsh-h-btn[data-variant="quiet"]{padding:4px 8px;min-height:28px}',
      '.dsh-h-icon-btn{width:30px;height:30px;border-radius:8px}',
      '.dsh-h-datebar{border-radius:10px}',
      '.dsh-h-input,.dsh-h-select,.dsh-h-textarea{font-size:12.5px;border-radius:8px;padding:6px 9px}',
      '.dsh-h-input,.dsh-h-select{min-height:32px}',
      '.dsh-h-textarea{min-height:68px}',
      '.dsh-h-section{padding-top:20px;margin-top:20px}',
      '.dsh-h-section-head{min-height:24px}',
      '.dsh-h-empty{border-radius:12px;padding:12px;background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-sunken) 42%,var(--dsh-h-panel))}',
      '.dsh-h-empty--slim{padding:10px 12px}',
      '.dsh-h-empty-title{font-size:12.5px;font-weight:600;color:var(--dsh-h-primary)}',
      '.dsh-h-portrait{gap:12px}',
      '.dsh-h-goal-row{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}',
      '.dsh-h-goal-text{flex:1 1 150px;min-width:0;overflow-wrap:anywhere;font-size:12.5px;line-height:1.55}',
      '.dsh-h-goal-text.is-done{text-decoration:line-through;opacity:.62}',
      '.dsh-h-goal-confirm{font-size:11.5px;color:var(--dsh-h-warn);white-space:nowrap}',
      /* first-run setup (inline card) */
      '.dsh-h-onboard{margin-top:10px;padding:10px;border:1px solid var(--dsh-h-border);border-radius:12px;background:var(--dsh-h-sunken);box-shadow:0 1px 3px rgba(0,0,0,.06)}',
      '.dsh-h-onboard-title{font-size:13px;font-weight:700;color:var(--dsh-h-primary)}',
      '.dsh-h-onboard-options{display:flex;flex-direction:column;gap:6px;margin-top:8px}',
      '.dsh-h-onboard-opt{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:7px 8px;border:1px solid var(--dsh-h-border);border-radius:9px;background:var(--dsh-h-sunken);color:var(--dsh-h-primary);font:inherit;cursor:pointer;white-space:normal;line-height:1.45}',
      '.dsh-h-onboard-opt strong{font-size:12px;font-weight:700}',
      '.dsh-h-onboard-opt span{font-size:11px;color:var(--dsh-h-secondary)}',
      '.dsh-h-onboard-opt:hover{border-color:var(--dsh-h-brand);background:var(--dsh-h-hover)}',
      '.dsh-h-onboard-opt.is-selected{border-color:var(--dsh-h-brand);box-shadow:inset 0 0 0 1px var(--dsh-h-brand)}',
      '.dsh-h-onboard-opt:disabled{opacity:.6;cursor:default}',
      /* view tabs */
      '.dsh-h-tabs{display:flex;flex-wrap:nowrap;gap:3px;margin-top:12px;padding:3px;border-radius:12px;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border)}',
      '.dsh-h-tab{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:2px;min-height:30px;padding:3px 2px;border:0;border-radius:9px;background:transparent;color:var(--dsh-h-secondary);font:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;text-align:center;line-height:1.3;flex:1 1 0;min-width:0;max-width:100%;overflow:hidden;transition:background-color .12s ease,color .12s ease}',
      '.dsh-h-tab:hover{color:var(--dsh-h-primary);background:var(--dsh-h-hover)}',
      '.dsh-h-tab.is-active{background:var(--dsh-h-brand);color:var(--dsh-h-on-brand);box-shadow:0 1px 2px rgba(0,0,0,.12)}',
      '.dsh-h-tab:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px}',
      '.dsh-h-tab-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:12px;height:12px;padding:0 2px;border-radius:999px;font-size:8px;font-weight:700;line-height:1;background:rgba(127,127,127,.2);color:inherit}',
      '.dsh-h-tab.is-active .dsh-h-tab-badge{background:rgba(255,255,255,.25)}',
      '.dsh-h-view{display:flex;flex-direction:column;gap:0;min-width:0;margin-top:2px}',
      '.dsh-h-view>*{flex-shrink:0}',
      '.dsh-h-view>.dsh-h-card{margin-top:14px}',
      '.dsh-h-card{border:1px solid var(--dsh-h-border);border-radius:12px;padding:12px;min-width:0;background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-sunken) 42%,var(--dsh-h-panel))}',
      /* charts: rhythm + week */
      '.dsh-h-viz{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.dsh-h-viz-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}',
      '.dsh-h-viz-title{font-size:12.5px;font-weight:600;line-height:1.45;color:var(--dsh-h-primary)}',
      '.dsh-h-viz-meta{font-size:11.5px;line-height:1.45;color:var(--dsh-h-secondary);overflow-wrap:anywhere;text-align:right}',
      '.dsh-h-viz-body{display:flex;gap:6px;align-items:stretch;min-width:0}',
      '.dsh-h-viz-y{width:30px;flex:none;display:flex;flex-direction:column;justify-content:space-between;padding:1px 0 30px;font-size:10.5px;line-height:1;color:var(--dsh-h-secondary);text-align:right;white-space:nowrap}',
      '.dsh-h-viz-plot{position:relative;flex:1;min-width:0;height:120px}',
      '.dsh-h-week-viz .dsh-h-viz-plot{height:138px}',
      '.dsh-h-viz-grid{position:absolute;left:0;right:0;top:0;height:86px;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none}',
      '.dsh-h-viz-grid>i{display:block;height:0;border-top:1px dashed var(--dsh-h-border)}',
      '.dsh-h-viz-grid>i:last-child{border-top-style:solid;border-top-color:var(--dsh-h-border-strong)}',
      '.dsh-h-rhythm-cols{position:relative;z-index:1;display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:2px;height:120px;min-width:0}',
      '.dsh-h-rhythm-col{appearance:none;-webkit-appearance:none;border:0;background:transparent;padding:0;margin:0;min-width:0;height:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;cursor:pointer;border-radius:4px;position:relative;font:inherit;color:inherit;outline:0}',
      '.dsh-h-rhythm-col.is-night{background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-sunken) 78%,transparent)}',
      '.dsh-h-rhythm-col:hover,.dsh-h-rhythm-col.is-active{background:color-mix(in srgb,var(--dsh-h-brand) 12%,transparent)}',
      '.dsh-h-rhythm-col.is-peak .dsh-h-rhythm-bar-active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}',
      '.dsh-h-rhythm-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:-2px;border-radius:4px}',
      '.dsh-h-rhythm-bars{width:100%;max-width:18px;height:86px;display:flex;flex-direction:column-reverse;justify-content:flex-start;overflow:hidden;border-radius:2px 2px 0 0}',
      '.dsh-h-rhythm-bar-active{display:block;width:100%;background:var(--dsh-h-brand);min-height:0}',
      '.dsh-h-rhythm-bar-idle{display:block;width:100%;background:var(--dsh-h-border);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--dsh-h-secondary) 40%,transparent) 0 2px,transparent 2px 5px);min-height:0}',
      '.dsh-h-rhythm-switch-track{position:relative;display:block;width:100%;height:12px;margin-top:2px}',
      '.dsh-h-rhythm-switch-track>i{position:absolute;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--dsh-h-viz-2);font-style:normal}',
      '.dsh-h-rhythm-x{display:block;height:14px;line-height:14px;font-size:10px;color:var(--dsh-h-secondary);white-space:nowrap;pointer-events:none;overflow:visible}',
      '.dsh-h-week-cols{position:relative;z-index:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;height:138px;min-width:0}',
      '.dsh-h-week-col{appearance:none;border:0;background:transparent;padding:0;margin:0;min-width:0;height:138px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;cursor:pointer;border-radius:6px;position:relative;font:inherit;color:inherit;outline:0}',
      '.dsh-h-week-col:hover,.dsh-h-week-col.is-active{background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-brand) 9%,transparent)}',
      '.dsh-h-week-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:-2px}',
      '.dsh-h-week-bars{width:100%;height:86px;display:flex;align-items:flex-end;justify-content:center}',
      '.dsh-h-week-bar{position:relative;display:block;width:min(22px,72%);background:var(--dsh-h-brand);background:color-mix(in srgb,var(--dsh-h-brand) 30%,transparent);border-radius:3px 3px 0 0;overflow:hidden}',
      '.dsh-h-week-focus{position:absolute;left:0;right:0;bottom:0;display:block;background:var(--dsh-h-brand);border-radius:2px 2px 0 0}',
      '.dsh-h-week-empty{display:block;width:8px;height:2px;border-radius:2px;background:var(--dsh-h-border-strong);margin-bottom:0}',
      '.dsh-h-week-switch-track{position:relative;display:block;width:100%;height:12px;margin-top:6px}',
      '.dsh-h-week-switch-track>i{position:absolute;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--dsh-h-viz-2);font-style:normal}',
      '.dsh-h-week-day{display:block;margin-top:4px;font-size:10.5px;line-height:1.35;color:var(--dsh-h-secondary);text-align:center;white-space:nowrap}',
      '.dsh-h-week-day.is-active{color:var(--dsh-h-brand);font-weight:700}',
      '.dsh-h-viz-readout{min-height:20px;font-size:11.5px;line-height:1.55;color:var(--dsh-h-secondary);overflow-wrap:anywhere;background:var(--dsh-h-sunken);border-radius:8px;padding:5px 8px}',
      '.dsh-h-viz-legend{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:11px;line-height:1.5;color:var(--dsh-h-secondary)}',
      '.dsh-h-leg{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}',
      '.dsh-h-leg-swatch{display:inline-block;width:9px;height:9px;border-radius:2px;flex:none}',
      '.dsh-h-leg-swatch.is-active{background:var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-tint{background:color-mix(in srgb,var(--dsh-h-brand) 30%,transparent);border:1px solid var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-focus{background:var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-idle{background:var(--dsh-h-border);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--dsh-h-secondary) 40%,transparent) 0 2px,transparent 2px 5px)}',
      '.dsh-h-leg-swatch.is-night{background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border)}',
      '.dsh-h-leg-dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--dsh-h-viz-2);flex:none}',
      '.dsh-h-leg-line{display:inline-block;width:10px;height:0;border-top:1px dashed var(--dsh-h-secondary);flex:none}',
      '.dsh-h-viz-foot{font-size:11px;line-height:1.55;color:var(--dsh-h-secondary);overflow-wrap:anywhere}',
      /* rank bars + segmented */
      '.dsh-h-rank-list{display:flex;flex-direction:column;gap:9px;min-width:0;margin-top:2px}',
      '.dsh-h-rank-row{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-h-rank-head{display:flex;align-items:baseline;gap:6px;min-width:0;font-size:12.5px;line-height:1.45}',
      '.dsh-h-rank-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}',
      '.dsh-h-rank-tag{flex:none;font-size:10px;line-height:1.55;padding:0 5px;border-radius:999px;border:1px solid var(--dsh-h-border);color:var(--dsh-h-secondary);background:var(--dsh-h-panel);white-space:nowrap}',
      '.dsh-h-rank-tag[data-tone="warn"]{color:var(--dsh-h-warn);border-color:var(--dsh-h-warn);border-color:color-mix(in srgb,var(--dsh-h-warn) 35%,var(--dsh-h-border))}',
      '.dsh-h-rank-val{flex:none;font-size:11.5px;color:var(--dsh-h-secondary);white-space:nowrap;margin-left:auto}',
      '.dsh-h-rank-track{height:5px;border-radius:999px;background:var(--dsh-h-sunken);overflow:hidden}',
      '.dsh-h-rank-fill{display:block;height:100%;border-radius:999px}',
      '.dsh-h-rank-row.is-muted .dsh-h-rank-name{color:var(--dsh-h-secondary)}',
      '.dsh-h-segmented{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:9px;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border);max-width:100%;flex-wrap:wrap}',
      '.dsh-h-seg-btn{appearance:none;border:0;background:transparent;color:var(--dsh-h-secondary);font:inherit;font-size:11.5px;font-weight:600;min-height:26px;padding:2px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}',
      '.dsh-h-seg-btn:hover{color:var(--dsh-h-primary)}',
      '.dsh-h-seg-btn.is-active{background:var(--dsh-h-brand);color:var(--dsh-h-on-brand)}',
      /* activity lanes + focus bars */
      '.dsh-h-lanes{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-h-lane-row{display:flex;align-items:center;gap:6px;min-width:0;height:22px}',
      '.dsh-h-lane-label{width:62px;flex:none;font-size:11px;line-height:1.3;color:var(--dsh-h-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-lane-track{position:relative;flex:1;min-width:0;height:14px;background:var(--dsh-h-sunken);border-radius:4px;overflow:hidden}',
      '.dsh-h-lane-grid{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 24.6%,var(--dsh-h-border) 25%,transparent 25.4%,transparent 49.6%,var(--dsh-h-border) 50%,transparent 50.4%,transparent 74.6%,var(--dsh-h-border) 75%,transparent 75.4%)}',
      '.dsh-h-lane-seg{position:absolute;top:3px;height:8px;min-width:2px;border:0;border-radius:3px;background:var(--dsh-h-brand);opacity:.86;cursor:pointer;padding:0;margin:0;appearance:none}',
      '.dsh-h-lane-seg:hover,.dsh-h-lane-seg.is-active{opacity:1;box-shadow:0 0 0 1.5px var(--dsh-h-panel),0 0 0 2.5px var(--dsh-h-brand);z-index:2}',
      '.dsh-h-lane-seg:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:1px;z-index:3}',
      '.dsh-h-lane-now{position:absolute;top:0;bottom:0;width:0;border-left:1px dashed var(--dsh-h-secondary);pointer-events:none;z-index:2}',
      '.dsh-h-lane-axis{display:flex;gap:6px;align-items:center;min-width:0;margin-top:1px}',
      '.dsh-h-lane-axis-spacer{width:62px;flex:none}',
      '.dsh-h-lane-axis-track{flex:1;min-width:0;display:flex;justify-content:space-between;font-size:10px;color:var(--dsh-h-secondary);line-height:1.4;padding:0 1px}',
      '.dsh-h-focus-list{display:flex;flex-direction:column;gap:10px}',
      '.dsh-h-focus-row{display:flex;flex-direction:column;gap:4px;min-width:0;border-radius:6px}',
      '.dsh-h-focus-head{display:flex;align-items:baseline;gap:6px;min-width:0;font-size:12px;line-height:1.45}',
      '.dsh-h-focus-period{flex:none;font-size:10.5px;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-focus-track{position:relative;height:7px;border-radius:999px;background:var(--dsh-h-sunken);overflow:visible}',
      '.dsh-h-focus-fill{display:block;height:100%;border-radius:999px;background:var(--dsh-h-brand)}',
      '.dsh-h-focus-median{position:absolute;top:-2px;bottom:-2px;width:0;border-left:1px dashed var(--dsh-h-secondary);opacity:.9;pointer-events:none}',
      '.dsh-h-summary.is-clamped{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
      '.dsh-h-chips{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:6px}',
      '.dsh-h-chip{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-sunken);font-size:10.5px;line-height:1.7;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-settings-group{border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-settings-group-head{appearance:none;display:flex;align-items:center;gap:8px;width:100%;padding:11px 2px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:6px}',
      '.dsh-h-settings-group-head:hover{background:var(--dsh-h-hover)}',
      '.dsh-h-settings-group-title{flex:none;font-size:12.5px;font-weight:700;color:var(--dsh-h-primary)}',
      '.dsh-h-settings-group-summary{flex:1;min-width:0;font-size:11px;color:var(--dsh-h-secondary);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-settings-chevron{flex:none;font-size:11px;color:var(--dsh-h-secondary)}',
      '.dsh-h-settings-group-body{display:flex;flex-direction:column;gap:10px;padding:2px 0 12px}',
      '.dsh-h-base-list{display:flex;flex-direction:column;gap:10px}',
      '.dsh-h-base-metric{display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-base-title{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--dsh-h-primary)}',
      '.dsh-h-base-today{font-weight:500;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-base-bars{display:flex;flex-direction:column;gap:3px}',
      '.dsh-h-base-bar-row{display:flex;align-items:center;gap:6px;min-width:0;font-size:11px;color:var(--dsh-h-secondary);height:18px}',
      '.dsh-h-base-bar-label{width:62px;flex:none;white-space:nowrap}',
      '.dsh-h-base-track{flex:1;min-width:0;height:6px;border-radius:999px;background:var(--dsh-h-sunken);overflow:hidden}',
      '.dsh-h-base-fill{display:block;height:100%;border-radius:999px;background:var(--dsh-h-brand)}',
      '.dsh-h-base-fill.is-yesterday{background:var(--dsh-h-viz-other)}',
      '.dsh-h-base-fill.is-avg{background:var(--dsh-h-brand);background:color-mix(in srgb,var(--dsh-h-brand) 35%,transparent);border:1px solid var(--dsh-h-brand)}',
      '.dsh-h-base-val{flex:none;min-width:66px;text-align:right;white-space:nowrap;color:var(--dsh-h-secondary)}',
      '.dsh-h-base-daily{display:flex;flex-direction:column;gap:4px;margin-top:2px}',
      '.dsh-h-base-daily-cols{display:flex;align-items:flex-end;gap:6px;height:46px;padding:2px 2px 0;border-bottom:1px solid var(--dsh-h-border)}',
      '.dsh-h-base-daily-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px}',
      '.dsh-h-base-daily-track{flex:1;width:100%;max-width:16px;display:flex;align-items:flex-end;background:var(--dsh-h-sunken);border-radius:2px;overflow:hidden}',
      '.dsh-h-base-daily-track>span{display:block;width:100%;background:var(--dsh-h-brand);border-radius:2px 2px 0 0}',
      '.dsh-h-base-daily-day{font-size:9.5px;line-height:1.2;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-exp-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.dsh-h-exp-dots{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-height:16px}',
      '.dsh-h-exp-dot{display:inline-block;width:11px;height:11px;border-radius:50%;flex:none;background:var(--dsh-h-brand);cursor:default;outline:0}',
      '.dsh-h-exp-dot[data-result="skipped"]{background:transparent;border:2px solid var(--dsh-h-viz-other)}',
      '.dsh-h-exp-dot:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px}',
      '.dsh-h-selfchart{display:flex;align-items:flex-end;gap:8px;height:92px;padding:4px 2px 0;border-bottom:1px solid var(--dsh-h-border)}',
      '.dsh-h-self-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;border-radius:4px}',
      '.dsh-h-self-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:1px}',
      '.dsh-h-self-bars{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px;padding:0 2px}',
      '.dsh-h-self-bar{display:block;width:8px;max-width:35%;border-radius:2px 2px 0 0;min-height:0}',
      '.dsh-h-self-bar.is-energy{background:var(--dsh-h-brand)}',
      '.dsh-h-self-bar.is-sat{background:var(--dsh-h-viz-2)}',
      '.dsh-h-self-week{font-size:9.5px;line-height:1.25;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-self-nums{font-size:9.5px;line-height:1.25;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-heat{display:flex;flex-direction:column;gap:2px}',
      '.dsh-h-heat-row{display:flex;align-items:center;gap:4px;min-width:0}',
      '.dsh-h-heat-day{width:24px;flex:none;font-size:10px;line-height:1.4;color:var(--dsh-h-secondary);text-align:center}',
      '.dsh-h-heat-cells{flex:1;min-width:0;display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:2px}',
      '.dsh-h-heat-cell{display:block;width:100%;aspect-ratio:1/1;max-height:13px;border-radius:2px;background:var(--dsh-h-sunken)}',
      '.dsh-h-heat-cell.lvl-1{background:color-mix(in srgb,var(--dsh-h-brand) 20%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-2{background:color-mix(in srgb,var(--dsh-h-brand) 38%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-3{background:color-mix(in srgb,var(--dsh-h-brand) 60%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-4{background:var(--dsh-h-brand)}',
      '.dsh-h-heat-axis{display:flex;align-items:center;gap:4px;padding-left:0;margin-top:1px}',
      '.dsh-h-heat-ticks{flex:1;min-width:0;display:flex;justify-content:space-between;font-size:9.5px;line-height:1.3;color:var(--dsh-h-secondary);padding:0 1px}',
      '.dsh-h-heat-legend{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:10.5px;line-height:1.5;color:var(--dsh-h-secondary)}',
      '.dsh-h-heat-swatch{display:inline-block;width:11px;height:11px;border-radius:2px;flex:none;background:var(--dsh-h-sunken)}',
      '.dsh-h-heat-swatch.lvl-1{background:color-mix(in srgb,var(--dsh-h-brand) 20%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-swatch.lvl-2{background:color-mix(in srgb,var(--dsh-h-brand) 38%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-swatch.lvl-3{background:color-mix(in srgb,var(--dsh-h-brand) 60%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-swatch.lvl-4{background:var(--dsh-h-brand)}',
      '.dsh-h-btn[data-variant="danger"]{background:var(--dsh-h-error);border-color:transparent;color:var(--dsh-h-on-brand);font-weight:600}',
      '.dsh-h-btn[data-variant="danger"]:hover:not(:disabled){background:var(--dsh-h-error);filter:brightness(.94)}',
      '.dsh-h-skeleton{display:flex;flex-direction:column;gap:8px}',
      '.dsh-h-skel-line{height:12px;border-radius:999px;background:var(--dsh-h-sunken);width:55%}',
      '.dsh-h-skel-line.w60{width:60%}',
      '.dsh-h-skel-block{height:54px;border-radius:8px;background:var(--dsh-h-sunken);opacity:.8}',
      '.dsh-h-skel-block.short{height:36px}',
      '.dsh-h-save-feedback{margin-top:8px;padding:6px 9px;border-radius:8px;font-size:11.5px;line-height:1.5;border:1px solid var(--dsh-h-border);background:var(--dsh-h-sunken);overflow-wrap:anywhere}',
      '.dsh-h-save-feedback.is-ok{color:var(--dsh-h-primary);border-color:var(--dsh-h-viz-2)}',
      '.dsh-h-save-feedback.is-error{color:var(--dsh-h-error);border-color:var(--dsh-h-error)}',
    ].join('\n')

    function HabitIcon(props) {
      const size = (props && props.size) || 16
      const shapes = [
        { d: 'M496.392245 711.728712l0.228779 152.503784 46.487802 0.091512V712.334975q-9.688772 0.629141-19.446177 0.64058-13.600885 0-27.270404-1.246843z', fill: '#BC0606' },
        { d: 'M1000.460035 408.585687c8.064444-28.826098 9.151142-57.297589 7.195086-86.72995-2.081885-31.182517-2.287786-62.51374-2.608076-93.799207-0.42324-35.323409 1.075259-70.704012-0.549069-105.958788-1.372671-29.741212-18.576819-53.316842-39.841785-71.664882-29.86704-25.771904-13.246278-35.31197-50.720205-44.325845-14.596072-3.511751-30.393231-2.585198-45.652761-2.688148-14.218587-0.091511-28.437174 1.487061-42.667201 1.7044-29.741212 0.446118-59.551058 0.480435-89.326586 0.720652-2.196274 0-4.381109 0.411801-6.577384 0.514752-41.672014 1.990373-83.332589 5.216151-125.02748 5.593636-42.198204 0.388924-84.430726-2.093324-126.651808-3.168583-14.61895-0.377485-29.306533 0.571946-43.84541-0.629141C407.957895 6.004064 381.842823 2.52663 355.636239 0.055822c-3.534629-0.331729-9.151142 0.823603-10.649642 3.237217-6.863357 11.438928-17.936239 8.727902-27.762277 8.842291-7.801349 0.091511-15.694209-3.214339-23.438363-2.825415-41.488991 2.104763-83.00086 4.140892-124.364023 7.904299a79.523426 79.523426 0 0 0-35.334847 12.354042c-18.462429 12.228214-58.075436 27.087381-75.256706 41.180139-10.592447 8.682146-30.885105 9.71165-25.474492 31.502807a3.340167 3.340167 0 0 1-1.487061 2.802538c-18.302284 8.670707-13.486496 25.691832-13.578007 40.116319-0.114389 17.879044 2.436492 35.769527 2.916927 53.671449 0.331729 12.514187-1.658645 25.097007-1.258282 37.611195 1.143893 35.346287 2.951243 70.658257 4.449743 105.993104a65.522178 65.522178 0 0 1-0.388924 8.201711c-1.590011 18.942864-4.518376 37.885729-4.575571 56.828593-0.057195 35.174703 2.791098 70.372283 2.161957 105.51267-0.789286 43.879727-3.866358 87.713698-5.97112 131.547669-0.85792 17.913361 2.287786 34.122321 14.641827 48.592565 3.340167 3.912113 0.732091 13.383545-0.114389 20.178269-0.388924 3.099949-4.438304 5.856731-4.575571 8.876607-2.287786 49.313218-5.399174 98.626435-5.719464 147.962531-0.10295 17.627388 4.209525 36.352912 11.107199 52.619067 6.371483 15.030751 17.798972 28.448613 28.986243 40.768339 13.349229 14.710461 27.910984 28.711709 43.822532 40.379415 6.794723 4.987372 18.416674 3.431678 27.830911 4.838666 21.482306 3.328728 42.941735 6.783284 64.424041 10.043379 37.119321 5.627952 73.792523-8.727902 111.495229-0.96087 23.426924 4.827228 48.352348 2.528003 72.614313 3.2029 22.51181 0.629141 45.458299-1.555694 67.432479 2.12764s43.364975-9.528627 64.767209 0.663458c1.464183 0.697775 4.04938-1.361232 6.177021-1.567133 12.388359-1.143893 24.776717-2.974121 37.187954-3.122827 38.995305-0.468996 78.104999 1.4985 116.963037-0.892237 38.537748-2.367858 77.006862 11.930802 115.384464-0.560507 2.390736-0.777847 5.410613 0.64058 8.144516 0.652019 16.803785 0.068634 33.619009 0 51.475175 0l-2.02469-12.811599h20.59007c91.271204-0.606263 118.964849-60.958046 119.022043-152.583857V589.789742l3.431678 2.287785 15.751404-17.684582-3.637579-3.180022-7.46962 12.468431c-2.802537-29.821285-6.234216-55.707578-7.412425-81.696822-1.223965-26.904358-0.274534-53.911666-0.274534-80.873219 14.584633 17.38717 16.2204 38.103068 8.933802 55.4788-1.544255 3.660457-2.379297 9.151142-0.697774 12.285408 2.688148 4.987372 7.744154 8.705024 10.214962 11.290222 1.212526-12.228214 2.88261-27.350476 4.106575-42.507056a48.409542 48.409542 0 0 0-1.029503-12.994621c-2.287786-12.125263-9.665894-25.520248-6.714651-36.078379zM806.444382 494.743691c-18.302284 74.822026-65.419228 137.816201-132.691562 177.30338a295.456065 295.456065 0 0 1-96.33865 35.975428v156.335825l85.597497 0.171584a28.597319 28.597319 0 0 1 0 57.194639h-0.057195l-280.802798-0.526191a28.597319 28.597319 0 0 1 0-57.194638h0.057194l80.003861 0.160145-0.240218-157.559791q-5.353418-1.143893-10.706836-2.413614c-76.331965-18.679769-141.179246-65.259083-182.359386-131.124429-41.39748-66.117002-54.129006-143.741566-35.826722-218.575031s65.419228-137.816201 132.691562-177.30338c66.986361-39.395667 145.972157-50.788839 222.407072-32.097631a301.655964 301.655964 0 0 1 127.601239 66.448731 28.597319 28.597319 0 1 1-37.862851 42.861662 244.255424 244.255424 0 0 0-103.362151-53.76296c-127.441094-31.171078-255.705791 43.959799-285.973193 167.48878s48.889977 249.368625 176.331071 280.562581a244.884565 244.884565 0 0 0 58.201264 7.046379c106.210444 0 202.137292-69.903287 227.726174-174.546598a224.386007 224.386007 0 0 0-9.665894-137.026916 28.599607 28.599607 0 0 1 53.145258-21.150577 281.271794 281.271794 0 0 1 12.125264 171.732622z m-180.849448 65.888224l43.467925-68.633566a17.158392 17.158392 0 1 1 28.986243 18.359479l-43.467925 68.633566a17.158392 17.158392 0 1 1-28.986243-18.359479z m-40.974239-5.44493a17.158392 17.158392 0 0 1-28.70027-18.817036l67.489674-102.950349a17.158392 17.158392 0 1 1 28.700269 18.817036zM847.064014 24.672394l-1.509939-8.236028 42.198205-6.348604 1.212526 7.057818z m110.019607 43.536559l-0.331729-0.263095c-3.317289-1.006626-29.169266-2.013251-28.05969-3.008438-4.861544-5.216151 1.006626-10.45518 5.12464-15.625575l-6.6117-5.376296c3.168583-2.287786 7.641204-6.131265 8.007249-5.719464 3.694774 3.649018 1.624328 7.378108-1.38411 11.152954l22.877855 18.634014c0.343168 0.068634 0.480435 0.205901 0.377485 0.2059z m34.762901 299.379617c-10.295035-40.53956-4.872983-82.223013-6.634578-123.391713l5.44493-0.823603c2.287786 14.08132 5.12464 28.094007 6.565944 42.255399 1.670083 16.403422 2.287786 32.932673 2.974122 49.416168 0.42324 10.764031 0.080072 21.55094 0.080072 32.32641z', fill: '#BC0606' },
        { d: 'M957.083621 68.208953c0.10295-0.091511 0-0.183023-0.331729-0.263095zM928.692202 64.960298c-1.143893 1.006626 24.75384 2.013251 28.05969 3.008438l-22.877855-18.634013c-4.175209 5.147517-10.043379 10.409424-5.181835 15.625575zM935.212391 38.193207c-0.354607-0.354607-4.827228 3.431678-8.007249 5.719464l6.6117 5.376296c3.019877-3.717652 5.090323-7.446742 1.395549-11.09576zM757.211237 306.973692a28.597319 28.597319 0 0 0-16.014499 37.142199 224.386007 224.386007 0 0 1 9.688771 137.038354c-25.566004 104.631872-121.527168 174.546598-227.726173 174.53516a244.884565 244.884565 0 0 1-58.201264-7.04638C337.539855 617.471947 258.405353 491.609425 288.627 368.080444s158.486344-198.659858 285.973194-167.48878a244.255424 244.255424 0 0 1 103.362151 53.762961 28.597319 28.597319 0 1 0 37.862851-42.861663 301.655964 301.655964 0 0 0-127.646995-66.505926c-76.423476-18.691208-155.409272-7.298036-222.407072 32.097632-67.249456 39.544373-114.389277 102.538548-132.691562 177.30338s-5.593636 152.560979 35.826722 218.677981c41.18014 65.865346 106.027421 112.44466 182.462336 131.147307q5.341979 1.304038 10.706837 2.413614l0.240217 157.55979-80.00386-0.160144h-0.057195a28.597319 28.597319 0 0 0 0 57.194638l280.722726 0.571947h0.057194a28.597319 28.597319 0 0 0 0-57.194639l-85.608935-0.240218V708.068255a295.456065 295.456065 0 0 0 96.33865-35.975428c67.249456-39.544373 114.389277-102.538548 132.691561-177.30338a281.271794 281.271794 0 0 0-12.090946-171.766939 28.597319 28.597319 0 0 0-37.153637-16.048816zM543.108826 864.358324l-46.487802-0.091511-0.228779-152.503785q13.65808 1.246843 27.281843 1.246843 9.745966 0 19.446177-0.64058z', fill: '#FFFFFF' },
        { d: 'M647.203068 428.535177a17.158392 17.158392 0 0 0-23.758652 4.941617l-67.489674 102.95035a17.158392 17.158392 0 1 0 28.665953 18.759841l67.489673-102.950349a17.158392 17.158392 0 0 0-4.9073-23.701459zM630.902596 584.299056a17.158392 17.158392 0 0 0 23.678581-5.319101l43.467925-68.633566a17.158392 17.158392 0 1 0-28.986243-18.359479l-43.467925 68.633566a17.158392 17.158392 0 0 0 5.307662 23.67858z', fill: '#FFFFFF' },
      ]
      return h('svg', { width: size, height: size, viewBox: '0 0 1024 1024', 'aria-hidden': true, style: { display: 'block', flexShrink: 0 } },
        shapes.map((s, i) => h('path', { key: 'habit-icon-' + i, d: s.d, fill: s.fill })),
      )
    }
    function RefreshIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M20 11a8 8 0 1 0-2.3 6.3', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', fill: 'none' }),
        h('path', { d: 'M20 4v7h-7', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }),
      )
    }

    function ChevronIcon(props) {
      const dir = props && props.dir === 'left' ? 'left' : 'right'
      const path = dir === 'left' ? 'M14.5 6 8.5 12l6 6' : 'M9.5 6l6 6-6 6'
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: path, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    const DEFAULT_REQUEST_TIMEOUT_MS = 20000
    const DEFAULT_LONG_REQUEST_TIMEOUT_MS = 15 * 60 * 1000
    function readTimeoutOverride(name, fallback, min) {
      try {
        if (typeof window !== 'undefined') {
          const v = Number(window[name])
          if (Number.isFinite(v) && v > 0) return Math.max(min, v)
        }
      } catch (e) { /* ignore */ }
      return fallback
    }
    function requestTimeoutMs(long) {
      return long
        ? readTimeoutOverride('__dshHabitLongRequestTimeoutMs', DEFAULT_LONG_REQUEST_TIMEOUT_MS, 60000)
        : readTimeoutOverride('__dshHabitRequestTimeoutMs', DEFAULT_REQUEST_TIMEOUT_MS, 1000)
    }
    function isAbortError(e) {
      return Boolean(e && (e.aborted === true || e.name === 'AbortError' || e.code === 20))
    }
    function abortError() {
      const err = new Error('aborted')
      err.name = 'AbortError'
      err.aborted = true
      return err
    }
    function useMountedRef() {
      const ref = useRef(true)
      useEffect(() => {
        ref.current = true
        return () => { ref.current = false }
      }, [])
      return ref
    }
    // Common backend errors are Chinese-only; localize the frequent ones in the English UI.
    // (Less common validation messages are still passed through verbatim.)
    function localizeServerError(message) {
      const s = String(message ?? '')
      if (I18N.lang !== 'en' || !s) return s
      const exact = {
        '日期格式应为 YYYY-MM-DD': 'Date must be YYYY-MM-DD',
        "window 只能是 'week' 或 'month'": "window must be 'week' or 'month'",
        '这一天的活跃记录不足 1 分钟，暂时没有可分析的数据': 'Less than 1 minute of activity recorded for this day; not enough to analyze yet',
        '这一天的活跃记录不足 1 分钟，无法分析': 'Less than 1 minute of activity recorded for this day; cannot analyze',
        '这一天的分析正在进行中，请稍候': 'Analysis for this day is already running; please wait',
        '画像叙述正在生成中，请稍候': 'Portrait narrative is already generating; please wait',
        '没有可用模型（解析不到当前模型选择）': 'No model available (cannot resolve the current model selection)',
        '宿主 llm 服务不可用，无法生成日报': 'Host llm service is unavailable; cannot generate the report',
        '宿主 llm 服务不可用，无法生成画像叙述': 'Host llm service is unavailable; cannot generate the portrait narrative',
        '宿主未提供画像叙述服务，无法生成': 'Host does not provide a portrait narrative service',
        '所选区间没有可用的每日快照数据，无法生成画像叙述': 'No usable daily snapshot data in this range; cannot generate a portrait narrative',
        '采集已暂停，无法发送测试提醒': 'Collection is paused; cannot send a test reminder',
        '采集临时暂停中，无法发送测试提醒': 'Collection is temporarily paused; cannot send a test reminder',
        '提醒只支持 Windows 桌面端': 'Reminders are only supported on Windows desktop',
        '采集器未运行，无法发送测试提醒': 'Collector is not running; cannot send a test reminder',
        '这一天的活跃记录不足 1 分钟': 'Less than 1 minute of activity recorded for this day',
        '模型未返回有效的画像叙述': 'The model returned no valid portrait narrative',
        '模型未返回画像叙述': 'The model returned no portrait narrative',
        '模型输出过长，已中止收集': 'Model output was too long; collection was aborted',
        '请求体过大': 'Request body too large',
        '请求体不是 JSON 对象': 'Request body must be a JSON object',
        '请求体 JSON 无效': 'Invalid JSON request body',
        '未知的时镜接口': 'Unknown DayLens endpoint',
      }
      if (exact[s]) return exact[s]
      const prefixes = [
        ['模型调用超时（', 'Model call timed out ('], ['模型调用失败：', 'Model call failed: '],
        ['模型输出不是有效的日报 JSON', 'Model output is not valid report JSON'],
        ['分类规则无效：', 'Invalid category rules: '], ['隐私规则无效：', 'Invalid privacy rules: '],
        ['项目规则无效：', 'Invalid project rules: '], ['应用别名无效：', 'Invalid app alias: '],
        ['生成画像叙述失败：', 'Failed to generate portrait narrative: '],
        ['无法启动采集器：', 'Failed to start collector: '], ['无法停止采集器：', 'Failed to stop collector: '],
        ['未知设置项：', 'Unknown setting: '], ['搜索词最多 80 个字符', 'Search query must be at most 80 characters'],
        ["scope 只能是 'today' 或 'all'", "scope must be 'today' or 'all'"],
        ["scope 只能是 'all' | 'reports' | 'snapshots' | 'narratives' | 'calibration' | 'experiments'", 'invalid derived-data scope'],
        ['采集器同步失败：', 'Collector sync failed: '],
      ]
      for (const [from, to] of prefixes) {
        if (s.startsWith(from)) return to + s.slice(from.length).replace(/ 秒）$/, ' s)')
      }
      return s
    }

    async function request(path, options) {
      const opts = Object.assign({ cache: 'no-store' }, options || {})
      const long = opts.long === true
      delete opts.long
      const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : requestTimeoutMs(long)
      delete opts.timeoutMs
      const externalSignal = opts.signal
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      let timedOut = false
      let timer = null
      let onExternalAbort = null
      if (controller) {
        opts.signal = controller.signal
        if (externalSignal) {
          if (externalSignal.aborted) {
            try { controller.abort() } catch (e) { /* ignore */ }
          } else {
            onExternalAbort = () => { try { controller.abort() } catch (e) { /* ignore */ } }
            try { externalSignal.addEventListener('abort', onExternalAbort, { once: true }) } catch (e) { onExternalAbort = null }
          }
        }
        if (timeoutMs > 0) {
          timer = setTimeout(() => {
            timedOut = true
            try { controller.abort() } catch (e) { /* ignore */ }
          }, timeoutMs)
        }
      }
      try {
        if (externalSignal && externalSignal.aborted) throw abortError()
        let response
        try {
          response = await fetch(API + path, opts)
        } catch (e) {
          if (timedOut) throw new Error(tr('请求超时（') + Math.round(timeoutMs / 1000) + tr(' 秒）'))
          if (externalSignal && externalSignal.aborted) throw abortError()
          throw new Error(tr('无法连接插件后端：') + ((e && e.message) || e))
        }
        let body = null
        try {
          body = await response.json()
        } catch (e) {
          if (timedOut) throw new Error(tr('请求超时（') + Math.round(timeoutMs / 1000) + tr(' 秒）'))
          if (externalSignal && externalSignal.aborted) throw abortError()
          body = null
        }
        if (!response.ok || (body && body.ok === false)) {
          throw new Error(localizeServerError((body && body.error) || ('HTTP ' + response.status)))
        }
        return body
      } finally {
        if (timer) clearTimeout(timer)
        if (externalSignal && onExternalAbort) {
          try { externalSignal.removeEventListener('abort', onExternalAbort) } catch (e) { /* ignore */ }
        }
      }
    }
    function getOverview(date) {
      return request('/overview' + (date ? '?date=' + encodeURIComponent(date) : ''))
    }
    function postJson(path, body, options) {
      return request(path, Object.assign({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }, options || {}))
    }
    async function writeClipboardText(text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return
        }
      } catch (e) { /* fall through to legacy copy */ }
      if (typeof document === 'undefined' || !document.body) throw new Error('clipboard unavailable')
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.top = '-1000px'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      let ok = false
      try {
        ta.focus()
        ta.select()
        ok = typeof document.execCommand === 'function' && document.execCommand('copy')
      } finally {
        ta.remove()
      }
      if (!ok) throw new Error('clipboard unavailable')
    }

    function fmtDur(ms) {
      const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000))
      if (totalSec < 60) return totalSec + tr(' 秒')
      const totalMin = Math.round(totalSec / 60)
      const hh = Math.floor(totalMin / 60)
      const mm = totalMin % 60
      if (hh === 0) return mm + tr(' 分钟')
      return mm === 0 ? hh + tr(' 小时') : hh + tr(' 小时 ') + mm + tr(' 分')
    }
    function fmtClock(ms) {
      if (!ms) return ''
      const d = new Date(ms)
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    }
    function fmtDateTime(ms) {
      if (!ms) return ''
      const d = new Date(Number(ms))
      if (Number.isNaN(d.getTime())) return ''
      return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + fmtClock(ms)
    }
    function fmtBytes(bytes) {
      const n = Number(bytes) || 0
      if (n < 1024) return n + ' B'
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
      return (n / 1024 / 1024).toFixed(1) + ' MB'
    }
    /* ---- chart helpers (pure) ---- */
    function vizNum(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }
    function fmtShort(ms) {
      const m = Math.max(0, Math.round(vizNum(ms) / 60000))
      if (m === 0) return '0'
      if (m < 60) return m + tr('分')
      const h = m / 60
      return (h >= 10 || Number.isInteger(h) ? String(Math.round(h)) : h.toFixed(1)) + tr('时')
    }
    function niceTimeMax(ms) {
      const steps = [5, 10, 15, 30, 60, 90, 120, 180, 240, 360, 480, 720, 1440].map((m) => m * 60000)
      const v = vizNum(ms)
      if (v <= 0) return 0
      for (const s of steps) if (s >= v) return s
      return Math.ceil(v / 3600000) * 3600000
    }
    function fmtShare(ms, total) {
      const a = vizNum(ms); const t = vizNum(total)
      if (a <= 0 || t <= 0) return '0%'
      const p = a / t
      return p < 0.005 ? '<1%' : Math.round(p * 100) + '%'
    }
    function hourRange(hour) {
      const hh = Number(hour) || 0
      return String(hh).padStart(2, '0') + ':00–' + (hh >= 23 ? '24:00' : String(hh + 1).padStart(2, '0') + ':00')
    }
    function weekdayChar(dateKey) {
      const p = String(dateKey || '').split('-').map(Number)
      if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) return ''
      const wd = new Date(p[0], p[1] - 1, p[2]).getDay()
      return I18N.lang === 'en' ? (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd] || '') : ('日一二三四五六'[wd] || '')
    }
    function addDayKey(key, delta) {
      const p = String(key).split('-').map(Number)
      const d = new Date(p[0], p[1] - 1, p[2] + delta)
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
    function splitLines(text) {
      return String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    }
    function escapeRegExp(value) {
      return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
    function parseJsonArrayText(text, label) {
      let value
      try { value = JSON.parse(String(text || '[]')) } catch (e) {
        throw new Error(label + tr(' JSON 解析失败：') + ((e && e.message) || e))
      }
      if (!Array.isArray(value)) throw new Error(label + tr(' 必须是 JSON 数组'))
      return value
    }
    function parseAppAliasesText(text) {
      const out = []
      for (const line of splitLines(text)) {
        const idx = line.indexOf('=>')
        if (idx < 0) throw new Error(tr('应用别名格式应为「原进程名 => 显示名」：') + line)
        const from = line.slice(0, idx).trim()
        const to = line.slice(idx + 2).trim()
        if (!from || !to) throw new Error(tr('应用别名两侧都不能为空：') + line)
        out.push({ from, to })
      }
      return out
    }
    function pickDraft(settings) {
      const s = settings || {}
      return {
        enabled: s.enabled !== false,
        autoStart: s.autoStart !== false,
        autoAnalyze: s.autoAnalyze === true,
        aiEnabled: s.aiEnabled !== false,
        onboardingDone: s.onboardingDone === true,
        analysisTime: s.analysisTime || '22:00',
        redactLocalReports: s.redactLocalReports !== false,
        excludeAppsText: (Array.isArray(s.excludeApps) ? s.excludeApps : []).join('\n'),
        excludeTitleKeywordsText: (Array.isArray(s.excludeTitleKeywords) ? s.excludeTitleKeywords : []).join('\n'),
        aiTitleMode: s.aiTitleMode === 'none' ? 'none' : 'redacted',
        aiExcludeUncategorized: s.aiExcludeUncategorized === true,
        categoriesText: JSON.stringify(Array.isArray(s.categories) ? s.categories : [], null, 2),
        privacyRulesText: JSON.stringify(Array.isArray(s.privacyRules) ? s.privacyRules : [], null, 2),
        nightReminderEnabled: s.nightReminderEnabled === true,
        nightReminderTime: s.nightReminderTime || '23:00',
        nightReminderEnd: s.nightReminderEnd || '04:00',
        workBreakReminderEnabled: s.workBreakReminderEnabled === true,
        workBreakMinutes: Number.isFinite(Number(s.workBreakMinutes)) ? Number(s.workBreakMinutes) : 50,
        reminderQuietHoursEnabled: s.reminderQuietHoursEnabled === true,
        reminderQuietStart: s.reminderQuietStart || '00:30',
        reminderQuietEnd: s.reminderQuietEnd || '07:00',
        reminderMuteAppsText: (Array.isArray(s.reminderMuteApps) ? s.reminderMuteApps : []).join('\n'),
        reminderMutedUntil: Number(s.reminderMutedUntil) || 0,
        reportNotifyEnabled: s.reportNotifyEnabled === true,
        pauseUntil: Number(s.pauseUntil) || 0,
        appAliasesText: (Array.isArray(s.appAliases) ? s.appAliases : []).map((a) => (a && a.from ? a.from + ' => ' + a.to : '')).filter(Boolean).join('\n'),
        projectRulesText: JSON.stringify(Array.isArray(s.projectRules) ? s.projectRules : [], null, 2),
        agentToolsEnabled: s.agentToolsEnabled === true,
      }
    }
    function collectorStatus(ov) {
      const c = ov.collector || {}
      const s = ov.settings || {}
      if (s.enabled === false) return { text: tr('已暂停'), tone: 'muted' }
      if (Number(s.pauseUntil) > (Number(ov.now) || Date.now())) return { text: tr('临时暂停'), tone: 'muted' }
      if (!c.supported) return { text: tr('仅支持 Windows'), tone: 'warn' }
      if (c.alive) return { text: tr('采集中'), tone: 'ok' }
      if (c.sync && c.sync.ok === false) return { text: tr('采集器未启动'), tone: 'error' }
      if (c.sync && c.sync.starting) return { text: tr('启动中…'), tone: 'muted' }
      return { text: tr('等待心跳'), tone: 'muted' }
    }
    function collectorDetail(ov) {
      const c = ov.collector || {}
      if (!c.supported) return tr('采集器目前只支持 Windows 桌面端。')
      if (ov.settings.enabled === false) return tr('采集已暂停：采集器已停止，开机自启已移除。')
      const pauseUntil = Number(ov.settings.pauseUntil) || 0
      if (pauseUntil > (Number(ov.now) || Date.now())) {
        return tr('采集已临时暂停至 ') + fmtDateTime(pauseUntil) + tr('；到时自动恢复（不停止采集器）。')
      }
      const bits = []
      if (c.alive) {
        bits.push(tr('采集器运行中'))
        if (Number.isFinite(c.heartbeatAgeMs)) bits.push(tr('心跳 ') + Math.max(0, Math.round(c.heartbeatAgeMs / 1000)) + tr(' 秒前'))
      } else if (c.sync && c.sync.ok === false) {
        bits.push(tr('采集器未运行'))
      } else {
        bits.push(tr('采集器启动中'))
      }
      bits.push(c.autostart ? tr('开机自启已开启') : tr('开机自启已关闭'))
      return bits.join(' · ')
    }

    /* ---------------- presentational helpers ---------------- */

    function Button(props) {
      const variant = props.variant || 'default'
      return h('button', {
        type: 'button',
        className: 'dsh-h-btn',
        'data-variant': variant,
        onClick: props.onClick,
        disabled: Boolean(props.disabled),
        title: props.title || undefined,
        'aria-label': props.ariaLabel || undefined,
        ref: props.buttonRef || undefined,
        style: props.style || undefined,
      }, props.children)
    }

    function Section(props) {
      return h('section', { className: 'dsh-h-section' },
        h('div', { className: 'dsh-h-section-head' },
          h('h3', { className: 'dsh-h-section-title' }, props.title),
          h('div', { className: 'dsh-h-section-right' },
            props.meta ? h('span', { className: 'dsh-h-section-meta' }, props.meta) : null,
            props.right || null,
          ),
        ),
        props.children,
      )
    }

    function SwitchRow(props) {
      return h('label', { className: 'dsh-h-switch-row' },
        h('span', { className: 'dsh-h-row-text' },
          h('span', { className: 'dsh-h-row-title' }, props.title),
          props.desc ? h('span', { className: 'dsh-h-row-desc' }, props.desc) : null,
        ),
        h('input', {
          type: 'checkbox',
          className: 'dsh-h-check',
          checked: Boolean(props.checked),
          disabled: Boolean(props.disabled),
          onChange: (e) => props.onChange(e.target.checked),
        }),
      )
    }

    /* Label + one control, bound with a generated id so screen readers and
     * click targets both work. `extra` holds secondary content (e.g. the
     * "restore defaults" button) that must not live inside the <label>. */
    function Field(props) {
      const id = React.useId()
      return h('div', { className: 'dsh-h-field' },
        h('label', { className: 'dsh-h-field-label', htmlFor: id }, props.label),
        React.cloneElement(props.control, { id: id }),
        props.extra || null,
        props.hint ? h('span', { className: 'dsh-h-field-hint' }, props.hint) : null,
      )
    }

    /* ---------------- header & date bar ---------------- */

    function Header(props) {
      const status = props.status
      return h('header', { className: 'dsh-h-header' },
        h('div', { className: 'dsh-h-brand' },
          h('span', { className: 'dsh-h-mark' }, h(HabitIcon, { size: 26 })),
          h('h2', { className: 'dsh-h-title' }, tr('时镜')),
        ),
        h('div', { className: 'dsh-h-head-actions' },
          h('span', { className: 'dsh-h-pill', 'data-tone': status.tone },
            h('span', { className: 'dsh-h-dot' }),
            status.text,
          ),
          h('button', {
            type: 'button',
            className: 'dsh-h-icon-btn',
            title: tr('刷新'),
            'aria-label': tr('刷新数据'),
            onClick: props.onRefresh,
          }, h(RefreshIcon)),
        ),
      )
    }

    function DateBar(props) {
      const date = props.date || ''
      const today = props.today || date
      const canGoNext = Boolean(date) && date < today
      const canGoPrev = Boolean(date) && (!props.minDate || date > props.minDate)
      return h('div', { className: 'dsh-h-date-row' },
        h('div', { className: 'dsh-h-datebar', role: 'group', 'aria-label': tr('日期切换') },
          h('button', {
            type: 'button', title: canGoPrev ? tr('前一天') : tr('已是最早日期'), 'aria-label': tr('前一天'),
            disabled: !canGoPrev, onClick: props.onPrev,
          }, h(ChevronIcon, { dir: 'left' })),
          h('select', {
            className: 'dsh-h-date-select',
            value: date,
            'aria-label': tr('选择日期'),
            onChange: (e) => props.onPick(e.target.value),
          }, props.dates.map((d) => h('option', { key: d, value: d }, d === today ? tr('今天 · ') + d.slice(5) : d))),
          h('button', {
            type: 'button', title: canGoNext ? tr('后一天') : tr('已是今天'), 'aria-label': tr('后一天'), disabled: !canGoNext, onClick: props.onNext,
          }, h(ChevronIcon, { dir: 'right' })),
        ),
        date !== today
          ? h('button', { type: 'button', className: 'dsh-h-btn', 'data-variant': 'quiet', onClick: props.onToday }, tr('回到今天'))
          : null,
        props.pending ? h('span', { className: 'dsh-h-faint' }, tr('读取中…')) : null,
      )
    }

    /* ---------------- statistics ---------------- */

    function StatGrid(props) {
      const agg = props.agg || {}
      const focus = agg.focusBlocks && agg.focusBlocks[0]
      const tiles = [
        { label: tr('活跃时长'), value: fmtDur(agg.activeMs), sub: null },
        { label: tr('应用切换'), value: (agg.switches || 0) + tr(' 次'), sub: agg.averageBlockMs ? tr('平均连续 ') + fmtDur(agg.averageBlockMs) : null },
        { label: tr('空闲 / 离开'), value: fmtDur(agg.idleMs), sub: null },
        { label: tr('最长专注'), value: focus ? fmtDur(focus.activeMs) : '—', sub: focus ? focus.app + ' ' + focus.period : null },
      ]
      return h('div', { className: 'dsh-h-stats' },
        tiles.map((t, i) => h('div', { className: 'dsh-h-stat', key: 'stat-' + i },
          h('div', { className: 'dsh-h-stat-label' }, t.label),
          h('div', { className: 'dsh-h-stat-value' }, t.value),
          t.sub ? h('div', { className: 'dsh-h-stat-sub', title: t.sub }, t.sub) : null,
        )),
      )
    }

    /* ---------------- bar lists ---------------- */

    function RhythmChart(props) {
      const mode = props.mode === 'window' ? 'window' : 'day'
      const raw = Array.from({ length: 24 }, (_, i) => {
        const src = Array.isArray(props.hours) ? props.hours[i] : null
        if (mode === 'window') {
          const ms = typeof src === 'number' ? src : (src && typeof src === 'object' ? src.activeMs : 0)
          return { activeMs: vizNum(ms), idleMs: 0, switches: 0 }
        }
        return { activeMs: vizNum(src && src.activeMs), idleMs: vizNum(src && src.idleMs), switches: vizNum(src && src.switches) }
      })
      const hasAny = raw.some((h) => h.activeMs > 0 || h.idleMs > 0)
      const yMax = niceTimeMax(Math.max(0, ...raw.map((h) => (mode === 'day' ? h.activeMs + h.idleMs : h.activeMs))))
      const totalActive = raw.reduce((s, h) => s + h.activeMs, 0)
      const totalIdle = raw.reduce((s, h) => s + h.idleMs, 0)
      const totalRecorded = totalActive + totalIdle
      const maxSw = Math.max(0, ...raw.map((h) => h.switches))
      let peak = -1
      raw.forEach((h, i) => { if (h.activeMs > 0 && (peak < 0 || h.activeMs > raw[peak].activeMs)) peak = i })
      let nightMs = 0
      raw.forEach((h, i) => { if (i >= 22 || i < 6) nightMs += h.activeMs })
      const [active, setActive] = React.useState(null)
      const [pinned, setPinned] = React.useState(false)
      const [live, setLive] = React.useState('')
      if (!hasAny) {
        return h('div', { className: 'dsh-h-empty' },
          h('div', { className: 'dsh-h-empty-title' }, mode === 'window' ? tr('这个区间还没有小时明细') : tr('这一天还没有节律记录')),
          h('div', { className: 'dsh-h-faint' }, mode === 'window' ? tr('近 7 天/近 4 周的小时节律需要每日快照中的小时明细。') : tr('开启采集后，每个小时的使用时长会出现在这里。')),
        )
      }
      function describe(i) {
        if (i === null || i === undefined || !raw[i]) return ''
        const h = raw[i]
        if (mode === 'window') {
          const days = vizNum(props.hourlyDays) || 1
          return hourRange(i) + tr(' · 累计活跃 ') + fmtDur(h.activeMs) + tr(' · 日均 ') + fmtDur(h.activeMs / Math.max(1, days)) + tr(' · 来自 ') + (vizNum(props.hourlyDays) || 0) + tr(' 天小时明细')
        }
        return hourRange(i) + tr(' · 活跃 ') + fmtDur(h.activeMs) + tr(' · 空闲 ') + fmtDur(h.idleMs) + tr(' · 切换 ') + Math.round(h.switches) + tr(' 次')
      }
      const peakText = peak >= 0 ? tr('峰值 ') + hourRange(peak) + ' · ' + fmtDur(raw[peak].activeMs) : tr('无活跃记录')
      const summary = mode === 'window'
        ? tr('累计活跃 ') + fmtDur(totalActive) + (vizNum(props.hourlyDays) ? tr(' · 小时明细来自 ') + vizNum(props.hourlyDays) + '/' + (vizNum(props.daysWithData) || vizNum(props.hourlyDays)) + tr(' 天') : '') + ' · ' + peakText
        : tr('活跃 ') + fmtDur(totalActive) + tr(' · 空闲 ') + fmtDur(totalIdle) + (totalRecorded > 0 ? tr(' · 活跃占记录 ') + Math.round(totalActive / totalRecorded * 100) + '%' : '') + ' · ' + peakText
      const readout = active !== null && raw[active] ? describe(active) : summary
      return h('div', { className: 'dsh-h-viz', 'data-mode': mode },
        h('div', { className: 'dsh-h-viz-head' },
          h('div', { className: 'dsh-h-viz-title' }, props.title || (mode === 'window' ? tr('窗口节律 · 24 小时') : tr('今日节律 · 24 小时'))),
          h('div', { className: 'dsh-h-viz-meta' }, props.meta || peakText),
        ),
        h('div', { className: 'dsh-h-viz-body' },
          h('div', { className: 'dsh-h-viz-y', 'aria-hidden': 'true' },
            h('span', null, fmtShort(yMax)), h('span', null, fmtShort(yMax / 2)), h('span', null, '0'),
          ),
          h('div', { className: 'dsh-h-viz-plot' },
            h('div', { className: 'dsh-h-viz-grid', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
            h('div', { className: 'dsh-h-rhythm-cols' + (mode === 'window' ? ' is-window' : ''), role: 'group', 'aria-label': props.ariaLabel || tr('24 小时节律图') }, raw.map((hd, hour) => {
              const isNight = hour >= 22 || hour < 6
              const isNow = mode === 'day' && props.nowHour === hour
              const activeH = yMax > 0 ? Math.min(100, (hd.activeMs / yMax) * 100) : 0
              const idleH = yMax > 0 ? Math.min(100, (hd.idleMs / yMax) * 100) : 0
              const desc = describe(hour)
              return h('button', {
                type: 'button', key: 'rh-' + hour,
                className: 'dsh-h-rhythm-col' + (isNight ? ' is-night' : '') + (active === hour ? ' is-active' : '') + (peak === hour ? ' is-peak' : '') + (isNow ? ' is-now' : ''),
                'aria-label': desc, title: desc,
                onMouseEnter: () => { if (!pinned) setActive(hour) },
                onMouseLeave: () => { if (!pinned) setActive(null) },
                onFocus: () => { setActive(hour); setLive(desc) },
                onBlur: () => { setPinned(false); setActive(null) },
                onClick: () => { setPinned(true); setActive(hour); setLive(desc) },
              },
                h('span', { className: 'dsh-h-rhythm-bars', 'aria-hidden': 'true' },
                  mode === 'day' ? h('span', { className: 'dsh-h-rhythm-bar-idle', style: { height: idleH + '%' } }) : null,
                  h('span', { className: 'dsh-h-rhythm-bar-active', style: { height: activeH + '%' } }),
                ),
                mode === 'day' && maxSw > 0 ? h('span', { className: 'dsh-h-rhythm-switch-track', 'aria-hidden': 'true' },
                  h('i', { style: { bottom: Math.round((hd.switches / maxSw) * 10) + 'px', opacity: hd.switches > 0 ? 1 : 0 } }),
                ) : null,
                h('span', { className: 'dsh-h-rhythm-x', 'aria-hidden': 'true' }, hour % 6 === 0 ? String(hour).padStart(2, '0') : ''),
              )
            })),
          ),
        ),
        h('div', { className: 'dsh-h-viz-readout' }, readout),
        h('span', { className: 'dsh-h-sr-only', 'aria-live': 'polite' }, live),
        h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
          mode === 'day' ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), tr('活跃')) : h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), tr('累计活跃')),
          mode === 'day' ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-idle' }), tr('空闲')) : null,
          mode === 'day' && maxSw > 0 ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-dot' }), tr('切换')) : null,
          h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-night' }), tr('夜间 22–06')),
        ),
        mode === 'window' ? h('div', { className: 'dsh-h-viz-foot' }, tr('夜间（22:00–06:00）活跃 ') + fmtDur(nightMs) + tr('，占小时明细活跃的 ') + (totalActive > 0 ? Math.round(nightMs / totalActive * 100) : 0) + '%' + (vizNum(props.lateNightDays) ? tr(' · 深夜活跃日（≥30 分钟）') + vizNum(props.lateNightDays) + tr(' 天') : '')) : null,
        props.footnote ? h('div', { className: 'dsh-h-viz-foot' }, props.footnote) : null,
      )
    }

    function RankBars(props) {
      const kind = props.kind || 'app'
      const items = Array.isArray(props.items) ? props.items : []
      const total = vizNum(props.totalMs) || items.reduce((s, it) => s + vizNum(it && it.activeMs), 0)
      if (items.length === 0 || total <= 0) {
        return h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, props.emptyText || tr('暂无明细'))
      }
      const topN = 7
      const rows = items.slice(0, topN).map((it) => {
        const rawName = kind === 'app' ? String((it && it.app) || tr('（未知应用）')) : String((it && it.name) || tr('（未命名）'))
      const name = kind === 'app' ? rawName : trData(rawName)
        const tags = []
        if (kind === 'category') {
          if (it.private) tags.push({ text: tr('私有 · 不进 AI'), tone: 'warn' })
          if (it.uncategorized) tags.push({ text: tr('未分类'), tone: 'muted' })
        }
        if (kind === 'project' && it.unassigned) tags.push({ text: tr('未归属'), tone: 'muted' })
        if (kind === 'app' && vizNum(it.titleCount) > 0) tags.push({ text: String(Math.round(vizNum(it.titleCount))) + tr(' 个标题'), tone: 'muted' })
        return { name, activeMs: vizNum(it.activeMs), tags, muted: false, unassigned: kind === 'project' && it.unassigned === true }
      })
      const rest = items.slice(topN)
      if (rest.length > 0) {
        rows.push({ name: tr('其他（') + rest.length + tr(' 项）'), activeMs: rest.reduce((s, it) => s + vizNum(it && it.activeMs), 0), tags: [], muted: true })
      }
      return h('div', { className: 'dsh-h-rank-list', role: 'list', 'aria-label': props.ariaLabel || tr('排行明细') }, rows.map((row, idx) => {
        const pct = total > 0 ? Math.min(100, row.activeMs / total * 100) : 0
        const color = row.muted || row.unassigned ? 'var(--dsh-h-viz-other)'
          : kind === 'category' ? 'var(--dsh-h-viz-' + ((idx % 5) + 1) + ')'
            : kind === 'project' ? 'var(--dsh-h-viz-2)' : 'var(--dsh-h-viz-1)'
        const value = fmtDur(row.activeMs) + ' · ' + fmtShare(row.activeMs, total)
        const tip = row.name + ' · ' + value + (row.tags.length ? ' · ' + row.tags.map((t) => t.text).join(' / ') : '')
        return h('div', { key: 'rank-' + idx, className: 'dsh-h-rank-row' + (row.muted ? ' is-muted' : ''), role: 'listitem', title: tip },
          h('div', { className: 'dsh-h-rank-head' },
            h('span', { className: 'dsh-h-rank-name', title: row.name }, row.name),
            row.tags.map((t, ti) => h('span', { key: 'tag-' + ti, className: 'dsh-h-rank-tag', 'data-tone': t.tone }, t.text)),
            h('span', { className: 'dsh-h-rank-val' }, value),
          ),
          h('div', { className: 'dsh-h-rank-track', 'aria-hidden': 'true' },
            row.activeMs > 0 ? h('span', { className: 'dsh-h-rank-fill', style: { width: pct + '%', minWidth: '2px', background: color } }) : null,
          ),
        )
      }))
    }

    function DistributionCard(props) {
      const agg = props.agg || {}
      const [tab, setTab] = useState('app')
      const cfg = {
        app: { label: tr('应用'), items: agg.apps || [], empty: tr('这一天还没有应用记录。'), foot: tr('前 7 项 + 其他；按活跃总时长占比；空档不估算。') },
        category: { label: tr('分类'), items: agg.categories || [], empty: tr('还没有分类统计。'), foot: tr('按本机分类规则匹配；private 分类不进 AI；未分类可在下方设置「分类规则工作台」补充。') },
        project: { label: tr('项目'), items: agg.projects || [], empty: tr('还没有项目记录。'), foot: tr('按设置「项目规则」匹配；未归属的时间可到下方设置「规则 → 项目规则」里补充映射。') },
      }[tab] || { label: tr('应用'), items: agg.apps || [], empty: tr('暂无明细'), foot: '' }
      return h(Section, { title: tr('时间分布'), meta: tr('应用 / 分类 / 项目') },
        h('div', { className: 'dsh-h-segmented', role: 'group', 'aria-label': tr('时间分布维度') },
          ['app', 'category', 'project'].map((key) => h('button', {
            key: 'dist-' + key, type: 'button', 'aria-pressed': tab === key ? 'true' : 'false',
            className: 'dsh-h-seg-btn' + (tab === key ? ' is-active' : ''), onClick: () => setTab(key),
          }, cfgFor(key)))),
        h(MemoRankBars, { kind: tab, items: cfg.items, totalMs: agg.activeMs, emptyText: cfg.empty, lang: I18N.lang }),
        h('div', { className: 'dsh-h-viz-foot' }, cfg.foot),
      )
      function cfgFor(key) {
        return key === 'app' ? tr('应用') : key === 'category' ? tr('分类') : tr('项目')
      }
    }

    function ActivityLanesChart(props) {
      const agg = props.agg || {}
      const timeline = Array.isArray(agg.timeline) ? agg.timeline : []
      const [activeSeg, setActiveSeg] = React.useState(null)
      const [pinned, setPinned] = React.useState(false)
      const [live, setLive] = React.useState('')
      if (timeline.length === 0) {
        return h(Section, { title: tr('活动时间带'), meta: tr('仅本机') }, h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, tr('这一天还没有主要活动片段。')))
      }
      const date = String(props.date || '')
      const parts = date.split('-').map(Number)
      const dayStart = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).getTime()
      const dayMs = 24 * 3600000
      const allApps = Array.isArray(agg.apps) ? agg.apps.map((a) => a.app) : []
      const appIndex = new Map()
      timeline.forEach((s, i) => {
        if (!s || !s.app) return
        const list = appIndex.get(s.app)
        if (list) list.push(i)
        else appIndex.set(s.app, [i])
      })
      const apps = allApps.slice(0, 5).filter((app) => appIndex.has(app))
      for (const s of timeline) { if (apps.length >= 5) break; if (s && s.app && !apps.includes(s.app)) apps.push(s.app) }
      const now = Number(props.now) || 0
      const nowPct = props.date === props.today && now >= dayStart && now <= dayStart + dayMs ? ((now - dayStart) / dayMs) * 100 : null
      const rows = apps.map((app) => ({ app, indices: appIndex.get(app) || [] }))
      const active = activeSeg !== null ? timeline[activeSeg] : null
      const span = (agg.firstActiveAt && agg.lastActiveAt) ? fmtClock(agg.firstActiveAt) + '–' + fmtClock(agg.lastActiveAt) : ''
      const readout = active
        ? fmtClock(active.start) + '–' + fmtClock(active.end) + ' · ' + active.app + (active.title ? ' · ' + active.title : '') + ' · ' + fmtDur(active.activeMs) + (active.project && active.project !== '未归属项目' ? ' · ' + active.project : '')
        : tr('显示活跃前 ') + apps.length + tr(' 的应用 · 共 ') + timeline.length + tr(' 段') + (vizNum(agg.segmentCount) > timeline.length ? tr('（按开始时间显示前 ') + timeline.length + tr(' 段 / 共 ') + agg.segmentCount + tr(' 段）') : '')
      return h(Section, { title: tr('活动时间带'), meta: (span ? tr('活跃范围 ') + span : tr('仅本机')) },
        h('div', { className: 'dsh-h-lanes', role: 'group', 'aria-label': tr('活动时间带图') },
          rows.map((row) => h('div', { key: 'lane-' + row.app, className: 'dsh-h-lane-row' },
            h('div', { className: 'dsh-h-lane-label', title: row.app }, row.app),
            h('div', { className: 'dsh-h-lane-track' },
              h('span', { className: 'dsh-h-lane-grid', 'aria-hidden': 'true' }),
              nowPct !== null ? h('span', { className: 'dsh-h-lane-now', style: { left: nowPct + '%' }, title: tr('现在 ') + fmtClock(now), 'aria-hidden': 'true' }) : null,
              row.indices.map((gi) => {
                const s = timeline[gi]
                const left = Math.max(0, Math.min(100, ((s.start - dayStart) / dayMs) * 100))
                const right = Math.max(left, Math.min(100, ((Math.min(s.end, dayStart + dayMs) - dayStart) / dayMs) * 100))
                const width = Math.max(0.25, right - left)
                const desc = fmtClock(s.start) + '–' + fmtClock(s.end) + ' · ' + s.app + (s.title ? ' · ' + s.title : '') + ' · ' + fmtDur(s.activeMs) + (s.project && s.project !== '未归属项目' ? tr(' · 项目：') + trData(s.project) : '')
                return h('button', {
                  type: 'button', key: 'lane-seg-' + gi, className: 'dsh-h-lane-seg' + (activeSeg === gi ? ' is-active' : ''),
                  style: { left: left + '%', width: width + '%' }, title: desc, 'aria-label': desc,
                  onMouseEnter: () => { if (!pinned) setActiveSeg(gi) }, onMouseLeave: () => { if (!pinned) setActiveSeg(null) },
                  onFocus: () => { setActiveSeg(gi); setLive(desc) }, onBlur: () => { setPinned(false); setActiveSeg(null) },
                  onClick: () => { setPinned(true); setActiveSeg(gi); setLive(desc) },
                })
              }),
            ),
          )),
          h('div', { className: 'dsh-h-lane-axis', 'aria-hidden': 'true' },
            h('span', { className: 'dsh-h-lane-axis-spacer' }),
            h('div', { className: 'dsh-h-lane-axis-track' }, ['00', '06', '12', '18', '24'].map((t) => h('span', { key: 'lane-tick-' + t }, t))),
          ),
        ),
        h('div', { className: 'dsh-h-viz-readout' }, readout),
        h('span', { className: 'dsh-h-sr-only', 'aria-live': 'polite' }, live),
        h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
          h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), tr('活动片段（按应用分泳道）')),
          nowPct !== null ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-line' }), tr('现在')) : null,
        ),
        h('div', { className: 'dsh-h-viz-foot' }, tr('每段 = 同一应用同一窗口标题的连续活跃；空白 = 无记录或空闲，不做估算；标题只在本机显示。')),
        Array.isArray(agg.topSegments) && agg.topSegments.length ? h('details', { className: 'dsh-h-subdetails' },
          h('summary', null, tr('查看前 ') + Math.min(12, agg.topSegments.length) + tr(' 段文字明细')),
          h(TimelineRows, { segments: agg.topSegments }),
        ) : null,
      )
    }

    function FocusBars(props) {
      const agg = props.agg || {}
      const blocks = Array.isArray(agg.focusBlocks) ? agg.focusBlocks : []
      if (blocks.length === 0) return h(Section, { title: tr('专注块 Top 5'), meta: tr('本机') }, h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, tr('这一天还没有连续的专注块。')))
      const yMax = niceTimeMax(Math.max(0, ...blocks.map((b) => vizNum(b.activeMs))))
      const median = vizNum(agg.medianBlockMs)
      const medianPct = yMax > 0 ? Math.min(100, (median / yMax) * 100) : 0
      return h(Section, { title: tr('专注块 Top 5'), meta: tr('共 ') + Math.round(vizNum(agg.blockCount)) + tr(' 块') },
        h('div', { className: 'dsh-h-focus-list', role: 'list', 'aria-label': tr('最长专注块排行') }, blocks.map((b, idx) => {
          const pct = yMax > 0 ? Math.min(100, vizNum(b.activeMs) / yMax * 100) : 0
          const desc = (b.period || '') + ' · ' + (b.app || '') + ' · ' + fmtDur(b.activeMs) + (vizNum(agg.activeMs) > 0 ? tr(' · 占当日活跃 ') + Math.round(vizNum(b.activeMs) / vizNum(agg.activeMs) * 100) + '%' : '')
          return h('div', { key: 'focus-' + idx, className: 'dsh-h-focus-row', role: 'listitem', tabIndex: 0, title: desc, 'aria-label': desc },
            h('div', { className: 'dsh-h-focus-head' },
              h('span', { className: 'dsh-h-rank-name', title: b.app || '' }, b.app || tr('（未知应用）')),
              h('span', { className: 'dsh-h-focus-period' }, b.period || ''),
              h('span', { className: 'dsh-h-rank-val' }, fmtDur(b.activeMs)),
            ),
            h('div', { className: 'dsh-h-focus-track', 'aria-hidden': 'true' },
              h('span', { className: 'dsh-h-focus-fill', style: { width: pct + '%' } }),
              median > 0 ? h('span', { className: 'dsh-h-focus-median', style: { left: medianPct + '%' } }) : null,
            ),
          )
        })),
        h('div', { className: 'dsh-h-viz-foot' }, tr('专注块 = 同一应用连续活跃（相邻采样间隔 ≤1.5×采样周期；标题变化不打断）· 平均 ') + fmtDur(agg.averageBlockMs || 0) + tr(' · 中位 ') + fmtDur(agg.medianBlockMs || 0) + (median > 0 ? tr('（虚线）') : '')),
      )
    }

    function TimelineRows(props) {
      const segs = (props.segments || []).slice().sort((a, b) => a.start - b.start)
      if (segs.length === 0) return h('div', { className: 'dsh-h-faint' }, tr('这一天还没有主要活动片段。'))
      return h('div', { className: 'dsh-h-segs' }, segs.map((s, i) => h('div', { key: 'seg-' + s.start + '-' + i, className: 'dsh-h-seg' },
        h('div', { className: 'dsh-h-seg-time' }, s.period),
        h('div', { className: 'dsh-h-seg-body' },
          h('div', { className: 'dsh-h-seg-head' },
            h('span', { className: 'dsh-h-seg-app', title: s.app }, s.app),
            h('span', { className: 'dsh-h-seg-dur' }, fmtDur(s.activeMs)),
          ),
          s.title ? h('div', { className: 'dsh-h-seg-title', title: s.title }, s.title) : null,
        ),
      )))
    }

    /* ---------------- local weekly trend (no AI) ---------------- */

    function WeeklyTrend(props) {
      const weekly = props.weekly
      const days = weekly && Array.isArray(weekly.days) ? weekly.days : []
      const [active, setActive] = React.useState(null)
      const [live, setLive] = React.useState('')
      if (!weekly || days.length === 0) {
        return h(Section, { title: tr('近 7 天趋势'), meta: tr('本机 · 不含 AI') }, h('div', { className: 'dsh-h-faint' }, tr('最近 7 天还没有可用数据。')))
      }
      const cur = weekly.current || {}
      const deltas = weekly.delta || {}
      const hasAny = Number(cur.daysWithData) > 0
      const yMax = niceTimeMax(Math.max(0, ...days.map((d) => vizNum(d.activeMs))))
      const maxSw = Math.max(0, ...days.map((d) => vizNum(d.switches)))
      const pct = deltas.activePct
      const deltaText = pct == null ? null : (pct === 0 ? tr('持平') : (pct > 0 ? '▲ +' : '▼ −') + Math.abs(pct) + '%')
      const selectable = typeof props.onSelectDate === 'function'
      const describe = (d) => {
        const label = String(d.date || '').slice(5)
        const wd = weekdayChar(d.date)
        if (!d.hasData) return label + (wd ? tr(' 周') + wd : '') + tr(' · 无记录')
        return label + (wd ? tr(' 周') + wd : '') + tr(' · 活跃 ') + fmtDur(d.activeMs) + tr(' · 切换 ') + Math.round(vizNum(d.switches)) + tr(' 次 · 最长专注 ') + fmtDur(d.longestFocusMs || 0)
      }
      const summary = tr('近 7 天 ') + fmtDur(cur.totalActiveMs || 0) + tr(' · 日均 ') + fmtDur(cur.averageActiveMs || 0) + tr('（按 ') + Math.round(vizNum(cur.daysWithData)) + tr(' 天有记录）') + (deltaText ? tr(' · 较前 7 天 ') + deltaText : tr(' · 前 7 天无记录，暂不可比'))
      const readout = active !== null && days[active] ? describe(days[active]) + (selectable && days[active].hasData ? tr(' · 点击或回车切换到这一天') : '') : summary
      return h(Section, { title: tr('近 7 天趋势'), meta: tr('本机 · 不含 AI') },
        !hasAny
          ? h('div', { className: 'dsh-h-faint' }, tr('最近 7 天还没有可用数据。'))
          : h(React.Fragment, null,
              h('div', { className: 'dsh-h-viz dsh-h-week-viz' },
                h('div', { className: 'dsh-h-viz-body' },
                  h('div', { className: 'dsh-h-viz-y', 'aria-hidden': 'true' },
                    h('span', null, fmtShort(yMax)), h('span', null, fmtShort(yMax / 2)), h('span', null, '0'),
                  ),
                  h('div', { className: 'dsh-h-viz-plot' },
                    h('div', { className: 'dsh-h-viz-grid', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
                    h('div', { className: 'dsh-h-week-cols', role: 'group', 'aria-label': tr('近 7 天活跃、最长专注与切换趋势图') }, days.map((d, i) => {
                      const activeH = yMax > 0 ? Math.min(100, vizNum(d.activeMs) / yMax * 100) : 0
                      const focusH = yMax > 0 ? Math.min(100, vizNum(d.longestFocusMs) / yMax * 100) : 0
                      const desc = describe(d) + (selectable && d.hasData ? tr(' · 点击或回车切换到这一天') : '')
                      return h('button', {
                        type: 'button', key: 'wk-' + d.date,
                        className: 'dsh-h-week-col' + (d.date === props.selectedDate ? ' is-active' : '') + (d.hasData ? '' : ' is-empty') + (active === i ? ' is-hover' : ''),
                        'aria-label': desc, 'aria-pressed': d.date === props.selectedDate ? 'true' : 'false', title: desc,
                        onMouseEnter: () => setActive(i), onMouseLeave: () => setActive(null), onFocus: () => { setActive(i); setLive(desc) }, onBlur: () => setActive(null),
                        onClick: () => { setLive(desc); if (selectable && d.hasData) props.onSelectDate(d.date) },
                      },
                        h('span', { className: 'dsh-h-week-bars', 'aria-hidden': 'true' },
                          d.hasData
                            ? h('span', { className: 'dsh-h-week-bar', style: { height: activeH + '%' } },
                                h('span', { className: 'dsh-h-week-focus', style: { height: activeH > 0 ? Math.min(100, focusH / activeH * 100) + '%' : '0%' } }),
                              )
                            : h('span', { className: 'dsh-h-week-empty' }),
                        ),
                        maxSw > 0 ? h('span', { className: 'dsh-h-week-switch-track', 'aria-hidden': 'true' },
                          h('i', { style: { bottom: Math.round(vizNum(d.switches) / maxSw * 10) + 'px', opacity: d.hasData && vizNum(d.switches) > 0 ? 1 : 0 } }),
                        ) : null,
                        h('span', { className: 'dsh-h-week-day' + (d.date === props.selectedDate ? ' is-active' : ''), 'aria-hidden': 'true' },
                          weekdayChar(d.date) ? tr('周') + weekdayChar(d.date) : '', h('br'), String(d.date || '').slice(5),
                        ),
                      )
                    })),
                  ),
                ),
                h('div', { className: 'dsh-h-viz-readout' }, readout),
                h('span', { className: 'dsh-h-sr-only', 'aria-live': 'polite' }, live),
                h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
                  h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-tint' }), tr('活跃总时长')),
                  h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-focus' }), tr('最长专注块')),
                  maxSw > 0 ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-dot' }), tr('切换')) : null,
                ),
              ),
              h('div', { className: 'dsh-h-trend-summary' },
                h('span', { className: 'dsh-h-trend-total' }, tr('近 7 天 ') + fmtDur(cur.totalActiveMs || 0)),
                h('span', { style: { color: 'var(--dsh-h-secondary)' } }, tr('日均 ') + fmtDur(cur.averageActiveMs || 0)),
                deltaText ? h('span', { style: { color: 'var(--dsh-h-secondary)' } }, tr('较前 7 天 ') + deltaText) : h('span', { style: { color: 'var(--dsh-h-secondary)' } }, tr('前 7 天无记录，暂不可比')),
              ),
              weekly.busiestDay ? h('div', { className: 'dsh-h-viz-foot' }, tr('最活跃：') + String(weekly.busiestDay.date).slice(5) + ' · ' + fmtDur(weekly.busiestDay.activeMs) + ' · ' + (weekly.busiestDay.switches || 0) + tr(' 次切换')) : null,
              h('div', { className: 'dsh-h-viz-foot' }, tr('浅柱 = 活跃总时长，深柱 = 其中最长专注块，点 = 切换次数；点击柱子可切换日期；基于每日聚合快照（raw 轮转后仍保留），只在本机统计。')),
            ),
      )
    }

    /* ---------------- experiment feedback card ---------------- */

    function ExperimentCard(props) {
      const due = props.experiments && Array.isArray(props.experiments.due) ? props.experiments.due : []
      if (due.length === 0) return null
      return h('div', { className: 'dsh-h-expcard' },
        h('div', { className: 'dsh-h-expcard-label' }, tr('小实验待反馈')),
        due.map((it) => h('div', { key: 'exp-' + it.id, className: 'dsh-h-expcard-item' },
          h('div', { className: 'dsh-h-faint' }, (it.targetDate === props.today ? tr('今天') : String(it.targetDate).slice(5)) + tr(' 的小实验 · 昨天日报里答应的')),
          h('div', { className: 'dsh-h-expcard-text' }, it.text),
          h('div', { className: 'dsh-h-actions' },
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'tried'), disabled: Boolean(props.busy) }, tr('试了')),
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'skipped'), disabled: Boolean(props.busy) }, tr('没试')),
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'later'), disabled: Boolean(props.busy) }, tr('改天')),
          ),
        )),
      )
    }

    /* ---------------- AI report ---------------- */

    function ReportBlock(props) {
      const data = props.data
      const rep = data.report.report || {}
      const meta = data.report.meta || rep.meta || {}
      const suggestions = Array.isArray(rep.suggestions) ? rep.suggestions : []
      const focus = Array.isArray(rep.focusBlocks) ? rep.focusBlocks : []
      const distractions = Array.isArray(rep.distractions) ? rep.distractions : []
      const adopted = props.experiments && Array.isArray(props.experiments.recent)
        ? props.experiments.recent.find((it) => it.sourceDate === data.date)
        : null
      const [summaryOpen, setSummaryOpen] = useState(false)
      const [showAllSuggestions, setShowAllSuggestions] = useState(false)
      useEffect(() => { setSummaryOpen(false); setShowAllSuggestions(false) }, [data.date])
      const summaryText = String(rep.summary || '')
      const longSummary = summaryText.length > 140
      const shownSuggestions = showAllSuggestions ? suggestions : suggestions.slice(0, 2)
      return h('div', { className: 'dsh-h-wrap', style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        h('div', null,
          h('div', { className: 'dsh-h-summary' + (longSummary && !summaryOpen ? ' is-clamped' : '') }, summaryText),
          longSummary ? h('div', { className: 'dsh-h-actions', style: { marginTop: 4 } },
            h(Button, { variant: 'quiet', onClick: () => setSummaryOpen((v) => !v) }, summaryOpen ? tr('收起摘要') : tr('展开全文')),
          ) : null,
        ),
        shownSuggestions.map((s, i) => h('div', { key: 'sug-' + i, className: 'dsh-h-sug' },
          h('div', { className: 'dsh-h-sug-head' },
            h('span', { className: 'dsh-h-sug-index' }, String(i + 1)),
            h('span', { className: 'dsh-h-sug-title' }, s.title || ''),
          ),
          h('div', { className: 'dsh-h-sug-detail' }, s.detail || ''),
          s.evidence ? h('div', { className: 'dsh-h-evidence' },
            tr('证据：') + s.evidence,
            props.onJumpEvidence ? h('button', { type: 'button', className: 'dsh-h-btn dsh-h-btn-quiet', style: { marginLeft: 6, padding: '1px 6px', fontSize: 11 }, onClick: () => props.onJumpEvidence(s.evidence) }, tr('定位本地证据')) : null,
          ) : null,
        )),
        suggestions.length > 2 ? h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: () => setShowAllSuggestions((v) => !v) }, showAllSuggestions ? tr('收起建议（只看前 2 条）') : tr('展开全部 ') + suggestions.length + tr(' 条建议')),
        ) : null,
        rep.tomorrowExperiment ? h('div', { className: 'dsh-h-experiment' },
          h('div', { className: 'dsh-h-experiment-label' }, tr('明天试一件事')),
          h('div', { className: 'dsh-h-wrap' }, rep.tomorrowExperiment),
          h('div', { className: 'dsh-h-actions', style: { marginTop: 4 } },
            adopted
              ? h('span', { className: 'dsh-h-faint' }, adopted.status === 'tried' ? tr('已反馈：试了')
                : adopted.status === 'skipped' ? tr('已反馈：没试')
                  : tr('已设为小实验（') + String(adopted.targetDate).slice(5) + tr(' 反馈）'))
              : h(Button, {
                  variant: 'quiet',
                  onClick: () => props.onAdoptExperiment(rep.tomorrowExperiment),
                  disabled: Boolean(props.experimentBusy),
                }, data.date === data.today ? tr('设为明天的小实验') : tr('设为次日的小实验')),
          ),
        ) : null,
        (focus.length > 0 || distractions.length > 0 || data.report.markdown) ? h('details', {
          className: 'dsh-h-subdetails',
          open: Boolean(props.detailsOpen),
          onToggle: props.onToggleDetails,
        },
          h('summary', null, tr('专注时段、干扰与完整日报')),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 } },
            focus.length > 0 ? h('div', null,
              h('div', { className: 'dsh-h-row-title', style: { fontSize: 11.5, color: C.secondary, marginBottom: 3 } }, tr('专注时段')),
              focus.map((b, i) => h('div', { key: 'fb-' + i, className: 'dsh-h-wrap', style: { marginBottom: 3 } },
                h('span', null, b.period || '—'), ' · ', b.app || '—', b.minutes ? tr('（') + b.minutes + tr(' 分钟）') : '', b.note ? ' — ' + b.note : '')),
            ) : null,
            distractions.length > 0 ? h('div', null,
              h('div', { className: 'dsh-h-row-title', style: { fontSize: 11.5, color: C.secondary, marginBottom: 3 } }, tr('干扰与碎片')),
              distractions.map((d, i) => h('div', { key: 'ds-' + i, className: 'dsh-h-wrap', style: { marginBottom: 4 } },
                h('span', { style: { fontWeight: 600 } }, d.title || '—'), tr('：'), d.evidence || '', d.impact ? ' → ' + d.impact : '')),
            ) : null,
            data.report.markdown ? h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, tr('Markdown 原文')),
              h('pre', { className: 'dsh-h-code' }, data.report.markdown),
            ) : null,
          ),
        ) : null,
        h('div', { className: 'dsh-h-report-foot' },
          h('span', { className: 'dsh-h-faint' }, [meta.generatedAt ? tr('生成于 ') + fmtClock(meta.generatedAt) : '', meta.model ? tr('模型 ') + meta.model : ''].filter(Boolean).join(' · ')),
          data.report.markdown ? h(Button, { onClick: props.onCopy, variant: 'quiet' }, props.copied ? tr('已复制') : tr('复制 Markdown')) : null,
        ),
      )
    }

    /* ---------------- "what will be sent to the AI" preview ---------------- */

    function PreviewPanel(props) {
      const preview = props.preview
      return h('details', {
        className: 'dsh-h-preview',
        onToggle: (e) => {
          if (e.currentTarget && e.currentTarget.open && !preview && !props.previewLoading) props.onOpen()
        },
      },
        h('summary', null, tr('查看将发送给 AI 的数据')),
        h('div', { className: 'dsh-h-preview-body' },
          props.previewLoading ? h('div', { className: 'dsh-h-faint' }, tr('读取中…')) : null,
          props.previewError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('预览失败：') + props.previewError,
        h('div', { className: 'dsh-h-actions dsh-h-actions--tight', style: { marginTop: 6 } },
          h(Button, { onClick: props.onReload, variant: 'quiet', disabled: props.previewLoading }, props.previewLoading ? tr('读取中…') : tr('重试读取预览')),
        )) : null,
          preview ? h('div', null,
            h('div', { className: 'dsh-h-faint' }, tr('日期 ') + preview.date + tr(' · 完整提示词共 ') + preview.chars + tr(' 字符（与「立即分析」使用同一个构建函数，预览不会调用模型）')),
            (() => {
              const p = preview.payload || {}
              const chips = []
              if (p.privacy) {
                chips.push(tr('标题：') + (p.privacy.titleMode === 'none' ? tr('不发送') : tr('脱敏')))
                chips.push(tr('未分类：') + (p.privacy.excludedUncategorized ? tr('不进 AI') : tr('按规则进入')))
                if (Number(p.privacy.withheldMinutes) > 0) chips.push(tr('隐私扣除 ') + p.privacy.withheldMinutes + tr(' 分钟'))
              }
              if (p.coverage) chips.push(tr('导出/活跃 ') + (p.coverage.exportedMinutes ?? '—') + '/' + (p.coverage.activeMinutes ?? '—') + tr(' 分钟'))
              if (Array.isArray(p.apps)) chips.push(tr('应用 ') + p.apps.length + tr(' 项'))
              if (Array.isArray(p.categories)) chips.push(tr('分类 ') + p.categories.length + tr(' 项'))
              if (Array.isArray(p.projects)) chips.push(tr('项目 ') + p.projects.length + tr(' 项'))
              if (Array.isArray(p.topActivitySegments)) chips.push(tr('片段 ') + p.topActivitySegments.length + tr(' 段'))
              if (Array.isArray(p.experiments)) chips.push(tr('实验反馈 ') + p.experiments.length + tr(' 条'))
              return h('div', { className: 'dsh-h-chips' }, chips.map((c, i) => h('span', { key: 'pchip-' + i, className: 'dsh-h-chip' }, c)))
            })(),
            h('div', { className: 'dsh-h-actions dsh-h-actions--tight', style: { marginTop: 6 } },
              h(Button, { onClick: props.onReload, variant: 'quiet' }, tr('重新读取预览')),
            ),
            h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, tr('查看将发送的聚合 JSON')),
              h('pre', { className: 'dsh-h-code' }, JSON.stringify(preview.payload, null, 2)),
            ),
            h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, tr('完整提示词')),
              h('pre', { className: 'dsh-h-code' }, preview.prompt || ''),
            ),
          ) : (!props.previewLoading && !props.previewError
            ? h('div', { className: 'dsh-h-actions dsh-h-actions--tight' },
                h(Button, { onClick: props.onOpen, variant: 'quiet' }, tr('读取预览')),
                h('span', { className: 'dsh-h-faint' }, tr('内容按当前隐私设置实时生成，不会调用模型。')),
              )
            : null),
        ),
      )
    }

    function BaselineCompareChart(props) {
      // Shares Panel's single /preview response with PreviewPanel (no duplicate aggregation/prompt build).
      const data = props.preview
      const loading = Boolean(props.previewLoading)
      const error = props.previewError || ''
      const freshData = data && (!data.date || data.date === props.date) ? data : null
      const p = freshData && freshData.payload ? freshData.payload : null
      const b = p && p.baseline ? p.baseline : null
      const waitingForDate = Boolean(data && data.date && data.date !== props.date)
      if ((loading || waitingForDate) && !p) return h(Section, { title: tr('与 AI 基线对比'), meta: tr('AI 可见口径 · 不调用模型') }, h('div', { className: 'dsh-h-faint' }, tr('读取 AI 可见基线…')))
      if (error && !p) return h(Section, { title: tr('与 AI 基线对比'), meta: tr('AI 可见口径 · 不调用模型') },
        h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('基线暂不可用：') + error),
        h('div', { className: 'dsh-h-actions' }, h(Button, { variant: 'quiet', onClick: () => { if (typeof props.onReload === 'function') props.onReload() } }, tr('重试读取基线'))),
      )
      if (!b || !(Number(b.daysWithData) > 0)) return h(Section, { title: tr('与 AI 基线对比'), meta: tr('AI 可见口径 · 不调用模型') }, h('div', { className: 'dsh-h-faint' }, tr('过去 7 天还没有 AI 可见的基线数据。')))
      const fmtMin = (v) => (v === null || v === undefined ? '—' : fmtDur(Number(v) * 60000))
      const fmtNum = (v) => (v === null || v === undefined ? '—' : Math.round(Number(v)) + tr(' 次'))
      const metrics = [
        { key: 'activeMinutes', label: tr('活跃时长'), fmt: fmtMin },
        { key: 'appSwitchCount', label: tr('应用切换'), fmt: fmtNum },
        { key: 'averageFocusBlockMinutes', label: tr('平均专注块'), fmt: fmtMin },
      ]
      const daily = Array.isArray(b.dailyActiveMinutes) ? b.dailyActiveMinutes : []
      const dailyMax = Math.max(1, ...daily.map((d) => vizNum(d.activeMinutes)))
      return h(Section, { title: tr('与 AI 基线对比'), meta: tr('AI 可见口径 · 不调用模型') },
        h('div', { className: 'dsh-h-viz-foot' }, tr('今日 AI 可见活跃 ') + fmtMin(p.activeMinutes) + tr(' · 基线基于 ') + b.daysWithData + tr(' 天（前 7 个日历日，不含所选日）· 与概览的本机全量口径不同')),
        h('div', { className: 'dsh-h-base-list' }, metrics.map((m) => {
          const cur = Number(p[m.key]) || 0
          const y = b.yesterday ? Number(b.yesterday[m.key]) : null
          const a = b.avg7d ? Number(b.avg7d[m.key]) : null
          const max = Math.max(1, cur, y || 0, a || 0)
          const rows = [[tr('今天'), cur, 'is-today'], [tr('昨日'), y, 'is-yesterday'], [tr('7 日均'), a, 'is-avg']]
          return h('div', { key: 'base-' + m.key, className: 'dsh-h-base-metric' },
            h('div', { className: 'dsh-h-base-title' }, m.label, h('span', { className: 'dsh-h-base-today' }, tr('今天 ') + m.fmt(cur))),
            h('div', { className: 'dsh-h-base-bars' }, rows.map(([label, val, cls]) => h('div', { key: label, className: 'dsh-h-base-bar-row' },
              h('span', { className: 'dsh-h-base-bar-label' }, label),
              h('div', { className: 'dsh-h-base-track' }, val === null ? null : h('span', { className: 'dsh-h-base-fill ' + cls, style: { width: (Number(val) / max * 100) + '%', minWidth: Number(val) > 0 ? '2px' : undefined } })),
              h('span', { className: 'dsh-h-base-val' }, val === null ? tr('无数据') : m.fmt(val)),
            ))),
          )
        })),
        daily.length > 0 ? h('div', { className: 'dsh-h-base-daily' },
          h('div', { className: 'dsh-h-faint' }, tr('前 7 天每日 AI 可见活跃（分钟）')),
          h('div', { className: 'dsh-h-base-daily-cols' }, daily.map((d, i) => h('div', { key: 'bd-' + i, className: 'dsh-h-base-daily-col', title: d.date + ' · ' + fmtMin(d.activeMinutes) },
            h('div', { className: 'dsh-h-base-daily-track' }, h('span', { style: { height: Math.max(2, Math.round(vizNum(d.activeMinutes) / dailyMax * 100)) + '%' } })),
            h('span', { className: 'dsh-h-base-daily-day' }, String(d.date || '').slice(5)),
          ))),
        ) : null,
        h('div', { className: 'dsh-h-viz-foot' }, tr('本图只读 AI 可见数字（私有分类与按设置排除的未分类不进此图），不是本机全量；基线 = 前 7 个日历日中 AI 可见且有数据的天，昨日/7 日均值各条独立显示。')),
      )
    }

    function ReportSection(props) {
      const { reportData, analyzing, hasEnough, liveError } = props
      return h(Section, {
        title: tr('AI 日报与建议'),
        right: h(Button, {
          variant: 'primary',
          onClick: props.onAnalyze,
          disabled: analyzing || !hasEnough,
          title: hasEnough ? '' : tr('这一天的活跃记录不足 1 分钟，无法分析'),
        }, analyzing ? tr('分析中…') : reportData ? tr('重新分析') : tr('立即分析')),
      },
        analyzing ? h('div', { className: 'dsh-h-faint' }, tr('模型正在阅读这一天的统计上下文（按你的隐私设置生成），通常需要几十秒…')) : null,
        (!analyzing && !reportData) ? (
          liveError
            ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                h('div', null, tr('自动/上次分析失败：') + liveError),
                hasEnough ? h('div', null, h(Button, { onClick: props.onAnalyze }, tr('重试分析'))) : null,
              )
            : h('div', { className: 'dsh-h-empty' },
                h('div', null, hasEnough ? (props.data.date === props.data.today ? tr('今天还没有日报。') : tr('这一天还没有日报。')) : tr('这一天还没有可分析的活跃记录。')),
                h('div', { className: 'dsh-h-faint' }, props.settings.autoAnalyze
                  ? tr('每天 ') + props.settings.analysisTime + tr(' 自动生成；现在也可以点右上角“立即分析”。')
                  : tr('自动分析已关闭；需要时点右上角“立即分析”。')),
              )
        ) : null,
        (reportData && liveError) ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('重新分析失败，下面是上一次的日报：') + liveError) : null,
        reportData ? h(ReportBlock, {
          data: props.data,
          detailsOpen: props.detailsOpen,
          onToggleDetails: props.onToggleDetails,
          onCopy: props.onCopy,
          copied: props.copied,
          experiments: props.experiments,
          onAdoptExperiment: props.onAdoptExperiment,
          experimentBusy: props.experimentBusy,
          onJumpEvidence: props.onJumpEvidence,
        }) : null,
        h(PreviewPanel, {
          preview: props.preview,
          previewLoading: props.previewLoading,
          previewError: props.previewError,
          onOpen: props.onOpenPreview,
          onReload: props.onReloadPreview,
        }),
      )
    }

    /* ---------------- classification workbench ---------------- */

    function CategoryWorkbench(props) {
      const data = props.data
      const draft = props.draft
      const applyDraft = props.applyDraft
      const date = data.date
      const mountedRef = useMountedRef()
      const dateRef = useRef(date)
      dateRef.current = date
      const previewAbortRef = useRef(null)
      const previewTokenRef = useRef(0)
      const apps = data.aggregation && Array.isArray(data.aggregation.uncategorizedApps) ? data.aggregation.uncategorizedApps.slice(0, 6) : []
      const appsKey = apps.map((a) => (a && a.app) || '').join('\u0001')
      const [selectedApp, setSelectedApp] = useState(apps.length ? apps[0].app : '')
      const [name, setName] = useState('')
      const [regex, setRegex] = useState(apps.length ? '^' + escapeRegExp(apps[0].app) + '$' : '')
      const [preview, setPreview] = useState(null)
      const [error, setError] = useState('')
      const [hint, setHint] = useState('')
      const [busy, setBusy] = useState(false)
      function cancelPreview() {
        previewTokenRef.current++
        if (previewAbortRef.current) {
          try { previewAbortRef.current.abort() } catch (e) { /* ignore */ }
          previewAbortRef.current = null
        }
      }
      useEffect(() => {
        cancelPreview()
        setBusy(false); setPreview(null); setError(''); setHint('')
        const list = data.aggregation && Array.isArray(data.aggregation.uncategorizedApps) ? data.aggregation.uncategorizedApps.slice(0, 6) : []
        if (list.length === 0) { setSelectedApp(''); setRegex(''); return }
        if (!list.some((a) => a.app === selectedApp)) {
          setSelectedApp(list[0].app)
          setRegex('^' + escapeRegExp(list[0].app) + '$')
        }
      }, [date, appsKey])
      useEffect(() => () => {
        previewTokenRef.current++
        if (previewAbortRef.current) {
          try { previewAbortRef.current.abort() } catch (e) { /* ignore */ }
          previewAbortRef.current = null
        }
      }, [])
      if (apps.length === 0) {
        return h('div', { className: 'dsh-h-faint' }, tr('今天没有未分类活动（按当前规则）——无需补充规则。'))
      }
      const uncat = (data.aggregation.categories || []).find((c) => c.uncategorized)
      const uncatMs = uncat ? uncat.activeMs : 0
      const uncatShare = uncat ? uncat.share : 0
      const currentApps = data.aggregation.uncategorizedApps.slice(0, 6)
      function selectApp(app) {
        cancelPreview()
        setBusy(false)
        setSelectedApp(app)
        setRegex('^' + escapeRegExp(app) + '$')
        setPreview(null); setError(''); setHint('')
      }
      async function handlePreview() {
        if (busy) return
        const cleanName = String(name || '').trim()
        const cleanRegex = String(regex || '').trim()
        if (!cleanName || !cleanRegex) { setError(tr('请填写分类名与正则表达式')); return }
        const targetDate = dateRef.current
        cancelPreview()
        const token = previewTokenRef.current
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        previewAbortRef.current = controller
        setBusy(true); setError(''); setHint('')
        try {
          const current = parseJsonArrayText(draft.categoriesText, tr('分类规则'))
          const res = await postJson('/categories/preview', { date: targetDate, categories: [...current, { name: cleanName, regex: cleanRegex }] }, controller ? { signal: controller.signal } : undefined)
          if (token !== previewTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          setPreview(res)
        } catch (e) {
          if (isAbortError(e) || token !== previewTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          setPreview(null); setError(String((e && e.message) || e))
        } finally {
          if (token === previewTokenRef.current && mountedRef.current) {
            previewAbortRef.current = null
            setBusy(false)
          }
        }
      }
      function handleAddRule() {
        const cleanName = String(name || '').trim()
        const cleanRegex = String(regex || '').trim()
        if (!cleanName || !cleanRegex) { setError(tr('请填写分类名与正则表达式')); return }
        try {
          const current = parseJsonArrayText(draft.categoriesText, tr('分类规则'))
          if (current.some((r) => r && r.name === cleanName && r.regex === cleanRegex)) { setHint(tr('这条规则已经在草稿里了')); return }
          applyDraft({ categoriesText: JSON.stringify([...current, { name: cleanName, regex: cleanRegex }], null, 2) })
          setHint(tr('已加入分类规则草稿 —— 点下方「保存设置」后生效'))
          setError('')
        } catch (e) { setError(String((e && e.message) || e)) }
      }
      return h('div', { className: 'dsh-h-expcard' },
        h('div', { className: 'dsh-h-expcard-label' }, tr('分类规则工作台 · 未分类 Top 应用（') + data.date + tr('）')),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } }, currentApps.map((a) => h(Button, {
          key: 'wb-' + a.app, variant: a.app === selectedApp ? 'primary' : 'quiet', onClick: () => selectApp(a.app),
          style: { padding: '2px 8px', fontSize: 11.5 },
        }, a.app + ' · ' + fmtDur(a.activeMs)))),
        h('div', { className: 'dsh-h-faint' }, tr('当前未分类 ') + fmtDur(uncatMs) + tr('（') + Math.round((uncatShare || 0) * 100) + tr('%）；选中应用后填写分类名并试算，结果只在当前日期回放、不会调用 AI。')),
        h(Field, {
          label: tr('新分类名（用 > 分层，例如 工作 > 开发）'),
          control: h('input', { className: 'dsh-h-input', value: name, placeholder: tr('工作 > 开发'), onChange: (e) => setName(e.target.value) }),
        }),
        h(Field, {
          label: tr('匹配正则（忽略大小写，匹配应用名或标题）'),
          control: h('input', { className: 'dsh-h-input dsh-h-mono-input', value: regex, spellCheck: false, onChange: (e) => setRegex(e.target.value) }),
        }),
        preview ? h('div', { className: 'dsh-h-empty' },
          h('div', { style: { fontWeight: 600 } }, tr('试算结果（未保存）')),
          h('div', { className: 'dsh-h-faint' }, tr('未分类：') + fmtDur(preview.before.uncategorizedMs) + ' → ' + fmtDur(preview.after.uncategorizedMs)
            + (preview.diff && preview.diff.uncategorizedDeltaMs < 0 ? tr('（') + '-' + fmtDur(-preview.diff.uncategorizedDeltaMs) + tr('）') : '')),
          ...(preview.diff && Array.isArray(preview.diff.changes) ? preview.diff.changes.slice(0, 5) : []).map((ch) => h('div', {
            key: 'wbch-' + ch.name, className: 'dsh-h-wrap', style: { fontSize: 11.5 },
          }, ch.name + tr('：') + fmtDur(ch.beforeMs) + ' → ' + fmtDur(ch.afterMs))),
        ) : null,
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, error) : null,
        hint ? h('div', { className: 'dsh-h-faint' }, hint) : null,
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: handlePreview, disabled: busy || !selectedApp }, busy ? tr('试算中…') : tr('试算效果')),
          h(Button, { variant: 'quiet', onClick: handleAddRule, disabled: busy || !selectedApp }, tr('加入规则草稿')),
        ),
        h('div', { className: 'dsh-h-faint' }, tr('加入草稿后仍需点下方「保存设置」；保存时校验正则，无效规则会被拒绝。')),
      )
    }

    /* ---------------- self portrait (local, deterministic) ---------------- */

    function ExperimentDots(props) {
      const exp = props.experiments || {}
      const tried = Math.max(0, Number(exp.tried) || 0)
      const skipped = Math.max(0, Number(exp.skipped) || 0)
      const due = Math.max(0, Number(props.dueCount) || 0)
      const items = Array.isArray(exp.items) ? exp.items : []
      if (tried + skipped === 0 && due === 0) return null
      const label = tr('已反馈 ') + (tried + skipped) + tr(' 次：试了 ') + tried + tr(' 次，没试 ') + skipped + tr(' 次') + (due > 0 ? tr('，待反馈 ') + due + tr(' 条') : '')
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, tr('小实验反馈')),
          h('span', { className: 'dsh-h-faint' }, tr('● 试了 ') + tried + tr(' · ○ 没试 ') + skipped + (due > 0 ? tr(' · 待反馈 ') + due : '')),
        ),
        h('div', { className: 'dsh-h-exp-dots', role: 'list', 'aria-label': label },
          items.map((it, i) => h('span', {
            key: 'exp-dot-' + (it.id || i), role: 'listitem', tabIndex: 0, className: 'dsh-h-exp-dot', 'data-result': it.result,
            title: it.date + ' · ' + (it.result === 'tried' ? tr('试了') : tr('没试')) + tr('：') + it.text,
            'aria-label': it.date + ' ' + (it.result === 'tried' ? tr('试了') : tr('没试')) + tr('：') + it.text,
          })),
        ),
        (tried + skipped) > items.length ? h('span', { className: 'dsh-h-faint' }, tr('点阵仅画出最近 ') + items.length + tr(' 条')) : null,
        items.length > 0 ? h('div', { className: 'dsh-h-exp-list' }, items.slice(0, 5).map((it, i) => h('div', { key: 'exp-line-' + i, className: 'dsh-h-wrap', style: { fontSize: 12, lineHeight: 1.55 } },
          '· ' + String(it.date || '').slice(5) + ' · ' + (it.result === 'tried' ? tr('试了') : tr('没试')) + tr('：') + it.text))) : null,
        h('div', { className: 'dsh-h-viz-foot' }, tr('已反馈按当前窗口统计（试了/没试各计一次）；待反馈来自概览的到期小实验；点阵只画最近条目。')),
      )
    }

    function SelfReviewChart(props) {
      const all = Array.isArray(props.reviews) ? props.reviews : []
      const rated = all.filter((r) => r && (r.energy != null || r.satisfaction != null))
      if (rated.length === 0) return null
      const weeks = rated.slice(-8)
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, tr('每周自评走势（自述 · 主观）')),
          h('span', { className: 'dsh-h-faint' }, tr('● 精力  ◆ 满意度')),
        ),
        h('div', { className: 'dsh-h-selfchart', role: 'list', 'aria-label': tr('每周精力与满意度自评 1 到 5 分') }, weeks.map((r) => h('div', {
          key: 'self-' + r.weekStart, role: 'listitem', className: 'dsh-h-self-col', tabIndex: 0,
          title: tr('周起 ') + r.weekStart + tr(' · 精力 ') + (r.energy != null ? r.energy + '/5' : tr('未评分')) + tr(' · 满意度 ') + (r.satisfaction != null ? r.satisfaction + '/5' : tr('未评分')),
          'aria-label': tr('周起 ') + r.weekStart + tr('：精力 ') + (r.energy != null ? r.energy + tr(' 分') : tr('未评分')) + tr('，满意度 ') + (r.satisfaction != null ? r.satisfaction + tr(' 分') : tr('未评分')),
        },
          h('div', { className: 'dsh-h-self-bars' },
            r.energy != null ? h('span', { className: 'dsh-h-self-bar is-energy', style: { height: (Math.max(0, Math.min(5, Number(r.energy))) / 5 * 100) + '%' } }) : null,
            r.satisfaction != null ? h('span', { className: 'dsh-h-self-bar is-sat', style: { height: (Math.max(0, Math.min(5, Number(r.satisfaction))) / 5 * 100) + '%' } }) : null,
          ),
          h('span', { className: 'dsh-h-self-week' }, String(r.weekStart || '').slice(5)),
          h('span', { className: 'dsh-h-self-nums' }, (r.energy != null ? r.energy : '—') + ' / ' + (r.satisfaction != null ? r.satisfaction : '—')),
        ))),
        h('div', { className: 'dsh-h-viz-foot' }, tr('1–5 主观自评，按周一起始周；空白表示未评分；只用于与客观数据对照，不代表行为事实或心理诊断。')),
      )
    }

    function WeekHeatmap(props) {
      const portrait = props.portrait
      const matrix = portrait && portrait.rhythm && Array.isArray(portrait.rhythm.hourByWeekday) ? portrait.rhythm.hourByWeekday : null
      const hourlyDays = vizNum(portrait && portrait.rhythm && portrait.rhythm.hourlyDays)
      if (!matrix || hourlyDays < 2) return null
      const flat = matrix.flatMap((row) => (Array.isArray(row) ? row : []))
      const max = Math.max(1, ...flat.map((v) => vizNum(v)))
      const days = [tr('一'), tr('二'), tr('三'), tr('四'), tr('五'), tr('六'), tr('日')]
      const level = (v) => { const n = vizNum(v); if (n <= 0) return 0; return Math.min(4, Math.max(1, Math.ceil((n / max) * 4))) }
      let peakRi = -1
      let peakHh = -1
      let peakVal = 0
      matrix.forEach((row, ri) => {
        if (!Array.isArray(row)) return
        row.forEach((v, hh) => { const n = vizNum(v); if (n > peakVal) { peakVal = n; peakRi = ri; peakHh = hh } })
      })
      const desc = tr('星期 × 小时活跃热力格，来自 ') + hourlyDays + tr(' 天小时明细；共 ') + flat.filter((v) => vizNum(v) > 0).length + tr(' 个有活动的格子')
        + (peakRi >= 0 ? tr('；最活跃：周') + (days[peakRi] || '') + ' ' + String(peakHh).padStart(2, '0') + ':00 (' + fmtDur(peakVal) + ')' : '')
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, tr('星期 × 小时热力格')),
          h('span', { className: 'dsh-h-faint' }, tr('来自 ') + hourlyDays + tr(' 天小时明细 · 行一至日、列 00–23')),
        ),
        h('div', { className: 'dsh-h-heat', role: 'img', 'aria-label': desc }, matrix.map((row, ri) => h('div', { key: 'heat-row-' + ri, className: 'dsh-h-heat-row' },
          h('span', { className: 'dsh-h-heat-day' }, days[ri]),
          h('div', { className: 'dsh-h-heat-cells' }, Array.from({ length: 24 }, (_, hh) => {
            const v = Array.isArray(row) ? row[hh] : 0
            return h('span', {
              key: 'heat-cell-' + ri + '-' + hh, className: 'dsh-h-heat-cell lvl-' + level(v),
              title: tr('周') + days[ri] + ' ' + String(hh).padStart(2, '0') + ':00–' + String(hh + 1).padStart(2, '0') + tr(':00 · 累计活跃 ') + fmtDur(v),
            })
          })),
        ))),
        h('div', { className: 'dsh-h-heat-axis', 'aria-hidden': 'true' }, h('span', { className: 'dsh-h-heat-day' }), h('div', { className: 'dsh-h-heat-ticks' }, ['00', '06', '12', '18', '23'].map((t) => h('span', { key: 'ht-' + t }, t)))),
        h('div', { className: 'dsh-h-heat-legend', 'aria-hidden': 'true' },
          h('span', null, tr('活跃强度')),
          h('span', null, tr('低')),
          h('i', { className: 'dsh-h-heat-swatch lvl-1' }),
          h('i', { className: 'dsh-h-heat-swatch lvl-2' }),
          h('i', { className: 'dsh-h-heat-swatch lvl-3' }),
          h('i', { className: 'dsh-h-heat-swatch lvl-4' }),
          h('span', null, tr('高')),
        ),
        h('div', { className: 'dsh-h-viz-foot' }, tr('颜色越深表示该星期该小时累计活跃越长（按本窗口最大格归一化，单色相 5 档）；仅本地小时明细，来自 ') + hourlyDays + tr(' 天。')),
      )
    }

    function CalibrationCard(props) {
      const portrait = props.portrait
      const date = props.date
      const [goalText, setGoalText] = useState('')
      const [confirmDeleteId, setConfirmDeleteId] = useState('')
      const [busy, setBusy] = useState('')
      const [error, setError] = useState('')
      const [energy, setEnergy] = useState(portrait.selfReview && portrait.selfReview.energy != null ? String(portrait.selfReview.energy) : '')
      const [satisfaction, setSatisfaction] = useState(portrait.selfReview && portrait.selfReview.satisfaction != null ? String(portrait.selfReview.satisfaction) : '')
      const [note, setNote] = useState(portrait.selfReview ? (portrait.selfReview.note || '') : '')
      const mountedRef = useMountedRef()
      const deleteBtnRefs = useRef({})
      const cancelBtnRef = useRef(null)
      const goalInputRef = useRef(null)
      const pendingFocusRef = useRef(null)
      useEffect(() => {
        const r = portrait.selfReview
        setEnergy(r && r.energy != null ? String(r.energy) : '')
        setSatisfaction(r && r.satisfaction != null ? String(r.satisfaction) : '')
        setNote(r ? (r.note || '') : '')
        setError('')
      }, [portrait.window, portrait.endDate, portrait.selfReview ? (portrait.selfReview.updatedAt || 0) : 0])
      useEffect(() => {
        if (confirmDeleteId) {
          const el = cancelBtnRef.current
          if (el && typeof el.focus === 'function') { try { el.focus() } catch (e) { /* ignore */ } }
          return
        }
        const pending = pendingFocusRef.current
        if (!pending) return
        pendingFocusRef.current = null
        const target = pending.type === 'input' ? goalInputRef.current : deleteBtnRefs.current[pending.id]
        if (target && typeof target.focus === 'function') { try { target.focus() } catch (e) { /* ignore */ } }
      }, [confirmDeleteId])
      const goals = Array.isArray(portrait.goals) ? portrait.goals : []
      async function runAction(label, fn) {
        if (busy) return
        setBusy(label); setError('')
        try {
          await fn()
          if (!mountedRef.current) return
          props.onRefresh()
        } catch (e) {
          if (mountedRef.current) setError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setBusy('')
        }
      }
      function addGoal() {
        const text = String(goalText || '').trim()
        if (!text) return
        void runAction('goal', async () => {
          await postJson('/goals/add', { text })
          if (mountedRef.current) setGoalText('')
        })
      }
      function toggleGoal(g) {
        void runAction(g.id, async () => { await postJson('/goals/status', { id: g.id, status: g.status === 'done' ? 'active' : 'done' }) })
      }
      function removeGoal(g) {
        pendingFocusRef.current = { type: 'input' }
        setConfirmDeleteId('')
        void runAction(g.id, async () => { await postJson('/goals/remove', { id: g.id }) })
      }
      function saveReview() {
        void runAction('review', async () => {
          await postJson('/self-review', {
            date, energy: energy === '' ? null : Number(energy),
            satisfaction: satisfaction === '' ? null : Number(satisfaction), note,
          })
        })
      }
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-faint' }, tr('自我校准 · 个人目标与每周自评（本地 · 用户自述）')),
        h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, tr('目标与自评是主观自述，只用于和上面的客观数据对照；不会改动采集、统计或提醒。')),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5 } }, goals.length === 0
          ? h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, tr('还没有目标。加一个你想在近期验证或推进的方向。'))
          : goals.map((g) => h('div', { key: g.id, className: 'dsh-h-goal-row' },
              h('span', { className: 'dsh-h-goal-text' + (g.status === 'done' ? ' is-done' : '') }, (g.status === 'done' ? '✓ ' : '○ ') + g.text),
              confirmDeleteId === g.id
                ? h(React.Fragment, null,
                    h('span', { className: 'dsh-h-goal-confirm' }, tr('删除？')),
                    h(Button, { variant: 'quiet', onClick: () => removeGoal(g), disabled: Boolean(busy) }, tr('确认')),
                    h(Button, { variant: 'quiet', buttonRef: cancelBtnRef, onClick: () => { pendingFocusRef.current = { type: 'delete', id: g.id }; setConfirmDeleteId('') }, disabled: Boolean(busy) }, tr('取消')),
                  )
                : h(React.Fragment, null,
                    h(Button, { variant: 'quiet', onClick: () => toggleGoal(g), disabled: Boolean(busy) }, g.status === 'done' ? tr('恢复') : tr('完成')),
                    h(Button, { variant: 'quiet', buttonRef: (el) => { if (el) deleteBtnRefs.current[g.id] = el; else delete deleteBtnRefs.current[g.id] }, onClick: () => setConfirmDeleteId(g.id), disabled: Boolean(busy) }, tr('删除')),
                  ),
            ))),
        h('div', { className: 'dsh-h-actions' },
          h('input', { ref: goalInputRef, className: 'dsh-h-input', style: { flex: '1 1 160px', minWidth: 0 }, placeholder: tr('加一个目标（最多 10 条，200 字）'), 'aria-label': tr('新目标'), maxLength: 200, value: goalText, onChange: (e) => setGoalText(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addGoal() } } }),
          h(Button, { variant: 'quiet', onClick: addGoal, disabled: Boolean(busy) || !goalText.trim() }, busy === 'goal' ? tr('添加中…') : tr('添加目标')),
        ),
        h('div', { className: 'dsh-h-faint', style: { marginTop: 4 } }, tr('本周自评（周一为周起点，按选中日期所在周）') + (Array.isArray(portrait.selfReviews) && portrait.selfReviews.length > 1 ? tr(' · 区间内已保存 ') + portrait.selfReviews.length + tr(' 周') : '')),
        h('div', { className: 'dsh-h-actions' },
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 } }, tr('精力 '),
            h('select', { className: 'dsh-h-select', style: { width: 'auto', minWidth: 80 }, value: energy, 'aria-label': tr('精力自评'), onChange: (e) => setEnergy(e.target.value) },
              h('option', { value: '' }, tr('未评分')), [1, 2, 3, 4, 5].map((v) => h('option', { key: 'en-' + v, value: String(v) }, v + ' / 5'))),
          ),
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 } }, tr('满意度 '),
            h('select', { className: 'dsh-h-select', style: { width: 'auto', minWidth: 80 }, value: satisfaction, 'aria-label': tr('满意度自评'), onChange: (e) => setSatisfaction(e.target.value) },
              h('option', { value: '' }, tr('未评分')), [1, 2, 3, 4, 5].map((v) => h('option', { key: 'sa-' + v, value: String(v) }, v + ' / 5'))),
          ),
        ),
        h('textarea', { className: 'dsh-h-textarea', rows: 2, value: note, maxLength: 500, placeholder: tr('一句复盘：这周什么让你更有精力？什么最消耗你？（可选，最多 500 字）'), 'aria-label': tr('本周复盘'), onChange: (e) => setNote(e.target.value) }),
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: saveReview, disabled: Boolean(busy) }, busy === 'review' ? tr('保存中…') : tr('保存自评')),
          portrait.selfReview ? h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('上次更新 ') + fmtDateTime(portrait.selfReview.updatedAt)) : h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('尚未自评（可选）')),
        ),
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('自评/目标保存失败：') + error) : null,
        h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('精力/满意度是 1–5 的主观自评；AI 画像叙述只会把目标和自评当作「用户自述」引用，不会当作行为事实或心理诊断。')),
      )
    }

    function PortraitSection(props) {
      const data = props.data
      const date = props.date || data.date
      const [mode, setMode] = useState('week')
      const [distTab, setDistTab] = useState('category')
      const [portraitState, setPortrait] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [narrativeBusy, setNarrativeBusy] = useState(false)
      const [narrativeError, setNarrativeError] = useState('')
      const [refreshKey, setRefreshKey] = useState(0)
      const mountedRef = useMountedRef()
      const dateRef = useRef(date)
      dateRef.current = date
      const modeRef = useRef(mode)
      modeRef.current = mode
      const narrativeAbortRef = useRef(null)
      const narrativeTokenRef = useRef(0)
      const portrait = portraitState && (!portraitState.endDate || portraitState.endDate === date) && (!portraitState.window || portraitState.window === mode) ? portraitState : null
      const portraitLoading = busy || Boolean(portraitState && !portrait)
      useEffect(() => {
        let alive = true
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        setBusy(true); setError('')
        // Keep the same (date, mode) portrait while refreshing after a goal/self-review action so
        // CalibrationCard stays mounted and unsaved input in other fields is not discarded.
        setPortrait((prev) => (prev && prev.window === mode && prev.endDate === date ? prev : null))
        request('/portrait?end=' + encodeURIComponent(date) + '&window=' + encodeURIComponent(mode) + '&lang=' + encodeURIComponent(I18N.lang), controller ? { signal: controller.signal } : undefined)
          .then((res) => {
            if (!alive || !mountedRef.current) return
            if (res && res.endDate && res.endDate !== date) return
            setPortrait(res)
          })
          .catch((e) => { if (alive && mountedRef.current && !isAbortError(e)) setError(String((e && e.message) || e)) })
          .finally(() => { if (alive && mountedRef.current) setBusy(false) })
        return () => { alive = false; if (controller) { try { controller.abort() } catch (e) { /* ignore */ } } }
      }, [date, mode, refreshKey, props.settingsRev, props.refreshRev, I18N.lang])
      useEffect(() => {
        narrativeTokenRef.current++
        if (narrativeAbortRef.current) {
          try { narrativeAbortRef.current.abort() } catch (e) { /* ignore */ }
          narrativeAbortRef.current = null
        }
        setNarrativeBusy(false)
        setNarrativeError('')
        return () => {
          narrativeTokenRef.current++
          if (narrativeAbortRef.current) {
            try { narrativeAbortRef.current.abort() } catch (e) { /* ignore */ }
            narrativeAbortRef.current = null
          }
        }
      }, [date, mode])
      async function handleNarrative() {
        if (narrativeBusy) return
        const targetDate = dateRef.current
        const targetMode = modeRef.current
        if (narrativeAbortRef.current) { try { narrativeAbortRef.current.abort() } catch (e) { /* ignore */ } }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        narrativeAbortRef.current = controller
        const token = ++narrativeTokenRef.current
        setNarrativeBusy(true); setNarrativeError('')
        try {
          await postJson('/portrait/narrative', { end: targetDate, window: targetMode, lang: I18N.lang }, Object.assign({ long: true }, controller ? { signal: controller.signal } : {}))
          if (!mountedRef.current || token !== narrativeTokenRef.current || dateRef.current !== targetDate || modeRef.current !== targetMode) return
          setRefreshKey((k) => k + 1)
        } catch (e) {
          if (!mountedRef.current || token !== narrativeTokenRef.current || isAbortError(e)) return
          setNarrativeError(String((e && e.message) || e))
        } finally {
          if (token === narrativeTokenRef.current && mountedRef.current) {
            narrativeAbortRef.current = null
            setNarrativeBusy(false)
          }
        }
      }
      return h(Section, { title: tr('自我画像'), meta: tr('本机 · 只读每日快照 · 不调用 AI') },
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: mode === 'week' ? 'primary' : 'quiet', onClick: () => setMode('week'), style: { padding: '2px 8px', fontSize: 11.5 } }, tr('近 7 天')),
          h(Button, { variant: mode === 'month' ? 'primary' : 'quiet', onClick: () => setMode('month'), style: { padding: '2px 8px', fontSize: 11.5 } }, tr('近 4 周')),
          h('span', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, tr('行为观察，不是效率或人格评分')),
        ),
        portraitLoading && !portrait ? h('div', { className: 'dsh-h-empty dsh-h-skeleton', 'aria-busy': 'true', 'aria-label': tr('正在汇总画像') },
          h('div', { className: 'dsh-h-skel-line w60' }), h('div', { className: 'dsh-h-skel-block' }), h('div', { className: 'dsh-h-skel-block short' }),
        ) : null,
        busy && portrait ? h('div', { className: 'dsh-h-faint', 'aria-busy': 'true' }, tr('读取中…')) : null,
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          h('div', null, tr('画像加载失败：') + error),
          h('div', null, h(Button, { variant: 'quiet', onClick: () => setRefreshKey((k) => k + 1), disabled: busy }, busy ? tr('读取中…') : tr('重试读取画像'))),
        ) : null,
        portrait ? h('div', { className: 'dsh-h-portrait', 'data-window': portrait.window },
          h('div', { className: 'dsh-h-empty' },
            h('div', { style: { fontWeight: 600 } }, tr(portrait.windowLabel) + ' · ' + portrait.startDate + ' → ' + portrait.endDate),
            h('div', { className: 'dsh-h-faint' }, tr('覆盖 ') + portrait.coverage.daysWithData + '/' + portrait.coverage.windowDays + tr(' 天有记录')
              + (portrait.coverage.daysWithData > 0 && portrait.coverage.partial ? tr('（覆盖不足，以下只代表有记录的天）') : '')),
            portrait.coverage.daysWithData > 0 ? h('div', { className: 'dsh-h-trend-summary' },
              h('span', { className: 'dsh-h-trend-total' }, tr('日均活跃 ') + fmtDur(portrait.totals.avgActiveMs)),
              h('span', { className: 'dsh-h-faint' }, tr('日均切换 ') + portrait.totals.avgSwitches + tr(' 次')),
              h('span', { className: 'dsh-h-faint' }, tr('专注块中位 ') + fmtDur(portrait.focus.medianDailyFocusMs)),
              h('span', { className: 'dsh-h-faint' }, tr('单日最长 ') + fmtDur(portrait.focus.longestFocusMs)),
              h('span', { className: 'dsh-h-faint' }, tr('每小时切换 ') + portrait.focus.switchesPerHour + tr(' 次')),
            ) : null,
            portrait.observations && portrait.observations.length ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 } },
              portrait.observations.map((s, i) => h('div', { key: 'pobs-' + i, className: 'dsh-h-wrap', style: { fontSize: 12.5, lineHeight: 1.55 } }, '· ' + s)),
            ) : null,
          ),
          portrait.coverage.daysWithData > 0 ? h('div', { className: 'dsh-h-empty' },
            h(MemoRhythmChart, {
              lang: I18N.lang,
              mode: 'window', hours: portrait.rhythm.hourlyActiveMs, hourlyDays: portrait.rhythm.hourlyDays,
              daysWithData: portrait.coverage.daysWithData, lateNightDays: portrait.rhythm.lateNightDays,
              title: (tr(portrait.windowLabel) || tr('窗口')) + tr('节律 · 24 小时'),
              meta: portrait.rhythm.peakHours && portrait.rhythm.peakHours.length ? tr('峰值 ') + portrait.rhythm.peakHours.map((p) => p.label).join(tr('、')) : tr('暂无峰值'),
              footnote: portrait.rhythm.firstActiveHour !== null ? tr('活跃跨度 ') + String(portrait.rhythm.firstActiveHour).padStart(2, '0') + ':00–' + String(portrait.rhythm.lastActiveHour).padStart(2, '0') + tr(':59 · 小时合计 ') + fmtDur(portrait.totals.activeMs) : null,
            }),
          ) : null,
          h(MemoWeekHeatmap, { portrait, lang: I18N.lang }),
          (portrait.coverage.daysWithData > 0 && ((portrait.categories && portrait.categories.length) || (portrait.apps && portrait.apps.length) || (portrait.projects && portrait.projects.length))) ? h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-segmented', role: 'group', 'aria-label': tr('画像结构维度') },
              [['category', tr('分类')], ['app', tr('应用')], ['project', tr('项目')]].map(([key, label]) => h('button', {
                key: 'pdist-' + key, type: 'button', 'aria-pressed': distTab === key ? 'true' : 'false',
                className: 'dsh-h-seg-btn' + (distTab === key ? ' is-active' : ''), onClick: () => setDistTab(key),
              }, label))),
            (() => {
              const items = distTab === 'app' ? (portrait.apps || []) : distTab === 'project' ? (portrait.projects || []) : (portrait.categories || [])
              const total = items.reduce((s, it) => s + vizNum(it && it.activeMs), 0)
              return h(MemoRankBars, { kind: distTab, items, totalMs: total, emptyText: tr('暂无明细'), ariaLabel: tr('画像结构排行'), lang: I18N.lang })
            })(),
            h('div', { className: 'dsh-h-viz-foot' }, tr('近 ') + (portrait.windowDays || 0) + tr(' 天快照已列条目的合计为分母（非全部活跃）；私有分类不进 AI；未归属项目可在设置「项目规则」补充。')),
          ) : null,
          h(MemoExperimentDots, { experiments: portrait.experiments, dueCount: (data.experiments && Array.isArray(data.experiments.due) ? data.experiments.due.length : 0), lang: I18N.lang }),
          h(CalibrationCard, { date, portrait, onRefresh: () => setRefreshKey((k) => k + 1) }),
          h(MemoSelfReviewChart, { reviews: portrait.selfReviews || [], lang: I18N.lang }),
          h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-faint' }, tr('AI 画像叙述（可选 · 默认不调用）')),
            portrait.narrative && portrait.narrative.text ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('生成于 ') + fmtDateTime(portrait.narrative.generatedAt) + (portrait.narrative.model ? ' · ' + portrait.narrative.model : '') + tr(' · AI 只看到经过隐私过滤的汇总')),
              h('div', { className: 'dsh-h-wrap', style: { whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.6 } }, portrait.narrative.text),
            ) : h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, tr('尚未生成。AI 只会看到经过隐私过滤的 AI 可见汇总（无标题、无私有分类样本时间），不会看到原始记录；没有可用模型时生成会报错，不会静默失败。')),
            narrativeError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('AI 叙述失败：') + narrativeError) : null,
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: handleNarrative, disabled: narrativeBusy || portrait.coverage.daysWithData === 0 }, narrativeBusy ? tr('生成中…') : (portrait.narrative && portrait.narrative.text ? tr('重新生成 AI 画像叙述') : tr('生成 AI 画像叙述'))),
            ),
          ),
          h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('画像只在本机由每日快照汇总（近 4 周需要快照积累；覆盖不足时只呈现有记录的天）；不含标题、不调用 AI、不做人格/效率评分；AI 可见画像会另用经过隐私过滤的汇总。')),
        ) : null,
      )
    }

    /* ---------------- settings ---------------- */

    function SettingsGroup(props) {
      const [open, setOpen] = useState(props.defaultOpen === true)
      return h('div', { className: 'dsh-h-settings-group' + (open ? ' is-open' : '') },
        h('button', {
          type: 'button', className: 'dsh-h-settings-group-head', 'aria-expanded': open ? 'true' : 'false',
          onClick: () => setOpen((v) => !v),
        },
          h('span', { className: 'dsh-h-settings-group-title' }, props.title),
          h('span', { className: 'dsh-h-settings-group-summary' }, props.summary || ''),
          h('span', { className: 'dsh-h-settings-chevron', 'aria-hidden': 'true' }, open ? '▾' : '▸'),
        ),
        open ? h('div', { className: 'dsh-h-settings-group-body' }, props.children) : null,
      )
    }

    function SettingsSection(props) {
      const draft = props.draft
      const data = props.data
      const diag = props.diag || {}
      const applyDraft = props.applyDraft
      const [ruleTemplate, setRuleTemplate] = useState('')
      const RULE_TEMPLATE_ITEMS = {
        proj_dev: ['projectRulesText', { name: '项目 · 开发', regex: 'Code|Cursor|Visual Studio|WebStorm|IntelliJ|PyCharm|Sublime|Neovim|Vim|HBuilder', priority: 10 }],
        proj_docs: ['projectRulesText', { name: '项目 · 文档写作', regex: 'Word|WPS|Notion|Obsidian|Typora|语雀|飞书文档|Markdown', priority: 10 }],
        proj_comms: ['projectRulesText', { name: '项目 · 沟通会议', regex: '微信|企业微信|钉钉|飞书|Slack|Teams|Discord|Zoom|腾讯会议|Meet', priority: 10 }],
        privacy_finance: ['privacyRulesText', { pattern: '银行|网银|支付宝|微信支付|信用卡|招商|工商银行|建设银行|农业银行', field: 'title', action: 'redact', replacement: '[金融已隐藏]' }],
        privacy_secrets: ['privacyRulesText', { pattern: '密码|password|passwd|secret|token|验证码', field: 'title', action: 'redact', replacement: '[敏感已隐藏]' }],
      }
      const applyRuleTemplate = () => {
        const spec = RULE_TEMPLATE_ITEMS[ruleTemplate]
        if (!spec || !draft) return
        const [field, item] = spec
        let arr
        try { arr = JSON.parse(String(draft[field] || '[]')) } catch (e) { arr = [] }
        if (!Array.isArray(arr)) arr = []
        const encoded = JSON.stringify(item)
        if (!arr.some((x) => JSON.stringify(x) === encoded)) arr.push(item)
        applyDraft({ [field]: JSON.stringify(arr, null, 2) })
      }
      const rs = data.reminderState || {}
      const mutedUntil = draft ? (Number(draft.reminderMutedUntil) || 0) : 0
      const mutedNow = mutedUntil > Date.now()
      const lastKindLabels = { work: tr('连续使用提醒'), night: tr('夜间收工提醒'), test: tr('测试提醒'), report: tr('日报完成通知') }
      const lastKindLabel = lastKindLabels[rs.lastKind] || (rs.lastKind ? String(rs.lastKind) : tr('提醒'))
      const lastStateText = rs.lastAttemptAt
        ? tr('最近一次提醒：') + lastKindLabel + ' · ' + fmtDateTime(rs.lastAttemptAt) + (rs.lastError ? tr('（发送失败：') + rs.lastError + tr('）') : '')
        : tr('还没有发送过提醒')
      const collectorAlive = Boolean(data.collector && data.collector.alive) && data.settings.enabled !== false
      const pauseUntilValue = draft ? (Number(draft.pauseUntil) || 0) : 0
      const pauseNow = pauseUntilValue > (Number(data.now) || Date.now())
      const storage = data.storage || {}
      const [confirmClear, setConfirmClear] = useState('')
      const [confirmDerived, setConfirmDerived] = useState('')
      const [confirmClearAll, setConfirmClearAll] = useState(false)
      const clearTriggerRefs = useRef({})
      const clearConfirmRef = useRef(null)
      const pendingClearFocusRef = useRef(null)
      useEffect(() => {
        if (confirmClear) {
          const el = clearConfirmRef.current
          if (el && typeof el.focus === 'function') { try { el.focus() } catch (e) { /* ignore */ } }
          return
        }
        if (props.clearBusy) return
        const pending = pendingClearFocusRef.current
        if (!pending) return
        pendingClearFocusRef.current = null
        const target = clearTriggerRefs.current[pending]
        if (target && typeof target.focus === 'function') { try { target.focus() } catch (e) { /* ignore */ } }
      }, [confirmClear, props.clearBusy])
      const countJson = (text) => { try { const arr = JSON.parse(String(text || '[]')); return Array.isArray(arr) ? arr.length + tr(' 条') : tr('无效 JSON') } catch (e) { return tr('JSON 有误') } }
      const groupSummaries = {
        collection: (draft ? (draft.enabled ? (pauseNow ? tr('临时暂停至 ') + fmtDateTime(pauseUntilValue) : tr('采集中')) : tr('采集已暂停')) : tr('读取中')) + (draft ? tr(' · 自动日报 ') + (draft.autoAnalyze ? draft.analysisTime : tr('关')) : ''),
        ai: draft ? tr('AI 总开关：') + (draft.aiEnabled ? tr('开') : tr('关')) + tr(' · 标题：') + (draft.aiTitleMode === 'none' ? tr('不发送') : tr('脱敏')) + tr(' · 未分类不进：') + (draft.aiExcludeUncategorized ? tr('开') : tr('关')) + tr(' · 助手：') + (draft.agentToolsEnabled ? tr('开') : tr('关')) : '',
        reminders: draft ? tr('夜间 ') + (draft.nightReminderEnabled ? tr('开') : tr('关')) + tr(' · 连续使用 ') + (draft.workBreakReminderEnabled ? tr('开') : tr('关')) + ' · ' + (mutedNow ? tr('静音中') : tr('未静音')) : '',
        rules: draft ? tr('分类 ') + countJson(draft.categoriesText) + tr(' · 项目 ') + countJson(draft.projectRulesText) : '',
        data: tr('原始 ') + (storage.rawFiles || 0) + tr(' 个文件 · ') + fmtBytes(storage.rawBytes) + tr(' · 快照 ') + (storage.snapshotDays || 0) + tr(' 天'),
      }
      return h('details', { className: 'dsh-h-details', open: true },
        h('summary', null, tr('采集与隐私设置')),
        draft ? h('div', { className: 'dsh-h-settings' },
          h(SettingsGroup, { title: tr('采集与通知'), summary: groupSummaries.collection, defaultOpen: true },
            h(SwitchRow, {
              title: tr('开启采集'),
              desc: tr('关闭会停止后台采集器并移除开机自启；已记录的原始数据保留。'),
              checked: draft.enabled,
              onChange: (v) => applyDraft({ enabled: v }),
            }),
            h(SwitchRow, {
              title: tr('开机自启采集器'),
              desc: tr('Windows 登录后自动在后台采集（当前用户级，不请求管理员权限）。'),
              checked: draft.autoStart,
              disabled: !draft.enabled,
              onChange: (v) => applyDraft({ autoStart: v }),
            }),
            h(SwitchRow, {
              title: tr('每天自动生成日报'),
              desc: tr('DSH 当时没开，会在下次启动补跑前一天。'),
              checked: draft.autoAnalyze,
              disabled: !draft.aiEnabled,
              onChange: (v) => applyDraft({ autoAnalyze: v }),
            }),
            h(Field, {
              label: tr('自动分析时间'),
              control: h('input', {
                type: 'time',
                className: 'dsh-h-input',
                style: { width: 96 },
                value: draft.analysisTime,
                disabled: !draft.autoAnalyze || !draft.aiEnabled,
                'aria-label': tr('自动分析时间'),
                onChange: (e) => applyDraft({ analysisTime: e.target.value || '22:00' }),
              }),
            }),
            h('div', { className: 'dsh-h-actions' },
              pauseNow
                ? h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(0), disabled: props.saving }, tr('恢复采集'))
                : h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(30), disabled: props.saving }, tr('暂停采集 30 分钟')),
              !pauseNow ? h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(60), disabled: props.saving }, tr('暂停采集 1 小时')) : null,
              h('span', { className: 'dsh-h-faint' }, pauseNow ? tr('已暂停至 ') + fmtDateTime(pauseUntilValue) : tr('临时暂停不停止采集器，只暂停写原始记录与自动提醒')),
            ),
          ),

          h(SettingsGroup, { title: tr('AI 与隐私'), summary: groupSummaries.ai, defaultOpen: false },
            h(SwitchRow, {
              title: tr('启用 AI 功能'),
              desc: tr('总开关：关闭后不调用模型、不自动生成日报/画像叙述，DSH 助手也不能读取习惯数据；本地采集、统计、画像与提醒仍可用。'),
              checked: draft.aiEnabled,
              onChange: (v) => applyDraft({ aiEnabled: v }),
            }),
            h(SwitchRow, {
              title: tr('本地日报也做脱敏'),
              desc: tr('日报 Markdown 也去掉 URL 参数、邮箱和长 Token。'),
              checked: draft.redactLocalReports,
              onChange: (v) => applyDraft({ redactLocalReports: v }),
            }),
            h(Field, {
              label: tr('发给 AI 的标题档位'),
              control: h('select', {
                className: 'dsh-h-select',
                value: draft.aiTitleMode,
                disabled: !draft.aiEnabled,
                'aria-label': tr('发给 AI 的标题档位'),
                onChange: (e) => applyDraft({ aiTitleMode: e.target.value }),
              },
                h('option', { value: 'redacted' }, tr('脱敏标题（默认：去 URL 参数、邮箱、长 Token）')),
                h('option', { value: 'none' }, tr('仅统计：不发送任何窗口标题')),
              ),
            }),
            h(SwitchRow, {
              title: tr('未分类的活动也不进 AI'),
              desc: tr('勾选后，未命中任何分类规则的样本在送入 AI 前被剔除；本地面板仍可见。'),
              checked: draft.aiExcludeUncategorized,
              onChange: (v) => applyDraft({ aiExcludeUncategorized: v }),
            }),
            h(SwitchRow, {
              title: tr('允许 DSH 助手读取习惯数据'),
              desc: tr('只读工具 habit_read：day 返回与 AI 日报同源且已按上方隐私设置过滤的上下文，week 仅返回数值摘要；默认关闭，不修改任何数据。'),
              checked: draft.agentToolsEnabled,
              disabled: !draft.aiEnabled,
              onChange: (v) => applyDraft({ agentToolsEnabled: v }),
            }),
            h('div', { className: 'dsh-h-faint', style: { marginTop: 6 } },
              h('div', { style: { fontWeight: 600, marginBottom: 4 } }, tr('最近外发（仅元数据，不含正文）')),
              Array.isArray(data.egress) && data.egress.length > 0
                ? data.egress.slice(0, 5).map((e, i) => h('div', { key: 'egress-' + i, style: { lineHeight: 1.6 } },
                    fmtDateTime(e.at) + ' · ' + (e.trigger || '') + '/' + (e.kind || '') + ' · ' + (e.model || '—') + ' · ' + ((Array.isArray(e.fields) ? e.fields.join('+') : '') || '—') + ' · ' + (Number(e.chars) || 0) + tr(' 字符') + (e.ok === false ? ' · ' + tr('失败') : '')
                  ))
                : h('div', null, tr('暂无外发记录；启用 AI 后每次模型请求都会记录触发方式、模型、字段类别与字符数（不记录正文）。')),
            ),
          ),

          h(SettingsGroup, { title: tr('提醒与休息'), summary: groupSummaries.reminders, defaultOpen: false },
            h(SwitchRow, {
              title: tr('夜间收工提醒'),
              desc: tr('设定时间后仍在活跃时提醒一次收工；每晚最多一次，窗口默认到次日 04:00。'),
              checked: draft.nightReminderEnabled,
              onChange: (v) => applyDraft({ nightReminderEnabled: v }),
            }),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(Field, {
                label: tr('开始时间'),
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.nightReminderTime, disabled: !draft.nightReminderEnabled,
                  onChange: (e) => applyDraft({ nightReminderTime: e.target.value || '23:00' }),
                }),
              }),
              h(Field, {
                label: tr('结束时间（次日）'),
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.nightReminderEnd, disabled: !draft.nightReminderEnabled,
                  onChange: (e) => applyDraft({ nightReminderEnd: e.target.value || '04:00' }),
                }),
              }),
            ),
            h(SwitchRow, {
              title: tr('连续使用提醒'),
              desc: tr('连续活跃达到设定分钟数时提醒起来活动；空闲或锁屏会重置计时，提醒后重新计数。'),
              checked: draft.workBreakReminderEnabled,
              onChange: (v) => applyDraft({ workBreakReminderEnabled: v }),
            }),
            h(Field, {
              label: tr('提醒间隔（分钟，20–180）'),
              control: h('input', {
                type: 'number', min: 20, max: 180, step: 5, className: 'dsh-h-input', style: { width: 96 },
                value: draft.workBreakMinutes, disabled: !draft.workBreakReminderEnabled,
                onChange: (e) => applyDraft({ workBreakMinutes: e.target.value === '' ? '' : Number(e.target.value) }),
              }),
              hint: tr('默认 50 分钟；空闲判定沿用采集器的空闲阈值（默认 5 分钟）。'),
            }),
            h(SwitchRow, {
              title: tr('报告生成后提醒'),
              desc: tr('每天自动生成的日报完成后发一条 Windows 通知；手动分析不通知。'),
              checked: draft.reportNotifyEnabled,
              onChange: (v) => applyDraft({ reportNotifyEnabled: v }),
            }),
            h(SwitchRow, {
              title: tr('提醒静音时段'),
              desc: tr('时段内不弹夜间/连续使用提醒；测试提醒与日报通知不受影响。'),
              checked: draft.reminderQuietHoursEnabled,
              onChange: (v) => applyDraft({ reminderQuietHoursEnabled: v }),
            }),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(Field, {
                label: tr('静音开始'),
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.reminderQuietStart, disabled: !draft.reminderQuietHoursEnabled,
                  onChange: (e) => applyDraft({ reminderQuietStart: e.target.value || '00:30' }),
                }),
              }),
              h(Field, {
                label: tr('静音结束'),
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.reminderQuietEnd, disabled: !draft.reminderQuietHoursEnabled,
                  onChange: (e) => applyDraft({ reminderQuietEnd: e.target.value || '07:00' }),
                }),
              }),
            ),
            h(Field, {
              label: tr('提醒静音应用（每行一个进程名，忽略大小写与 .exe；会议/演示时命中不弹提醒）'),
              control: h('textarea', {
                rows: 4, className: 'dsh-h-textarea', value: draft.reminderMuteAppsText, spellCheck: false,
                onChange: (e) => applyDraft({ reminderMuteAppsText: e.target.value }),
              }),
            }),
            h('div', { className: 'dsh-h-actions' },
              h(Button, {
                variant: 'quiet', onClick: props.onTestReminder,
                disabled: Boolean(props.reminderTesting) || !collectorAlive,
                title: collectorAlive ? '' : tr('采集器未运行或已暂停，无法发送测试提醒'),
              }, props.reminderTesting ? tr('发送中…') : tr('发送测试提醒')),
              mutedNow
                ? h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('off'), disabled: props.saving }, tr('取消静音'))
                : h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('hour'), disabled: props.saving }, tr('静音 1 小时')),
              !mutedNow ? h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('night'), disabled: props.saving }, tr('静音到明早 7 点')) : null,
              h('span', { className: 'dsh-h-faint' }, mutedNow ? tr('已静音至 ') + fmtDateTime(mutedUntil) : tr('未静音')),
            ),
            h('div', { className: 'dsh-h-faint' }, lastStateText),
            h('div', { className: 'dsh-h-faint' }, tr('提醒走 Windows 系统通知（托盘气泡），可能被专注助手 / 勿扰模式拦截；默认全部关闭。')),
          ),

          h(SettingsGroup, { title: tr('规则'), summary: groupSummaries.rules, defaultOpen: false },
            h('div', { className: 'dsh-h-actions', style: { gap: 6, marginBottom: 6 } },
              h('select', {
                className: 'dsh-h-select', style: { flex: '1 1 150px', minWidth: 0 }, value: ruleTemplate, 'aria-label': tr('规则模板'),
                onChange: (e) => setRuleTemplate(e.target.value),
              },
                h('option', { value: '' }, tr('选择常用规则模板…')),
                h('option', { value: 'proj_dev' }, tr('项目模板：开发')),
                h('option', { value: 'proj_docs' }, tr('项目模板：文档写作')),
                h('option', { value: 'proj_comms' }, tr('项目模板：沟通会议')),
                h('option', { value: 'privacy_finance' }, tr('隐私模板：金融标题脱敏')),
                h('option', { value: 'privacy_secrets' }, tr('隐私模板：密码/密钥标题脱敏')),
              ),
              h(Button, { variant: 'quiet', disabled: !ruleTemplate, onClick: applyRuleTemplate }, tr('填入规则草稿')),
            ),
            h('div', { className: 'dsh-h-faint', style: { fontSize: 11, marginBottom: 6 } }, tr('模板只填入下方 JSON 草稿，不会立即生效；请检查后点「保存设置」。')),
            h(Field, {
              label: tr('分类规则（JSON 数组；name 用 > 分层，regex 忽略大小写匹配应用名或标题，priority 可省略，private: true 不进 AI）'),
              control: h('textarea', {
                rows: 10,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.categoriesText,
                spellCheck: false,
                onChange: (e) => applyDraft({ categoriesText: e.target.value }),
              }),
              extra: h('div', { className: 'dsh-h-actions dsh-h-actions--tight' },
                h(Button, {
                  variant: 'quiet',
                  onClick: () => applyDraft({ categoriesText: JSON.stringify(Array.isArray(data.defaultCategories) ? data.defaultCategories : [], null, 2) }),
                }, tr('恢复内置默认分类')),
                h('span', { className: 'dsh-h-faint' }, tr('保存时校验正则；无效规则会被拒绝')),
              ),
            }),
            h(CategoryWorkbench, { data, draft, applyDraft }),
            h(Field, {
              label: tr('项目规则（JSON 数组）：{ name, regex, priority? }；匹配应用名或标题后归入该项目，未命中为「未归属项目」'),
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.projectRulesText,
                spellCheck: false,
                placeholder: tr('[{"name":"项目 Alpha","regex":"Alpha|alpha-project"}]'),
                onChange: (e) => applyDraft({ projectRulesText: e.target.value }),
              }),
              hint: tr('正则忽略大小写，分别匹配应用名与归一化后的窗口标题；多条命中按 priority（未写=0，后写优先）选择。归属在排除/隐私/别名之后计算，影响面板项目结构、每日快照/近 7 天趋势、行为画像、活动搜索与 AI 可见汇总（含「未归属项目」）；不改写 raw。无匹配时所有时间记在「未归属项目」。'),
            }),
            h(Field, {
              label: tr('应用别名（每行一条：原进程名 => 显示名；忽略大小写与 .exe；用于合并多个入口）'),
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea',
                value: draft.appAliasesText,
                spellCheck: false,
                placeholder: 'claude => Claude Code',
                onChange: (e) => applyDraft({ appAliasesText: e.target.value }),
              }),
              hint: tr('在排除/隐私规则之后应用：合并应用排行、片段、分类匹配、周报与 AI 可见应用统计；不改写 raw。示例：Claude CLI => Claude Code'),
            }),
            h(Field, {
              label: tr('排除的应用（每行一个进程名，忽略大小写与 .exe；命中不写入）'),
              control: h('textarea', {
                rows: 4,
                className: 'dsh-h-textarea',
                value: draft.excludeAppsText,
                spellCheck: false,
                onChange: (e) => applyDraft({ excludeAppsText: e.target.value }),
              }),
            }),
            h(Field, {
              label: tr('排除的窗口标题关键词（每行一个，子串匹配；命中不写入）'),
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea',
                value: draft.excludeTitleKeywordsText,
                spellCheck: false,
                onChange: (e) => applyDraft({ excludeTitleKeywordsText: e.target.value }),
              }),
            }),
            h(Field, {
              label: tr('隐私规则（JSON 数组）：{ pattern, field: "app" | "title", action: "drop" | "redact", replacement? }'),
              control: h('textarea', {
                rows: 4,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.privacyRulesText,
                spellCheck: false,
                onChange: (e) => applyDraft({ privacyRulesText: e.target.value }),
              }),
              hint: tr('drop = 整条不记录；redact = 把命中的字段替换为 replacement（默认「已隐藏」）并保留应用/时长。示例：[{"pattern":"银行|网银","field":"title","action":"redact","replacement":"[已隐藏]"}]。新规则对采集即时生效，也会在读聚合时重新过滤旧原始数据；磁盘上的旧 JSONL 文件要等保留期轮转或手动清理才会消失。'),
            }),
          ),

          h(SettingsGroup, { title: tr('数据管理'), summary: groupSummaries.data, defaultOpen: false },
            data.health ? h('div', { className: 'dsh-h-faint', style: { marginBottom: 8, lineHeight: 1.55 } },
              h('div', { style: { fontWeight: 600 } }, tr('运行自检') + '：' + (data.health.ok ? tr('正常') : tr('有提示') + '（' + data.health.warnings + '）')),
              (Array.isArray(data.health.checks) ? data.health.checks : []).map((c, i) => h('div', { key: 'health-' + c.id + '-' + i },
                (c.status === 'ok' ? '✓ ' : c.status === 'info' ? 'ℹ ' : '⚠ ') + String(c.detail || '')
              )),
            ) : null,
            h('div', { className: 'dsh-h-actions', style: { gap: 6, marginBottom: 6 } },
              h(Button, { variant: 'quiet', disabled: Boolean(props.updateBusy), onClick: props.onCheckUpdate }, props.updateBusy ? tr('检查中…') : tr('检查更新')),
              h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('仅在你点击时访问 npm registry；不会后台自动检查')),
              props.updateInfo ? h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } },
                props.updateInfo.updateAvailable ? tr('发现新版本 ') + props.updateInfo.latest + tr('（当前 ') + props.updateInfo.current + tr('）') : tr('已是最新版本 ') + (props.updateInfo.current || '')) : null,
            ),
            h('div', { className: 'dsh-h-faint' }, tr('原始记录 ') + (storage.rawFiles || 0) + tr(' 个文件 · ') + fmtBytes(storage.rawBytes) + tr('；日报 ') + (storage.reportFiles || 0) + tr(' 个 · ') + fmtBytes(storage.reportBytes) + tr('；每日快照 ') + (storage.snapshotDays || 0) + tr(' 天')),
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: () => props.onExport('settings'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'settings' ? tr('导出中…') : tr('导出设置 JSON')),
              h(Button, { variant: 'quiet', onClick: () => props.onExport('reports'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'reports' ? tr('导出中…') : tr('导出全部日报 JSON')),
              h(Button, { variant: 'quiet', onClick: () => props.onExport('reports-csv'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'reports-csv' ? tr('导出中…') : tr('导出日报 CSV 汇总')),
              h(Button, { variant: 'quiet', onClick: () => props.onExport('reports-md'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'reports-md' ? tr('导出中…') : tr('导出日报 Markdown')),
            ),
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: () => props.onExport('research'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'research' ? tr('导出中…') : tr('导出研究数据 JSON（匿名）')),
              h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, tr('每日 AI 可见汇总 + 处理后采样：应用/项目伪名、时间偏移秒、无标题；私有分类/未分类按 AI 口径排除；不含日报、实验、目标、自评等自由文本。')),
            ),
            h('div', { className: 'dsh-h-actions', style: { gap: 6, marginTop: 6 } },
              h('input', {
                type: 'password', className: 'dsh-h-input', style: { flex: '1 1 140px', minWidth: 0 }, placeholder: tr('备份口令（至少 8 位）'),
                'aria-label': tr('备份口令（至少 8 位）'), autoComplete: 'new-password',
                value: props.backupPass || '', onChange: (e) => props.onBackupPass(e.target.value),
              }),
              h(Button, { variant: 'quiet', onClick: props.onBackupExport, disabled: Boolean(props.backupBusy) }, props.backupBusy === 'export' ? tr('导出中…') : tr('导出加密备份')),
              h(Button, { variant: 'quiet', onClick: props.onBackupImport, disabled: Boolean(props.backupBusy) }, props.backupBusy === 'import' ? tr('导入中…') : tr('导入加密备份')),
            ),
            h('div', { className: 'dsh-h-faint', style: { fontSize: 11, marginTop: 4 } }, tr('AES-256-GCM 本地加密文件；包含设置覆盖/每日快照/目标/自评/实验/画像叙述/日报反馈，不含原始采样与标题。导入会覆盖同名文件，请先自行保留旧备份。')),
            h('div', { className: 'dsh-h-actions' },
              confirmClear === 'today'
                ? h(Button, { variant: 'danger', buttonRef: clearConfirmRef, onClick: () => { pendingClearFocusRef.current = 'today'; props.onClearRaw('today'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'today' ? tr('清理中…') : tr('再点一次确认删除今日原始记录'))
                : h(Button, { variant: 'quiet', buttonRef: (el) => { if (el) clearTriggerRefs.current.today = el; else delete clearTriggerRefs.current.today }, onClick: () => setConfirmClear('today'), disabled: Boolean(props.clearBusy) }, tr('删除今日原始记录')),
              confirmClear === 'all'
                ? h(Button, { variant: 'danger', buttonRef: clearConfirmRef, onClick: () => { pendingClearFocusRef.current = 'all'; props.onClearRaw('all'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'all' ? tr('清理中…') : tr('再点一次确认删除全部原始记录'))
                : h(Button, { variant: 'quiet', buttonRef: (el) => { if (el) clearTriggerRefs.current.all = el; else delete clearTriggerRefs.current.all }, onClick: () => setConfirmClear('all'), disabled: Boolean(props.clearBusy) }, tr('删除全部原始记录')),
              confirmClear ? h(Button, { variant: 'quiet', onClick: () => { pendingClearFocusRef.current = confirmClear; setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, tr('取消')) : null,
            ),
            h('div', { className: 'dsh-h-faint' }, tr('删除只针对 raw/YYYY-MM-DD.jsonl 原始采样；日报、每日快照、设置与提醒状态都不会被删除。删除不可撤销，需要点两次确认。')),
            h('div', { className: 'dsh-h-actions' },
              confirmDerived === 'all'
                ? h(Button, { variant: 'danger', onClick: () => { setConfirmDerived(''); props.onClearDerived() }, disabled: Boolean(props.derivedBusy) }, props.derivedBusy ? tr('派生数据清理中…') : tr('再点一次确认删除全部派生数据'))
                : h(Button, { variant: 'quiet', onClick: () => setConfirmDerived('all'), disabled: Boolean(props.derivedBusy) }, tr('删除全部派生数据（日报 / 快照 / 叙述 / 目标 / 自评 / 实验）')),
              confirmDerived ? h(Button, { variant: 'quiet', onClick: () => setConfirmDerived(''), disabled: Boolean(props.derivedBusy) }, tr('取消')) : null,
            ),
            h('div', { className: 'dsh-h-faint' }, tr('派生数据包括日报、每日快照、AI 画像叙述、目标、每周自评、小实验与日报分析状态；原始记录、设置与提醒状态不会被删除。删除不可撤销，需要点两次确认。')),
            h('div', { className: 'dsh-h-actions', style: { marginTop: 6 } },
              confirmClearAll
                ? h(Button, { variant: 'danger', disabled: props.clearAllBusy, onClick: () => { setConfirmClearAll(false); props.onClearAll() } }, props.clearAllBusy ? tr('清除中…') : tr('再点一次：清除全部本机数据并重置设置'))
                : h(Button, { variant: 'quiet', disabled: props.clearAllBusy, onClick: () => setConfirmClearAll(true) }, tr('彻底清除全部本机数据并重置设置')),
              confirmClearAll ? h(Button, { variant: 'quiet', onClick: () => setConfirmClearAll(false), disabled: props.clearAllBusy }, tr('取消')) : null,
            ),
            h('div', { className: 'dsh-h-faint' }, tr('彻底清除会：停止采集并移除开机自启、关闭 AI、删除全部原始记录/日报/快照/叙述/目标/自评/实验/对话反馈与外发日志，并把设置重置为本地安全默认。不可撤销；需要点两次确认。')),
          ),

          (diag.initError || diag.tickError || diag.syncError)
            ? h('div', { className: 'dsh-h-diag' }, [diag.initError ? tr('初始化：') + diag.initError : '', diag.tickError ? tr('调度：') + diag.tickError : '', diag.syncError ? tr('采集器：') + diag.syncError : ''].filter(Boolean).join(tr('；')))
            : null,
          (diag.routeOk === false && diag.routeReason && diag.routeReason !== 'not-run')
            ? h('div', { className: 'dsh-h-diag' }, tr('面板接口状态：') + diag.routeReason)
            : null,

          h('div', { className: 'dsh-h-actions', style: { paddingTop: 12 } },
            h(Button, { variant: 'primary', onClick: props.onSave, disabled: props.saving || !props.settingsDirty, title: props.saving ? tr('保存中…') : !props.settingsDirty ? tr('没有未保存的修改') : undefined }, props.saving ? tr('保存中…') : tr('保存设置')),
            h(Button, {
              onClick: () => { props.onRevert(props.settings); props.onClearMessages() },
              disabled: props.saving || !props.settingsDirty,
              title: props.saving ? tr('保存中…') : !props.settingsDirty ? tr('没有未保存的修改') : undefined,
            }, tr('撤销修改')),
            props.settingsDirty ? h('span', { className: 'dsh-h-faint' }, tr('有未保存的修改')) : null,
          ),
          props.notice ? h('div', { className: 'dsh-h-save-feedback is-ok' }, props.notice) : null,
          props.actionError ? h('div', { className: 'dsh-h-save-feedback is-error' }, props.actionError) : null,

          h('div', { className: 'dsh-h-foot', style: { paddingTop: 12 } },
            tr('所有原始记录只保存在这台电脑。不截屏、不记录按键、不读取剪贴板；生成日报时按上方「发给 AI 的标题档位」把聚合统计（以及脱敏标题或仅统计）交给 DSH 的模型服务；私有分类与勾选排除的未分类活动在送入 AI 前整体剔除。'),
            data.dataDir ? h('div', { className: 'dsh-h-foot-path', style: { marginTop: 3 } }, tr('数据目录：') + data.dataDir) : null,
          ),
        ) : h('div', { className: 'dsh-h-faint' }, tr('读取中…')),
      )
    }

    /* Memoized chart components: shallow prop comparison avoids re-rendering
     * expensive charts and hidden views on unrelated Panel state changes. */
    const MemoStatGrid = React.memo(StatGrid)
    const MemoRankBars = React.memo(RankBars)
    const MemoRhythmChart = React.memo(RhythmChart)
    const MemoWeeklyTrend = React.memo(WeeklyTrend)
    const MemoActivityLanesChart = React.memo(ActivityLanesChart)
    const MemoFocusBars = React.memo(FocusBars)
    const MemoBaselineCompareChart = React.memo(BaselineCompareChart)
    const MemoExperimentDots = React.memo(ExperimentDots)
    const MemoSelfReviewChart = React.memo(SelfReviewChart)
    const MemoWeekHeatmap = React.memo(WeekHeatmap)

    /* ---------------- panel ---------------- */

    function Panel() {
      useLang()
      const [view, setView] = useState('overview')
      const [visitedViews, setVisitedViews] = useState({ overview: true })
      const [selectedDate, setSelectedDate] = useState(null)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [actionError, setActionError] = useState('')
      const [notice, setNotice] = useState('')
      const [analyzing, setAnalyzing] = useState(false)
      const [feedbackBusy, setFeedbackBusy] = useState(false)
      const [saving, setSaving] = useState(false)
      const [onboardingBusy, setOnboardingBusy] = useState(false)
      const [onboardingError, setOnboardingError] = useState('')
      const [onboardingStep, setOnboardingStep] = useState(0)
      const [onboardingChoice, setOnboardingChoice] = useState('local')
      const [showOverviewMore, setShowOverviewMore] = useState(false)
      const [evidenceJump, setEvidenceJump] = useState(null)
      const [settingsRev, setSettingsRev] = useState(0)
      const [refreshRev, setRefreshRev] = useState(0)
      const [draft, setDraft] = useState(null)
      const [copied, setCopied] = useState(false)
      const [detailsOpen, setDetailsOpen] = useState(false)
      const [preview, setPreview] = useState(null)
      const [previewLoading, setPreviewLoading] = useState(false)
      const [previewError, setPreviewError] = useState('')
      const [reminderTesting, setReminderTesting] = useState(false)
      const [experimentBusy, setExperimentBusy] = useState(false)
      const [exportBusy, setExportBusy] = useState('')
      const [backupPass, setBackupPass] = useState('')
      const [backupBusy, setBackupBusy] = useState('')
      const [updateInfo, setUpdateInfo] = useState(null)
      const [updateBusy, setUpdateBusy] = useState(false)
      const [clearBusy, setClearBusy] = useState('')
      const [derivedBusy, setDerivedBusy] = useState(false)
      const [clearAllBusy, setClearAllBusy] = useState(false)
      const [searchQuery, setSearchQuery] = useState('')
      const [searchDays, setSearchDays] = useState(1)
      const [searchResults, setSearchResults] = useState(null)
      const [searchError, setSearchError] = useState('')
      const [searchBusy, setSearchBusy] = useState(false)
      const dateRef = useRef(null)
      const mountedRef = useRef(true)
      const loadedDateRef = useRef('')
      const loadSeqRef = useRef(0)
      const rootRef = useRef(null)
      const searchTokenRef = useRef(0)
      const searchAbortRef = useRef(null)
      const previewTokenRef = useRef(0)
      const previewAbortRef = useRef(null)
      const analyzeAbortRef = useRef(null)
      const reminderTimerRef = useRef(null)
      const copiedTimerRef = useRef(null)
      const revokeTimersRef = useRef([])
      dateRef.current = selectedDate

      function cancelSearchRequest() {
        searchTokenRef.current++
        if (searchAbortRef.current) {
          try { searchAbortRef.current.abort() } catch (e) { /* ignore */ }
          searchAbortRef.current = null
        }
      }
      function cancelPreviewRequest() {
        previewTokenRef.current++
        if (previewAbortRef.current) {
          try { previewAbortRef.current.abort() } catch (e) { /* ignore */ }
          previewAbortRef.current = null
        }
      }
      function scheduleRevoke(url) {
        const item = { url, timer: null }
        item.timer = setTimeout(() => {
          const idx = revokeTimersRef.current.indexOf(item)
          if (idx >= 0) revokeTimersRef.current.splice(idx, 1)
          try { URL.revokeObjectURL(url) } catch (ignore) { /* ignore */ }
        }, 60000)
        revokeTimersRef.current.push(item)
      }

      const load = useCallback(async (date) => {
        const seq = ++loadSeqRef.current
        const requested = date || null
        try {
          const res = await getOverview(requested || undefined)
          if (seq !== loadSeqRef.current || !mountedRef.current) return // a newer request already took over; drop stale response
          const current = dateRef.current || requested
          // The response must belong to the currently selected date; never let an old date overwrite it.
          if (current && (!res || res.date !== current)) return
          if (requested && (!res || res.date !== requested)) return
          setData(res)
          setLoadError('')
          loadedDateRef.current = res.date
          if (!dateRef.current) {
            dateRef.current = res.date
            setSelectedDate(res.date)
          }
        } catch (e) {
          if (seq !== loadSeqRef.current || !mountedRef.current) return
          setLoadError(String((e && e.message) || e))
        } finally {
          if (seq === loadSeqRef.current && mountedRef.current) setLoading(false)
        }
      }, [])

      useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
          loadSeqRef.current++
          searchTokenRef.current++
          previewTokenRef.current++
          for (const controller of [searchAbortRef.current, previewAbortRef.current, analyzeAbortRef.current]) {
            if (controller) { try { controller.abort() } catch (e) { /* ignore */ } }
          }
          searchAbortRef.current = null
          previewAbortRef.current = null
          analyzeAbortRef.current = null
          if (reminderTimerRef.current) { clearTimeout(reminderTimerRef.current); reminderTimerRef.current = null }
          if (copiedTimerRef.current) { clearTimeout(copiedTimerRef.current); copiedTimerRef.current = null }
          for (const item of revokeTimersRef.current) {
            clearTimeout(item.timer)
            try { URL.revokeObjectURL(item.url) } catch (e) { /* ignore */ }
          }
          revokeTimersRef.current = []
        }
      }, [])
      useEffect(() => { void load(null) }, [load])
      useEffect(() => {
        if (!selectedDate) return
        if (loadedDateRef.current === selectedDate) return
        void load(selectedDate)
      }, [selectedDate, load])
      useEffect(() => {
        if (data && draft === null) setDraft(pickDraft(data.settings))
      }, [data, draft])
      useEffect(() => {
        const t = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          if (!analyzing && !saving) void load(dateRef.current || undefined)
        }, 15000)
        return () => clearInterval(t)
      }, [load, analyzing, saving])
      useEffect(() => {
        cancelSearchRequest()
        cancelPreviewRequest()
        setPreview(null)
        setPreviewError('')
        setPreviewLoading(false)
        setSearchQuery('')
        setSearchResults(null)
        setSearchError('')
        setSearchBusy(false)
      }, [selectedDate])

      useEffect(() => {
        if (!notice) return undefined
        const t = setTimeout(() => setNotice(''), 5000)
        return () => clearTimeout(t)
      }, [notice])

      const flash = useCallback((msg) => {
        if (!mountedRef.current) return
        setNotice(msg)
        setActionError('')
      }, [])

      const goDate = useCallback((next) => {
        if (!next || dateRef.current === next) return
        dateRef.current = next
        loadSeqRef.current++
        setLoadError('')
        setNotice('')
        setActionError('')
        setSelectedDate(next)
      }, [])

      const currentDraft = React.useMemo(() => (data ? pickDraft(data.settings || {}) : null), [data])
      const settingsDirty = React.useMemo(
        () => Boolean(draft) && Boolean(currentDraft) && JSON.stringify(draft) !== JSON.stringify(currentDraft),
        [draft, currentDraft],
      )
      // Warn before a page/plugin unload would silently discard unsaved settings edits.
      useEffect(() => {
        if (!settingsDirty || typeof window === 'undefined') return undefined
        const onBeforeUnload = (event) => {
          event.preventDefault()
          event.returnValue = ''
          return ''
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
      }, [settingsDirty])

      function switchView(next) {
        setView(next)
        setVisitedViews((prev) => (prev[next] ? prev : Object.assign({}, prev, { [next]: true })))
        if (rootRef.current) { try { rootRef.current.scrollTop = 0 } catch (ignore) { /* ignore */ } }
      }

      function handleJumpEvidence(evidence) {
        setEvidenceJump(String(evidence || ''))
        switchView('overview')
      }

      async function handleAnalyze() {
        if (!data || analyzing) return
        const target = data.date
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        analyzeAbortRef.current = controller
        setAnalyzing(true); setActionError(''); setNotice('')
        try {
          await postJson('/analyze', { date: target, force: true, lang: I18N.lang }, Object.assign({ long: true }, controller ? { signal: controller.signal } : {}))
          if (!mountedRef.current) return
          flash(tr('日报已生成'))
          await load(dateRef.current || target)
        } catch (e) {
          if (!mountedRef.current || isAbortError(e)) return
          setActionError(String((e && e.message) || e))
          try { await load(dateRef.current || target) } catch (ignore) { /* ignore */ }
        } finally {
          if (analyzeAbortRef.current === controller) analyzeAbortRef.current = null
          if (mountedRef.current) setAnalyzing(false)
        }
      }

      async function sendReportFeedback(rating, reasons) {
        if (!data || feedbackBusy) return
        const target = data.date
        setFeedbackBusy(true); setActionError(''); setNotice('')
        try {
          await postJson('/report-feedback', { date: target, rating, reasons: Array.isArray(reasons) ? reasons : [] })
          if (!mountedRef.current) return
          flash(tr('感谢反馈：仅保存在本机，不会自动上传'))
          await load(dateRef.current || target)
        } catch (e) {
          if (!mountedRef.current) return
          setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setFeedbackBusy(false)
        }
      }

      async function handleSaveSettings() {
        if (!draft || saving) return
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', {
            enabled: Boolean(draft.enabled),
            autoStart: Boolean(draft.autoStart),
            autoAnalyze: Boolean(draft.autoAnalyze),
            aiEnabled: Boolean(draft.aiEnabled),
            onboardingDone: Boolean(draft.onboardingDone),
            analysisTime: draft.analysisTime,
            redactLocalReports: Boolean(draft.redactLocalReports),
            excludeApps: splitLines(draft.excludeAppsText),
            excludeTitleKeywords: splitLines(draft.excludeTitleKeywordsText),
            categories: parseJsonArrayText(draft.categoriesText, tr('分类规则')),
            privacyRules: parseJsonArrayText(draft.privacyRulesText, tr('隐私规则')),
            aiTitleMode: draft.aiTitleMode,
            aiExcludeUncategorized: Boolean(draft.aiExcludeUncategorized),
            nightReminderEnabled: Boolean(draft.nightReminderEnabled),
            nightReminderTime: draft.nightReminderTime,
            nightReminderEnd: draft.nightReminderEnd,
            workBreakReminderEnabled: Boolean(draft.workBreakReminderEnabled),
            workBreakMinutes: Number(draft.workBreakMinutes),
            reminderQuietHoursEnabled: Boolean(draft.reminderQuietHoursEnabled),
            reminderQuietStart: draft.reminderQuietStart,
            reminderQuietEnd: draft.reminderQuietEnd,
            reminderMuteApps: splitLines(draft.reminderMuteAppsText),
            reminderMutedUntil: Number(draft.reminderMutedUntil) || 0,
            reportNotifyEnabled: Boolean(draft.reportNotifyEnabled),
            pauseUntil: Number(draft.pauseUntil) || 0,
            appAliases: parseAppAliasesText(draft.appAliasesText),
            projectRules: parseJsonArrayText(draft.projectRulesText, tr('项目规则')),
            agentToolsEnabled: Boolean(draft.agentToolsEnabled),
          })
          if (!mountedRef.current) return
          setDraft(pickDraft(res.settings))
          cancelPreviewRequest()
          setPreview(null)
          setPreviewError('')
          setSettingsRev((k) => k + 1)
          flash(res.settings.enabled ? tr('设置已保存，采集已开启') : tr('设置已保存，采集已暂停'))
          await load(dateRef.current || (data && data.date) || undefined)
        } catch (e) {
          if (!mountedRef.current) return
          setActionError(String((e && e.message) || e))
          try { await load(dateRef.current || (data && data.date) || undefined) } catch (ignore) { /* ignore */ }
        } finally {
          if (mountedRef.current) setSaving(false)
        }
      }

      async function completeOnboarding(preset) {
        if (onboardingBusy) return
        setOnboardingBusy(true); setOnboardingError('')
        const local = { enabled: true, autoStart: false, autoAnalyze: false, aiEnabled: false, aiTitleMode: 'redacted', agentToolsEnabled: false, onboardingDone: true }
        const redacted = { enabled: true, autoStart: true, autoAnalyze: true, aiEnabled: true, aiTitleMode: 'redacted', agentToolsEnabled: false, onboardingDone: true }
        const statsOnly = { enabled: true, autoStart: true, autoAnalyze: true, aiEnabled: true, aiTitleMode: 'none', agentToolsEnabled: false, onboardingDone: true }
        const patch = preset === 'redacted' ? redacted : preset === 'stats' ? statsOnly : local
        try {
          const res = await postJson('/settings', patch)
          if (!mountedRef.current) return
          setDraft(pickDraft(res.settings))
          setData((prev) => prev ? Object.assign({}, prev, { settings: res.settings, collector: Object.assign({}, prev.collector || {}, { sync: res.collector && res.collector.sync }) }) : prev)
          flash(preset === 'local' ? tr('已选择仅本地记录：不会调用 AI') : preset === 'redacted' ? tr('已启用 AI 日报（脱敏标题）') : tr('已启用 AI 日报（仅统计，不发送标题）'))
          await load(dateRef.current || (data && data.date) || undefined)
        } catch (e) {
          if (!mountedRef.current) return
          setOnboardingError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setOnboardingBusy(false)
        }
      }

      async function handleTestReminder() {
        if (!data || reminderTesting) return
        setReminderTesting(true); setActionError(''); setNotice('')
        try {
          await postJson('/reminders/test', {})
          if (!mountedRef.current) return
          flash(tr('测试提醒已排队，最多约 5 秒后出现；若没看到，请检查 Windows 通知 / 专注助手设置'))
          if (reminderTimerRef.current) clearTimeout(reminderTimerRef.current)
          reminderTimerRef.current = setTimeout(() => {
            reminderTimerRef.current = null
            if (mountedRef.current) void load(dateRef.current || undefined)
          }, 7000)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setReminderTesting(false)
        }
      }

      async function handleAdoptExperiment(text) {
        if (!data || experimentBusy) return
        setExperimentBusy(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/experiments/adopt', { text, sourceDate: data.date })
          if (!mountedRef.current) return
          flash(res.duplicate ? tr('这个小实验已经采纳过了') : tr('已设为小实验，次日会提醒你反馈'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setExperimentBusy(false)
        }
      }

      async function handleResolveExperiment(id, result) {
        if (!data || experimentBusy) return
        setExperimentBusy(true); setActionError(''); setNotice('')
        try {
          await postJson('/experiments/resolve', { id, result })
          if (!mountedRef.current) return
          flash(result === 'tried' ? tr('已记录：试了') : result === 'skipped' ? tr('已记录：没试') : tr('已改到明天'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setExperimentBusy(false)
        }
      }

      async function handlePauseCollection(minutes) {
        if (!data || saving) return
        const until = minutes > 0 ? Date.now() + Number(minutes) * 60000 : 0
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', { pauseUntil: until })
          if (!mountedRef.current) return
          setDraft((prev) => prev ? Object.assign({}, prev, { pauseUntil: res.settings.pauseUntil }) : pickDraft(res.settings))
          flash(until > 0 ? tr('采集已临时暂停至 ') + fmtDateTime(until) + tr('，到时自动恢复') : tr('已恢复采集'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (!mountedRef.current) return
          setActionError(String((e && e.message) || e))
          try { await load(dateRef.current || data.date) } catch (ignore) { /* ignore */ }
        } finally {
          if (mountedRef.current) setSaving(false)
        }
      }

      async function handleExport(kind) {
        if (!data || exportBusy) return
        setExportBusy(kind); setActionError(''); setNotice('')
        try {
          const res = await request('/data/export?kind=' + encodeURIComponent(kind), { timeoutMs: 120000 })
          if (!mountedRef.current) return
          const textExport = kind === 'reports-csv' || kind === 'reports-md'
          const blob = textExport ? new Blob([String(res.content || '')], { type: res.contentType || 'text/plain; charset=utf-8' }) : new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' })
          if (!URL.createObjectURL) throw new Error(tr('当前环境不支持下载'))
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = textExport ? (res.filename || ('dsh-daylens-reports.' + (kind === 'reports-csv' ? 'csv' : 'md'))) : 'dsh-habit-' + (kind === 'reports' ? 'reports' : kind === 'research' ? 'research-export' : 'settings') + '-' + (data.today || data.date || '') + '.json'
          document.body.appendChild(a)
          a.click()
          a.remove()
          scheduleRevoke(url)
          flash(kind === 'reports' ? tr('已开始下载全部日报 JSON（共 ') + (res.count || 0) + tr(' 份）') : kind === 'research' ? tr('已开始下载匿名研究数据 JSON（含处理后采样）') : kind === 'reports-csv' ? tr('已开始下载日报 CSV 汇总（共 ') + (res.count || 0) + tr(' 份）') : kind === 'reports-md' ? tr('已开始下载日报 Markdown（共 ') + (res.count || 0) + tr(' 份）') : tr('已开始下载设置 JSON'))
        } catch (e) {
          if (mountedRef.current) setActionError(tr('导出失败：') + String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setExportBusy('')
        }
      }

      async function handleBackupExport() {
        if (!data || backupBusy) return
        if (String(backupPass || '').length < 8) { setActionError(tr('备份口令至少 8 个字符')); return }
        setBackupBusy('export'); setActionError(''); setNotice('')
        try {
          const res = await postJson('/data/backup-export', { passphrase: backupPass })
          if (!mountedRef.current) return
          const blob = new Blob([JSON.stringify(res.backup, null, 2)], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = res.filename || 'dsh-daylens-backup.json'
          document.body.appendChild(a)
          a.click()
          a.remove()
          scheduleRevoke(url)
          flash(tr('已开始下载加密备份（不含原始采样）'))
        } catch (e) {
          if (mountedRef.current) setActionError(tr('备份失败：') + String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setBackupBusy('')
        }
      }

      function handleBackupImport() {
        if (!data || backupBusy) return
        if (String(backupPass || '').length < 8) { setActionError(tr('备份口令至少 8 个字符')); return }
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json,application/json'
        input.onchange = async () => {
          const file = input.files && input.files[0]
          if (!file) return
          setBackupBusy('import'); setActionError(''); setNotice('')
          try {
            const parsed = JSON.parse(await file.text())
            const res = await postJson('/data/backup-import', { passphrase: backupPass, backup: parsed })
            if (!mountedRef.current) return
            flash(tr('备份已导入，已恢复 ') + (res.restored ? res.restored.length : 0) + tr(' 个文件；刷新或重启后生效'))
            await load(dateRef.current || (data && data.date) || undefined)
          } catch (e) {
            if (mountedRef.current) setActionError(tr('导入失败：') + String((e && e.message) || e))
          } finally {
            if (mountedRef.current) setBackupBusy('')
          }
        }
        input.click()
      }

      async function handleCheckUpdate() {
        if (updateBusy) return
        setUpdateBusy(true); setActionError(''); setNotice('')
        try {
          const res = await request('/version-check', { timeoutMs: 12000 })
          if (mountedRef.current) setUpdateInfo(res)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setUpdateBusy(false)
        }
      }

      async function handleClearRaw(scope) {
        if (!data || clearBusy) return
        setClearBusy(scope); setActionError(''); setNotice('')
        try {
          const res = await postJson('/data/clear-raw', { scope })
          if (!mountedRef.current) return
          flash(res.count > 0 ? tr('已删除 ') + res.count + tr(' 个原始记录文件（日报 / 快照 / 设置保留）') : tr('没有可删除的原始记录'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setClearBusy('')
        }
      }

      async function handleClearDerived() {
        if (!data || derivedBusy) return
        setDerivedBusy(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/data/clear-derived', { scope: 'all' })
          if (!mountedRef.current) return
          flash(res.count > 0 ? tr('已删除 ') + res.count + tr(' 项派生数据') : tr('没有可删除的派生数据'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setDerivedBusy(false)
        }
      }

      async function handleClearAllData() {
        if (clearAllBusy) return
        setClearAllBusy(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/data/clear-all', {})
          if (!mountedRef.current) return
          setDraft(null)
          flash(res.note || tr('已彻底清除本机数据并重置设置'))
          await load(dateRef.current || (data && data.date) || undefined)
        } catch (e) {
          if (mountedRef.current) setActionError(String((e && e.message) || e))
        } finally {
          if (mountedRef.current) setClearAllBusy(false)
        }
      }

      async function handleMuteReminders(kind) {
        if (!data || saving) return
        let until = 0
        if (kind === 'hour') until = Date.now() + 3600000
        else if (kind === 'night') {
          const t = new Date()
          t.setHours(7, 0, 0, 0)
          if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1)
          until = t.getTime()
        }
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', { reminderMutedUntil: until })
          if (!mountedRef.current) return
          setDraft((prev) => prev ? Object.assign({}, prev, { reminderMutedUntil: res.settings.reminderMutedUntil }) : pickDraft(res.settings))
          flash(until > 0 ? tr('提醒已静音至 ') + fmtDateTime(until) + tr('，可随时取消') : tr('已取消提醒静音'))
          await load(dateRef.current || data.date)
        } catch (e) {
          if (!mountedRef.current) return
          setActionError(String((e && e.message) || e))
          try { await load(dateRef.current || data.date) } catch (ignore) { /* ignore */ }
        } finally {
          if (mountedRef.current) setSaving(false)
        }
      }

      async function handleSearch(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (!data || searchBusy) return
        const q = String(searchQuery || '').trim()
        if (!q) { setSearchResults(null); setSearchError(''); return }
        const targetDate = dateRef.current || data.date
        cancelSearchRequest()
        const token = searchTokenRef.current
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        searchAbortRef.current = controller
        setSearchBusy(true); setSearchError('')
        try {
          const res = await request('/search?date=' + encodeURIComponent(targetDate) + '&q=' + encodeURIComponent(q) + '&days=' + encodeURIComponent(String(searchDays || 1)), controller ? { signal: controller.signal } : undefined)
          if (token !== searchTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          setSearchResults(res)
        } catch (e) {
          if (isAbortError(e) || token !== searchTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          setSearchResults(null); setSearchError(String((e && e.message) || e))
        } finally {
          if (token === searchTokenRef.current && mountedRef.current) {
            searchAbortRef.current = null
            setSearchBusy(false)
          }
        }
      }

      async function loadPreview() {
        if (!data || previewLoading) return
        const targetDate = dateRef.current || data.date
        cancelPreviewRequest()
        const token = previewTokenRef.current
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        previewAbortRef.current = controller
        setPreviewLoading(true); setPreviewError('')
        try {
          const res = await request('/preview?date=' + encodeURIComponent(targetDate), controller ? { signal: controller.signal } : undefined)
          if (token !== previewTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          if (res && res.date && res.date !== targetDate) return
          setPreview(res)
        } catch (e) {
          if (isAbortError(e) || token !== previewTokenRef.current || !mountedRef.current || dateRef.current !== targetDate) return
          setPreview(null)
          setPreviewError(String((e && e.message) || e))
        } finally {
          if (token === previewTokenRef.current && mountedRef.current) {
            previewAbortRef.current = null
            setPreviewLoading(false)
          }
        }
      }

      // The AI view's baseline chart and the privacy preview share one `/preview` payload:
      // once AI is visited, load it once; date changes / settings saves clear it and re-trigger.
      useEffect(() => {
        if (!visitedViews.ai || !data) return undefined
        if (preview || previewLoading || previewError) return undefined
        void loadPreview()
        return undefined
      }, [visitedViews.ai, data && data.date, preview, previewLoading, previewError])

      async function handleCopy() {
        try {
          const md = data && data.report && data.report.markdown
          if (!md) return
          await writeClipboardText(md)
          if (!mountedRef.current) return
          setCopied(true)
          if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
          copiedTimerRef.current = setTimeout(() => {
            copiedTimerRef.current = null
            if (mountedRef.current) setCopied(false)
          }, 1600)
        } catch (e) {
          if (mountedRef.current) setActionError(tr('复制失败：') + String((e && e.message) || e))
        }
      }

      const styleTag = h('style', { dangerouslySetInnerHTML: { __html: CSS } })

      if (!data) {
        return h('div', { className: ROOT_CLASS },
          styleTag,
          h('div', { className: 'dsh-h-header' },
            h('div', { className: 'dsh-h-brand' },
              h('span', { className: 'dsh-h-mark' }, h(HabitIcon, { size: 26 })),
              h('h2', { className: 'dsh-h-title' }, tr('时镜')),
            ),
          ),
          loadError
            ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { marginTop: 12 } }, loadError)
            : h('div', { className: 'dsh-h-faint', style: { marginTop: 12 } }, loading ? tr('读取中…') : tr('暂无数据')),
          loadError ? h('div', { className: 'dsh-h-actions', style: { marginTop: 10 } }, h(Button, { onClick: () => { setLoading(true); void load(null) } }, tr('重试'))) : null,
        )
      }

      const agg = data.aggregation || {}
      const settings = data.settings || {}
      const reportData = data.report
      const analysis = data.analysis || {}
      const status = collectorStatus(data)
      const effectiveDate = selectedDate || data.date
      const pendingDate = Boolean(selectedDate && data.date !== selectedDate)
      const dates = Array.isArray(data.dates) && data.dates.length ? data.dates.slice() : [data.today]
      if (effectiveDate && !dates.includes(effectiveDate)) dates.push(effectiveDate)
      dates.sort()
      const minDate = dates[0] || ''
      const liveError = analysis.status === 'error' && analysis.error ? analysis.error : ''
      const hasEnough = Number(agg.activeMs) >= 60000
      const applyDraft = (patch) => setDraft(Object.assign({}, draft, patch))
      const diag = data.diagnostics || {}
      const pausedNow = Number(settings.pauseUntil) > (Number(data.now) || Date.now())

      const dueCount = data.experiments && Array.isArray(data.experiments.due) ? data.experiments.due.length : 0
      const tabs = [
        { key: 'overview', label: tr('概览'), badge: dueCount > 0 ? String(dueCount) : '' },
        { key: 'ai', label: tr('AI 日报'), badge: analyzing ? '…' : (liveError ? '!' : '') },
        { key: 'portrait', label: tr('画像'), badge: '' },
        { key: 'settings', label: tr('设置'), badge: settingsDirty ? '•' : '' },
      ]
      return h('div', { className: ROOT_CLASS, ref: rootRef },
        styleTag,
        h('div', { className: 'dsh-h-head-wrap' },
          h(Header, {
            status,
            onRefresh: () => {
              setActionError(''); setLoadError('')
              setRefreshRev((k) => k + 1)
              void load(dateRef.current || data.date)
            },
          }),
          h(DateBar, {
            date: effectiveDate,
            today: data.today,
            dates,
            minDate,
            pending: pendingDate,
            onPrev: () => {
              const cur = dateRef.current || data.date
              if (!cur) return
              const next = addDayKey(cur, -1)
              if (minDate && next < minDate) return
              goDate(next)
            },
            onNext: () => {
              const cur = dateRef.current || data.date
              if (!cur) return
              const next = addDayKey(cur, 1)
              if (next > data.today) return
              goDate(next)
            },
            onPick: (value) => goDate(value),
            onToday: () => goDate(data.today),
          }),
          pausedNow ? h('div', { className: 'dsh-h-banner', style: { marginTop: 10, borderColor: 'var(--dsh-h-warn)' } }, tr('采集临时暂停至 ') + fmtDateTime(settings.pauseUntil) + tr('（不写原始记录、自动提醒暂停；到时自动恢复）')) : null,
          loadError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', role: 'alert', style: { marginTop: 10 } }, tr('刷新失败：') + loadError) : null,
          actionError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', role: 'alert', style: { marginTop: 10 } }, actionError) : null,
          notice ? h('div', { className: 'dsh-h-banner', role: 'status', 'aria-live': 'polite', style: { marginTop: 10 } }, notice) : null,
          settings.onboardingDone !== true ? h('div', { className: 'dsh-h-onboard', role: 'region', 'aria-label': tr('首次使用设置') },
            h('div', { className: 'dsh-h-onboard-title' }, tr('首次使用设置') + ' · ' + (onboardingStep + 1) + '/3'),
            onboardingStep === 0 ? h('div', null,
              h('div', { style: { fontSize: 12.5, fontWeight: 700, marginTop: 6 } }, tr('欢迎使用时镜 · 先了解两件事')),
              h('div', { className: 'dsh-h-faint', style: { marginTop: 4, lineHeight: 1.55 } }, tr('1）只记录前台窗口的应用名、标题、时长与空闲，不截屏、不记录按键、不读剪贴板。2）数据默认保存在本机；AI 解读是可选功能，未选择前不会自动把数据交给 AI。')),
              h('div', { className: 'dsh-h-actions', style: { marginTop: 8 } },
                h(Button, { variant: 'primary', onClick: () => setOnboardingStep(1) }, tr('下一步：选择隐私方式')),
                h(Button, { variant: 'quiet', disabled: onboardingBusy, onClick: () => completeOnboarding('local') }, tr('先跳过（仅本地记录）')),
              ),
            ) : null,
            onboardingStep === 1 ? h('div', null,
              h('div', { style: { fontSize: 12.5, fontWeight: 700, marginTop: 6 } }, tr('选择一种开始方式（之后可随时在设置里修改）')),
              h('div', { className: 'dsh-h-onboard-options' },
                [['local', '仅本地记录', '不调用 AI；后台采集默认不自启，纯本地统计与提醒可用。'],
                 ['redacted', '脱敏 AI 日报', '每天 22:00 自动生成日报；发送聚合统计 + 脱敏标题，开启开机自启。'],
                 ['stats', 'AI 仅统计（不发标题）', '每天 22:00 自动生成日报；只发聚合统计，不发送任何窗口标题。']].map(([key, title, desc]) => h('button', {
                  key: 'ob-' + key, type: 'button', className: 'dsh-h-onboard-opt' + (onboardingChoice === key ? ' is-selected' : ''), disabled: onboardingBusy, onClick: () => setOnboardingChoice(key),
                }, h('strong', null, tr(title)), h('span', null, tr(desc)))),
              ),
              h('div', { className: 'dsh-h-actions', style: { marginTop: 8 } },
                h(Button, { variant: 'quiet', onClick: () => setOnboardingStep(0) }, tr('上一步')),
                h(Button, { variant: 'primary', onClick: () => setOnboardingStep(2) }, tr('下一步：确认开始')),
              ),
            ) : null,
            onboardingStep === 2 ? h('div', null,
              h('div', { style: { fontSize: 12.5, fontWeight: 700, marginTop: 6 } }, tr('确认开始方式')),
              h('div', { className: 'dsh-h-faint', style: { marginTop: 4, lineHeight: 1.55 } },
                (onboardingChoice === 'local' ? tr('仅本地记录：不调用 AI、不自动开启开机自启；本地统计与提醒可用。')
                  : onboardingChoice === 'redacted' ? tr('脱敏 AI 日报：每天 22:00 自动生成日报，发送聚合统计 + 脱敏窗口标题，并开启开机自启。')
                    : tr('AI 仅统计（不发标题）：每天 22:00 自动生成日报，只发送聚合统计，不发送任何窗口标题，并开启开机自启。'))),
              h('div', { className: 'dsh-h-actions', style: { marginTop: 8 } },
                h(Button, { variant: 'quiet', onClick: () => setOnboardingStep(1), disabled: onboardingBusy }, tr('上一步')),
                h(Button, { variant: 'primary', onClick: () => completeOnboarding(onboardingChoice), disabled: onboardingBusy }, onboardingBusy ? tr('保存中…') : tr('完成并开始')),
              ),
            ) : null,
            onboardingError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', role: 'alert', style: { marginTop: 8 } }, tr('保存失败：') + onboardingError) : null,
          ) : null,
          h('div', { className: 'dsh-h-tabs', role: 'group', 'aria-label': tr('时镜视图切换') }, tabs.map((t) => h('button', {
            key: 'tab-' + t.key, type: 'button', className: 'dsh-h-tab' + (view === t.key ? ' is-active' : ''),
            'aria-pressed': view === t.key ? 'true' : 'false', onClick: () => switchView(t.key),
          }, h('span', null, t.label), t.badge ? h('span', { className: 'dsh-h-tab-badge' }, t.badge) : null))),
        ),

        visitedViews.overview ? h('div', { className: 'dsh-h-view', 'data-view': 'overview', style: { display: view === 'overview' ? 'flex' : 'none' } },
          evidenceJump ? h('div', { className: 'dsh-h-banner', role: 'status', style: { display: 'flex', gap: 6, alignItems: 'flex-start', justifyContent: 'space-between' } },
            h('div', null, tr('日报证据（本地核对）：') + evidenceJump),
            h(Button, { variant: 'quiet', onClick: () => setEvidenceJump(null) }, tr('关闭')),
          ) : null,
          h(MemoStatGrid, { agg, lang: I18N.lang }),
          !(Number(agg.activeMs) > 0) ? h('div', { className: 'dsh-h-card', 'data-demo': 'true', style: { borderStyle: 'dashed' } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 } },
              h('span', { className: 'dsh-h-tab-badge', style: { background: 'var(--dsh-h-brand)', color: 'var(--dsh-h-on-brand)' } }, tr('示例')),
              h('strong', { style: { fontSize: 12 } }, tr('这里以后会显示你的时间节律')),
            ),
            h('div', { className: 'dsh-h-faint', style: { lineHeight: 1.55 } }, tr('示例：09:00–11:30 写代码 · 14:00–15:00 会议 · 16:00 浏览资料。这只是示例，不是你的数据；开始采集后会自动替换为真实统计，示例不会写入快照。')),
          ) : null,
          h('div', { className: 'dsh-h-card' },
            h(MemoRhythmChart, {
              lang: I18N.lang,
              mode: 'day', hours: agg.hourly || [],
              nowHour: data.date === data.today && data.now ? new Date(data.now).getHours() : null,
              title: tr('今日节律 · 24 小时'), ariaLabel: tr('今日节律图：每小时活跃、空闲与切换'),
              footnote: tr('柱高 = 记录到的活跃 + 空闲时长（空白 = 无记录，不估算）；夜间列有浅底色；悬停/聚焦/点按柱子查看每小时明细。'),
            }),
          ),
          h(ExperimentCard, {
            experiments: data.experiments, today: data.today,
            onResolve: handleResolveExperiment, busy: experimentBusy,
          }),
          h('div', { className: 'dsh-h-actions', style: { marginTop: 8 } },
            h(Button, { variant: 'quiet', onClick: () => setShowOverviewMore((v) => !v) }, showOverviewMore ? tr('收起更多分析') : tr('展开更多分析（趋势 / 分布 / 时间线 / 搜索）')),
          ),
          showOverviewMore ? h(React.Fragment, null,
          h(MemoWeeklyTrend, {
            weekly: data.weekly, selectedDate: effectiveDate,
            onSelectDate: goDate,
            lang: I18N.lang,
          }),
          data.weeklyReview ? h('div', { className: 'dsh-h-card' },
            h('div', { style: { fontWeight: 700, fontSize: 12, marginBottom: 4 } }, tr('本周复盘 · 本地确定性摘要')),
            h('div', { className: 'dsh-h-faint', style: { lineHeight: 1.55 } }, data.weeklyReview.text),
            data.weeklyReview.experiments && data.weeklyReview.experiments.resolved && data.weeklyReview.experiments.resolved.length > 0
              ? h('div', { style: { marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3 } }, data.weeklyReview.experiments.resolved.map((it, i) => h('div', { key: 'wr-exp-' + i, className: 'dsh-h-faint' }, (it.result === 'tried' ? tr('试了：') : tr('跳过：')) + it.text)))
              : null,
          ) : null,
          h(DistributionCard, { agg }),
          h(MemoActivityLanesChart, { agg, date: data.date, today: data.today, now: data.now, lang: I18N.lang }),
          h(MemoFocusBars, { agg, lang: I18N.lang }),
          h(Section, { title: tr('搜索活动'), meta: tr('仅本机 · 不调用 AI') },
            h('form', { className: 'dsh-h-actions', onSubmit: handleSearch, style: { gap: 6 } },
              h('select', {
                className: 'dsh-h-select', style: { width: 92, flex: 'none' }, value: String(searchDays), 'aria-label': tr('搜索范围'),
                onChange: (e) => setSearchDays(Number(e.target.value) || 1),
              },
                h('option', { value: '1' }, tr('当前日期')),
                h('option', { value: '7' }, tr('近 7 天')),
                h('option', { value: '14' }, tr('近 14 天')),
                h('option', { value: '30' }, tr('近 30 天')),
              ),
              h('input', {
                type: 'search', className: 'dsh-h-input', style: { flex: '1 1 160px', minWidth: 0 },
                placeholder: tr('搜索应用或标题关键词（例如 代码）'), value: searchQuery,
                'aria-label': tr('搜索活动'), onChange: (e) => setSearchQuery(e.target.value),
              }),
              h('button', { type: 'submit', className: 'dsh-h-btn', disabled: searchBusy || !String(searchQuery || '').trim(), title: !String(searchQuery || '').trim() ? tr('请输入搜索关键词') : undefined }, searchBusy ? tr('搜索中…') : tr('搜索')),
            ),
            searchError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, tr('搜索失败：') + searchError) : null,
            searchResults ? (searchResults.matches.length === 0
              ? h('div', { className: 'dsh-h-faint' }, tr('没有匹配的活动（已被排除或被隐私规则 drop 的内容不会被搜到）。'))
              : h('div', null,
                  h('div', { className: 'dsh-h-faint' }, tr('匹配 ') + searchResults.totalMatches + tr(' 段 · 共约 ') + fmtDur(searchResults.totalActiveMs) + (searchResults.totalMatches > searchResults.matches.length ? tr(' · 显示前 ') + searchResults.matches.length + tr(' 段') : '')),
                  h('div', { className: 'dsh-h-segs', style: { marginTop: 6 } }, searchResults.matches.map((m, i) => h('div', { key: 'sr-' + m.start + '-' + i, className: 'dsh-h-seg' },
                    h('div', { className: 'dsh-h-seg-time' }, (searchDays > 1 && m.date ? m.date + ' ' : '') + fmtClock(m.start) + '–' + fmtClock(m.end)),
                    h('div', { className: 'dsh-h-seg-body' },
                      h('div', { className: 'dsh-h-seg-head' },
                        h('span', { className: 'dsh-h-seg-app', title: m.app }, m.app),
                        m.project && m.project !== '未归属项目' ? h('span', { className: 'dsh-h-faint', style: { fontSize: 11, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: m.project }, '· ' + trData(m.project)) : null,
                        h('span', { className: 'dsh-h-seg-dur' }, fmtDur(m.activeMs)),
                      ),
                      m.title ? h('div', { className: 'dsh-h-seg-title', title: m.title }, m.title) : null,
                    ),
                  ))),
                ))
              : h('div', { className: 'dsh-h-faint' }, tr('搜索当前日期（') + data.date + tr('）的应用名或窗口标题；只在本地匹配，不调用 AI，结果不会写盘。')),
          ),
          ) : null,
        ) : null,

        visitedViews.ai ? h('div', { className: 'dsh-h-view', 'data-view': 'ai', style: { display: view === 'ai' ? 'flex' : 'none' } },
          h(ReportSection, {
            data, settings, reportData, analyzing, hasEnough, liveError,
            onAnalyze: handleAnalyze, detailsOpen,
            onToggleDetails: (e) => setDetailsOpen(Boolean(e.currentTarget && e.currentTarget.open)),
            onCopy: handleCopy, copied, experiments: data.experiments,
            onAdoptExperiment: handleAdoptExperiment, experimentBusy,
            preview, previewLoading, previewError, onOpenPreview: loadPreview, onReloadPreview: loadPreview,
            onJumpEvidence: handleJumpEvidence,
          }),
          data.report ? h(Section, { title: tr('这份日报对你有用吗？'), meta: tr('仅本地保存 · 不上传') },
            h('div', { className: 'dsh-h-actions', style: { gap: 6 } },
              h(Button, { variant: data.reportFeedback && data.reportFeedback.rating === 'useful' ? undefined : 'quiet', disabled: feedbackBusy, onClick: () => sendReportFeedback('useful', []) }, tr('有用')),
              h(Button, { variant: data.reportFeedback && data.reportFeedback.rating === 'not_useful' ? undefined : 'quiet', disabled: feedbackBusy, onClick: () => sendReportFeedback('not_useful', (data.reportFeedback && data.reportFeedback.reasons) || []) }, tr('没用')),
            ),
            data.reportFeedback && data.reportFeedback.rating === 'not_useful' ? h('div', { className: 'dsh-h-actions', style: { gap: 5, marginTop: 6 } },
              [['inaccurate', '不准确'], ['no_evidence', '无证据'], ['too_generic', '太泛'], ['repetitive', '重复'], ['offensive', '冒犯']].map(([key, label]) => {
                const selected = Array.isArray(data.reportFeedback.reasons) && data.reportFeedback.reasons.includes(key)
                return h(Button, { key: 'fb-' + key, variant: selected ? undefined : 'quiet', disabled: feedbackBusy, onClick: () => {
                  const cur = Array.isArray(data.reportFeedback.reasons) ? data.reportFeedback.reasons : []
                  const next = selected ? cur.filter((x) => x !== key) : cur.concat(key)
                  void sendReportFeedback('not_useful', next)
                } }, tr(label))
              }),
            ) : null,
            data.reportFeedback ? h('div', { className: 'dsh-h-faint', style: { marginTop: 6 } }, tr('已记录本地反馈：') + (data.reportFeedback.rating === 'useful' ? tr('有用') : tr('没用')) + (Array.isArray(data.reportFeedback.reasons) && data.reportFeedback.reasons.length ? tr('（') + data.reportFeedback.reasons.map((x) => tr(({ inaccurate: '不准确', no_evidence: '无证据', too_generic: '太泛', repetitive: '重复', offensive: '冒犯' })[x] || x)).join(tr('、')) + tr('）') : '')) : null,
          ) : null,
          h(MemoBaselineCompareChart, { date: effectiveDate, preview, previewLoading, previewError, onReload: loadPreview, refreshRev, lang: I18N.lang }),
          diag.modelTarget === null && !reportData ? h('div', { className: 'dsh-h-viz-foot' }, tr('提示：生成日报需要先在 DSH 里选择可用的模型。')) : null,
        ) : null,

        visitedViews.portrait ? h('div', { className: 'dsh-h-view', 'data-view': 'portrait', style: { display: view === 'portrait' ? 'flex' : 'none' } },
          h(PortraitSection, { data, settingsRev, refreshRev, date: effectiveDate }),
        ) : null,

        visitedViews.settings ? h('div', { className: 'dsh-h-view', 'data-view': 'settings', style: { display: view === 'settings' ? 'flex' : 'none' } },
          h(SettingsSection, {
            data, settings, draft, diag, saving, settingsDirty, applyDraft, reminderTesting,
            onTestReminder: handleTestReminder, onMuteReminders: handleMuteReminders,
            onPauseCollection: handlePauseCollection, onExport: handleExport, exportBusy,
            onClearRaw: handleClearRaw, clearBusy, onClearDerived: handleClearDerived, derivedBusy, onSave: handleSaveSettings,
            clearAllBusy, onClearAll: handleClearAllData,
            backupPass, backupBusy, onBackupPass: setBackupPass, onBackupExport: handleBackupExport, onBackupImport: handleBackupImport,
            updateInfo, updateBusy, onCheckUpdate: handleCheckUpdate,
            onRevert: (s) => setDraft(pickDraft(s)),
            onClearMessages: () => { setActionError(''); setNotice('') },
            notice, actionError,
          }),
          h('div', { className: 'dsh-h-foot' },
            h('div', null, collectorDetail(data)),
            data.collector && data.collector.sync && data.collector.sync.ok === false
              ? h('div', { style: { color: 'var(--dsh-h-error)', marginTop: 2 } }, tr('采集器同步失败：') + (data.collector.sync.error || ''))
              : null,
          ),
        ) : null,
      )
    }

    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null } }
      static getDerivedStateFromError(error) { return { error } }
      render() {
        if (this.state.error) {
          return h('div', { className: ROOT_CLASS },
            h('div', { className: 'dsh-h-banner', 'data-tone': 'error' },
              tr('时镜面板出错：') + String((this.state.error && this.state.error.message) || this.state.error),
            ),
            h('div', { className: 'dsh-h-actions', style: { marginTop: 10 } },
              h('button', { type: 'button', className: 'dsh-h-btn', onClick: () => this.setState({ error: null }) }, tr('重试')),
            ),
          )
        }
        return this.props.children
      }
    }

    const Body = () => { useLang(); return h(Boundary, null, h(Panel)) }
    const TabTitle = () => { useLang(); return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h(HabitIcon, { size: 16 }), h('span', { style: { fontSize: 12 } }, tr('时镜'))) }
    const TAB_ID = 'dsh-daylens'

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'locale'],
      apply(ctx) {
        if (typeof ctx.inject === 'function') {
          try {
            ctx.inject(['locale'], (scope) => {
              const loc = scope && scope.locale
              if (!loc) return
              setLocaleService(loc)
              let off = null
              try { off = typeof loc.subscribe === 'function' ? loc.subscribe(() => refreshLang(true)) : null } catch (e) { off = null }
              const cleanup = () => { try { if (typeof off === 'function') off() } catch (e) { /* ignore */ } ; if (I18N.service === loc) setLocaleService(null) }
              try {
                if (typeof scope.effect === 'function') scope.effect(() => cleanup, 'dsh-habit: locale subscription')
                else if (typeof ctx.effect === 'function') ctx.effect(() => cleanup, 'dsh-habit: locale subscription')
              } catch (e) { /* ignore */ }
            })
          } catch (e) { /* locale service is optional */ }
        }
        ctx.effect(() => ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
          const tabs = injected.get('sidebarRightTabs')
          if (!tabs || typeof tabs.register !== 'function') return
          const disposers = []
          try {
            disposers.push(tabs.register({
              id: TAB_ID,
              kind: TAB_ID,
              keepMounted: true,
              priority: 'extension',
              title: () => tr('时镜'),
              guide: [{ id: TAB_ID, order: 61, title: () => tr('时镜'), icon: HabitIcon }],
            }))
          } catch (error) {
            try { console.warn('[dsh-habit] tab registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
            return
          }
          try {
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, Body)))
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, TabTitle)))
          } catch (error) {
            try { console.warn('[dsh-habit] slot registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
          }
          return () => {
            for (const dispose of disposers) {
              try { if (typeof dispose === 'function') dispose() } catch (ignore) { /* ignore */ }
            }
          }
        }))
      },
    }
  },
})
