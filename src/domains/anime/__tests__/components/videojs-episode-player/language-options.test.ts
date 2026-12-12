/**
 * Unit tests for the initial language choice and option helpers.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/language-options
 */
import { describe, expect, it } from 'vitest'
import {
  chooseInitialLanguage,
  languageKey,
  nextKindOptions,
  optionLabel,
  preferredLanguages,
  resolveOptionSources,
} from '@anime/components/videojs-episode-player/language-options'
import type { PlaybackLanguageOption } from '@anime/components/videojs-episode-player/language-options'
import {
  INITIAL_SOURCE_FALLBACK_STATE,
  sourceFallbackReducer,
} from '@anime/components/videojs-episode-player/source-fallback'

const option = (
  kind: 'sub' | 'hardsub' | 'dub',
  language: string,
  sources: string[] = ['1']
): PlaybackLanguageOption => ({ kind, language, label: language, sources })

const keyOf = (value: PlaybackLanguageOption | undefined) =>
  value ? languageKey(value) : undefined

describe('chooseInitialLanguage', () => {
  const languages = [
    option('sub', 'es-419'),
    option('sub', 'es'),
    option('sub', 'en'),
    option('dub', 'es-419'),
    option('dub', 'en'),
  ]

  it('opens on the exact subtitle match, never on a dub', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['en']))).toBe('sub:en')
    expect(keyOf(chooseInitialLanguage(languages, ['es-419']))).toBe(
      'sub:es-419'
    )
  })

  it('maps a Latin-American region to the es-419 subtitle first', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['es-CO']))).toBe(
      'sub:es-419'
    )
    expect(keyOf(chooseInitialLanguage(languages, ['es-MX']))).toBe(
      'sub:es-419'
    )
  })

  it('maps es-ES to the es subtitle before es-419', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['es-ES']))).toBe('sub:es')
  })

  it('maps a bare es to a sub es-419 when that is all there is', () => {
    const onlyLatin = [option('sub', 'es-419'), option('sub', 'en')]
    expect(keyOf(chooseInitialLanguage(onlyLatin, ['es']))).toBe('sub:es-419')
  })

  it('maps a regional tag to its base-language subtitle', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['en-US']))).toBe('sub:en')
  })

  it('uses a dub only when no subtitle matches any preferred tag', () => {
    const withFrenchDub = [option('sub', 'en'), option('dub', 'fr')]
    expect(keyOf(chooseInitialLanguage(withFrenchDub, ['fr-FR']))).toBe(
      'dub:fr'
    )
  })

  it('prefers a later tag subtitle over an earlier tag dub', () => {
    const mixed = [option('sub', 'en'), option('dub', 'fr')]
    expect(keyOf(chooseInitialLanguage(mixed, ['fr', 'en']))).toBe('sub:en')
  })

  it('honours the order of the preferred languages', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['fr', 'en']))).toBe('sub:en')
  })

  it('lets the explicit preference override the browser', () => {
    const tags = preferredLanguages('en', ['es-CO'])
    expect(keyOf(chooseInitialLanguage(languages, tags))).toBe('sub:en')
  })

  it('falls back to the first sub option when nothing matches', () => {
    expect(keyOf(chooseInitialLanguage(languages, ['de']))).toBe('sub:es-419')
  })

  it('uses the first sub option when no language is preferred', () => {
    expect(keyOf(chooseInitialLanguage(languages, []))).toBe('sub:es-419')
  })

  it('opens on a hardsub when the browser language has no separate-track sub', () => {
    const onlyHardsub = [option('hardsub', 'es'), option('dub', 'es-419')]
    expect(keyOf(chooseInitialLanguage(onlyHardsub, ['es-MX']))).toBe(
      'hardsub:es'
    )
  })

  it('prefers the sub over the hardsub of the same language', () => {
    const both = [option('hardsub', 'es'), option('sub', 'es')]
    expect(keyOf(chooseInitialLanguage(both, ['es']))).toBe('sub:es')
  })

  it('prefers a hardsub of the first tag over a sub of a later tag', () => {
    const mixed = [option('sub', 'en'), option('hardsub', 'es')]
    expect(keyOf(chooseInitialLanguage(mixed, ['es', 'en']))).toBe('hardsub:es')
  })

  it('uses a dub only when no sub or hardsub matches', () => {
    const frDubOnly = [
      option('sub', 'en'),
      option('hardsub', 'es'),
      option('dub', 'fr'),
    ]
    expect(keyOf(chooseInitialLanguage(frDubOnly, ['fr']))).toBe('dub:fr')
  })

  it('falls back to the first hardsub before the first dub', () => {
    const list = [option('dub', 'en'), option('hardsub', 'es')]
    expect(keyOf(chooseInitialLanguage(list, ['de']))).toBe('hardsub:es')
  })

  it('falls back to the first option when there are no sub options', () => {
    expect(keyOf(chooseInitialLanguage([option('dub', 'en')], ['de']))).toBe(
      'dub:en'
    )
  })

  it('returns undefined without options', () => {
    expect(chooseInitialLanguage([], ['en'])).toBeUndefined()
  })
})

