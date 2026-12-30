/**
 * French texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/fr/library
 */
import { FACTS_FR } from './facts.fr'
import { LABELS_FR } from './labels.fr'
import { MUSIC_LANDING_FR } from './landing.fr'
import { MUSIC_FR } from './music.fr'
import { PEOPLE_FR } from './people.fr'
import { PRODUCER_FR } from './producer.fr'
import { SHOWCASE_CONTROLS_FR } from './showcase-controls.fr'
import { SHOWCASE_SUMMARIES_FR } from './showcase-summaries.fr'

export const LIBRARY_FR: Record<string, string> = {
  ...LABELS_FR,
  ...FACTS_FR,
  ...MUSIC_FR,
  ...MUSIC_LANDING_FR,
  ...PEOPLE_FR,
  ...PRODUCER_FR,
  ...SHOWCASE_SUMMARIES_FR,
  ...SHOWCASE_CONTROLS_FR,
}
