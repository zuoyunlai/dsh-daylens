# Changelog

本文件记录面向用户与贡献者的版本变更；完整历史与私有审计报告保存在仓库外/本地 `docs/reports/`（不随 npm 包发布）。

## 0.2.2 — 2026-12-29

### Fixed
- 放宽 DSH 兼容范围到 `>=0.3.0-rc.2 <0.5.0-0`（`engines.dsh`、`@deepseek-ai/dsh` peer 与可选的右侧栏 peer 同步），支持 DSH 0.4.0-rc.1；对照 0.4.0 升级指南与宿主源码，未发现时镜使用的接口有破坏性变更。

### Changed (docs and version carriers only; no runtime API changes)
- 中英文 README 的 DSH 版本要求同步为 0.3.0-rc.2 至 0.4.x，测试基线更新为 147 项；版本载体（安装器、Issue 模板、PRIVACY、Chocolatey 源、中英 README）同步到 0.2.2。

## 0.2.1 — 2026-12-18

### Changed (documentation only; no runtime API changes)
- README.md updated for 0.2.0 release reality: language switcher, highlights, four distribution channels and their status, encrypted backup / egress log / report feedback data paths, one-click thorough clear, cross-day search boundary, AI master switch and signing/distribution boundaries, 146-test baseline and new module layout.
- New complete English README (`README.en.md`) with parity for features, privacy posture, install channels, data layout, complete defaults table, cleanup, known boundaries, development/testing and license; `README.md` and `README.en.md` cross-link.
- `package.json.files` now ships `README.en.md`; npm package includes bilingual README.

## 0.2.0 — 2026-12-18

### Added
- 三步首启向导与三档开始方式（仅本地记录 / 脱敏 AI 日报 / AI 仅统计），首启前不自动调用 AI；`aiEnabled` AI 总开关同时约束日报、手动分析、画像叙述与 `habit_read`。
- 本地外发收据（`state/egress.json`，仅时间/触发方式/模型/字段类别/字符数/结果，不含正文）；设置页显示最近外发。
- 日报质量本地反馈（有用 / 没用 + 5 类原因）；确定性本地周复盘摘要与实验疗效列表；日报证据「定位本地证据」回概览核对。
- 概览零数据示例卡与渐进披露「展开更多分析」；常用规则模板下拉（项目/隐私），填入 JSON 草稿后保存。
- 跨日活动搜索（当前日期/近 7/14/30 天）；日报 CSV 汇总（防公式注入）与 Markdown 导出。
- AES-256-GCM + scrypt 口令加密本地备份/导入（不含原始采样与标题）；设置页「运行自检」health checks；一键彻底清除全部本机数据并重置安全默认。
- 用户点击式「检查更新」（仅点击时访问 npm registry，无后台自动检查）；`tests/collector-smoke.ps1` 真实单样本采集器冒烟；`scripts/generate-sbom.mjs` CycloneDX 1.5 SBOM。
- 英文日报提示词与英文 Markdown 日报模板（手动分析跟随英文 UI；自动任务默认中文）；AI 金标回归测试。

### Changed
- 新装 `autoAnalyze` 默认 `false`、`onboardingDone` 默认 `false`（既有用户完成首启前自动日报暂停；已有显式 AI 手动能力保留但受总开关约束）。
- 升级文档：README / PRIVACY.md / CONTRIBUTING.md / CHANGELOG.md 进入 npm 包；issue/PR 模板与 Windows CI（check、tests、collector 语法与单样本冒烟）。

### Fixed
- 修正 README 过时的「自评/个人目标尚未实现」；隐私口径统一为本地存储、AI 可选、redacted 仍发送脱敏标题。
- 日报与画像叙述重试也逐次记录外发收据；关闭 AI 后相关请求明确返回错误且不外发。

## 0.1.1 — 2026-12-17

### Added
- npm Trusted Publishing（GitHub Actions OIDC，含 provenance）：`.github/workflows/publish.yml`；补 `repository` / `homepage` / `bugs` 元数据。
- Windows 安装包 `dsh-daylens-0.1.1-setup.exe`（自定义安装器，支持 `/S` 静默安装/卸载；源码在 `installer/`）、便携 zip 与 Chocolatey `.nupkg`（`packaging/chocolatey/`）。
- `mirror` 文档：本版为 DSH 插件更名 `dsh-daylens` 后首个 npm 发布版。

### Fixed
- 窄右侧栏下四个视图标签（概览/AI 日报/画像/设置）保持一行，不再换行。
- 修复前版审计发现：`idleSince` 链路、统一隐私过滤（别名/redacted/空分类/idle）、快照规则指纹与旧 AI 明细失效、`pickReport` 候选扫描、损坏 JSON 备份、文件锁、自动重试上限、LLM 流取消与输出上限、采集器心跳/启动验证、叙述语言与缓存、untrusted 数据边界、Markdown HTML 转义、周/画像口径、搜索 `idleSince`、导出上限、全局 AI 脱敏覆盖等。

### Changed
- 包名由 `dsh-habit` 改为 `dsh-daylens`（npm 名字被他人占用）；数据目录 `~/.dsh/dsh-habit/` 与本机 API 路由 `/dsh-habit/api` 保持不变以兼容已有数据。
- 低风险边界：JS 用户正则仍为启发式拒绝而非 worker/RE2 沙箱；面板仍显示本机数据目录与诊断原文（仅 loopback）；少量动态后端校验错误在英文 UI 可能仍是中文；`client.js` 仍为单文件。

## 0.1.0 — 2026-12-16（未发布到 npm，首次内部里程碑）

- 行为画像 v1、项目维度、自我校准（目标/自评）、小实验闭环、研究导出、DSH 只读工具 `habit_read`、右侧面板 UI 重构、i18n（中文/English）、Logo 更换。
- 全量审计修订（P1 7/7、P2/P3 处理），测试基线 130 tests 全绿。
