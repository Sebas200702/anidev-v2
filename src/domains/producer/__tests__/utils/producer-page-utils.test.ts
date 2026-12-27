import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => '/x' }))

import { getStatusSummary } from '@producer/components/status-stack/helpers'
import type { MagazinePage } from '@producer/services/producer-magazine'
import type { StudioPage } from '@producer/services/producer-studio'
import {
  buildMagazineHeroImage,
  buildMagazineInfoRows,
  buildMagazineStat,
} from '@producer/utils/magazine-page/helpers'
import {
  buildPageHref,
  parsePageParam,
} from '@producer/utils/producer-pagination'
import {
  buildStudioKicker,
  buildStudioStat,
  buildStudioSubtitle,
} from '@producer/utils/studio-page/helpers'

const studio = (over: Partial<StudioPage> = {}) =>
  ({
    established: 'Jul 12, 1985',
    aliases: ['KyoAni'],
    summary: { anime: 142, avgScore: 7.359, firstYear: 1991, lastYear: 2027 },
    ...over,
  }) as StudioPage

const segments = [
  { key: 'finished', label: 'Finished', count: 1061 },
  { key: 'publishing', label: 'Publishing', count: 63 },
  { key: 'on-hiatus', label: 'On hiatus', count: 0 },
  { key: 'discontinued', label: 'Discontinued', count: 2 },
] as const

const magazine = () =>
  ({
    established: null,
    facts: {},
    series: 1131,
    segments: [...segments],
    popular: [{ malId: 116778, title: 'Chainsaw Man' }],
  }) as unknown as MagazinePage

describe('studio hero', () => {
  it('builds the kicker, subtitle and stat from known facts', () => {
    expect(buildStudioKicker(studio())).toBe(
      'Studio · Established Jul 12, 1985'
    )
    expect(buildStudioKicker(studio({ established: null }))).toBe('Studio')
    expect(buildStudioSubtitle(studio())).toBe('142 anime · 1991 – 2027')
    expect(buildStudioStat(studio())).toEqual({
      label: 'Anime',
      value: '142',
      note: 'Avg score ★ 7.36',
    })
  })
})

describe('magazine hero and information', () => {
  it('counts the series and the ones publishing now', () => {
    expect(buildMagazineStat(magazine())).toEqual({
      label: 'Series',
      value: '1,131',
      note: '63 publishing now',
    })
  })

  it('leaves empty states and the shared-id founding date out', () => {
    const rows = Object.fromEntries(
      buildMagazineInfoRows(magazine()).map(({ label, ...rest }) => [
        label,
        rest,
      ])
    )
    expect(rows.Established.value).toBe('')
    expect(rows['On hiatus'].value).toBe('')
    expect(rows.Finished.value).toBe('1,061')
    expect(rows['Top series']).toEqual({
      value: 'Chainsaw Man',
      href: '/manga/116778/chainsaw-man',
    })
  })

  it('summarises the status bar for its accessible name', () => {
    expect(getStatusSummary([...segments])).toBe(
      '1,061 finished, 63 publishing, 2 discontinued'
    )
  })
})

describe('producer pagination', () => {
  it('reads a positive page and defaults the rest to 1', () => {
    expect(parsePageParam('3')).toBe(3)
    for (const raw of [null, '0', '-1', 'abc', '2.5', '99999']) {
      expect(parsePageParam(raw)).toBe(1)
    }
  })

  it('keeps the first page on the bare URL', () => {
    expect(buildPageHref('/studio/2/kyoto-animation/anime', 1)).toBe(
      '/studio/2/kyoto-animation/anime'
    )
    expect(buildPageHref('/studio/2/kyoto-animation/anime', 3)).toBe(
      '/studio/2/kyoto-animation/anime?page=3'
    )
  })
})

describe('buildMagazineHeroImage', () => {
  const page = { ...magazine(), name: 'Young Animal', backdropUrl: '/b' }

  it('draws its own logo even when the id is shared with a studio', () => {
    expect(
      buildMagazineHeroImage({
        ...page,
        name: 'Afternoon',
        isAmbiguous: true,
        logoUrl: null,
      })
    ).toEqual({
      imageUrl: '/magazines/afternoon.png',
      imageAlt: 'Afternoon logo',
      imageShape: 'logo',
      backdropUrl: '/b',
    })
  })

  it('draws the logo when the magazine has one', () => {
    expect(buildMagazineHeroImage({ ...page, logoUrl: '/logo' })).toEqual({
      imageUrl: '/logo',
      imageAlt: 'Young Animal logo',
      imageShape: 'logo',
      backdropUrl: '/b',
    })
  })

  it('writes the names on a plate without a logo, never a series cover', () => {
    expect(
      buildMagazineHeroImage({
        ...page,
        isAmbiguous: true,
        logoUrl: null,
        nativeName: 'ヤングアニマル',
      })
    ).toEqual({
      plate: { native: 'ヤングアニマル', name: 'Young Animal' },
      backdropUrl: '/b',
    })
  })
})
