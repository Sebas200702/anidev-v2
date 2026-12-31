import { describe, expect, it } from 'vitest'
import { factSummaries, withSummary } from '@news/services/composer/summary'
import type { NewsDraft } from '@news/types'
import { story } from '@news/__tests__/utils/full-article'
import { episodeInput } from './request-stories'

const draftOf = (...texts: string[]): NewsDraft => ({
  title: 'Lanterns of Yohira gets more voices',
  standfirst: '',
  body: texts.map((text) => ({ type: 'paragraph' as const, text })),
  composedBy: 'model',
  modelName: 'groq/openai/gpt-oss-120b',
  checkFlags: [],
})
const FACT =
  'A new episode of Monogatari Off & Monster Season, "Yoimonogatari: Mayoi Snail", was announced.'
const NEWS = 'Emi Oka joins the cast of Lanterns of Yohira as Sanae.'
const FREE = 'Crunchyroll will stream Lanterns of Yohira worldwide.'

describe('the summary code gives', () => {
  it('is of verified facts, and never a sentence of the body', () => {
    const input = episodeInput()
    expect(factSummaries(input, 'Aniplex has news', [])).toEqual([FACT])
    expect(factSummaries(input, 'Aniplex has news', [`${FACT} More.`])).toEqual(
      []
    )
    expect(withSummary(input, draftOf('One.'), false).standfirst).toBe(FACT)
  })

  it('is taken up from the body once nothing new may be written', () => {
    const given = draftOf(`${NEWS} She voices the apprentice.`, `One. ${FREE}`)
    const { standfirst, body } = withSummary(story, given, true)
    expect(standfirst).toBe(FREE)
    expect(body.at(-1)).toMatchObject({ text: 'One.' })
  })

  it('stays empty when the body needs each of its sentences', () => {
    const given = draftOf(`${NEWS} She voices the apprentice.`)
    expect(withSummary(story, given, true)).toEqual(given)
  })

  it('leaves one that is there, and a draft no model wrote', () => {
    const own = { ...draftOf(NEWS), standfirst: 'Its own.' }
    expect(withSummary(story, own, false)).toBe(own)
    const plain = { ...draftOf(NEWS), composedBy: 'template' as const }
    expect(withSummary(story, plain, false)).toBe(plain)
  })
})
