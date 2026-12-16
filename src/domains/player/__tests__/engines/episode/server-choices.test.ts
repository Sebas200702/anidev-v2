/**
 * Servers offered for a language option, built-in subtitles included.
 *
 * @module domains/player/__tests__/engines/episode/server-choices
 */
import { serverChoices } from '@player/engines/episode/languages/servers'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import { describe, expect, it } from 'vitest'

const option = (
  kind: PlaybackLanguageOption['kind'],
  language: string,
  sources: string[]
): PlaybackLanguageOption => ({ kind, language, label: language, sources })

const sources = ['sun', 'hop', 'tio', 'hena', 'dub1'].map((id) => ({ id }))
const languages = [
  option('sub', 'es', ['sun', 'hop']),
  option('sub', 'en', ['sun']),
  option('hardsub', 'es', ['tio', 'hena']),
  option('dub', 'en', ['dub1']),
]

const ids = (current: PlaybackLanguageOption | undefined) =>
  serverChoices(current, languages, sources).map(
    ({ source, option: owner }) => `${source.id}:${owner.kind}`
  )

describe('serverChoices', () => {
  it('lists the soft servers first, then the built-in ones of the language', () => {
    expect(ids(languages[0])).toEqual([
      'sun:sub',
      'hop:sub',
      'tio:hardsub',
      'hena:hardsub',
    ])
  })

  it('offers the soft servers from a built-in option too', () => {
    expect(ids(languages[2])).toEqual([
      'tio:hardsub',
      'hena:hardsub',
      'sun:sub',
      'hop:sub',
    ])
  })

  it('does not mix another language or a dub', () => {
    expect(ids(languages[1])).toEqual(['sun:sub'])
    expect(ids(languages[3])).toEqual(['dub1:dub'])
  })

  it('is empty without an option', () => {
    expect(ids(undefined)).toEqual([])
  })
})
