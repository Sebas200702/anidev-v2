import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ask, model } from './news-researcher-support'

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

describe('the lines of a research run', () => {
  it('returns only lines its tools answered, each with its entry', async () => {
    run.mockImplementation(
      model(
        [
          ['find_subject', { name: 'Hideshi Hino' }],
          ['person_dossier', { id: 4735 }],
        ],
        { subject: 1, facts: [1, 2, 2, 99] }
      )
    )
    expect(await ask()).toMatchObject({
      ok: true,
      output: {
        subject: { type: 'staff', id: 4735, match: 'sure' },
        facts: [
          {
            entry: 'staff:4735',
            text: 'sure staff 4735 Hideshi Hino (born 1946)',
          },
          {
            entry: 'staff:4735',
            text: 'work: manga 5 Akai Hebi (1983), Story',
          },
        ],
      },
    })
  })

  it('numbers the lines the model reads', async () => {
    let read: string[] = []
    run.mockImplementation(async (spec, sent, options) => {
      const answer = await model([['work_dossier', { type: 'manga', id: 5 }]], {
        subject: null,
        facts: [2],
      })(spec, sent, options)
      read = answer.seen
      return answer
    })
    const result = await ask()
    expect(read[0]).toContain('1| format: Manga\n2| magazine: Comet')
    expect(result).toMatchObject({
      output: { facts: [{ entry: 'manga:5', text: 'magazine: Comet' }] },
    })
  })

  it('numbers search hits too', async () => {
    run.mockImplementation(
      model([['search_catalog', { query: 'Comet', catalog: 'magazines' }]], {
        subject: null,
        facts: [1],
      })
    )
    expect(await ask()).toMatchObject({
      output: { facts: [{ entry: 'magazines:9', text: 'magazines 9 Comet' }] },
    })
  })

  it('never gives a verdict line as a fact', async () => {
    run.mockImplementation(
      model([['check_facts', { subject: { type: 'staff', id: 4735 } }]], {
        subject: null,
        facts: [1],
      })
    )
    expect(await ask()).toMatchObject({ output: { facts: [] } })
  })

  it('keeps sure what find_subject was sure of', async () => {
    run.mockImplementation(
      model(
        [
          ['find_subject', { name: 'Hideshi Hino' }],
          ['person_dossier', { id: 4735 }],
        ],
        { subject: 2, facts: [] }
      )
    )
    expect(await ask()).toMatchObject({
      output: { subject: { id: 4735, match: 'sure' } },
    })
  })
})
