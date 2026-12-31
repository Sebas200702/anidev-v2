/** The hard-data rules of body sentences, headings and the headline. */
import { describe, expect, it } from 'vitest'
import { unsupported } from '@news/utils/source-claims'
import {
  unsupportedHeading,
  unsupportedProse,
} from '@news/utils/source-claims/eventful'
import type { Claim } from '@news/utils/story-input'
import { story } from './supported-story'

describe('unsupportedProse', () => {
  it.each([
    'The story follows a young girl in a quiet town.',
    'It is adapted from the manga Bar Tales.',
    'Emi Oka joins the cast as Vera.',
    'Vera returns to Moon Village.',
    'Jiro Abe plays Otto.',
    'Fans of the new season can see the trailer.',
  ])('lets "%s" through', (text) => {
    expect(unsupportedProse([text], story)).toEqual([])
  })

  it.each([
    'Foo returns this year.',
    'This is the final season.',
    'A sequel is in the works.',
    'Foo was cancelled.',
    'The premiere was delayed.',
    'Emi Oka died.',
    'Emi Oka won an award.',
    'Emi Oka was arrested for fraud.',
    'He returns to the screen.',
    'Jiro Abe joins the cast.',
    'Jiro Abe was announced as the new voice.',
    'Takeshi directs the series.',
    '"Mia" is the heroine.',
  ])('holds "%s"', (text) => {
    expect(unsupportedProse([text], story)).toEqual([text])
  })

  it('reads no event in the title of the work', () => {
    const titled = { ...story, work: 'Death Note', subject: 'Death Note' }
    const text = 'Death Note is a supernatural thriller.'
    expect(unsupportedProse([text], titled)).toEqual([])
  })

  it('lets a claim back its own word only when it is new', () => {
    const delayed = { ...story, events: ['delay' as const] }
    const text = 'Foo has been delayed.'
    expect(unsupportedProse([text], delayed)).toEqual([])
  })

  it('does not take an ending song as the end of the work', () => {
    const song = { song: 'Night', artist: 'Bar', slot: 'ending' }
    const claims = [
      { kind: 'song', song, novelty: 'new', outlets: [] as string[] } as Claim,
    ]
    const told = { ...story, events: ['music' as const], claims }
    expect(unsupportedProse(['The ending theme is new.'], told)).toEqual([])
    expect(unsupportedProse(['Foo is ending.'], told)).toHaveLength(1)
  })
})

describe('unsupportedHeading', () => {
  it('holds a name no line gives, in title case too', () => {
    const headings = ['Cast and Staff', 'Mia Sato Takes Over', 'About Vera']
    expect(unsupportedHeading(headings, story)).toEqual([headings[1]])
  })
})

describe('the headline', () => {
  const held = (text: string) =>
    unsupported([text], story).length + unsupportedProse([text], story).length

  it.each([
    'Mia Sato Joins the Cast of Foo',
    'Jiro Abe Joins the Cast of Foo',
    'Emi Oka Joins the Final Season of Foo',
  ])('holds "%s"', (text) => {
    expect(held(text)).toBeGreaterThan(0)
  })

  it('takes the words of the input lines', () => {
    expect(held('Emi Oka Joins the Cast of Foo as Vera')).toBe(0)
    expect(unsupported(['Emi Oka as Vera in Moon Village'], story)).toEqual([])
  })
})

describe('a draft written from pages', () => {
  const pages = [
    'The first season of Foo ended in 2024, Mia Sato recalled.',
    "Vera's master dies in the opening arc.",
  ]
  const prose = (text: string) => unsupportedProse([text], story, pages)

  it('takes the words of a paragraph on the work', () => {
    const text = 'The first season of Foo ended in 2024.'
    expect(prose(text)).toEqual([])
    expect(unsupportedProse([text], story)).toEqual([text])
  })

  it.each([
    // Of people a paragraph backs nothing.
    'Mia Sato talked about the show.',
    'Mia Sato joins the cast.',
    'Mia Sato was announced for a new role.',
    'Emi Oka dies.',
  ])('still holds "%s"', (text) => {
    expect(prose(text)).toEqual([text])
  })

  it('backs no event of a headline with a paragraph', () => {
    const title = 'Foo Ended'
    expect(unsupportedProse([title], story, pages, true)).toEqual([title])
  })
})
