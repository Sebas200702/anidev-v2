import { describe, expect, it } from 'vitest'
import { splitSynopsis } from '@anime/components/anime-synopsis/helpers'

describe('splitSynopsis', () => {
  it('separates the trailing source credit from the body', () => {
    expect(
      splitSynopsis('Spike hunts bounties.\n\n[Written by MAL Rewrite]')
    ).toEqual({
      body: 'Spike hunts bounties.',
      credit: 'Written by MAL Rewrite',
      isLong: false,
    })
  })

  it('keeps a synopsis without credit intact', () => {
    expect(splitSynopsis('Short text.')).toEqual({
      body: 'Short text.',
      credit: undefined,
      isLong: false,
    })
  })

  it('flags bodies long enough to need a read-more toggle', () => {
    expect(splitSynopsis('a'.repeat(400)).isLong).toBe(true)
  })
})
