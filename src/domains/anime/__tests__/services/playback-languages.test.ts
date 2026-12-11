/**
 * Unit tests for the playback language options derivation.
 *
 * @module domains/anime/__tests__/services/playback-languages
 */
import { describe, expect, it } from 'vitest'
import { buildPlaybackLanguages } from '@anime/services/anime-episodes/playback-languages'

type Source = Parameters<typeof buildPlaybackLanguages>[0]['sub'][number]

const source = (overrides: Partial<Source> & { id: number }): Source => ({
  provider: 'sun',
  serverName: null,
  format: 'hls',
  quality: null,
  priority: overrides.id,
  url: `/api/stream/${overrides.id}/1/${'a'.repeat(64)}`,
  audioLanguage: 'ja',
  subtitleType: 'softsub',
  hardsubLanguage: null,
  hasSubtitles: true,
  ...overrides,
})

const track = (id: number, language: string, label: string) => ({
  id,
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
      sub: [source({ id: 1 }), source({ id: 2 })],
      dub: [],
      subtitles: [track(1, 'en', 'English'), track(2, 'es', 'Español')],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'en', label: 'English', sources: [1, 2] },
      { kind: 'sub', language: 'es', label: 'Español', sources: [1, 2] },
    ])
  })

  it('adds the hardsub language of hardsub sources (jkanime, Spanish providers)', () => {
    const languages = buildPlaybackLanguages({
      sub: [
        source({
          id: 5,
          provider: 'jkanime',
          subtitleType: 'hardsub',
          hardsubLanguage: 'es',
        }),
      ],
      dub: [],
      subtitles: [],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'es', label: 'Español', sources: [5] },
    ])
  })

  it('puts softsub sources before hardsub ones inside the same language, keeping their order', () => {
    const languages = buildPlaybackLanguages({
      sub: [
        source({
          id: 1,
          subtitleType: 'hardsub',
          hardsubLanguage: 'es',
        }),
        source({ id: 2 }),
        source({ id: 3 }),
      ],
      dub: [],
      subtitles: [track(1, 'es', 'Español')],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'es', label: 'Español', sources: [2, 3, 1] },
    ])
  })

  it('creates one dub option per distinct audio language, es-419 and es separate', () => {
    const languages = buildPlaybackLanguages({
      sub: [],
      dub: [
        source({ id: 7, audioLanguage: 'es-419', subtitleType: 'none' }),
        source({ id: 8, audioLanguage: 'en' }),
        source({ id: 9, audioLanguage: 'es', subtitleType: 'none' }),
        source({ id: 10, audioLanguage: 'es-419', subtitleType: 'none' }),
      ],
      subtitles: [],
    })

    expect(
      languages.map(({ kind, language, sources }) => [kind, language, sources])
    ).toEqual([
      ['dub', 'es-419', [7, 10]],
      ['dub', 'en', [8]],
      ['dub', 'es', [9]],
    ])
    expect(languages[0]?.label).toMatch(/^Español/)
  })

  it('keeps an unreachable sub source (no subtitles) playable under its audio language', () => {
    const languages = buildPlaybackLanguages({
      sub: [source({ id: 4, subtitleType: 'none', hasSubtitles: false })],
      dub: [],
      subtitles: [],
    })

    expect(languages).toEqual([
      { kind: 'sub', language: 'ja', label: '日本語', sources: [4] },
    ])
  })
})
