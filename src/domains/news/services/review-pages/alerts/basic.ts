/**
 * A basic draft has no text, image or entry for one reason: told once.
 *
 * @module domains/news/services/review-pages/alerts/basic
 */
import type { DoubtCode } from '@news/utils/news-doubts'
import type { Alert } from './types'

const FOLLOWS = new Set<DoubtCode>(['type', 'no-artwork', 'no-entry'])

export const foldBasic = (
  alerts: { codes: Set<DoubtCode>; alert: Alert }[]
): Alert[] => {
  const basic = alerts.find(({ codes }) => codes.has('template'))
  return alerts.flatMap((one) => {
    const isFolded =
      basic &&
      one !== basic &&
      !one.alert.isBlocking &&
      [...one.codes].every((code) => FOLLOWS.has(code))
    if (!isFolded) return [one.alert]
    basic.alert.lines.push(...one.alert.lines)
    return []
  })
}
