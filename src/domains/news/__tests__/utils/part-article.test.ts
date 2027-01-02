/** What a page tells of one cour, and what may be said of the other. */
import { describe, expect, it } from 'vitest'
import { courDraft } from '@news/__tests__/fixtures/round-drafts'
import { courPages } from '@news/__tests__/fixtures/round-pages'
import { withoutPastTeam } from '@news/utils/past-team'
import { partReader } from '@news/utils/source-claims/part-article'

const pageOf = (...paragraphs: string[]) => [
  { number: 1, date: '2027-01-01', paragraphs },
]
const readerOf = (pages: { number: number; paragraphs: string[] }[]) =>
  partReader(
    pages.flatMap(({ number, paragraphs }) =>
      paragraphs.map((text, at) => ({
        id: `S${number}P${at + 1}`,
        text,
        date: '2027-01-01',
      }))
    )
  )

const HEAD = 'Lanterns Season 3 Cour 2 Airs in July 2027'
const LEAD = "The anime's Season 3 Cour 2 will premiere in July 2027."
const RAN =
  'The first cour aired on Tokyo MX and BS11. Crunchyroll streamed it.'
const LENT = 'Lanterns Season 3 Cour 2 will air on Tokyo MX.'

describe('a sentence on the announced part', () => {
  const isOfOther = readerOf(courPages)
  it.each([
    'Season 3 Cour 2 will premiere in July 2027 on Tokyo MX and BS11.',
    'Crunchyroll will stream the cour as it airs, offering both subtitled and English-dubbed versions.',
    'New cast additions include Ai Kakuma as Eris Boreas Greyrat.',
  ])('may not hold what the page tells of another: %s', (text) => {
    expect(isOfOther(text)).toBe(true)
  })

  it.each([
    'Season 3 Cour 2 will premiere in July 2027.',
    'The first cour aired on Tokyo MX and BS11.',
    'Studio Bind returns to animate the cour, with Ryosuke Shibuya directing the season.',
    'The second cour will focus on this confrontation.',
    courDraft.plot,
  ])('keeps its own facts, and the past told as such: %s', (text) => {
    expect(isOfOther(text)).toBe(false)
  })
})

describe('a page that is not clear', () => {
  it.each([
    [
      "season 2 news with season 1's channels",
      pageOf(
        'Lanterns Season 2 Airs in July 2027',
        'The second season will premiere in July 2027.',
        'The first season aired on Tokyo MX.'
      ),
    ],
    [
      'a cour named only in the background',
      pageOf(
        'Lanterns Reveals New Visual',
        'The staff revealed a new visual on Friday.',
        'Cour 2 of the anime aired on Tokyo MX in 2025.'
      ),
    ],
    ['a part already on air', pageOf(HEAD, LEAD, 'Cour 2 aired on Tokyo MX.')],
    ['two parts in its headline', pageOf('Cour 1 and Cour 2 Set', LEAD, RAN)],
  ])('changes nothing: %s', (_, pages) => {
    expect(readerOf(pages)(LENT)).toBe(false)
    expect(withoutPastTeam(pages, ['premiere'], '2')).toEqual(pages)
  })

  it('keeps a channel that both parts have', () => {
    const both = 'Cour 2 will air on Tokyo MX too.'
    expect(readerOf(pageOf(HEAD, LEAD, RAN))(LENT)).toBe(true)
    expect(readerOf(pageOf(HEAD, LEAD, RAN, both))(LENT)).toBe(false)
  })
})

describe('what the author reads', () => {
  it('has no run of the season so far, each paragraph in its place', () => {
    const left = withoutPastTeam(courPages, ['premiere'], '3')
    expect(left.map(({ paragraphs }) => paragraphs.length)).toEqual(
      courPages.map(({ paragraphs }) => paragraphs.length)
    )
    const text = JSON.stringify(left)
    expect(text).not.toContain('Tokyo MX and BS11 on July 5')
    expect(text).not.toContain('Ai Kakuma')
    expect(text).toContain('Ryosuke Shibuya directing Season 3')
    expect(text).toContain('The second cour will cover their fight')
  })
})
