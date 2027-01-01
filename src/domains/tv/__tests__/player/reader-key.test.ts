/** Specs of the remote on the TV reader. */
import { describe, expect, it } from 'vitest'
import { type ReaderKeyContext, resolveReaderKey } from '@tv/player/reader-key'

const page: ReaderKeyContext = {
  layer: 'video',
  hasPrompt: false,
  isStrip: false,
  direction: 'rtl',
}

describe('resolveReaderKey', () => {
  it('turns pages the way the work is read', () => {
    expect(resolveReaderKey('left', page)).toEqual({ type: 'next-page' })
    expect(resolveReaderKey('right', page)).toEqual({ type: 'previous-page' })
    const ltr = { ...page, direction: 'ltr' } as const
    expect(resolveReaderKey('left', ltr)).toEqual({ type: 'previous-page' })
  })

  it('brings the controls up, or moves along a strip', () => {
    expect(resolveReaderKey('down', page)).toEqual({ type: 'show-controls' })
    expect(resolveReaderKey('enter', page)).toEqual({ type: 'show-controls' })
    expect(resolveReaderKey('down', { ...page, isStrip: true })).toEqual({
      type: 'scroll',
      direction: 1,
    })
  })

  it('leaves the arrows to the buttons on screen', () => {
    for (const context of [
      { ...page, layer: 'controls' },
      { ...page, layer: 'settings' },
      { ...page, hasPrompt: true },
    ] as const)
      for (const key of ['left', 'right', 'up', 'enter'] as const)
        expect(resolveReaderKey(key, context)).toBeUndefined()
  })

  it('closes one layer at a time with Back', () => {
    const back = (layer: ReaderKeyContext['layer']) =>
      resolveReaderKey('back', { ...page, layer })?.type
    expect([back('settings'), back('controls'), back('video')]).toEqual([
      'close-settings',
      'hide-controls',
      'leave',
    ])
  })
})
