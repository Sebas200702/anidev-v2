/**
 * Next is offered only when pressing it would move on.
 *
 * @module domains/player/__tests__/stores/can-next
 */
import { AudioDockBarView } from '@player/components/AudioDockBar/AudioDockBarView'
import { selectCanNext } from '@player/stores/use-player-store/selectors'
import type { PlayerState } from '@player/stores/use-player-store/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const noop = () => undefined
const bar = {
  title: 'Yuusha',
  position: 0,
  duration: 120,
  positionLabel: '00:00',
  durationLabel: '02:00',
  queueCount: 1,
  isMuted: false,
  status: 'playing' as const,
  onToggle: noop,
  onSeek: noop,
  onPrevious: noop,
  onNext: noop,
  onToggleMute: noop,
  onQueue: noop,
}

const state = (playOrder: string[], cursor: number, repeat = 'off') =>
  ({ queue: { playOrder, cursor, repeat } }) as unknown as PlayerState

describe('selectCanNext', () => {
  it('is true with something after the current item', () => {
    expect(selectCanNext(state(['a', 'b'], 0))).toBe(true)
  })
  it('is false on the last item unless the queue repeats', () => {
    expect(selectCanNext(state(['a'], 0))).toBe(false)
    expect(selectCanNext(state(['a'], 0, 'all'))).toBe(true)
  })
})

describe('music bar Next', () => {
  it('is disabled when nothing follows', () => {
    const html = renderToStaticMarkup(
      <AudioDockBarView {...bar} canNext={false} />
    )
    expect(html).toMatch(
      /aria-label="Next"[^>]*disabled=""|disabled=""[^>]*aria-label="Next"/
    )
  })
})
