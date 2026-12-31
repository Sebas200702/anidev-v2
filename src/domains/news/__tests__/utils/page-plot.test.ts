/** Characters only the page names, against real people on the same page. */
import { describe, expect, it } from 'vitest'
import { animeEntry, material } from '@news/__tests__/utils/story-material'
import { buildStoryInput } from '@news/utils/story-input'
import { sensitiveIn } from '@news/utils/support/sensitive'

const built = buildStoryInput(material({ entries: [animeEntry()] }))
const work = 'Lantern Saint'
const story = {
  ...built,
  work,
  subject: work,
  input: {
    ...built.input,
    facts: [
      {
        id: 'F1',
        text: 'Plot: Mira, an aspiring knight, finds the memories and powers of her past life as a Saint.',
      },
    ],
  },
} as never
const PAGE = [
  'Lantern Saint Anime Gets Second Season',
  'Haru Senda directed the first season. Toma Ikeda played a soldier in the first season.',
  'The story follows Mira, an aspiring knight born to a family of knights. She meets a dragon and suffers a deadly injury. The wound returns the memories of a powerful Saint who once defeated the Demon King. Gardo guards her from afar. Gardo later falls in a battle and dies.',
]
const isHeld = (text: string, page = PAGE, isTitle = false) =>
  sensitiveIn([text], story, page, isTitle) !== null

describe('a character only the page names', () => {
  it.each([
    'This near-death experience causes her memories and powers from her past life as a powerful Saint who once defeated the Demon King to resurface, and she sees her life flash before her eyes.',
    'The story follows Mira, a knight who suffers a deadly injury and recalls a Saint who killed the Demon King.',
    'Gardo guards the knight and dies in a battle.',
  ])('is nobody real: %s', (text) => {
    expect(isHeld(text)).toBe(false)
  })

  it('needs the page to tell of it', () => {
    expect(isHeld('Gardo guards the knight and dies in a battle.', [])).toBe(
      true
    )
  })

  it('is told by a page that quotes the synopsis under a line of its own', () => {
    const page = [
      PAGE[0],
      'The publisher describes the story:',
      'Mira serves a knight. Gardo guards her from afar.',
    ]
    expect(isHeld('Gardo guards the knight and dies.', page)).toBe(false)
  })
})

describe('somebody real on the same page', () => {
  it.each([
    'Haru Senda suffered a deadly injury.',
    'Toma Ikeda, who played a knight with memories of a past life, died.',
    'The director Gardo suffered a deadly injury.',
    'Gardo died on December 3, 2026.',
    'Haru Senda, the Demon King of the industry, was arrested.',
    'He died after a deadly injury.',
    'Rei Okada, a knight of her past life, was killed.',
  ])('still holds: %s', (text) => {
    expect(isHeld(text)).toBe(true)
  })

  const after = (line: string) => [...PAGE.slice(0, 2), `${PAGE[2]} ${line}`]
  it.each([
    ['Hiro Hanno died before the finale.', 'Hiro Hanno died.'],
    [
      'The series is drawn by Hiro Hanno. Hiro Hanno likes knights.',
      'Hiro Hanno died.',
    ],
    ['On May 3 Hiro Hanno left.', 'Hiro Hanno was hospitalized.'],
  ])('after the plot, in its own paragraph: %s', (line, text) => {
    expect(isHeld(text, after(line))).toBe(true)
  })

  it('shares the name of a character', () => {
    const page = [...PAGE, 'Gardo sings the opening theme.']
    expect(isHeld('Gardo died in a hospital.', page)).toBe(true)
  })

  it('stands in the opening of the plot, not as its hero', () => {
    const page = [
      'A',
      'The story follows Mira whom Hiro Hanno drew until he died.',
    ]
    expect(isHeld('Hiro Hanno died.', page)).toBe(true)
    const other = [
      'A',
      'The story follows a knight whom Hiro Hanno drew until he died.',
    ]
    expect(isHeld('Hiro Hanno died.', other)).toBe(true)
    const hero = ['A', 'The story follows young Gardo, who dies in a battle.']
    expect(isHeld('Gardo dies in a battle.', hero)).toBe(false)
  })

  it('is credited where the plot opens', () => {
    const page = ['A', 'The story follows a knight, told by Hiro Hanno.']
    expect(isHeld('Hiro Hanno died.', page)).toBe(true)
  })
})
