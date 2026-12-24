/**
 * Length of an mp4, read from its header.
 *
 * @module domains/streaming/services/source-duration/mp4
 * @remarks
 * The length is in `moov > mvhd`. `moov` may be before or after the video
 * itself, so the boxes are walked by their sizes, asking for a few bytes at
 * each one instead of downloading what is between them.
 */

/** Bytes needed at a box to read its header and a `mvhd` inside it. */
export const MP4_CHUNK_BYTES = 256
/** `ftyp`, `free`, `mdat`, `moov`… a normal file needs three or four. */
const MAX_STEPS = 8

/** Reads {@link MP4_CHUNK_BYTES} from `offset`; `undefined` past the end. */
export type ReadAt = (offset: number) => Promise<Uint8Array | undefined>

const typeAt = (bytes: Uint8Array, at: number) =>
  String.fromCodePoint(...bytes.subarray(at + 4, at + 8))

const readMvhd = (view: DataView, at: number): number | undefined => {
  const isLong = view.getUint8(at + 8) === 1
  const scale = view.getUint32(at + (isLong ? 28 : 20))
  const length = isLong
    ? Number(view.getBigUint64(at + 32))
    : view.getUint32(at + 24)
  return scale > 0 && length > 0 ? length / scale : undefined
}

/** Seconds an mp4 lasts, `undefined` when its header does not say. */
export const mp4Seconds = async (
  readAt: ReadAt
): Promise<number | undefined> => {
  let offset = 0
  for (let step = 0; step < MAX_STEPS; step++) {
    const bytes = await readAt(offset)
    if (!bytes || bytes.length < 16) return undefined
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
    const short = view.getUint32(0)
    const header = short === 1 ? 16 : 8
    if (typeAt(bytes, 0) === 'moov') {
      const isWhole = bytes.length >= header + 40
      return isWhole && typeAt(bytes, header) === 'mvhd'
        ? readMvhd(view, header)
        : undefined
    }
    const size = short === 1 ? Number(view.getBigUint64(8)) : short
    // Zero means "until the end of the file": nothing comes after it.
    if (size < header) return undefined
    offset += size
  }
  return undefined
}
