// @vitest-environment happy-dom
/**
 * Music bars: busy play button, touch toggle size, mini-card toggle slot.
 *
 * @module domains/player/__tests__/components/music-busy-controls
 */
import { HeroButton } from '@player/components/ControlBar'
import { MobileBarControls } from '@player/components/MobileBar/MobileBarControls'
import { MiniTransport } from '@player/components/MiniPlayer/MiniTransport'
import { MusicFullscreenBarView } from '@player/components/MusicFullscreenBar/MusicFullscreenBarView'
import { MusicModeButton } from '@player/components/music-mode-toggle/MusicModeButton'
import { TouchTransport } from '@player/components/TouchControls/TouchTransport'
import { useIsMusicBusy } from '@player/components/music-mode-toggle/use-music-busy'
import { TouchMusicActions } from '@player/components/MusicFullscreenBar/TouchMusicActions'
import { patchMusicSession } from '@player/engines/audio/session'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/CastButton', () => ({
  CastButton: () => <span data-cast />,
}))

const noop = () => undefined
const BUSY = 'data-busy-glyph'

const seen: boolean[] = []
function Probe() {
  seen.push(useIsMusicBusy())
  return null
}

describe('busy play buttons', () => {
  it('HeroButton keeps Pause clickable, aria-busy, with a ring', () => {
    const html = renderToStaticMarkup(
      <HeroButton status="playing" isBusy onToggle={noop} />
    )
    expect(html).toContain('aria-label="Pause"')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain(BUSY)
    expect(html).not.toContain('disabled')
  })

  it('HeroButton is idle without isBusy', () => {
    const html = renderToStaticMarkup(
      <HeroButton status="playing" onToggle={noop} />
    )
    expect(html).toContain('aria-busy="false"')
    expect(html).not.toContain(BUSY)
  })

  it('fullscreen bar, touch transport, mobile and mini bars show it', () => {
    const fullscreen = renderToStaticMarkup(
      <MusicFullscreenBarView
        status="playing"
        position={1}
        duration={9}
        positionLabel="0:01"
        durationLabel="0:09"
        isMuted={false}
        isHidden={false}
        isBusy
        onToggle={noop}
        onSeek={noop}
        onPrevious={noop}
        onNext={noop}
        onToggleMute={noop}
        onVolume={noop}
        onToggleLyrics={noop}
        onExit={noop}
      />
    )
    const touch = renderToStaticMarkup(
      <TouchTransport status="playing" isBusy onToggle={noop} onSeekBy={noop} />
    )
    const mobile = renderToStaticMarkup(
      <MobileBarControls
        status="playing"
        isBusy
        onToggle={noop}
        onNext={noop}
        onQueue={noop}
        onClose={noop}
      />
    )
    const mini = renderToStaticMarkup(
      <MiniTransport
        status="playing"
        isBusy
        positionLabel="0:01"
        durationLabel="0:09"
        onToggle={noop}
        onPrevious={noop}
        onNext={noop}
        onQueue={noop}
      />
    )
    for (const html of [fullscreen, touch, mobile, mini]) {
      expect(html).toContain('aria-label="Pause"')
      expect(html).toContain('aria-busy="true"')
      expect(html).toContain(BUSY)
    }
  })

  it('useIsMusicBusy follows buffering and switching', async () => {
    seen.length = 0
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    const root = createRoot(document.createElement('div'))
    patchMusicSession({ isBuffering: false, isSwitching: false })
    await act(async () => root.render(<Probe />))
    await act(async () => patchMusicSession({ isBuffering: true }))
    await act(async () =>
      patchMusicSession({ isBuffering: false, isSwitching: true })
    )
    await act(async () => patchMusicSession({ isSwitching: false }))
    act(() => root.unmount())
    expect(seen[0]).toBe(false)
    expect(seen).toContain(true)
    expect(seen.at(-1)).toBe(false)
  })
})

describe('touch audio/video toggle', () => {
  it('uses the 48 px touch button, not the 36 px bar one', () => {
    const touch = renderToStaticMarkup(
      <MusicModeButton
        variant="touch"
        isVideo
        hasVideo
        isSwitching={false}
        onToggle={noop}
      />
    )
    expect(touch).toContain('size-12')
    expect(touch).not.toContain('size-9')
    const bar = renderToStaticMarkup(
      <MusicModeButton isVideo hasVideo isSwitching={false} onToggle={noop} />
    )
    expect(bar).toContain('size-9')
  })

  it('the touch fullscreen actions include toggle and cast', () => {
    const html = renderToStaticMarkup(<TouchMusicActions />)
    expect(html).toContain('aria-label="Switch to')
    expect(html).toContain('size-12')
    expect(html).toContain('data-cast')
  })
})

describe('mini card toggle slot', () => {
  it('renders the given toggle before the queue button', () => {
    const html = renderToStaticMarkup(
      <MiniTransport
        status="paused"
        modeToggle={<i data-mode-slot />}
        positionLabel="0:01"
        durationLabel="0:09"
        onToggle={noop}
        onPrevious={noop}
        onNext={noop}
        onQueue={noop}
      />
    )
    expect(html.indexOf('data-mode-slot')).toBeLessThan(
      html.indexOf('View queue')
    )
  })
})
