/**
 * Static-markup tests for the trailer surfaces.
 *
 * @module domains/player/__tests__/components/trailer-surfaces
 */
import { TrailerDockBarView } from '@player/components/TrailerDockBar'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { TrailerFullscreenBarView } from '@player/components/TrailerFullscreenBar'
import { TrailerLinkPanelView } from '@player/components/TrailerLinkPanel'
import { TrailerStageView } from '@player/components/TrailerStage'
import { getTrailerLinkFeedback } from '@player/utils/trailer-item'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

describe('TrailerDockBarView', () => {
  const base = {
    title: 'Official trailer',
    subtitle: 'Frieren',
    status: 'paused' as const,
    position: 48,
    duration: 90,
    positionLabel: '00:48',
    durationLabel: '01:30',
    summary: 'Sub ES / 1× / 720p',
    isMuted: false,
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    onToggle: noop,
    onSeek: noop,
    onToggleMute: noop,
    onSettings: noop,
  }

  it('orders volume │ gear, YouTube, as the trailer figure', () => {
    const html = renderToStaticMarkup(<TrailerDockBarView {...base} />)
    expect(html).toContain('href="https://www.youtube.com/watch?v=tR8YH0G67Rk"')
    expect(html.indexOf('aria-label="Settings"')).toBeLessThan(
      html.indexOf('Open in YouTube')
    )
    expect(html).toContain('Sub ES / 1× / 720p')
    expect(html).not.toContain('aria-haspopup="menu"')
  })

  it('shows the fullscreen button last only when it can be used', () => {
    expect(
      renderToStaticMarkup(<TrailerDockBarView {...base} />)
    ).not.toContain('Fullscreen')
    const html = renderToStaticMarkup(
      <TrailerDockBarView {...base} onFullscreen={noop} />
    )
    expect(html.lastIndexOf('Fullscreen')).toBeGreaterThan(
      html.lastIndexOf('aria-label="Settings"')
    )
  })
})

describe('TrailerFullscreenBarView', () => {
  const props = {
    status: 'playing' as const,
    position: 10,
    duration: 90,
    positionLabel: '00:10',
    durationLabel: '01:30',
    isMuted: false,
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk&t=10s',
    isHidden: false,
    onToggle: noop,
    onSeek: noop,
    onToggleMute: noop,
    onFullscreen: noop,
  }

  it('offers pause, mute, the way out to YouTube and leaving fullscreen', () => {
    const html = renderToStaticMarkup(<TrailerFullscreenBarView {...props} />)
    expect(html).toContain('aria-label="Pause"')
    expect(html).toContain('aria-label="Mute"')
    expect(html).toContain('aria-label="Open on YouTube"')
    expect(html).toContain('aria-label="Exit fullscreen"')
  })

  it('fades out while the viewer is idle', () => {
    const html = renderToStaticMarkup(
      <TrailerFullscreenBarView {...props} isHidden />
    )
    expect(html).toContain('data-hidden="true"')
  })
})

describe('TrailerStageView', () => {
  const base = {
    posterUrl: '/media/anime/1/banner.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    hasNext: true,
    onPlay: noop,
    onRestart: noop,
    onNext: noop,
  }

  it('shows our poster under a play button before the first play', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="play" />
    )
    expect(html).toContain('src="/media/anime/1/banner.jpg"')
    expect(html).toContain('aria-label="Play trailer"')
    expect(html).not.toContain('ytimg')
  })

  it('keeps the poster behind a scrim with the way out on error', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="error" />
    )
    expect(html).toContain('This video can&#x27;t be played here')
    expect(html).toContain('Open on YouTube')
    expect(html).toContain('Skip to next')
    expect(html).toContain('src="/media/anime/1/banner.jpg"')
  })

  it('offers replay and the next item at the end', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="ended" />
    )
    expect(html).toContain('End of trailer')
    expect(html).toContain('Watch again')
    expect(html).toContain('Next in queue')
  })
})

describe('TrailerLinkPanelView', () => {
  const render = (value: string) =>
    renderToStaticMarkup(
      <TrailerLinkPanelView
        value={value}
        feedback={getTrailerLinkFeedback(value)}
        onChange={noop}
        onPlayNow={noop}
        onEnqueue={noop}
      />
    )

  it('disables the actions until the link is a YouTube video', () => {
    expect(render('')).toContain('disabled=""')
    expect(render('https://vimeo.com/1')).toContain(
      'That doesn&#x27;t look like a YouTube link.'
    )
  })

  it('reads the id and start time of a valid link', () => {
    const html = render('https://youtu.be/tR8YH0G67Rk?t=15')
    expect(html).toContain('ID tR8YH0G67Rk')
    expect(html).toContain('Starts at 00:15')
    expect(html).not.toContain('disabled=""')
  })
})

describe('fullscreen queue on every kind', () => {
  it('the trailer fullscreen bar opens the queue panel', () => {
    const html = renderToStaticMarkup(
      <TrailerFullscreenBarView
        status="playing"
        position={10}
        duration={90}
        positionLabel="00:10"
        durationLabel="01:30"
        isMuted={false}
        youtubeUrl="https://www.youtube.com/watch?v=x"
        isHidden={false}
        isQueueOpen
        onQueue={noop}
        queuePanel={<aside data-fullscreen-queue />}
        onToggle={noop}
        onSeek={noop}
        onToggleMute={noop}
        onFullscreen={noop}
      />
    )
    expect(html).toContain('aria-label="Queue"')
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('data-fullscreen-queue')
  })

  it('the panel opens under a top bar (manga) or over a bottom bar', () => {
    const below = renderToStaticMarkup(
      <FullscreenQueuePanel placement="below" onClose={noop}>
        <p />
      </FullscreenQueuePanel>
    )
    expect(below).toContain('top-16')
    const above = renderToStaticMarkup(
      <FullscreenQueuePanel onClose={noop}>
        <p />
      </FullscreenQueuePanel>
    )
    expect(above).toContain('bottom-full')
  })
})
