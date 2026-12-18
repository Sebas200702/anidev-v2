/**
 * "If it is not available: Ask me" and the per-use episode language.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const stored = vi.hoisted(() => ({ values: {} as Record<string, unknown> }))
vi.mock('@settings/utils/settings-store', () => ({
  readSetting: (path: string) => stored.values[path],
}))
const asked = vi.hoisted(() => ({ answer: null as string | null }))
vi.mock('@player/services/ask-choice', () => ({
  askChoice: vi.fn(async () => asked.answer),
}))

import {
  askLanguage,
  episodeLanguageTag,
  needsLanguageChoice,
} from '@player/engines/episode/language-choice'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import { askChoice } from '@player/services/ask-choice'

const languages: PlaybackLanguageOption[] = [
  { kind: 'sub', language: 'en', label: 'English', sources: ['a'] },
  { kind: 'dub', language: 'ja', label: 'Japanese', sources: ['b'] },
]

describe('episodeLanguageTag', () => {
  beforeEach(() => {
    stored.values = {}
  })

  it('is the preferred language by default', () => {
    expect(episodeLanguageTag('es-419')).toBe('es-419')
    stored.values['site.language.episodes'] = 'preferred'
    expect(episodeLanguageTag('es-419')).toBe('es-419')
  })

  it('is the language chosen only for episodes', () => {
    stored.values['site.language.episodes'] = 'ja'
    expect(episodeLanguageTag('es-419')).toBe('ja')
  })
})

describe('needsLanguageChoice', () => {
  it('asks only when it is not available and the viewer said ask', () => {
    expect(needsLanguageChoice(languages, 'es-419', 'ask')).toBe(true)
    expect(needsLanguageChoice(languages, 'en', 'ask')).toBe(false)
    expect(needsLanguageChoice(languages, 'es-419', 'en')).toBe(false)
    expect(needsLanguageChoice(languages.slice(0, 1), 'es', 'ask')).toBe(false)
  })
})

describe('askLanguage', () => {
  beforeEach(() => {
    stored.values = {}
    vi.mocked(askChoice).mockClear()
  })
  const ctx = { data: { languages }, option: languages[0] } as never

  it('opens the in-app chooser and picks what the viewer answers', async () => {
    asked.answer = 'dub:ja'
    const select = vi.fn()
    await askLanguage(ctx, { preferred: 'es-419', fallback: 'ask' }, select)
    expect(askChoice).toHaveBeenCalledTimes(1)
    expect(select).toHaveBeenCalledWith('dub:ja')
  })

  it('keeps the start language when it is dismissed', async () => {
    asked.answer = null
    const select = vi.fn()
    await askLanguage(ctx, { preferred: 'es-419', fallback: 'ask' }, select)
    expect(select).not.toHaveBeenCalled()
  })

  it('does not ask when the language exists', async () => {
    await askLanguage(ctx, { preferred: 'en', fallback: 'ask' }, vi.fn())
    expect(askChoice).not.toHaveBeenCalled()
  })
})
