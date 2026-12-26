/**
 * Lookup of a magazine's own logo.
 *
 * @module domains/producer/utils/magazine-logo/util
 */
import { MAGAZINE_LOGOS, type MagazineLogo } from './constants'

/**
 * @param name - Magazine name as stored, e.g. `Shounen Jump+`
 * @returns The logo, or `null` when the magazine has none (draw the name)
 */
export const getMagazineLogo = (name: string): MagazineLogo | null =>
  Object.hasOwn(MAGAZINE_LOGOS, name) ? MAGAZINE_LOGOS[name] : null
