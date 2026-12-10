/**
 * Unit tests for the loading bar state machine.
 *
 * @module shared/__tests__/components/loading-bar-control
 */
import { describe, expect, it } from 'vitest'
import { setLoadingBar } from '@components/loading-bar/control'

const bar = (active: string) =>
  ({ dataset: { active }, offsetWidth: 0 }) as unknown as HTMLElement

describe('setLoadingBar', () => {
  it('starts the fill from an idle or finished bar', () => {
    for (const from of ['false', 'done']) {
      const el = bar(from)
      setLoadingBar(el, true)
      expect(el.dataset.active).toBe('true')
    }
  })

  it('completes a running bar and leaves an idle one idle', () => {
    const running = bar('true')
    setLoadingBar(running, false)
    expect(running.dataset.active).toBe('done')
    const idle = bar('false')
    setLoadingBar(idle, false)
    expect(idle.dataset.active).toBe('false')
  })
})
