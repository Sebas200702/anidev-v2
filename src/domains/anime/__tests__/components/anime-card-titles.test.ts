// @vitest-environment happy-dom
/**
 * @module domains/anime/__tests__/components/anime-card-titles
 */
import {
  applyCardTitles,
  pickTitle,
  watchCardTitles,
} from '@anime/components/anime-card/titles'
import { ANIME_TAB_SWAPPED_EVENT } from '@anime/utils/anime-detail-tab'
import { beforeEach, describe, expect, it } from 'vitest'

describe('pickTitle', () => {
  const titles = {
    main: 'Sousou no Frieren',
    en: 'Frieren',
    ja: '葬送のフリーレン',
  }

  it('picks the language chosen', () => {
    expect(pickTitle('en', titles)).toBe('Frieren')
    expect(pickTitle('ja', titles)).toBe('葬送のフリーレン')
    expect(pickTitle('romaji', titles)).toBe('Sousou no Frieren')
  })

  it('falls back to the main title when the chosen one is missing', () => {
    expect(pickTitle('en', { ...titles, en: undefined })).toBe(titles.main)
    expect(pickTitle('ja', { ...titles, ja: '  ' })).toBe(titles.main)
  })
})

describe('applyCardTitles', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-title-lang')
    document.body.innerHTML =
      '<h3 data-title-en="Frieren" data-title-ja="">Sousou no Frieren</h3>'
  })

  it('swaps the text and brings Romaji back', () => {
    const title = document.querySelector('h3') as HTMLElement
    document.documentElement.dataset.titleLang = 'en'
    applyCardTitles(document)
    expect(title.textContent).toBe('Frieren')
    document.documentElement.dataset.titleLang = 'romaji'
    applyCardTitles(document)
    expect(title.textContent).toBe('Sousou no Frieren')
  })

  it('keeps the main title for a language the card lacks', () => {
    const title = document.querySelector('h3') as HTMLElement
    document.documentElement.dataset.titleLang = 'ja'
    applyCardTitles(document)
    expect(title.textContent).toBe('Sousou no Frieren')
  })
})

describe('watchCardTitles', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-title-lang')
    document.body.innerHTML = ''
  })

  it('swaps titles on anime:tab-swapped for newly inserted DOM', () => {
    document.documentElement.dataset.titleLang = 'en'
    watchCardTitles()

    document.body.innerHTML =
      '<span data-title-en="Frieren: Beyond Journey\'s End">Sousou no Frieren</span>'
    document.dispatchEvent(new CustomEvent(ANIME_TAB_SWAPPED_EVENT))

    const span = document.querySelector('span') as HTMLElement
    expect(span.textContent).toBe("Frieren: Beyond Journey's End")
  })

  it('swaps titles on settings:applied', () => {
    document.body.innerHTML =
      '<h1 data-title-en="Frieren" data-title-ja="葬送のフリーレン">Sousou no Frieren</h1>'
    watchCardTitles()

    document.documentElement.dataset.titleLang = 'ja'
    document.dispatchEvent(new CustomEvent('settings:applied'))

    const h1 = document.querySelector('h1') as HTMLElement
    expect(h1.textContent).toBe('葬送のフリーレン')
  })
})
