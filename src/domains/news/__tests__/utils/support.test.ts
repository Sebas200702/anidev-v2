/** What code lets a second reader clear, over an invented page. */
import { describe, expect, it } from 'vitest'
import { supportOf, withDays } from '@news/utils/support'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

const LINES = [
  'Paper Lantern Anime Unveils More Cast, Ending Theme Artist',
  'Ann Lee (Glass Harbor, Tin Moon) is directing the series at Studio Moo, and is also supervising the scripts.',
  'Chief Animation Directors: Eve Fox, Tor Hale',
  'Art Director: Ned Oak',
  'Music: Gus Hay',
  'The anime will star:',
  'Cy Dee as Mio (left in image above)',
  'Bo Kim as Rin, the fourth son',
  'The first seven episodes began streaming on Crunchwave on December 27. Further episodes will air starting on January 8.',
  'The anime will premiere in April 2027 on Moon TV and 27 affiliated channels (as well as on Star11).',
  'Ivy Joss began the manga in Young Lamp in May 2012, and ended the series in 2016.',
  'The manga did not go on hiatus in 2019. The author had planned an exhibition for May 2020.',
  'According to the publisher, the final volume sold out.',
  'A composer for the second season has yet to be announced.',
  'Ivy Joss hired the late Kit Marsh as an assistant.',
]
const places = LINES.map((text, at) => ({
  id: `S1P${at + 1}`,
  text,
  date: '2026-12-28',
}))
const story = buildStoryInput(
  material({
    signals: [
      signal({
        facts: {
          language: 'en',
          labelled: true,
          events: ['cast'],
          eventWork: 'Paper Lantern',
          cast: ['Mio: Cy Dee'],
        },
      }),
    ],
  })
)
const support = supportOf(places, story)

describe('a true sentence in other words has no fault', () => {
  it.each([
    // Two clauses of one page sentence, with brackets between.
    'Director Ann Lee is also supervising the scripts.',
    // A credit line, and names that share its job.
    'Chief animation directors are Eve Fox and Tor Hale, and the music is composed by Gus Hay.',
    // The composition of music, which is no writing of a series.
    'Art direction is by Ned Oak, with music composition by Gus Hay.',
    // A list told in a row.
    'The cast includes Cy Dee as Mio and Bo Kim as Rin.',
    // The year of the page.
    'The first seven episodes began streaming on December 27, 2026, with more from January 8, 2027.',
    // What stands in brackets.
    'Paper Lantern premieres in April 2027 on Star11.',
    // One more hedge is no harm.
    'Paper Lantern is scheduled to premiere in April 2027.',
    // A range, and a word that only opens the sentence.
    'Earlier, the manga ran from 2012 to 2016.',
    // Denied in other words.
    'No composer has been announced.',
  ])('%s', (text) => {
    expect(support.faultOf(text)).toBeNull()
  })
})

describe('a false one keeps a fault no reader clears', () => {
  it.each([
    ['Bo Kim directs the series at Studio Moo.', 'person'],
    ['Tor Hale is composing the music.', 'person'],
    ['Cy Dee voices Rin.', 'person'],
    ['Ned Oak is the director.', 'person'],
    ['Ann Lee quarrelled with the studio.', 'person'],
    ['Ann Lee joins the cast.', 'absent'],
    ['Zed Poe wrote the opening.', 'absent'],
    ['Paper Lantern premieres in April 2028.', 'absent'],
    ['The manga began in 2016.', 'date'],
    ['The manga went on hiatus in 2019.', 'denied'],
    ['The author had an exhibition in May 2020.', 'hedge'],
    ['The final volume sold out.', 'hedge'],
    ['Paper Lantern was cancelled.', 'absent'],
    ['The late Kit Marsh was hired by Ivy Joss.', 'grave'],
    ['Six episodes began streaming in December.', 'absent'],
  ])('%s: %s', (text, fault) => {
    expect(support.faultOf(text)).toBe(fault)
  })

  it('names nobody by a pronoun or a trade', () => {
    expect(support.faultOf('He also directs the second season.')).toBe('person')
    expect(support.faultOf('The composer left the studio.')).not.toBeNull()
  })
})

