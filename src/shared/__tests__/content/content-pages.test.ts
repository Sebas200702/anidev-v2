/**
 * Tests for the static content modules and the content-page helpers.
 *
 * @module shared/__tests__/content/content-pages
 */
import { describe, expect, it } from 'vitest'
import { buildToc } from '@components/content-page/toc'
import { isExternalHref, parseInline } from '@components/prose/inline'
import {
  ABOUT_SECTIONS,
  CONTACT_SECTIONS,
  DOCS_SECTIONS,
  FAQ_SECTIONS,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
} from '@shared/content'
import { resolveHtmlCacheProfile } from '@middleware/html-cache'

const pages = {
  about: ABOUT_SECTIONS,
  faq: FAQ_SECTIONS,
  docs: DOCS_SECTIONS,
  contact: CONTACT_SECTIONS,
  privacy: PRIVACY_SECTIONS,
  terms: TERMS_SECTIONS,
}

describe('parseInline', () => {
  it('splits links, code and bold in order', () => {
    expect(parseInline('a [b](/c) `d` **e** f')).toEqual([
      { kind: 'text', value: 'a ' },
      { kind: 'link', value: 'b', href: '/c' },
      { kind: 'text', value: ' ' },
      { kind: 'code', value: 'd' },
      { kind: 'text', value: ' ' },
      { kind: 'strong', value: 'e' },
      { kind: 'text', value: ' f' },
    ])
  })

  it('keeps unmatched markup as text', () => {
    expect(parseInline('[no link')).toEqual([
      { kind: 'text', value: '[no link' },
    ])
  })

  it('tells external from internal hrefs', () => {
    expect(isExternalHref('https://a.dev')).toBe(true)
    expect(isExternalHref('/faq')).toBe(false)
    expect(isExternalHref('mailto:a@b.c')).toBe(false)
  })
})

describe('buildToc', () => {
  const section = (id: string) => ({ id, title: id, blocks: [] })

  it('lists every section when there are enough', () => {
    expect(buildToc(['a', 'b', 'c'].map(section))).toHaveLength(3)
  })

  it('returns nothing for short pages', () => {
    expect(buildToc([section('a'), section('b')])).toEqual([])
  })

  it('rejects duplicate ids', () => {
    expect(() => buildToc(['a', 'a', 'b'].map(section))).toThrow(
      'Duplicate section id: a'
    )
  })
})

describe.each(Object.entries(pages))('%s content', (_name, sections) => {
  it('has unique kebab-case ids and a non-empty body per section', () => {
    expect(() => buildToc(sections)).not.toThrow()
    for (const section of sections) {
      expect(section.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(section.blocks.length).toBeGreaterThan(0)
    }
  })
})

describe('static page edge cache', () => {
  it.each(['/about', '/faq', '/docs', '/contact', '/privacy', '/terms'])(
    'caches %s with the LONG profile',
    (path) => {
      expect(resolveHtmlCacheProfile(path)).toEqual({
        browser: 300,
        edge: 3600,
        swr: 86400,
      })
    }
  )
})

describe('privacy accuracy', () => {
  const text = JSON.stringify(PRIVACY_SECTIONS)

  it('says episodes are proxied and names the direct connections', () => {
    expect(text).toContain('Episode providers')
    expect(text).toContain('AnimeThemes and YouTube')
    expect(text).not.toContain('your browser connects to them and they see')
  })

  it('states error monitoring conditionally', () => {
    expect(text).toContain('when it is enabled')
  })
})
