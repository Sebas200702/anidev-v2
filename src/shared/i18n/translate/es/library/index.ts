/**
 * Spanish texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/es/library
 */
import { FACTS_ES } from './facts.es'
import { LABELS_ES } from './labels.es'
import { MUSIC_LANDING_ES } from './landing.es'
import { MUSIC_ES } from './music.es'
import { PEOPLE_ES } from './people.es'
import { PRODUCER_ES } from './producer.es'
import { SHOWCASE_CONTROLS_ES } from './showcase-controls.es'
import { SHOWCASE_SUMMARIES_ES } from './showcase-summaries.es'

export const LIBRARY_ES: Record<string, string> = {
  ...LABELS_ES,
  ...FACTS_ES,
  ...MUSIC_ES,
  ...MUSIC_LANDING_ES,
  ...PEOPLE_ES,
  ...PRODUCER_ES,
  ...SHOWCASE_SUMMARIES_ES,
  ...SHOWCASE_CONTROLS_ES,
}

/** Texts of this area that browser scripts or islands draw. */
export const LIBRARY_CLIENT: string[] = [
  'Correct.',
  'Not quite.',
  'Play clip',
  'Stop clip',
]
