/**
 * Removes a title at once and offers the undo.
 *
 * @module domains/search/components/continue-shelf/remove-title
 * @remarks
 * The page and the device change first; the account follows, one request at a
 * time per title, and a refusal rolls both back.
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { resetAccountCache } from './account'
import { dismissInAccount, restoreInAccount } from './account-removal'
import { type TakenCards, takeOutCards } from './cards'
import { readRemoval, titleKey, writeRemoval } from './dismissed'
import type { RemovalContext, RemovalTarget } from './types'

interface Removal {
  target: RemovalTarget
  context: RemovalContext
  /** This device's removal before this one. */
  before: number | undefined
  /** The account accepted it, replacing `previousAt`. */
  landed: boolean
  previousAt: string | null
}

const queues = new Map<string, Promise<unknown>>()
const turns = new Map<string, number>()

/** Account requests of one title run one after another. */
const enqueue = (key: string, task: () => Promise<void>): void => {
  const next = (queues.get(key) ?? Promise.resolve()).then(task)
  queues.set(
    key,
    next.catch((error) => globalThis.reportError?.(error))
  )
}

/** Numbers what the viewer asks; only the last request reports its failure. */
const takeTurn = (key: string): (() => boolean) => {
  const turn = (turns.get(key) ?? 0) + 1
  turns.set(key, turn)
  return () => turns.get(key) === turn
}

const fail = (
  key: string,
  target: RemovalTarget,
  verb: string,
  run: () => void
) =>
  toast({
    id: `continue:${key}`,
    kind: 'error',
    title: clientText(`Could not ${verb} {title}`, { title: target.title }),
    image: target.image,
    action: { label: clientText('Retry'), run },
  })

const redraw = async (cards: TakenCards, { rehydrate }: RemovalContext) => {
  if (!cards.isLive()) await rehydrate()
}

const undo = (removal: Removal, cards: TakenCards): void => {
  const { target, context, before } = removal
  const { kind, id, updatedAt } = target
  const key = titleKey(kind, id)
  const isLatest = takeTurn(key)
  const removedAt = readRemoval(key)
  writeRemoval(key, before)
  resetAccountCache()
  cards.restore()
  void redraw(cards, context).catch(() => {})
  if (!context.sync) return
  enqueue(key, async () => {
    // A removal the account never took needs no undo there.
    if (!removal.landed) return redraw(cards, context)
    const { previousAt } = removal
    // A date past this progress is this very removal, sent twice.
    const at =
      previousAt && Date.parse(previousAt) < Date.parse(updatedAt)
        ? previousAt
        : undefined
    try {
      await restoreInAccount(context.fetchImpl, kind, id, at)
      resetAccountCache()
      await redraw(cards, context)
    } catch {
      resetAccountCache()
      if (!isLatest()) return
      writeRemoval(key, removedAt)
      const again = takeOutCards(kind, id)
      fail(key, target, 'restore', () => undo(removal, again))
    }
  })
}

/** Takes the title off the list, without asking. */
export const removeTitle = (
  target: RemovalTarget,
  context: RemovalContext
): void => {
  const { kind, id, title, image } = target
  const key = titleKey(kind, id)
  const isLatest = takeTurn(key)
  const removal: Removal = {
    target,
    context,
    before: readRemoval(key),
    landed: false,
    previousAt: null,
  }
  writeRemoval(key, Date.now())
  resetAccountCache()
  const cards = takeOutCards(kind, id)
  toast({
    id: `continue:${key}`,
    kind: 'removed',
    title: clientText('{title} removed from the list', { title }),
    detail: clientText('Your place is kept'),
    image,
    action: { label: clientText('Undo'), run: () => undo(removal, cards) },
  })
  if (!context.sync) return
  enqueue(key, async () => {
    try {
      removal.previousAt = await dismissInAccount(context.fetchImpl, kind, id)
      removal.landed = true
      resetAccountCache()
    } catch {
      resetAccountCache()
      if (!isLatest()) return
      writeRemoval(key, removal.before)
      cards.restore()
      fail(key, target, 'remove', () => removeTitle(target, context))
      await redraw(cards, context)
    }
  })
}
