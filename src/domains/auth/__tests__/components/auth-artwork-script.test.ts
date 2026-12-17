// @vitest-environment happy-dom
import { initAuthArtwork } from '@auth/components/auth-artwork/script'
import { ROTATION_MS } from '@auth/components/auth-artwork/constants'
import { fire, get } from '@shared/__tests__/support/form-events'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const render = (count: number) => {
  const all = Array.from({ length: count }, (_, index) => index)
  document.body.innerHTML = `<form data-auth-form><input /></form>
    <div data-auth-artwork>
      ${all.map((index) => `<img data-artwork-slide data-src="/${index}.webp" data-srcset="/${index}.webp 1x" data-state="${index ? 'idle' : 'active'}" />`).join('')}
      ${all.map(() => '<p data-artwork-card></p><i data-artwork-mark></i>').join('')}
      <button data-artwork-prev></button><button data-artwork-pause></button>
      <button data-artwork-next></button></div>`
  return initAuthArtwork()
}
const getActive = () =>
  [...document.querySelectorAll<HTMLElement>('[data-artwork-slide]')].findIndex(
    ({ dataset }) => dataset.state === 'active'
  )

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('rotates by itself and with its buttons, loading one ahead', () => {
  const dispose = render(3)
  const [, second, third] = document.querySelectorAll('img')
  expect(second?.getAttribute('src')).toBe('/1.webp')
  expect(third?.getAttribute('src')).toBeNull()
  vi.advanceTimersByTime(ROTATION_MS)
  expect(getActive()).toBe(1)
  expect(third?.getAttribute('src')).toBe('/2.webp')
  get('[data-artwork-next]').click()
  get('[data-artwork-next]').click()
  expect(getActive()).toBe(0)
  get('[data-artwork-prev]').click()
  expect(getActive()).toBe(2)
  dispose?.()
})

it('waits while paused or while the form is in use', () => {
  const dispose = render(3)
  get('[data-artwork-pause]').click()
  vi.advanceTimersByTime(ROTATION_MS * 2)
  expect(getActive()).toBe(0)
  get('[data-artwork-pause]').click()
  fire('form input', 'focusin')
  vi.advanceTimersByTime(ROTATION_MS * 2)
  expect(getActive()).toBe(0)
  fire('form input', 'focusout')
  vi.advanceTimersByTime(ROTATION_MS * 1.1)
  expect(getActive()).toBe(1)
  dispose?.()
})

it('has nothing to rotate with a single image', () => {
  expect(render(1)).toBeUndefined()
})
