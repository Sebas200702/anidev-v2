/**
 * The real image search agent on local images. Deny every provider but one in
 * `AI_PROVIDER_DENYLIST`: the guard sends to a single one. Needs Dragonfly for
 * the quota ledger.
 */
import { identifyAnime } from '@ai/agents/anime-identification'
import { activeModels } from '@lib/ai/providers/active'
import { downscaleForLlm } from '@search/services/image-search/normalize-image'
import { session } from './guard'
import { redact } from './redact'
import { record } from './state'

export const identify = async (paths: string[]) => {
  const models = activeModels().filter(({ modality }) => modality === 'vision')
  const [model] = models
  if (models.length !== 1 || !model) {
    throw new Error('Leave exactly one vision provider out of the denylist')
  }
  const { provider, baseUrl } = model
  for (const path of paths) {
    Object.assign(session, { provider, baseUrl, seen: [] })
    const bytes = new Uint8Array(await Bun.file(path).arrayBuffer())
    const small = await downscaleForLlm({ bytes, mimeType: 'image/jpeg' })
    if (!small?.bytes) throw new Error(`Image cannot be read: ${path}`)
    const startedAt = performance.now()
    const run = await identifyAnime(
      { bytes: small.bytes, mediaType: 'image/jpeg' },
      { budgetMs: 5000 }
    )
    const [seen] = session.seen
    record({
      phase: 'identify',
      provider,
      image: path.split('/').at(-1),
      latencyMs: Math.round(performance.now() - startedAt),
      status: seen?.status,
      headers: seen?.headers,
      output: run.ok ? run.output : undefined,
      failure: run.ok ? undefined : redact(run.error.code),
    })
  }
}
