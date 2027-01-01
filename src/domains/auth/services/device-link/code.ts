/**
 * The code and the QR a TV shows.
 *
 * @module domains/auth/services/device-link/code
 */
import { encode } from 'uqr'

const GROUP = 4

/** `ABCD2345` → `ABCD-2345`, easier to read from the sofa. */
export const formatUserCode = (code: string): string =>
  code.replace(new RegExp(`(.{${GROUP}})(?=.)`, 'g'), '$1-')

/** What somebody typed, as it is stored. */
export const normalizeUserCode = (typed: string): string =>
  typed.replaceAll(/[^a-z0-9]/gi, '').toUpperCase()

/** Dark modules of a QR as one SVG path, a run per row. */
export const buildQr = (text: string): { size: number; path: string } => {
  const { size, data } = encode(text, { border: 2 })
  const path = data
    .flatMap((row, y) =>
      row.flatMap((isDark, x) => {
        if (!isDark || row[x - 1]) return []
        const end = row.findIndex((dark, at) => at > x && !dark)
        return `M${x} ${y}h${(end < 0 ? size : end) - x}v1H${x}z`
      })
    )
    .join('')
  return { size, path }
}
