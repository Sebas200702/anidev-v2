/**
 * Serves upstream music files through the disk: asked for once, then at hand.
 *
 * @module domains/media/services/music-store/service
 * @remarks
 * The host refuses who asks often, takes seconds to answer and is not always
 * fast. The first listener starts one download that begins where they are and
 * goes on to the end; everybody reads the same file while it fills, and the
 * next time it is already here. Anything unusual (no
 * ranges upstream, a disk that refuses) answers `undefined` and the caller
 * streams as before.
 */
import { UpstreamThrottledError } from '@media/errors'
import type { FetchedMediaStream } from '@media/services/media-fetch'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { logger } from '@utils/logger-util'
import { lanes, openEntry, openFromDisk } from './open-entry'
import { type MusicEntry, musicRegistry } from './registry'

const SINGLE_RANGE = /^bytes=(\d+)-(\d*)$/

const opening = new Map<string, Promise<MusicEntry | undefined>>()

const getEntry = async (
  url: string,
  from: number
): Promise<MusicEntry | undefined> => {
  const known = musicRegistry.find(url)
  if (known) return known
  const pending =
    opening.get(url) ?? openEntry(url, from).finally(() => opening.delete(url))
  opening.set(url, pending)
  return pending
}

/** The file when it is open or on disk already. */
const getHere = async (url: string) =>
  musicRegistry.find(url) ?? (await openFromDisk(url))

/** First and last byte asked for; `undefined` for a range not served here. */
const parseRange = (range: string | undefined) => {
  if (range === undefined) return { start: 0, last: Infinity }
  const match = SINGLE_RANGE.exec(range)
  if (!match) return undefined
  return {
    start: Number(match[1]),
    last: match[2] === '' ? Infinity : Number(match[2]),
  }
}

/**
 * Bytes of an upstream music file.
 *
 * @param url - Upstream file
 * @param range - Client `Range` (`bytes=N-` or `bytes=N-M`), or none
 * @returns `206` for a range and `200` without one, or `undefined` when the
 * store cannot serve it
 * @throws {DomainError} When the range starts past the end of the file
 * @throws {UpstreamThrottledError} When the host keeps refusing
 */
export const openMusicRange = async (
  url: string,
  range: string | undefined
): Promise<FetchedMediaStream | undefined> => {
  const asked = parseRange(range)
  if (!asked) return undefined
  const { start } = asked
  let entry: MusicEntry | undefined
  try {
    // A one-byte probe (HEAD) must not start a download.
    entry = await (range === 'bytes=0-0' ? getHere(url) : getEntry(url, start))
  } catch (error) {
    // Asking again right away would only be refused again.
    if (error instanceof UpstreamThrottledError) throw error
    logger.warn({ err: error }, 'Music store skipped')
  }
  if (!entry) return undefined
  const { file } = entry
  if (start >= file.total)
    throw new DomainError(
      ErrorCodes.RANGE_NOT_SATISFIABLE,
      'Requested range not satisfiable',
      { url, range }
    )
  const end = Math.min(asked.last + 1, file.total)
  const stream = file.read(start, end)
  lanes.favour(file)
  return {
    stream,
    mimeType: file.mimeType,
    status: range === undefined ? 200 : 206,
    contentRange:
      range === undefined ? null : `bytes ${start}-${end - 1}/${file.total}`,
    contentLength: String(end - start),
  }
}
