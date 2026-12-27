import { describe, expect, it } from 'vitest'
import {
  type CreditTitleRow,
  matchNotableWorks,
  normaliseTitle,
} from '@people/utils/notable-works'

const work = (over: Partial<CreditTitleRow>): CreditTitleRow => ({
  medium: 'anime',
  malId: 1,
  title: 'Title',
  titleEnglish: null,
  titleJapanese: null,
  synonyms: null,
  type: 'TV',
  year: 2000,
  score: 8,
  members: 100,
  positions: ['Director'],
  ...over,
})

const ids = (values: string[], rows: CreditTitleRow[]) =>
  matchNotableWorks(values, rows).cards.map((card) => card.malId)

describe('normaliseTitle', () => {
  it('drops case, Latin accents and punctuation, never kana marks', () => {
    expect(normaliseTitle("Kiki's  Delivery-Service")).toBe(
      'kikis delivery service'
    )
    expect(normaliseTitle('Nausicaä')).toBe('nausicaa')
    expect(normaliseTitle('Hunter × Hunter')).toBe('hunter x hunter')
    expect(normaliseTitle('ガンダム')).toBe('ガンダム')
  })
})

describe('matchNotableWorks', () => {
  it('matches any stored title or synonym, exactly', () => {
    const rows = [
      work({ malId: 1, titleEnglish: 'Spirited Away' }),
      work({ malId: 2, synonyms: ['Laputa'] }),
      work({ malId: 3, titleEnglish: 'Lupin III: The Castle of Cagliostro' }),
    ]
    const result = matchNotableWorks(
      ['spirited away', 'Laputa', 'The Castle of Cagliostro'],
      rows
    )
    expect(result.cards.map((card) => card.malId)).toEqual([1, 2])
    expect(result.others).toEqual(['The Castle of Cagliostro'])
  })

  it('prefers the title as written over one equal without punctuation', () => {
    const rows = [
      work({ malId: 1, title: 'K-On!', members: 10 }),
      work({ malId: 2, title: 'K-On!!', members: 900 }),
    ]
    expect(ids(['K-On!'], rows)).toEqual([1])
  })

  it('does not let a sequel synonym outrank the work itself', () => {
    const rows = [
      work({ malId: 4, title: '[Name] 4th Season', synonyms: ['Name'] }),
      work({ medium: 'manga', malId: 1, title: '[Name]', members: 900 }),
    ]
    expect(ids(['Name'], rows)).toEqual([1])
  })

  it('takes the main role first, then popularity', () => {
    const film = work({ malId: 1, title: 'Nausicaa', members: 900 })
    const manga = work({
      medium: 'manga',
      malId: 2,
      title: 'Nausicaa',
      members: 500,
      positions: ['Story & Art'],
    })
    const extra = work({
      malId: 3,
      title: 'Nausicaa',
      members: 9000,
      positions: ['Key Animation'],
    })
    expect(ids(['Nausicaa'], [manga, extra, film])).toEqual([1])
  })

  it('leaves a chip when two matches cannot be told apart', () => {
    const rows = [work({ malId: 1 }), work({ malId: 2 })]
    expect(matchNotableWorks(['Title'], rows)).toEqual({
      cards: [],
      others: ['Title'],
    })
  })

  it('orders cards by popularity and shows one card per work', () => {
    const rows = [
      work({ malId: 1, title: 'A', titleEnglish: 'A two', members: 1 }),
      work({ malId: 2, title: 'B', members: 5 }),
    ]
    expect(ids(['A', 'A two', 'B'], rows)).toEqual([2, 1])
  })

  it('names the role, best first, and the voice only without one', () => {
    const rows = [
      work({
        positions: [
          'Key Animation, Director',
          'Original Creator',
          'Voice Main',
        ],
      }),
      work({ malId: 2, title: 'Voiced', positions: ['Voice Supporting'] }),
    ]
    const { cards } = matchNotableWorks(['Title', 'Voiced'], rows)
    expect(cards.map((card) => card.positions)).toEqual([
      ['Director', 'Original Creator'],
      ['Voice actor'],
    ])
  })

  it('labels the type', () => {
    const rows = [work({ medium: 'manga', type: 'light_novel' })]
    expect(matchNotableWorks(['Title'], rows).cards[0].type).toBe('Light novel')
  })
})
