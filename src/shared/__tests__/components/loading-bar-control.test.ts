/**
 * Unit tests for the loading bar state machine.
 *
 * @module shared/__tests__/components/loading-bar-control
 */
import { describe, expect, it } from 'vitest'
import {
  finishLoadingBar,
  startLoadingBar,
} from '@components/loading-bar/control'

const bar = (active: string) =>
  ({ dataset: { active }, offsetWidth: 0 }) as unknown as HTMLElement

describe('startLoadingBar / finishLoadingBar', () => {
  it('starts the fill from an idle or finished bar', () => {
    for (const from of ['false', 'done']) {
      const el = bar(from)
      startLoadingBar(el)
      expect(el.dataset.active).toBe('true')
    }
  })

  it('completes a running bar and leaves an idle one idle', () => {
    const running = bar('true')
    finishLoadingBar(running)
    expect(running.dataset.active).toBe('done')
    const idle = bar('false')
    finishLoadingBar(idle)
    expect(idle.dataset.active).toBe('false')
  })

  it('lets a finishing bar fade out when finished twice', () => {
    const finishing = bar('done')
    finishLoadingBar(finishing)
    expect(finishing.dataset.active).toBe('done')
  })
})
