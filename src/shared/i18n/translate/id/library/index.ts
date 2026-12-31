/**
 * Indonesian texts of the `library` area: artist, song, character, staff,
 * studio and magazine pages.
 *
 * @module shared/i18n/translate/id/library
 */
import { FACTS_ID } from './facts.id'
import { LABELS_ID } from './labels.id'
import { MUSIC_LANDING_ID } from './landing.id'
import { MUSIC_ID } from './music.id'
import { PEOPLE_ID } from './people.id'
import { PRODUCER_ID } from './producer.id'
import { SHOWCASE_CONTROLS_ID } from './showcase-controls.id'
import { SHOWCASE_SUMMARIES_ID } from './showcase-summaries.id'

export const LIBRARY_ID: Record<string, string> = {
  ...LABELS_ID,
  ...FACTS_ID,
  ...MUSIC_ID,
  ...MUSIC_LANDING_ID,
  ...PEOPLE_ID,
  ...PRODUCER_ID,
  ...SHOWCASE_SUMMARIES_ID,
  ...SHOWCASE_CONTROLS_ID,
}
