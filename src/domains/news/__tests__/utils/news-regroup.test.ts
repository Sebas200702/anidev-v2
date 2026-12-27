import { describe, expect, it } from 'vitest'
import { regroupByZone } from '@news/utils/news-dates'

// 22:00 of Saturday 26 in Bogota, already Sunday 27 in UTC.
const now = Date.parse('2026-12-27T03:00:00Z')
const stories = [
  '2026-12-27T01:00:00.000Z',
  '2026-12-26T22:00:00.000Z',
  '2026-12-26T03:00:00.000Z',
  '2026-12-24T12:00:00.000Z',
]

const shape = (zone: string, list = stories) =>
  regroupByZone(list, zone, now).map(({ day, label, kanji, indexes }) => [
    day,
    label,
    kanji,
    indexes,
  ])

describe('regroupByZone', () => {
  it('follows a zone behind UTC', () => {
    expect(shape('America/Bogota')).toEqual([
      ['2026-12-26', 'Today', '今日', [0, 1]],
      ['2026-12-25', 'Yesterday', '昨日', [2]],
      ['2026-12-24', 'Thu, Dec 24', '木曜', [3]],
    ])
  })

  it('follows a zone ahead of UTC', () => {
    expect(shape('Asia/Tokyo')).toEqual([
      ['2026-12-27', 'Today', '今日', [0, 1]],
      ['2026-12-26', 'Yesterday', '昨日', [2]],
      ['2026-12-24', 'Thu, Dec 24', '木曜', [3]],
    ])
  })

  it('names a day that continues from the previous page the same', () => {
    expect(shape('America/Bogota', stories.slice(1))[0]).toEqual([
      '2026-12-26',
      'Today',
      '今日',
      [0],
    ])
  })
})
