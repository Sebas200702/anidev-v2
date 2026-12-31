/** A sentence about somebody says what is known of that person, or falls. */
import { describe, expect, it } from 'vitest'
import {
  unsupportedHeading,
  unsupportedProse,
} from '@news/utils/source-claims/eventful'
import { holdingIn } from '@news/utils/source-claims/grave'
import { page, story } from './full-article'

const pages = [
  ...page.paragraphs,
  'Ken Abe was accused of fraud. Keiichiro Saito praised the crew.',
]
const falls = (...texts: string[]) => unsupportedProse(texts, story, pages)
const holds = (...texts: string[]) => holdingIn(texts, story, pages)

describe('what holds the draft whole', () => {
  it.each([
    'Keiichiro Saito was detained by police.',
    'Keiichiro Saito was taken into custody for assault.',
    'Keiichiro Saito lost his life last week.',
    'Keiichiro Saito committed suicide.',
    'Keiichiro Saito was killed in a crash.',
    'Keiichiro Saito plagiarized the storyboard.',
    'Keiichiro Saito is no longer its director.',
    'Keiichiro Saito will not direct it.',
    'Keiichiro Saito won’t direct it.',
    'Keiichiro Saito is the former director.',
    'Keiichiro Saito is the husband of Ken Abe.',
    'Keiichiro Saito was accused of fraud.',
    'Keiichiro Saito resigned.',
    'Keiichiro Saito stepped down.',
    'The director will not be back.',
  ])('is a sentence such as "%s"', (text) => {
    expect(holds(text)).toEqual([text])
    expect(falls(text)).toEqual([text])
  })

  it('is no word of the plot, nor a "no" of a title', () => {
    expect(holds('Sanae does not touch the oldest lantern.')).toEqual([])
    expect(holds('The website has not told more of the season.')).toEqual([])
    expect(holds('Keiichiro Saito directs Sousou no Kaze.')).toEqual([])
  })
})

describe('words no list holds', () => {
  it.each([
    'Keiichiro Saito skipped every meeting and mocked the crew.',
    'Keiichiro Saito owes the studio a fortune.',
    'Keiichiro Saito quarrelled with Emi Oka during recording.',
    'Keiichiro Saito drinks at work.',
    'Keiichiro Saito forged the scripts.',
    'Keiichiro Saito vanished in October.',
    'Keiichiro Saito directs, though critics hate him.',
    'Saito was dropped by the studio.',
    'According to Emi Oka, the set was unsafe.',
    'The actor behind Tetsu insulted fans.',
    'The studio let its director go.',
    'Keiichiro Saito praised the crew.',
    'Kenta Ueda praised the series.',
    '斎藤圭一郎 quit the show.',
  ])('do not pass: "%s"', (text) => {
    expect(falls(text)).toEqual([text])
  })

  it.each([
    'Tomohiro Suzuki directs the anime.',
    'Jiro Abe voices Sanae and Emi Oka voices Tetsu.',
    'Keiichiro Saito provides the music.',
    'Keiichiro Saito joins the cast.',
    'Keiichiro Saito was to direct the series.',
    'Keiichiro Saito has a new anime series.',
    'Keiichiro Saito has confirmed a second series.',
  ])('nor do ordinary ones in a false claim: "%s"', (text) => {
    expect(falls(text)).toEqual([text])
  })

  it.each([
    'He was dropped last week.',
    'The series airs in spring. The 45-year-old upset the crew.',
    'The legend walked away.',
    'Last week the studio let him go.',
    'He also joins the staff.',
  ])('nor after the name: "%s"', (text) => {
    const said = text.split(/(?<=\.) /)
    expect(falls('Keiichiro Saito directs the anime.', ...said)).toEqual([
      said.at(-1),
    ])
  })

  it('nor in a heading', () => {
    const headings = ['Saito Under Fire', 'Emi Oka Quits', 'Cast and Staff']
    expect(unsupportedHeading(headings, story, pages)).toEqual(
      headings.slice(0, 2)
    )
  })
})

describe('what stays', () => {
  it.each([
    'Emi Oka stars as Sanae.',
    'The cast includes Emi Oka as Sanae and Jiro Abe as Tetsu.',
    'Emi Oka and Jiro Abe join the cast.',
    'Emi Oka, who voices Sanae, joins alongside Jiro Abe.',
    'Keiichiro Saito serves as director, while Tomohiro Suzuki writes the scripts.',
    'Directed by Keiichiro Saito, the series premieres on April 3, 2027.',
    'The website also revealed that Emi Oka voices Sanae.',
    '"Night Bus" by The Bar is the opening song.',
    'Studio Madhouse produces the anime.',
    'Fans of quiet fantasy will find a slow, gentle tale.',
    'The clockmaker Tetsu has his own reasons for traveling.',
  ])('"%s"', (text) => {
    expect(falls(text)).toEqual([])
    expect(holds(text)).toEqual([])
  })
})
