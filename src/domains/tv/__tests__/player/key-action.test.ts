/** Specs of the remote inside the TV player. */
import { type PlayerKeyContext, resolvePlayerKey } from '@tv/player/key-action'
import { describe, expect, it } from 'vitest'

const at = (context: Partial<PlayerKeyContext> = {}): PlayerKeyContext => ({
  layer: 'video',
  prompt: 'none',
  isOnTimeline: false,
  isScrubbing: false,
  ...context,
})

describe('resolvePlayerKey', () => {
  it('drives the bare video', () => {
    expect(resolvePlayerKey('enter', at())).toEqual({ type: 'toggle' })
    expect(resolvePlayerKey('left', at())).toEqual({
      type: 'scrub',
      direction: -1,
    })
    expect(resolvePlayerKey('up', at())).toEqual({ type: 'show-controls' })
    expect(resolvePlayerKey('down', at())).toEqual({ type: 'show-controls' })
  })

  it('closes one layer per Back', () => {
    const back = (context: Partial<PlayerKeyContext>) =>
      resolvePlayerKey('back', at(context))?.type
    expect(back({ layer: 'settings' })).toBe('close-settings')
    expect(back({ layer: 'controls', prompt: 'card' })).toBe('hide-controls')
    expect(back({ prompt: 'card' })).toBe('dismiss-prompt')
    expect(back({})).toBe('leave')
  })

  it('lets Enter press what is offered over the video', () => {
    expect(resolvePlayerKey('enter', at({ prompt: 'ticket' }))).toBeUndefined()
    expect(resolvePlayerKey('enter', at({ prompt: 'card' }))).toBeUndefined()
  })

  it('still seeks beside a ticket, but moves between the buttons of a card', () => {
    expect(resolvePlayerKey('right', at({ prompt: 'ticket' }))?.type).toBe(
      'scrub'
    )
    expect(resolvePlayerKey('right', at({ prompt: 'card' }))).toBeUndefined()
  })

  it('seeks only on the timeline of the controls', () => {
    const controls = at({ layer: 'controls' })
    expect(resolvePlayerKey('right', controls)).toBeUndefined()
    const timeline = { ...controls, isOnTimeline: true }
    expect(resolvePlayerKey('right', timeline)?.type).toBe('scrub')
    expect(resolvePlayerKey('down', timeline)).toBeUndefined()
    expect(resolvePlayerKey('enter', timeline)?.type).toBe('toggle')
    expect(
      resolvePlayerKey('enter', { ...timeline, isScrubbing: true })?.type
    ).toBe('commit-scrub')
  })

  it('obeys the media keys on any layer', () => {
    const settings = at({ layer: 'settings' })
    expect(resolvePlayerKey('play-pause', settings)?.type).toBe('toggle')
    expect(resolvePlayerKey('next', settings)?.type).toBe('next')
    expect(resolvePlayerKey('left', settings)).toBeUndefined()
  })
})
