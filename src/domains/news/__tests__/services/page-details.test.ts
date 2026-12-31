/** How much of the pages a model is given, and nothing twice. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { material, signal } from '@news/__tests__/utils/story-material'
import { readStorySources } from '@news/services/composer/sources'
import { page, authorNewsArticle, readSourcePages, reset } from './gate-fakes'

beforeEach(reset)

const SHARED = 'The show is animated by Madhouse, as the first season was.'
const second = {
  ...page,
  number: 2,
  paragraphs: [
    page.paragraphs[0],
    SHARED.toUpperCase(),
    'A new visual of Fern came out.',
  ],
}

describe('the pages of a story', () => {
  it('give a paragraph two of them share only once', async () => {
    const first = { ...page, paragraphs: [...page.paragraphs, SHARED] }
    readSourcePages.mockResolvedValue({
      pages: [first, second],
      isSuspicious: false,
    })
    const signals = [signal(), signal({ sourceName: 'Anime Corner' })]
    signals[0].url = 'https://animecorner.me/a'
    await readStorySources(material({ signals }))
    const [pages] = authorNewsArticle.mock.calls[0]
    expect(pages[0]).toEqual(first)
    // Each keeps its own headline.
    expect(pages[1].paragraphs).toEqual([
      page.paragraphs[0],
      'A new visual of Fern came out.',
    ])
  })
})
