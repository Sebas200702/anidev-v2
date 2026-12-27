/**
 * The AI usage table against a real Postgres. Deletes only its own rows.
 */
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS
const agent = `it-${randomUUID()}`

describe.skipIf(!enabled)('AI usage on Postgres', () => {
  afterAll(async () => {
    const { db } = await import('@db/client')
    const { aiCall } = await import('@db/schemas/ai-call')
    await db.delete(aiCall).where(eq(aiCall.agent, agent))
  })

  it('inserts a row and reads it back', async () => {
    const { aiUsageRepository } = await import('@ai/repositories/ai-usage')
    const { db } = await import('@db/client')
    const { aiCall } = await import('@db/schemas/ai-call')
    const at = new Date()
    await aiUsageRepository.record({
      agent,
      provider: 'cloudflare',
      model: '@cf/google/gemma-4-26b-a4b-it',
      modality: 'text',
      status: 'success',
      usage: { inputTokens: 1000, outputTokens: 1000 },
      latencyMs: 40,
      at,
    })
    const rows = await db.select().from(aiCall).where(eq(aiCall.agent, agent))
    expect(rows).toEqual([
      {
        id: expect.any(Number),
        agent,
        provider: 'cloudflare',
        model: '@cf/google/gemma-4-26b-a4b-it',
        modality: 'text',
        status: 'success',
        inputTokens: 1000,
        outputTokens: 1000,
        amount: 37,
        unit: 'neurons',
        latencyMs: 40,
        createdAt: at,
      },
    ])
  })
})
