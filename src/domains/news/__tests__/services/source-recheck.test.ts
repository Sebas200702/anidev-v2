/** At publish the pages are read again, within a few seconds. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pageHash } from '@news/utils/evidence'

const read = vi.fn()
vi.mock('@news/services/source-pages/reader', () => ({
  pageReader: (url: string) => read(url),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
vi.mock('@news/mappers/source-page', () => ({
  toSourcePage: (html: string) => ({
    paragraphs: ['Head', ...html.split('|')],
  }),
}))

const { checkPages } = await import('@news/services/source-pages/check')

const url = 'https://animecorner.me/a'
const signals = [
  { url, title: 'T', sourceName: 'Anime Corner', publishedAt: null, facts: {} },
]
const recorded = [{ url, hash: pageHash(['Head', 'one', 'two']) }]
const check = () => checkPages(recorded, signals, 50)

beforeEach(() => {
  read.mockReset()
})

describe('checkPages', () => {
  it('says nothing of a page that stands', async () => {
    read.mockResolvedValue('one|two')
    expect(await check()).toEqual({ changed: [], unchecked: [] })
  })

  it('tells a page that changed', async () => {
    read.mockResolvedValue('one|three')
    expect(await check()).toEqual({
      changed: [{ url, state: 'changed' }],
      unchecked: [],
    })
  })

  it.each(['HTTP 404', 'HTTP 410'])('tells a page gone by %s', async (why) => {
    read.mockRejectedValue(new Error(why))
    expect((await check()).changed).toEqual([{ url, state: 'gone' }])
  })

  it('records one that does not answer in time', async () => {
    read.mockReturnValue(new Promise(() => {}))
    expect(await check()).toEqual({ changed: [], unchecked: [url] })
  })

  it('records one that fails in another way', async () => {
    read.mockRejectedValue(new Error('HTTP 503'))
    expect((await check()).unchecked).toEqual([url])
  })
})
