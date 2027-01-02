/**
 * The queue on the TV: goes on by itself when no sender answers.
 *
 * @module domains/player/cast/tv-solo/util
 * @remarks
 * With a sender connected, it always goes first. A locked phone stays
 * connected without running the page, so the TV waits for its load only so
 * long. What the sender loads later takes over.
 */
import type { TvQueue } from '@player/cast/protocol'
import type { ReceiverMedia } from '@player/cast/types'
import { describeNext, placeAfter } from './next'
import { createPatience } from './patience'
import type { SoloDeps, TvAsk } from './types'

export const createSolo = (deps: SoloDeps) => {
  let queue: TvQueue | undefined
  /** Item on the TV. */
  let uid: string | undefined
  let chain = 0
  /** The TV opened what plays, and no sender took over since. */
  let isOwn = false
  /** Other sources of what plays, when the TV opened it. */
  let spare: ReceiverMedia[] = []
  /** Items in a row that opened but never played. */
  let duds = 0
  let opening: AbortController | undefined
  const patience = createPatience(deps.isAlone)

  const place = () => queue?.items.findIndex((item) => item.uid === uid) ?? -1
  const after = (index: number) => placeAfter(queue, index)
  const cancel = () => {
    patience.stop()
    opening?.abort()
    opening = undefined
  }

  const next = () => {
    const index = after(place())
    const item = index === undefined ? undefined : queue?.items[index]
    if (!queue || !item) return undefined
    return describeNext(item, queue.items[place()], chain, queue.stillAfter)
  }

  /** Opens the item at `index`, or the first one after it that can be. */
  const go = async (index: number, count: number, startAt = 0) => {
    cancel()
    const mine = new AbortController()
    opening = mine
    const from = queue
    let at: number | undefined = index
    for (let tried = 0; from && tried < from.items.length; tried += 1) {
      const item = at === undefined ? undefined : from.items[at]
      if (!item) break
      const sources = await deps.open(item, from, mine.signal).catch(() => [])
      if (mine.signal.aborted) return
      const [media, ...rest] = sources
      if (media) {
        opening = undefined
        uid = item.uid
        chain = count
        isOwn = true
        spare = rest
        deps.play({ ...media, startAt: tried === 0 ? startAt : 0 }, item)
        deps.tellMoved(item.uid)
        return
      }
      at = after(at as number)
    }
    opening = undefined
    deps.onStuck()
  }

  const advance = (isViewer: boolean) => {
    const index = after(place())
    if (index === undefined) return
    patience.turn(() => void go(index, isViewer ? 1 : chain + 1))
  }
  const again = () => {
    const index = place()
    if (index >= 0) void go(index, chain, deps.position())
    return index >= 0
  }

  /** A dud is not the end of the queue, unless all of it is. */
  const skipDud = () => {
    const index = after(place())
    const isDud = isOwn && deps.position() < 1
    duds += 1
    if (!isDud || index === undefined || duds >= (queue?.items.length ?? 0))
      return false
    void go(index, chain)
    return true
  }

  return {
    next,
    /** Something is on its way: the TV is not idle. */
    isBusy: () => opening !== undefined || patience.isWaiting(),
    setQueue(given: TvQueue) {
      queue = given
      if (given.uid !== uid) return
      chain = given.chain
      isOwn = false
    },
    /** A sender loaded something: it leads. */
    taken() {
      cancel()
      isOwn = false
      spare = []
      uid = queue?.uid
      chain = queue?.chain ?? 0
    },
    /** What the TV says to the sender, in case nobody is there. */
    hear({ type, to }: TvAsk) {
      duds = 0
      if (type === 'ended') {
        const following = next()
        if (following && !following.ask) advance(false)
      } else if (type === 'next') advance(true)
      else if (type === 'stay') cancel()
      else if (!deps.isAlone()) return
      else if (type === 'retry') again()
      else if (type === 'previous') {
        if (place() > 0) void go(place() - 1, 1)
      } else if (type === 'page') {
        if (to === 'chapter' && next()) advance(true)
        else deps.onUnable()
      }
    },
    /** The last sender left: what was being waited for is done now. */
    left: patience.end,
    /** A sender is back: it learns what plays if the TV went on. */
    joined() {
      if (isOwn && uid) deps.tellMoved(uid)
    },
    /** The source failed for good. @returns whether another one is coming */
    failed(): boolean {
      if (!deps.isAlone() && !isOwn) return false
      const item = queue?.items[place()]
      const other = item && spare.shift()
      if (other) {
        deps.play({ ...other, startAt: deps.position() }, item)
        return true
      }
      // The link of the sender may be over: the TV asks for its own.
      return isOwn ? skipDud() : again()
    },
  }
}
