/**
 * Optional AI narrative for the behavioural portrait.
 * Manual trigger only. Input is buildAiPortrait() (AI-safe aggregate from snapshots: no titles,
 * no private-category time). Narratives are stored locally per (window, endDate).
 */
import { pathsOf, readJsonFile, atomicWrite } from './store.js'

export const PORTRAIT_NARRATIVES_VERSION = 1
const MAX_ITEMS = 40

export function narrativeKey(window, endDate) {
  return String(window) + ':' + String(endDate)
}

export async function readPortraitNarratives(dataDir) {
  const raw = await readJsonFile(pathsOf(dataDir).portraitNarrativesFile, null)
  const items = raw && typeof raw === 'object' && raw.items && typeof raw.items === 'object' && !Array.isArray(raw.items) ? raw.items : {}
  return { v: PORTRAIT_NARRATIVES_VERSION, items }
}

export async function readPortraitNarrative(dataDir, window, endDate) {
  const store = await readPortraitNarratives(dataDir)
  const hit = store.items[narrativeKey(window, endDate)]
  return hit && typeof hit === 'object' && typeof hit.text === 'string' ? hit : null
}

export async function writePortraitNarrative(dataDir, { window, endDate, text, provider = '', model = '', coverage = null, now = Date.now() }) {
  const store = await readPortraitNarratives(dataDir)
  const item = {
    window, endDate, generatedAt: now,
    provider: String(provider || ''), model: String(model || ''),
    coverage: coverage || null,
    text: String(text || '').trim(),
  }
  store.items[narrativeKey(window, endDate)] = item
  const entries = Object.entries(store.items).sort((a, b) => (Number(b[1] && b[1].generatedAt) || 0) - (Number(a[1] && a[1].generatedAt) || 0))
  const kept = Object.fromEntries(entries.slice(0, MAX_ITEMS))
  await atomicWrite(pathsOf(dataDir).portraitNarrativesFile, JSON.stringify({ v: PORTRAIT_NARRATIVES_VERSION, items: kept }, null, 2) + '\n')
  return item
}

/** Build the plain-text prompt. `portrait` MUST be the AI-safe buildAiPortrait() output. */
export function buildPortraitNarrativePrompt(portrait, { windowLabel, startDate, endDate, reflection = null } = {}) {
  const facts = {
    window: portrait.window,
    windowLabel: windowLabel || portrait.windowLabel || portrait.window,
    startDate: startDate || portrait.startDate,
    endDate: endDate || portrait.endDate,
    coverage: portrait.coverage,
    totals: portrait.totals,
    focus: portrait.focus,
    rhythm: portrait.rhythm,
    apps: portrait.apps,
    categories: portrait.categories,
    projects: portrait.projects || [],
    experiments: portrait.experiments,
    observations: portrait.observations || [],
    userInput: reflection || null,
  }
  return [
    '你在做一份「行为数据镜像」：根据下面的电脑行为汇总数据，写一段 250–400 字的中文观察（行为画像：' + facts.windowLabel + '）。',
    '硬性要求：',
    '1. 只陈述数据能支持的观察，引用具体数字、时段或小实验；不要编造数据里没有的内容。',
    '2. 区分「数据观察」与「可能的解释（标为推测，可被用户验证）」；不要诊断或贴标签，不要使用拖延症、ADHD、自律/不自律、内向/外向、抑郁等心理或人格判断。',
    '3. 明确说明这些数据只是前台窗口/空闲的汇总，不等同于工作效率或产出；覆盖只有 ' + (portrait.coverage?.daysWithData ?? '?') + '/' + (portrait.coverage?.windowDays ?? '?') + ' 天有记录，若覆盖不足就直接说明、不下长期结论。',
    '4. 最后给出 2–3 个可以试着验证的小问题或小改变，用建议/提问语气，不要命令；不要打分，不要排名。',
    '5. 数据中不含窗口标题，也不含私有分类的活动；不要猜测被隐藏的内容。只输出中文纯文本（可以分段），不要 Markdown 代码块。',
    '6. userInput 是用户自述（个人目标、精力/满意度自评与每周复盘），属于用户主动提供的主观信息，不是行为事实；如果存在，请把它与客观行为对照着温和引用（例如“你写到……而数据里……”），绝不能把自评当作心理诊断依据，也不要因为精力/满意度低就下结论；如果 userInput 为空或为 null，不要编造目标和自评。',
    '数据（unit：时长以毫秒 ms 表示；userInput 可能为 null）：',
    JSON.stringify(facts, null, 2),
  ].join('\n')
}
