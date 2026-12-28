import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newLedger } from '@news/services/composer/ledger'
import { research } from '@news/services/composer/research'
import type { StoryInput } from '@news/utils/story-input'
import { PREMISE } from '@news/utils/story-input/premise'

const mocks = vi.hoisted(() => ({ find: vi.fn(), run: vi.fn() }))

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn() },
}))
vi.mock('@news/services/subject-lookup', () => ({ findSubject: mocks.find }))
vi.mock('@ai/agents/news-researcher', () => ({ researchNews: mocks.run }))
vi.mock('@news/tools', () => ({
  findSubjectTool: {},
  workDossierTool: {},
  personDossierTool: {},
  checkFactsTool: {},
}))
vi.mock('@search/tools', () => ({ searchCatalogTool: {} }))

const story = {
  events: ['trailer'],
  work: 'Paper Lantern',
  eventName: null,
  input: { facts: [{ text: 'A trailer' }], catalog: [] },
} as unknown as StoryInput

const dossier = (title = 'Paper Lantern') => ({
  ok: true,
  attempts: 1,
  requests: 2,
  usage: { inputTokens: 10, outputTokens: 5 },
  output: {
    subject: { type: 'anime', id: 9, match: 'possible' },
    facts: [
      { entry: 'anime:9', text: `title: ${title}` },
      { entry: 'anime:9', text: 'premise: A lantern wakes.' },
    ],
  },
})

const ask = (
  lines: { text: string }[] = [],
  ledger = newLedger(),
  isOn?: boolean
) =>
  research({
    title: 'Trailer',
    story,
    looked: { lines: [] },
    lines,
    pages: ['Paper Lantern gets a trailer.'],
    ledger,
    isOn: isOn ?? true,
  })

beforeEach(() => {
  mocks.find.mockReset().mockResolvedValue([{ id: 9 }])
  mocks.run.mockReset().mockResolvedValue(dossier())
})

describe('research', () => {
  it('is off until a measurement shows a benefit', async () => {
    expect(await ask([], newLedger(), false)).toEqual([])
    expect(mocks.run).not.toHaveBeenCalled()
  })

  it('is not asked when our lines hold the premise', async () => {
    expect(await ask([{ text: `${PREMISE}Paper Lantern: it is.` }])).toEqual([])
    expect(mocks.run).not.toHaveBeenCalled()
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('is not asked about what the catalog does not know', async () => {
    mocks.find.mockResolvedValue([])

    expect(await ask()).toEqual([])
    expect(mocks.run).not.toHaveBeenCalled()
  })

  it('adds its facts as background, and its requests to the ledger', async () => {
    const ledger = newLedger()

    const lines = await ask([], ledger)

    expect(lines).toEqual([
      { text: 'Our catalog (background): title: Paper Lantern' },
      { text: `${PREMISE}Paper Lantern: A lantern wakes.` },
    ])
    expect(ledger.steps).toMatchObject([{ step: 'researcher', requests: 2 }])
  })

  it('drops an entry that is not sure and that no page names', async () => {
    mocks.run.mockResolvedValue(dossier('Other Work'))

    expect(await ask()).toEqual([])
  })

  it('leaves our lines to stand when it fails', async () => {
    mocks.run.mockResolvedValue({ ok: false })

    expect(await ask()).toEqual([])
  })

  it('is not asked once the article has no request left', async () => {
    const ledger = newLedger()
    ledger.note('author', { requests: 10, tokens: 0, changed: 0 })

    expect(await ask([], ledger)).toEqual([])
    expect(mocks.run).not.toHaveBeenCalled()
    expect(ledger.decide('editor', { marked: 1 })).toBe(false)
    expect(ledger.decide('checker', { open: 1 })).toBe(false)
  })
})