describe('resolveOptionSources', () => {
  const sources = [{ id: '1' }, { id: '2' }, { id: '3' }]

  it('keeps the option order and ignores unknown ids', () => {
    expect(
      resolveOptionSources(option('sub', 'es', ['3', '9', '1']), sources)
    ).toEqual([{ id: '3' }, { id: '1' }])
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
    const sources = [{ id: '1' }, { id: '2' }, { id: '3' }]
    const chosen = option('sub', 'es', ['2', '3'])
    const ids = resolveOptionSources(chosen, sources).map(({ id }) => id)

    const afterFirst = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'fail',
      failedId: '2',
      available: ids,
    })
    expect(afterFirst.selectedId).toBe('3')

    const exhausted = sourceFallbackReducer(afterFirst, {
      type: 'fail',
      failedId: '3',
      available: ids,
    })
    expect(exhausted.isExhausted).toBe(true)
    expect(ids).not.toContain(1)
  })
})

describe('optionLabel', () => {
  it('marks hardsub options as built-in subtitles', () => {
    expect(optionLabel({ ...option('hardsub', 'es'), label: 'Español' })).toBe(
      'Español · integrados'
    )
  })

  it('leaves sub and dub labels untouched', () => {
    expect(optionLabel({ ...option('sub', 'es'), label: 'Español' })).toBe(
      'Español'
    )
    expect(optionLabel({ ...option('dub', 'es'), label: 'Español' })).toBe(
      'Español'
    )
  })
})

describe('nextKindOptions', () => {
  const all = [
    option('sub', 'es'),
    option('hardsub', 'es'),
    option('dub', 'es'),
    option('dub', 'en'),
  ]

  it('offers the same language in the next kind first (sub → hardsub)', () => {
    const [first] = nextKindOptions(all, all[0] as PlaybackLanguageOption)
    expect(keyOf(first)).toBe('hardsub:es')
  })

  it('moves hardsub → dub for the same language', () => {
    const [first] = nextKindOptions(all, all[1] as PlaybackLanguageOption)
    expect(keyOf(first)).toBe('dub:es')
  })

  it('skips a kind that does not exist for the language', () => {
    const list = [option('sub', 'es'), option('dub', 'es')]
    const [first] = nextKindOptions(list, list[0] as PlaybackLanguageOption)
    expect(keyOf(first)).toBe('dub:es')
  })

  it('falls through to another language of the next kind when the language has none', () => {
    const list = [option('sub', 'es'), option('dub', 'en')]
    const [first] = nextKindOptions(list, list[0] as PlaybackLanguageOption)
    expect(keyOf(first)).toBe('dub:en')
  })

  it('never lists the exhausted option and keeps the rest', () => {
    const keys = nextKindOptions(all, all[0] as PlaybackLanguageOption).map(
      keyOf
    )
    expect(keys).not.toContain('sub:es')
    expect(keys).toEqual(['hardsub:es', 'dub:es', 'dub:en'])
  })

  it('lists every option when nothing is selected', () => {
    expect(nextKindOptions(all, undefined)).toHaveLength(4)
  })
})
