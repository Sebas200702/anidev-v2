/**
 * What a publish has to be told before it goes out: the blocking alerts of the
 * stored version and the sources that moved on, with a digest of both.
 *
 * @module domains/news/services/review/alerts
 */
import { createHash } from 'node:crypto'
import {
  newsReviewRepository,
  type ReviewArticle,
} from '@news/repositories/news-review'
import { loadCandidates, storedAlerts } from '@news/services/review-alerts'
import { selectedLink } from '@news/utils/news-links'
import { checkSources } from './source-check'

const SOURCE = {
  changed: 'A source page changed since it was read',
  gone: 'A source page is gone',
}

export const openAlerts = async (article: ReviewArticle) => {
  const [links, signals] = await Promise.all([
    newsReviewRepository.readLinks(article.storyId),
    newsReviewRepository.readSignals(article.storyId),
  ])
  const candidates = await loadCandidates(links)
  const { alerts } = storedAlerts({
    article,
    signals,
    isChosen: !!selectedLink(links),
    hasEntries: candidates.length > 0,
  })
  const shown = [...alerts.whole, ...[...alerts.byField.values()].flat()]
  const blocking = shown
    .filter((alert) => alert.isBlocking)
    .map(({ sentence, lines }) => {
      const what = lines.map(({ label, words }) =>
        words.length ? `${label}: ${words.join(', ')}` : label
      )
      const all = what.join('. ')
      return sentence ? `${all} (“${sentence}”)` : all
    })
  const sources = await checkSources(article.id, article.updatedAt, signals)
  const lines = [
    ...blocking,
    ...sources.changed.map(({ url, state }) => `${SOURCE[state]}: ${url}`),
  ]
  const digest = createHash('sha256')
    .update(JSON.stringify([article.updatedAt, lines]))
    .digest('hex')
  return { lines, digest, sources }
}
