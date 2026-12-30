/**
 * Portuguese texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/pt/library
 */
import { FACTS_PT } from './facts.pt'
import { LABELS_PT } from './labels.pt'
import { MUSIC_LANDING_PT } from './landing.pt'
import { MUSIC_PT } from './music.pt'
import { PEOPLE_PT } from './people.pt'
import { PRODUCER_PT } from './producer.pt'
import { SHOWCASE_CONTROLS_PT } from './showcase-controls.pt'
import { SHOWCASE_SUMMARIES_PT } from './showcase-summaries.pt'

export const LIBRARY_PT: Record<string, string> = {
  ...LABELS_PT,
  ...FACTS_PT,
  ...MUSIC_PT,
  ...MUSIC_LANDING_PT,
  ...PEOPLE_PT,
  ...PRODUCER_PT,
  ...SHOWCASE_SUMMARIES_PT,
  ...SHOWCASE_CONTROLS_PT,
}
