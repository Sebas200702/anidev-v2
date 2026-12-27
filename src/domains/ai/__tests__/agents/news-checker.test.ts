import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkNewsArticle } from '@ai/agents/news-checker'

const run = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@ai/repositories/ai-usage', () => ({ connectAiUsage: vi.fn() }))
vi.mock('@ai/agents/news-writer/lines', async (original) => ({
  ...(await original<object>()),
  runLines: run,
}))

const input = {
  facts: [{ id: 'f1', text: 'x' }],
  article: { headline: 'h', standfirst: 's', paragraphs: ['p'] },
}

beforeEach(() => {
  run.mockReset().mockResolvedValue({ ok: false })
})

describe('checkNewsArticle', () => {
  it('never uses the provider that wrote, and treats feed text as data', async () => {
    await checkNewsArticle(input, {
      writerProvider: 'gemini',
      writerModel: 'gemini-3.5-flash-lite',
    })

    const agent = run.mock.calls[0][0]
    expect(agent.models.exclude).toContain('gemini')
    const prompt = agent.render(input)
    expect(prompt).toContain('<data source="facts">\nNews facts:\nf1 x')
    expect(prompt).toContain('<data source="article">\nHeadline: h')
    expect(run.mock.calls[0][1]).toEqual(input)
  })

  it.each([
    ['requesty', 'google/gemma-4-31b-it'],
    ['openrouter', 'google/gemma-4-31b-it:free'],
    ['cloudflare', '@cf/google/gemma-4-26b-a4b-it'],
  ])('excludes the model family of %s %s', async (writerProvider, model) => {
    await checkNewsArticle(input, { writerProvider, writerModel: model })

    const { exclude } = run.mock.calls[0][0].models
    expect(exclude).toEqual(
      expect.arrayContaining([
        writerProvider,
        'google/gemma-4-31b-it',
        'google/gemma-4-31b-it:free',
        '@cf/google/gemma-4-26b-a4b-it',
      ])
    )
    expect(exclude).not.toContain('gemini-3.5-flash-lite')
  })

  it('never reads with a router, whose model is unknown', async () => {
    await checkNewsArticle(input, {
      writerProvider: 'gemini',
      writerModel: 'gemini-3.5-flash-lite',
    })

    expect(run.mock.calls[0][0].models.exclude).toContain('kilo-auto/free')
  })

  it('has no reader for a writer behind a router', async () => {
    const result = await checkNewsArticle(input, {
      writerProvider: 'kilo',
      writerModel: 'kilo-auto/free',
    })

    expect(result.ok).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('answers with a strict schema', async () => {
    await checkNewsArticle(input, {
      writerProvider: 'gemini',
      writerModel: 'gemini-3.5-flash-lite',
    })
    const { outputSchema } = run.mock.calls[0][0]

    expect(outputSchema.safeParse({ agrees: true, findings: [] }).success).toBe(
      true
    )
    expect(
      outputSchema.safeParse({ agrees: true, findings: [], publish: true })
        .success
    ).toBe(false)
  })
})
