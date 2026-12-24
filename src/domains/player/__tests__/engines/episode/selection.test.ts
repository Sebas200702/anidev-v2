import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  readPrefs: vi.fn(),
  preferServer: vi.fn((sources: unknown[]) => sources),
  readTitlePref: vi.fn(),
  allSources: vi.fn(() => ['all']),
  episodeLanguageTag: vi.fn((tag: string) => `own:${tag}`),
  readLanguagePref: vi.fn(),
  resolvePreferredOption: vi.fn(),
  chooseInitialLanguage: vi.fn(),
  languageKey: vi.fn(() => 'key'),
  preferredLanguages: vi.fn(() => ['pref']),
  resolveOptionSources: vi.fn(() => ['s1', 's2']),
  serverChoices: vi.fn(),
  toPlayerSubtitles: vi.fn(),
  patchSession: vi.fn(),
  getLanguageLabel: vi.fn((tag: string) => `label:${tag}`),
}))
vi.mock('@streaming/languages', () => ({
  getLanguageLabel: m.getLanguageLabel,
}))
vi.mock('@player/services/persistence', () => ({ readPrefs: m.readPrefs }))
vi.mock('@player/engines/episode/title-pref', () => ({
  preferServer: m.preferServer,
  readTitlePref: m.readTitlePref,
}))
vi.mock('@player/engines/episode/context', () => ({
  allSources: m.allSources,
}))
vi.mock('@player/engines/episode/language-choice', () => ({
  episodeLanguageTag: m.episodeLanguageTag,
}))
vi.mock('@player/engines/episode/language-pref', () => ({
  readLanguagePref: m.readLanguagePref,
  resolvePreferredOption: m.resolvePreferredOption,
}))
vi.mock('@player/engines/episode/languages', () => ({
  chooseInitialLanguage: m.chooseInitialLanguage,
  languageKey: m.languageKey,
  preferredLanguages: m.preferredLanguages,
  resolveOptionSources: m.resolveOptionSources,
  serverChoices: m.serverChoices,
  toPlayerSubtitles: m.toPlayerSubtitles,
}))
vi.mock('@player/engines/episode/session', () => ({
  patchSession: m.patchSession,
}))

import {
  candidatesOf,
  chooseOption,
  publishSelection,
  serversOf,
  subtitlesOf,
} from '@player/engines/episode/selection'

type Ctx = Parameters<typeof candidatesOf>[0]
const ctx = (over: object = {}): Ctx =>
  ({
    data: { languages: ['l'], subtitles: ['t'], sources: { sub: [] } },
    ...over,
  }) as unknown as Ctx

beforeEach(() => {
  vi.clearAllMocks()
  m.readPrefs.mockReturnValue({
    language: { preferred: 'es', fallback: 'en', audio: 'sub' },
  })
})

describe('candidatesOf', () => {
  it('resolves the option sources and prefers the title server', () => {
    const context = ctx({ option: { kind: 'sub' }, titleServer: 'srv' })
    expect(candidatesOf(context)).toEqual(['s1', 's2'])
    expect(m.resolveOptionSources).toHaveBeenCalledWith({ kind: 'sub' }, [
      'all',
    ])
    expect(m.preferServer).toHaveBeenCalledWith(['s1', 's2'], 'srv')
  })
})

describe('serversOf', () => {
  it('asks for the servers of the option', () => {
    m.serverChoices.mockReturnValue(['x'])
    expect(serversOf(ctx({ option: { kind: 'sub' } }))).toEqual(['x'])
    expect(m.serverChoices).toHaveBeenCalledWith(
      { kind: 'sub' },
      ['l'],
      ['all']
    )
  })

  it('has no languages without data', () => {
    serversOf(ctx({ data: undefined }))
    expect(m.serverChoices).toHaveBeenCalledWith(undefined, [], ['all'])
  })
})

