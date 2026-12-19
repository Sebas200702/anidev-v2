// @vitest-environment happy-dom
/**
 * Double page mode on a phone-sized portrait screen renders one page, and
 * stays a spread on wide screens.
 *
 * @module domains/player/__tests__/components/manga-narrow-double
 */
import { describe, expect, it, vi } from 'vitest'
import {
  holder,
  makeMangaItem,
} from '@player/__tests__/helpers/manga-reader-env'
import { setupDoubleReaderRig } from '@player/__tests__/support/manga-double-rig'

const item = makeMangaItem('Kaguya', 'fake', 'en-1')

await vi.hoisted(() => import('@player/__tests__/helpers/manga-reader-env'))
holder.item = item
holder.size = { width: 390, height: 800 }

const rig = setupDoubleReaderRig(item)
const { go } = rig
const session = () => rig.session()
const mount = () => rig.mount({ direction: 'ltr' })

const setScreen = (width: number, height: number) => {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
}

const shownPages = () =>
  [
    ...rig
      .host()
      .querySelector('[data-manga-viewport]')!
      .querySelectorAll<HTMLImageElement>('img'),
  ].map((image) => Number(image.dataset.pageIndex))

describe('double page on a narrow portrait screen', () => {
  it('shows one page per screen and steps one page at a time', async () => {
    setScreen(390, 844)
    await mount()
    await go('next')
    expect(shownPages()).toEqual([1])
    await go('next')
    expect(shownPages()).toEqual([2])
    expect(session().store.getState().position).toBe(2)
  })

  it('keeps the stored preference as double', async () => {
    setScreen(390, 844)
    await mount()
    expect(session().store.getState().reading.mode).toBe('double')
  })

  it('still renders a spread on a wide screen', async () => {
    setScreen(1280, 800)
    await mount()
    await go('next')
    expect(shownPages()).toEqual([1, 2])
  })
})
