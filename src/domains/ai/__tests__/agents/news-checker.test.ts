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
    await checkNewsArticle(input, { writerProvider: 'gemini' })

    const agent = define.mock.calls[0][0]
    expect(agent.models.exclude).toContain('gemini')
    expect(agent.external).toEqual(['facts', 'article'])
    expect(run).toHaveBeenCalledWith(input, expect.anything())
  })

  it('answers with a strict schema', async () => {
    await checkNewsArticle(input, { writerProvider: 'gemini' })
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
