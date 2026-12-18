/**
 * Unit tests for the playback language options derivation.
 *
 * @module domains/anime/__tests__/services/playback-languages
 */
import { describe, expect, it } from 'vitest'
import { buildPlaybackLanguages } from '@anime/services/anime-episodes/playback-languages'

type Source = Parameters<typeof buildPlaybackLanguages>[0]['sub'][number]

const source = (overrides: Partial<Source> & { id: string }): Source => ({
  provider: 'sun',
  serverName: null,
  format: 'hls',
  quality: null,
  priority: Number.parseInt(overrides.id, 10),
  url: `/api/stream/${overrides.id}/1/${'a'.repeat(64)}`,
  audioLanguage: 'ja',
  subtitleType: 'softsub',
  hardsubLanguage: null,
  hasSubtitles: true,
  ...overrides,
})

const track = (
  id: number,
  language: string,
  label: string,
  provider?: string
) => ({
  id,
  ...(provider ? { provider } : {}),
  language,
  label,
  url: `/api/stream/1/1/${'a'.repeat(64)}/vtt/blob${id}`,
})

const empty = { sub: [], dub: [], subtitles: [] }

describe('buildPlaybackLanguages', () => {
  it('returns no options for an empty playback', () => {
    expect(buildPlaybackLanguages(empty)).toEqual([])
  })

  it('creates one sub option per softsub track, carried by the softsub sources', () => {
    const languages = buildPlaybackLanguages({
      sub: [source({ id: '1' }), source({ id: '2' })],
      dub: [],
      subtitles: [track(1, 'en', 'English'), track(2, 'es', 'Español')],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'en', label: 'English', sources: ['1', '2'] },
      { kind: 'sub', language: 'es', label: 'Español', sources: ['1', '2'] },
    ])
  })

  it('creates one hardsub option per hardsubLanguage, carried only by hardsub sources', () => {
    const languages = buildPlaybackLanguages({
      sub: [
        source({
          id: '5',
          provider: 'jkanime',
          subtitleType: 'hardsub',
          hardsubLanguage: 'es',
        }),
        source({ id: '6', subtitleType: 'hardsub', hardsubLanguage: 'en' }),
        source({ id: '7', subtitleType: 'hardsub', hardsubLanguage: 'es' }),
      ],
      dub: [],
      subtitles: [],
    })

    expect(languages).toEqual([
      {
        kind: 'hardsub',
        language: 'es',
        label: 'Español',
        sources: ['5', '7'],
      },
      { kind: 'hardsub', language: 'en', label: 'English', sources: ['6'] },
    ])
  })

  it('keeps hardsub sources out of the sub option of the same language', () => {
    const languages = buildPlaybackLanguages({
      sub: [
        source({ id: '1', subtitleType: 'hardsub', hardsubLanguage: 'es' }),
        source({ id: '2' }),
        source({ id: '3' }),
      ],
      dub: [],
      subtitles: [track(1, 'es', 'Español')],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'es', label: 'Español', sources: ['2', '3'] },
      { kind: 'hardsub', language: 'es', label: 'Español', sources: ['1'] },
    ])
  })

  it('lists every sub option before hardsub and dub options', () => {
    const languages = buildPlaybackLanguages({
      sub: [
        source({ id: '1', subtitleType: 'hardsub', hardsubLanguage: 'fr' }),
        source({ id: '2' }),
      ],
      dub: [source({ id: '3', audioLanguage: 'en', subtitleType: 'none' })],
      subtitles: [track(1, 'en', 'English')],
    })

    expect(languages.map(({ kind }) => kind)).toEqual(['sub', 'hardsub', 'dub'])
  })

  it('creates one dub option per distinct audio language, es-419 and es separate', () => {
    const languages = buildPlaybackLanguages({
      sub: [],
      dub: [
        source({ id: '7', audioLanguage: 'es-419', subtitleType: 'none' }),
        source({ id: '8', audioLanguage: 'en' }),
        source({ id: '9', audioLanguage: 'es', subtitleType: 'none' }),
        source({ id: '10', audioLanguage: 'es-419', subtitleType: 'none' }),
      ],
      subtitles: [],
    })

    expect(
      languages.map(({ kind, language, sources }) => [kind, language, sources])
    ).toEqual([
      ['dub', 'es-419', ['7', '10']],
      ['dub', 'en', ['8']],
      ['dub', 'es', ['9']],
    ])
    expect(languages[0]?.label).toMatch(/^Español/)
  })

  it('keeps a track-less, hardsub-less sub source playable under its audio language', () => {
    const languages = buildPlaybackLanguages({
      sub: [source({ id: '4', subtitleType: 'none', hasSubtitles: false })],
      dub: [],
      subtitles: [],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'ja', label: '日本語', sources: ['4'] },
    ])
  })

  it('drops a hardsub source whose hardsub language is unknown', () => {
    expect(
      buildPlaybackLanguages({
        sub: [source({ id: '4', subtitleType: 'hardsub' })],
        dub: [],
        subtitles: [],
      })
    ).toEqual([])
  })

  describe('tracks bound to their source', () => {
    const sources = [
      source({ id: '1', provider: 'sun' }),
      source({ id: '2', provider: 'hop' }),
      source({ id: '3', provider: 'bee' }),
    ]

    it('lists a language only on the sources whose provider carries it', () => {
      const languages = buildPlaybackLanguages({
        sub: sources,
        dub: [],
        subtitles: [
          track(1, 'es-419', 'Español latinoamericano', 'sun'),
          track(2, 'es-419', 'Español latinoamericano', 'bee'),
          track(3, 'zh-Hans', '简体中文', 'hop'),
          track(4, 'en', 'English', 'bee'),
          track(5, 'en', 'English', 'sun'),
          track(6, 'en', 'English', 'hop'),
        ],
      })

      expect(
        languages.map(({ language, sources }) => [language, sources])
      ).toEqual([
        ['es-419', ['1', '3']],
        ['zh-Hans', ['2']],
        ['en', ['1', '2', '3']],
      ])
    })

    it('puts the sources with their own track before those that borrow one', () => {
      const languages = buildPlaybackLanguages({
        sub: sources,
        dub: [],
        subtitles: [
          track(1, 'pl', 'Polski', 'bee'),
          track(2, 'pl', 'Polski', 'opensubtitles'),
        ],
      })

      expect(languages[0]?.sources).toEqual(['3', '1', '2'])
    })

    it('lets a track no source owns play on every softsub source', () => {
      const languages = buildPlaybackLanguages({
        sub: sources,
        dub: [],
        subtitles: [
          track(1, 'tr', 'Türkçe', 'opensubtitles'),
          track(2, 'nl', 'Nederlands'),
        ],
      })

      expect(languages.map(({ sources }) => sources)).toEqual([
        ['1', '2', '3'],
        ['1', '2', '3'],
      ])
    })
  })
})
