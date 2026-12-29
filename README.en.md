# dsh-daylens · DayLens (时镜) — DeepSeek Harness plugin

[简体中文](./README.md) | **English**

> **DayLens (时镜)** is a mirror for where your time goes: a local-first Windows foreground-window tracker and daily reflection plugin for DeepSeek Harness (DSH).

DayLens adds a **DayLens** tab to the DSH right sidebar. A background collector records **foreground app names, window titles, durations and idle state** on this Windows PC; local statistics, optional AI daily reports and optional behavioral portraits help you reflect and try one small experiment tomorrow.

> Windows collector only; requires DSH **0.3.0-rc.2 through 0.4.x** (declared range `>=0.3.0-rc.2 <0.5.0-0`, checked on 0.4.0-rc.1).
>
> **Privacy posture:** data is stored locally; AI interpretation is optional. **On first use you choose a starting mode on the setup card; nothing is sent to AI automatically before you choose.** Choosing "Redacted AI daily report" or "AI stats only" enables the 22:00 daily report with the corresponding content sent to the host LLM (redacted mode still sends *redacted window titles* — this is not a "data never leaves the machine" claim). The AI master switch turns off all model calls. See [PRIVACY.md](./PRIVACY.md) for the full data flow, defaults and controls.

## What's new in 0.2.0

- **Three-step first-run setup**: explain what is recorded and what is not → choose **Local only / Redacted AI daily report / AI stats only (no titles)** → confirm and start. No automatic AI egress before confirmation.
- **AI master switch + local egress receipt**: `aiEnabled=false` disables automatic and manual reports, portrait narratives and `habit_read`. Each model request writes metadata to local `state/egress.json` (time, trigger, kind, provider/model, field categories, character count, result) — **never prompt text, output or titles**. Retries are logged individually.
- **Reflection loop**: local daily-report feedback (useful / not useful + reasons), deterministic weekly review with experiment outcomes, and "Locate local evidence" that jumps from a report suggestion back to the overview.
- **Easier to use**: zero-data sample card, progressive overview ("Show more analytics"), rule template dropdowns (projects / privacy), cross-day search (7/14/30 days), self-check health panel, one-click thorough local clear and safe reset.
- **Data control**: report exports as JSON / spreadsheet-safe CSV / Markdown; **AES-256-GCM + scrypt passphrase-encrypted local backup/import** (settings overrides, snapshots, goals, self-reviews, experiments, portrait narratives, report feedback — **no raw samples or titles**); user-triggered update check (only on click; no background check); CycloneDX 1.5 SBOM.
- **English AI reports**: English UI manual analysis uses an English prompt and English Markdown report template; the full UI is bilingual (Simplified Chinese / English).

## What it does

