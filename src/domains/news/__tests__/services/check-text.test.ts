/** "Check changes": the two readers on the changed text, which stays. */
import '@news/__tests__/services/gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { answers, reading, reset } from '@news/__tests__/services/gate-fakes'
import { story } from '@news/__tests__/services/composer-support'
import { checkText } from '@news/services/composer/check-text'

const changed = 'Its director is Keiichiro Saito.'
const article = {
  title: 'Frieren premieres',
  standfirst: '',
  body: [{ type: 'paragraph' as const, text: `It premieres soon. ${changed}` }],
  modelName: 'groq/openai/gpt-oss-120b',
  doubts: [
    { code: 'unsupported' as const, kind: 'unchecked', quote: changed },
    {
      code: 'unsupported' as const,
      kind: 'unread',
      quote: 'It premieres soon.',
    },
  ],
}
const check = (more: object = {}) =>
  checkText(
    { ...story(), type: 'announcement', shown: 'f', links: [] } as never,
    { ...article, ...more }
  )

beforeEach(reset)

describe('checkText', () => {
  it('asks two readers about the changed sentence only', async () => {
    const result = await check()
    expect(reading).toHaveBeenCalledTimes(2)
    for (const [input] of reading.mock.calls) {
      expect(input.asked).toHaveLength(1)
    }
    if (result.status !== 'checked') throw new Error(result.status)
    expect(result.doubts).toEqual([article.doubts[1]])
  })

  it('keeps what a reader rejects', async () => {
    reading.mockImplementation(answers(3))
    const result = await check()
    if (result.status !== 'checked') throw new Error(result.status)
    expect(result.doubts).toContainEqual(
      expect.objectContaining({ code: 'reading', quote: changed })
    )
  })

  it('says so when nobody answers', async () => {
    reading.mockResolvedValue({ ok: false, error: { reason: 'exhausted' } })
    expect(await check()).toEqual({
      status: 'no-answer',
      isOutOfQuota: true,
    })
  })

  it('asks nobody without changed text', async () => {
    expect(await check({ doubts: [] })).toEqual({ status: 'nothing' })
    expect(reading).not.toHaveBeenCalled()
  })

  it('reads the whole of a draft nobody has read', async () => {
    await check({ doubts: [{ code: 'no-reading' }] })
    expect(reading.mock.calls[0][0].asked).toHaveLength(3)
  })
})
