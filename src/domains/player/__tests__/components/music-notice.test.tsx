/**
 * What stays on the music frame: ongoing state. Mode-change failures are
 * toasts (see `services/notice-toasts`).
 *
 * @module domains/player/__tests__/components/music-notice
 */
import { AudioDockBarView } from '@player/components/AudioDockBar'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('astro:transitions/client', () => ({ navigate: vi.fn() }))

const noop = vi.fn()
const props = {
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

describe('music frame line', () => {
  it('announces ongoing state on the frame, not in the meta line', () => {
    const html = renderToStaticMarkup(
      <AudioDockBarView
        {...props}
        detail="Pausing in 8 s"
        summary="OP · Frieren"
      />
    )
    expect(html).toMatch(/<output[^>]*>Pausing in 8 s/)
    expect(html).toContain('OP · Frieren')
  })
})
