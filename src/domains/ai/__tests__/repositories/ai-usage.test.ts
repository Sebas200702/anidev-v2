import { beforeEach, describe, expect, it, vi } from 'vitest'
import { connectAiUsage } from '@ai/repositories/ai-usage'
import { recordAttempt, setAiRecorder } from '@lib/ai/recorder'
import type { AiAttemptRecord } from '@lib/ai/types'
import { logger } from '@utils/logger-util'

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>)
const world = vi.hoisted(() => ({
  values: vi.fn(),
  returning: vi.fn(),
  where: vi.fn(),
}))

vi.mock('@config/env', () => ({ env }))
vi.mock('@db/client', () => ({
  db: {
    insert: () => ({
      values: (row: unknown) => {
        world.values(row)
        return { returning: world.returning }
      },
    }),
    delete: () => ({ where: world.where }),
  },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const record: AiAttemptRecord = {
  agent: 'headline',
  provider: 'groq',
  model: 'openai/gpt-oss-120b',
  modality: 'text',
  status: 'success',
  usage: { inputTokens: 100, outputTokens: 20 },
  latencyMs: 12.6,
  at: new Date('2026-12-26T10:00:00Z'),
}
const saved = async (changes: Partial<AiAttemptRecord> = {}) => {
  recordAttempt({ ...record, ...changes })
  await vi.waitFor(() => expect(world.values).toHaveBeenCalled())
  return world.values.mock.calls[0]?.[0]
}

beforeEach(() => {
  vi.clearAllMocks()
  env.DATABASE_URL = 'postgres://test'
  world.returning.mockResolvedValue([{ id: 100_007 }])
  world.where.mockResolvedValue(undefined)
})

connectAiUsage()

describe('AI usage history', () => {
  it('logs the call and stores one row', async () => {
    expect(await saved()).toEqual({
      agent: 'headline',
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      modality: 'text',
      status: 'success',
      inputTokens: 100,
      outputTokens: 20,
      amount: null,
      unit: null,
      latencyMs: 13,
      createdAt: record.at,
    })
    expect(logger.info).toHaveBeenCalledWith(record, 'AI call')
  })

  it('stores the amount in the unit of the provider', async () => {
    const row = await saved({
      provider: 'cloudflare',
      model: '@cf/google/gemma-4-26b-a4b-it',
      usage: { inputTokens: 1000, outputTokens: 1000 },
    })
    expect(row).toMatchObject({ unit: 'neurons', amount: 37 })
  })

  it('stores the modality of the call and leaves unknown values empty', async () => {
    const row = await saved({
      model: 'unlisted',
      modality: 'image',
      usage: { images: 2 },
    })
    expect(row).toMatchObject({
      modality: 'image',
      inputTokens: null,
      outputTokens: null,
      unit: 'images',
      amount: 2,
    })
  })

  it('charges nothing to a call that never reached the provider', async () => {
    const row = await saved({ provider: 'cloudflare', usage: {} })
    expect(row).toMatchObject({ unit: null, amount: null, inputTokens: null })
  })

  it('prunes the rows beyond the cap', async () => {
    await saved()
    await vi.waitFor(() => expect(world.where).toHaveBeenCalledOnce())
  })

  it('does not make the caller wait for the insert', async () => {
    world.returning.mockReturnValue(new Promise(() => {}))
    expect(recordAttempt(record)).toBeUndefined()
    await vi.waitFor(() => expect(world.values).toHaveBeenCalled())
    expect(world.where).not.toHaveBeenCalled()
  })

  it('logs a failed write by error name only', async () => {
    world.returning.mockRejectedValue(new TypeError('secret params'))
    await saved()
    await vi.waitFor(() =>
      expect(logger.warn).toHaveBeenCalledWith(
        { agent: 'headline', provider: 'groq', error: 'InfraError' },
        'AI call not stored'
      )
    )
    expect(JSON.stringify(vi.mocked(logger.warn).mock.calls)).not.toContain(
      'secret'
    )
  })

  it('only logs without a database URL', async () => {
    env.DATABASE_URL = undefined
    recordAttempt(record)
    await vi.dynamicImportSettled()
    expect(logger.info).toHaveBeenCalled()
    expect(world.values).not.toHaveBeenCalled()
  })

  it('connects only once', async () => {
    setAiRecorder()
    connectAiUsage()
    recordAttempt(record)
    await vi.dynamicImportSettled()
    expect(world.values).not.toHaveBeenCalled()
  })
})
