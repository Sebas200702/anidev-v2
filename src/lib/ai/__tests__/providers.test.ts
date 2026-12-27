import { beforeEach, describe, expect, it, vi } from 'vitest'
import { activeModels } from '@lib/ai/providers'
import { env, resetWorld } from './support/harness'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))

beforeEach(resetWorld)

describe('providers', () => {
  it('has none active without keys', () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(activeModels()).toEqual([])
  })

  it('activates only the providers with keys', () => {
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    const active = new Set(activeModels().map(({ provider }) => provider))
    expect([...active]).toEqual(['groq'])
  })

  it('needs the Cloudflare account id and puts it in the URL', () => {
    const cloudflare = () =>
      activeModels().find(({ provider }) => provider === 'cloudflare')
    expect(cloudflare()?.baseUrl).toBe(
      'https://api.cloudflare.com/client/v4/accounts/account/ai/v1'
    )
    delete env.AI_CLOUDFLARE_ACCOUNT_ID
    expect(cloudflare()).toBeUndefined()
  })
})
