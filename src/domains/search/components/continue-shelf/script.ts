/**
 * Hydrates the home "continue where you left off" section.
 *
 * @module domains/search/components/continue-shelf/script
 * @remarks
 * The home HTML is edge-cached and identical for everyone, so the section
 * ships hidden and empty. Guests get their cards from this device. A
 * signed-in viewer with account sync on also gets the account list, merged
 * with the device entries (newest per title wins); with sync off the device
 * entries are used alone. A mode of `off` reads and fetches nothing.
 */
import { isAccountSyncOn } from '@settings/utils/sync-mode'
import { loadClientShell } from '@utils/client-session'
import { type ContinueFetch, fetchAccountItems } from './account'
import { CONTINUE_LIMIT, CONTINUE_ROOT_SELECTOR } from './constants'
import { readLocalAnime, readLocalManga, seedLocalManga } from './local'
import { mergeContinueItems } from './merge'
import { getContinueRails, readContinueMode } from './mode'
import { isParentalFilterOn } from './parental'
import { renderContinue } from './render'
import { resolveLocalItems } from './resolve'
import type { ContinueItem } from './types'

const timeOf = (item: ContinueItem): number => Date.parse(item.updatedAt) || 0

const keyOf = (item: ContinueItem): string =>
  item.kind === 'anime' ? `a${item.animeId}` : `m${item.mangaId}`

/** Fills the section once; resolves to whether it is visible. */
export const hydrateContinue = async (
  fetchImpl: ContinueFetch = (input, init) => fetch(input, init)
): Promise<boolean> => {
  const root = document.querySelector<HTMLElement>(CONTINUE_ROOT_SELECTOR)
  if (!root) return false
  const mode = readContinueMode()
  const rails = getContinueRails(mode)
  if (rails.length === 0) return false
  const kinds = new Set(rails.flatMap((rail) => rail.kinds))

  // The shell first: the device entries belong to the account it names.
  const shell = await loadClientShell().catch(() => null)
  const local = {
    anime: kinds.has('anime') ? readLocalAnime(CONTINUE_LIMIT) : [],
    manga: kinds.has('manga') ? readLocalManga(CONTINUE_LIMIT) : [],
  }
  const account =
    shell?.user && isAccountSyncOn()
      ? (await fetchAccountItems(fetchImpl)).filter(({ kind }) =>
          kinds.has(kind)
        )
      : []

  // Titles and art are only fetched for entries the account does not beat.
  const covered = new Map(account.map((item) => [keyOf(item), timeOf(item)]))
  const resolved = await resolveLocalItems(
    {
      anime: local.anime.filter(
        ({ malId, updatedAt }) => (covered.get(`a${malId}`) ?? -1) < updatedAt
      ),
      manga: local.manga.filter(
        ({ mangaId, updatedAt }) =>
          (covered.get(`m${mangaId}`) ?? -1) < updatedAt
      ),
    },
    fetchImpl,
    { hideAdult: isParentalFilterOn() }
  )
  const items = mergeContinueItems(
    [...account, ...resolved],
    CONTINUE_LIMIT * kinds.size
  )
  for (const item of items) {
    if (item.kind === 'manga' && account.includes(item)) seedLocalManga(item)
  }
  return renderContinue(root, items, rails)
}

/**
 * Hydrates on every page load (`astro:page-load` also fires for the first
 * one, after this module ran) and returns what stops listening.
 */
export const initContinueShelf = (): (() => void) => {
  const run = () => void hydrateContinue().catch(() => {})
  document.addEventListener('astro:page-load', run)
  return () => document.removeEventListener('astro:page-load', run)
}
