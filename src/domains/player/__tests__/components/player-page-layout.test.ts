/**
 * Unit tests for the player page layout helpers.
 *
 * @module domains/player/__tests__/components/player-page-layout
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildBreadcrumbTrail } from '@player/components/player-page-layout/helpers'
import { describe, expect, it } from 'vitest'

describe('buildBreadcrumbTrail', () => {
  it('marks the last crumb as the current page and drops its link', () => {
    expect(
      buildBreadcrumbTrail([
        { label: 'Anime', href: '/anime' },
        { label: 'Sousou no Frieren', href: '/anime/52991' },
        { label: 'Episode 7', href: '/anime/52991/episode/7' },
      ])
    ).toEqual([
      { label: 'Anime', href: '/anime', isCurrent: false },
      { label: 'Sousou no Frieren', href: '/anime/52991', isCurrent: false },
      { label: 'Episode 7', href: undefined, isCurrent: true },
    ])
  })

  it('skips crumbs without a label', () => {
    const trail = buildBreadcrumbTrail([
      { label: 'Music', href: '/search/music' },
      { label: '  ' },
      { label: 'Idol' },
    ])
    expect(trail.map(({ label }) => label)).toEqual(['Music', 'Idol'])
  })

  it('preserves titleEnglish and titleJapanese on crumbs', () => {
    const trail = buildBreadcrumbTrail([
      { label: 'Anime', href: '/search/anime' },
      {
        label: 'Sousou no Frieren',
        href: '/anime/52991',
        titleEnglish: "Frieren: Beyond Journey's End",
        titleJapanese: '葬送のフリーレン',
      },
      { label: 'Episode 7' },
    ])
    expect(trail[1]).toEqual({
      label: 'Sousou no Frieren',
      href: '/anime/52991',
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
      isCurrent: false,
    })
  })
})

describe('PageBreadcrumb title language hooks', () => {
  it('emits data-title-en and data-title-ja on breadcrumb elements', () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        'src/domains/player/components/player-page-layout/page-breadcrumb.astro'
      ),
      'utf8'
    )
    expect(source).toContain('data-title-en={titleEnglish || undefined}')
    expect(source).toContain('data-title-ja={titleJapanese || undefined}')
  })
})

describe('PageBreadcrumb layout stability', () => {
  it('stays on one line so the title-language swap cannot shift the page', () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        'src/domains/player/components/player-page-layout/page-breadcrumb.astro'
      ),
      'utf8'
    )
    const nav = source.match(/<nav[\s\S]*?>/)?.[0] ?? ''
    expect(nav).not.toContain('flex-wrap')
    expect(nav).toContain('flex-nowrap')
    expect(source).toContain('min-w-0 truncate')
  })
})
