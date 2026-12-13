/**
 * Centered play button and the play/pause ping over the episode frame.
 *
 * @module domains/player/__tests__/components/center-play
 */
import { CenterPlay } from '@player/components/EpisodeOverlay/CenterPlay'
import { getPing } from '@player/components/EpisodeOverlay/use-center-ping'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const html = (props: Partial<Parameters<typeof CenterPlay>[0]>) =>
  renderToStaticMarkup(<CenterPlay isPaused onPlay={() => {}} {...props} />)

describe('CenterPlay', () => {
  it('shows a named Play button while paused', () => {
    const markup = html({})
    expect(markup).toContain('data-center-play')
    expect(markup).toContain('aria-label="Play"')
  })

  it('follows the DESIGN.md primary button, square-ish and icon-only', () => {
    const markup = html({})
    expect(markup).toContain('button-primary')
    expect(markup).not.toContain('rounded-full')
  })

  it('hides the button while playing', () => {
    expect(html({ isPaused: false })).not.toContain('data-center-play')
  })

  it('shows an aria-hidden, non-interactive ping with the glyph of the flip', () => {
    const markup = html({ isPaused: false, ping: 'play', pingKey: 1 })
    expect(markup).toContain('data-center-ping="play"')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).toContain('pointer-events-none')
  })

  it('waits for the pause ping to end before the button returns', () => {
    const markup = html({ isPaused: true, ping: 'pause', pingKey: 2 })
    expect(markup).toContain('data-center-ping="pause"')
    expect(markup).not.toContain('data-center-play')
  })

  it('animates with a reduced-motion variant', () => {
    const markup = html({ isPaused: false, ping: 'pause', pingKey: 1 })
    expect(markup).toContain('animate-center-ping')
    expect(markup).toContain('motion-reduce:animate-none')
  })

  it('renders nothing when the resume prompt owns the centre', () => {
    expect(html({ isHidden: true })).toBe('')
  })
})

describe('getPing', () => {
  it('pings only real play/pause flips', () => {
    expect(getPing('playing', 'paused')).toBe('pause')
    expect(getPing('paused', 'playing')).toBe('play')
    expect(getPing('loading', 'playing')).toBeUndefined()
    expect(getPing('playing', 'loading')).toBeUndefined()
    expect(getPing('playing', 'playing')).toBeUndefined()
  })
})
