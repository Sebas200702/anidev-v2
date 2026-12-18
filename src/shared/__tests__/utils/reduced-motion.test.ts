// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMotionReduced } from '@utils/reduced-motion'

const stubSystem = (isReduced: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: isReduced }))
  )

afterEach(() => {
  const root = document.documentElement
  root.removeAttribute('data-motion')
  root.removeAttribute('data-reduced-motion')
  vi.unstubAllGlobals()
})

describe('isMotionReduced', () => {
  it('follows the device when nothing was chosen', () => {
    stubSystem(true)
    expect(isMotionReduced()).toBe(true)
    stubSystem(false)
    expect(isMotionReduced()).toBe(false)
  })

  it('is true for the reduced choice', () => {
    stubSystem(false)
    document.documentElement.setAttribute('data-reduced-motion', '')
    expect(isMotionReduced()).toBe(true)
  })

  it('allows motion for the All choice even when the device asks for less', () => {
    stubSystem(true)
    document.documentElement.setAttribute('data-motion', 'all')
    expect(isMotionReduced()).toBe(false)
  })
})
