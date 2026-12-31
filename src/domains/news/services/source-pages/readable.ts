/**
 * Which pages of a story may be read.
 *
 * @module domains/news/services/source-pages/readable
 */
import type { StorySignal } from '@news/utils/story-input'
import { outletOf } from './outlets'

/** Two outlets are enough to read one story within its budget. */
const MAX_PAGES = 2

/** The scraper's switch: it leaves every outlet on its feed. */
export const isOn = () =>
  // eslint-disable-next-line node/no-process-env -- shared with the scraper, optional
  process.env.NEWS_PAGES?.toLowerCase() !== 'off'

/** One page per outlet, and the first ones only. */
export const readable = (signals: StorySignal[]) => {
  const seen = new Set<string>()
  return signals
    .flatMap((signal) => {
      const outlet = signal.url ? outletOf(signal.url) : null
      if (!signal.url || !outlet || seen.has(outlet.host)) return []
      seen.add(outlet.host)
      return [{ signal, url: signal.url, outlet }]
    })
    .slice(0, MAX_PAGES)
}
