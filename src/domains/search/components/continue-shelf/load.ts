/**
 * What there is to continue, from this device and the account.
 *
 * @module domains/search/components/continue-shelf/load
 * @remarks Draws nothing: the home section and the TV home both read it.
 */
import { isAccountSyncOn } from '@settings/utils/sync-mode'
import { loadClientShell } from '@utils/client-session'
import { type ContinueFetch, fetchAccount } from './account'
import { CONTINUE_LIMIT } from './constants'
import { isDismissed, readDismissed } from './dismissed'
import { readLocalAnime, readLocalManga } from './local'
import { mergeContinueItems } from './merge'
import { isParentalFilterOn } from './parental'
import { resolveLocalItems } from './resolve'
import type { ContinueItem } from './types'

const timeOf = (item: ContinueItem): number => Date.parse(item.updatedAt) || 0

const keyOf = (item: ContinueItem): string =>
  item.kind === 'anime' ? `a${item.animeId}` : `m${item.mangaId}`

const idOf = (item: ContinueItem): number =>
  item.kind === 'anime' ? item.animeId : item.mangaId

export interface LoadedContinue {
  /** Newest first, one per title, without the finished and removed ones. */
  items: ContinueItem[]
  /** The ones the account knows. */
  account: ContinueItem[]
  /** Whether the account is kept in step. */
  synced: boolean
}

/** Loads the entries of some catalogs. */
export const loadContinue = async (
  kinds: ReadonlySet<ContinueItem['kind']>,
  fetchImpl: ContinueFetch = (input, init) => fetch(input, init)
): Promise<LoadedContinue> => {
  // The shell first: the device entries belong to the account it names.
  const shell = await loadClientShell().catch(() => null)
  const local = {
    anime: kinds.has('anime') ? readLocalAnime(CONTINUE_LIMIT) : [],
    manga: kinds.has('manga') ? readLocalManga(CONTINUE_LIMIT) : [],
  }
  const synced = Boolean(shell?.user) && isAccountSyncOn()
  const fromAccount = synced
    ? await fetchAccount(fetchImpl)
    : { items: [], dismissed: [] }
  const dismissed = readDismissed(fromAccount.dismissed)
  const account = fromAccount.items.filter(
    (item) =>
      kinds.has(item.kind) &&
      !isDismissed(dismissed, item.kind, idOf(item), timeOf(item))
  )

  // Titles and art are only fetched for entries the account does not beat.
  const covered = new Map(account.map((item) => [keyOf(item), timeOf(item)]))
  const resolved = await resolveLocalItems(
    {
      anime: local.anime.filter(
        ({ malId, updatedAt }) =>
          (covered.get(`a${malId}`) ?? -1) < updatedAt &&
          !isDismissed(dismissed, 'anime', malId, updatedAt)
      ),
      manga: local.manga.filter(
        ({ mangaId, updatedAt }) =>
          (covered.get(`m${mangaId}`) ?? -1) < updatedAt &&
          !isDismissed(dismissed, 'manga', mangaId, updatedAt)
      ),
    },
    fetchImpl,
    { hideAdult: isParentalFilterOn() }
  )
  const items = mergeContinueItems(
    [...account, ...resolved],
    CONTINUE_LIMIT * kinds.size
  )
  return { items, account, synced }
}
