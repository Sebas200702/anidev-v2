/**
 * Tests for the static content modules and the content-page helpers.
 *
 * @module shared/__tests__/content/content-pages
 */
import { describe, expect, it } from 'vitest'
import { buildToc } from '@components/content-page/toc'
import {
  countWords,
  readingMinutes,
} from '@components/content-page/reading-time'
import { buildFaqJsonLd } from '@components/faq-list/json-ld'
import { isExternalHref, parseInline } from '@components/prose/inline'
import {
  CONTACT_SECTIONS,
  FAQ_SECTIONS,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
} from '@shared/content'
import {
  CATALOG_HTML_CACHE_PROFILE,
  resolveHtmlCacheProfile,
} from '@middleware/html-cache'

const pages = {
  faq: FAQ_SECTIONS,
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

describe('readingTime', () => {
  const words = (n: number) => Array(n).fill('word').join(' ')
  const page = (text: string) => [
    { id: 'a', title: 'Title', blocks: [{ type: 'p' as const, text }] },
  ]

  it('counts titles and prose, ignoring markup and code samples', () => {
    const sections = [
      {
        id: 'a',
        title: 'Two words',
        blocks: [
          { type: 'p' as const, text: 'see [the docs](/docs) now' },
          { type: 'code' as const, code: 'curl /api a b c d' },
        ],
      },
    ]
    expect(countWords(sections)).toBe(2 + 4)
  })

  it('rounds up and never drops below one minute', () => {
    expect(readingMinutes(page('short'))).toBe(1)
    expect(readingMinutes(page(words(221)))).toBe(2)
  })
})

describe('buildFaqJsonLd', () => {
  const json = buildFaqJsonLd(FAQ_SECTIONS)
  const total = FAQ_SECTIONS.flatMap((s) => s.blocks).reduce(
    (n, b) => n + (b.type === 'faq' ? b.items.length : 0),
    0
  )

  it('is a FAQPage with one Question per item', () => {
    expect(json['@type']).toBe('FAQPage')
    expect(json.mainEntity).toHaveLength(total)
    expect(json.mainEntity[0]['@type']).toBe('Question')
  })

  it('strips inline markup from answers', () => {
    const text = JSON.stringify(json)
    expect(text).not.toMatch(/\]\(|\*\*/)
    expect(text).toContain('code is public on GitHub')
  })
})

describe('page structure', () => {
  it('privacy and terms open with an at-a-glance summary', () => {
    for (const sections of [PRIVACY_SECTIONS, TERMS_SECTIONS]) {
      expect(sections[0].blocks[0].type).toBe('summary')
    }
  })

  it('privacy lists third parties and retention as tables', () => {
    const tables = PRIVACY_SECTIONS.flatMap((s) => s.blocks)
      .filter((b) => b.type === 'table')
      .map((b) => b.caption)
    expect(tables).toContain('Third parties involved in running AniDev')
    expect(tables).toContain('How long data is kept and how to remove it')
  })

  it('every faq section has an icon for the category navigation', () => {
    for (const section of FAQ_SECTIONS) expect(section.icon).toBeDefined()
  })

  it('contact has channel cards with icons and a checklist', () => {
    const blocks = CONTACT_SECTIONS.flatMap((s) => s.blocks)
    const cards = blocks.flatMap((b) => (b.type === 'cards' ? b.items : []))
    expect(cards.length).toBeGreaterThanOrEqual(5)
    expect(cards.every((card) => card.icon)).toBe(true)
    expect(JSON.stringify(cards)).not.toContain('youtube.com')
    expect(blocks.some((b) => b.type === 'checklist')).toBe(true)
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
    'caches %s at the edge with a short browser cache',
    (path) => {
      expect(resolveHtmlCacheProfile(path)).toEqual(CATALOG_HTML_CACHE_PROFILE)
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
