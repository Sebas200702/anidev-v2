/** Grave words and jobs, by the lines that may back them. */
import { describe, expect, it } from 'vitest'
import { graveIn } from '@news/utils/source-claims/grave'
import { unsupportedProse } from '@news/utils/source-claims/eventful'
import type { Claim } from '@news/utils/story-input'
import { line, story } from './supported-story'

describe('grave words about people', () => {
  const pages = ['Emi Oka said her character dies. Jiro Abe was arrested.']
  const catalog = [
    line('Plot: Emi Oka faces a lawsuit, an illness, a divorce.'),
  ]
  const told = { ...story, input: { ...story.input, catalog } }

  it.each([
    'Emi Oka dies.',
    'Emi Oka has passed away.',
    'The late Jiro Abe played Otto.',
    'Jiro Abe was arrested.',
    'Emi Oka has been charged.',
    'Emi Oka is being sued.',
    'Emi Oka faces a lawsuit.',
    'Emi Oka was hospitalized.',
    'Emi Oka has an illness.',
    'Emi Oka is injured.',
    'Emi Oka is retiring.',
    'Emi Oka is on hiatus.',
    'A scandal follows Emi Oka.',
    'Emi Oka filed for divorce.',
  ])('neither a page nor the catalog backs "%s"', (text) => {
    expect(graveIn([text], told)).toEqual([text])
    expect(unsupportedProse([text], told, pages)).toEqual([text])
  })

  it.each([
    'Death Note airs in late 2027.',
    'Emi Oka sings "Dead End" in the late night slot.',
    'The later episodes follow Vera.',
  ])('takes no title, value or time for one: "%s"', (text) => {
    const titled = {
      ...story,
      work: 'Death Note',
      claims: [
        {
          kind: 'song',
          song: { song: 'Dead End', artist: 'Emi Oka', slot: '' },
          novelty: 'new',
          outlets: [],
        } as Claim,
      ],
    }
    expect(graveIn([text], titled)).toEqual([])
  })

  it('takes a death the story is about', () => {
    const death = { ...story, events: ['death' as const] }
    expect(graveIn(['Emi Oka died.'], death)).toEqual([])
    expect(graveIn(['Emi Oka was arrested.'], death)).toHaveLength(1)
  })

  it('takes a word a news line holds', () => {
    const facts = [line('Also new: Emi Oka is on hiatus.')]
    const paused = { ...story, input: { facts, catalog: [] } }
    expect(graveIn(['Emi Oka is on hiatus.'], paused)).toEqual([])
  })
})

describe('a job or role given to a person', () => {
  const pages = [
    'Mia Sato directs the new season. Ken Abe composes the music. Rei sings.',
  ]
  const staffed = {
    ...story,
    claims: [
      ...story.claims,
      {
        kind: 'staff',
        text: 'Director: Aoi Ueda',
        novelty: 'background',
        outlets: [],
      } as Claim,
    ],
    input: {
      ...story.input,
      catalog: [line('Music: Ken Ito.'), line('Cast of Foo: Yui as Lina.')],
    },
  }
  const prose = (text: string) => unsupportedProse([text], staffed, pages)

  it.each([
    'Mia Sato directs the series.',
    'Mia Sato directs the new season.',
    'Ken Abe composes the music.',
    'Rei sings.',
    'The series is written by Mia Sato.',
    'Mia Sato designs the characters.',
    'Mia Sato voices Vera.',
    'Mia Sato stars as Vera.',
    'Mia Sato appears as Vera.',
    'Aoi Ueda voices Otto.',
    'Emi Oka directs the series.',
    'Aoi Ueda and Ken Ito direct.',
    'She also directs.',
    'Mia Sato is part of the new season.',
  ])('takes no page word for "%s"', (text) => {
    expect(prose(text)).toEqual([text])
  })

  it.each([
    'Emi Oka voices Vera.',
    'Jiro Abe plays Otto.',
    'Aoi Ueda directs the series.',
    'Director Aoi Ueda works on Foo.',
    'Ken Ito composes the music.',
    'Yui stars as Lina.',
    'It is a direct sequel.',
  ])('takes a claim or a line that ties them: "%s"', (text) => {
    const told = { ...staffed, relation: 'sequel' }
    expect(unsupportedProse([text], told, pages)).toEqual([])
  })
})
