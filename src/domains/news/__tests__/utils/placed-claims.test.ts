import { describe, expect, it } from 'vitest'
import { placed, quoted } from '@news/utils/source-claims'
import { claim, page } from '@news/__tests__/services/gate-fakes'

const text = 'Hello. “Yūki Ono” joins the cast — as Fumiya Itō!'
const pages = [{ ...page, paragraphs: [text] }]
const at = (quote: string) => placed({ ...claim, paragraph: 1, quote }, pages)

describe('a claim kept without its quote', () => {
  it('finds the words again, whatever their accents and punctuation', () => {
    const kept = at('Yuki Ono joins the cast, as Fumiya Ito')
    expect(JSON.stringify(kept)).not.toContain('joins')
    expect(kept && quoted(kept, pages).quote).toBe(
      'Yūki Ono” joins the cast — as Fumiya Itō'
    )
  })

  it.each(['Emi Oka joins the cast', 'Ono join', ''])(
    'drops "%s", which the page does not say',
    (quote) => expect(at(quote)).toBeNull()
  )
})
