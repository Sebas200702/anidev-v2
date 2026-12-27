import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity, type, entity_id: id }: Record<string, unknown>) =>
    `/media/${entity}/${id}/${type}`,
}))

import {
  buildHeroImage,
  buildStatusSegments,
  fillYearBars,
  formatEstablished,
  formatYearRange,
  resolveProducerNames,
} from '@producer/mappers/producer-page'

const name = (title: string, isMagazine: boolean, type = 'Default') => ({
  title,
  type,
  isMagazine,
})

describe('resolveProducerNames', () => {
  it('splits a shared id into company and magazine names', () => {
    expect(
      resolveProducerNames([
        name('Young Animal', true),
        name('Kyoto Animation', false),
        name('KyoAni', false, 'Synonym'),
      ])
    ).toEqual({
      company: ['Kyoto Animation', 'KyoAni'],
      magazine: ['Young Animal'],
      isAmbiguous: true,
    })
  })

  it('is not ambiguous for a manga-only publisher, whose titles all count', () => {
    expect(resolveProducerNames([name('Shueisha', false)])).toEqual({
      company: ['Shueisha'],
      magazine: ['Shueisha'],
      isAmbiguous: false,
    })
  })

  it('is not ambiguous for a magazine without a namesake', () => {
    expect(resolveProducerNames([name('LaLa', true)]).isAmbiguous).toBe(false)
  })
})

describe('producer page formatting', () => {
  it('tidies founding dates and drops unknown ones', () => {
    expect(formatEstablished('Jul 12, 1985')).toBe('Jul 12, 1985')
    expect(formatEstablished('Nov, 1997')).toBe('Nov 1997')
    expect(formatEstablished('Unknown')).toBeNull()
    expect(formatEstablished('  ')).toBeNull()
    expect(formatEstablished(null)).toBeNull()
  })

  it('fills the years between the first and the last with zeros', () => {
    expect(
      fillYearBars([
        { year: 2015, count: 2 },
        { year: 2017, count: 5 },
      ])
    ).toEqual([
      { label: '2015', value: 2 },
      { label: '2016', value: 0 },
      { label: '2017', value: 5 },
    ])
    expect(fillYearBars([])).toEqual([])
  })

  it('formats the active years', () => {
    expect(formatYearRange(1991, 2027)).toBe('1991 – 2027')
    expect(formatYearRange(2000, 2000)).toBe('2000')
    expect(formatYearRange(null, 2000)).toBeNull()
  })

  it('groups raw statuses into the four bar states, zero kept', () => {
    expect(
      buildStatusSegments([
        { status: 'finished', series: 10 },
        { status: 'currently_publishing', series: 3 },
        { status: 'on_hiatus', series: 1 },
        { status: null, series: 4 },
      ]).map(({ key, count }) => [key, count])
    ).toEqual([
      ['finished', 10],
      ['publishing', 3],
      ['on-hiatus', 1],
      ['discontinued', 0],
    ])
  })
})

describe('buildHeroImage', () => {
  const work = {
    malId: 5,
    imageUrl: '/cover',
    smallImageUrl: '/small',
    altImageText: 'Top',
  }

  it('uses the logo contained, with the picked backdrop', () => {
    expect(
      buildHeroImage({
        malId: 2,
        name: 'Kyoto Animation',
        logoUrl: '/logo',
        topWork: work,
        backdropUrl: '/media/anime/5/background',
      })
    ).toMatchObject({
      imageUrl: '/logo',
      imageShape: 'logo-art',
      backdropUrl: '/media/anime/5/background',
    })
  })

  it('leaves the backdrop out when none was picked', () => {
    expect(
      buildHeroImage({ malId: 2, name: 'X', logoUrl: '/logo', topWork: work })
        .backdropUrl
    ).toBeUndefined()
  })

  it('falls back to the top work cover, then to the logo placeholder URL', () => {
    expect(
      buildHeroImage({ malId: 2, name: 'X', logoUrl: null, topWork: work })
    ).toMatchObject({ imageUrl: '/cover', imageShape: 'poster' })
    expect(
      buildHeroImage({
        malId: 2,
        name: 'X',
        logoUrl: null,
        topWork: undefined,
      })
    ).toMatchObject({ imageUrl: '/media/studio/2/logo', imageShape: 'logo' })
  })
})
