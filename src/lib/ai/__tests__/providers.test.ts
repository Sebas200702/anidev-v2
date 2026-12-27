import { beforeEach, describe, expect, it, vi } from 'vitest'
import { activeModels, PROVIDERS } from '@lib/ai/providers'
import { env, resetWorld } from './support/harness'

vi.mock('@config/env', async () => ({
  env: (await import('./support/harness')).env,
}))

beforeEach(resetWorld)

const limitsOf = (limits: { max: number; unit: string; window: string }[]) =>
  limits.map((l) => `${l.max} ${l.unit}/${l.window}`)

describe('providers', () => {
  it('has none active without keys', () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(activeModels()).toEqual([])
  })

  it('activates only the providers with keys', () => {
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    expect(activeModels().map(({ provider }) => provider)).toEqual(['groq'])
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

  it('declares who trains on inputs', () => {
    expect(PROVIDERS.map((p) => p.trainsOnInputs)).toEqual([
      false,
      false,
      'unknown',
    ])
  })

  it('declares the free limits and metadata of S4', () => {
    const table = PROVIDERS.map((p) => ({
      id: p.id,
      terms: p.terms,
      account: limitsOf([...p.limits]),
      model: limitsOf([...(p.models[0]?.limits ?? [])]),
    }))
    expect(table).toEqual([
      {
        id: 'groq',
        terms: 'production',
        account: [],
        model: [
          '10 requests/minute',
          '100 requests/day',
          '8000 tokens/minute',
          '200000 tokens/day',
        ],
      },
      {
        id: 'cloudflare',
        terms: 'unclear',
        account: ['10000 neurons/day'],
        model: [],
      },
      {
        id: 'openrouter',
        terms: 'unclear',
        account: ['20 requests/minute', '50 requests/day'],
        model: [],
      },
    ])
    for (const provider of PROVIDERS) {
      expect(provider.source).toMatch(/^https:/)
      expect(provider.keyEnv).toMatch(/^AI_/)
    }
  })
})
