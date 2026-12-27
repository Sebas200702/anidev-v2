/**
 * The usage history is wired when an agent runs, not when it is imported.
 */
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { connectAiUsage } from '@ai/repositories/ai-usage'

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/repositories/ai-usage', () => ({ connectAiUsage: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const agent = defineAgent({
  name: 'a',
  instructions: 'x',
  inputSchema: z.string(),
  outputSchema: z.string(),
})

describe('usage history connection', () => {
  it('connects on run, not on import', async () => {
    expect(connectAiUsage).not.toHaveBeenCalled()
    await agent.run('y')
    expect(connectAiUsage).toHaveBeenCalledOnce()
  })
})
