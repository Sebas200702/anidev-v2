/**
 * The real news writer and its check, on one provider at a time. Runs the
 * quota ledger too, so it needs a local `REDIS_URL`.
 */
import { checkNewsDraft, writeNewsArticle } from '@ai/agents'
import { env } from '@config/env'
import { PROVIDERS } from '@lib/ai/providers/entries'
import { activeModels } from '@lib/ai/providers/active'
import { session } from './guard'
import { NEWS_STORIES } from './news-stories'
import { record, refusalOf } from './state'

const onlyOne = (provider: string) => {
  const others = PROVIDERS.map(({ id }) => id).filter((id) => id !== provider)
  ;(env as Record<string, unknown>).AI_PROVIDER_DENYLIST = others.join(',')
}

/** @param runs - `story:language`, e.g. `firefly:es` */
export const writeNews = async (provider: string, runs: string[]) => {
  onlyOne(provider)
  const model = activeModels().find((m) => m.modality === 'text')
  for (const run of runs) {
    const [story, language = 'es'] = run.split(':')
    const row = { phase: 'news', provider, story, language }
    const refusal = model ? refusalOf(provider) : 'not configured'
    if (!model || refusal || !NEWS_STORIES[story]) {
      record({ ...row, skipped: refusal ?? 'unknown story' })
      continue
    }
    Object.assign(session, { provider, baseUrl: model.baseUrl, seen: [] })
    const input = { ...NEWS_STORIES[story], language: language as 'es' | 'en' }
    const result = await writeNewsArticle(input)
    record({
      ...row,
      ...(result.ok
        ? {
            ok: true,
            output: result.output,
            warnings: checkNewsDraft(input, result.output),
            usage: result.usage,
            latencyMs: result.latencyMs,
          }
        : { ok: false, code: result.error.code }),
      statuses: session.seen.map(({ status, bodyMs }) => ({ status, bodyMs })),
    })
  }
}
