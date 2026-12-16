// @vitest-environment happy-dom
/**
 * A swipe changes image only when it is long enough.
 *
 * @module shared/__tests__/components/image-viewer/slider
 */
import { describe, expect, it, vi } from 'vitest'
import { createSlider } from '@components/image-viewer/slider'

const setup = (isEnabled = true) => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const image = document.createElement('img')
  const step = vi.fn()
  const stage = document.createElement('div')
  return {
    image,
    step,
    slider: createSlider({ stage, image, isEnabled, step }),
  }
}

describe('createSlider', () => {
  it('follows the finger and steps against the swipe direction', () => {
    const { image, step, slider } = setup()
    slider.drag(-90)
    expect(image.style.translate).toBe('-90px')
    slider.release(-90)
    expect(step).toHaveBeenLastCalledWith(1)
    slider.release(90)
    expect(step).toHaveBeenLastCalledWith(-1)
  })

  it('puts the image back after a short swipe', () => {
    const { image, step, slider } = setup()
    slider.drag(20)
    slider.release(20)
    expect(step).not.toHaveBeenCalled()
    expect(image.style.translate).toBe('')
  })

  it('does not move a single image', () => {
    const { image, step, slider } = setup(false)
    slider.drag(-90)
    slider.release(-90)
    expect(image.style.translate).toBeFalsy()
    expect(step).not.toHaveBeenCalled()
  })
})
