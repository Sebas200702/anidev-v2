/**
 * A page that announces an episode tells of others too. Pure.
 *
 * @module domains/news/utils/source-claims/episode
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { holds } from './words'

const HEAD = /: | [-–—] /

/**
 * `Yoimonogatari: Mayoi Snail` is also told as Yoimonogatari, unless that is
 * the name of its series.
 */
export const shortTitle = (title: string, series: string): string => {
  const [head] = title.split(HEAD)
  return holds(series, head) ? title : head
}

/**
 * With an episode as the news, a claim is its own only from the paragraph that
 * announces it, or from one that names it.
 */
export const ofEpisode = (
  claim: QuotedClaim,
  lead: QuotedClaim,
  pages: readonly SourcePage[]
): boolean => {
  if (lead.kind !== 'new-episode') return true
  const { source, paragraph } = claim
  if (source === lead.source && paragraph === lead.paragraph) return true
  const page = pages.find(({ number }) => number === source)
  const text = page?.paragraphs[paragraph - 1] ?? ''
  return holds(text, shortTitle(lead.value, lead.extras.about ?? ''))
}
