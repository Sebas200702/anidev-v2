import { describe, expect, it, vi } from 'vitest'
import { checkNewsDraft, type NewsArticle } from '@ai/agents'
import { englishTrial, input, spanishTrial } from './news-writer-support'

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/client', () => ({ redis: {} }))

const draft = (text: string, factIds = ['f1']): NewsArticle => ({
  headline: 'Firefly Wedding vuelve',
  standfirst: 'Tendrá una segunda temporada.',
  body: [{ subheading: null, text, factIds }],
})
const found = (text: string, language: 'es' | 'en' = 'es') =>
  checkNewsDraft({ ...input, language }, draft(text)).map(({ kind, text }) => [
    kind,
    text,
  ])

describe('real trial texts', () => {
  it('flags only the invented claims of the Spanish one', () => {
    expect(checkNewsDraft(input, spanishTrial)).toEqual([
      { paragraph: 0, kind: 'phrase', text: 'oficialmente' },
      { paragraph: 0, kind: 'phrase', text: 'manteniendo la continuidad' },
      { paragraph: 0, kind: 'phrase', text: 'continuidad creativa' },
    ])
  })

  it('flags only the invented claims of the English one', () => {
    const english = { ...input, language: 'en' as const }
    expect(checkNewsDraft(english, englishTrial)).toEqual([
      { paragraph: 0, kind: 'phrase', text: 'officially' },
      { paragraph: 0, kind: 'phrase', text: 'immediately' },
      { paragraph: 1, kind: 'phrase', text: 'Fans can look forward' },
    ])
  })
})

describe('invented additions', () => {
  it.each([
    ['Tendrá 24 episodios.', 'number', '24'],
    ['Tendrá veinticuatro episodios.', 'number', 'veinticuatro'],
    ['Es la tercera temporada.', 'number', 'tercera'],
    ['Se estrena en 2028.', 'number', '2028'],
    ['Llega el 3 de abril.', 'date', '3 de abril'],
    ['Llega en abril.', 'date', 'abril'],
    ['Terminó en enero de 2027.', 'date', 'enero de 2027'],
    ['Se emitió el 10 de octubre.', 'date', '10 de octubre'],
    ['El tema es «Kaze no Uta».', 'quote', 'Kaze no Uta'],
    ['La anima el estudio Kyoto Animation.', 'name', 'Kyoto Animation'],
    ['Dirige Takahiro Sato.', 'name', 'Sato'],
    ['Mario Castañeda participa.', 'name', 'Mario Castañeda'],
    ['El elenco se mantiene intacto.', 'phrase', 'se mantiene intacto'],
  ])('flags %s', (text, kind, offending) => {
    expect(found(text)).toContainEqual([kind, offending])
  })

  it.each([
    ['It may premiere in May.', 'date', 'May'],
    ['It arrives on April 3rd.', 'date', 'April 3rd'],
    ['A third season is planned.', 'number', 'third'],
  ])('flags %s in English', (text, kind, offending) => {
    expect(found(text, 'en')).toEqual([[kind, offending]])
  })

  it.each([
    'Terminó el décimo segundo episodio, tras doce semanas.',
    'Se emitió desde el 9 de octubre de 2026.',
    'Terminó el 2026-12-25, en diciembre.',
    'El manga acabó en enero de 2026 con 13 volúmenes.',
    'Lo informa Anime News Network.',
    'Una vez más, el director vuelve.',
  ])('accepts %s', (text) => {
    expect(found(text)).toEqual([])
  })

  it('accepts a stock word that a fact says', () => {
    const official = { id: 'f6', text: 'The studio officially announced it' }
    const facts = [...input.facts, official]
    const said = checkNewsDraft(
      { ...input, facts },
      draft('Se anunció oficialmente.')
    )
    expect(said).toEqual([])
  })

  it('flags unknown fact ids and paragraphs that cite none', () => {
    const check = (ids: string[]) =>
      checkNewsDraft(input, draft('Vuelve.', ids))
    expect(check(['f1', 'f9'])).toEqual([
      { paragraph: 0, kind: 'fact-id', text: 'f9' },
    ])
    expect(check([])).toEqual([{ paragraph: 0, kind: 'no-fact', text: '' }])
  })

  it('names the headline and the standfirst', () => {
    const bad = {
      ...draft('Vuelve.'),
      headline: 'Vuelve en 2030',
      standfirst: 'Con 50 episodios.',
    }
    expect(checkNewsDraft(input, bad)).toEqual([
      { paragraph: 'headline', kind: 'number', text: '2030' },
      { paragraph: 'standfirst', kind: 'number', text: '50' },
    ])
  })
})
