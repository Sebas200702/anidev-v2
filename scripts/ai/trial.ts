/**
 * Live trial of the AI providers with the keys of the environment. Spends real
 * free quota, without the quota ledger.
 *
 * Usage: bun scripts/ai/trial.ts <phase> [provider | provider/model ...]
 * Phases: list, text, vision <image>, tools, tools-open, write-es, write-en, models, identify <images>, account,
 * status. `TRIAL_DIR` holds the request budget and results.
 */
import { activeModels, isNamed } from '@lib/ai/providers/active'
import { run } from './trial/call'
import { structuredTask, toolTask, visionTask } from './trial/cases'
import { type Body, installGuard, session } from './trial/guard'
import { record, state, totalSpent } from './trial/state'
import { writingTask } from './trial/writing'

installGuard()

const [phase, ...rest] = process.argv.slice(2)
const image = phase === 'vision' ? rest.shift() : undefined
const images = phase === 'identify' ? rest.splice(0) : []
const news = phase === 'news' ? rest.splice(0) : []
const chosen = activeModels().filter(
  (model) =>
    rest.length === 0 ||
    isNamed(model, rest) ||
    rest.includes(`${model.provider}/${model.model}`)
)
const ofKind = (modality: string) =>
  chosen.filter((model) => model.modality === modality)

if (phase === 'list') {
  for (const { provider, model, modality, tools } of chosen) {
    console.log(provider, modality, model, tools ? 'tools' : '')
  }
} else if (phase === 'status') {
  console.log(JSON.stringify({ ...state, total: totalSpent() }))
} else if (phase === 'text') {
  for (const model of ofKind('text')) {
    await run('text', model, structuredTask, 30_000)
  }
} else if (phase === 'vision' && image) {
  const task = await visionTask(image)
  for (const model of ofKind('vision')) {
    await run('vision', model, task, 30_000)
  }
} else if (phase === 'tools' || phase === 'tools-open') {
  for (const model of ofKind('text').filter((m) => m.tools)) {
    const calls: string[] = []
    // `tools-open` leaves a step spare, so no `tool_choice: none` is sent.
    const maxSteps = phase === 'tools' ? 2 : 3
    await run(phase, model, { ...toolTask(calls), maxSteps }, 45_000)
    record({ phase: 'tool-calls', provider: model.provider, calls })
  }
} else if (phase === 'write-es' || phase === 'write-en') {
  const task = writingTask(phase === 'write-es' ? 'es' : 'en')
  for (const model of ofKind('text')) {
    await run(phase, model, task, Number(process.env.TRIAL_TIMEOUT ?? 60_000))
  }
} else if (phase === 'identify') {
  // Loaded here: the agent brings the database and the quota store.
  const { identify } = await import('./trial/identify')
  await identify(images)
} else if (phase === 'news' && news.length > 1) {
  const { writeNews } = await import('./trial/news')
  await writeNews(news[0], news.slice(1))
} else if (phase === 'models') {
  // The provider's free model list, to spot ids that are gone.
  for (const { provider, baseUrl, apiKey } of ofKind('text')) {
    Object.assign(session, { provider, baseUrl, seen: [] })
    await fetch(`${baseUrl}/models`, {
      headers: { authorization: `Bearer ${apiKey}` },
    })
    const body = session.seen[0]?.body as { data?: { id: string }[] }
    const ids = body?.data?.map(({ id }) => id) ?? []
    record({ phase, provider, status: session.seen[0]?.status, ids })
  }
} else if (phase === 'account') {
  // OpenRouter's documented, free key endpoint.
  const model = chosen.find((m) => m.provider === 'openrouter')
  if (model) {
    const { provider, baseUrl, apiKey } = model
    Object.assign(session, { provider, baseUrl, seen: [] })
    await fetch(`${baseUrl}/key`, {
      headers: { authorization: `Bearer ${apiKey}` },
    })
    const { label, creator_user_id, ...data } = ((session.seen[0]?.body as Body)
      ?.data ?? {}) as Record<string, unknown>
    record({ phase, provider, status: session.seen[0]?.status, data })
  }
} else {
  console.error('unknown phase')
  process.exitCode = 1
}
process.exit()
