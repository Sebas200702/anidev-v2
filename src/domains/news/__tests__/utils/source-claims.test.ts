import { describe, expect, it } from 'vitest'
import type { QuotedClaim } from '@ai/agents'
import { claim, pages, premiere } from '@news/__tests__/fixtures/source-claims'
import { copiesSource, factsOfReading } from '@news/utils/source-claims'
import { mergeFacts } from '@news/utils/story-input/merge'

const labelled = (facts: object = {}) =>
  mergeFacts([{ sourceName: 'Anime Corner', title: 'x', facts }])
const facts = (claims: QuotedClaim[], signal = {}) =>
  factsOfReading({ main: claims[0], claims }, pages, labelled(signal))

describe('factsOfReading', () => {
  it('turns verified claims into the facts of the story', () => {
    const found = facts([
      claim({}),
      claim({
        kind: 'ending_song',
        value: 'Night Bus',
        extras: { artist: 'The Bar' },
        paragraph: 3,
        quote: 'The Bar perform the ending theme "Night Bus"',
      }),
      premiere('2027-04-03'),
      claim({ value: 'Nobody Here' }),
    ])
    expect(found?.isMainRead).toBe(true)
    expect(found?.facts).toMatchObject({
      events: ['cast'],
      work: 'Foo',
      season: '2',
    })
    expect(found?.facts.claims).toHaveLength(3)
    expect(found?.facts.claims[1]).toMatchObject({
      song: { song: 'Night Bus', artist: 'The Bar', slot: 'ending' },
    })
  })

  it.each([
    ['fails its quote', claim({ quote: 'nothing like it' })],
    [
      'says it was known',
      claim({
        value: 'Ken Abe',
        paragraph: 4,
        quote: 'Ken Abe is returning as Rolf',
      }),
    ],
  ])('reads nothing when the main claim %s', (_, main) => {
    expect(facts([main])).toBeNull()
  })

  it('never makes a new member of whom a trailer story names', () => {
    const page = (...paragraphs: string[]) => [{ ...pages[0], paragraphs }]
    const voice = (paragraph: number, quote: string) =>
      claim({
        value: 'Wakana Yamazaki',
        extras: { role: 'Ran', about: 'Foo' },
        paragraph,
        quote,
      })
    const said = voice(2, 'features the voice of Wakana Yamazaki as Ran')
    const read = (source: typeof pages) =>
      factsOfReading({ main: said, claims: [said] }, source, labelled())
    const lead = 'The Foo teaser features the voice of Wakana Yamazaki as Ran.'
    expect(read(page('Foo Teaser Features Ran', lead))).toBeNull()

    const trailer = claim({
      kind: 'trailer',
      value: 'teaser',
      extras: { about: 'Foo' },
      paragraph: 2,
      quote: 'The Foo teaser',
    })
    const found = factsOfReading(
      { main: trailer, claims: [trailer, said] },
      page('Foo Teaser Revealed', lead, 'Yamazaki died on April 18.'),
      labelled()
    )
    expect(found?.facts.deceased).toEqual(['Wakana Yamazaki'])
    expect(JSON.stringify(found?.facts.claims)).not.toContain('Yamazaki')
  })

  it('keeps what was verified when the main claim fails', () => {
    const wrong = claim({ value: 'Nobody Here' })
    const found = facts([wrong, premiere('2027-04-03')])
    expect(found?.isMainRead).toBe(false)
    expect(found?.facts.events).toEqual(['premiere'])
  })

  it('takes as main a claim the headline gives itself', () => {
    const wrong = claim({ value: 'Nobody Here' })
    expect(facts([wrong, claim({})])?.isMainRead).toBe(true)
  })

  it('never takes the main claim for old, whatever the labels say', () => {
    const main = claim({ novelty: 'background', extras: { about: 'Fuu 2' } })
    const found = facts([main], {
      labelled: true,
      eventWork: 'Fuu',
      background: ['cast|Vera: Emi Oka'],
    })
    expect(found?.facts.claims[0].novelty).toBe('new')
    expect(found?.facts.conflicts).toEqual([])
  })

  it('shows a date the rules read otherwise', () => {
    const found = facts([premiere('2027-04-03')], {
      language: 'en',
      labelled: true,
      events: ['premiere'],
      eventWork: 'Foo',
      dated: ['premiere|2027-07-09|Foo'],
    })
    expect(found?.facts.conflicts.join()).toMatch(
      /April 3, 2027 and July 9, 2027/
    )
  })
})

describe('copiesSource', () => {
  it('takes a long title of another work as one word', () => {
    const page = [
      'He also wrote and then directed the old 1985 film Guinea Pig 2: Flower of Flesh and Blood.',
    ]
    const own = 'His films hold Guinea Pig 2: Flower of Flesh and Blood too.'
    expect(copiesSource([own], page, [])).toBe(false)
    expect(copiesSource(page, page, [])).toBe(true)
  })

  const eight = 'joins the cast of the show in a new role'
  it.each([
    [`She ${eight}.`, [`Oka ${eight} today`], [], true],
    ['She joins the cast of the show.', [`Oka ${eight}`], [], false],
    // Names and dates in a row are said one way only.
    [
      "It started as a short in Mono Press's Jump GIGA in December 2020.",
      ["The work was a one-shot in Mono Press's Jump GIGA in December 2020."],
      [],
      false,
    ],
    [
      'Oka told Mono Press that the show will never be drawn by hand.',
      ['Oka told Mono Press that the show will never be drawn by hand again.'],
      [],
      true,
    ],
    [
      'See A Very Long Title Of Eight Words Or More now.',
      ['Watch A Very Long Title Of Eight Words Or More.'],
      ['A Very Long Title Of Eight Words Or More'],
      false,
    ],
  ])('%s', (text, paragraphs, names, expected) => {
    expect(copiesSource([text], paragraphs, names)).toBe(expected)
  })
})
