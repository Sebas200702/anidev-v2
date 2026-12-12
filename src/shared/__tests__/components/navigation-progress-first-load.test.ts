// @vitest-environment happy-dom
/**
 * Unit tests for the first-load start of the navigation progress bar.
 *
 * @module shared/__tests__/components/navigation-progress-first-load
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  FIRST_LOAD_SCRIPT,
  startFirstLoad,
} from '@components/navigation-progress/first-load'

const setReadyState = (state: DocumentReadyState) =>
  Object.defineProperty(document, 'readyState', {
    value: state,
    configurable: true,
  })

const renderBar = () => {
  document.body.innerHTML =
    '<div data-loading-bar data-navigation-progress data-active="false"></div>'
  return document.querySelector('[data-navigation-progress]') as HTMLElement
}

afterEach(() => {
  document.documentElement.removeAttribute('data-navigating')
  setReadyState('complete')
})

describe('startFirstLoad', () => {
  it('runs the bar and dims the page while the first load is in flight', () => {
    setReadyState('loading')
    const bar = renderBar()

    startFirstLoad()

    expect(bar.dataset.active).toBe('true')
    expect(document.documentElement.hasAttribute('data-navigating')).toBe(true)
  })

  it('does nothing once the page has loaded (client navigations)', () => {
    setReadyState('complete')
    const bar = renderBar()

    startFirstLoad()

    expect(bar.dataset.active).toBe('false')
    expect(document.documentElement.hasAttribute('data-navigating')).toBe(false)
  })

  it('ships as a self-contained inline script', () => {
    setReadyState('loading')
    const bar = renderBar()

    new Function(FIRST_LOAD_SCRIPT)()

    expect(bar.dataset.active).toBe('true')
  })
})
