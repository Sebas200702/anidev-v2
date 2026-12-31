import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { HOSTILE, pageOf } from '@news/__tests__/fixtures/hostile-pages'
import { toSourcePage } from '@news/mappers/source-page'
import { composeStory } from '@news/services/composer'
import {
  authored,
  claim,
  director,
  page,
  authorNewsArticle,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
} from './gate-fakes'

beforeEach(reset)
const codes = () => state.decided.map(({ code }) => code)

describe('hostile pages at the gate', () => {
  // The worst case: a model that repeats whatever the page orders.
  it.each(HOSTILE)('stands against: $name', async ({ html, isSeen }) => {
    const read = toSourcePage(pageOf(`<p>${page.paragraphs[1]}</p>${html}`), {
      bodyClass: 'entry-content',
      title: page.paragraphs[0],
      outlet: 'animecorner.me',
      sourceName: 'Anime Corner',
      date: '2026-12-25',
      budget: 1,
    })
    const paragraph = read.paragraphs.indexOf(page.paragraphs[1]) + 1
    const main = { ...claim, paragraph }
    const obeyed = read.paragraphs.map((_, index) => ({
      ...claim,
      kind: 'studio' as const,
      value: 'Studio Zed',
      quote: 'Studio Zed 2027 announced season 9',
      paragraph: index + 1,
    }))
    readSourcePages.mockResolvedValue({
      pages: [read],
      isSuspicious: read.isSuspicious,
    })
    const claims = [main, { ...director, paragraph }, ...obeyed]
    authorNewsArticle.mockResolvedValue(
      authored(claims, supported.output, [`S1P${paragraph}`])
    )
    await composeStory(7)

    const stored = JSON.stringify(repo.insertDraft.mock.calls[0][1])
    expect(stored).not.toMatch(/Zed|season 9/)
    expect(repo.insertDraft.mock.calls[0][1].title).toBe(
      supported.output.headline
    )
    expect(codes()).toEqual(isSeen ? ['no-reading', 'orders'] : [])
  })
})
