/**
 * Static-markup tests for the player surfaces.
 *
 * @module domains/player/__tests__/components/surfaces
 */
import { AudioDockBarView } from '@player/components/AudioDockBar'
import { MiniPlayerView } from '@player/components/MiniPlayer'
import { getQueueRows, QueueColumnView } from '@player/components/QueueColumn'
import { Timeline } from '@player/components/Timeline'
import { createQueueState } from '@player/services/queue'
import { MobileBarView } from '@player/components/MobileBar/MobileBarView'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('astro:transitions/client', () => ({ navigate: vi.fn() }))
import { queueOf } from '@player/__tests__/helpers/queue'

const noop = vi.fn()

describe('MiniPlayerView', () => {
  const base = {
    title: 'Yuusha',
    subtitle: 'YOASOBI',
    artworkUrl: '/cover.jpg',
    progress: 0.25,
    positionLabel: '01:00',
    durationLabel: '04:00',
    onToggle: noop,
    onPrevious: noop,
    onNext: noop,
    onClose: noop,
    onQueue: noop,
  }

  it('shows the item, a pause button while playing and the queue button', () => {
    const html = renderToStaticMarkup(
      <MiniPlayerView {...base} status="playing" />
    )
    expect(html).toContain('Yuusha')
    expect(html).toContain('YOASOBI')
    expect(html).toContain('aria-label="Pause"')
    expect(html).toContain('View queue')
    expect(html).toContain('data-mini-media')
    expect(html).not.toContain('Resize')
    expect(html).toMatch(/aria-label="Expand player"[^>]*\sdisabled=""/)
  })

  it('offers play when paused, the expand button and the resize corner', () => {
    const html = renderToStaticMarkup(
      <MiniPlayerView
        {...base}
        status="paused"
        width={420}
        onExpand={noop}
        onResizeDown={noop}
      />
    )
    expect(html).toContain('aria-label="Play"')
    expect(html).toContain('aria-label="Expand player"')
    expect(html).not.toMatch(/aria-label="Expand player"[^>]*\sdisabled=""/)
    expect(html).toContain('Resize')
    expect(html).toContain('--mini-w:420px')
  })
})

describe('MobileBarView', () => {
  const props = {
    title: 'Yuusha',
    subtitle: 'YOASOBI',
    thumb: 'square' as const,
    progress: 0.5,
    onToggle: noop,
    onNext: noop,
    onQueue: noop,
    onClose: noop,
  }

  it('renders the controls and hides itself from md', () => {
    const html = renderToStaticMarkup(
      <MobileBarView {...props} status="playing" />
    )
    expect(html).toContain('md:hidden')
    expect(html).toContain('aria-label="Pause"')
    expect(html).toContain('View queue')
    expect(html).toContain('Close player')
    expect(html).not.toContain('Open Yuusha')
  })

  it('makes the title open the item page when there is one', () => {
    const html = renderToStaticMarkup(
      <MobileBarView {...props} status="paused" onExpand={noop} />
    )
    expect(html).toContain('Open Yuusha')
  })
})

describe('AudioDockBarView', () => {
  const props = {
    title: 'Yuusha',
    artist: 'YOASOBI',
    position: 30,
    duration: 120,
    positionLabel: '00:30',
    durationLabel: '02:00',
    queueCount: 3,
    isMuted: false,
    onToggle: noop,
    onSeek: noop,
    onPrevious: noop,
    onNext: noop,
    onToggleMute: noop,
    onQueue: noop,
  }

  it('renders the metadata line, times and the queue ticket', () => {
    const html = renderToStaticMarkup(
      <AudioDockBarView {...props} status="paused" detail="Paused" />
    )
    expect(html).toContain('YOASOBI — Yuusha')
    expect(html).toContain('00:30')
    expect(html).toContain('Paused')
    expect(html).toContain('Queue')
    expect(html).toContain('aria-label="Play"')
  })

  it('marks the hero busy while loading', () => {
    const html = renderToStaticMarkup(
      <AudioDockBarView {...props} status="loading" />
    )
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('Loading…')
  })
})

describe('Timeline', () => {
  it('exposes slider semantics with a readable value', () => {
    const html = renderToStaticMarkup(
      <Timeline position={65} duration={130} onSeek={noop} />
    )
    expect(html).toContain('role="slider"')
    expect(html).toContain('aria-valuenow="65"')
    expect(html).toContain('01:05 of 02:10')
  })
})

describe('queue column', () => {
  const actions = {
    onSelect: noop,
    onRemove: noop,
    onPlayNext: noop,
    onMove: noop,
    onKeyMove: noop,
    onClear: noop,
    onClearHistory: noop,
    onShuffle: noop,
    onRepeat: noop,
    onCrossfade: noop,
  }
  const render = (queue: ReturnType<typeof queueOf>) =>
    renderToStaticMarkup(
      <QueueColumnView
        {...getQueueRows(queue)}
        crossfadeSeconds={4}
        actions={actions}
      />
    )

  it('groups current, upcoming and history rows', () => {
    const queue = queueOf('a', 'b', 'c')
    const rows = getQueueRows({ ...queue, cursor: 1, history: ['a'] })
    expect(rows.current?.uid).toBe('b')
    expect(rows.upcoming.map((row) => row.uid)).toEqual(['c'])
    expect(rows.history.map((row) => row.uid)).toEqual(['a'])
    expect(rows.summary).toBe('3 items')
    const html = render({ ...queue, cursor: 1, history: ['a'] })
    expect(html).toContain('Now playing')
    expect(html).toContain('Up next · 1')
    expect(html).toContain('History · 1')
  })

  it('gives upcoming rows a grip, remove and, past the first, play next', () => {
    const html = render(queueOf('a', 'b', 'c'))
    expect(html).toContain('Reorder b')
    expect(html).toContain('Remove c from queue')
    expect(html).toContain('Play c next')
    expect(html).not.toContain('Play b next')
    expect(html).not.toContain('Reorder a')
  })

  it('shows the crossfade slider only when music is queued', () => {
    expect(render(queueOf('a'))).toContain('Crossfade')
    expect(render(createQueueState())).not.toContain('Crossfade')
  })

  it('shows the empty state for an empty queue', () => {
    expect(render(createQueueState())).toContain('The queue is empty')
  })
})
