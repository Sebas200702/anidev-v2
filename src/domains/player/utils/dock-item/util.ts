/**
 * Codec of the item a page embeds in its dock (`data-item`).
 *
 * @module domains/player/utils/dock-item/util
 * @remarks
 * The page serializes a {@link MediaItem} into the dock markup and the shell
 * parses it on `astro:page-load`. Parsing is defensive: the attribute is
 * markup, so anything malformed simply means "no dock item".
 */
import type { MediaItem, MediaKind } from '@player/types'

const KINDS: ReadonlySet<string> = new Set<MediaKind>([
  'episode',
  'music',
  'trailer',
  'manga',
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** JSON for `data-item`; `<`, `>` and `&` are escaped as `\uXXXX`. */
export const serializeDockItem = (item: MediaItem): string =>
  JSON.stringify(item)
    .replaceAll('<', String.raw`\u003c`)
    .replaceAll('>', String.raw`\u003e`)
    .replaceAll('&', String.raw`\u0026`)

/** Parses a `data-item` attribute; `null` when absent or malformed. */
export const parseDockItem = (
  raw: string | null | undefined
): MediaItem | null => {
  if (!raw) return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(value)) return null
  const { uid, resourceId, title, kind, payload, transition } = value
  const isValid =
    typeof uid === 'string' &&
    typeof resourceId === 'string' &&
    typeof title === 'string' &&
    KINDS.has(kind as MediaKind) &&
    isRecord(payload) &&
    isRecord(transition)
  return isValid ? (value as unknown as MediaItem) : null
}