describe('chooseOption', () => {
  it('waits for the data', () => {
    const context = ctx({ data: undefined })
    chooseOption(context)
    expect(context.option).toBeUndefined()
  })

  it('never changes an option that was already chosen', () => {
    const context = ctx({ option: { kind: 'dub' } })
    chooseOption(context)
    expect(context.option).toEqual({ kind: 'dub' })
    expect(m.chooseInitialLanguage).not.toHaveBeenCalled()
  })

  it('uses the saved choice of the title with its server and subtitles off', () => {
    m.readTitlePref.mockReturnValue({ server: 'srv' })
    m.readLanguagePref.mockReturnValue({ isSubtitleOff: true })
    m.resolvePreferredOption.mockReturnValue({ kind: 'sub', language: 'en' })
    const context = ctx({ item: { payload: { malId: 21 } } })
    chooseOption(context)
    expect(m.readLanguagePref).toHaveBeenCalledWith(21)
    expect(context.titleServer).toBe('srv')
    expect(context.option).toEqual({ kind: 'sub', language: 'en' })
    expect(context.isSubtitleOff).toBe(true)
  })

  it('chooses from the viewer language without a saved choice', () => {
    m.resolvePreferredOption.mockReturnValue(undefined)
    m.chooseInitialLanguage.mockReturnValue({ kind: 'sub', language: 'es' })
    const context = ctx()
    chooseOption(context)
    expect(m.readLanguagePref).not.toHaveBeenCalled()
    expect(m.episodeLanguageTag).toHaveBeenCalledWith('es')
    expect(m.preferredLanguages).toHaveBeenCalledWith(['own:es', 'en'])
    expect(m.chooseInitialLanguage).toHaveBeenCalledWith(['l'], ['pref'], 'sub')
    expect(context.option).toEqual({ kind: 'sub', language: 'es' })
    expect(context.isSubtitleOff).toBe(false)
  })
})

describe('subtitlesOf', () => {
  it('gives soft subtitles in the language of a sub option', () => {
    m.toPlayerSubtitles.mockReturnValue(['track'])
    const context = ctx({
      option: { kind: 'sub', language: 'en' },
      playing: { provider: 'p' },
    })
    expect(subtitlesOf(context)).toEqual(['track'])
    expect(m.toPlayerSubtitles).toHaveBeenCalledWith(['t'], 'en', 'p')
  })

  it('gives none selected when the viewer turned them off', () => {
    m.toPlayerSubtitles.mockReturnValue([])
    subtitlesOf(
      ctx({ option: { kind: 'sub', language: 'en' }, isSubtitleOff: true })
    )
    expect(m.toPlayerSubtitles).toHaveBeenCalledWith(
      ['t'],
      undefined,
      undefined
    )
  })

  it.each([
    ['a dub', { option: { kind: 'dub' } }],
    ['a hardsub', { option: { kind: 'hardsub' } }],
    ['no option', {}],
    ['no data', { option: { kind: 'sub' }, data: undefined }],
  ])('gives none for %s', (_name, over) => {
    expect(subtitlesOf(ctx(over))).toEqual([])
  })
})

describe('publishSelection', () => {
  it('writes the languages, servers and subtitles to the session', () => {
    m.serverChoices.mockReturnValue([
      { source: { id: 'a', serverName: 'Alpha' }, option: { kind: 'hardsub' } },
      { source: { id: 'b' }, option: { kind: 'sub' } },
    ])
    m.toPlayerSubtitles.mockReturnValue([
      { srcLang: 'es', default: false },
      { srcLang: 'en', default: true },
    ])
    publishSelection(
      ctx({
        option: { kind: 'sub', language: 'en' },
        playing: { id: 'b' },
        isSubtitleOff: true,
        data: {
          languages: ['l'],
          subtitles: ['t'],
          sources: { sub: [{ audioLanguage: 'ko' }] },
        },
      })
    )
    expect(m.patchSession).toHaveBeenCalledWith({
      languages: ['l'],
      offKeys: [],
      cut: null,
      selectedKey: 'key',
      servers: [
        { id: 'a', name: 'Alpha', isBuiltIn: true, isOff: false },
        { id: 'b', name: 'Servidor 2', isBuiltIn: false, isOff: false },
      ],
      activeServerId: 'b',
      subtitles: [
        { srcLang: 'es', default: false },
        { srcLang: 'en', default: true },
      ],
      isSubtitleOff: true,
      originalLabel: 'label:ko',
      subtitleLanguage: 'en',
    })
  })

  it('falls back to empty values without data or option', () => {
    m.serverChoices.mockReturnValue([])
    publishSelection(ctx({ data: undefined }))
    expect(m.patchSession).toHaveBeenCalledWith({
      languages: [],
      offKeys: [],
      cut: null,
      selectedKey: null,
      servers: [],
      activeServerId: null,
      subtitles: [],
      isSubtitleOff: false,
      originalLabel: 'label:ja',
      subtitleLanguage: null,
    })
  })
})
