/**
 * What a claim of each kind needs to read near it.
 *
 * @module domains/news/utils/source-claims/kinds
 */
import type { ClaimKind } from '@ai/agents'

const DATES: ClaimKind[] = [
  'premiere',
  'streaming_start',
  'release',
  'event',
  'announced_on',
]
export const isDate = (kind: ClaimKind) => DATES.includes(kind)

/** What the paragraph has to talk about for a claim of this kind. */
export const TELLS: Partial<Record<ClaimKind, RegExp>> = {
  'new-season': /season|sequel|cour|part|return|installment|temporada/i,
  'new-anime': /anime|series|adapt/i,
  'new-episode': /episode|special|\bova\b|episodio/i,
  film: /film|movie|theat|pel[ií]cula/i,
  'new-manga': /manga|novel|series|serializ|launch|spin/i,
  ending: /\bend|final|conclu|last chapter|finish/i,
  delay: /delay|postpon|push|later|reschedul/i,
  trailer: /trailer|teaser|video|\bpv\b|promo/i,
  license: /licen[sc]/i,
  death: /\bdied|passed away|death|passing|falleci/i,
  title: /title|season|sequel|anime|film|manga|novel|named|call/i,
  premiere: /premier|debut|\bair|broadcast|start|begin|launch|open|estren/i,
  streaming_start: /stream|netflix|crunchyroll|hidive|prime|disney/i,
  release: /releas|volume|ship|sale|blu-?ray|disc|publish|open|launch/i,
  opening_song: /opening|\bOP\b/i,
  ending_song: /ending|closing|\bED\b/i,
  insert_song: /insert/i,
  theme_song: /theme|song|music/i,
}
