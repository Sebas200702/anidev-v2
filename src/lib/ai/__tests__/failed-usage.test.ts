/** A run that fails still tells what its answers cost. */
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
      limits: [{ unit: 'requests', window: 'day', max: 10 }],
      models: ['a', 'b'].map((id) => ({
        id,
        modality: 'text',
        structuredOutput: 'prompt',
      })),
    },
  ],
}))

beforeEach(resetWorld)

describe('a failed run', () => {
  it('adds up the usage of every invalid answer', async () => {
    const result = await runJob(
      { agent: 'p', modality: 'text', input: null },
      {
        estimate: () => ({ inputTokens: 1, outputTokens: 1 }),
        call: async () => ({
          ok: false as const,
          usage: { inputTokens: 20, outputTokens: 7 },
        }),
      }
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.usage).toEqual({ inputTokens: 40, outputTokens: 14 })
  })
})
