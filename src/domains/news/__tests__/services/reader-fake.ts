/** The second reader: finds each sentence, but for those said to be wrong. */
import type { NewsCheckerInput } from '@ai/agents/news-checker'
import { wordsOf } from '@news/utils/source-claims/words'

/** One reader supports everything; the `at`th to be asked rejects `text`. */
export const rejecting = (text: string, at: number) => {
  let calls = 0
  return async (input: NewsCheckerInput) => {
    calls += 1
    const number = input.sentences.indexOf(text) + 1
    return answers(...(calls === at ? [number] : []))(input)
  }
}

/**
 * The second reader: every sentence is found where its words are, but the
 * numbers in `wrong`.
 */
export const answers =
  (...wrong: number[]) =>
  async ({ sources, catalog, sentences, asked }: NewsCheckerInput) => {
    let source = ''
    const places = sources.flatMap((line) => {
      const [, id, text] = /^([SP]\d+) (.*)/.exec(line) ?? []
      if (id?.startsWith('S')) source = id
      return id?.startsWith('P') ? [{ id: `${source}${id}`, text }] : []
    })
    places.push(...catalog.map((text, at) => ({ id: `C${at + 1}`, text })))
    const shared = (sentence: string, text: string) =>
      wordsOf(sentence).filter((word) => wordsOf(text).includes(word)).length
    return {
      ok: true as const,
      provider: 'gemini',
      model: 'gemini-3.5-flash-lite',
      output: {
        answers: asked.map((number) => {
          const sentence = sentences[number - 1]
          const [best] = [...places].sort(
            (a, b) => shared(sentence, b.text) - shared(sentence, a.text)
          )
          // A sentence may join two paragraphs: the one of its date too.
          const days = sentence.match(/[A-Z][a-z]+ \d+, \d{4}/g) ?? []
          const named = places.filter(
            (place) =>
              place === best || days.some((day) => place.text.includes(day))
          )
          const isWrong = wrong.includes(number)
          return {
            number,
            places: isWrong ? [] : named.map(({ id }) => id),
            missing: '',
            verdict: isWrong ? 'not supported' : 'supported',
          }
        }),
      },
    }
  }

/** Every reader finds all but these sentences, whenever it is asked. */
export const denying =
  (...wrong: (string | RegExp)[]) =>
  (input: NewsCheckerInput) =>
    answers(
      ...input.sentences.flatMap((sentence, at) =>
        wrong.some((one) =>
          typeof one === 'string' ? one === sentence : one.test(sentence)
        )
          ? [at + 1]
          : []
      )
    )(input)
