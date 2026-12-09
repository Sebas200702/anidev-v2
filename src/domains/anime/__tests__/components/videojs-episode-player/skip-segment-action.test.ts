import { describe, expect, it } from 'vitest'
import { resolveSkipAction } from '@anime/components/videojs-episode-player/skip-segment-action'

describe('resolveSkipAction', () => {
  it('seeks to the end of an opening', () => {
    expect(
      resolveSkipAction({ text: 'Opening', endTime: 93.2 }, 1560, '/next')
    ).toEqual({ kind: 'seek', label: 'Skip Opening', to: 93.2 })
  })

  it('goes to the next episode when the ending runs to the end', () => {
    expect(
      resolveSkipAction({ text: 'Ending', endTime: 1559.9 }, 1560.07, '/next')
    ).toEqual({ kind: 'next-episode', label: 'Next episode', href: '/next' })
  })

  it('seeks when the ending stops well before the end (post-credits scene)', () => {
    expect(
      resolveSkipAction({ text: 'Ending', endTime: 1400 }, 1560, '/next')
    ).toEqual({ kind: 'seek', label: 'Skip Ending', to: 1400 })
  })

  it('seeks when there is no next episode', () => {
    expect(resolveSkipAction({ text: 'Ending', endTime: 1560 }, 1560)).toEqual({
      kind: 'seek',
      label: 'Skip Ending',
      to: 1560,
    })
  })

  it('treats an unknown duration as "not at the end"', () => {
    expect(
      resolveSkipAction({ text: 'Ending', endTime: 1560 }, 0, '/next').kind
    ).toBe('seek')
  })
})
