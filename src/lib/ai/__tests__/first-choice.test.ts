/** A model added for the news is no other agent's first choice. */
import { describe, expect, it, vi } from 'vitest'
import { eligibleModels } from '@lib/ai/providers'
import { rankModels } from '@lib/ai/runner/rank'

vi.mock('@config/env', () => ({
  env: {
    AI_GROQ_API_KEY: 'k',
    AI_GEMINI_API_KEY: 'k',
    AI_CLOUDFLARE_ACCOUNT_ID: 'a',
    AI_CLOUDFLARE_API_TOKEN: 'k',
    AI_OPENROUTER_API_KEY: 'k',
  },
}))
vi.mock('@lib/ai/cooldown', () => ({ isCoolingDown: async () => false }))
/** Shares by provider: the models of one share its account. */
const shares = vi.hoisted(() => ({ of: {} as Record<string, number> }))
vi.mock('@lib/ai/quota', () => ({
  remainingShare: async ({ provider }: { provider: string }) =>
    shares.of[provider] ?? 0.5,
}))

const ADDED = '@cf/openai/gpt-oss-120b'

describe('the gpt-oss of Cloudflare', () => {
  it.each([
    ['nobody preferred, all the same', 'text', undefined, {}],
    ['Cloudflare has the most left', 'text', undefined, { cloudflare: 0.9 }],
    ['the provider is preferred', 'text', ['cloudflare'], {}],
    ['image agents', 'vision', ['gemini', 'groq'], { cloudflare: 0.9 }],
  ] as const)(
    'changes no first choice: %s',
    async (_, modality, prefer, left) => {
      shares.of = left
      const all = eligibleModels(modality)
      const preference = prefer && { prefer: [...prefer] }
      const [first] = await rankModels(all, preference)
      const [before] = await rankModels(
        all.filter(({ model }) => model !== ADDED),
        preference
      )
      expect(first.model).toBe(before.model)
      expect(first.model).not.toBe(ADDED)
    }
  )

  it('is there to be asked by name', async () => {
    const [first] = await rankModels(eligibleModels('text'), {
      prefer: [ADDED],
    })
    expect(first.model).toBe(ADDED)
  })
})
