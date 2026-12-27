import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkNewsArticle } from '@ai/agents/news-checker'

const run = vi.hoisted(() => vi.fn())
const define = vi.hoisted(() => vi.fn())
vi.mock('@ai/agents/define-agent', () => ({ defineAgent: define }))

const input = {
  facts: [{ id: 'f1', text: 'x' }],
  article: { headline: 'h', standfirst: 's', paragraphs: ['p'] },
}

beforeEach(() => {
  define.mockReset().mockReturnValue({ run })
  run.mockReset().mockResolvedValue({ ok: false })
})

describe('checkNewsArticle', () => {
  it('never uses the provider that wrote, and treats feed text as data', async () => {
    await checkNewsArticle(input, {
      writerProvider: 'gemini',
      writerModel: 'gemini-3.5-flash-lite',
    })

    const agent = define.mock.calls[0][0]
    expect(agent.models.exclude).toContain('gemini')
    expect(agent.external).toEqual(['facts', 'article'])
    expect(run).toHaveBeenCalledWith(input, expect.anything())
  })

  it.each([
    ['requesty', 'google/gemma-4-31b-it'],
    ['openrouter', 'google/gemma-4-31b-it:free'],
    ['cloudflare', '@cf/google/gemma-4-26b-a4b-it'],
  ])('excludes the model family of %s %s', async (writerProvider, model) => {
    await checkNewsArticle(input, { writerProvider, writerModel: model })

    const { exclude } = define.mock.calls[0][0].models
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

    expect(define.mock.calls[0][0].models.exclude).toContain('kilo-auto/free')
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
    const { outputSchema } = define.mock.calls[0][0]

    expect(outputSchema.safeParse({ agrees: true, findings: [] }).success).toBe(
      true
    )
    expect(
      outputSchema.safeParse({ agrees: true, findings: [], publish: true })
        .success
    ).toBe(false)
  })
})
