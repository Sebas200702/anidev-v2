import { describe, expect, it } from 'vitest'
import { webSources } from '@news/components/article-sources/sources'

describe('webSources', () => {
  it('keeps http and https links only', () => {
    expect(
      webSources([
        { name: 'A', url: 'https://www.a.test/x' },
        { name: 'B', url: 'javascript:alert(1)' },
        { name: 'C', url: 'data:text/html,hi' },
        { name: 'D', url: 'http://d.test' },
      ])
    ).toEqual([
      { name: 'A', url: 'https://www.a.test/x', host: 'a.test' },
      { name: 'D', url: 'http://d.test', host: 'd.test' },
    ])
  })
})