- **Window-level collection**: samples the foreground window about every 5 seconds (process name + window title + idle). No screenshots, no keystrokes, no clipboard reads. UWP apps hosted by `ApplicationFrameHost` are resolved to their real process; secure desktop/transition states are skipped.
- **Honest time semantics**: ActivityWatch-style AFK backfill (`idleSince`) so idle tails are not counted as active; Windows lock detection via WTS `WTSSessionInfoEx` marks the lock moment idle immediately.
- **All-day background collector**: a PowerShell collector runs independently and registers a per-user HKCU Run entry (`DSH-Habit-Collector`), so it keeps recording when DSH is closed. The host checks heartbeats every 30 seconds and restarts the collector when its script hash changes after a plugin update.
- **Reminders & breaks (default off)**: optional Windows notifications for a **night wind-down reminder** and a **continuous-use break reminder**; temporary mute (1 hour / until 07:00 / cancel), quiet hours, mute-while-meeting apps, test reminder, optional report-ready notification. Reminders never lock the screen or call AI.
- **Daily AI report (opt-in on first run)**: if enabled, generates a report at **22:00** local time (catches up for yesterday on next launch if DSH was closed). Model calls use the DSH host `llm` service (current default model, or `llmProvider`/`llmModel`); no chat session is created. Transient failures retry with `llmMaxRetries`; 4xx and invalid output do not retry. Each day has at most 3 automatic attempts. Manual "Analyze now" can retry.
- **Actionable structured output**: overview, focus blocks, distractions, 3–5 evidence-backed suggestions, and one small experiment for tomorrow. Validated JSON is rendered to Markdown and JSON locally.
- **Local rule classification**: built-in dev/docs/communication/browsing/entertainment presets; custom JSON category rules (`regex`, `priority`, `private`). Private categories and (when enabled) uncategorized samples are excluded from every AI context; private categories remain visible locally.
- **Transparent AI context**: payload includes `coverage`, `truncation` and `privacy` metadata. The panel's "Preview what will be sent to AI" shows the actual payload and full prompt without calling a model. `aiTitleMode` is `redacted` (default) or `none` (stats only, no titles at all).
- **Privacy rules**: regex `privacyRules` with `drop` (do not write the sample) or `redact` (keep app/duration, replace matched field text); applied at write time and again when reading old raw data.
- **Daily snapshots & 7-day trend**: aggregated snapshots in `state/daily-stats.json` (apps/categories/hourly distribution/AI-safe values, no titles); survive raw rotation. Trends compare the 7 days ending on the selected day with the prior 7 days, locally and without AI.
- **Right-sidebar panel**: four tabs — **Overview / AI report / Portrait / Settings** (badges for due experiments, analysis in progress and unsaved settings). Tabs stay mounted while switching, preserving drafts/search. Overview defaults to today's status + 24-hour rhythm + due experiments; trends, weekly review, distribution, activity lanes, focus bars and search sit behind **Show more analytics**.
- **Bilingual UI**: follows the DSH host locale (`locale` service), Simplified Chinese / English. Static labels, chart readouts, aria/title/placeholder text, settings summaries, action/error feedback and sidebar tab labels are bilingual.
- **Projects**: JSON `projectRules` (`{name, regex, priority?}`) matched against app name or normalized title with priority precedence; unmatched time goes to "Unassigned project". Appears in aggregates, segments, snapshots, weekly trends and AI-safe summaries.
- **Self-calibration (goals + weekly self-review)**: add/complete/restore/delete personal goals (up to 10) and record weekly energy 1–5, satisfaction 1–5 and a short reflection (≤500 chars), keyed by Monday. Goals/self-reviews are user-authored; AI portrait narrative may include them only as explicitly labelled `userInput`.
- **Behavioral portrait v1 (deterministic, local)**: last 7 days or 28 days ending on the selected date; coverage, rhythm, focus blocks, night share, weekday/weekend, category/app structure and experiment feedback, with neutral observation sentences (no productivity/personality scoring, no AI call, no titles).
- **Optional AI portrait narrative**: only generated when the user clicks the button; sends the AI-safe portrait and labelled user reflection only; cached by `window:endDate` + language in `state/portrait-narratives.json`.
- **AI baseline**: previous 7 calendar days (excluding today) under the same AI-visible privacy scope; numeric only (no historical titles/app names); used for comparison when available, never forced.
- **Tomorrow experiment loop**: adopt a report's `tomorrowExperiment` as tomorrow's experiment (idempotent); mark it tried / skipped / later in the panel; recently resolved experiments (last 14 days) are fed back into the next AI context.
- **Classification workbench**: top uncategorized apps and titles; pick one, enter category + regex, preview before/after distribution on the selected date without saving or calling AI; add to the rules draft, then save settings.
- **Local activity search**: search app names / normalized titles; results merge contiguous matches into time ranges, respecting exclusion/privacy/alias rules; current date or last 7/14/30 days; up to 80 characters; never writes to disk or calls AI.
- **App aliases**: `appAliases` lines `original => display name` merge multiple entries after exclusion/privacy handling; affects rankings, segments, categories, weekly/AI summaries; raw is never rewritten.
- **Reports & data management**: report feedback is stored locally per day; exports include all reports JSON, CSV summary (formula-injection guarded) and Markdown; AES-256-GCM + scrypt encrypted backup/import; one-click thorough local clear and safe default reset (two-step confirmation).
- **Health self-check & update check**: local checks for route registration, collector alive/heartbeat/autostart, AI/model availability, recent errors, storage and egress count (no paths/titles/secrets). "Check for updates" contacts npm registry only when clicked; no background checks.
- **Read-only DSH assistant tool**: after enabling "Allow DSH assistant to read habit data" (`agentToolsEnabled`, default false, also requires AI on), the assistant can call `habit_read` with optional `date` and `view=day|week`. Day view matches the AI-visible report context; week view is numeric only. Disabled calls return an "not enabled" message without habit data. Successful reads are recorded in the metadata-only egress log.

