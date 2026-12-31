import { describe, expect, it, vi } from 'vitest'
import { lookUp } from '@news/services/composer/lookups'
import type { StoryInput, StoryMaterial } from '@news/utils/story-input'

const mocks = vi.hoisted(() => ({ find: vi.fn(), call: vi.fn() }))

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@news/services/subject-lookup', () => ({ findSubject: mocks.find }))
vi.mock('@news/tools/person-dossier', () => ({
  personDossierTool: { call: mocks.call },
}))

const story = {
  events: ['death'],
  work: 'Ken Abe',
  eventName: null,
  about: [
    { kind: 'died', value: '2026-12-21' },
    { kind: 'age', value: '80' },
    { kind: 'knownFor', value: 'Foo' },
  ],
} as unknown as StoryInput
const material = { entries: [] } as unknown as StoryMaterial
const match = (kind: 'sure' | 'possible') => [{ id: 7, match: kind }]
const block = '<data>\nname: Ken Abe\nwork: manga 3 Foo (1990), Story\n</data>'

describe('lookUp', () => {
  it('reads the dossier of a sure person, found by what the news says', async () => {
    mocks.find.mockResolvedValue(match('sure'))
    mocks.call.mockResolvedValue(block)

    const found = await lookUp(material, story)

    expect(mocks.find).toHaveBeenCalledWith({
      name: 'Ken Abe',
      kind: 'person',
      hints: { died: '2026-12-21', age: 80, knownFor: ['Foo'] },
    })
    expect(found.subject).toEqual({ type: 'staff', id: 7 })
    expect(found.lines).toEqual([
      { text: 'Our catalog (background): name: Ken Abe' },
      { text: 'Our catalog (background): work: manga 3 Foo (1990), Story' },
    ])
  })

  it('gives nothing about a possible one', async () => {
    mocks.find.mockResolvedValue(match('possible'))
    mocks.call.mockClear()

    expect(await lookUp(material, story)).toEqual({ lines: [] })
    expect(mocks.call).not.toHaveBeenCalled()
  })

  it('searches nobody for news of no death', async () => {
    mocks.find.mockClear()

    await lookUp(material, { ...story, events: ['cast'] })

    expect(mocks.find).not.toHaveBeenCalled()
  })
})
