// @vitest-environment happy-dom
/**
 * Spoiler locks of the manga gallery.
 *
 * @module domains/manga/__tests__/components/manga-media-gallery
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { initMangaGallery } from '../../components/manga-media-gallery/script'
import { PROGRESS_KEY_PREFIX } from '../../utils/manga-reading-plan'

const build = () => {
  const covers = [1, 2, 3, 4].map(
    (volume) =>
      `<a href="/v/${volume}" data-volume="${volume}" data-viewer-title="V${volume}" ${
        volume > 1 ? 'data-locked' : 'data-viewer-group="manga-media"'
      }></a>`
  )
  document.body.innerHTML = `
    <div data-manga-gallery data-mal-id="7"
      data-chapter-volumes="[[10,1],[20,2],[30,3]]">
      <div data-manga-gallery-lock hidden>
        <button data-manga-gallery-reveal></button>
      </div>
      ${covers.join('')}
    </div>`
}

const locked = () =>
  [...document.querySelectorAll<HTMLElement>('[data-locked]')].map(
    ({ dataset }) => dataset.volume
  )
const controls = () =>
  document.querySelector('[data-manga-gallery-lock]') as HTMLElement
const click = (selector: string) =>
  document
    .querySelector(selector)
    ?.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true })
    )

beforeEach(() => {
  localStorage.clear()
  build()
})

describe('manga gallery locks', () => {
  it('keeps every cover past the first locked without progress', () => {
    initMangaGallery()
    expect(locked()).toEqual(['2', '3', '4'])
    expect(controls().hidden).toBe(false)
  })

  it('unlocks up to the furthest volume read', () => {
    localStorage.setItem(`${PROGRESS_KEY_PREFIX}api:7:20`, '4')
    initMangaGallery()
    expect(locked()).toEqual(['3', '4'])
  })

  it('unlocks one cover per click without opening it, then all', () => {
    initMangaGallery()
    const opened = click('[data-volume="3"]')
    expect(opened).toBe(false)
    expect(locked()).toEqual(['2', '4'])
    const cover = document.querySelector<HTMLElement>('[data-volume="3"]')
    expect(cover?.dataset.viewerGroup).toBe('manga-media')
    expect(cover?.getAttribute('aria-label')).toBe('V3')

    click('[data-manga-gallery-reveal]')
    expect(locked()).toEqual([])
    expect(controls().hidden).toBe(true)
  })
})
