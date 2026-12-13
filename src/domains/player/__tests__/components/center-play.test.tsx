/**
 * Centered play button: one continuous element through play and pause.
 *
 * @module domains/player/__tests__/components/center-play
 */
import { CenterPlay } from '@player/components/EpisodeOverlay/CenterPlay'
import {
  type CenterPhase,
  createCenterSequence,
} from '@player/components/EpisodeOverlay/center-sequence'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const html = (props: Partial<Parameters<typeof CenterPlay>[0]>) =>
  renderToStaticMarkup(<CenterPlay isPaused onToggle={() => {}} {...props} />)

describe('CenterPlay markup', () => {
  it('is a named Play button in the DESIGN.md primary style while paused', () => {
    const markup = html({})
    expect(markup).toContain('aria-label="Play"')
    expect(markup).toContain('button-primary')
    expect(markup).not.toContain('rounded-full')
    expect(markup).toContain('motion-reduce:animate-none')
  })

  it('renders nothing when the resume prompt owns the centre', () => {
    expect(html({ isHidden: true })).toBe('')
  })

  it('renders nothing while playing from the start (nothing to morph)', () => {
    expect(html({ isPaused: false })).toBe('')
  })
})

describe('createCenterSequence', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const setup = (isPaused: boolean) => {
    const phases: CenterPhase[] = []
    const sequence = createCenterSequence(isPaused, (phase) =>
      phases.push(phase)
    )
    return { sequence, phases }
  }

  it('keeps the same button through play: morph, leaving, hidden', () => {
    const { sequence } = setup(true)
    sequence.setPaused(false)
    expect(sequence.phase()).toBe('morph')
    vi.advanceTimersByTime(300)
    expect(sequence.phase()).toBe('morph')
    vi.advanceTimersByTime(100)
    expect(sequence.phase()).toBe('leaving')
    vi.advanceTimersByTime(250)
    expect(sequence.phase()).toBe('hidden')
  })

  it('shows the button again at once when pausing', () => {
    const { sequence } = setup(false)
    expect(sequence.phase()).toBe('hidden')
    sequence.setPaused(true)
    expect(sequence.phase()).toBe('visible')
  })

  it('cancels a pending fade when the viewer pauses mid-sequence', () => {
    const { sequence } = setup(true)
    sequence.setPaused(false)
    vi.advanceTimersByTime(450)
    expect(sequence.phase()).toBe('leaving')
    sequence.setPaused(true)
    vi.advanceTimersByTime(1000)
    expect(sequence.phase()).toBe('visible')
  })

  it('ends in the right state after five rapid toggles', () => {
    const { sequence } = setup(true)
    for (const isPaused of [false, true, false, true, false]) {
      sequence.setPaused(isPaused)
      vi.advanceTimersByTime(40)
    }
    expect(sequence.phase()).toBe('morph')
    vi.advanceTimersByTime(1000)
    expect(sequence.phase()).toBe('hidden')
    sequence.setPaused(true)
    sequence.setPaused(false)
    sequence.setPaused(true)
    vi.advanceTimersByTime(1000)
    expect(sequence.phase()).toBe('visible')
  })

  it('ignores a repeated status', () => {
    const { sequence, phases } = setup(true)
    sequence.setPaused(true)
    expect(phases).toEqual([])
  })
})
