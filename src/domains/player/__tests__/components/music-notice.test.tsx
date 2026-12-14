/**
 * Wording and retry of the music mode-change notices.
 *
 * @module domains/player/__tests__/components/music-notice
 */
import { AudioDockBarView } from '@player/components/AudioDockBar'
import { getMusicNotice } from '@player/components/AudioDockBar/use-music-bar'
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

describe('music notices', () => {
  it('says "No video for this song" only for a track without video', () => {
    expect(getMusicNotice('no-video')).toBe('No video for this song')
  })

  it('says "Could not load video" for a transient failure', () => {
    expect(getMusicNotice('video-failed')).toBe('Could not load video')
  })

  it('announces the notice on the frame, not in the meta line', () => {
    const html = renderToStaticMarkup(
      <AudioDockBarView
        {...props}
        detail="Could not load video"
        summary="OP · Frieren"
      />
    )
    expect(html).toMatch(/role="status"[^>]*>Could not load video/)
    expect(html).toContain('OP · Frieren')
  })
})
