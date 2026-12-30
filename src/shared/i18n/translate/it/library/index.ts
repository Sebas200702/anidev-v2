/**
 * Italian texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/it/library
 */
import { FACTS_IT } from './facts.it'
import { LABELS_IT } from './labels.it'
import { MUSIC_LANDING_IT } from './landing.it'
import { MUSIC_IT } from './music.it'
import { PEOPLE_IT } from './people.it'
import { PRODUCER_IT } from './producer.it'
import { SHOWCASE_CONTROLS_IT } from './showcase-controls.it'
import { SHOWCASE_SUMMARIES_IT } from './showcase-summaries.it'

export const LIBRARY_IT: Record<string, string> = {
  ...LABELS_IT,
  ...FACTS_IT,
  ...MUSIC_IT,
  ...MUSIC_LANDING_IT,
  ...PEOPLE_IT,
  ...PRODUCER_IT,
  ...SHOWCASE_SUMMARIES_IT,
  ...SHOWCASE_CONTROLS_IT,
}
