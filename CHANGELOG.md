# Changelog

本文件记录面向用户与贡献者的版本变更；完整历史与私有审计报告保存在仓库外/本地 `docs/reports/`（不随 npm 包发布）。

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
