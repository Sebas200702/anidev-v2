/**
 * Which covers of the results the browser fetches first.
 *
 * @module domains/search/components/search-results/priority
 * @remarks
 * Not `picturePriority`: the view preference may hide a layout, and an eager
 * image downloads anyway. These stay lazy, so a hidden one is never fetched,
 * and only jump the queue once laid out.
 */
import type { PicturePriority } from '@components/picture/priority'
import { FIRST_ROWS } from './constants'

/** Props of the cover at `index` of the layout a catalog starts with. */
export const getCoverPriority = (index: number): PicturePriority =>
  index < FIRST_ROWS ? { fetchPriority: 'high' } : {}
