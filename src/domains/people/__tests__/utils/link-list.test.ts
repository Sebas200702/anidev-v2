import { describe, expect, it } from 'vitest'
import { IconBrandX, IconExternalLink } from '@tabler/icons-react'
import { getLinkIcon } from '@people/components/entity-links/icons'
import { dedupeLinks } from '@people/utils/link-list'

describe('dedupeLinks', () => {
  it('keeps one link per destination, the one with the handle', () => {
    expect(
      dedupeLinks([
        { label: 'X', href: 'https://twitter.com/Sphere_PS/' },
        { label: 'X', href: 'https://x.com/sphere_ps', handle: '@sphere_ps' },
        { label: 'Official website', href: 'http://www.example.com/' },
        { label: 'Homepage', href: 'https://example.com' },
      ])
    ).toEqual([
      { label: 'X · @sphere_ps', href: 'https://x.com/sphere_ps' },
      { label: 'Official website', href: 'http://www.example.com/' },
    ])
  })

  it('keeps the capitalised spelling of an account listed twice', () => {
    expect(
      dedupeLinks([
        { label: 'X', href: 'https://x.com/willingblam' },
        { label: 'X', href: 'https://x.com/WillingBlam' },
      ])
    ).toEqual([
      { label: 'X · @WillingBlam', href: 'https://x.com/WillingBlam' },
    ])
  })

  it('keeps two accounts of a network, each with its handle', () => {
    expect(
      dedupeLinks([
        { label: 'X', href: 'https://x.com/one' },
        { label: 'X', href: 'https://x.com/two', handle: '@two' },
      ]).map(({ label }) => label)
    ).toEqual(['X · @one', 'X · @two'])
  })

  it('names the host of two official websites', () => {
    expect(
      dedupeLinks([
        { label: 'Official website', href: 'https://www.one.jp/' },
        { label: 'Official website', href: 'https://two.com/kana' },
      ]).map(({ label }) => label)
    ).toEqual(['Official website · one.jp', 'Official website · two.com'])
  })

  it('adds the path when two official websites share a host', () => {
    expect(
      dedupeLinks([
        { label: 'Official website', href: 'https://one.jp/' },
        { label: 'Official website', href: 'https://one.jp/kana/' },
      ]).map(({ label }) => label)
    ).toEqual(['Official website · one.jp', 'Official website · one.jp/kana'])
  })

  it('leaves paths of other sites apart, case included', () => {
    const links = [
      { label: 'A', href: 'https://example.com/Page' },
      { label: 'B', href: 'https://example.com/page' },
    ]
    expect(dedupeLinks(links)).toEqual(links)
  })
})

describe('getLinkIcon', () => {
  it('uses the network icon the app has, else the external-link one', () => {
    expect(getLinkIcon('https://x.com/one')).toBe(IconBrandX)
    expect(getLinkIcon('https://www.instagram.com/one')).toBe(IconExternalLink)
    expect(getLinkIcon('not a url')).toBe(IconExternalLink)
  })
})
