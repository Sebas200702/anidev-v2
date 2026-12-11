/**
 * Unit tests for the initial language choice and option helpers.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/language-options
 */
import { describe, expect, it } from 'vitest'
import {
  chooseInitialLanguage,
  languageKey,
  preferredLanguages,
  resolveOptionSources,
} from '@anime/components/videojs-episode-player/language-options'
import type { PlaybackLanguageOption } from '@anime/components/videojs-episode-player/language-options'
import {
  INITIAL_SOURCE_FALLBACK_STATE,
  sourceFallbackReducer,
} from '@anime/components/videojs-episode-player/source-fallback'

const option = (
  kind: 'sub' | 'dub',
  language: string,
  sources: number[] = [1]
): PlaybackLanguageOption => ({ kind, language, label: language, sources })

const keyOf = (value: PlaybackLanguageOption | undefined) =>
  value ? languageKey(value) : undefined

describe('chooseInitialLanguage', () => {
  const languages = [
    option('sub', 'en'),
    option('sub', 'es'),
    option('dub', 'es-419'),
    option('dub', 'en'),
  ]

  it('prefers the exact match', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['en']))).toBe('dub:en')
    expect(keyOf(chooseInitialLanguage(languages, ['es-419']))).toBe(
      'dub:es-419'
    )
  })

  it('maps a Latin-American region to es-419, then es', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['es-MX']))).toBe(
      'dub:es-419'
    )
    const onlyCastilian = [option('sub', 'en'), option('dub', 'es')]
    expect(keyOf(chooseInitialLanguage(onlyCastilian, ['es-MX']))).toBe(
      'dub:es'
    )
  })

  it('maps es-ES to es before es-419', () => {
    const both = [option('dub', 'es-419'), option('dub', 'es')]
    expect(keyOf(chooseInitialLanguage(both, ['es-ES']))).toBe('dub:es')
  })

  it('maps a regional tag to its base language', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['en-US']))).toBe('dub:en')
  })

  it('falls back to Japanese audio with subtitles in the preferred language', () => {
    const subsOnly = [option('sub', 'en'), option('sub', 'es-419')]
    expect(keyOf(chooseInitialLanguage(subsOnly, ['es-MX']))).toBe('sub:es-419')
    expect(keyOf(chooseInitialLanguage(subsOnly, ['en-GB']))).toBe('sub:en')
  })

  it('honours the order of the preferred languages', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['fr', 'en']))).toBe('dub:en')
  })

  it('falls back to the first sub option when nothing matches', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['fr']))).toBe('sub:en')
  })

  it('uses the first sub option when no language is preferred', () => {
    expect(keyOf(chooseInitialLanguage(languages, []))).toBe('sub:en')
  })

  it('falls back to the first option when there are no sub options', () => {
    expect(keyOf(chooseInitialLanguage([option('dub', 'en')], ['fr']))).toBe(
      'dub:en'
    )
  })

  it('returns undefined without options', () => {
    expect(chooseInitialLanguage([], ['en'])).toBeUndefined()
  })
})

describe('resolveOptionSources', () => {
  const sources = [{ id: 1 }, { id: 2 }, { id: 3 }]

  it('keeps the option order and ignores unknown ids', () => {
    expect(
      resolveOptionSources(option('sub', 'es', [3, 9, 1]), sources)
    ).toEqual([{ id: 3 }, { id: 1 }])
  })

  it('is empty without a selected option', () => {
    expect(resolveOptionSources(undefined, sources)).toEqual([])
  })
})

describe('preferredLanguages', () => {
  it('puts the explicit preference before the browser languages', () => {
    expect(preferredLanguages('fr', ['es-MX', 'en'])).toEqual([
      'fr',
      'es-MX',
      'en',
    ])
  })

  it('skips an absent preference', () => {
    expect(preferredLanguages(undefined, ['en'])).toEqual(['en'])
  })
})

describe('fallback inside the chosen language', () => {
  it('exhausts the option once its candidates fail, never entering another language', () => {
    const sources = [{ id: 1 }, { id: 2 }, { id: 3 }]
    const chosen = option('sub', 'es', [2, 3])
    const ids = resolveOptionSources(chosen, sources).map(({ id }) => id)

    const afterFirst = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'fail',
      failedId: 2,
      available: ids,
    })
    expect(afterFirst.selectedId).toBe(3)

    const exhausted = sourceFallbackReducer(afterFirst, {
      type: 'fail',
      failedId: 3,
      available: ids,
    })
    expect(exhausted.isExhausted).toBe(true)
    expect(ids).not.toContain(1)
  })
})
