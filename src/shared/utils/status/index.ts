/**
 * Public exports of the catalog status vocabulary.
 *
 * @module shared/utils/status
 * @remarks
 * Import from `@utils/status` in client scripts: the `@utils` root barrel
 * also exports the server logger.
 */

export {
  STATUS_CHIP_CLASSES,
  STATUS_CROSS_GLYPH,
  STATUS_LABELS,
} from './constants'
export type {
  CatalogStatus,
  StatusChipParts,
  StatusMark,
  StatusTone,
} from './types'
export {
  getStatusChipParts,
  getStatusLabel,
  getStatusMarkClass,
  normalizeStatus,
} from './util'
