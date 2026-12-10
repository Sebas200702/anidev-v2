// @vitest-environment happy-dom
/**
 * Unit tests for the media gallery and cast language client scripts.
 *
 * @module domains/anime/__tests__/components/anime-gallery-cast-script
 */
import { initCastLanguages } from '@anime/components/anime-cast/script'
import { initMediaGallery } from '@anime/components/anime-media-gallery/script'
import { describe, expect, it } from 'vitest'

const click = (selector: string) =>
  document
    .querySelector(selector)
    ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

const hiddenIds = () =>
  [...document.querySelectorAll<HTMLElement>('[data-media-kind]')]
    .filter((tile) => tile.hidden)
    .map((tile) => tile.id)

describe('initMediaGallery', () => {
  it('filters by kind, pages the reveal and counts what is left', () => {
    document.body.innerHTML = `
      <section data-media-gallery data-page-size="1">
        <button data-media-filter="all">All</button>
        <button data-media-filter="video">Videos</button>
        <button id="chip-none" data-media-filter="">None</button>
        <div id="a" data-media-kind="video"></div>
        <div id="b" data-media-kind="image"></div>
        <div id="c" data-media-kind="video" data-media-page="2" hidden></div>
        <button data-media-more>More <span data-media-remaining></span></button>
        <p id="inert">text</p>
      </section>
      <button id="outside" data-media-more></button>
    `
    initMediaGallery()
    const dispose = initMediaGallery()
    const more = document.querySelector('[data-media-more]') as HTMLElement
    const remaining = document.querySelector('[data-media-remaining]')
    click('[data-media-filter="video"]')
    expect(hiddenIds()).toEqual(['b', 'c'])
    expect(remaining?.textContent).toBe('(1)')
    expect(
      document
        .querySelector('[data-media-filter="video"]')
        ?.getAttribute('aria-pressed')
    ).toBe('true')
    click('[data-media-remaining]')
    expect(hiddenIds()).toEqual(['b'])
    expect(more.hidden).toBe(true)
    click('[data-media-filter="all"]')
    expect(hiddenIds()).toEqual(['c'])
    expect(remaining?.textContent).toBe('(1)')
    click('#chip-none')
    click('#inert')
    click('#outside')
    document.dispatchEvent(new MouseEvent('click'))
    const gallery = document.querySelector(
      '[data-media-gallery]'
    ) as HTMLElement
    expect(gallery.dataset.pagesShown).toBe('1')
    click('[data-media-more]')
    expect(hiddenIds()).toEqual([])
    dispose()
    click('[data-media-filter="video"]')
    expect(gallery.dataset.filter).toBe('all')
  })

  it('falls back to defaults on a bare gallery', () => {
    document.body.innerHTML = `
      <section data-media-gallery>
        <div id="a" data-media-kind="image"></div>
        <div id="b" data-media-kind="image" data-media-page="2"></div>
        <button data-media-more></button>
      </section>
    `
    const dispose = initMediaGallery()
    click('[data-media-more]')
    expect(hiddenIds()).toEqual([])
    dispose()
  })
})

describe('initCastLanguages', () => {
  it('shows the chosen dub in every card of its list only', () => {
    document.body.innerHTML = `
      <ul data-cast>
        <button data-cast-language="ja">JA</button>
        <button data-cast-language="en"><span id="en">EN</span></button>
        <button id="blank" data-cast-language="">?</button>
        <li><p data-cast-voice="ja"></p><p data-cast-voice="en" hidden></p></li>
      </ul>
      <button id="orphan" data-cast-language="en"></button>
      <ul data-cast><p id="other" data-cast-voice="ja"></p></ul>
    `
    initCastLanguages()
    const dispose = initCastLanguages()
    const voice = (id: string) =>
      document.querySelector(
        `[data-cast] [data-cast-voice="${id}"]`
      ) as HTMLElement | null
    click('#en')
    expect(voice('ja')?.hidden).toBe(true)
    expect(voice('en')?.hidden).toBe(false)
    expect(
      document
        .querySelector('[data-cast-language="en"]')
        ?.getAttribute('aria-pressed')
    ).toBe('true')
    expect((document.getElementById('other') as HTMLElement).hidden).toBe(false)
    click('#blank')
    click('#orphan')
    document.dispatchEvent(new MouseEvent('click'))
    expect(voice('en')?.hidden).toBe(false)
    dispose()
    click('[data-cast-language="ja"]')
    expect(voice('ja')?.hidden).toBe(true)
  })
})
