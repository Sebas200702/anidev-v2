import { describe, expect, it } from 'vitest'
import { toExternalLinks } from '@people/utils/external-links'

describe('toExternalLinks', () => {
  it('keeps only absolute http(s) links, once each', () => {
    expect(
      toExternalLinks([
        { site: 'Official site', url: 'https://a.example/' },
        { site: 'Wiki', url: 'http://b.example/x' },
        { site: 'Again', url: 'https://a.example/' },
        { site: 'Script', url: 'javascript:alert(1)' },
        { site: 'Relative', url: '/anime/1' },
        { site: 'Protocol relative', url: '//evil.example' },
        { site: 'Data', url: 'data:text/html,x' },
        { site: 'Junk', url: 'nope' },
      ])
    ).toEqual([
      { label: 'Official site', href: 'https://a.example/' },
      { label: 'Wiki', href: 'http://b.example/x' },
    ])
  })
})
