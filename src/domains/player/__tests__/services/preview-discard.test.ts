/**
 * Released preview elements must stop buffering: `load()` after dropping src.
 *
 * @module domains/player/__tests__/services/preview-discard
 */
import { discard } from '@player/services/preview/step-aside'
import { describe, expect, it, vi } from 'vitest'

describe('discard', () => {
  it('pauses, drops the source and resets the element with load()', () => {
    const element = {
      pause: vi.fn(),
      removeAttribute: vi.fn(),
      load: vi.fn(),
    } as unknown as HTMLAudioElement
    discard(element)
    expect(element.pause).toHaveBeenCalled()
    expect(element.removeAttribute).toHaveBeenCalledWith('src')
    expect(element.load).toHaveBeenCalled()
  })
})
