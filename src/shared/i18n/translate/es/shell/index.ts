/**
 * Spanish texts of the `shell` area.
 *
 * @module shared/i18n/translate/es/shell
 */
import { COMPONENTS_ES } from './components'
import { ENTRY_CONTROLS_1_ES } from './entry-controls-1'
import { ENTRY_CONTROLS_2_ES } from './entry-controls-2'
import { ENTRY_CONTROLS_3_ES } from './entry-controls-3'
import { ENTRY_CONTROLS_4_ES } from './entry-controls-4'
import { ENTRY_CONTROLS_5_ES } from './entry-controls-5'
import { ENTRY_CONTROLS_6_ES } from './entry-controls-6'
import { ENTRY_PRESETS_1_ES } from './entry-presets-1'
import { ENTRY_PRESETS_2_ES } from './entry-presets-2'
import { ENTRY_PRESETS_3_ES } from './entry-presets-3'
import { ENTRY_PRESETS_4_ES } from './entry-presets-4'
import { ENTRY_SUMMARIES_1_ES } from './entry-summaries-1'
import { ENTRY_SUMMARIES_2_ES } from './entry-summaries-2'
import { ENTRY_SUMMARIES_3_ES } from './entry-summaries-3'
import { ENTRY_SUMMARIES_4_ES } from './entry-summaries-4'
import { ENTRY_SUMMARIES_5_ES } from './entry-summaries-5'
import { ENTRY_SUMMARIES_6_ES } from './entry-summaries-6'
import { UI_1_ES } from './ui-1'
import { UI_2_ES } from './ui-2'
import { UI_3_ES } from './ui-3'
import { UI_4_ES } from './ui-4'

export const SHELL_ES: Record<string, string> = {
  ...COMPONENTS_ES,
  ...UI_1_ES,
  ...UI_2_ES,
  ...UI_3_ES,
  ...UI_4_ES,
  ...ENTRY_SUMMARIES_1_ES,
  ...ENTRY_SUMMARIES_2_ES,
  ...ENTRY_SUMMARIES_3_ES,
  ...ENTRY_SUMMARIES_4_ES,
  ...ENTRY_SUMMARIES_5_ES,
  ...ENTRY_SUMMARIES_6_ES,
  ...ENTRY_CONTROLS_1_ES,
  ...ENTRY_CONTROLS_2_ES,
  ...ENTRY_CONTROLS_3_ES,
  ...ENTRY_CONTROLS_4_ES,
  ...ENTRY_CONTROLS_5_ES,
  ...ENTRY_CONTROLS_6_ES,
  ...ENTRY_PRESETS_1_ES,
  ...ENTRY_PRESETS_2_ES,
  ...ENTRY_PRESETS_3_ES,
  ...ENTRY_PRESETS_4_ES,
}

/** Texts of this area that browser scripts or islands draw. */
export const SHELL_CLIENT: string[] = [
  'Image',
  '{title}, image {position} of {total}',
  'Zoom {level}',
  'Image saved',
  'Image opened in a new tab',
  'Save it from there',
  'Loading image…',
  'This image could not be loaded.',
  'Show password',
  'Hide password',
  '1 component found',
  '{count} components found',
  'Link copied',
  'Copy link',
]
