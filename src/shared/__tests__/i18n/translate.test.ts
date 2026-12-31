import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  clientDictionary,
  localizeShelfTitle,
  spanishTexts,
  TEXTS,
  translator,
} from '@shared/i18n/translate'

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.name === '__tests__') return []
    if (entry.isDirectory()) return sources(path)
    return /\.(astro|tsx?)$/.test(entry.name) ? [path] : []
  })

const usedTexts = (): string[] =>
  sources('src').flatMap((path) => {
    const code = readFileSync(path, 'utf8')
    if (!/i18n\/translate/.test(code)) return []
    const calls = code.matchAll(/\b(?:t|clientText)\(\s*(['"])(.*?)\1/g)
    return [...calls].map((match) => match[2])
  })

describe('translator', () => {
  it('translates, fills values and keeps unknown text', () => {
    const t = translator('es-419')
    expect(t('Watch Now')).toBe('Ver ahora')
    expect(t('View all {count}', { count: 12 })).toBe('Ver los 12')
    expect(t('Unknown words')).toBe('Unknown words')
    expect(translator('en')('Watch Now')).toBe('Watch Now')
  })

  // Reads every source file: slow under load and coverage.
  it(
    'has Spanish for every text a component asks for',
    {
      timeout: 60_000,
    },
    () => {
      const used = usedTexts()
      expect(used.length).toBeGreaterThan(50)
      expect(used.filter((text) => !(text in spanishTexts))).toEqual([])
    }
  )

  it.each(Object.entries(TEXTS))('%s has every Spanish key', (_, texts) => {
    expect(Object.keys(texts).sort()).toEqual(Object.keys(spanishTexts).sort())
  })

  it('sends the browser only the texts scripts draw', () => {
    expect(clientDictionary('en')).toEqual({})
    const texts = Object.values(clientDictionary('es-419'))
    expect(texts.every(Boolean)).toBe(true)
  })
})

describe('localizeShelfTitle', () => {
  it('translates a generated shelf heading', () => {
    const es = (title: string) => localizeShelfTitle('es-419', title)
    expect(es('Popular Action anime')).toBe('Anime popular: Acción')
    expect(es('Popular manga')).toBe('Manga popular')
    expect(es('Popular anime openings')).toBe('Openings de anime populares')
    expect(localizeShelfTitle('en', 'Popular manga')).toBe('Popular manga')
    expect(localizeShelfTitle('pt-BR', 'Popular manga')).toBe(
      'Mangás populares'
    )
  })
})
