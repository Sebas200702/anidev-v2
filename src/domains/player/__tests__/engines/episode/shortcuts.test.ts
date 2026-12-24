import {
  type KeyLike,
  pickDefaultSubtitle,
  resolveShortcut,
} from '@player/engines/episode/shortcuts'
import { describe, expect, it } from 'vitest'

const region = { closest: () => ({}) }
const press = (key: string, extra: Partial<KeyLike> = {}) =>
  resolveShortcut({
    key,
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    target: region,
    ...extra,
  })

describe('episode shortcuts', () => {
  it('maps the documented keys', () => {
    expect(press(' ')).toEqual({ type: 'toggle' })
    expect(press('k')).toBeUndefined()
    expect(press('/')).toBeUndefined()
    expect(press('j')).toEqual({ type: 'seek-by', seconds: -10 })
    expect(press('l')).toEqual({ type: 'seek-by', seconds: 10 })
    expect(press('ArrowLeft')).toEqual({ type: 'seek-by', seconds: -5 })
    expect(press('ArrowUp')).toEqual({ type: 'volume-by', delta: 0.05 })
    expect(press('>')).toEqual({ type: 'rate-by', direction: 1 })
    expect(press('5')).toEqual({ type: 'seek-percent', percent: 50 })
    expect(press('N', { shiftKey: true })).toEqual({ type: 'previous' })
    expect(press('n')).toEqual({ type: 'next' })
    expect(press('s')).toEqual({ type: 'skip' })
    for (const key of ['m', 'f', 'p', 'c']) expect(press(key)).toBeDefined()
  })

  it('works on a player page with nothing focused, but leaves it scroll', () => {
    const body = (fullscreenElement: unknown) => ({
      tagName: 'BODY',
      closest: () => null,
      querySelector: () => ({}),
      ownerDocument: { fullscreenElement },
    })
    expect(press(' ', { target: body(null) })).toEqual({ type: 'toggle' })
    expect(press('ArrowDown', { target: body(null) })).toBeUndefined()
    expect(press('ArrowDown', { target: body({}) })).toBeDefined()
    const elsewhere = { ...body(null), querySelector: () => null }
    expect(press(' ', { target: elsewhere })).toBeUndefined()
  })

  it('never fires inside inputs or outside the player', () => {
    const input = { tagName: 'INPUT', closest: () => ({}) }
    const editable = { isContentEditable: true, closest: () => ({}) }
    expect(press('m', { target: input })).toBeUndefined()
    expect(press('m', { target: editable })).toBeUndefined()
    expect(press('m', { target: { closest: () => null } })).toBeUndefined()
    expect(press('m', { target: {} })).toBeUndefined()
  })

  it('leaves chords and keys a control already handled', () => {
    expect(press('m', { ctrlKey: true })).toBeUndefined()
    expect(press('ArrowRight', { defaultPrevented: true })).toBeUndefined()
  })

  it('lets a focused button keep Space', () => {
    const button = { tagName: 'BUTTON', closest: () => ({}) }
    expect(press(' ', { target: button })).toBeUndefined()
    expect(press('m', { target: button })).toEqual({ type: 'mute' })
  })
})

describe('pickDefaultSubtitle', () => {
  const tracks = [{ srcLang: 'en' }, { srcLang: 'es' }]
  it('prefers the track of the selected language option', () => {
    expect(pickDefaultSubtitle(tracks, 'sub:es')).toBe('es')
  })
  it('falls back to the first track', () => {
    expect(pickDefaultSubtitle(tracks, 'dub:en')).toBe('en')
    expect(pickDefaultSubtitle(tracks, null)).toBe('en')
    expect(pickDefaultSubtitle([], 'sub:es')).toBeUndefined()
  })
})
