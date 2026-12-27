import { describe, expect, it } from 'vitest'
import { parseAwardDetails, toAwards } from '@people/utils/awards'

describe('parseAwardDetails', () => {
  it('keeps the good entries, oldest first, undated last', () => {
    expect(
      parseAwardDetails([
        { work: 'Ponyo' },
        { year: '2003', work: 'Bad year' },
        { year: 2003, work: ' Spirited Away ' },
        {},
        null,
        { year: 1989 },
      ])
    ).toEqual([
      { year: 1989 },
      { year: 2003, work: 'Spirited Away' },
      { work: 'Ponyo' },
    ])
  })

  it.each([null, undefined, 'x', { year: 2000 }])('reads %j as none', (raw) => {
    expect(parseAwardDetails(raw)).toEqual([])
  })
})

describe('toAwards', () => {
  const href = (work: string) => (work === 'Ponyo' ? '/anime/1' : undefined)

  it('follows the shown names and links the held works', () => {
    expect(
      toAwards(
        ['Seiyu Award', 'Golden Bear'],
        [
          { value: 'seiyu Award', details: [{ year: 2009, work: 'Ponyo' }] },
          { value: 'Seiyu Award', details: [{ year: 2001 }] },
        ],
        href
      )
    ).toEqual([
      {
        name: 'Seiyu Award',
        wins: [{ year: 2001 }, { year: 2009, work: 'Ponyo', href: '/anime/1' }],
      },
      { name: 'Golden Bear', wins: [] },
    ])
  })
})
