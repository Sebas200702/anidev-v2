/** A sentence that only says an earlier one again goes. */
import { describe, expect, it } from 'vitest'
import { withoutRepeatedSentences } from '@news/utils/headline-repeats'
import type { NewsBlock, NewsDraft } from '@news/types'

const FIRST =
  'Saka Mikami ends the manga The Fragrant Flower Blooms With Dignity, which Kodansha publishes in English.'

const draft = (
  body: NewsBlock[],
  checkFlags: NewsDraft['checkFlags'] = []
): NewsDraft => ({
  title: 'T',
  standfirst: '',
  body,
  composedBy: 'model',
  modelName: 'a/b',
  checkFlags,
})
const p = (text: string): NewsBlock => ({ type: 'paragraph', text })
const textsOf = (...texts: string[]) =>
  withoutRepeatedSentences(draft(texts.map(p))).body.map(
    (block) => 'text' in block && block.text
  )

describe('a repeated sentence of the body', () => {
  it('goes when an earlier sentence holds all it says', () => {
    const second = 'The author thanked readers. '
    const again = 'Kodansha publishes the series in English.'

    expect(textsOf(FIRST, `${second}${again}`)).toEqual([FIRST, second.trim()])
  })

  it.each([
    'Kodansha publishes the series in French.',
    'Kodansha publishes 20 volumes in English.',
    'Kodansha does not publish the series in English.',
    '“Kodansha publishes the series in English.”',
    'It is the manga.',
  ])('stays with anything of its own: %s', (second) => {
    expect(textsOf(FIRST, second)).toEqual([FIRST, second])
  })

  it('stays when only several sentences together hold it', () => {
    const last = 'Mikami publishes in English.'

    expect(textsOf('Mikami writes.', FIRST.slice(24), last)).toHaveLength(3)
  })

  it('stays when the earlier one denies it', () => {
    const texts = [
      'The film will not open in May.',
      'The film will open in May.',
    ]

    expect(textsOf(...texts)).toEqual(texts)
  })

  it.each([
    ['The anime has ended.', 'The manga has ended.'],
    ['The anime ends in March.', 'The manga ends in March.'],
    ['Aki Hara directed Ren Ito.', 'Ren Ito directed Aki Hara.'],
    ['Volume 12 ships on May 3.', 'Volume 3 ships on May 12.'],
    [
      'The second season premieres in April 2027 and the manga ends in May 2028.',
      'The second season premieres in 2028.',
    ],
    [
      'The film may be delayed, and the studio says it is planned for 2027.',
      'The film is delayed.',
    ],
    ['The studio denied the film is delayed.', 'The film is delayed.'],
    ['Reportedly the film is delayed.', 'The film is delayed.'],
    ['Yen Press said it is publishing the novel.', 'The novel is publishing.'],
    ['Aki directs Foo and Ben writes Bar.', 'Aki writes Bar.'],
  ])('keeps a sentence of another meaning: %s %s', (first, second) => {
    expect(textsOf(first, second)).toEqual([first, second])
  })

  it('is not denied by the particle of a Japanese title', () => {
    const first = 'Sousou no Frieren premieres on January 15.'

    expect(textsOf(first, 'The series premieres on January 15.')).toEqual([
      first,
    ])
  })

  it('takes its empty paragraph and heading with it', () => {
    const result = withoutRepeatedSentences(
      draft(
        [
          p(FIRST),
          { type: 'heading', text: 'English' },
          p('Kodansha publishes it in English.'),
          p('The author thanked readers.'),
        ],
        [
          { kind: 'name', text: 'readers', block: 3 },
          { kind: 'name', text: 'Kodansha', block: 2 },
          {
            kind: 'copied',
            text: 'Kodansha publishes it in English.',
            block: null,
          },
        ]
      )
    )

    expect(result.body).toEqual([p(FIRST), p('The author thanked readers.')])
    expect(result.checkFlags).toEqual([
      { kind: 'name', text: 'readers', block: 1 },
    ])
  })
})
