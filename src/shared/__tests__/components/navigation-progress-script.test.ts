// @vitest-environment happy-dom
/**
 * Unit tests for the navigation progress client script.
 *
 * @module shared/__tests__/components/navigation-progress-script
 */
import { initNavigationProgress } from '@components/navigation-progress/script'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

const root = document.documentElement

const getBar = () =>
  document.querySelector('[data-navigation-progress]') as HTMLElement | null

const getMain = () => document.querySelector('main') as HTMLElement

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const swap = (finished?: Promise<unknown>) => {
  const event = new Event('astro:before-swap') as Event & {
    viewTransition?: { finished: Promise<unknown> }
  }
  if (finished) event.viewTransition = { finished }
  document.dispatchEvent(event)
}

beforeAll(() => {
  initNavigationProgress()
  initNavigationProgress()
})

beforeEach(() => {
  root.removeAttribute('data-navigating')
  document.body.innerHTML = `
    <div data-navigation-progress></div>
    <main>Page</main>
  `
})

describe('initNavigationProgress', () => {
  it('starts the bar and marks the page busy before preparation', () => {
    document.dispatchEvent(new Event('astro:before-preparation'))
    expect(getBar()?.dataset.active).toBe('true')
    expect(root.hasAttribute('data-navigating')).toBe(true)
    expect(getMain().inert).toBe(true)
  })

  it('completes the bar after the transition finishes on page load', async () => {
    document.dispatchEvent(new Event('astro:before-preparation'))
    let resolve: (value?: unknown) => void = () => undefined
    swap(new Promise((done) => (resolve = done)))
    document.dispatchEvent(new Event('astro:page-load'))
    expect(root.hasAttribute('data-navigating')).toBe(false)
    expect(getMain().inert).toBe(false)
    await flush()
    expect(getBar()?.dataset.active).toBe('true')
    resolve()
    await flush()
    expect(getBar()?.dataset.active).toBe('done')
  })

  it('completes even when the transition is skipped', async () => {
    document.dispatchEvent(new Event('astro:before-preparation'))
    swap(Promise.reject(new Error('skipped')))
    document.dispatchEvent(new Event('astro:page-load'))
    await flush()
    expect(getBar()?.dataset.active).toBe('done')
  })

  it('clears the busy state on a bfcache restore without a transition', async () => {
    document.dispatchEvent(new Event('astro:before-preparation'))
    window.dispatchEvent(new Event('pageshow'))
    await flush()
    expect(root.hasAttribute('data-navigating')).toBe(false)
    expect(getBar()?.dataset.active).toBe('done')
  })

  it('tolerates a page without bar or main', async () => {
    document.body.innerHTML = ''
    document.dispatchEvent(new Event('astro:before-preparation'))
    expect(root.hasAttribute('data-navigating')).toBe(true)
    swap()
    document.dispatchEvent(new Event('astro:page-load'))
    await flush()
    expect(root.hasAttribute('data-navigating')).toBe(false)
  })
})
