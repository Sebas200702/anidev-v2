/**
 * The runner does not depend on what a call returns.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { runJob } from '@lib/ai/runner'
import { resetWorld } from './support/harness'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('./support/fake-redis')).redis,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))
vi.mock('@lib/ai/providers/entries', () => ({
  PROVIDERS: [
    {
      id: 'fake',
      baseUrl: 'https://fake.test/v1',
      keyEnv: 'AI_GROQ_API_KEY',
      terms: 'production',
      trainsOnInputs: false,
      source: 'https://fake.test/limits',
      limits: [{ unit: 'images', window: 'day', max: 10 }],
      models: [
        { id: 'writer', modality: 'text', structuredOutput: 'prompt' },
        { id: 'painter', modality: 'image', structuredOutput: 'prompt' },
      ],
    },
  ],
}))

beforeEach(resetWorld)

describe('non-text executor', () => {
  it('rotates and meters a non-text executor', async () => {
    const seen: string[] = []
    const executor = {
      estimate: () => ({ images: 2 }),
      call: async (model: { model: string }) => {
        seen.push(model.model)
        return { ok: true as const, output: new Uint8Array([1]), usage: {} }
      },
    }
    const result = await runJob(
      { agent: 'p', modality: 'image', input: null },
      executor
    )
    expect(result).toMatchObject({
      ok: true,
      model: 'painter',
      output: new Uint8Array([1]),
      usage: { images: 2 },
    })
    expect(seen).toEqual(['painter'])
  })
})
