import { afterEach, expect, it, vi } from 'vitest'
import { mountOnPage } from '@utils/mount-on-page'

afterEach(() => vi.unstubAllGlobals())

it('starts at once, skips the same element and replaces it on a new page', () => {
  let element: object | null = { page: 1 }
  let onPageLoad = () => {}
  vi.stubGlobal('document', {
    querySelector: () => element,
    addEventListener: (_: string, listener: () => void) => {
      onPageLoad = listener
    },
  })
  const dispose = vi.fn()
  const init = vi.fn(() => dispose)

  mountOnPage('[data-form]', init)
  expect(init).toHaveBeenCalledTimes(1)
  onPageLoad()
  expect(init).toHaveBeenCalledTimes(1)

  element = { page: 2 }
  onPageLoad()
  expect(dispose).toHaveBeenCalledTimes(1)
  expect(init).toHaveBeenCalledTimes(2)

  element = null
  onPageLoad()
  expect(dispose).toHaveBeenCalledTimes(2)
  expect(init).toHaveBeenCalledTimes(2)
})