describe('the false ones of the rule before this one', () => {
  const old = supportOf(
    [
      'Ann Lee is directing the series at Studio Moo, and Bo Kim is writing the scripts.',
      'The manga did not end in 2019.',
      'The author had planned an exhibition for May.',
      'The anime will premiere in April 2027 on Moon TV.',
      'Ken Abe worked on the sound.',
    ].map((text, at) => ({ id: `S1P${at + 1}`, text })),
    story
  )
  it.each([
    'Bo Kim is directing the splendid series.',
    'Ann Lee is writing the clever scripts.',
    'A lavish premiere follows in April 2025.',
    'The beloved manga did end in 2019.',
    'The author held an exhibition in May.',
    'A warm welcome awaits Ken Abe.',
    'The director Cy Dee brings it to life.',
  ])('%s', (text) => {
    expect(old.faultOf(text)).not.toBeNull()
  })
})

describe('the places a reader names', () => {
  it('have to say something of the sentence', () => {
    const text = 'Ann Lee is directing the series.'
    expect(support.isHeldBy(text, ['S1P2'])).toBe(true)
    expect(support.isHeldBy(text, ['S1P5'])).toBe(false)
    expect(support.isHeldBy(text, ['S1P99'])).toBe(false)
    expect(support.isHeldBy(text, [])).toBe(false)
  })

  it('may be read together', () => {
    const text = 'Ann Lee directs, and Gus Hay writes the music.'
    expect(support.isHeldBy(text, ['S1P2', 'S1P5'])).toBe(true)
  })
})

it('counts what a sentence lists', () => {
  const said = 'Two actors join the list: Cy Dee as Mio and Bo Kim as Rin.'
  expect(support.isCounted('two', [said])).toBe(true)
  expect(support.isCounted('three', [said])).toBe(false)
})

describe('withDays', () => {
  // A Friday.
  const day = '2026-12-25'
  it.each([
    ['It showed a teaser on Sunday.', 'Sunday (December 20, 2026)'],
    ['It showed a teaser on Friday.', 'Friday (December 25, 2026)'],
    // Told the day after on the other side of the world.
    ['It showed a teaser on Saturday.', 'Saturday (December 26, 2026)'],
  ])('dates a day of something past: %s', (text, told) => {
    expect(withDays(text, day)).toContain(told)
  })

  it.each([
    'It will premiere on Sunday.',
    'New episodes air on Sunday.',
    'It aired on Sunday, May 3.',
    'It aired on Sundays.',
  ])('leaves any other day: %s', (text) => {
    expect(withDays(text, day)).toBe(text)
  })

  it('leaves it without the date of the page', () => {
    expect(withDays('It aired on Sunday.')).toBe('It aired on Sunday.')
  })
})

describe('a full date the reader calls found', () => {
  // The page came out on a Friday and tells of the day after, a Saturday.
  const text = 'The channel showed a new teaser on Saturday.'
  const shown = supportOf(
    [
      { id: 'S1P1', text, date: '2026-12-25' },
      { id: 'S1P2', text: 'It opened on December 27.', date: '2026-12-25' },
    ],
    buildStoryInput(material())
  )
  it.each([
    ['The channel showed a new teaser on December 26, 2026.', 'S1P1', true],
    ['The channel showed a new teaser on December 26 2026.', 'S1P1', true],
    ['The channel showed a new teaser on December 25 2026.', 'S1P1', false],
    ['It opened on December 27, 2026.', 'S1P2', true],
    ['It opened on December 27, 2026.', 'S1P1', false],
  ])('has to be the day of its place: %s %s', (sentence, place, isHeld) => {
    expect(shown.isHeldBy(sentence, [place])).toBe(isHeld)
  })
})
