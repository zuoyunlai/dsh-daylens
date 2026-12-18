/**
 * DSH host tool definition for the assistant: read-only habit queries.
 * Security model: the tool is always registered (so the panel switch takes effect without a
 * host reload) but execute() returns no habit data until the user explicitly enables
 * agentToolsEnabled in the panel. Day view uses the exact AI-visible payload; week view is numeric only.
 */
import { readEffectiveSettings } from './store.js'
import { buildAgentDayView, buildAgentWeekView } from './agent-view.js'
import { dayKey, isValidDate } from './dates.js'
import { appendEgress } from './egress-log.js'

export const HABIT_TOOL_NAME = 'habit_read'

const DISABLED_TEXT = '时镜助手工具尚未启用：请让用户在右侧栏「时镜」→「采集与隐私设置」→「AI 与隐私」中打开「允许 DSH 助手读取习惯数据」并保存设置。未启用前不要读取或推测用户的时镜数据。'

export function createHabitTool({ dataDir, getConfig } = {}) {
  return {
    name: HABIT_TOOL_NAME,
    description: '只读查询时镜插件（dsh-daylens）的记录，不修改任何文件或设置。需要用户在插件面板的「AI 与隐私」中显式开启“允许 DSH 助手读取习惯数据”；未开启时调用只返回“尚未启用”，不包含任何习惯数据。view=day 返回某一天与 AI 日报完全相同口径的可见上下文（标题档位、私有分类、未分类排除等隐私设置已生效；含数值基线、最近实验反馈）；view=week 返回截至 date 的近 7 天数值摘要（不含标题或应用名）。日期省略为今天（本地时区），默认 view=day。',
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: '本地日期 YYYY-MM-DD；省略为今天' },
        view: { type: 'string', enum: ['day', 'week'], description: 'day=当天可见上下文（同 AI 日报）；week=截至 date 的近 7 天数值摘要。默认 day。' },
      },
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          date: { type: 'string' },
          view: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['ok', 'date', 'view', 'text'],
        additionalProperties: false,
      },
      render(_args, value) {
        return [{ type: 'text', text: String(value && value.text != null ? value.text : '') }]
      },
    },
    async execute(args = {}) {
      const config = typeof getConfig === 'function' ? (getConfig() || {}) : {}
      const { settings } = await readEffectiveSettings(dataDir, config)
      const view = args && args.view === 'week' ? 'week' : 'day'
      const date = args && isValidDate(args.date) ? args.date : dayKey()
      if (settings.aiEnabled === false) {
        return { ok: false, date, view, text: '时镜的 AI 功能已关闭：请让用户在「时镜」→「AI 与隐私」中先启用 AI，再允许 DSH 助手读取习惯数据。未启用前不要读取或推测用户的时镜数据。' }
      }
      if (settings.agentToolsEnabled !== true) return { ok: false, date, view, text: DISABLED_TEXT }
      if (args && args.date !== undefined && !isValidDate(args.date)) {
        return { ok: false, date, view, text: '日期格式应为 YYYY-MM-DD。' }
      }
      try {
        const res = view === 'week'
          ? await buildAgentWeekView({ dataDir, date, settings })
          : await buildAgentDayView({ dataDir, date, settings })
        if (res.ok) {
          await appendEgress(dataDir, {
            at: Date.now(), trigger: 'agent_tool', kind: 'habit_read',
            provider: 'host-assistant', model: '', chars: String(res.text || '').length, ok: true,
            fields: [view === 'week' ? 'numeric_week' : (settings.aiTitleMode === 'none' ? 'ai_visible_stats' : 'ai_visible_day')],
          })
        }
        return { ok: res.ok, date: res.date, view, text: res.text }
      } catch (error) {
        return { ok: false, date, view, text: '读取时镜数据失败：' + String((error && error.message) || error).slice(0, 200) }
      }
    },
  }
}
