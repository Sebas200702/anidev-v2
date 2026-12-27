import { describe, expect, it } from 'vitest'
import { factRows } from '@news/utils/review-view'

describe('factRows', () => {
  it('lists a fact once with every source that gave it', () => {
    const signal = (sourceName: string, url: string) => ({
      sourceName,
      url,
      facts: { language: 'en', dates: ['2027-10'], cast: [] },
    })
    expect(
      factRows([
        signal('A', 'https://a.test/1'),
        signal('B', 'javascript:alert(1)'),
      ])
    ).toEqual([
      {
        name: 'dates',
        value: '2027-10',
        sources: [
          { name: 'A', url: 'https://a.test/1' },
          { name: 'B', url: null },
        ],
      },
    ])
  })
})
