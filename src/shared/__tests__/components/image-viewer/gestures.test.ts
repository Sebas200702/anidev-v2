import { describe, expect, it, vi } from 'vitest'
import { bindGestures } from '@components/image-viewer/gestures'
import type { ViewTransform } from '@components/image-viewer/types'

type Listener = (event: unknown) => void

const setup = (zoom = 1) => {
  const listeners = new Map<string, Listener>()
  const stage = {
    setPointerCapture: vi.fn(),
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, listener)
    },
    removeEventListener: (type: string) => {
      listeners.delete(type)
    },
  }
  const image = {}
  let view: ViewTransform = { pan: { x: 0, y: 0 }, zoom, rotation: 0 }
  const host = {
    stage: stage as unknown as HTMLElement,
    image: image as unknown as HTMLImageElement,
    getView: () => view,
    setView: vi.fn((patch: Partial<ViewTransform>) => {
      view = { ...view, ...patch }
    }),
    setDragging: vi.fn(),
    swipe: vi.fn(),
    swipeEnd: vi.fn(),
    close: vi.fn(),
  }
  const dispose = bindGestures(host)
  const fire = (type: string, init: Record<string, unknown> = {}) => {
    const event = {
      type,
      pointerId: 1,
      pointerType: 'touch',
      button: 0,
      clientX: 0,
      clientY: 0,
      timeStamp: 0,
      target: undefined,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      },
      ...init,
    }
    listeners.get(type)?.(event)
    return event
  }
  return { host, image, stage, dispose, fire }
}

describe('bindGestures', () => {
  it('zooms with the wheel and blocks page scroll', () => {
    const { host, fire } = setup()
    const event = fire('wheel', { deltaY: -100 })
    expect(event.defaultPrevented).toBe(true)
    expect(host.getView().zoom).toBeGreaterThan(1)
  })

  it('closes on a tap that lands on the backdrop', () => {
    const { host, fire } = setup()
    fire('pointerdown', { target: undefined })
    fire('pointerup')
    expect(host.close).toHaveBeenCalledOnce()
  })

  it('ignores secondary mouse buttons', () => {
    const { host, fire, stage } = setup()
    fire('pointerdown', { pointerType: 'mouse', button: 2 })
    expect(stage.setPointerCapture).not.toHaveBeenCalled()
    fire('pointerup', { pointerType: 'mouse', button: 2 })
    expect(host.close).not.toHaveBeenCalled()
  })

  it('zooms on a double tap of the image and resets on the next', () => {
    const { host, image, fire } = setup()
    const tap = (timeStamp: number) => {
      fire('pointerdown', { target: image, timeStamp })
      fire('pointerup', { target: image, timeStamp })
    }
    tap(1000)
    expect(host.setView).not.toHaveBeenCalled()
    tap(1100)
    expect(host.getView().zoom).toBeGreaterThan(1)
    expect(host.close).not.toHaveBeenCalled()
    tap(2000)
    tap(2100)
    expect(host.getView().zoom).toBe(1)
  })

  it('does not treat two slow taps as a double tap', () => {
    const { host, image, fire } = setup()
    for (const timeStamp of [1000, 2000]) {
      fire('pointerdown', { target: image, timeStamp })
      fire('pointerup', { target: image, timeStamp })
    }
    expect(host.setView).not.toHaveBeenCalled()
  })

  it('leaves mouse double clicks to the dblclick event', () => {
    const { host, image, fire } = setup()
    fire('pointerdown', { target: image, pointerType: 'mouse' })
    fire('pointerup', { target: image, pointerType: 'mouse' })
    expect(host.setView).not.toHaveBeenCalled()
    fire('dblclick')
    expect(host.getView().zoom).toBeGreaterThan(1)
  })

  it('ignores dblclick when the press did not start on the image', () => {
    const { host, fire } = setup()
    fire('pointerdown', { target: undefined })
    fire('dblclick')
    expect(host.setView).not.toHaveBeenCalled()
  })

  it('pans only while zoomed and past the tap slop', () => {
    const { host, image, fire } = setup(2)
    fire('pointerdown', { target: image, clientX: 10, clientY: 10 })
    fire('pointermove', { clientX: 12, clientY: 12 })
    expect(host.setDragging).not.toHaveBeenCalled()
    fire('pointermove', { clientX: 50, clientY: 30 })
    expect(host.setDragging).toHaveBeenCalledWith(true)
    expect(host.getView().pan).toEqual({ x: 40, y: 20 })
    fire('pointerup', { clientX: 50, clientY: 30 })
    expect(host.setDragging).toHaveBeenLastCalledWith(false)
    expect(host.close).not.toHaveBeenCalled()
  })

  it('does not pan at the fitted zoom', () => {
    const { host, image, fire } = setup(1)
    fire('pointerdown', { target: image })
    fire('pointermove', { clientX: 80, clientY: 80 })
    expect(host.setDragging).not.toHaveBeenCalled()
  })

  it('swipes sideways at the fitted zoom', () => {
    const { host, image, fire } = setup(1)
    fire('pointerdown', { target: image })
    fire('pointermove', { clientX: -70, clientY: 10 })
    expect(host.swipe).toHaveBeenCalledWith(-70)
    fire('pointerup')
    expect(host.swipeEnd).toHaveBeenCalledWith(-70)
  })

  it('does not swipe on a vertical move or while zoomed', () => {
    for (const [zoom, move] of [
      [1, { clientX: 20, clientY: 90 }],
      [2, { clientX: 90, clientY: 0 }],
    ] as const) {
      const { host, image, fire } = setup(zoom)
      fire('pointerdown', { target: image })
      fire('pointermove', move)
      fire('pointerup')
      expect(host.swipe).not.toHaveBeenCalled()
      expect(host.swipeEnd).not.toHaveBeenCalled()
    }
  })

  it('drops the swipe when a second finger lands', () => {
    const { host, image, fire } = setup(1)
    fire('pointerdown', { target: image })
    fire('pointermove', { clientX: -90 })
    fire('pointerdown', { target: image, pointerId: 2, clientX: 50 })
    expect(host.swipeEnd).toHaveBeenCalledExactlyOnceWith(0)
  })

  it('pinches with two pointers', () => {
    const { host, image, fire } = setup(1)
    fire('pointerdown', { target: image, pointerId: 1, clientX: 0 })
    fire('pointerdown', { target: image, pointerId: 2, clientX: 100 })
    fire('pointermove', { pointerId: 2, clientX: 200 })
    expect(host.getView().zoom).toBeGreaterThan(1)
    fire('pointerup', { pointerId: 2 })
    fire('pointerup', { pointerId: 1 })
  })

  it('ignores moves from unknown pointers and stray ends', () => {
    const { host, fire } = setup()
    fire('pointermove', { pointerId: 9, clientX: 50 })
    fire('pointerup', { pointerId: 9 })
    expect(host.setView).not.toHaveBeenCalled()
    expect(host.setDragging).not.toHaveBeenCalled()
  })

  it('removes every listener on dispose', () => {
    const { host, dispose, fire } = setup()
    dispose()
    fire('wheel', { deltaY: -100 })
    expect(host.setView).not.toHaveBeenCalled()
  })
})
