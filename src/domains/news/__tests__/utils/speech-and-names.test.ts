/** Why a sentence goes, or waits, whatever its facts say. */
import { describe, expect, it } from 'vitest'
import { plannedReader } from '@news/services/composer/planned'
import { cutNote } from '@news/services/composer/cut-note'
import { tellsOwnMaterial } from '@news/services/composer/own-material'
import { isSpeech } from '@news/services/composer/speech'
import { losesItsName } from '@news/utils/prune-draft/introduced'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { isFaithful } from '@news/utils/reworded'
import { isBlocking } from '@news/utils/review-doubts'
import { buildStoryInput } from '@news/utils/story-input'
import { supportOf } from '@news/utils/support'
import { material } from './story-material'

const story = buildStoryInput(material())
const placesOf = (...lines: string[]) =>
  lines.map((text, at) => ({ id: `S1P${at + 1}`, text, date: '2026-12-28' }))

describe('speech', () => {
  it.each([
    'I take the whole blame.',
    'We are sorry for the wait.',
    'It was my choice.',
    '"The wait is over."',
  ])('is no sentence of ours: %s', (text) => {
    expect(isSpeech(text)).toBe(true)
  })
  it.each([
    'Hanno said "I take the blame" in a note.',
    'Part I covers the war.',
    'The show airs in the US.',
  ])('is not: %s', (text) => {
    expect(isSpeech(text)).toBe(false)
  })
})

describe('a name given whole only in a cut sentence', () => {
  const fallen = ['Hiro Hanno founded the circle.']
  it('takes with it who calls him by a part', () => {
    expect(losesItsName('Hanno left in 2019.', fallen, [], [])).toBe(true)
    expect(losesItsName("Hanno's book sold out.", fallen, [], [])).toBe(true)
  })
  it('does not when another gives it, or it is whole', () => {
    const kept = ['Hiro Hanno drew it.']
    expect(losesItsName('Hanno left.', fallen, kept, [])).toBe(false)
    expect(losesItsName('Hiro Hanno left.', fallen, [], [])).toBe(false)
    expect(losesItsName('The book sold out.', fallen, [], [])).toBe(false)
  })
})

describe('a plan told as done', () => {
  const read = plannedReader(
    story,
    placesOf('Hanno wrote that he would have an exhibition in 2026.')
  )
  it('is given back with the line that plans it', () => {
    expect(read('Hanno had an exhibition in 2026.')).toContain(
      'would have an exhibition'
    )
    expect(read('Hanno would have an exhibition in 2026.')).toBeNull()
  })
})

describe('the death that is the news', () => {
  const page = 'Manga creator Hiro Hanno died on December 21. He was 80.'
  const faultOf = (events: string[], text: string) =>
    supportOf(placesOf(page), { ...story, events } as typeof story).faultOf(
      text
    )
  it('is no alarm when a page tells it of that person', () => {
    const said = 'Hiro Hanno died on December 21, 2026.'
    expect(faultOf(['death'], said)).toBeNull()
    // His age stands in a sentence of its own: the reader joins them.
    expect(faultOf(['death'], 'Hiro Hanno dies at 80')).not.toBe('grave')
    expect(faultOf(['trailer'], said)).toBe('grave')
  })
  it('is one told of anybody else', () => {
    expect(faultOf(['death'], 'Ned Oak died on December 21.')).toBe('grave')
  })
})

describe('what blocks', () => {
  it.each([
    [{ code: 'no-reading' }, true],
    [{ code: 'unsupported', kind: 'grave' }, true],
    [{ code: 'unsupported', kind: 'denied' }, true],
    [{ code: 'unsupported', kind: 'found-grave' }, false],
    [{ code: 'unsupported', kind: 'person' }, false],
    [{ code: 'flag', kind: 'copied' }, true],
    [{ code: 'cut' }, false],
  ] as const)('%o: %s', (doubt, isIt) => {
    expect(isBlocking(doubt)).toBe(isIt)
  })
})

describe('the note on cut sentences', () => {
  it('tells each and why, but for a copy of the page', () => {
    const cuts = () => [
      { reason: 'date', text: 'It opens in May.' },
      { reason: 'catalog' },
    ]
    expect(cutNote({ cuts })).toEqual([
      {
        code: 'cut',
        detail:
          'Removed: “It opens in May.” gave a date the page does not; A sentence went against our catalog',
      },
    ])
    expect(cutNote({ cuts: () => [] })).toEqual([])
    expect(cutNote()).toEqual([])
  })
})

describe('our own material', () => {
  it.each([
    [
      'Moo remains the studio, as noted in background catalog information.',
      true,
    ],
    ['The premise in our catalog names her.', true],
    ['The label keeps a catalog of 300 songs.', false],
  ])('is no news: %s', (text, isIt) => {
    expect(tellsOwnMaterial(text)).toBe(isIt)
  })
})

describe('a title that ends in a letter', () => {
  it('ends its sentence before a word no name opens with', () => {
    const [first, second] = [
      'It is called Tin Moon F.',
      'The teaser shows Mio.',
    ]
    expect(piecesOf([`${first} ${second}`])).toEqual([first, second])
    expect(piecesOf(['It stars Samuel L. Oak.'])).toHaveLength(1)
  })
})

describe('a pronoun fixed with the name', () => {
  const from = 'Hiro Hanno is credited for his work on the series.'
  it('may not say the name twice', () => {
    const twice = "Hiro Hanno is credited for Hiro Hanno's work on the series."
    expect(isFaithful(from, twice)).toBe(false)
    expect(isFaithful(from, 'Hiro Hanno is credited on the series.')).toBe(true)
  })
})
