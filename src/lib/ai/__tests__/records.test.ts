import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent, setAiRecorder } from '@lib/ai'
import { logger } from '@utils/logger-util'
import { resetWorld } from './support/harness'
import { behaviours, httpError } from './support/fake-provider'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('./support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('./support/fake-provider')).createModel,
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
    behaviours.set('cloudflare', httpError(400))
    const result = await run()
    const text = logged() + JSON.stringify(result)
    expect(text).not.toMatch(/secret-|groq-key|router-key|"token"/)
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
      status: 'server-error',
    })
    expect(records[1]).toMatchObject({
      status: 'success',
      usage: { inputTokens: 100 },
    })
    setAiRecorder()
  })
})
