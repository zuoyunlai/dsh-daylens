# Contributing to DayLens（时镜）

感谢愿意改进时镜！本项目是 Windows + DeepSeek Harness（DSH）的本地优先时间/注意力插件，MIT 许可。

## 开始之前

- 需要 Node.js `^22.19.0 || >=24.0.0`；仅 Windows 采集器（Linux/macOS 可跑纯单元测试，但无法真实采集）。
- 先读 [README.md](./README.md) 与 [PRIVACY.md](./PRIVACY.md)。涉及数据采集/外发/隐私规则的改动必须同步更新两者。
- 不要在 issue/PR 中粘贴真实窗口标题、用户名路径、token、cookie 或其他个人数据。

## 本地开发

```powershell
cd dsh-habit
npm run check          # node --check 所有入口
npm test               # node --test --test-isolation=none tests/*.test.mjs
node --test --test-isolation=none tests/audit-regressions.test.mjs   # 单项
```

- 测试不依赖真实 DSH 安装；真实宿主/采集器验证需在 Windows 上手动进行（见 README）。
- 客户端 `client.js` 无构建步骤，改后刷新右侧栏或重新加载插件验证；样式均在 `.dsh-habit-root` 作用域内。
- 隐私/安全改动请附回归测试：`tests/audit-regressions.test.mjs` 与 `tests/api-guard.test.mjs` 是重要基线。

## 提交规范

- 一次 PR 聚焦一个主题；修复 bug 与功能改动分开（如可行）。
- 提交前至少运行 `npm run check` 与完整 `npm test`。
- 涉及新设置项：更新 `lib/store.js` 的 `PATCHABLE_KEYS`、默认值、`validatePatch`、`client.js` 的 `pickDraft`/保存 payload、README 设置表与 PRIVACY.md。
- 涉及外发/隐私：务必覆盖 `ai-context`、`research-export`、`agent-view`/`agent-tool`、`portrait-narrative` 四条路径，并写新测试。
- 不提交 `docs/`（私有流程/审计笔记，已 gitignore）、`dist/`（构建产物）、`node_modules/`、日志或真实用户数据。

## 隐私与安全

- 不引入隐蔽遥测、截屏、键盘记录、剪贴板抓取或未披露的第三方上传。
- 新外部网络请求必须走 DSH 宿主能力或明确披露；默认不得外发原始窗口标题/采样。
- 正则接受用户输入时须考虑安全拒绝/长度上限；不要绕过 `lib/regex-safety.js`。

## 报告问题

请使用 issue 模板提供：版本（`package.json` 或 npm 版本）、DSH 版本、Windows 版本、复现步骤、期望/实际行为；日志请脱敏。安全问题请先私下告知维护者，不要在公开 issue 贴敏感数据。
