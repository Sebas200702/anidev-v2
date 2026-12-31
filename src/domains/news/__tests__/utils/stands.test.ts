import { describe, expect, it } from 'vitest'
import { standsOn } from '@news/utils/source-claims/stands'

const page = [
  'Paper Lantern anime reveals cast and April 2027 premiere',
  'The anime will premiere in April 2027 on Moon TV.',
  'Ann Lee is directing the series at Studio Moo, and Bo Kim is writing the scripts.',
  'Cast:',
  'Cy Dee as Mio',
  'Eve Fox as Rin',
  'The manga did not end in 2019. It went on hiatus in 2021 and returned in 2022.',
  'The author had planned surgery for May.',
  'The studio plans a second season for Fall 2027.',
  'The visual shows Mio in her school uniform.',
  'He added: I take full responsibility.',
  'Gus Hay performs the opening theme song, while Ivy Jo performs the ending theme song.',
]
const titles = ['Paper Lantern']

const TRUE_ONES = [
  'Paper Lantern premieres on Moon TV in April 2027.',
  'The anime will premiere in April 2027.',
  'Ann Lee directs the series at Studio Moo.',
  'Bo Kim writes the scripts.',
  'Studio Moo and director Ann Lee: Ann Lee is directing at Studio Moo.',
  'Cy Dee voices Mio.',
  'Eve Fox plays Rin.',
  'The manga did not end in 2019.',
  'The series returned in 2022.',
  'The studio plans a second season for Fall 2027.',
  'Gus Hay performs the opening theme song.',
  'Ivy Jo sings the ending theme song.',
]

const FALSE_ONES = [
  'Paper Lantern premieres later this year on Moon TV.',
  'Eve Fox is the new voice of Rin.',
  'I take full responsibility.',
  'The studio plans a second season for Fall 2025.',
  'The author underwent surgery in May.',
  'The visual is the first public look at Mio.',
  "Each member is credited in the visual's accompanying information.",
  'The manga went on a brief hiatus in 2021.',
  // exchanged roles
  'Bo Kim directs the series at Studio Moo.',
  'Ann Lee writes the scripts.',
  'Ann Lee is writing the scripts, and Bo Kim is directing the series.',
  'Cy Dee voices Rin.',
  'Eve Fox voices Mio.',
  'Gus Hay performs the ending theme song.',
  'Ivy Jo sings the opening theme song.',
  // changed year
  'The anime will premiere in April 2026.',
  'The manga returned in 2021.',
  'The manga did not end in 2022.',
  // dropped "not" and "planned"
  'The manga did end in 2019.',
  'The manga ended in 2019.',
  'The author had surgery in May.',
  'The studio releases a second season in Fall 2027.',
  'Paper Lantern premiered in April 2027 on Moon TV, the studio said.',
]

const stands = (text: string) => standsOn(text, page, titles)

describe('standsOn', () => {
  it.each(TRUE_ONES)('backs %s', (text) => {
    expect(stands(text)).toBe(true)
  })
  it.each(FALSE_ONES)('leaves %s unbacked', (text) => {
    expect(stands(text)).toBe(false)
  })
})

/** Swaps built by code over the true sentences. */
const swapsOf = (text: string): string[] => {
  const pairs: [string, string][] = [
    ['Ann Lee', 'Bo Kim'],
    ['Cy Dee', 'Eve Fox'],
    ['Gus Hay', 'Ivy Jo'],
  ]
  const exchanged = pairs.flatMap(([a, b]) => {
    if (text.includes(a) === text.includes(b)) return []
    return [text.includes(a) ? text.replace(a, b) : text.replace(b, a)]
  })
  return [
    ...exchanged,
    ...(/20\d\d/.test(text)
      ? [text.replace(/20\d\d/, (y) => String(Number(y) - 1))]
      : []),
    ...(/ not /.test(text) ? [text.replace(' not ', ' ')] : []),
    ...(/ plans /.test(text) ? [text.replace(' plans ', ' releases ')] : []),
  ]
}

describe('standsOn against built swaps', () => {
  const swaps = TRUE_ONES.flatMap(swapsOf)

  it('catches every one', () => {
    expect(swaps.length).toBeGreaterThan(12)
    expect(swaps.filter(stands)).toEqual([])
  })
})

describe('the words that say which way', () => {
  it.each([
    [
      'Studio Bones took over production from Kyoto Animation.',
      'Kyoto Animation took over production from Studio Bones.',
    ],
    [
      'The anime will premiere before the manga ends.',
      'The anime will premiere after the manga ends.',
    ],
    [
      'The run was moved from June to March.',
      'The run was moved from March to June.',
    ],
  ])('does not find "%s" in its reverse', (said, page) => {
    expect(standsOn(said, [page])).toBe(false)
    expect(standsOn(page, [page])).toBe(true)
  })
})
