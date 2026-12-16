/**
 * Static-markup tests for the episode surfaces.
 *
 * @module domains/player/__tests__/components/episode-surfaces
 */
import { EpisodeDockBarView } from '@player/components/EpisodeDockBar'
import { EpisodeOverlayView } from '@player/components/EpisodeOverlay'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()
const languages = episodeBarFixture.tickets.language

describe('EpisodeDockBarView', () => {
  const html = renderToStaticMarkup(
    <EpisodeDockBarView {...episodeBarFixture} />
  )

  it('shows the meta line and leaves the settings to the gear', () => {
    expect(html).toContain('Sousou no Frieren · E03')
    expect(html).toContain('Opening · skip to 01:36')
    expect(html).toContain('aria-label="Settings"')
    expect(html).not.toContain('SUB · ES')
    expect(html).not.toContain('aria-label="Enhance Off"')
  })

  it('never shows servers, providers or sources', () => {
    expect(html).not.toMatch(/servidor|fuente|provider/i)
  })
})

describe('EpisodeOverlayView', () => {
  it('shows the skip ticket, the restart ticket and the ask card', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        skip={{ segment: 'opening', onSkip: noop }}
        restart={{ onRestart: noop }}
        resumeCard={{
          savedLabel: '04:02',
          seconds: 6,
          remaining: 1,
          onContinue: noop,
          onRestart: noop,
        }}
      />
    )
    expect(html).toContain('Skip opening')
    expect(html).toContain('Start over')
    expect(html).not.toContain('From the start')
    expect(html).toContain('Resume at <b class="text-brand-300">04:02</b>?')
    expect(html).toContain('Continue · 6 s')
  })

  it('places the restart ticket discreetly at the bottom left', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView restart={{ onRestart: noop }} />
    )
    expect(html).toContain('absolute left-3 bottom-3')
    expect(html).toContain('h-[30px]')
    expect(html).toContain('border-neutral-300')
    expect(html).not.toContain('top-3 right-3')
    expect(html).not.toContain('data-resume-dim')
  })

  it('dims the video and shows a center play for the ask card', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        resumeCard={{
          savedLabel: '12:34',
          seconds: 6,
          remaining: 0.7,
          onContinue: noop,
          onRestart: noop,
          onHold: noop,
        }}
      />
    )
    expect(html).toContain('data-resume-dim')
    expect(html).toContain('aria-label="Continue playback"')
    expect(html).toContain('size-14')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('absolute right-2 left-2 bottom-2')
  })

  it('shows the next-episode card with its countdown in the ticket', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        nextCard={{
          number: 4,
          title: 'La magia de matar',
          seconds: 8,
          remaining: 1,
          onPlay: noop,
          onCancel: noop,
        }}
      />
    )
    expect(html).toContain('Next · Ep. 4')
    expect(html).toContain('Play now · 8 s')
    expect(html).toContain('Cancel')
  })

  it('only suggests the next episode when auto-play is off', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        nextCard={{
          number: 4,
          title: 'La magia de matar',
          seconds: 8,
          remaining: 1,
          isAuto: false,
          onPlay: noop,
          onCancel: noop,
        }}
      />
    )
    expect(html).toContain('Play next')
    expect(html).not.toContain('8 s')
    expect(html).not.toContain('bg-brand-300 absolute bottom-0')
  })

  it('renders nothing but wrappers when there is nothing to offer', () => {
    expect(renderToStaticMarkup(<EpisodeOverlayView />)).not.toContain('button')
  })
})
