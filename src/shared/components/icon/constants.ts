/**
 * Icons drawn from the page's SVG sprite instead of inline markup.
 *
 * @module shared/components/icon/constants
 * @remarks
 * The ones repeated across cards, shelves, menus and dossiers (score stars,
 * kind glyphs, chevrons, play buttons…). Each is defined once per page as a
 * `<symbol>` and every use is a `<use>` reference, which shrinks the HTML and
 * the DOM and skips a React render per icon. Any other icon still renders
 * inline. Add an icon here when it repeats; one-off icons stay inline, since
 * a symbol costs bytes on every page.
 */
import { CATALOG_SPRITE_ICONS } from './sprite-icons-catalog'
import { UI_SPRITE_ICONS } from './sprite-icons-ui'
import type { IconComponent } from './types'

export const SPRITE_ICONS: readonly IconComponent[] = [
  ...UI_SPRITE_ICONS,
  ...CATALOG_SPRITE_ICONS,
]
