// @vitest-environment happy-dom
/**
 * Unit tests for the trailer launchers of the media gallery.
 *
 * @module domains/anime/__tests__/components/anime-trailer-launcher
 */
import { initMediaGallery } from '@anime/components/anime-media-gallery/script'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

let dispose: () => void
const state = () => playerStore.getState()
const click = (selector: string, init: MouseEventInit = {}) =>
  document
    .querySelector(selector)
    ?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  document.body.innerHTML = `
    <section data-media-gallery>
      <button id="a" data-trailer-launch="tR8YH0G67Rk"
        data-trailer-title="Frieren · Tráiler" data-trailer-subtitle="Frieren"
        data-trailer-cover="/media/anime/1/banner.jpg"><svg id="glyph"></svg></button>
      <a id="out" href="https://www.youtube.com/watch?v=tR8YH0G67Rk">Abrir en YouTube</a>
    </section>`
  dispose = initMediaGallery()
})
afterEach(() => dispose())

describe('trailer launcher', () => {
  it('plays the trailer in the player instead of leaving the page', () => {
    click('#glyph')
    expect(selectCurrentItem(state())).toMatchObject({
      kind: 'trailer',
      title: 'Frieren · Tráiler',
      subtitle: 'Frieren',
      artworkUrl: '/media/anime/1/banner.jpg',
      payload: { youtubeId: 'tR8YH0G67Rk' },
    })
  })

  it('queues the trailer on Shift+click', () => {
    click('#a', { shiftKey: true })
    expect(state().queue.playOrder).toHaveLength(1)
  })

  it('leaves the secondary "Abrir en YouTube" link alone', () => {
    click('#out')
    expect(state().queue.playOrder).toHaveLength(0)
  })
})
