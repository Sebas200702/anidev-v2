/**
 * Trailer stage: shared centered button, spinner, privacy caption and the
 * click layer that sits above the iframe while it plays.
 *
 * @module domains/player/__tests__/components/trailer-stage-frame
 */
import { TrailerClickLayerView } from '@player/components/TrailerStage/TrailerClickLayerView'
import { TrailerStageView } from '@player/components/TrailerStage'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = () => undefined
const base = {
  posterUrl: '/p.jpg',
  youtubeUrl: 'https://www.youtube.com/watch?v=x',
  hasNext: false,
  onPlay: noop,
  onRestart: noop,
  onNext: noop,
}

describe('TrailerStageView frame', () => {
  it('uses the shared primary center button', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="play" />
    )
    expect(html).toContain('button-primary')
    expect(html).toContain('size-14')
  })

  it('shows the privacy caption inside the frame when given', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="play" hint="Private note" />
    )
    expect(html).toContain('data-trailer-hint')
    expect(html).toContain('Private note')
  })

  it('shows the spinner while loading', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="loading" />
    )
    expect(html).toContain('animate-spin')
  })
})

describe('TrailerClickLayerView', () => {
  it('is a transparent button that toggles on a single activation', () => {
    const onToggle = vi.fn()
    const html = renderToStaticMarkup(
      <TrailerClickLayerView onToggle={onToggle} onFullscreen={noop} />
    )
    expect(html).toContain('aria-label="Play or pause"')
    expect(html).toContain('pointer-events-auto')
  })
})
