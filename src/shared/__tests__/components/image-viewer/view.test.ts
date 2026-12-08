import { describe, expect, it } from 'vitest'
import { MAX_ZOOM } from '@components/image-viewer/constants'
import { createViewState, FITTED_VIEW } from '@components/image-viewer/view'
import type { ViewerRefs } from '@components/image-viewer/refs'

const makeRefs = () => {
  const attributes = new Map<string, string>()
  const button = () => ({
    attributes: new Map<string, string>(),
    setAttribute(name: string, value: string) {
      this.attributes.set(name, value)
    },
  })
  const zoomIn = button()
  const zoomOut = button()
  const image = {
    style: { transform: '' },
    offsetWidth: 400,
    offsetHeight: 300,
    toggleAttribute(name: string, force: boolean) {
      if (force) attributes.set(name, '')
      else attributes.delete(name)
    },
  }
  const refs = {
    stage: { clientWidth: 800, clientHeight: 600 },
    image,
    zoom: { textContent: '' },
    buttons: new Map([
      ['zoomIn', zoomIn],
      ['zoomOut', zoomOut],
    ]),
  }
  return {
    refs: refs as unknown as ViewerRefs,
    image,
    zoom: refs.zoom,
    zoomIn,
    zoomOut,
    attributes,
  }
}

describe('createViewState', () => {
  it('starts fitted', () => {
    const { refs } = makeRefs()
    expect(createViewState(refs).get()).toEqual(FITTED_VIEW)
  })

  it('paints zoom, transform and control states on every change', () => {
    const { refs, image, zoom, zoomIn, zoomOut, attributes } = makeRefs()
    const view = createViewState(refs)
    view.set({ zoom: 2 })
    expect(zoom.textContent).toBe('200%')
    expect(image.style.transform).toContain('scale(2)')
    expect(attributes.has('data-zoomed')).toBe(true)
    expect(zoomIn.attributes.get('aria-disabled')).toBe('false')
    expect(zoomOut.attributes.get('aria-disabled')).toBe('false')

    view.set({ zoom: MAX_ZOOM })
    expect(zoomIn.attributes.get('aria-disabled')).toBe('true')

    view.set({ zoom: 1 })
    expect(attributes.has('data-zoomed')).toBe(false)
    expect(zoomOut.attributes.get('aria-disabled')).toBe('true')
  })

  it('clamps the pan to the zoomed image', () => {
    const { refs } = makeRefs()
    const view = createViewState(refs)
    view.set({ zoom: 2, pan: { x: 9999, y: -9999 } })
    const { x, y } = view.get().pan
    // Zoomed image 800x600 in an 800x600 stage: at most half the overflow.
    expect(Math.abs(x)).toBeLessThan(9999)
    expect(Math.abs(y)).toBeLessThan(9999)
  })

  it('re-clamps with an empty patch', () => {
    const { refs } = makeRefs()
    const view = createViewState(refs)
    view.set({})
    expect(view.get()).toEqual(FITTED_VIEW)
  })
})
