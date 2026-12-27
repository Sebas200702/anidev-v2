// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search studio and magazine plate heroes.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-plate
 */
import { describe, expect, it } from 'vitest'
import { LOGO_ART_PLATE_CLASS } from '@components/entity-page/constants'
import { makeThumb } from '@search/components/quick-search/render/parts'
import { makeHero } from '@search/components/quick-search/preview/hero'
import type { MagazinePreview } from '@search/utils/preview-facts'
import type { QuickSearchRow } from '@search/utils/search-rows'

const row = (extra: Partial<QuickSearchRow>): QuickSearchRow => ({
  id: 'x-1',
  type: 'studios',
  title: 'Title',
  meta: '',
  thumb: 'logo',
  href: '/x',
  ...extra,
})

describe('makeHero (plate)', () => {
  it('draws a studio monogram with its founding year', () => {
    const year = new Date().getFullYear()
    const hero = makeHero(row({ type: 'studios', title: 'Madhouse' }), {
      type: 'studios',
      established: '1972-10-17',
    } as never)
    expect(hero.textContent).toBe(`MEst.1972${year - 1972} yearsSTUDIO`)
  })

  it('reads the year from the meta and shows a logo', () => {
    const hero = makeHero(
      row({
        type: 'studios',
        tag: 'PRODUCER',
        meta: 'EST. 1985',
        imageUrl: '/media/studio/1/logo',
      })
    )
    expect(hero.querySelector('img')).not.toBeNull()
    expect(hero.textContent).toContain('PRODUCER')
    expect(hero.textContent).toContain('1985')
  })

  it('skips the year when unknown', () => {
    const hero = makeHero(row({ type: 'studios', title: 'Z' }))
    expect(hero.textContent).toBe('ZSTUDIO')
  })

  it('draws magazine wordmarks sized by length, with first year', () => {
    const preview = { type: 'magazines', firstYear: 1968 } as MagazinePreview
    const short = makeHero(row({ type: 'magazines', title: 'Jump' }), preview)
    expect(short.innerHTML).toContain('text-64')
    expect(short.textContent).toBe('JumpSince 1968MAGAZINE')
    const long = makeHero(row({ type: 'magazines', title: 'x'.repeat(20) }))
    expect(long.innerHTML).toContain('text-22')
  })

  it('shows a magazine logo, its wordmark waiting behind', () => {
    const hero = makeHero(
      row({ type: 'magazines', title: 'Jump', imageUrl: '/media/m/1' })
    )
    const logo = hero.querySelector('img')?.parentElement
    const fallback = logo?.nextElementSibling
    expect(logo?.classList).toContain('peer')
    expect(fallback?.className).toBe('hidden peer-[[hidden]]:contents')
    expect(fallback?.textContent).toBe('Jump')

    logo?.querySelector('img:last-child')?.dispatchEvent(new Event('error'))
    expect(logo?.hidden).toBe(true)
  })
})

describe('makeThumb (logo art)', () => {
  it('drops the logo and its plate when the image fails', () => {
    const thumb = makeThumb('logo', '/media/magazine/1/logo', true)
    const logo = thumb.firstElementChild as HTMLElement
    expect(thumb.className).toContain('bg-surface')
    expect(logo.className).toContain(LOGO_ART_PLATE_CLASS)

    logo.querySelector('img:last-child')?.dispatchEvent(new Event('error'))
    expect(logo.hidden).toBe(true)
  })
})
