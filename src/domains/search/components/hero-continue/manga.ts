/**
 * The chapter a manga's hero button continues with.
 *
 * @module domains/search/components/hero-continue/manga
 */
import {
  type ContinueFetch,
  fetchAccount,
} from '@search/components/continue-shelf/account'
import { readLocalManga } from '@search/components/continue-shelf/local'
import type { ContinueMangaItem } from '@search/components/continue-shelf/types'
import { canReadAccount } from './synced'
import type { MangaResume } from './types'

/** More than the device keeps, so no title is cut off. */
const ALL_ENTRIES = 10_000

const shareOf = (page: number, pageCount: number): number =>
  pageCount > 0 ? (page + 1) / pageCount : 0

const readAccount = async (
  mangaId: number,
  fetchImpl: ContinueFetch
): Promise<ContinueMangaItem | undefined> => {
  if (!(await canReadAccount())) return undefined
  const { items } = await fetchAccount(fetchImpl)
  return items.find(
    (item): item is ContinueMangaItem =>
      item.kind === 'manga' && item.mangaId === mangaId
  )
}

/** The newest position of `mangaId` (account or device), or `null`. */
export const loadMangaResume = async (
  mangaId: number,
  fetchImpl: ContinueFetch = (input, init) => fetch(input, init)
): Promise<MangaResume | null> => {
  const account = await readAccount(mangaId, fetchImpl)
  const device = readLocalManga(ALL_ENTRIES).find(
    (entry) => entry.mangaId === mangaId
  )
  if (
    account?.chapterNumber != null &&
    (Date.parse(account.updatedAt) || 0) > (device?.updatedAt ?? 0)
  ) {
    return {
      chapterId: account.chapterId,
      chapterNumber: account.chapterNumber,
      share: shareOf(account.page, account.pageCount),
      account,
    }
  }
  if (device?.chapterNumber == null) return null
  return {
    chapterId: device.chapterId,
    chapterNumber: device.chapterNumber,
    share: shareOf(device.page, device.pageCount),
    account: undefined,
  }
}
