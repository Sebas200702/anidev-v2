import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { setAiRecorder } from '@lib/ai'
import { logger } from '@utils/logger-util'
import { resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  httpError,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'

// A custom recorder is under test here, not the usage history.
vi.mock('@ai/repositories/ai-usage', () => ({ connectAiUsage: vi.fn() }))
vi.mock('@config/env', async () => ({
  env: (await import('@lib/ai/__tests__/support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('@lib/ai/__tests__/support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('@lib/ai/__tests__/support/fake-provider'))
    .createModel,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const agent = defineAgent({
  name: 'headline',
  instructions: 'secret-prompt',
  inputSchema: z.string(),
  outputSchema: z.object({ title: z.string() }),
})
const run = () => agent.run('secret-input')
const logged = () =>
  JSON.stringify(
    [logger.info, logger.warn, logger.error].map(
      (fn) => vi.mocked(fn).mock.calls
    )
  )

beforeEach(() => {
  vi.clearAllMocks()
  resetWorld()
})

describe('logs and records', () => {
  it('never logs or returns prompts, keys or provider messages', async () => {
    behaviours.set('groq', httpError(401))
    behaviours.set('cloudflare', reply('secret-model-output'))
    behaviours.set('openrouter', reply('{"title":1,"x":"secret-model-output"}'))
    const records: unknown[] = []
    setAiRecorder((record) => {
      records.push(record)
    })
    const result = await run()
    await vi.waitFor(() => expect(records).toHaveLength(6))
    const text = logged() + JSON.stringify([result, records])
    expect(text).not.toMatch(/secret-|groq-key|router-key|"token"/)
    setAiRecorder()
  })

  it('records every attempt and survives a failing recorder', async () => {
    const records: unknown[] = []
    setAiRecorder(async (record) => {
      records.push(record)
      throw new Error('db down')
    })
    behaviours.set('groq', httpError(500))
    expect(await run()).toMatchObject({ ok: true })
    await vi.waitFor(() => expect(records).toHaveLength(2))
    expect(records[0]).toMatchObject({
      agent: 'headline',
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      modality: 'text',
      status: 'server-error',
    })
    expect(records[1]).toMatchObject({
      status: 'success',
      usage: { inputTokens: 100 },
    })
    setAiRecorder()
  })
})
