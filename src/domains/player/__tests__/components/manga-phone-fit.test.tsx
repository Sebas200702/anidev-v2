// @vitest-environment happy-dom
/**
 * Phone reading: a wide spread fits the screen at fit height, and touch taps
 * and swipes turn pages even when the finger jitters or the page is wide.
 *
 * @module domains/player/__tests__/components/manga-phone-fit
 */
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  holder,
  makeMangaItem,
} from '@player/__tests__/helpers/manga-reader-env'
import { setupDoubleReaderRig } from '@player/__tests__/support/manga-double-rig'

const item = makeMangaItem('Kaoru', 'fake', 'en-1')

await vi.hoisted(() => import('@player/__tests__/helpers/manga-reader-env'))
holder.item = item
holder.size = { width: 390, height: 700 }

const rig = setupDoubleReaderRig(item)
const session = () => rig.session()

const mountPhone = async (screen: { width: number; height: number }) => {
  vi.stubGlobal('innerWidth', screen.width)
  vi.stubGlobal('innerHeight', screen.height)
  await rig.mount({ direction: 'ltr' })
  await act(async () => session().controls.reportPageSize(0, 1400, 1000))
}

const viewport = () =>
  rig.host().querySelector<HTMLElement>('[data-manga-viewport]')!
const pageBox = () => viewport().firstElementChild as HTMLElement

const fire = (type: string, x: number, y: number) =>
  act(async () => {
    viewport().dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: 1,
        pointerType: 'touch',
        clientX: x,
        clientY: y,
      })
    )
  })

const position = () => session().store.getState().position

describe('fit height on a phone', () => {
  it('shrinks a wide spread to the viewport width', async () => {
    await mountPhone({ width: 390, height: 844 })
    expect(Number.parseFloat(pageBox().style.width)).toBeCloseTo(390)
    expect(Number.parseFloat(pageBox().style.height)).toBeCloseTo(278.57, 1)
  })

  it('keeps fit height on a wide screen', async () => {
    holder.size = { width: 1280, height: 800 }
    await mountPhone({ width: 1280, height: 800 })
    expect(Number.parseFloat(pageBox().style.height)).toBeCloseTo(800)
    holder.size = { width: 390, height: 700 }
  })
})

describe('touch on a phone', () => {
  it('turns the page on a tap whose finger moved a few pixels', async () => {
    await mountPhone({ width: 390, height: 844 })
    vi.spyOn(viewport(), 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 390,
    } as DOMRect)
    await fire('pointerdown', 360, 300)
    await fire('pointermove', 365, 304)
    await fire('pointerup', 365, 304)
    expect(position()).toBe(1)
  })

  it('turns the page on a horizontal swipe over a wide page', async () => {
    await mountPhone({ width: 390, height: 844 })
    await fire('pointerdown', 300, 300)
    await fire('pointermove', 200, 305)
    await fire('pointerup', 200, 305)
    expect(position()).toBe(1)
  })
})
