/**
 * @module domains/media/cache/media-cache/disk-write-backoff
 * @remarks Backoff for an unusable cache directory. After a failure whose
 * code shows the directory itself is unwritable (EACCES, EROFS, ...), writes
 * are skipped for {@link DISK_WRITE_BACKOFF_MS}, so a broken
 * `MEDIA_CACHE_DIR` neither retries mkdir/readdir nor logs on every miss.
 * State is per process; it expires by time and needs no cleanup.
 */
import { DISK_WRITE_BACKOFF_MS } from '@media/constants'

/** Errors meaning the directory itself is unusable, not a one-off failure. */
const UNWRITABLE_CODES = new Set([
  'EACCES',
  'EPERM',
  'EROFS',
  'ENOENT',
  'ENOTDIR',
])

/** Epoch ms until which writes are skipped; `0` when the disk is usable. */
let writeBackoffUntil = 0

/** Whether disk writes are currently suspended. */
export const isDiskWriteBackedOff = (): boolean =>
  Date.now() < writeBackoffUntil

/**
 * Starts the backoff window when `error` shows the directory is unusable.
 *
 * @param error - Failure thrown by a disk write
 * @returns `true` when this failure started a new backoff window
 */
export const noteDiskWriteFailure = (error: unknown): boolean => {
  const code = (error as NodeJS.ErrnoException | undefined)?.code
  if (!code || !UNWRITABLE_CODES.has(code)) return false
  writeBackoffUntil = Date.now() + DISK_WRITE_BACKOFF_MS
  return true
}

/** Forgets the unwritable-directory backoff (tests). */
export const resetDiskWriteBackoff = (): void => {
  writeBackoffUntil = 0
}
