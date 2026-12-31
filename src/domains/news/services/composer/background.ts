/**
 * The facts of an article against our entry of it, by code. What the catalog
 * denies is wrong, what it confirms is background a sentence may rest on, and
 * the rest changes nothing.
 *
 * @module domains/news/services/composer/background
 */
import type { FactSubject } from '@news/tools/check-facts/types'
import { factsIn } from '@news/utils/background-facts'
import { logger } from '@utils/logger-util'

/** As many as one call of the tool takes. */
const MAX_FACTS = 12

export interface Background {
  /** A sentence the catalog denies, with what it holds instead. */
  denied: Map<string, string>
  confirmed: { text: string }[]
}

export const checkBackground = async (
  sentences: readonly string[],
  subject: FactSubject | undefined
): Promise<Background> => {
  const found: Background = { denied: new Map(), confirmed: [] }
  const asked = sentences
    .flatMap((sentence) =>
      factsIn(sentence).map((fact) => ({ sentence, fact }))
    )
    .slice(0, MAX_FACTS)
  if (!subject || !asked.length) return found
  try {
    // Loaded on use: whoever only composes needs no catalog of the site.
    const { checkFacts } = await import('@news/tools/check-facts')
    const verdicts = await checkFacts(
      subject,
      asked.map(({ fact }) => fact)
    )
    for (const [
      at,
      { verdict, catalog, relation, value },
    ] of verdicts.entries()) {
      if (verdict === 'contradicted') {
        found.denied.set(asked[at].sentence, `${relation}: ${catalog}`)
      }
      if (verdict === 'confirmed') {
        found.confirmed.push({
          text: `Our catalog (background): ${relation} ${value}`,
        })
      }
    }
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Facts not checked')
  }
  return found
}
