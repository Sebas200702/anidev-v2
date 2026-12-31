import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NEWS_RESEARCHER_TOOLS, researchNews } from '@ai/agents/news-researcher'
import { ask, input, tools } from './news-researcher-support'

const run = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/client', () => ({ redis: {} }))
vi.mock('@ai/agents/define-agent', () => ({
  defineAgent: (spec: object) => ({
    run: (input: unknown, options: unknown) => run(spec, input, options),
  }),
}))

beforeEach(() => {
  run.mockReset()
})

describe('news-researcher', () => {
  it('declares its five tools, four steps and no page text', async () => {
    run.mockResolvedValue({ ok: false })
    await ask()
    const [spec, sent] = run.mock.calls[0]
    expect(spec.tools).toEqual(NEWS_RESEARCHER_TOOLS)
    expect(spec.limits.maxSteps).toBe(4)
    expect(spec.limits.maxAttempts).toBe(2)
    expect(spec.models.exclude).toContain('openai/gpt-oss-120b')
    expect(spec.external).toEqual(['title', 'facts'])
    expect(Object.keys(sent).sort()).toEqual(['background', 'facts', 'title'])
  })

  it('keeps the subject code already found', async () => {
    run.mockResolvedValue({ ok: true, output: { subject: null, facts: [] } })
    const subject = { type: 'staff', id: 4735, name: 'x', match: 'sure' }
    expect(await ask({ subject })).toMatchObject({
      output: { subject: { type: 'staff', id: 4735, match: 'sure' } },
    })
  })

  it('is refused without exactly its tools', async () => {
    const result = await researchNews(input, { tools: tools.slice(1) })
    expect(result).toMatchObject({ ok: false })
    expect(run).not.toHaveBeenCalled()
  })
})