## Install & enable

Recommended: DSH **Plugins → Add plugin** with npm package `dsh-daylens` (latest **0.2.2**), or choose this local directory (link/local). CLI:

```powershell
dsh plugin add dsh-daylens@0.2.2
```

After installing, a `dsh-daylens` entry is added; reopen a session or refresh the page to see the DayLens tab. For compatibility the data directory remains `~/.dsh/dsh-habit/` and the local API prefix remains `/dsh-habit/api`.

### Other distribution channels (status: 2026-12-18)

| Channel | Status / usage |
| --- | --- |
| **GitHub Releases** | [v0.2.2](https://github.com/zuoyunlai/dsh-daylens/releases/tag/v0.2.2) ships `dsh-daylens-0.2.2-setup.exe`, portable zip, Chocolatey `.nupkg`, `sbom.cdx.json` and `.sha256` sidecars. The installer extracts to `%LOCALAPPDATA%\Programs\DayLens`; when a `dsh` CLI and profile are found it registers the local folder as a plugin; silent switch `/S`. **The installer is currently unsigned (Authenticode certificate pending)** so Windows may show Unknown publisher/SmartScreen. Source/build script: `installer/`, `installer\build.ps1`. |
| **Scoop** | Official ScoopInstaller/Extras declined while the project is new (needs 100 stars / 50 forks). Use the author-maintained public bucket: `scoop bucket add zuoyunlai https://github.com/zuoyunlai/scoop-bucket` then `scoop install dsh-daylens` (currently 0.2.2). |
| **winget** | Manifest submitted in [microsoft/winget-pkgs PR #509396](https://github.com/microsoft/winget-pkgs/pull/509396) and updated to 0.2.2; **awaiting maintainer review/merge**. `winget install zuoyunlai.DayLens` is not yet available until merged. |
| **Chocolatey** | Package source in `packaging/chocolatey/dsh-daylens` is updated to 0.2.2 and the `.nupkg` is attached to the v0.2.2 Release; not yet pushed to community.chocolatey.org (needs a Chocolatey community API key/new-package process; discussion chocolatey-community/chocolatey-packages #2881). |

When installed and enabled: the plugin copies `collector/collector.ps1` to the data directory and creates a hidden `launcher.vbs`; writes the per-user autostart entry under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`; starts one collector instance (single-instance mutex); and reconciles the heartbeat every 30 seconds (restarting on heartbeat loss or script-hash change).

## Where data lives

Default directory: `~/.dsh/dsh-habit/` (override with `DSH_HABIT_DIR` env var or `dataDir` config).

| Path | Content |
| --- | --- |
| `raw/YYYY-MM-DD.jsonl` | Raw samples `{v,t,app,title,idle}`; idle samples may include `idleSince`; kept 14 days by default (`rawKeepDays`) |
| `reports/YYYY-MM-DD.json` / `.md` | AI report JSON and Markdown (not auto-deleted) |
| `overrides.json` | Panel setting overrides |
| `settings.json` | Effective settings snapshot read by the collector |
| `state/collector.json` / `collector.pid` | Collector heartbeat (with `scriptHash`) and PID |
| `state/analysis.json` | Per-day analysis status (success/failure/auto attempt flags) |
| `state/reminders.json` | Reminder state (night fired date, last reminder time/type/text/error) |
| `state/daily-stats.json` | Daily aggregate snapshots (apps/categories/hourly/focus/AI-safe values; survives raw cleanup) |
| `state/experiments.json` | Small-experiment records (id/text/sourceDate/targetDate/status/createdAt/resolvedAt) |
| `state/portrait-narratives.json` | Optional AI portrait narrative cache by window/end date/language (max 40) |
| `state/goals.json` | Personal goals (max 10) |
| `state/self-reviews.json` | Weekly self-reviews keyed by Monday (energy/satisfaction 1–5 or null, note ≤500) |
| `state/toast-request.json`, `state/toasts/` | Queued notification requests and temporary collector payloads |
| `state/egress.json` | Local AI egress receipts — metadata only, **no prompt/output/titles** (max 300 entries) |
| `state/report-feedback.json` | Local daily-report feedback (useful/not useful + reasons; never uploaded) |
| `collector.ps1` / `launcher.vbs` | Deployed collector copy and hidden launcher |

The panel also includes the **Portrait** view (7-day / 28-day, coverage, observation sentences, 24h rhythm, apps/categories/projects, experiment feedback, goals & weekly self-review, optional AI narrative button). Settings include collection toggle, autostart, auto-analysis toggle/time, local report redaction, excluded apps/title keywords, privacy rules JSON, category rules JSON, **rule templates** (project/privacy), project rules JSON, classification workbench, app aliases, reminders, AI master switch, title mode, uncategorized exclusion, assistant access, data management with exports/encrypted backup/self-check/update check/clear actions.

## Configuration (plugin config)

| Key | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Turn collection off to stop the collector and remove autostart |
| `autoStart` | `true` | Start collector at Windows sign-in (per-user HKCU Run) |
| `sampleIntervalMs` | `5000` | Sampling interval (1000–60000) |
| `idleThresholdSec` | `300` | Seconds without input before considered idle |
| `analysisTime` | `"22:00"` | Local daily auto-analysis time (HH:MM) |
| `autoAnalyze` | `false` | Auto daily report; fresh installs must choose in onboarding (and `onboardingDone=true`) |
| `aiEnabled` | `true` | AI master switch; when false, auto/manual reports, portrait narrative and `habit_read` are unavailable and no model is called |
| `onboardingDone` | `false` | Whether first-run choice is complete; no automatic AI egress before it is true |
| `useDefaultExclusions` | `true` | Built-in exclusions (password managers; InPrivate/Incognito windows) |
| `excludeApps` | `[]` | Extra excluded process names (panel list replaces defaults if saved) |
| `excludeTitleKeywords` | `[]` | Extra excluded title keywords |
| `privacyRules` | `[]` | Regex privacy rules `{pattern, field: app\|title, action: drop\|redact, replacement?}` |
| `useDefaultCategories` | `true` | Built-in category presets |
| `categories` | `[]` | Custom categories `{name, regex, priority?, private?}`; `private:true` never goes to AI |
| `aiTitleMode` | `"redacted"` | `redacted`: aggregates + redacted titles; `none`: stats only, no titles at all |
| `aiExcludeUncategorized` | `false` | Also exclude uncategorized activity from AI contexts |
| `nightReminderEnabled` / `nightReminderTime` / `nightReminderEnd` | `false` / `23:00` / `04:00` | Night wind-down reminder once per night window |
| `workBreakReminderEnabled` / `workBreakMinutes` | `false` / `50` | Continuous-use reminder (20–180 min); idle/lock resets timer |
| `reminderQuietHoursEnabled` / `reminderQuietStart` / `reminderQuietEnd` | `false` / `00:30` / `07:00` | Reminder quiet hours (supports crossing midnight) |
| `reminderMuteApps` | meeting apps preset | Apps whose foreground presence suppresses night/break reminders |
| `reminderMutedUntil` | `0` | Temporary reminder mute until ms timestamp (0 = off) |
| `reportNotifyEnabled` | `false` | Windows notification after automatically generated report |
| `pauseUntil` | `0` | Pause collection until ms timestamp (0 = off); heartbeat continues, auto-resume |
| `appAliases` | `[]` | Display/merge aliases `{from, to}` applied after privacy/exclusion |
| `projectRules` | `[]` | Project rules `{name, regex, priority?}`; unmatched → Unassigned |
| `agentToolsEnabled` | `false` | Allow DSH assistant read-only `habit_read` (still requires `aiEnabled`) |
| `rawKeepDays` | `14` | Raw sample retention days (0 = forever) |
| `redactLocalReports` | `true` | Also redact the rendered Markdown report |
| `redactPatterns` | `[]` | Additional redaction regexes (global, case-insensitive) |
| `llmProvider` / `llmModel` | empty | Both set to override; empty follows current default model |
| `llmTimeoutSec` | `150` | Per-attempt timeout in seconds |
| `llmMaxRetries` | `2` | Extra retries for transient errors (0–5; exponential backoff, max 30s) |
| `dataDir` | empty | Override data directory |

## Disable, uninstall & cleanup

- **Pause**: turn off "Enable collection" in Settings and save → collector stops, autostart removed; data stays for review.
- **One-click thorough clear**: Settings → Data management → "Erase all local data and reset settings" (two-step confirmation). Stops collection, removes autostart, disables AI, deletes raw/reports/snapshots/narratives/goals/self-reviews/experiments/report feedback/egress log, resets overrides to safe local-only defaults (first-run will appear again). Irreversible.
- **Manual cleanup**: turn off collection, delete `~/.dsh/dsh-habit/`, remove the `dsh-daylens` bundle in DSH plugin manager. If an autostart entry remains, remove `DSH-Habit-Collector` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`.

## Known boundaries

- Windows collector only. Reports cannot be generated while DSH is not running (collection continues; yesterday can be caught up at next launch).
- Only the currently focused foreground window is sampled; side-by-side windows other than the active one are not counted. Browser windows are recorded by title, not URL/tab list/page content.
- On model failure, timeout after retries, or invalid JSON, no report is generated; raw data is unaffected and the panel offers retry. Auto analysis attempts at most 3 times per day; success/existing report/manual completion stops further auto attempts.
- Lock detection relies on Windows `WTSSessionInfoEx`; if unavailable, idle threshold is still applied. After unlock without input, samples remain idle until next input.
- JSON rules are strictly validated on save. Obviously dangerous regex forms (nested/alternating quantifiers, multiple unbounded `.*`, backreferences) are rejected heuristically on the JS side; the .NET collector applies a 200 ms regex timeout. JS-side defense is not a worker/RE2 sandbox. Bad plugin-config rules are ignored without blocking plugin load.
- Privacy rule changes apply immediately to new samples and on read of old raw; disk JSONL lines are not rewritten until retention/manual clear. Daily snapshots carry a rules fingerprint; snapshots with raw are recomputed after relevant settings change; snapshots without raw clear AI details and are marked `staleRules`.
- `redacted` still sends redacted window titles; only `aiTitleMode=none` sends no titles at all. Preview shows the exact payload/prompt.
- If DSH closes during analysis, next open shows "last analysis was interrupted, re-run".
- **Reminder boundaries**: notifications use Windows tray balloons/notifications and may be suppressed by Focus Assist/Do Not Disturb; test reminder confirms the channel. Reminders are off by default, never lock the screen, do not add collection or call AI. Night reminder is sent once per start-day; break timer resets on idle/lock or after a reminder; quiet/mute apps suppress popups without resetting the timer. "Active today" in the night reminder is estimated from raw non-idle sample count × interval and may differ by minutes from the panel/AI aggregate.
- **Daily snapshot/trend scope**: `daily-stats.json` full local aggregation vs its `ai` safe summary; AI-visible values apply private/uncategorized/title scope. Portrait week = 7 days ending at selected date, month = 28 days (not calendar week/month); insufficient coverage is stated explicitly. AI baseline is numeric only (no historical titles/apps).
- **Experiment scope**: one experiment per source report date (idempotent); adopt targets next day; later reschedules to tomorrow; tried/skipped record `resolvedAt`; only resolved experiments from the last 14 days enter AI context.
- **Classification search/alias/project/self-review/research export/assistant scope**: privacy/exclusions/aliases are applied before project assignment and search; aliases never rewrite raw; self-reviews/goals are user-authored and not part of objective stats/trends/reminders/search/research export; research export anonymous mode uses stable per-file pseudonyms and offset seconds, not zero-risk anonymity; `habit_read` requires both `aiEnabled` and `agentToolsEnabled`, never mutates data, and wraps external text as untrusted.
- **AI switch & first-run scope**: `aiEnabled=false` rejects all AI paths; fresh install `autoAnalyze=false`, `onboardingDone=false`; existing users' automatic reports pause until they complete the first-run choice (manual AI still works subject to the master switch). Egress log stores metadata only; retries are logged; derived-data clear and thorough clear remove it.
- **Encrypted backup scope**: AES-256-GCM + scrypt passphrase; includes settings overrides, snapshots, goals, self-reviews, experiments, portrait narratives, report feedback — **no raw samples or titles**. Lost passphrase cannot be recovered; import overwrites same-named files, keep old backups; cross-version schema compatibility is not guaranteed.
- **English content scope**: UI is bilingual; English UI manual analysis uses the English prompt and English Markdown/content; automatic scheduled analysis defaults to Chinese (host has no UI language context); portrait narratives cache by requested language; report body quality depends on the chosen model.
- **Distribution scope**: installer is unsigned (Authenticode certificate pending) and may trigger SmartScreen/Unknown publisher; winget is awaiting maintainer review; Scoop uses the author bucket (Extras popularity criteria not met); Chocolatey community push not done; "Check for updates" contacts npm registry only on click; local collector smoke and 147 unit/integration tests pass.
- Reminder settings are validated strictly; reminder mute apps use pre-privacy process names and only suppress notifications.

## Development & testing

```powershell
cd dsh-habit
npm run check          # node --check all entry points (repo directory is still dsh-habit)
npm test               # node --test --test-isolation=none tests/*.test.mjs
npm run sbom           # CycloneDX 1.5 SBOM → dist/sbom.cdx.json
pwsh -NoProfile -ExecutionPolicy Bypass -File tests/collector-smoke.ps1   # real collector one-sample smoke (Windows)
```

Current baseline: **147 tests / 147 pass / 0 fail**; `tests/collector-smoke.ps1` and `.github/workflows/ci.yml` (Windows runner: syntax, full tests, PowerShell parse, one-sample collector smoke). Releases use GitHub Actions Trusted Publishing (`publish.yml`, on release published / workflow_dispatch); do not run `npm publish` locally.

```
index.js                 Host plugin: routes, scheduler, LLM calls, collector sync
client.js                Right-sidebar panel (React via DSH client module loader)
lib/                     store / aggregate / ai-context / categories / privacy / retry / reminders / snapshots / weekly / baseline / experiments / workbench / search / aliases / projects / goals / self-reviews / portrait / portrait-narrative / research-export / regex-safety / egress-log / report-feedback / report-export / backup / health / weekly-review
collector/collector.ps1 Windows PowerShell 5.1 collector (ASCII source)
installer/               Windows installer C# source + build.ps1 (csc compiled)
packaging/chocolatey/    Chocolatey nuspec + install/uninstall scripts
scripts/generate-sbom.mjs CycloneDX 1.5 SBOM generator
tests/                   unit/integration tests + collector smoke script
locale/zh.json, en.json  Plugin manager title/description
icon.svg                 Plugin icon
cordis.patch.yml         Bundle patch
LICENSE                  MIT license
```

## License

[MIT License](./LICENSE), Copyright (c) 2026 zuoyunlai.
