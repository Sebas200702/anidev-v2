/** Claims that belong to another person or work, at the gate. */
import '@news/__tests__/services/gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  claim,
  director,
  env,
  page,
  reading,
  reset,
} from '@news/__tests__/services/gate-fakes'
import { rejecting } from '@news/__tests__/services/reader-fake'
import { calm, compose, told, who } from './gate-compose'

beforeEach(() => {
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

describe('a claim of another', () => {
  it('gives nobody the job of a colleague', async () => {
    const wrong = 'Tomohiro Suzuki is its director.'
    reading.mockImplementation(rejecting(wrong, 2))
    const { codes } = await compose({
      paragraphs: [
        page.paragraphs[0],
        'Sousou no Frieren will premiere on January 15, 2027. Its director is Keiichiro Saito and its script writer is Tomohiro Suzuki.',
      ],
      claims: [
        claim,
        director,
        {
          ...director,
          value: 'Tomohiro Suzuki',
          quote: 'its script writer is Tomohiro Suzuki',
        },
      ],
      body: `${who} ${told}. ${calm} ${wrong}`,
    })
    expect(codes).toContain('reading')
  })

  it('confirms nothing on the page of another work', async () => {
    const work = 'Bocchi the Rock'
    const { isPublished, codes } = await compose({
      paragraphs: [
        `${work} Anime Premieres on January 15`,
        `${work} will premiere on January 15, 2027. Its director is Keiichiro Saito.`,
      ],
      claims: [{ ...claim, extras: { about: work } }, director],
      headline: `${work} premieres on January 15, 2027`,
      standfirst: '',
      body: `${work} premieres on January 15, 2027. ${who}`,
    })
    expect(isPublished).toBe(false)
    expect(codes).toContain('unconfirmed')
  })
})
