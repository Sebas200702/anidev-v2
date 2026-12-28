/**
 * Reads the pages of a story with a model at most once per text: answers are
 * kept, partial ones too, and a failure is tried again only after a wait.
 *
 * @module domains/news/services/composer/reader
 */
import { createHash } from 'node:crypto'
import {
  type QuotedClaim,
  readMainClaim,
  readNewsSources,
} from '@ai/agents/news-reader'
import type { CatalogEntry, SourcePage } from '@ai/tools'
import { type PageReading, pageReading } from '@news/cache/page-reading'
import {
  factsOfReading,
  placed,
  quoted,
  type ReadFacts,
} from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'

const HOUR_MS = 3_600_000
/** After the first failure and the second; the third one is the last. */
const WAITS_MS = [HOUR_MS, 6 * HOUR_MS]
const MAX_FAILURES = WAITS_MS.length + 1

export interface PagesRead {
  found: (ReadFacts & { provider: string }) | null
  /** A model failed and will be asked again later. */
  isWaiting: boolean
}

const hashOf = (pages: readonly SourcePage[]) =>
  createHash('sha256').update(JSON.stringify(pages)).digest('hex')

const isWaitingFor = ({ until }: PageReading) => until > Date.now()

/** Asked before any page is opened: a story that waits costs nothing. */
export const mustWait = async (urls: string[]): Promise<boolean> => {
  const known = await pageReading.get(urls)
  return known !== null && isWaitingFor(known)
}

const failed = (known: PageReading): PageReading => ({
  ...known,
  failures: known.failures + 1,
  until: Date.now() + (WAITS_MS[known.failures] ?? 0),
})

/** Asks what is still missing, one question at a time. */
const ask = async (
  known: PageReading,
  pages: readonly SourcePage[],
  entry: CatalogEntry | null
): Promise<PageReading> => {
  const keep = (claims: QuotedClaim[]) =>
    claims.flatMap((claim) => placed(claim, pages) ?? [])
  if (known.claims === null) {
    const reading = await readNewsSources(pages, entry)
    if (!reading) return failed(known)
    const main = reading.main && placed(reading.main, pages)
    return {
      ...known,
      provider: reading.provider,
      claims: keep(reading.claims),
      hasMain: !!main,
    }
  }
  const again = await readMainClaim(pages)
  if (!again) return failed(known)
  return {
    ...known,
    provider: again.provider,
    again: again.claim && placed(again.claim, pages),
  }
}

const factsOf = (
  { claims, hasMain, again, provider }: PageReading,
  pages: readonly SourcePage[],
  labelled: StoryInput
) => {
  if (!claims) return null
  const all = claims.map((claim) => quoted(claim, pages))
  const read = (main: QuotedClaim | null, list: QuotedClaim[]) => {
    const found = factsOfReading({ main, claims: list }, pages, labelled)
    return found && { ...found, provider }
  }
  const first = read(hasMain ? all[0] : null, all)
  if (first?.isMainRead || !again) return first
  const main = quoted(again, pages)
  const second = read(main, [main, ...all])
  return second?.isMainRead ? second : first
}

export const readPages = async (
  urls: string[],
  pages: readonly SourcePage[],
  entry: CatalogEntry | null,
  labelled: StoryInput
): Promise<PagesRead> => {
  const hash = hashOf(pages)
  const stored = await pageReading.get(urls)
  let known: PageReading =
    stored?.hash === hash
      ? stored
      : {
          hash,
          provider: '',
          claims: null,
          hasMain: false,
          failures: 0,
          until: 0,
        }
  let found = factsOf(known, pages, labelled)
  const isComplete = () => !!found?.isMainRead || known.again !== undefined
  while (!isComplete() && known.failures < MAX_FAILURES) {
    if (isWaitingFor(known)) return { found, isWaiting: true }
    const { failures } = known
    known = await ask(known, pages, entry)
    await pageReading.set(urls, known)
    if (known.failures > failures) break
    found = factsOf(known, pages, labelled)
  }
  return { found, isWaiting: !isComplete() && isWaitingFor(known) }
}
