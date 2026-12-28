/**
 * One table over every registry entry, instead of a test per provider.
 */
import { describe, expect, it } from 'vitest'
import { aiEnvShape } from '@config/env-ai'
import { PROVIDERS } from '@lib/ai/providers/entries'
import type { QuotaLimit } from '@lib/ai/types'

const DAY = 'requests/day'
const MONTH = 'requests/month'
const ids = PROVIDERS.map(({ id }) => id)

const short = (limits: readonly QuotaLimit[] = []) =>
  limits.map((l) => `${l.max} ${l.unit}/${l.window}`)

const unique = (values: string[]) =>
  expect(new Set(values).size).toBe(values.length)

describe('registry', () => {
  it('holds the providers in tie-break order', () => {
    expect(ids).toEqual([
      'groq',
      'cloudflare',
      'openrouter',
      'gemini',
      'zai',
      'requesty',
      'cohere',
      'nvidia',
      'kilo',
      'ovhcloud',
    ])
    unique(ids)
  })

  it.each(PROVIDERS.map((p) => [p.id, p] as const))(
    '%s is complete',
    (_id, provider) => {
      const url = new URL(provider.baseUrl.replace('{account}', 'a'))
      expect(url.protocol).toBe('https:')
      expect(new URL(provider.source).protocol).toBe('https:')
      if (provider.keyEnv) {
        expect(Object.keys(aiEnvShape)).toContain(provider.keyEnv)
      }
      unique(provider.models.map((m) => `${m.modality}:${m.id}`))
      expect(provider.models.length).toBeGreaterThan(0)
      for (const model of provider.models) {
        expect(['text', 'vision']).toContain(model.modality)
        const limits = [...provider.limits, ...(model.limits ?? [])]
        expect(limits.length).toBeGreaterThan(0)
        for (const { max } of limits) {
          expect(Number.isInteger(max) && max > 0).toBe(true)
        }
        expect(Boolean(model.vision)).toBe(model.modality === 'vision')
        if (!model.vision) continue
        const { maxImages, maxBytes, tokensPerImage } = model.vision
        expect(Math.min(maxImages, maxBytes, tokensPerImage)).toBeGreaterThan(0)
      }
    }
  )

  it('lists the models of each modality', () => {
    const table = Object.fromEntries(
      PROVIDERS.map((p) => [p.id, p.models.map((m) => `${m.modality} ${m.id}`)])
    )
    expect(table).toEqual({
      groq: [
        'text openai/gpt-oss-120b',
        'text openai/gpt-oss-20b',
        'vision qwen/qwen3.8-27b',
      ],
      cloudflare: [
        'text @cf/google/gemma-4-26b-a4b-it',
        'text @cf/mistralai/mistral-small-3.1-24b-instruct',
        'text @cf/openai/gpt-oss-120b',
        'text @cf/qwen/qwen3-30b-a3b-fp8',
      ],
      openrouter: [
        'text google/gemma-4-31b-it:free',
        'vision google/gemma-4-31b-it:free',
      ],
      gemini: ['text gemini-3.5-flash-lite', 'vision gemini-3.5-flash-lite'],
      zai: ['text glm-4.7-flash'],
      requesty: ['text google/gemma-4-31b-it'],
      cohere: ['text command-a-plus-05-2026'],
      nvidia: ['text qwen/qwen4-35b-a3b'],
      kilo: ['text kilo-auto/free'],
      ovhcloud: ['text Qwen3.8-27B'],
    })
  })

  it('reserves the reasoning tokens measured in the trial', () => {
    const reserves = Object.fromEntries(
      PROVIDERS.flatMap((p) =>
        p.models
          // Mistral does not reason.
          .filter((m) => m.modality === 'text' && !m.id.includes('mistral'))
          .map((m) => [
            m.id.startsWith('@cf/openai') ? 'cloudflare-gpt' : p.id,
            m.reasoningTokens,
          ])
      )
    )
    expect(reserves).toMatchObject({
      cloudflare: 2048,
      'cloudflare-gpt': 1024,
      zai: 2048,
      requesty: 2048,
      cohere: 2048,
      kilo: 4096,
    })
  })

  it('puts limits shared by the whole account in the account scope', () => {
    const account = Object.fromEntries(
      PROVIDERS.map((p) => [p.id, short(p.limits)])
    )
    expect(account.openrouter).toContain(`50 ${DAY}`)
    expect(account.requesty).toContain(`200 ${DAY}`)
    expect(account.cohere).toContain(`1000 ${MONTH}`)
    expect(account.cloudflare).toEqual(['10000 neurons/day'])
  })

  it('resets Gemini at midnight Pacific', () => {
    const zone = PROVIDERS.find(({ id }) => id === 'gemini')?.timeZone
    expect(zone).toBe('America/Los_Angeles')
  })

  it('has no NVIDIA vision model: its terms ban personal data (S13)', () => {
    const nvidia = PROVIDERS.find(({ id }) => id === 'nvidia')
    expect(nvidia?.models.map((m) => m.modality)).toEqual(['text'])
  })

  it('needs no key only for OVHcloud', () => {
    expect(PROVIDERS.filter((p) => !p.keyEnv).map((p) => p.id)).toEqual([
      'ovhcloud',
    ])
  })
})
